import os
import sys
import unittest
import json
import datetime

# Add workspace folder to search paths
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.backend.database import Database
from app.backend.server import create_app

class DummyTracker:
    def __init__(self):
        self.active = {}
    def get_active_sessions(self):
        return self.active

class TestPlayTimeTracker(unittest.TestCase):
    def setUp(self):
        self.db_path = "test_data.json"
        if os.path.exists(self.db_path):
            os.remove(self.db_path)
        self.db = Database(self.db_path)
        self.tracker = DummyTracker()
        self.app = create_app(self.db, self.tracker)
        self.client = self.app.test_client()

    def tearDown(self):
        if os.path.exists(self.db_path):
            os.remove(self.db_path)

    def test_database_operations(self):
        # 1. Add game
        game = self.db.add_game("Half-Life 2", "hl2.exe", 300.0)
        self.assertIsNotNone(game["id"])
        self.assertEqual(game["name"], "Half-Life 2")
        self.assertEqual(game["process_name"], "hl2.exe")
        self.assertEqual(game["total_playtime"], 0.0)

        # 2. Duplicate prevention
        with self.assertRaises(ValueError):
            self.db.add_game("HL2 Dupe", "hl2.exe")

        # Emulator support: same process name but different window filters allowed
        emu_game1 = self.db.add_game("Demon's Souls", "rpcs3.exe", window_title="Demon's Souls")
        emu_game2 = self.db.add_game("Persona 5", "rpcs3.exe", window_title="Persona 5")
        self.assertEqual(emu_game1["window_title"], "Demon's Souls")
        self.assertEqual(emu_game2["window_title"], "Persona 5")

        # Same process and same window title filter should block
        with self.assertRaises(ValueError):
            self.db.add_game("Demon's Souls Duplicate", "rpcs3.exe", window_title="Demon's Souls")

        # 3. Get games
        games = self.db.get_games()
        self.assertEqual(len(games), 3)

        # 4. Edit game
        updated = self.db.update_game(game["id"], name="Half-Life 2: Update", idle_threshold=600.0)
        self.assertEqual(updated["name"], "Half-Life 2: Update")
        self.assertEqual(updated["idle_threshold"], 600.0)

        # 5. Delete game
        self.db.delete_game(game["id"])
        games = self.db.get_games()
        self.assertEqual(len(games), 2)

    def test_session_logging(self):
        game = self.db.add_game("Test Game", "test.exe")
        start = (datetime.datetime.now() - datetime.timedelta(hours=1)).isoformat()
        end = datetime.datetime.now().isoformat()
        
        # Add automatic session
        sess = self.db.add_session(
            game_id=game["id"],
            game_name=game["name"],
            start_time=start,
            end_time=end,
            total_duration=3600.0,
            play_duration=3000.0,
            idle_duration=600.0,
            pause_duration=0.0
        )
        self.assertEqual(sess["play_duration"], 3000.0)
        
        # Check cumulative time updated
        game_updated = self.db.get_game(game["id"])
        self.assertEqual(game_updated["total_playtime"], 3000.0)

        # Add manual session
        sess_manual = self.db.add_manual_session(
            game_id=game["id"],
            game_name=game["name"],
            start_time_iso=start,
            end_time_iso=end,
            play_duration_seconds=1800.0
        )
        self.assertTrue(sess_manual["manual"])
        
        # Check cumulative time updated again
        game_updated = self.db.get_game(game["id"])
        self.assertEqual(game_updated["total_playtime"], 4800.0)

    def test_api_endpoints(self):
        # Add a game via API
        res = self.client.post('/api/games', json={"name": "Portal", "process_name": "portal.exe", "window_title": "Portal 1"})
        self.assertEqual(res.status_code, 201)
        data = json.loads(res.data)
        self.assertEqual(data["name"], "Portal")
        self.assertEqual(data["window_title"], "Portal 1")
        game_id = data["id"]

        # Get games via API
        res = self.client.get('/api/games')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["name"], "Portal")

        # Get status via API
        res = self.client.get('/api/status')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertIn("active_sessions", data)
        self.assertFalse(data["manual_pause"])

        # Toggle pause via API
        res = self.client.post('/api/pause')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertTrue(data["manual_pause"])

        # Edit game settings via API
        res = self.client.post('/api/settings', json={"global_idle_threshold": 120.0})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["global_idle_threshold"], 120.0)

        # Complete game via API
        res = self.client.post(f'/api/games/{game_id}/complete', json={"completed": True})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertTrue(data["completed"])
        self.assertIsNotNone(data["completed_at"])

        # Reopen game via API
        res = self.client.post(f'/api/games/{game_id}/complete', json={"completed": False})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertFalse(data["completed"])
        self.assertIsNone(data["completed_at"])

        # Check default first launch flag is True and language is 'en'
        settings = self.db.get_settings()
        self.assertTrue(settings["first_launch"])
        self.assertEqual(settings["language"], "en")

        # Trigger completed onboarding via API
        res = self.client.post('/api/settings/onboarded')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertFalse(data["first_launch"])

        # Change language to 'vi' via settings API
        res = self.client.post('/api/settings', json={"language": "vi"})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["language"], "vi")

    def test_new_features(self):
        # 1. Add game with new fields via database
        game = self.db.add_game(
            name="The Witcher 3",
            process_name="witcher3.exe",
            platform="Steam",
            playtime_goal=100.0,
            cover_art="data:image/png;base64,ABCDEF"
        )
        self.assertEqual(game["platform"], "Steam")
        self.assertEqual(game["playtime_goal"], 100.0)
        self.assertEqual(game["cover_art"], "data:image/png;base64,ABCDEF")

        # 2. Add game with new fields via API
        res = self.client.post('/api/games', json={
            "name": "Cyberpunk 2077",
            "process_name": "Cyberpunk2077.exe",
            "platform": "GOG",
            "playtime_goal": 80.0,
            "cover_art": "data:image/png;base64,XYZ"
        })
        self.assertEqual(res.status_code, 201)
        data = json.loads(res.data)
        self.assertEqual(data["platform"], "GOG")
        self.assertEqual(data["playtime_goal"], 80.0)
        self.assertEqual(data["cover_art"], "data:image/png;base64,XYZ")
        game_id = data["id"]

        # 3. Edit game via API
        res = self.client.put(f'/api/games/{game_id}', json={
            "name": "Cyberpunk 2077 Ultimate",
            "process_name": "Cyberpunk2077.exe",
            "idle_threshold": 300.0,
            "total_playtime": 3600.0,
            "platform": "Steam",
            "playtime_goal": 150.0,
            "cover_art": "data:image/png;base64,XYZ_NEW"
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["name"], "Cyberpunk 2077 Ultimate")
        self.assertEqual(data["platform"], "Steam")
        self.assertEqual(data["playtime_goal"], 150.0)
        self.assertEqual(data["cover_art"], "data:image/png;base64,XYZ_NEW")

        # 4. Add session and save diary entry
        start = (datetime.datetime.now() - datetime.timedelta(hours=1)).isoformat()
        end = datetime.datetime.now().isoformat()
        sess = self.db.add_session(
            game_id=game_id,
            game_name="Cyberpunk 2077 Ultimate",
            start_time=start,
            end_time=end,
            total_duration=3600.0,
            play_duration=3000.0,
            idle_duration=600.0,
            pause_duration=0.0
        )
        sess_id = sess["id"]
        
        # Save diary via API
        res = self.client.post(f'/api/sessions/{sess_id}/diary', json={"diary_entry": "Completed the introductory heist!"})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["diary_entry"], "Completed the introductory heist!")

        # 5. Toggle auto-start with Windows via settings API
        res = self.client.post('/api/settings', json={"auto_start": True})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertTrue(data["auto_start"])

    def test_version_1_2_features(self):
        # 1. Add game with 1.2 fields
        game = self.db.add_game(
            name="Super Mario 64",
            process_name="project64.exe",
            window_title="Super Mario 64",
            platform="Emulator",
            guide_url="https://mariowiki.com",
            soundtrack_url="https://youtube.com/watch?v=123",
            cpu_priority="high",
            power_plan="Plan-GUID-123",
            save_path="C:\\Saves\\SM64",
            auto_backup=True,
            launch_path="C:\\Roms\\SM64.z64"
        )
        self.assertEqual(game["guide_url"], "https://mariowiki.com")
        self.assertEqual(game["cpu_priority"], "high")
        self.assertEqual(game["power_plan"], "Plan-GUID-123")
        self.assertEqual(game["save_path"], "C:\\Saves\\SM64")
        self.assertTrue(game["auto_backup"])
        self.assertEqual(game["launch_path"], "C:\\Roms\\SM64.z64")

        # 2. Add session with tags and video_clip
        start = (datetime.datetime.now() - datetime.timedelta(hours=1)).isoformat()
        end = datetime.datetime.now().isoformat()
        sess = self.db.add_session(
            game_id=game["id"],
            game_name="Super Mario 64",
            start_time=start,
            end_time=end,
            total_duration=1200.0,
            play_duration=1000.0,
            idle_duration=200.0,
            pause_duration=0.0
        )
        sess_id = sess["id"]
        
        # Update session tags and video_clip
        updated_sess = self.db.update_session(sess_id, diary_entry="A nice star run!", tags=["n64", "classic"], video_clip="sm64_clip.mp4")
        self.assertEqual(updated_sess["tags"], ["n64", "classic"])
        self.assertEqual(updated_sess["video_clip"], "sm64_clip.mp4")

        # 3. Test API PUT /api/sessions/<id>
        res = self.client.put(f'/api/sessions/{sess_id}', json={
            "diary_entry": "A legendary star run!",
            "tags": ["n64", "retro"],
            "video_clip": "sm64_edited.mp4"
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["diary_entry"], "A legendary star run!")
        self.assertEqual(data["tags"], ["n64", "retro"])
        self.assertEqual(data["video_clip"], "sm64_edited.mp4")

        # 4. Test RAM purge endpoint
        res = self.client.post('/api/system/purge-ram')
        self.assertIn(res.status_code, [200, 500])

        # 5. Test cover art search endpoint
        res = self.client.get('/api/games/search-cover?query=Mario')
        self.assertIn(res.status_code, [200, 500])
        if res.status_code == 200:
            data = json.loads(res.data)
            self.assertTrue(isinstance(data, list))

        # 6. Test session deletion API
        res = self.client.delete(f'/api/sessions/{sess_id}')
        self.assertEqual(res.status_code, 200)
        
        # Verify session is deleted in db
        sessions = self.db.get_sessions()
        self.assertFalse(any(s["id"] == sess_id for s in sessions))

    def test_version_1_3_features(self):
        # 1. Add game with category
        game = self.db.add_game(
            name="Hades II",
            process_name="hades2.exe",
            category="Backlog"
        )
        self.assertEqual(game["category"], "Backlog")

        # 2. Update category via API PUT /api/games/<id>
        res = self.client.put(f'/api/games/{game["id"]}', json={
            "category": "Currently Playing"
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["category"], "Currently Playing")

        # 3. Add session and modify playtime duration via PUT /api/sessions/<id>
        start = (datetime.datetime.now() - datetime.timedelta(hours=1)).isoformat()
        end = datetime.datetime.now().isoformat()
        sess = self.db.add_session(
            game_id=game["id"],
            game_name="Hades II",
            start_time=start,
            end_time=end,
            total_duration=1200.0,
            play_duration=1000.0,
            idle_duration=200.0,
            pause_duration=0.0
        )
        sess_id = sess["id"]

        # Modify playtime duration to 1500 seconds (25 mins)
        res = self.client.put(f'/api/sessions/{sess_id}', json={
            "play_duration": 1500.0
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["play_duration"], 1500.0)

        # Verify game total playtime updated in database
        g = self.db.get_game(game["id"])
        self.assertEqual(g["total_playtime"], 1500.0)

        # 4. Backup & Restore APIs
        res = self.client.get('/api/settings/backup')
        self.assertEqual(res.status_code, 200)
        backup_data = json.loads(res.data)
        self.assertIn("games", backup_data)
        self.assertIn("sessions", backup_data)
        self.assertIn("settings", backup_data)

        # Try restoring the backup
        res = self.client.post('/api/settings/restore', json=backup_data)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(json.loads(res.data)["success"])

    def test_rating_and_new_run_features(self):
        # 1. Add game and mark completed
        game = self.db.add_game(
            name="Test Game For Rating",
            process_name="test_rating.exe"
        )
        self.db.update_game(game["id"], total_playtime=3600.0) # 1 hour
        self.db.complete_game(game["id"], completed=True)
        
        # Verify it has completed status and default None rating
        g = self.db.get_game(game["id"])
        self.assertTrue(g["completed"])
        self.assertIsNone(g.get("rating"))
        self.assertEqual(g["total_playtime"], 3600.0)

        # 2. Rate game via API POST /api/games/<id>/rate
        res = self.client.post(f'/api/games/{g["id"]}/rate', json={
            "rating": 8.5
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["rating"], 8.5)
        
        # Verify db updated
        g = self.db.get_game(game["id"])
        self.assertEqual(g["rating"], 8.5)

        # 3. Start a new run via API POST /api/games/<id>/new-run
        res = self.client.post(f'/api/games/{g["id"]}/new-run')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        
        # Check active properties are reset
        self.assertEqual(data["total_playtime"], 0.0)
        self.assertFalse(data["completed"])
        self.assertIsNone(data["completed_at"])
        self.assertIsNone(data["rating"])
        self.assertEqual(data["category"], "Currently Playing")
        
        # Check archive is created
        self.assertEqual(len(data["runs"]), 1)
        self.assertEqual(data["runs"][0]["run_index"], 1)
        self.assertEqual(data["runs"][0]["playtime"], 3600.0)
        self.assertEqual(data["runs"][0]["rating"], 8.5)

    def test_series_features(self):
        # 1. Add game with series via API POST /api/games
        res = self.client.post('/api/games', json={
            "name": "Portal 2",
            "process_name": "portal2.exe",
            "series": "Portal"
        })
        self.assertEqual(res.status_code, 201)
        data = json.loads(res.data)
        self.assertEqual(data["series"], "Portal")
        game_id = data["id"]
        
        # 2. Update series via API PUT /api/games/<game_id>
        res = self.client.put(f'/api/games/{game_id}', json={
            "series": "Portal Franchise"
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data["series"], "Portal Franchise")
        
        # Verify db updated
        g = self.db.get_game(game_id)
        self.assertEqual(g["series"], "Portal Franchise")

    def test_global_series_management(self):
        # 1. Get initial empty series list
        res = self.client.get('/api/settings/series')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data, [])

        # 2. Add a new series name
        res = self.client.post('/api/settings/series', json={"name": "Dark Souls"})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data, ["Dark Souls"])

        # 3. Add a duplicate series name (should prevent duplicate, case-insensitive)
        res = self.client.post('/api/settings/series', json={"name": "dark souls "})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data, ["Dark Souls"])

        # 4. Add another series name
        res = self.client.post('/api/settings/series', json={"name": "Halo"})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertIn("Dark Souls", data)
        self.assertIn("Halo", data)

        # 5. Delete a series name
        res = self.client.delete('/api/settings/series', json={"name": "dark souls"})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertEqual(data, ["Halo"])

    def test_title_normalization(self):
        from app.backend.win_api import matches_window_title, normalize_title
        
        # Test emulator titles with dynamic FPS and firmware tags
        rpcs3_title = "RPCS3 v0.0.35-17482-62bbfae0 Alpha | master | FW 4.91 | God of War: Ascension™ [BCUS98232] | 59.98 FPS"
        self.assertTrue(matches_window_title(rpcs3_title, "God of War Ascension"))
        self.assertTrue(matches_window_title(rpcs3_title, "god of war: ascension"))
        self.assertTrue(matches_window_title(rpcs3_title, "BCUS98232"))
        
        # Test special characters and dashes
        spider_title = "Marvel's Spider-Man: Miles Morales™ (DX12)"
        self.assertTrue(matches_window_title(spider_title, "Spider-Man Miles Morales"))
        self.assertTrue(matches_window_title(spider_title, "spider man"))
        
        # Test negative match
        self.assertFalse(matches_window_title(rpcs3_title, "Dark Souls"))

    def test_pause_api(self):
        # 1. Check initial pause state
        res = self.client.get('/api/status')
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertFalse(data["manual_pause"])

        # 2. Toggle pause on
        res = self.client.post('/api/pause', json={"manual_pause": True})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertTrue(data["manual_pause"])

        # 3. Toggle pause off explicitly via banner resume action
        res = self.client.post('/api/pause', json={"manual_pause": False})
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertFalse(data["manual_pause"])

    def test_controller_deadzone_resting_vs_active(self):
        import time
        from unittest.mock import MagicMock
        import app.backend.win_api as win_api

        # Save originals
        orig_xinput = win_api._xinput
        orig_winmm = win_api._winmm
        orig_last_time = win_api._last_controller_input_time
        orig_states = win_api._last_xinput_states

        try:
            mock_xinput = MagicMock()
            win_api._xinput = mock_xinput
            win_api._winmm = None
            win_api._last_xinput_states = {}
            
            # Base initial timestamp in the past
            past_time = time.time() - 100.0
            win_api._last_controller_input_time = past_time

            def make_side_effect(gp_kwargs):
                def side_effect(slot, byref_arg):
                    if slot == 0:
                        obj = byref_arg._obj
                        for k, v in gp_kwargs.items():
                            setattr(obj.Gamepad, k, v)
                        return 0
                    return 1167 # ERROR_DEVICE_NOT_CONNECTED
                return side_effect

            # 1. First poll: Controller resting near center (LX=1500, LY=-1200 - normal stick drift)
            mock_xinput.XInputGetState.side_effect = make_side_effect({"sThumbLX": 1500, "sThumbLY": -1200})
            win_api.get_controller_idle_time()
            # Initial poll registers previous state, time remains past_time
            self.assertEqual(win_api._last_controller_input_time, past_time)

            # 2. Second poll: Resting stick drift fluctuates to (LX=2800, LY=-500) -> delta is 1300, but absolute pos is inside deadzone (7849)
            mock_xinput.XInputGetState.side_effect = make_side_effect({"sThumbLX": 2800, "sThumbLY": -500})
            win_api.get_controller_idle_time()
            # Should NOT trigger activity because it's inside the deadzone
            self.assertEqual(win_api._last_controller_input_time, past_time)

            # 3. Third poll: Stick pushed to LX=20000 (delta > 1000 and > deadzone 7849)
            mock_xinput.XInputGetState.side_effect = make_side_effect({"sThumbLX": 20000, "sThumbLY": 0})
            win_api.get_controller_idle_time()
            active_time_1 = win_api._last_controller_input_time
            self.assertGreater(active_time_1, past_time)

            # Subsequent frame: Stick remains stationary at LX=20000 (delta = 0)
            time.sleep(0.01)
            mock_xinput.XInputGetState.side_effect = make_side_effect({"sThumbLX": 20000, "sThumbLY": 0})
            win_api.get_controller_idle_time()
            # Should NOT refresh timestamp because stick is stationary (e.g. resting against cushion/desk)
            self.assertEqual(win_api._last_controller_input_time, active_time_1)

            # 4. Active player movement: Left stick moves from 20000 to 25000 (delta = 5000 > 1000 threshold)
            time.sleep(0.01)
            mock_xinput.XInputGetState.side_effect = make_side_effect({"sThumbLX": 25000, "sThumbLY": 0})
            win_api.get_controller_idle_time()
            active_time_2 = win_api._last_controller_input_time
            self.assertGreater(active_time_2, active_time_1)

            # 5. Button press: A button pressed (wButtons = 0x1000)
            time.sleep(0.01)
            mock_xinput.XInputGetState.side_effect = make_side_effect({"wButtons": 0x1000, "sThumbLX": 0, "sThumbLY": 0})
            win_api.get_controller_idle_time()
            active_time_3 = win_api._last_controller_input_time
            self.assertGreater(active_time_3, active_time_2)

        finally:
            # Restore originals
            win_api._xinput = orig_xinput
            win_api._winmm = orig_winmm
            win_api._last_controller_input_time = orig_last_time
            win_api._last_xinput_states = orig_states

    def test_mouse_jitter_filtering_resting_vs_active(self):
        import time
        from unittest.mock import MagicMock, patch
        import app.backend.win_api as win_api

        # Save originals
        orig_kb_time = win_api._last_kb_mouse_time
        orig_raw_dwtime = win_api._last_raw_dwtime
        orig_cursor = win_api._last_cursor_pos
        orig_anchor = win_api._anchor_cursor_pos

        try:
            past_time = time.time() - 200.0
            win_api._last_kb_mouse_time = past_time
            win_api._last_raw_dwtime = 1000
            win_api._last_cursor_pos = (500, 500)
            win_api._anchor_cursor_pos = (500, 500)

            # 1. Optical sensor micro-jitter: dwTime updates from 1000 -> 1050, cursor moves by 1px to (501, 500)
            with patch('ctypes.windll.user32.GetLastInputInfo') as mock_glii, \
                 patch('ctypes.windll.user32.GetCursorPos') as mock_gcp, \
                 patch('ctypes.windll.user32.GetAsyncKeyState', return_value=0):
                
                def fake_glii_jitter(byref_arg):
                    byref_arg._obj.dwTime = 1050
                    return 1
                mock_glii.side_effect = fake_glii_jitter

                def fake_gcp_jitter(byref_arg):
                    byref_arg._obj.x = 501
                    byref_arg._obj.y = 500
                    return 1
                mock_gcp.side_effect = fake_gcp_jitter

                win_api.get_keyboard_mouse_idle_time()
                # Should NOT reset active time because 1px is within the 10px jitter deadzone
                self.assertEqual(win_api._last_kb_mouse_time, past_time)

                # 2. Another micro-jitter to (502, 501), dwTime updates to 1100
                def fake_glii_jitter2(byref_arg):
                    byref_arg._obj.dwTime = 1100
                    return 1
                mock_glii.side_effect = fake_glii_jitter2

                def fake_gcp_jitter2(byref_arg):
                    byref_arg._obj.x = 502
                    byref_arg._obj.y = 501
                    return 1
                mock_gcp.side_effect = fake_gcp_jitter2

                win_api.get_keyboard_mouse_idle_time()
                # Should STILL NOT reset active time (distance from anchor (500,500) is sqrt(2^2 + 1^2) = 2.23 < 10px)
                self.assertEqual(win_api._last_kb_mouse_time, past_time)

                # 3. Deliberate mouse movement across screen: to (550, 550), dwTime updates to 1200
                def fake_glii_move(byref_arg):
                    byref_arg._obj.dwTime = 1200
                    return 1
                mock_glii.side_effect = fake_glii_move

                def fake_gcp_move(byref_arg):
                    byref_arg._obj.x = 550
                    byref_arg._obj.y = 550
                    return 1
                mock_gcp.side_effect = fake_gcp_move

                win_api.get_keyboard_mouse_idle_time()
                active_time_1 = win_api._last_kb_mouse_time
                # Deliberate movement SHOULD reset active time
                self.assertGreater(active_time_1, past_time)

                # 4. Keyboard keypress: Cursor stays at (550, 550), dwTime updates to 1300
                time.sleep(0.01)
                def fake_glii_kb(byref_arg):
                    byref_arg._obj.dwTime = 1300
                    return 1
                mock_glii.side_effect = fake_glii_kb

                def fake_gcp_kb(byref_arg):
                    byref_arg._obj.x = 550
                    byref_arg._obj.y = 550
                    return 1
                mock_gcp.side_effect = fake_gcp_kb

                win_api.get_keyboard_mouse_idle_time()
                active_time_2 = win_api._last_kb_mouse_time
                # Keyboard keypress (stationary cursor + dwTime update) SHOULD reset active time
                self.assertGreater(active_time_2, active_time_1)

        finally:
            win_api._last_kb_mouse_time = orig_kb_time
            win_api._last_raw_dwtime = orig_raw_dwtime
            win_api._last_cursor_pos = orig_cursor
            win_api._anchor_cursor_pos = orig_anchor

if __name__ == '__main__':
    unittest.main()
