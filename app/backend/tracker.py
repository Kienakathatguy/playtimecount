import time
import datetime
import threading
import psutil
import os
import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from app.backend.win_api import (
    get_system_idle_time, 
    is_screen_locked, 
    get_foreground_process_id, 
    get_foreground_window_title,
    matches_window_title,
    list_process_windows
)

class GameTracker:
    def __init__(self, db, notification_callback=None):
        self.db = db
        self.active_sessions = {}
        self.running = False
        self.backups = ThreadPoolExecutor(max_workers=1)
        self.thread = None
        self.lock = threading.RLock()
        self.notification_callback = notification_callback
        self.discord_rpc = None
        self.pypresence_class = None
        
        try:
            from pypresence import Presence
            self.pypresence_class = Presence
        except ImportError:
            pass

        # Auto-reset forgotten manual pause on startup to protect future tracking
        try:
            settings = self.db.get_settings()
            if settings.get("manual_pause", False):
                self.db.update_settings({"manual_pause": False})
        except Exception:
            pass

        # Recover from crash/abrupt shutdown on startup
        self._recover_checkpoint_session()

    def start(self):
        """Starts the background tracking loop in a separate thread."""
        with self.lock:
            if not self.running:
                self.running = True
                self.thread = threading.Thread(target=self._loop, daemon=True)
                self.thread.start()

    def stop(self):
        """Stops the background tracking loop and saves active sessions."""
        with self.lock:
            if self.running:
                self.running = False
                self._save_all_active_sessions_on_exit()
        self.backups.shutdown(wait=True)

    def _save_all_active_sessions_on_exit(self):
        for game_id in list(self.active_sessions):
            self._finish(game_id, datetime.datetime.now(), time.monotonic())
        self._sync_priority(set(), "normal")
        self._sync_power_plan("")
        self._clear_discord_rpc()

    def _tick_duration(self, session, now):
        elapsed = max(0.0, now - session["last_check_monotonic"])
        return ("pause" if elapsed > 10 else session["bucket"], elapsed)

    def _accrue(self, session, now, monotonic):
        bucket, elapsed = self._tick_duration(session, monotonic)
        session["accumulated_" + bucket] += elapsed
        session["last_check_time"] = now
        session["last_check_monotonic"] = monotonic

    def _resolve_quiet(self, session, automatic=False):
        segment = session.pop("pending_quiet", None)
        if segment is None:
            return
        if automatic:
            session["accumulated_idle"] -= segment["seconds"]
            session["accumulated_play"] += segment["seconds"]
        segment["counted"] = automatic
        session.setdefault("quiet_segments", []).append(segment)

    def _track_quiet(self, session, now, monotonic, idle, threshold, reason):
        previous = session["last_check_monotonic"]
        previous_reason = session["reason"]
        bucket, elapsed = self._tick_duration(session, monotonic)
        self._accrue(session, now, monotonic)
        if elapsed > 10:
            session["focus_start"] = monotonic
        pending = session.get("pending_quiet")
        if pending and bucket == "idle" and previous_reason == "idle":
            # A fresh input tells us when the quiet interval ended within this tick.
            after_input = min(elapsed, max(0, idle)) if reason is None else 0
            pending["seconds"] += elapsed - after_input
            session["accumulated_idle"] -= after_input
            session["accumulated_play"] += after_input
        if pending:
            if reason != "idle" or bucket == "pause":
                resumed = reason is None and bucket != "pause" and previous_reason == "idle"
                self._resolve_quiet(session, automatic=resumed and pending["seconds"] <= threshold + 600)
            return
        if reason != "idle" or bucket != "play" or idle < threshold:
            return
        focus_start = session.get("focus_start", previous)
        quiet_start = max(focus_start, monotonic - idle)
        seconds = min(session["accumulated_play"], max(0, monotonic - quiet_start))
        if seconds:
            session["accumulated_play"] -= seconds
            session["accumulated_idle"] += seconds
            session["pending_quiet"] = {
                "id": str(uuid.uuid4()),
                "start_time": (now - datetime.timedelta(seconds=seconds)).isoformat(),
                "seconds": seconds,
                "counted": False,
            }

    def _finish(self, game_id, now, monotonic):
        session = self.active_sessions[game_id]
        bucket, elapsed = self._tick_duration(session, monotonic)
        self._accrue(session, now, monotonic)
        if session.get("pending_quiet") and bucket == "idle":
            session["pending_quiet"]["seconds"] += elapsed
        self._resolve_quiet(session)
        game = self.db.get_game(game_id)
        self._check_goal_reached(game_id, session["accumulated_play"])
        self.db.add_session(
            game_id if game else None, session["name"], session["start_time"].isoformat(),
            now.isoformat(), monotonic - session["start_monotonic"], session["accumulated_play"],
            session["accumulated_idle"], session["accumulated_pause"], session_id=session["session_id"],
            quiet_segments=session.get("quiet_segments"),
        )
        del self.active_sessions[game_id]
        self._write_session_checkpoint()
        if game and game.get("save_path") and game.get("auto_backup"):
            self.backups.submit(self._backup_save_path, game_id, game["name"], game["save_path"])

    def undo_quiet_adjustment(self, game_id, segment_id):
        with self.lock:
            session = self.active_sessions.get(game_id)
            if session:
                for segment in session.get("quiet_segments", []):
                    if segment["id"] == segment_id:
                        if segment["counted"]:
                            session["accumulated_play"] -= segment["seconds"]
                            session["accumulated_idle"] += segment["seconds"]
                            segment["counted"] = False
                            self._write_session_checkpoint()
                        return
            raise ValueError("Active adjustment no longer available")

    def _check_goal_reached(self, game_id, added_seconds):
        if not game_id:
            return
        game_data = self.db.get_game(game_id)
        if game_data and game_data.get("playtime_goal"):
            goal_seconds = float(game_data["playtime_goal"]) * 3600.0
            old_playtime = game_data["total_playtime"]
            new_playtime = old_playtime + added_seconds
            if old_playtime < goal_seconds and new_playtime >= goal_seconds:
                if self.notification_callback:
                    self.notification_callback(
                        "Playtime Goal Reached! 🎉",
                        f"Congratulations! You reached your goal of {game_data['playtime_goal']} hours in {game_data['name']}!"
                    )

    def get_active_sessions(self):
        with self.lock:
            status = {}
            now_mono = time.monotonic()
            for g_id, sess in self.active_sessions.items():
                durations = {bucket: sess["accumulated_" + bucket] for bucket in ("play", "idle", "pause")}
                bucket, elapsed = self._tick_duration(sess, now_mono)
                durations[bucket] += elapsed

                status[g_id] = {
                    "game_id": g_id,
                    "name": sess["name"],
                    "process_name": sess["process_name"],
                    "start_time": sess["start_time"].isoformat(),
                    "play_duration": durations["play"],
                    "idle_duration": durations["idle"],
                    "pause_duration": durations["pause"],
                    "is_paused": sess["is_paused"],
                    "pause_type": sess["pause_type"],
                    "reason": sess["reason"],
                    "last_auto_adjustment": next((item.copy() for item in reversed(sess.get("quiet_segments", []))
                                                  if item["counted"]), None),
                    "priority_results": {str(pid): result for pid, result in sess.get("priority_results", {}).items()}
                }
            return status

    def _loop(self):
        check_interval = 2.0  # Check processes every 2 seconds
        cycle_count = 0
        while self.running:
            try:
                self._check_processes()
                cycle_count += 1
                if cycle_count >= 15: # Run every 30 seconds
                    cycle_count = 0
                    with self.lock:
                        self._write_session_checkpoint()
                    self._check_controller_battery()
            except Exception as e:
                print(f"Error in tracker background task: {e}")
            time.sleep(check_interval)

    def _check_processes(self):
        from collections import defaultdict

        now, monotonic = datetime.datetime.now(), time.monotonic()
        settings = self.db.get_settings()
        processes = defaultdict(list)
        for process in psutil.process_iter(["name", "pid"]):
            if process.info.get("name"):
                processes[process.info["name"].casefold()].append(process.info["pid"])

        idle, locked = get_system_idle_time(), is_screen_locked()
        foreground_pid = get_foreground_process_id()
        foreground_title = get_foreground_window_title()
        titles = defaultdict(list)
        for pid, title in list_process_windows():
            titles[pid].append(title)
        games = {}
        focused = []
        for game in self.db.get_games():
            if game.get("completed"):
                continue
            pids = set(processes[game["process_name"].casefold()])
            for pid in tuple(pids):
                try:
                    pids.update(child.pid for child in psutil.Process(pid).children(recursive=True))
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
            if not pids:
                continue
            title = (game.get("window_title") or "").strip()
            if title and not any(matches_window_title(window, title) for pid in pids for window in titles[pid]):
                continue
            games[game["id"]] = game, pids
            if foreground_pid in pids and (not title or matches_window_title(foreground_title, title)):
                focused.append((len(title), game["id"]))

        active_id = max(focused, default=(0, None))[1]
        with self.lock:
            if self.thread is not None and not self.running:
                return
            settings = self.db.get_settings()
            current_games = {game["id"] for game in self.db.get_games() if not game.get("completed")}
            games = {game_id: value for game_id, value in games.items() if game_id in current_games}
            for game_id in self.active_sessions.keys() - games.keys():
                self._finish(game_id, now, monotonic)
            for game_id, (game, pids) in games.items():
                threshold = game.get("idle_threshold", 300.0)
                if game.get("inherits_idle_threshold"):
                    threshold = settings["global_idle_threshold"]
                if settings.get("manual_pause"):
                    bucket, reason = "pause", "manual"
                elif locked:
                    bucket, reason = "idle", "locked"
                elif active_id != game_id:
                    bucket, reason = "idle", "background"
                elif idle >= float(threshold):
                    bucket, reason = "idle", "idle"
                else:
                    bucket, reason = "play", None

                if game_id not in self.active_sessions:
                    self.active_sessions[game_id] = dict(
                        session_id=str(uuid.uuid4()), name=game["name"], process_name=game["process_name"],
                        start_time=now, start_monotonic=monotonic, last_check_time=now,
                        last_check_monotonic=monotonic, focus_start=monotonic, accumulated_play=0.0, accumulated_idle=0.0,
                        accumulated_pause=0.0, priority_results={},
                    )
                session = self.active_sessions[game_id]
                if "bucket" in session:
                    self._track_quiet(session, now, monotonic, idle, float(threshold), reason)
                if reason in ("manual", "locked", "background") or session.get("reason") in ("manual", "locked", "background"):
                    session["focus_start"] = monotonic
                session.update(bucket=bucket, reason=reason, is_paused=bucket != "play",
                               pause_type="manual" if bucket == "pause" else "idle" if reason else None)

                interval = settings.get("break_alarm_interval", 0)
                if interval > 0:
                    milestone = int(session["accumulated_play"] // (interval * 60))
                    if milestone > session.get("alarm_milestone", 0):
                        session["alarm_milestone"] = milestone
                        if self.notification_callback:
                            self.notification_callback("Time to take a break", session["name"])

            self._sync_integrations(games, active_id if active_id in games and not locked else None, settings)

    def _sync_integrations(self, games, active_id, settings):
        game, pids = games.get(active_id, ({}, set()))
        self._sync_priority(pids, game.get("cpu_priority", "normal"), active_id)
        self._sync_power_plan((game.get("power_plan") or "").strip())
        discord_game = active_id if settings.get("discord_rpc_enabled") else None
        if discord_game != getattr(self, "_discord_game", None):
            self._clear_discord_rpc()
            if discord_game:
                self._update_discord_rpc(game["name"], self.active_sessions[active_id]["start_time"].timestamp())
            self._discord_game = discord_game

    def _sync_power_plan(self, desired):
        applied = getattr(self, "_applied_power_plan", "")
        if desired == applied:
            return
        current = self._get_active_power_plan()
        if current is None:
            return
        if not applied or current != applied:
            self._original_power_plan = current
        target = desired or self._original_power_plan
        if current == target or self._set_power_plan(target):
            self._applied_power_plan = desired

    def finish_game(self, game_id, change):
        with self.lock:
            if game_id in self.active_sessions:
                self._finish(game_id, datetime.datetime.now(), time.monotonic())
            return change()

    def _get_active_power_plan(self):
        import subprocess
        try:
            res = subprocess.run(["powercfg", "/getactivescheme"], capture_output=True, text=True, check=True, timeout=2)
            words = res.stdout.split()
            for w in words:
                if len(w) == 36 and w.count('-') == 4:
                    return w
        except Exception:
            pass
        return None

    def _set_power_plan(self, plan_guid):
        import subprocess
        try:
            subprocess.run(["powercfg", "/setactive", plan_guid], check=True, timeout=2)
            return True
        except (OSError, subprocess.SubprocessError) as error:
            print(f"Could not set power plan: {error}")
            return False

    def _sync_priority(self, pids, priority, game_id=None):
        classes = {"idle": psutil.IDLE_PRIORITY_CLASS, "high": psutil.HIGH_PRIORITY_CLASS}
        target = classes.get(priority)
        managed = getattr(self, "_managed_priorities", {})
        self._managed_priorities = managed
        results = {}
        for pid, (process, original, applied) in list(managed.items()):
            if pid in pids and target == applied:
                continue
            try:
                if process.is_running() and process.nice() == applied:
                    process.nice(original)
            except (psutil.NoSuchProcess, psutil.AccessDenied) as error:
                print(f"Could not restore priority for PID {pid}: {error}")
            del managed[pid]
        if target is not None:
            for pid in pids:
                try:
                    if pid not in managed or not managed[pid][0].is_running():
                        process = psutil.Process(pid)
                        original = process.nice()
                        process.nice(target)
                        managed[pid] = process, original, target
                    results[pid] = "applied" if managed[pid][0].nice() == target else "not_applied"
                except (psutil.NoSuchProcess, psutil.AccessDenied) as error:
                    results[pid] = type(error).__name__
        if game_id:
            self.active_sessions[game_id]["priority_results"] = results

    def _backup_save_path(self, game_id, game_name, save_path):
        import shutil
        import zipfile
        if not os.path.exists(save_path):
            return
        
        db_dir = os.path.dirname(os.path.abspath(self.db.file_path))
        backup_dir = os.path.join(db_dir, "backups", game_id)
        os.makedirs(backup_dir, exist_ok=True)
        
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        zip_filename = os.path.join(backup_dir, f"backup_{timestamp}.zip")
        
        try:
            with zipfile.ZipFile(zip_filename, 'w', zipfile.ZIP_DEFLATED) as zipf:
                for root, dirs, files in os.walk(save_path):
                    for file in files:
                        filePath = os.path.join(root, file)
                        relPath = os.path.relpath(filePath, save_path)
                        zipf.write(filePath, relPath)
            
            backups = sorted(
                [os.path.join(backup_dir, f) for f in os.listdir(backup_dir) if f.endswith(".zip")],
                key=os.path.getmtime
            )
            while len(backups) > 5:
                os.remove(backups.pop(0))
        except Exception:
            pass

    def _write_session_checkpoint(self):
        path = os.path.join(os.path.dirname(self.db.file_path), "session_checkpoint.json")
        if not self.active_sessions:
            if os.path.exists(path):
                os.unlink(path)
            return
        sessions = []
        for game_id, session in self.active_sessions.items():
            record = {key: session[key] for key in (
                "session_id", "name", "accumulated_play", "accumulated_idle", "accumulated_pause",
            )}
            record.update(game_id=game_id, start_time=session["start_time"].isoformat(),
                          last_check_time=session["last_check_time"].isoformat())
            record["quiet_segments"] = list(session.get("quiet_segments", []))
            if session.get("pending_quiet"):
                record["quiet_segments"].append(session["pending_quiet"].copy())
            sessions.append(record)
        temporary = path + ".tmp"
        with open(temporary, "w", encoding="utf-8") as handle:
            json.dump({"sessions": sessions}, handle)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, path)

    def _recover_checkpoint_session(self):
        path = os.path.join(os.path.dirname(self.db.file_path), "session_checkpoint.json")
        if not os.path.exists(path):
            return
        try:
            with open(path, encoding="utf-8") as handle:
                payload = json.load(handle)
            for checkpoint in payload.get("sessions", [payload]):
                game_id, start = checkpoint["game_id"], checkpoint["start_time"]
                session_id = checkpoint.get("session_id")
                if session_id is None:
                    if any(item.get("game_id") == game_id and item.get("start_time") == start
                           for item in self.db.get_sessions()):
                        continue
                    session_id = str(uuid.uuid5(uuid.NAMESPACE_OID, f"{game_id}:{start}"))
                play, idle, pause = (checkpoint.get("accumulated_" + key, 0) for key in ("play", "idle", "pause"))
                if play or idle or pause:
                    self.db.add_session(game_id, checkpoint["name"], start, checkpoint["last_check_time"],
                                        play + idle + pause, play, idle, pause, session_id=session_id,
                                        quiet_segments=checkpoint.get("quiet_segments"))
            os.unlink(path)
        except (OSError, ValueError, KeyError) as error:
            print(f"Session recovery failed: {error}")

    def _check_controller_battery(self):
        import ctypes
        class XINPUT_BATTERY_INFORMATION(ctypes.Structure):
            _fields_ = [
                ("BatteryType", ctypes.c_byte),
                ("BatteryLevel", ctypes.c_byte)
            ]
        try:
            xinput = None
            for dll_name in ["xinput1_4.dll", "xinput1_3.dll", "xinput9_1_0.dll"]:
                try:
                    xinput = ctypes.windll.LoadLibrary(dll_name)
                    break
                except Exception:
                    pass
            
            if not xinput:
                return
            
            bat = XINPUT_BATTERY_INFORMATION()
            res = xinput.XInputGetBatteryInformation(0, 0, ctypes.byref(bat))
            if res == 0:
                if bat.BatteryType >= 2 and bat.BatteryLevel <= 1:
                    last_warning = getattr(self, "last_battery_warning", 0)
                    now = time.time()
                    if now - last_warning > 3600:
                        self.last_battery_warning = now
                        if self.notification_callback:
                            self.notification_callback(
                                "Low Controller Battery! 🔋",
                                "Your wireless controller battery level is low. Plug it in to avoid disconnects!"
                             )
        except Exception:
            pass

    def _update_discord_rpc(self, game_name, start_time_epoch):
        if not self.pypresence_class:
            return
        try:
            if not self.discord_rpc:
                self.discord_rpc = self.pypresence_class("1268157790326460458")
                self.discord_rpc.connect()
            self.discord_rpc.update(
                details=f"Playing {game_name}",
                state="Automatic Tracking",
                start=int(start_time_epoch),
                large_image="gamepad",
                large_text="PlayTime Tracker"
            )
        except Exception:
            self.discord_rpc = None

    def _clear_discord_rpc(self):
        if self.discord_rpc:
            try:
                self.discord_rpc.clear()
                self.discord_rpc.close()
            except Exception:
                pass
            self.discord_rpc = None
