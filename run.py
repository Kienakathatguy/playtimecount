import os
import sys
import threading
from PIL import Image, ImageDraw
import pystray
from pystray import MenuItem as item
import webview

# Force CWD to the executable's directory to ensure no path mismatch under Windows Startup
if getattr(sys, 'frozen', False):
    os.chdir(os.path.dirname(sys.executable))
else:
    os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Include workspace root in python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.backend.database import Database
from app.backend.tracker import GameTracker
from app.backend.server import create_app

# Global instances
db = None
tracker = None
tray_icon = None
server_thread = None
port = 5000
window = None

def create_tray_image():
    """Generates a modern, clean game controller icon programmatically using Pillow."""
    img = Image.new('RGBA', (64, 64), color=(0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    
    # Outer ring
    d.ellipse([2, 2, 62, 62], fill=(15, 14, 21, 240), outline=(139, 92, 246, 255), width=3)
    
    # Controller body
    d.rounded_rectangle([14, 22, 50, 42], radius=10, fill=(139, 92, 246, 255))
    
    # D-pad
    d.rectangle([20, 30, 26, 34], fill=(255, 255, 255, 255))
    d.rectangle([22, 28, 24, 36], fill=(255, 255, 255, 255))
    
    # Buttons
    d.ellipse([38, 28, 42, 32], fill=(59, 130, 246, 255))
    d.ellipse([43, 33, 47, 37], fill=(16, 185, 129, 255))
    
    return img

def open_dashboard(icon=None, item=None):
    """Shows and focuses the native desktop application window."""
    global window
    if window:
        window.show()

def toggle_manual_pause(icon=None, item=None):
    """Toggles the manual pause setting on or off."""
    settings = db.get_settings()
    current_pause = settings.get("manual_pause", False)
    db.update_settings({"manual_pause": not current_pause})
    
    if tray_icon:
        tray_icon.update_menu()

def is_paused(item):
    """Checks the current pause state to display checkmark in context menu."""
    settings = db.get_settings()
    return settings.get("manual_pause", False)

def exit_application(icon=None, item=None):
    """Gracefully shuts down everything and terminates the process."""
    print("Stopping playtime tracker background thread...")
    if tracker:
        tracker.stop()
    
    if tray_icon:
        tray_icon.stop()
        
    if window:
        window.destroy()
        
    print("PlayTime Tracker exited successfully.")
    # Exit process cleanly
    os._exit(0)

def setup_tray():
    """Builds and displays the system tray icon on a background thread."""
    global tray_icon
    
    menu = pystray.Menu(
        item('Open Dashboard', open_dashboard, default=True),
        item('Pause Tracking', toggle_manual_pause, checked=is_paused),
        pystray.Menu.SEPARATOR,
        item('Exit', exit_application)
    )
    
    icon_image = create_tray_image()
    tray_icon = pystray.Icon(
        name="PlayTime Tracker",
        icon=icon_image,
        title="PlayTime Tracker",
        menu=menu
    )
    
    # Run the tray icon on a daemon background thread
    tray_thread = threading.Thread(target=tray_icon.run, daemon=True)
    tray_thread.start()

def on_closing():
    """Intercepts the window close event to hide it in the system tray instead of exiting."""
    global window
    if window:
        window.hide()
    # Return False to tell pywebview NOT to destroy the window
    return False

def get_executable_dir():
    if getattr(sys, 'frozen', False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))

def main():
    global db, tracker, server_thread, port, window
    
    print("Initializing PlayTime Tracker...")
    
    # Initialize DB (creates data.json next to executable/run.py)
    exe_dir = get_executable_dir()
    db_path = os.path.join(exe_dir, "data.json")
    # This lock stays open for the lifetime of the app and Windows releases it on exit.
    import msvcrt
    instance_lock = open(os.path.join(exe_dir, ".playtime.lock"), "a+b")
    try:
        msvcrt.locking(instance_lock.fileno(), msvcrt.LK_NBLCK, 1)
    except OSError:
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, "PlayTime Tracker is already running in this folder.",
                                      "PlayTime Tracker", 0x30)
        instance_lock.close()
        return
    db = Database(db_path)
    
    # Load port configuration
    settings = db.get_settings()
    port = int(settings.get("port", 5000))
    
    def show_tray_notification(title, message):
        if tray_icon:
            try:
                tray_icon.notify(message, title)
            except Exception as e:
                print(f"Failed to show tray notification: {e}")

    from werkzeug.serving import make_server

    tracker = GameTracker(db, notification_callback=show_tray_notification)
    app = create_app(db, tracker)
    try:
        server = make_server("127.0.0.1", port, app, threaded=True)
    except (OSError, SystemExit):
        # Let Windows choose a free loopback port when the configured port is occupied.
        server = make_server("127.0.0.1", 0, app, threaded=True)
    port = server.server_port
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()
    tracker.start()

    # Launch system tray on background thread
    print("Launching system tray icon...")
    setup_tray()
    
    # Launch native desktop webview window on the main thread
    print("Launching native desktop window...")
    window = webview.create_window(
        title="PlayTime Tracker",
        url=f"http://127.0.0.1:{port}",
        width=1120,
        height=760,
        resizable=True,
        min_size=(900, 600)
    )
    
    # Attach window close interceptor
    window.events.closing += on_closing
    
    # Start webview loop (blocks the main thread until window.destroy() is called via Exit)
    webview.start()

if __name__ == "__main__":
    main()
