import os
import math
import tempfile
import json
import uuid
import datetime
from threading import RLock

class Database:
    def __init__(self, file_path="data.json"):
        self.file_path = file_path
        self.lock = RLock()
        self._init_db()

    def _init_db(self):
        with self.lock:
            if not os.path.exists(self.file_path):
                default_data = {
                    "games": [],
                    "sessions": [],
                    "settings": {
                        "global_idle_threshold": 300.0,
                        "theme": "dark",
                        "port": 5000,
                        "manual_pause": False,
                        "first_launch": True,
                        "language": "en",
                        "auto_start": False
                    }
                }
                self._save_data_unlocked(default_data)

    def _load_data_unlocked(self):
        try:
            with open(self.file_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if not isinstance(data, dict):
                raise ValueError("Expected a JSON object")
            return data
        except (OSError, ValueError) as error:
            raise ValueError(f"Cannot read tracker data: {self.file_path}") from error

    def _save_data_unlocked(self, data):
        directory = os.path.dirname(os.path.abspath(self.file_path))
        data.setdefault("schema_version", 1)
        fd, temporary = tempfile.mkstemp(dir=directory, suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=4, ensure_ascii=False, allow_nan=False)
                f.flush()
                os.fsync(f.fileno())
            os.replace(temporary, self.file_path)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)

    def get_games(self):
        with self.lock:
            data = self._load_data_unlocked()
            return data.get("games", [])

    def get_game(self, game_id):
        with self.lock:
            data = self._load_data_unlocked()
            for game in data.get("games", []):
                if game["id"] == game_id:
                    return game
            return None

    def add_game(self, name, process_name="", idle_threshold=None, window_title=None, cover_art=None, playtime_goal=None, platform=None, guide_url=None, soundtrack_url=None, cpu_priority=None, power_plan=None, save_path=None, auto_backup=None, launch_path=None, category=None, series=None):
        with self.lock:
            data = self._load_data_unlocked()
            name = name.strip()
            process_name = process_name.strip() if process_name else ""
            window_title = window_title.strip() if window_title else ""

            # Simple sanitization of process name
            if process_name and not process_name.lower().endswith(".exe"):
                process_name += ".exe"

            # Check for duplicates
            for game in data.get("games", []):
                same_proc = game["process_name"].lower() == process_name.lower()
                same_title = game.get("window_title", "").strip().lower() == window_title.lower()
                if same_proc and same_title:
                    if window_title:
                        raise ValueError(f"Process '{process_name}' with window filter '{window_title}' is already registered under '{game['name']}'")
                    else:
                        raise ValueError(f"Process '{process_name}' without window filter is already registered under '{game['name']}'")

            settings = data.get("settings", {})
            threshold = float(idle_threshold) if idle_threshold is not None else float(settings.get("global_idle_threshold", 300.0))

            new_game = {
                "id": str(uuid.uuid4()),
                "name": name,
                "process_name": process_name,
                "window_title": window_title,
                "total_playtime": 0.0,
                "idle_threshold": threshold,
                "inherits_idle_threshold": idle_threshold is None,
                "completed": False,
                "completed_at": None,
                "created_at": datetime.datetime.now().isoformat(),
                "cover_art": cover_art if cover_art else None,
                "playtime_goal": float(playtime_goal) if playtime_goal is not None and playtime_goal != "" else None,
                "platform": platform.strip() if platform else "Other",
                "guide_url": guide_url.strip() if guide_url else "",
                "soundtrack_url": soundtrack_url.strip() if soundtrack_url else "",
                "cpu_priority": cpu_priority.strip() if cpu_priority else "normal",
                "power_plan": power_plan.strip() if power_plan else "",
                "save_path": save_path.strip() if save_path else "",
                "auto_backup": bool(auto_backup) if auto_backup is not None else False,
                "launch_path": launch_path.strip() if launch_path else "",
                "category": category.strip() if category else "Currently Playing",
                "series": series.strip() if series else ""
            }
            data["games"].append(new_game)
            self._save_data_unlocked(data)
            return new_game

    def update_game(self, game_id, name=None, process_name=None, idle_threshold=None, total_playtime=None, window_title=None, cover_art=None, playtime_goal=None, platform=None, guide_url=None, soundtrack_url=None, cpu_priority=None, power_plan=None, save_path=None, auto_backup=None, launch_path=None, category=None, series=None, inherits_idle_threshold=None):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for game in data.get("games", []):
                if game["id"] == game_id:
                    if name is not None:
                        game["name"] = name.strip()
                    if process_name is not None:
                        proc = process_name.strip()
                        if proc and not proc.lower().endswith(".exe"):
                            proc += ".exe"
                        game["process_name"] = proc
                    if inherits_idle_threshold is not None:
                        game["inherits_idle_threshold"] = bool(inherits_idle_threshold)
                    if idle_threshold is not None:
                        game["idle_threshold"] = float(idle_threshold)
                        if inherits_idle_threshold is None:
                            game["inherits_idle_threshold"] = False
                    if total_playtime is not None:
                        game["total_playtime"] = float(total_playtime)
                    if window_title is not None:
                        game["window_title"] = window_title.strip()
                    if cover_art is not None:
                        game["cover_art"] = cover_art
                    if playtime_goal is not None:
                        game["playtime_goal"] = float(playtime_goal) if playtime_goal != "" and playtime_goal is not None else None
                    if platform is not None:
                        game["platform"] = platform.strip() if platform else "Other"
                    if guide_url is not None:
                        game["guide_url"] = guide_url.strip()
                    if soundtrack_url is not None:
                        game["soundtrack_url"] = soundtrack_url.strip()
                    if cpu_priority is not None:
                        game["cpu_priority"] = cpu_priority.strip()
                    if power_plan is not None:
                        game["power_plan"] = power_plan.strip()
                    if save_path is not None:
                        game["save_path"] = save_path.strip()
                    if auto_backup is not None:
                        game["auto_backup"] = bool(auto_backup)
                    if launch_path is not None:
                        game["launch_path"] = launch_path.strip()
                    if category is not None:
                        game["category"] = category.strip() if category else "Currently Playing"
                    if series is not None:
                        game["series"] = series.strip()
                    found = True
                    updated_game = game
                    break
            if not found:
                raise ValueError("Game not found")
            self._save_data_unlocked(data)
            return updated_game

    def delete_game(self, game_id):
        with self.lock:
            data = self._load_data_unlocked()
            initial_len = len(data["games"])
            data["games"] = [g for g in data["games"] if g["id"] != game_id]
            if len(data["games"]) == initial_len:
                raise ValueError("Game not found")
            self._save_data_unlocked(data)

    def complete_game(self, game_id, completed=True):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for game in data.get("games", []):
                if game["id"] == game_id:
                    game["completed"] = bool(completed)
                    game["completed_at"] = datetime.datetime.now().isoformat() if completed else None
                    found = True
                    updated_game = game
                    break
            if not found:
                raise ValueError("Game not found")
            self._save_data_unlocked(data)
            return updated_game

    def rate_game(self, game_id, rating):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for game in data.get("games", []):
                if game["id"] == game_id:
                    if rating is not None and str(rating).strip() != "":
                        try:
                            val = float(rating)
                            game["rating"] = int(val) if val.is_integer() else val
                        except ValueError:
                            game["rating"] = None
                    else:
                        game["rating"] = None
                    found = True
                    updated_game = game
                    break
            if not found:
                raise ValueError("Game not found")
            self._save_data_unlocked(data)
            return updated_game

    def start_new_run(self, game_id):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for game in data.get("games", []):
                if game["id"] == game_id:
                    if "runs" not in game:
                        game["runs"] = []
                    
                    archive_entry = {
                        "run_index": len(game["runs"]) + 1,
                        "playtime": game.get("total_playtime", 0.0),
                        "completed_at": game.get("completed_at"),
                        "rating": game.get("rating")
                    }
                    for session in data["sessions"]:
                        if session.get("game_id") == game_id and not session.get("archived_run"):
                            session["archived_run"] = archive_entry["run_index"]
                    game["runs"].append(archive_entry)
                    
                    # Reset game status for the new run
                    game["total_playtime"] = 0.0
                    game["completed"] = False
                    game["completed_at"] = None
                    game["rating"] = None
                    # Automatically put it back into active gameplay pool
                    game["category"] = "Currently Playing"
                    
                    found = True
                    updated_game = game
                    break
            if not found:
                raise ValueError("Game not found")
            self._save_data_unlocked(data)
            return updated_game

    def get_sessions(self):
        with self.lock:
            data = self._load_data_unlocked()
            sessions = data.get("sessions", [])
            return sorted(sessions, key=lambda s: s.get("start_time", ""), reverse=True)

    def add_session(self, game_id, game_name, start_time, end_time, total_duration, play_duration, idle_duration, pause_duration, manual=False, diary_entry="", tags=None, video_clip=None, session_id=None, quiet_segments=None):
        with self.lock:
            data = self._load_data_unlocked()

            if session_id:
                for session in data["sessions"]:
                    if session["id"] == session_id:
                        return session

            new_session = {
                "id": session_id or str(uuid.uuid4()),
                "quiet_segments": quiet_segments or [],
                "game_id": game_id,
                "game_name": game_name,
                "start_time": start_time,
                "end_time": end_time,
                "total_duration": float(total_duration),
                "play_duration": float(play_duration),
                "idle_duration": float(idle_duration),
                "pause_duration": float(pause_duration),
                "manual": manual,
                "diary_entry": diary_entry if diary_entry else "",
                "tags": tags if tags else [],
                "video_clip": video_clip if video_clip else "",
                "created_at": datetime.datetime.now().isoformat()
            }
            data["sessions"].append(new_session)
            
            # Update cumulative game playtime if this is an automatic session
            if not manual and game_id:
                for game in data.get("games", []):
                    if game["id"] == game_id:
                        game["total_playtime"] += float(play_duration)
                        break
            self._save_data_unlocked(data)
            return new_session

    def add_manual_session(self, game_id, game_name, start_time_iso, end_time_iso, play_duration_seconds, diary_entry="", tags=None, video_clip=None):
        with self.lock:
            data = self._load_data_unlocked()

            new_session = {
                "id": str(uuid.uuid4()),
                "game_id": game_id,
                "game_name": game_name,
                "start_time": start_time_iso,
                "end_time": end_time_iso,
                "total_duration": float(play_duration_seconds),
                "play_duration": float(play_duration_seconds),
                "idle_duration": 0.0,
                "pause_duration": 0.0,
                "manual": True,
                "diary_entry": diary_entry if diary_entry else "",
                "tags": tags if tags else [],
                "video_clip": video_clip if video_clip else "",
                "created_at": datetime.datetime.now().isoformat()
            }
            data["sessions"].append(new_session)
            
            if game_id:
                for game in data.get("games", []):
                    if game["id"] == game_id:
                        game["total_playtime"] += float(play_duration_seconds)
                        break
            self._save_data_unlocked(data)
            return new_session

    def update_session(self, session_id, play_duration=None, diary_entry=None, tags=None, video_clip=None):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for sess in data.get("sessions", []):
                if sess["id"] == session_id:
                    if play_duration is not None:
                        if not math.isfinite(float(play_duration)) or float(play_duration) < 0:
                            raise ValueError("Play duration must be finite and nonnegative")
                        diff = float(play_duration) - sess["play_duration"]
                        sess["play_duration"] = float(play_duration)
                        if sess.get("game_id") and not sess.get("archived_run"):
                            for game in data.get("games", []):
                                if game["id"] == sess["game_id"]:
                                    game["total_playtime"] += diff
                                    break
                    if diary_entry is not None:
                        sess["diary_entry"] = diary_entry.strip()
                    if tags is not None:
                        sess["tags"] = tags
                    if video_clip is not None:
                        sess["video_clip"] = video_clip
                    found = True
                    updated_sess = sess
                    break
            if not found:
                raise ValueError("Session not found")
            self._save_data_unlocked(data)
            return updated_sess

    def delete_session(self, session_id):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for sess in data.get("sessions", []):
                if sess["id"] == session_id:
                    if sess.get("game_id") and not sess.get("archived_run"):
                        for game in data.get("games", []):
                            if game["id"] == sess["game_id"]:
                                game["total_playtime"] -= sess["play_duration"]
                                if game["total_playtime"] < 0:
                                    game["total_playtime"] = 0.0
                                break
                    found = True
                    break
            if not found:
                raise ValueError("Session not found")
            data["sessions"] = [s for s in data["sessions"] if s["id"] != session_id]
            self._save_data_unlocked(data)

    def set_quiet_segment(self, session_id, segment_id, counted):
        with self.lock:
            data = self._load_data_unlocked()
            for session in data["sessions"]:
                if session["id"] != session_id:
                    continue
                for segment in session.get("quiet_segments", []):
                    if segment["id"] != segment_id:
                        continue
                    if segment["counted"] == counted:
                        return session
                    delta = segment["seconds"] if counted else -segment["seconds"]
                    if session["play_duration"] + delta < -1e-6 or session["idle_duration"] - delta < -1e-6:
                        raise ValueError("Adjust the edited session duration before changing this segment")
                    session["play_duration"] = max(0, session["play_duration"] + delta)
                    session["idle_duration"] = max(0, session["idle_duration"] - delta)
                    segment["counted"] = counted
                    for game in data["games"]:
                        if game["id"] != session.get("game_id"):
                            continue
                        if session.get("archived_run"):
                            for run in game.get("runs", []):
                                if run["run_index"] == session["archived_run"]:
                                    run["playtime"] = max(0, run["playtime"] + delta)
                                    break
                        else:
                            game["total_playtime"] = max(0, game["total_playtime"] + delta)
                        break
                    self._save_data_unlocked(data)
                    return session
            raise ValueError("Quiet segment not found")

    def update_session_diary(self, session_id, diary_entry):
        with self.lock:
            data = self._load_data_unlocked()
            found = False
            for sess in data.get("sessions", []):
                if sess["id"] == session_id:
                    sess["diary_entry"] = diary_entry.strip()
                    found = True
                    updated_sess = sess
                    break
            if not found:
                raise ValueError("Session not found")
            self._save_data_unlocked(data)
            return updated_sess

    def _update_registry_startup(self, enabled):
        import sys
        if sys.platform != "win32":
            return
        
        # Prevent unit tests / validation suite from corrupting system startup settings
        if "unittest" in sys.modules or "validate_tracker.py" in sys.argv[0]:
            return
            
        import winreg
        key_path = r"Software\Microsoft\Windows\CurrentVersion\Run"
        app_name = "PlayTimeTracker"
        
        # Determine executable path
        if getattr(sys, 'frozen', False):
            exe_path = f'"{sys.executable}"'
        else:
            exe_path = os.path.abspath(sys.argv[0])
            exe_path = f'"{sys.executable}" "{exe_path}"'

        try:
            key = winreg.OpenKey(winreg.HKEY_CURRENT_USER, key_path, 0, winreg.KEY_WRITE)
            if enabled:
                winreg.SetValueEx(key, app_name, 0, winreg.REG_SZ, exe_path)
            else:
                try:
                    winreg.DeleteValue(key, app_name)
                except FileNotFoundError:
                    pass
            winreg.CloseKey(key)
        except OSError as error:
            raise ValueError(f"Could not update Windows startup: {error}") from error

    def get_settings(self):
        with self.lock:
            data = self._load_data_unlocked()
            settings = data.get("settings", {})
            defaults = {
                "global_idle_threshold": 300.0,
                "theme": "dark",
                "port": 5000,
                "manual_pause": False,
                "first_launch": True,
                "language": "en",
                "auto_start": False,
                "discord_rpc_enabled": False,
                "break_alarm_interval": 0,
                "auto_backup_enabled": False
            }
            for k, v in defaults.items():
                if k not in settings:
                    settings[k] = v
            return settings

    def update_settings(self, new_settings):
        with self.lock:
            data = self._load_data_unlocked()
            current_settings = self.get_settings()
            for k, v in new_settings.items():
                if k == "global_idle_threshold":
                    current_settings[k] = float(v)
                elif k == "theme":
                    current_settings[k] = str(v)
                elif k == "port":
                    current_settings[k] = int(v)
                elif k == "manual_pause":
                    current_settings[k] = bool(v)
                elif k == "first_launch":
                    current_settings[k] = bool(v)
                elif k == "language":
                    current_settings[k] = str(v)
                elif k == "auto_start":
                    current_settings[k] = bool(v)
                    self._update_registry_startup(current_settings[k])
                elif k == "discord_rpc_enabled":
                    current_settings[k] = bool(v)
                elif k == "break_alarm_interval":
                    current_settings[k] = int(v)
                elif k == "auto_backup_enabled":
                    current_settings[k] = bool(v)
            data["settings"] = current_settings
            self._save_data_unlocked(data)
            return current_settings

    def get_series_list(self):
        with self.lock:
            data = self._load_data_unlocked()
            settings = data.get("settings", {})
            return settings.get("series_list", [])

    def add_series_name(self, name):
        with self.lock:
            data = self._load_data_unlocked()
            if "settings" not in data:
                data["settings"] = {}
            if "series_list" not in data["settings"]:
                data["settings"]["series_list"] = []
            
            clean_name = name.strip()
            if not clean_name:
                raise ValueError("Series name cannot be empty")
            
            # Case insensitive duplicate check
            lower_list = [s.lower() for s in data["settings"]["series_list"]]
            if clean_name.lower() in lower_list:
                return data["settings"]["series_list"]
                
            data["settings"]["series_list"].append(clean_name)
            self._save_data_unlocked(data)
            return data["settings"]["series_list"]

    def delete_series_name(self, name):
        with self.lock:
            data = self._load_data_unlocked()
            if "settings" not in data or "series_list" not in data["settings"]:
                return []
            
            clean_name = name.strip()
            data["settings"]["series_list"] = [s for s in data["settings"]["series_list"] if s.lower() != clean_name.lower()]
            self._save_data_unlocked(data)
            return data["settings"]["series_list"]

    def reorder_games(self, ordered_ids):
        with self.lock:
            data = self._load_data_unlocked()
            games_list = data.get("games", [])
            games_by_id = {g["id"]: g for g in games_list}
            
            new_games_list = []
            for g_id in ordered_ids:
                if g_id in games_by_id:
                    new_games_list.append(games_by_id[g_id])
            
            # Safety check: keep any games not specified in reordering
            for g in games_list:
                if g["id"] not in ordered_ids:
                    new_games_list.append(g)
            
            data["games"] = new_games_list
            self._save_data_unlocked(data)

    def mark_onboarded(self):
        with self.lock:
            data = self._load_data_unlocked()
            settings = self.get_settings()
            settings["first_launch"] = False
            data["settings"] = settings
            self._save_data_unlocked(data)
            return settings

    def import_data(self, imported_dict):
        if not isinstance(imported_dict, dict):
            raise ValueError("Imported data must be a dictionary")
        for key, expected_type in (("games", list), ("sessions", list), ("settings", dict)):
            if not isinstance(imported_dict.get(key), expected_type):
                raise ValueError(f"Invalid backup field: {key}")
        for game in imported_dict["games"]:
            if not isinstance(game, dict) or not all(key in game for key in ("id", "name", "process_name", "total_playtime")):
                raise ValueError("Invalid game in backup")
        for session in imported_dict["sessions"]:
            if not isinstance(session, dict) or not all(key in session for key in ("id", "start_time", "play_duration")):
                raise ValueError("Invalid session in backup")
        with self.lock:
            self._save_data_unlocked(imported_dict)
