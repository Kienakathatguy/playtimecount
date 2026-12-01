import ctypes
from ctypes import wintypes
import ctypes.wintypes

import time

class LASTINPUTINFO(ctypes.Structure):
    _fields_ = [
        ("cbSize", ctypes.c_uint),
        ("dwTime", ctypes.c_uint)
    ]

class XINPUT_GAMEPAD(ctypes.Structure):
    _fields_ = [
        ('wButtons', ctypes.c_ushort),
        ('bLeftTrigger', ctypes.c_ubyte),
        ('bRightTrigger', ctypes.c_ubyte),
        ('sThumbLX', ctypes.c_short),
        ('sThumbLY', ctypes.c_short),
        ('sThumbRX', ctypes.c_short),
        ('sThumbRY', ctypes.c_short),
    ]

class XINPUT_STATE(ctypes.Structure):
    _fields_ = [
        ('dwPacketNumber', ctypes.c_ulong),
        ('Gamepad', XINPUT_GAMEPAD),
    ]

class JOYINFOEX(ctypes.Structure):
    _fields_ = [
        ('dwSize', ctypes.c_uint32),
        ('dwFlags', ctypes.c_uint32),
        ('dwXpos', ctypes.c_uint32),
        ('dwYpos', ctypes.c_uint32),
        ('dwZpos', ctypes.c_uint32),
        ('dwRpos', ctypes.c_uint32),
        ('dwUpos', ctypes.c_uint32),
        ('dwVpos', ctypes.c_uint32),
        ('dwButtons', ctypes.c_uint32),
        ('dwButtonNumber', ctypes.c_uint32),
        ('dwPOV', ctypes.c_uint32),
        ('dwReserved1', ctypes.c_uint32),
        ('dwReserved2', ctypes.c_uint32),
    ]

# Initialize XInput and WinMM for Gamepad / Controller input tracking
_xinput = None
for dll in ['xinput1_4.dll', 'xinput1_3.dll', 'xinput9_1_0.dll']:
    try:
        _xinput = ctypes.windll.LoadLibrary(dll)
        break
    except Exception:
        pass

_winmm = None
try:
    _winmm = ctypes.windll.winmm
except Exception:
    pass

import re

# Deadzone constants for Gamepad noise / stick drift filtering (Microsoft XInput standard)
XINPUT_GAMEPAD_LEFT_THUMB_DEADZONE = 7849
XINPUT_GAMEPAD_RIGHT_THUMB_DEADZONE = 8689
XINPUT_GAMEPAD_TRIGGER_THRESHOLD = 30
XINPUT_STICK_DELTA_THRESHOLD = 1000

WINMM_AXIS_CENTER = 32768
WINMM_AXIS_DEADZONE = 10000
WINMM_AXIS_DELTA_THRESHOLD = 1500

_last_controller_input_time = time.time()
_last_xinput_states = {}
_last_joy_states = {}

def get_controller_idle_time() -> float:
    """
    Polls XInput and DirectInput / WinMM game controllers to determine inactivity duration.
    Applies Microsoft official deadzone filtering (distance from neutral center
    combined with dynamic movement delta) so resting stick drift, potentiometer jitter,
    or stationary controllers do not prevent the tracker from detecting when the player has stepped away.
    """
    global _last_controller_input_time, _last_xinput_states, _last_joy_states
    now = time.time()
    
    # 1. Check XInput devices (slots 0 to 3)
    if _xinput:
        for i in range(4):
            state = XINPUT_STATE()
            res = _xinput.XInputGetState(i, ctypes.byref(state))
            if res == 0: # Connected
                prev = _last_xinput_states.get(i)
                if prev is not None:
                    gp = state.Gamepad
                    pgp = prev.Gamepad
                    # Digital buttons / D-pad changed or actively held
                    if gp.wButtons != pgp.wButtons or gp.wButtons != 0:
                        _last_controller_input_time = now
                    # Triggers pressed beyond deadzone and moving
                    elif (gp.bLeftTrigger > XINPUT_GAMEPAD_TRIGGER_THRESHOLD and abs(int(gp.bLeftTrigger) - int(pgp.bLeftTrigger)) > 5) or \
                         (gp.bRightTrigger > XINPUT_GAMEPAD_TRIGGER_THRESHOLD and abs(int(gp.bRightTrigger) - int(pgp.bRightTrigger)) > 5):
                        _last_controller_input_time = now
                    # Left stick moved beyond deadzone AND dynamically moving
                    elif (abs(int(gp.sThumbLX)) > XINPUT_GAMEPAD_LEFT_THUMB_DEADZONE or abs(int(gp.sThumbLY)) > XINPUT_GAMEPAD_LEFT_THUMB_DEADZONE) and \
                         (abs(int(gp.sThumbLX) - int(pgp.sThumbLX)) > XINPUT_STICK_DELTA_THRESHOLD or abs(int(gp.sThumbLY) - int(pgp.sThumbLY)) > XINPUT_STICK_DELTA_THRESHOLD):
                        _last_controller_input_time = now
                    # Right stick moved beyond deadzone AND dynamically moving
                    elif (abs(int(gp.sThumbRX)) > XINPUT_GAMEPAD_RIGHT_THUMB_DEADZONE or abs(int(gp.sThumbRY)) > XINPUT_GAMEPAD_RIGHT_THUMB_DEADZONE) and \
                         (abs(int(gp.sThumbRX) - int(pgp.sThumbRX)) > XINPUT_STICK_DELTA_THRESHOLD or abs(int(gp.sThumbRY) - int(pgp.sThumbRY)) > XINPUT_STICK_DELTA_THRESHOLD):
                        _last_controller_input_time = now
                _last_xinput_states[i] = state
            else:
                _last_xinput_states.pop(i, None)

    # 2. Check DirectInput / WinMM devices (slots 0 to 15)
    if _winmm:
        try:
            num_devs = min(16, _winmm.joyGetNumDevs())
            for i in range(num_devs):
                ji = JOYINFOEX()
                ji.dwSize = ctypes.sizeof(JOYINFOEX)
                ji.dwFlags = 0xFF # JOY_RETURNALL
                res = _winmm.joyGetPosEx(i, ctypes.byref(ji))
                if res == 0:
                    current_sig = (ji.dwXpos, ji.dwYpos, ji.dwZpos, ji.dwRpos, ji.dwUpos, ji.dwVpos, ji.dwButtons, ji.dwPOV)
                    prev = _last_joy_states.get(i)
                    if prev is not None:
                        # Buttons or POV changed or actively pressed
                        if current_sig[6] != prev[6] or current_sig[7] != prev[7] or current_sig[6] != 0:
                            _last_controller_input_time = now
                        else:
                            # Check axes: must be displaced from neutral center (32768) AND moving dynamically
                            for k in range(6):
                                curr_axis = int(current_sig[k])
                                prev_axis = int(prev[k])
                                if abs(curr_axis - WINMM_AXIS_CENTER) > WINMM_AXIS_DEADZONE and abs(curr_axis - prev_axis) > WINMM_AXIS_DELTA_THRESHOLD:
                                    _last_controller_input_time = now
                                    break
                    _last_joy_states[i] = current_sig
                else:
                    _last_joy_states.pop(i, None)
        except Exception:
            pass

    return max(0.0, now - _last_controller_input_time)

def normalize_title(text: str) -> str:
    """
    Normalizes a window title or search keyword by removing dynamic telemetry
    (e.g., FPS numbers, emulator master/FW versions) and special punctuation.
    """
    if not text:
        return ""
    # Remove dynamic FPS patterns like "59.98 FPS", "60 FPS", "120.0 FPS"
    text = re.sub(r'\b\d+(\.\d+)?\s*FPS\b', '', text, flags=re.IGNORECASE)
    # Remove emulator firmware / master / version tags
    text = re.sub(r'\bFW\s*\d+(\.\d+)?\b', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\bv\d+\.\d+(\.\d+)?(-[a-f0-9]+)?\b', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\b(Alpha|Beta|master|Release)\b', '', text, flags=re.IGNORECASE)
    # Remove special punctuation like ™, ®, ©, :, |, —, -, [, ]
    text = re.sub(r'[^\w\s]', ' ', text)
    # Collapse multiple spaces and return clean lowercased string
    return " ".join(text.lower().split())

def matches_window_title(window_title: str, keyword: str) -> bool:
    """
    Checks if a window title matches a keyword filter using fuzzy normalized comparison.
    """
    if not keyword or not keyword.strip():
        return True
    if not window_title:
        return False
    norm_win = normalize_title(window_title)
    norm_kw = normalize_title(keyword)
    if not norm_kw:
        return True
    return norm_kw in norm_win

class POINT(ctypes.Structure):
    _fields_ = [
        ("x", ctypes.c_long),
        ("y", ctypes.c_long)
    ]

_last_kb_mouse_time = time.time()
_last_raw_dwtime = 0
_last_cursor_pos = None
_anchor_cursor_pos = None

MOUSE_JITTER_DEADZONE_PIXELS = 10.0

def get_keyboard_mouse_idle_time() -> float:
    """
    Returns the mouse and keyboard idle time in seconds.
    Filters out high-DPI optical mouse micro-jitter / sensor noise so resting mice
    on mousepads do not prevent the system from registering idle state.
    """
    global _last_kb_mouse_time, _last_raw_dwtime, _last_cursor_pos, _anchor_cursor_pos
    now = time.time()

    lii = LASTINPUTINFO()
    lii.cbSize = ctypes.sizeof(LASTINPUTINFO)
    
    if ctypes.windll.user32.GetLastInputInfo(ctypes.byref(lii)):
        current_dwtime = lii.dwTime
        
        # Check current cursor position
        pt = POINT()
        has_pos = ctypes.windll.user32.GetCursorPos(ctypes.byref(pt))
        curr_pos = (pt.x, pt.y) if has_pos else None
        
        if _last_cursor_pos is None and curr_pos is not None:
            _last_cursor_pos = curr_pos
            _anchor_cursor_pos = curr_pos
            _last_raw_dwtime = current_dwtime
        
        # Did Windows register raw input since our last check?
        if current_dwtime != _last_raw_dwtime:
            _last_raw_dwtime = current_dwtime
            
            # 1. Check if any mouse button is actively clicked
            mouse_btn_pressed = False
            for vk in [0x01, 0x02, 0x04, 0x05, 0x06]: # Left, Right, Middle, X1, X2
                if ctypes.windll.user32.GetAsyncKeyState(vk) & 0x8000:
                    mouse_btn_pressed = True
                    break
            
            if mouse_btn_pressed:
                # Deliberate mouse click
                _last_kb_mouse_time = now
                _anchor_cursor_pos = curr_pos
            elif curr_pos and _anchor_cursor_pos:
                # Calculate movement distance from anchor
                dist = ((curr_pos[0] - _anchor_cursor_pos[0])**2 + (curr_pos[1] - _anchor_cursor_pos[1])**2)**0.5
                frame_dist = ((curr_pos[0] - _last_cursor_pos[0])**2 + (curr_pos[1] - _last_cursor_pos[1])**2)**0.5 if _last_cursor_pos else 0.0
                
                if dist >= MOUSE_JITTER_DEADZONE_PIXELS:
                    # Deliberate mouse movement across screen
                    _last_kb_mouse_time = now
                    _anchor_cursor_pos = curr_pos
                elif frame_dist == 0.0:
                    # Mouse didn't move at all, but input happened -> Keyboard keypress!
                    _last_kb_mouse_time = now
                    _anchor_cursor_pos = curr_pos
                # Otherwise, 0 < dist < MOUSE_JITTER_DEADZONE_PIXELS:
                # Optical sensor noise / jitter on mousepad -> Do NOT reset idle timer!
                
            _last_cursor_pos = curr_pos
        else:
            # No raw input from Windows
            if curr_pos:
                _last_cursor_pos = curr_pos
                
    return max(0.0, now - _last_kb_mouse_time)

def get_system_idle_time() -> float:
    """
    Returns the unified system-wide idle time in seconds.
    Tracks mouse, keyboard, and game controller / gamepad activity across Windows.
    """
    kb_mouse_idle = get_keyboard_mouse_idle_time()
    ctrl_idle = get_controller_idle_time()
    return min(kb_mouse_idle, ctrl_idle)

def is_screen_locked() -> bool:
    """
    Checks if the Windows lock screen or screensaver is currently active.
    Uses GetForegroundWindow and OpenInputDesktop Access Denied checks.
    """
    get_foreground = ctypes.windll.user32.GetForegroundWindow
    get_foreground.restype = wintypes.HWND
    hwnd = wintypes.HWND(get_foreground())
    if not hwnd.value:
        # No foreground window. Check if desktop access is denied (screen locked)
        open_desktop = ctypes.windll.user32.OpenInputDesktop
        open_desktop.restype = wintypes.HANDLE
        h_desk = wintypes.HANDLE(open_desktop(0, False, 0x0100)) # DESKTOP_SWITCHDESKTOP = 0x0100
        if not h_desk.value:
            err = ctypes.windll.kernel32.GetLastError()
            if err == 5: # ERROR_ACCESS_DENIED - desktop switched to lockscreen
                return True
        else:
            ctypes.windll.user32.CloseDesktop(h_desk)
        return False
        
    class_name = ctypes.create_unicode_buffer(256)
    ctypes.windll.user32.GetClassNameW(hwnd, class_name, 256)
    
    # Check for lock screen UI hosts
    if class_name.value in ["LockHostBar", "Windows.UI.Core.CoreWindow"]:
        title = ctypes.create_unicode_buffer(256)
        ctypes.windll.user32.GetWindowTextW(hwnd, title, 256)
        if "LockApp" in title.value or not title.value:
            return True
            
    return False

def list_process_windows():
    """Return visible, titled top-level windows with their owning PIDs."""
    user32 = ctypes.windll.user32
    windows = []

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def collect(hwnd, _):
        hwnd = wintypes.HWND(hwnd)
        if user32.IsWindowVisible(hwnd):
            length = user32.GetWindowTextLengthW(hwnd)
            if length:
                title = ctypes.create_unicode_buffer(length + 1)
                user32.GetWindowTextW(hwnd, title, length + 1)
                pid = wintypes.DWORD()
                user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
                windows.append((pid.value, title.value))
        return True

    user32.EnumWindows(collect, 0)
    return windows


def get_window_titles_for_pids(pids):
    selected = set(pids)
    return [title for pid, title in list_process_windows() if pid in selected]


def get_foreground_process_id() -> int:
    """
    Returns the PID of the current active foreground window.
    """
    get_foreground = ctypes.windll.user32.GetForegroundWindow
    get_foreground.restype = wintypes.HWND
    hwnd = wintypes.HWND(get_foreground())
    if not hwnd.value:
        return 0
    pid = ctypes.c_ulong()
    ctypes.windll.user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    return pid.value

def get_foreground_window_title() -> str:
    """
    Returns the window title of the current active foreground window.
    """
    get_foreground = ctypes.windll.user32.GetForegroundWindow
    get_foreground.restype = wintypes.HWND
    hwnd = wintypes.HWND(get_foreground())
    if not hwnd.value:
        return ""
    length = ctypes.windll.user32.GetWindowTextLengthW(hwnd)
    if length > 0:
        buffer = ctypes.create_unicode_buffer(length + 1)
        ctypes.windll.user32.GetWindowTextW(hwnd, buffer, length + 1)
        return buffer.value
    return ""

if __name__ == "__main__":
    import time
    print("Testing win_api.py...")
    for _ in range(5):
        print(f"Idle time: {get_system_idle_time():.2f}s, Locked: {is_screen_locked()}, FG PID: {get_foreground_process_id()}, FG Title: {get_foreground_window_title()}")
        time.sleep(1)
