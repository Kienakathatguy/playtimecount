import io
import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from app.backend.database import Database
from app.backend.server import create_app
from app.backend import tracker as tracking


class TrackingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name)
        self.db = Database(self.path / "data.json")
        self.tracker = tracking.GameTracker(self.db)
        self.addCleanup(self.tracker.backups.shutdown)
        self.clock = self.mock(tracking.time, "monotonic", return_value=100)
        self.mock(tracking, "list_process_windows", return_value=[(10, "Game A"), (10, "Game B")])
        self.mock(tracking, "get_foreground_process_id", return_value=10)
        self.foreground = self.mock(tracking, "get_foreground_window_title", return_value="Game A")
        self.mock(tracking, "get_system_idle_time", return_value=0)
        self.mock(tracking, "is_screen_locked", return_value=False)
        self.mock(tracking.psutil, "process_iter", return_value=[SimpleNamespace(info={"pid": 10, "name": "emu.exe"})])
        self.mock(tracking.psutil, "Process", return_value=SimpleNamespace(children=lambda **_: []))
        self.a = self.db.add_game("A", "emu.exe", window_title="Game A")["id"]
        self.b = self.db.add_game("B", "emu.exe", window_title="Game B")["id"]

    def mock(self, obj, name, **options):
        patcher = patch.object(obj, name, **options)
        self.addCleanup(patcher.stop)
        return patcher.start()

    def tick(self, clock):
        self.clock.return_value = clock
        self.tracker._check_processes()

    def test_emulator_foreground_and_sleep(self):
        self.tick(100)
        self.foreground.return_value = "Game B"
        self.tick(102)
        self.tick(104)
        sessions = self.tracker.get_active_sessions()
        self.assertEqual(sessions[self.a]["play_duration"], 2)
        self.assertEqual(sessions[self.b]["play_duration"], 2)
        self.tick(160)
        sessions = self.tracker.get_active_sessions()
        self.assertEqual(sessions[self.b]["play_duration"], 2)
        self.assertEqual(sessions[self.b]["pause_duration"], 56)

    def test_checkpoint_keeps_both_sessions_and_replay_is_idempotent(self):
        self.tick(100)
        self.tick(102)
        self.tracker._write_session_checkpoint()
        checkpoint = self.path / "session_checkpoint.json"
        saved = checkpoint.read_bytes()
        self.tracker.running = True
        self.tracker.stop()
        self.assertFalse(checkpoint.exists())
        for _ in range(2):
            checkpoint.write_bytes(saved)
            recovered = tracking.GameTracker(self.db)
            recovered.backups.shutdown()
            self.assertEqual(len(self.db.get_sessions()), 2)
            self.assertEqual(self.db.get_game(self.a)["total_playtime"], 2)

    def test_checkpoint_recovers_both_sessions_after_crash(self):
        self.tick(100)
        self.tick(102)
        self.tracker._write_session_checkpoint()
        recovered = tracking.GameTracker(self.db)
        recovered.backups.shutdown()
        self.assertEqual({row["game_id"] for row in self.db.get_sessions()}, {self.a, self.b})

    def test_pause_initial_state_and_complete_flush(self):
        self.db.update_settings({"manual_pause": True})
        self.tick(100)
        self.clock.return_value = 101
        session = self.tracker.get_active_sessions()[self.a]
        self.assertEqual(session["play_duration"], 0)
        self.assertEqual(session["pause_duration"], 1)
        client = create_app(self.db, self.tracker).test_client()
        result = client.post(f"/api/games/{self.a}/complete", json={"completed": True})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.db.get_sessions()[0]["game_id"], self.a)

    def test_old_run_edits_do_not_change_current_run_total(self):
        self.tick(100)
        self.tick(102)
        client = create_app(self.db, self.tracker).test_client()
        self.assertEqual(client.post(f"/api/games/{self.a}/new-run").status_code, 200)
        session = self.db.get_sessions()[0]
        self.db.update_session(session["id"], play_duration=4)
        self.assertEqual(self.db.get_game(self.a)["total_playtime"], 0)
        self.db.delete_session(session["id"])
        self.assertEqual(self.db.get_game(self.a)["total_playtime"], 0)

    def test_removed_fields_survive_legacy_backup(self):
        legacy = {"power_plan": "old-plan", "guide_url": "https://example.com/wiki",
                  "soundtrack_url": "https://example.com/music"}
        game = self.db.get_game(self.a)
        self.db.import_data({"games": [{**game, **legacy}], "sessions": [], "settings": {}})
        client = create_app(self.db, self.tracker).test_client()
        response = client.put(f"/api/games/{self.a}", json={"name": "Renamed", **dict.fromkeys(legacy, "")})
        self.assertEqual(response.status_code, 200)
        exported = client.get("/api/settings/backup").get_json()["games"][0]
        self.assertEqual({key: exported[key] for key in legacy}, legacy)
        self.assertEqual(client.post("/api/system/purge-ram").status_code, 404)

    def test_priority_applies_to_late_process_and_restores(self):
        class Process:
            def __init__(self):
                self.priority = tracking.psutil.NORMAL_PRIORITY_CLASS

            def nice(self, *args):
                if args:
                    self.priority = args[0]
                return self.priority

            def is_running(self):
                return True

        processes = {10: Process(), 11: Process()}
        self.mock(tracking.psutil, "Process", side_effect=processes.__getitem__)
        self.tracker._sync_priority({10}, "high")
        self.tracker._sync_priority({10, 11}, "high")
        self.assertTrue(all(process.priority == tracking.psutil.HIGH_PRIORITY_CLASS for process in processes.values()))
        self.tracker._sync_priority(set(), "normal")
        self.assertTrue(all(process.priority == tracking.psutil.NORMAL_PRIORITY_CLASS for process in processes.values()))

    def test_library_csv_import_skips_duplicates(self):
        client = create_app(self.db, self.tracker).test_client()
        csv_file = b"name,process_name,window_title\nA,emu.exe,Game A\nC,example.exe,\n"
        result = client.post("/api/games/import-csv", data={"library": (io.BytesIO(csv_file), "games.csv")})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.get_json(), {"imported": 1, "skipped": [2]})

    def test_windows_endpoint_uses_real_windows_api(self):
        client = create_app(self.db, self.tracker).test_client()
        response = client.get("/api/system/windows")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.get_json(), list)

    def test_cutscene_auto_adjust_and_undo(self):
        self.db.update_game(self.a, idle_threshold=6)
        idle = self.mock(tracking, "get_system_idle_time", return_value=0)
        self.tick(100)
        for seconds in (2, 4, 6, 8):
            idle.return_value = seconds
            self.tick(100 + seconds)
        self.assertEqual(self.tracker.get_active_sessions()[self.a]["play_duration"], 0)
        idle.return_value = 1
        self.tick(110)
        session = self.tracker.get_active_sessions()[self.a]
        self.assertEqual(session["play_duration"], 10)
        segment = session["last_auto_adjustment"]
        self.assertEqual(segment["seconds"], 9)
        client = create_app(self.db, self.tracker).test_client()
        self.assertEqual(client.post(f"/api/games/{self.a}/quiet/{segment['id']}/undo").status_code, 200)
        self.assertEqual(self.tracker.get_active_sessions()[self.a]["play_duration"], 1)
        self.tracker.finish_game(self.a, lambda: None)
        saved = self.db.get_sessions()[0]
        route = f"/api/sessions/{saved['id']}/quiet/{segment['id']}"
        for _ in range(2):
            result = client.put(route, json={"counted": True})
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json["play_duration"], 10)
        self.assertEqual(self.db.get_game(self.a)["total_playtime"], 10)

    def test_cutscene_interrupted_by_focus_change(self):
        self.db.update_game(self.a, idle_threshold=4)
        idle = self.mock(tracking, "get_system_idle_time", return_value=0)
        self.tick(100)
        idle.return_value = 4
        self.tick(104)
        self.foreground.return_value = "Game B"
        self.tick(106)
        self.foreground.return_value = "Game A"
        idle.return_value = 0
        self.tick(108)
        status = self.tracker.get_active_sessions()[self.a]
        self.assertEqual(status["play_duration"], 0)
        self.assertIsNone(status["last_auto_adjustment"])

    def test_atomic_write_preserves_previous_data_on_failure(self):
        original = (self.path / "data.json").read_bytes()
        with patch.object(os, "replace", side_effect=OSError("disk unavailable")):
            with self.assertRaises(OSError):
                self.db.update_settings({"manual_pause": True})
        self.assertEqual((self.path / "data.json").read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
