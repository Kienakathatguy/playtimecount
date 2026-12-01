# PlayTime Tracker

Windows desktop tracker for PC games and emulators. It measures foreground play, idle and manually paused time, and stores session history locally.

## Run from source

Use Python 3.12 on Windows. Run the following from PowerShell in this directory.

```powershell
py -3.12 -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt
.venv/Scripts/python.exe run.py
```

Close the dashboard to hide it in the tray. Choose Exit in the tray to save active sessions and close the tracker. Use **Find running games** in the Add Game dialog to fill in a process name. For an emulator, add a distinctive window-title filter for each ROM.

To import a library in bulk, select a UTF-8 CSV in Settings. Required columns are `name` and `process_name`. Optional columns are `window_title`, `platform`, `category`, `series`, and `launch_path`. Duplicate rows are skipped.

## Build and test

```powershell
.venv/Scripts/python.exe -m unittest validate_tracker test_tracking
node --check app/web/static/js/app.js
.venv/Scripts/python.exe -m PyInstaller --noconfirm PlayTimeTracker.spec
```

Run the executable from a writable directory. The executable and source launcher each read the data.json alongside them. Before replacing or moving an existing installation, exit it from the tray and back up data.json and any clips/ and backups/ directories. The Settings export covers the JSON database only.

For bug reports, include the app version, Windows version, game or emulator, and the steps that caused the issue. Use sample game names and remove personal paths and media from any shared data.

## Hướng dẫn nhanh

Chạy trên Windows với Python 3.12 hoặc bản EXE đã build. Đóng dashboard để app tiếp tục chạy trong khay hệ thống. Chọn Exit trong khay để lưu phiên và thoát. Với emulator, thêm bộ lọc tiêu đề cửa sổ riêng cho từng ROM. Trước khi cập nhật, sao lưu data.json, clips/ và backups/ nếu có.
