from flask import Flask, jsonify, request, render_template, send_from_directory, send_file
import datetime
import os
import sys
import math
import uuid

def get_root_dir():
    if getattr(sys, 'frozen', False):
        return sys._MEIPASS
    return os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def create_app(db, tracker):
    root = get_root_dir()
    static_folder = os.path.join(root, "app", "web", "static")
    template_folder = os.path.join(root, "app", "web", "templates")
    
    app = Flask(
        __name__,
        static_folder=static_folder,
        template_folder=template_folder
    )

    @app.route("/")
    def index():
        return render_template("index.html")

    @app.route("/api/games", methods=["GET"])
    def get_games():
        games = db.get_games()
        active = tracker.get_active_sessions()
        
        enriched_games = []
        for game in games:
            g_copy = game.copy()
            g_id = game["id"]
            
            is_running = g_id in active
            g_copy["is_running"] = is_running
            g_copy["live_session"] = active[g_id] if is_running else None
            if is_running:
                g_copy["total_playtime"] += active[g_id]["play_duration"]

            enriched_games.append(g_copy)

        return jsonify(enriched_games)

    @app.route("/api/games", methods=["POST"])
    def add_game():
        data = request.get_json(silent=True) or {}
        name = data.get("name")
        process_name = data.get("process_name")
        idle_threshold = data.get("idle_threshold")
        window_title = data.get("window_title")
        cover_art = data.get("cover_art")
        playtime_goal = data.get("playtime_goal")
        platform = data.get("platform")
        guide_url = data.get("guide_url")
        soundtrack_url = data.get("soundtrack_url")
        cpu_priority = data.get("cpu_priority")
        power_plan = data.get("power_plan")
        save_path = data.get("save_path")
        auto_backup = data.get("auto_backup")
        launch_path = data.get("launch_path")
        category = data.get("category")
        series = data.get("series")

        if not name or not process_name:
            return jsonify({"error": "Name and process name are required"}), 400

        try:
            new_game = db.add_game(
                name, process_name, idle_threshold, window_title, cover_art, playtime_goal, platform,
                guide_url=guide_url, soundtrack_url=soundtrack_url, cpu_priority=cpu_priority,
                power_plan=power_plan, save_path=save_path, auto_backup=auto_backup, launch_path=launch_path,
                category=category, series=series
            )
            return jsonify(new_game), 201
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    @app.route("/api/games/import-csv", methods=["POST"])
    def import_games_csv():
        import csv
        import io

        upload = request.files.get("library")
        if upload is None:
            return jsonify({"error": "Select a CSV file"}), 400
        try:
            content = upload.stream.read(2_000_001)
            if len(content) > 2_000_000:
                return jsonify({"error": "CSV must be smaller than 2 MB"}), 400
            reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
            if not {"name", "process_name"}.issubset(reader.fieldnames or ()):
                return jsonify({"error": "CSV requires name and process_name columns"}), 400
            imported, skipped = 0, []
            for number, row in enumerate(reader, start=2):
                name, process = (row.get(key) or "" for key in ("name", "process_name"))
                if not name.strip() or not process.strip():
                    skipped.append(number)
                    continue
                try:
                    db.add_game(name, process, window_title=row.get("window_title"),
                                platform=row.get("platform"), category=row.get("category"),
                                series=row.get("series"), launch_path=row.get("launch_path"))
                    imported += 1
                except ValueError:
                    skipped.append(number)
        except (UnicodeError, csv.Error) as error:
            return jsonify({"error": str(error)}), 400
        return jsonify({"imported": imported, "skipped": skipped})

    @app.route("/api/games/<game_id>", methods=["PUT"])
    def update_game(game_id):
        data = request.get_json(silent=True) or {}
        name = data.get("name")
        process_name = data.get("process_name")
        idle_threshold = data.get("idle_threshold")
        total_playtime = data.get("total_playtime")
        window_title = data.get("window_title")
        cover_art = data.get("cover_art")
        playtime_goal = data.get("playtime_goal")
        platform = data.get("platform")
        guide_url = data.get("guide_url")
        soundtrack_url = data.get("soundtrack_url")
        cpu_priority = data.get("cpu_priority")
        power_plan = data.get("power_plan")
        save_path = data.get("save_path")
        auto_backup = data.get("auto_backup")
        launch_path = data.get("launch_path")
        category = data.get("category")
        series = data.get("series")

        try:
            updated = db.update_game(
                game_id, 
                name=name, 
                process_name=process_name, 
                idle_threshold=idle_threshold,
                total_playtime=total_playtime,
                window_title=window_title,
                cover_art=cover_art,
                playtime_goal=playtime_goal,
                platform=platform,
                guide_url=guide_url,
                soundtrack_url=soundtrack_url,
                cpu_priority=cpu_priority,
                power_plan=power_plan,
                save_path=save_path,
                auto_backup=auto_backup,
                launch_path=launch_path,
                category=category,
                series=series,
                inherits_idle_threshold=("idle_threshold" in data and idle_threshold is None) if "idle_threshold" in data else None,
            )
            return jsonify(updated)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    @app.route("/api/games/<game_id>", methods=["DELETE"])
    def delete_game(game_id):
        try:
            db.delete_game(game_id)
            return jsonify({"success": True})
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/games/<game_id>/complete", methods=["POST"])
    def complete_game(game_id):
        data = request.get_json(silent=True) or {}
        completed = data.get("completed", True)
        try:
            if completed and hasattr(tracker, "finish_game"):
                updated = tracker.finish_game(game_id, lambda: db.complete_game(game_id, completed))
            else:
                updated = db.complete_game(game_id, completed)
            return jsonify(updated)
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/games/<game_id>/rate", methods=["POST"])
    def rate_game(game_id):
        data = request.get_json(silent=True) or {}
        rating = data.get("rating")
        try:
            updated = db.rate_game(game_id, rating)
            return jsonify(updated)
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/games/<game_id>/new-run", methods=["POST"])
    def start_new_run(game_id):
        try:
            if hasattr(tracker, "finish_game"):
                updated = tracker.finish_game(game_id, lambda: db.start_new_run(game_id))
            else:
                updated = db.start_new_run(game_id)
            return jsonify(updated)
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/games/<game_id>/launch", methods=["POST"])
    def launch_game(game_id):
        game = db.get_game(game_id)
        if not game:
            return jsonify({"error": "Game not found"}), 404
        
        target = game.get("launch_path", "").strip()
        if not target:
            sp = game.get("save_path", "").strip()
            if sp and (sp.endswith(".exe") or sp.endswith(".lnk") or sp.startswith("steam://")):
                target = sp
        
        if not target:
            target = game.get("process_name")
            
        if not target:
            return jsonify({"error": "No launch path or process configured"}), 400
            
        try:
            # If target is just a raw process name (e.g. 'witcher3.exe') without directory paths or protocols,
            # os.startfile will throw FileNotFoundError unless it's in the system PATH.
            if not os.path.isabs(target) and not target.startswith("steam://") and not ("\\" in target or "/" in target):
                raise FileNotFoundError(f"Raw process name '{target}' is not a launchable path.")
                
            os.startfile(target)
            return jsonify({"success": True, "launched": target})
        except FileNotFoundError:
            return jsonify({
                "error": f"Could not find or launch target '{target}'. Please edit this game and configure the 'Launch Target' field in Settings with the absolute path to the game executable (e.g. C:\\Games\\SpiderMan2\\Spider-Man2.exe) or launcher protocol."
            }), 400
        except Exception as e:
            return jsonify({"error": f"Failed to launch game: {str(e)}"}), 500

    @app.route("/api/games/search-cover", methods=["GET"])
    def search_cover():
        query = request.args.get("query", "").strip()
        if not query:
            return jsonify([])
        
        import urllib.request
        import urllib.parse
        import json
        try:
            url = f"https://store.steampowered.com/api/storesearch/?term={urllib.parse.quote(query)}&l=english&cc=US"
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=5) as response:
                res_data = json.loads(response.read().decode('utf-8'))
            
            items = res_data.get("items", [])
            results = []
            for item in items:
                appid = item.get("id")
                cover_url_2x = f"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{appid}/library_600x900_2x.jpg"
                cover_url_1x = f"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{appid}/library_600x900.jpg"
                header_url = f"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{appid}/header.jpg"
                results.append({
                    "title": item.get("name"),
                    "cover_url_2x": cover_url_2x,
                    "cover_url_1x": cover_url_1x,
                    "header_url": header_url,
                    "fallback_url": item.get("tiny_image")
                })
            return jsonify(results)
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @app.route("/api/games/reorder", methods=["POST"])
    def reorder_games():
        data = request.get_json(silent=True) or {}
        ordered_ids = data.get("ordered_ids", [])
        if not ordered_ids:
            return jsonify({"error": "No ordered IDs provided"}), 400
        try:
            db.reorder_games(ordered_ids)
            return jsonify({"success": True})
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @app.route("/api/sessions", methods=["GET"])
    def get_sessions():
        sessions = db.get_sessions()
        return jsonify(sessions)

    @app.route("/api/sessions/manual", methods=["POST"])
    def add_manual_session():
        data = request.get_json(silent=True) or {}
        game_id = data.get("game_id")
        game_name = data.get("game_name")
        start_time = data.get("start_time")
        end_time = data.get("end_time")
        play_duration = data.get("play_duration")
        diary_entry = data.get("diary_entry", "")
        tags = data.get("tags", [])
        video_clip = data.get("video_clip", "")

        if not game_name or not start_time or not end_time or play_duration is None:
            return jsonify({"error": "Game name, start time, end time, and duration are required"}), 400

        try:
            start = datetime.datetime.fromisoformat(start_time.replace("Z", "+00:00"))
            end = datetime.datetime.fromisoformat(end_time.replace("Z", "+00:00"))
            duration = float(play_duration)
            if end < start or not math.isfinite(duration) or duration < 0:
                return jsonify({"error": "Invalid date range or duration"}), 400
        except (TypeError, ValueError, AttributeError):
            return jsonify({"error": "Invalid date format. Use ISO format (YYYY-MM-DDTHH:MM)"}), 400

        session = db.add_manual_session(
            game_id=game_id if game_id else None,
            game_name=game_name,
            start_time_iso=start_time,
            end_time_iso=end_time,
            play_duration_seconds=duration,
            diary_entry=diary_entry,
            tags=tags,
            video_clip=video_clip
        )
        return jsonify(session), 201

    @app.route("/api/sessions/<session_id>/quiet/<segment_id>", methods=["PUT"])
    def set_quiet_segment(session_id, segment_id):
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or not isinstance(payload.get("counted"), bool):
            return jsonify({"error": "A boolean counted field is required"}), 400
        try:
            return jsonify(db.set_quiet_segment(session_id, segment_id, payload["counted"]))
        except ValueError as error:
            return jsonify({"error": str(error)}), 409

    @app.route("/api/games/<game_id>/quiet/<segment_id>/undo", methods=["POST"])
    def undo_quiet_adjustment(game_id, segment_id):
        try:
            tracker.undo_quiet_adjustment(game_id, segment_id)
        except ValueError as error:
            return jsonify({"error": str(error)}), 404
        return jsonify({"success": True})

    @app.route("/api/sessions/<session_id>/diary", methods=["POST"])
    def update_session_diary(session_id):
        data = request.get_json(silent=True) or {}
        diary_entry = data.get("diary_entry", "")
        try:
            updated = db.update_session_diary(session_id, diary_entry)
            return jsonify(updated)
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/sessions/<session_id>", methods=["PUT"])
    def update_session(session_id):
        data = request.get_json(silent=True) or {}
        play_duration = data.get("play_duration")
        diary_entry = data.get("diary_entry")
        tags = data.get("tags")
        video_clip = data.get("video_clip")
        
        try:
            updated = db.update_session(
                session_id,
                play_duration=play_duration,
                diary_entry=diary_entry,
                tags=tags,
                video_clip=video_clip
            )
            return jsonify(updated)
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/sessions/<session_id>", methods=["DELETE"])
    def delete_session(session_id):
        try:
            db.delete_session(session_id)
            return jsonify({"success": True})
        except ValueError as e:
            return jsonify({"error": str(e)}), 404

    @app.route("/api/sessions/upload-video", methods=["POST"])
    def upload_video():
        if 'video' not in request.files:
            return jsonify({"error": "No video file provided"}), 400
        
        file = request.files['video']
        if file.filename == '':
            return jsonify({"error": "No selected file"}), 400
            
        db_dir = os.path.dirname(os.path.abspath(db.file_path))
        clips_dir = os.path.join(db_dir, "clips")
        os.makedirs(clips_dir, exist_ok=True)
        
        filename = f"clip_{uuid.uuid4().hex}.mp4"
        dest_path = os.path.join(clips_dir, filename)
        file.save(dest_path)
        
        return jsonify({"success": True, "filename": filename})

    @app.route("/clips/<filename>")
    def serve_clip(filename):
        db_dir = os.path.dirname(os.path.abspath(db.file_path))
        clips_dir = os.path.join(db_dir, "clips")
        return send_from_directory(clips_dir, filename)

    @app.route("/api/system/purge-ram", methods=["POST"])
    def purge_ram():
        import ctypes
        try:
            if not ctypes.windll.psapi.EmptyWorkingSet(ctypes.c_void_p(-1)):
                raise ctypes.WinError()
            return jsonify({"success": True, "message": "Tracker working set trimmed."})
        except Exception as e:
            return jsonify({"success": False, "error": str(e)}), 500

    @app.route("/api/system/controllers", methods=["GET"])
    def get_controllers():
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
                return jsonify({"connected": False})
            
            bat = XINPUT_BATTERY_INFORMATION()
            res = xinput.XInputGetBatteryInformation(0, 0, ctypes.byref(bat))
            if res == 0:
                types = {0: "disconnected", 1: "wired", 2: "alkaline", 3: "nimh"}
                levels = {0: "empty", 1: "low", 2: "medium", 3: "full"}
                return jsonify({
                    "connected": bat.BatteryType != 0,
                    "type": types.get(bat.BatteryType, "unknown"),
                    "level": levels.get(bat.BatteryLevel, "unknown")
                })
        except Exception as e:
            return jsonify({"error": str(e)}), 500
        return jsonify({"connected": False})

    @app.route("/api/system/scan-roms", methods=["POST"])
    def scan_roms():
        data = request.get_json(silent=True) or {}
        folder_path = data.get("path", "").strip()
        emulator_exe = data.get("emulator_exe", "rpcs3.exe").strip()
        platform = data.get("platform", "Emulator").strip()
        
        if not folder_path or not os.path.exists(folder_path):
            return jsonify({"error": "Invalid folder path"}), 400
            
        extensions = {".iso", ".bin", ".rom", ".nds", ".pkg", ".gba", ".sfc", ".nes", ".3ds", ".wua", ".xci"}
        discovered = []
        
        try:
            for root, dirs, files in os.walk(folder_path):
                for file in files:
                    name, ext = os.path.splitext(file)
                    if ext.lower() in extensions:
                        try:
                            new_game = db.add_game(
                                name=name,
                                process_name=emulator_exe,
                                idle_threshold=None,
                                window_title=name,
                                cover_art=None,
                                playtime_goal=None,
                                platform=platform,
                                launch_path=os.path.join(root, file),
                            )
                            discovered.append(new_game)
                        except ValueError:
                            pass
            return jsonify({"success": True, "count": len(discovered), "games": discovered})
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @app.route("/api/system/windows")
    def running_windows():
        import psutil
        from app.backend.win_api import list_process_windows

        names = {process.info["pid"]: process.info["name"] for process in psutil.process_iter(["pid", "name"])}
        return jsonify([{"process_name": names[pid], "title": title}
                        for pid, title in list_process_windows() if names.get(pid)])

    @app.route("/api/status", methods=["GET"])
    def get_status():
        active = tracker.get_active_sessions()
        settings = db.get_settings()
        
        from app.backend.win_api import get_system_idle_time
        sys_idle = get_system_idle_time()
        
        return jsonify({
            "active_sessions": active,
            "manual_pause": settings.get("manual_pause", False),
            "system_idle": sys_idle
        })

    @app.route("/api/pause", methods=["POST"])
    def toggle_pause():
        data = request.get_json(silent=True) or {}
        settings = db.get_settings()
        current_pause = settings.get("manual_pause", False)
        new_pause = data.get("manual_pause", not current_pause)
        
        updated = db.update_settings({"manual_pause": new_pause})
        return jsonify({"manual_pause": updated.get("manual_pause", False)})

    @app.route("/api/settings", methods=["GET", "POST"])
    def manage_settings():
        if request.method == "POST":
            data = request.get_json(silent=True) or {}
            try:
                updated = db.update_settings(data)
            except (TypeError, ValueError) as error:
                return jsonify({"error": str(error)}), 400
            return jsonify(updated)
        else:
            return jsonify(db.get_settings())

    @app.route("/api/settings/onboarded", methods=["POST"])
    def mark_onboarded():
        updated = db.mark_onboarded()
        return jsonify(updated)

    @app.route("/api/settings/backup", methods=["GET"])
    def export_backup():
        try:
            from io import BytesIO
            with db.lock:
                with open(db.file_path, "rb") as backup:
                    snapshot = BytesIO(backup.read())
            return send_file(snapshot, as_attachment=True, download_name="playtime_backup.json", mimetype="application/json")
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @app.route("/api/settings/restore", methods=["POST"])
    def import_backup():
        import json
        if request.files and "backup_file" in request.files:
            file = request.files["backup_file"]
            try:
                imported_dict = json.load(file)
            except Exception as e:
                return jsonify({"error": f"Invalid JSON file format: {str(e)}"}), 400
        else:
            imported_dict = request.get_json(silent=True)
        
        if not imported_dict:
            return jsonify({"error": "No backup data provided"}), 400
            
        try:
            db.import_data(imported_dict)
            return jsonify({"success": True})
        except Exception as e:
            return jsonify({"error": str(e)}), 400

    @app.route("/api/settings/series", methods=["GET"])
    def get_settings_series():
        return jsonify(db.get_series_list())

    @app.route("/api/settings/series", methods=["POST"])
    def add_settings_series():
        data = request.get_json(silent=True) or {}
        name = data.get("name")
        if not name:
            return jsonify({"error": "Name is required"}), 400
        try:
            series_list = db.add_series_name(name)
            return jsonify(series_list)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    @app.route("/api/settings/series", methods=["DELETE"])
    def delete_settings_series():
        data = request.get_json(silent=True) or {}
        name = data.get("name")
        if not name:
            return jsonify({"error": "Name is required"}), 400
        try:
            series_list = db.delete_series_name(name)
            return jsonify(series_list)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    @app.route("/api/system/select-file", methods=["POST"])
    def select_file():
        import tkinter as tk
        from tkinter import filedialog
        
        try:
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            
            file_path = filedialog.askopenfilename(
                parent=root,
                title="Select Game Executable / Shortcut",
                filetypes=[("Launchable Files", "*.exe;*.lnk;*.bat;*.cmd"), ("All Files", "*.*")]
            )
            root.destroy()
            
            if file_path:
                file_path = os.path.normpath(file_path)
                return jsonify({"success": True, "path": file_path})
            return jsonify({"success": False, "path": ""})
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    @app.route("/api/system/select-folder", methods=["POST"])
    def select_folder():
        import tkinter as tk
        from tkinter import filedialog
        
        try:
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            
            folder_path = filedialog.askdirectory(
                parent=root,
                title="Select Saves Folder for Backups"
            )
            root.destroy()
            
            if folder_path:
                folder_path = os.path.normpath(folder_path)
                return jsonify({"success": True, "path": folder_path})
            return jsonify({"success": False, "path": ""})
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    return app
