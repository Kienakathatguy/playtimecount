// State Management
let games = [];
let sessions = [];
let activeSessions = {};
let manualPause = false;
let globalIdleTimeout = 5; // minutes
let playtimeChart = null;
let activeChartViewFilter = '7d';
let activeDiaryMedia = '';
let addCoverUpload = null;
let editCoverUpload = null;
let activeCropper = null;
let onCropConfirmCallback = null;
let dragScrollInterval = null;
let dragScrollSpeed = 0;
let lastReorderTime = 0;
let filterSeries = "";
let globalSeriesList = [];

// i18n Translation Dictionary
const translations = {
    en: {
        quiet_added: "Added {duration} without input",
        quiet_undo: "Undo",
        quiet_count: "Count as playtime",
        quiet_keep_idle: "Count as idle",
        import_library_csv: "Import library CSV",
        import_library_result: "Imported {count}. Skipped CSV rows: {rows}.",
        tracking_locked: "Screen locked",
        tracking_background: "Game in background",
        // Sidebar Navigation
        nav_dashboard: "Dashboard",
        nav_library: "Library",
        nav_finished: "Finished Games",
        nav_history: "History Log",
        nav_settings: "Settings",

        // Settings Page
        settings_title: "Application Settings",
        settings_subtitle: "Configure tracking behaviors and UI customizations.",
        settings_tracking_config: "Tracking Configuration",
        settings_idle_timeout: "Default Idle Timeout",
        settings_idle_timeout_desc: "Time in minutes of inactivity before playtime tracking pauses.",
        settings_polling_interval: "Process Polling Interval",
        settings_polling_interval_desc: "How frequently (in seconds) the background task checks running processes.",
        settings_polling_interval_val: "2 seconds (Optimal)",
        unit_minute: "min",
        settings_interface_theme: "Interface & Theme",
        settings_visual_theme: "Visual Theme",
        settings_visual_theme_desc: "Choose between a premium dark theme or high contrast light theme.",
        settings_theme_dark: "Sleek Dark (Recommended)",
        settings_theme_light: "Crisp Light",
        settings_language: "Preferred Language",
        settings_language_desc: "Choose your preferred language for the interface.",
        settings_tutorial: "Welcome Tutorial",
        settings_tutorial_desc: "Replay the onboarding slides to view how the application works.",
        settings_replay_tour: "Replay Tour",
        settings_about_title: "About PlayTime Tracker",
        settings_about_version: "Version:",
        settings_about_env: "Environment:",
        settings_about_data: "Data Location:",

        // Onboarding Buttons
        btn_back: "Back",
        btn_next: "Next",
        btn_get_started: "Get Started!",
        btn_skip_intro: "Skip Intro",

        // Tour Slides
        tour_slide1_title: "Welcome to PlayTime!",
        tour_slide1_text: "Let's take a quick 1-minute tour to help you set up and get the most out of your game tracking database.",
        tour_slide2_title: "Auto-Tracking & Smart Idle",
        tour_slide2_text1: "Add your games to the library with their executable process names (e.g. witcher3.exe). The background tracker automatically detects when they launch and starts counting.",
        tour_slide2_text2: "If you walk away, the app detects keyboard/mouse inactivity and automatically pauses tracking after 5 minutes so your logs stay clean.",
        tour_slide2_text3: "Open Task Manager (Ctrl+Shift+Esc), head to the Details tab, and copy the exact name shown there.",
        tour_slide3_title: "Emulator & Shared Processes",
        tour_slide3_text1: "Playing games on RPCS3, PCSX2, or Dolphin? They all share a single executable name (e.g. rpcs3.exe).",
        tour_slide3_text2: "Simply enter a Window Title Filter (e.g., Demon's Souls). The tracker will read the emulator's active window titles to log each game separately without double-counting!",
        tour_slide3_arrow_desc: "Window Title Filter matches:",
        tour_slide4_title: "Finished Games (Trophy Room)",
        tour_slide4_text1: "Finished a game? Click the Finish button on your library card! It will stop background tracking for that game and move it to your Finished Games trophy tab with all its final timings stored.",
        tour_slide4_text2: "You can reopen it anytime by clicking Play Again inside the Finished Games tab.",
        tour_slide5_title: "Run Silently in System Tray",
        tour_slide5_text1: "Closing this window hides the tracker to your Windows System Tray (near the clock) so it keeps tracking in the background.",
        tour_slide5_text2: "To shut down the app completely, right-click the purple controller icon in your tray and click Exit, or click Exit in the app menu.",

        // Status Badge & Timers
        now_tracking: "NOW TRACKING",
        session_time: "SESSION TIME",
        idle_pause: "IDLE PAUSE",
        pause_tracking: "Pause Tracking",
        resume_tracking: "Resume Tracking",
        manually_paused: "MANUALLY PAUSED",
        away_idle_pause: "AWAY / IDLE PAUSE",
        idle_pauses: "IDLE PAUSES",

        // Dashboard Stats
        dashboard_title: "Dashboard Overview",
        dashboard_subtitle: "Your gaming habits at a glance.",
        stat_total_playtime: "Total Play Time",
        stat_tracked_games: "Tracked Games",
        stat_total_sessions: "Total Sessions",
        stat_idle_saved: "Idle Time Saved",
        chart_title: "Play Time Distribution (Last 7 Days)",
        recent_sessions_title: "Recent Sessions",
        view_all: "View All",
        no_sessions: "No gameplay sessions recorded yet.",

        // Library Tab
        library_title: "Games Library",
        library_subtitle: "Add and manage the PC games you want to track.",
        add_new_game: "Add New Game",
        library_empty_title: "Your library is empty",
        library_empty_desc: "Register your games to begin tracking play time automatically.",
        add_game: "Add Game",

        // Finished Games Tab
        finished_title: "Finished Games",
        finished_subtitle: "Your completed achievements and total playtimes.",
        finished_empty_title: "No games logged as finished yet",
        finished_empty_desc: "When you finish playing a game, click \"Finish\" in the library to save it here!",

        // History Tab
        history_title: "Session History",
        history_subtitle: "Complete history of every recorded gaming session.",
        log_session_manually: "Log Session Manually",
        history_search_placeholder: "Search by game name...",
        all_games: "All Games",
        all_types: "All Types",
        auto_only: "Automatic Only",
        manual_only: "Manual Only",
        th_game: "Game",
        th_date: "Date",
        th_start_time: "Start Time",
        th_end_time: "End Time",
        th_active_playtime: "Active Playtime",
        th_idle_pauses: "Idle Pauses",
        th_method: "Method",
        loading_history: "Loading session history...",

        // Modals
        modal_add_title: "Add New Game",
        modal_game_name: "Game Name",
        modal_game_name_placeholder: "e.g. Witcher 3: Wild Hunt",
        modal_process_name: "Executable / Process Name",
        modal_process_name_placeholder: "e.g. witcher3.exe",
        modal_process_name_help: "The process name of the game executable as it appears in Windows Task Manager.",
        modal_window_filter: "Window Title Filter (Optional)",
        modal_window_filter_placeholder: "e.g. Demon's Souls",
        modal_window_filter_help: "Only track when the game window title contains this text. Required for emulators (e.g. if process is 'rpcs3.exe' and game is 'Demon's Souls').",
        modal_idle_threshold: "Custom Idle Threshold (Minutes)",
        modal_idle_threshold_help: "Leave empty to use global default idle threshold.",
        btn_cancel: "Cancel",
        btn_add_game: "Add Game",
        modal_edit_title: "Edit Game Details",
        modal_window_filter_edit_help: "Only track when the window title contains this text. Leave empty to track by process name only.",
        modal_cumulative_playtime: "Cumulative Play Time (Hours)",
        modal_cumulative_playtime_help: "Manually adjust seed playtime in hours (e.g. if you already played 20 hours before using this tracker).",
        btn_save_changes: "Save Changes",
        modal_manual_title: "Log Gameplay Manually",
        modal_select_game: "Select Game",
        choose_game: "-- Choose game --",
        custom_game_not_in_library: "-- Custom Game (Not in library) --",
        modal_custom_game_name: "Custom Game Name",
        modal_custom_game_name_placeholder: "Enter game name",
        modal_start_date: "Start Date & Time",
        modal_end_date: "End Date & Time",
        modal_net_duration: "Net Play Duration (Minutes)",
        modal_net_duration_placeholder: "e.g. 90",
        modal_net_duration_help: "Net playtime (excluding any away/idle time) during this range.",
        btn_save_session: "Save Session",

        // JS Dynamic Elements
        status_offline: "Offline",
        status_playing: "Playing",
        status_paused: "Paused",
        label_total_playtime: "Total Play Time",
        label_idle_threshold: "Idle Threshold",
        btn_edit: "Edit",
        btn_delete: "Delete",
        btn_finish: "Finish",
        btn_play_again: "Play Again (Reopen)",
        badge_finished: "Finished",
        finished_on: "Finished on",
        finished_at: "at",
        confirm_delete: 'Are you sure you want to stop tracking and delete "{gameName}"?\nThis removes the game config (your session history is preserved in logs).',
        alert_delete_failed: "Failed to delete game",
        alert_network_error: "Network error.",
        alert_save_failed: "Failed to save changes",
        status_tracking_active: "Tracking ({count} Active)",
        status_tracker_standby: "Tracker Standby",
        status_paused_lbl: "Paused ({type})",
        saved: "Saved",
        no_sessions_found: "No matching gameplay sessions found.",
        badge_manual: "Manual",
        badge_auto: "Auto",
        deleted_custom_games: "Deleted / Custom Games",
        modal_platform: "Gaming Platform",
        modal_playtime_goal: "Playtime Goal (Hours)",
        modal_playtime_goal_placeholder: "e.g. 50",
        modal_cover_art: "Game Cover Art (Optional)",
        upload_cover_text: "Drag & drop cover art here, or click to upload",
        modal_diary_title: "Gaming Diary / Notes",
        modal_diary_notes: "Session Journal / Notes",
        modal_diary_notes_placeholder: "Describe your gameplay session! Achievements unlocked, bosses defeated, or story progress made...",
        btn_save_diary: "Save Journal",
        th_diary: "Diary",
        settings_auto_start: "Auto-Start with Windows",
        settings_auto_start_desc: "Automatically launch the app minimized in the system tray when Windows boots up.",
        all_platforms: "All Platforms",
        library_search_placeholder: "Search library...",
        alert_diary_save_failed: "Failed to save diary entry.",
        goal_reached_alert: "Goal reached!",
        goal_of_hours: "Goal of {goal} hours reached",
        hours_played_out_of: "{played}h / {goal}h",
        manual_log_diary_placeholder: "Add optional diary notes for this manual session..."
    },
    vi: {
        quiet_added: "Đã tính thêm {duration} không có thao tác",
        quiet_undo: "Hoàn tác",
        quiet_count: "Tính vào giờ chơi",
        quiet_keep_idle: "Tính là idle",
        import_library_csv: "Nhập thư viện CSV",
        import_library_result: "Đã nhập {count} game. Số dòng CSV bỏ qua: {rows}.",
        tracking_locked: "Màn hình đã khóa",
        tracking_background: "Game đang chạy nền",
        // Sidebar Navigation
        nav_dashboard: "Tổng quan",
        nav_library: "Thư viện",
        nav_finished: "Game đã xong",
        nav_history: "Nhật ký chơi",
        nav_settings: "Cài đặt",

        // Settings Page
        settings_title: "Cài đặt ứng dụng",
        settings_subtitle: "Tùy chỉnh hành vi theo dõi và giao diện hiển thị.",
        settings_tracking_config: "Cấu hình theo dõi",
        settings_idle_timeout: "Thời gian chờ mặc định (AFK)",
        settings_idle_timeout_desc: "Thời gian (phút) treo máy trước khi đếm giờ tạm dừng.",
        settings_polling_interval: "Tần suất quét tiến trình",
        settings_polling_interval_desc: "Bộ quét chạy ngầm sẽ kiểm tra game đang chạy sau mỗi chu kỳ (giây).",
        settings_polling_interval_val: "2 giây (Tối ưu)",
        unit_minute: "phút",
        settings_interface_theme: "Giao diện & Chủ đề",
        settings_visual_theme: "Chủ đề hiển thị",
        settings_visual_theme_desc: "Tùy chỉnh giao diện Sáng/Tối cho ứng dụng.",
        settings_theme_dark: "Giao diện Tối",
        settings_theme_light: "Giao diện Sáng",
        settings_language: "Ngôn ngữ hiển thị",
        settings_language_desc: "Chọn ngôn ngữ hiển thị của ứng dụng.",
        settings_tutorial: "Hướng dẫn sử dụng",
        settings_tutorial_desc: "Mở lại hướng dẫn sử dụng nhanh để tìm hiểu cách dùng ứng dụng.",
        settings_replay_tour: "Xem lại hướng dẫn",
        settings_about_title: "Thông tin PlayTime Tracker",
        settings_about_version: "Phiên bản:",
        settings_about_env: "Môi trường:",
        settings_about_data: "Nơi lưu dữ liệu:",

        // Onboarding Buttons
        btn_back: "Quay lại",
        btn_next: "Tiếp theo",
        btn_get_started: "Bắt đầu ngay!",
        btn_skip_intro: "Bỏ qua hướng dẫn",

        // Tour Slides
        tour_slide1_title: "Chào mừng đến với PlayTime!",
        tour_slide1_text: "Dành ra 1 phút để xem hướng dẫn sử dụng nhanh và thiết lập ứng dụng nhé.",
        tour_slide2_title: "Tự động ghi giờ & Nghỉ thông minh",
        tour_slide2_text1: "Đăng ký game bằng tên file chạy (ví dụ: witcher3.exe). Ứng dụng sẽ tự động ghi nhận thời gian chơi khi bạn mở game.",
        tour_slide2_text2: "Khi bạn treo máy (AFK) quá 5 phút hoặc khóa màn hình, bộ đếm sẽ tự động tạm dừng để đảm bảo tính thời gian chính xác nhất.",
        tour_slide2_text3: "Mở Task Manager (Ctrl+Shift+Esc), chọn tab Details (Chi tiết) và chép lại chính xác tên tiến trình ở đó.",
        tour_slide3_title: "Chơi game giả lập (RPCS3, PCSX2...)",
        tour_slide3_text1: "Nếu bạn chơi game giả lập, các game sẽ dùng chung một tiến trình chạy (như rpcs3.exe).",
        tour_slide3_text2: "Hãy điền thêm bộ lọc theo tiêu đề cửa sổ (như Demon's Souls hoặc mã game). Ứng dụng sẽ theo dõi chính xác từng game riêng biệt mà không lo bị tính trùng!",
        tour_slide3_arrow_desc: "Bộ lọc theo từ khóa tiêu đề:",
        tour_slide4_title: "Tính năng \"Phá đảo\" game",
        tour_slide4_text1: "Khi \"phá đảo\" một game, hãy nhấn nút Hoàn thành trong thư viện. Game sẽ được chuyển vào danh sách lưu trữ của tab Game đã xong.",
        tour_slide4_text2: "Bạn vẫn có thể mở lại để chơi tiếp hoặc cày cuốc tiếp bất kỳ lúc nào.",
        tour_slide5_title: "Chạy ẩn dưới khay hệ thống",
        tour_slide5_text1: "Khi thu nhỏ hoặc đóng cửa sổ, ứng dụng sẽ tiếp tục chạy ẩn dưới khay hệ thống để theo dõi game của bạn.",
        tour_slide5_text2: "Để tắt ứng dụng hoàn toàn, chuột phải vào biểu tượng tay cầm màu tím dưới khay hệ thống và chọn Exit.",

        // Status Badge & Timers
        now_tracking: "ĐẠNG CHƠI GAME",
        session_time: "THỜI GIAN CHƠI",
        idle_pause: "TREO MÁY DỪNG",
        pause_tracking: "Tạm dừng đếm",
        resume_tracking: "Đếm tiếp tục",
        manually_paused: "ĐÃ TẠM DỪNG THỦ CÔNG",
        away_idle_pause: "DỪNG VÌ RỜI MÁY (AFK)",
        idle_pauses: "TẠM DỪNG TREO MÁY",

        // Dashboard Stats
        dashboard_title: "Tổng quan hệ thống",
        dashboard_subtitle: "Số liệu thống kê thói quen chơi game của bạn.",
        stat_total_playtime: "Tổng thời gian chơi",
        stat_tracked_games: "Số game đang theo dõi",
        stat_total_sessions: "Tổng số phiên chơi",
        stat_idle_saved: "Thời gian treo máy giảm",
        chart_title: "Phân bố thời gian chơi (7 ngày qua)",
        recent_sessions_title: "Lần chơi gần đây",
        view_all: "Xem tất cả",
        no_sessions: "Chưa ghi nhận phiên chơi game nào.",

        // Library Tab
        library_title: "Thư viện trò chơi",
        library_subtitle: "Thêm và quản lý các tựa game PC bạn muốn đếm giờ.",
        add_new_game: "Thêm game mới",
        library_empty_title: "Thư viện trống",
        library_empty_desc: "Hãy thêm game để bắt đầu tự động ghi lại thời gian chơi.",
        add_game: "Thêm Game",

        // Finished Games Tab
        finished_title: "Game đã xong",
        finished_subtitle: "Nơi lưu giữ các tựa game bạn đã hoàn thành.",
        finished_empty_title: "Chưa có game nào được đánh dấu hoàn thành",
        finished_empty_desc: "Khi phá đảo một game, hãy nhấn nút \"Hoàn thành\" trong thư viện để lưu game đó ở đây!",

        // History Tab
        history_title: "Lịch sử chơi game",
        history_subtitle: "Toàn bộ lịch sử các phiên chơi game đã được ghi nhận.",
        log_session_manually: "Tự ghi nhận phiên chơi",
        history_search_placeholder: "Tìm theo tên game...",
        all_games: "Tất cả game",
        all_types: "Tất cả loại",
        auto_only: "Chỉ ghi tự động",
        manual_only: "Chỉ ghi thủ công",
        th_game: "Trò chơi",
        th_date: "Ngày",
        th_start_time: "Giờ bắt đầu",
        th_end_time: "Giờ kết thúc",
        th_active_playtime: "Thời gian chơi thực tế",
        th_idle_pauses: "Số lần tạm dừng treo máy",
        th_method: "Phương thức",
        loading_history: "Đang tải nhật ký...",

        // Modals
        modal_add_title: "Đăng ký game mới",
        modal_game_name: "Tên game",
        modal_game_name_placeholder: "Ví dụ: Witcher 3: Wild Hunt",
        modal_process_name: "Tên tiến trình (file thực thi .exe)",
        modal_process_name_placeholder: "Ví dụ: witcher3.exe",
        modal_process_name_help: "Tên tiến trình thực thi của game hiển thị trong Windows Task Manager.",
        modal_window_filter: "Bộ lọc tiêu đề cửa sổ (Tùy chọn)",
        modal_window_filter_placeholder: "Ví dụ: Demon's Souls",
        modal_window_filter_help: "Chỉ theo dõi khi tiêu đề cửa sổ chứa cụm từ này. Bắt buộc đối với game giả lập (Ví dụ: giả lập rpcs3.exe chạy game Demon's Souls).",
        modal_idle_threshold: "Ngưỡng tạm dừng treo máy (Phút)",
        modal_idle_threshold_help: "Bỏ trống nếu muốn áp dụng ngưỡng tạm dừng mặc định.",
        btn_cancel: "Hủy bỏ",
        btn_add_game: "Thêm Game",
        modal_edit_title: "Chỉnh sửa thông tin game",
        modal_window_filter_edit_help: "Chỉ đếm giờ khi tiêu đề cửa sổ chứa từ khóa này. Bỏ trống nếu chỉ muốn đếm theo tên tiến trình.",
        modal_cumulative_playtime: "Tổng thời gian đã chơi trước đó (Giờ)",
        modal_cumulative_playtime_help: "Tự nhập thêm số giờ đã chơi trước khi sử dụng ứng dụng này (ví dụ: đã cày 20 giờ từ trước).",
        btn_save_changes: "Lưu thay đổi",
        modal_manual_title: "Tự nhập phiên chơi game",
        modal_select_game: "Chọn game",
        choose_game: "-- Chọn game --",
        custom_game_not_in_library: "-- Game khác (Không có trong thư viện) --",
        modal_custom_game_name: "Tên game tự gõ",
        modal_custom_game_name_placeholder: "Nhập tên game muốn lưu",
        modal_start_date: "Thời điểm bắt đầu",
        modal_end_date: "Thời điểm kết thúc",
        modal_net_duration: "Thời gian chơi thực tế (Phút)",
        modal_net_duration_placeholder: "Ví dụ: 90",
        modal_net_duration_help: "Tổng thời gian thực tế cầm tay cầm/chuột chơi game (không tính thời gian treo máy).",
        btn_save_session: "Lưu phiên chơi",

        // JS Dynamic Elements
        status_offline: "Ngoại tuyến",
        status_playing: "Đang chơi",
        status_paused: "Đang tạm dừng",
        label_total_playtime: "Thời gian đã chơi",
        label_idle_threshold: "Ngưỡng treo máy",
        btn_edit: "Sửa",
        btn_delete: "Xóa",
        btn_finish: "Hoàn thành",
        btn_play_again: "Chơi lại (Mở lại)",
        badge_finished: "Hoàn thành",
        finished_on: "Hoàn thành ngày",
        finished_at: "lúc",
        confirm_delete: 'Bạn có chắc chắn muốn dừng theo dõi và xóa game "{gameName}" không?\nHành động này chỉ xóa cài đặt game (lịch sử chơi game vẫn được lưu giữ trong nhật ký).',
        alert_delete_failed: "Xóa game thất bại",
        alert_network_error: "Lỗi kết nối.",
        alert_save_failed: "Không thể lưu thay đổi",
        status_tracking_active: "Đang chạy ({count} game)",
        status_tracker_standby: "Bộ theo dõi đang chờ...",
        status_paused_lbl: "Đang tạm dừng ({type})",
        saved: "Tiết kiệm",
        no_sessions_found: "Không tìm thấy phiên chơi nào trùng khớp.",
        badge_manual: "Thủ công",
        badge_auto: "Tự động",
        deleted_custom_games: "Game tự gõ / Game đã xóa",
        modal_platform: "Nền tảng chơi game",
        modal_playtime_goal: "Mục tiêu giờ chơi (Giờ)",
        modal_playtime_goal_placeholder: "Ví dụ: 50",
        modal_cover_art: "Ảnh bìa trò chơi (Tùy chọn)",
        upload_cover_text: "Kéo thả ảnh bìa vào đây, hoặc click để tải lên",
        modal_diary_title: "Nhật ký chơi game",
        modal_diary_notes: "Nhật ký & Ghi chú phiên chơi",
        modal_diary_notes_placeholder: "Ghi lại trải nghiệm của bạn! Thành tựu mở khóa, diệt boss, hay tiến trình cốt truyện...",
        btn_save_diary: "Lưu nhật ký",
        th_diary: "Nhật ký",
        settings_auto_start: "Tự động chạy cùng Windows",
        settings_auto_start_desc: "Tự động mở ứng dụng chạy ẩn dưới khay hệ thống khi khởi động Windows.",
        all_platforms: "Tất cả nền tảng",
        library_search_placeholder: "Tìm trong thư viện...",
        alert_diary_save_failed: "Lưu nhật ký thất bại.",
        goal_reached_alert: "Hoàn thành mục tiêu!",
        goal_of_hours: "Đạt mục tiêu {goal} giờ chơi",
        hours_played_out_of: "{played}g / {goal}g",
        manual_log_diary_placeholder: "Thêm ghi chú nhật ký tùy chọn cho phiên chơi này..."
    }
};

// Apply language translations to data-i18n elements
function applyLanguage(lang) {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang] && translations[lang][key]) {
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                el.placeholder = translations[lang][key];
            } else {
                el.innerHTML = translations[lang][key];
            }
        }
    });

    // Re-render grids and tables to display selected language immediately
    if (typeof refreshAllData === 'function') {
        refreshAllData();
    }
}

// Translate dynamic terms in Javascript
function getTranslation(key) {
    const langSelector = document.getElementById('language-selector');
    const lang = (langSelector && langSelector.value) || 'en';
    return (translations[lang] && translations[lang][key]) || (translations['en'] && translations['en'][key]) || key;
}

// Variables for Cover Upload setups are declared globally at the top of the file

// Drag and drop / upload handler for Game Covers
function setupCoverUpload(dropzoneId, fileInputId, previewContainerId, previewImgId, removeBtnId) {
    const dropzone = document.getElementById(dropzoneId);
    const fileInput = document.getElementById(fileInputId);
    const previewContainer = document.getElementById(previewContainerId);
    const previewImg = document.getElementById(previewImgId);
    const removeBtn = document.getElementById(removeBtnId);
    let base64Data = null;

    if (!dropzone || !fileInput) {
        return {
            getValue: () => base64Data,
            setValue: (val) => {
                base64Data = val;
                if (val && previewImg && previewContainer) {
                    previewImg.src = val;
                    previewContainer.classList.remove('hidden');
                } else if (previewContainer && previewImg) {
                    previewContainer.classList.add('hidden');
                    previewImg.src = '';
                }
            }
        };
    }

    dropzone.addEventListener('click', (e) => {
        if (e.target !== removeBtn && !removeBtn.contains(e.target)) {
            fileInput.click();
        }
    });

    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            handleFile(fileInput.files[0]);
        }
    });

    removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        base64Data = null;
        fileInput.value = '';
        previewImg.src = '';
        previewContainer.classList.add('hidden');
    });

    function handleFile(file) {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const maxDim = 1200; // Support high-DPI/Retina screens perfectly while keeping DB light
                let width = img.width;
                let height = img.height;

                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, width, height);

                const rawBase64 = canvas.toDataURL('image/jpeg', 0.95);
                openCropper(rawBase64, (croppedBase64) => {
                    base64Data = croppedBase64;
                    previewImg.src = base64Data;
                    previewContainer.classList.remove('hidden');
                });
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    return {
        getValue: () => base64Data,
        setValue: (val) => {
            base64Data = val;
            if (val) {
                previewImg.src = val;
                previewContainer.classList.remove('hidden');
            } else {
                previewContainer.classList.add('hidden');
                previewImg.src = '';
            }
        }
    };
}

// Generate premium gradient placeholder from game title
function getGradientForString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h1 = Math.abs(hash % 360);
    const h2 = (h1 + 60) % 360;
    return `linear-gradient(135deg, hsl(${h1}, 70%, 40%) 0%, hsl(${h2}, 70%, 25%) 100%)`;
}

// Get initials of a game title
function getInitials(str) {
    const words = str.trim().split(/\s+/);
    if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toUpperCase();
    }
    return str.substring(0, 2).toUpperCase();
}

// Open Diary Notes Modal
function openDiaryModal(sessionId) {
    const sess = sessions.find(s => s.id === sessionId);
    if (!sess) return;
    
    document.getElementById('diary-session-id').value = sessionId;
    document.getElementById('diary-game-title').textContent = sess.game_name;
    document.getElementById('diary-session-date').textContent = formatDate(sess.start_time) + ' ' + formatTime(sess.start_time);
    document.getElementById('diary-text-content').value = sess.diary_entry || '';
    document.getElementById('diary-playtime-input').value = Math.round(sess.play_duration / 60);
    
    const game = games.find(g => g.id === sess.game_id);
    const platformTag = document.getElementById('diary-game-platform-tag');
    if (game && game.platform) {
        platformTag.textContent = game.platform.toUpperCase();
        platformTag.className = `active-label platform-badge ${game.platform.toLowerCase().replace(' ', '-')}`;
        platformTag.style.display = 'inline-block';
    } else {
        platformTag.style.display = 'none';
    }
    
    openModal('diary-entry-modal');
}

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initCardSizeToggler();
    initDragAndDrop();
    initModals();
    initSettingsListeners();
    initFormHandlers();
    initOnboarding();

    // Initialize Cover Upload fields
    addCoverUpload = setupCoverUpload('add-game-cover-dropzone', 'add-game-cover-file', 'add-game-cover-preview-container', 'add-game-cover-preview', 'add-game-btn-remove-preview');
    editCoverUpload = setupCoverUpload('edit-game-cover-dropzone', 'edit-game-cover-file', 'edit-game-cover-preview-container', 'edit-game-cover-preview', 'edit-game-btn-remove-preview');
    
    // Add library search & filter listeners
    const libSearch = document.getElementById('library-search');
    const libPlatform = document.getElementById('library-filter-platform');
    if (libSearch) libSearch.addEventListener('input', renderGamesGrid);
    if (libPlatform) libPlatform.addEventListener('change', renderGamesGrid);
    
    const libCategory = document.getElementById('library-filter-category');
    if (libCategory) libCategory.addEventListener('change', renderGamesGrid);
    
    // Add history platform filter listener
    const histPlatform = document.getElementById('history-filter-platform');
    if (histPlatform) histPlatform.addEventListener('change', renderHistoryTable);

    // Add diary form submit handler
    const diaryForm = document.getElementById('diary-entry-form');
    if (diaryForm) {
        diaryForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const sessionId = document.getElementById('diary-session-id').value;
            const diaryEntry = document.getElementById('diary-text-content').value;
            const tagsVal = document.getElementById('diary-tags').value;
            const tagsList = tagsVal.split(',').map(t => t.trim()).filter(t => t !== '');
            const playtimeMin = parseFloat(document.getElementById('diary-playtime-input').value);
            try {
                const res = await fetch(`/api/sessions/${sessionId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        diary_entry: diaryEntry,
                        tags: tagsList,
                        video_clip: activeDiaryMedia,
                        play_duration: playtimeMin * 60
                    })
                });
                if (res.ok) {
                    closeModal('diary-entry-modal');
                    refreshAllData();
                } else {
                    alert(getTranslation('alert_diary_save_failed'));
                }
            } catch (err) {
                alert(getTranslation('alert_network_error'));
            }
        });
    }

    // Cover Search Triggers
    const addCoverSearchBtn = document.getElementById('btn-search-cover-add');
    if (addCoverSearchBtn) {
        addCoverSearchBtn.addEventListener('click', () => {
            const query = document.getElementById('add-game-cover-search').value;
            triggerCoverSearch(query, 'add-game-cover-results', addCoverUpload);
        });
    }
    const editCoverSearchBtn = document.getElementById('btn-search-cover-edit');
    if (editCoverSearchBtn) {
        editCoverSearchBtn.addEventListener('click', () => {
            const query = document.getElementById('edit-game-cover-search').value;
            triggerCoverSearch(query, 'edit-game-cover-results', editCoverUpload);
        });
    }

    // Diary Attachment Dropzone
    const diaryDropzone = document.getElementById('diary-media-dropzone');
    const diaryFileInput = document.getElementById('diary-media-file');
    const diaryRemoveBtn = document.getElementById('diary-media-btn-remove');
    
    if (diaryDropzone && diaryFileInput) {
        diaryDropzone.addEventListener('click', (e) => {
            if (e.target !== diaryRemoveBtn && !diaryRemoveBtn.contains(e.target)) {
                diaryFileInput.click();
            }
        });
        diaryFileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleDiaryMedia(e.target.files[0]);
            }
        });
        diaryDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            diaryDropzone.classList.add('dragover');
        });
        diaryDropzone.addEventListener('dragleave', () => {
            diaryDropzone.classList.remove('dragover');
        });
        diaryDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            diaryDropzone.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) {
                handleDiaryMedia(e.dataTransfer.files[0]);
            }
        });
        window.addEventListener('paste', (e) => {
            const activeModal = document.getElementById('diary-entry-modal');
            if (activeModal && activeModal.classList.contains('open')) {
                const items = (e.clipboardData || e.originalEvent.clipboardData).items;
                for (let i = 0; i < items.length; i++) {
                    if (items[i].kind === 'file') {
                        const file = items[i].getAsFile();
                        handleDiaryMedia(file);
                        break;
                    }
                }
            }
        });
    }
    if (diaryRemoveBtn) {
        diaryRemoveBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            activeDiaryMedia = '';
            document.getElementById('diary-media-preview-container').classList.add('hidden');
            document.getElementById('diary-media-img-preview').src = '';
            document.getElementById('diary-media-video-preview').src = '';
        });
    }

    // ROM Scanner modal & submission
    const openScanRomsBtn = document.getElementById('open-scan-roms-btn');
    if (openScanRomsBtn) {
        openScanRomsBtn.addEventListener('click', () => {
            openModal('scan-roms-modal');
        });
    }
    const scanForm = document.getElementById('scan-roms-form');
    if (scanForm) {
        scanForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const path = document.getElementById('scan-roms-path').value;
            const emulator_exe = document.getElementById('scan-roms-emulator').value;
            const platform = document.getElementById('scan-roms-platform').value;
            const btn = document.getElementById('btn-start-scan');
            const feedback = document.getElementById('scan-results-feedback');
            
            btn.disabled = true;
            feedback.textContent = "Scanning directory... Please wait.";
            try {
                const res = await fetch('/api/system/scan-roms', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ path, emulator_exe, platform })
                });
                const data = await res.json();
                if (res.ok) {
                    feedback.textContent = `Scan complete. Registered ${data.count} emulator games!`;
                    setTimeout(() => {
                        closeModal('scan-roms-modal');
                        scanForm.reset();
                        feedback.textContent = "";
                        refreshAllData();
                    }, 2000);
                } else {
                    feedback.textContent = data.error || "Failed to scan folder.";
                }
            } catch (err) {
                feedback.textContent = "Network error during scan.";
            } finally {
                btn.disabled = false;
            }
        });
    }

    // RAM Cache Purge button
    const btnPurge = document.getElementById('btn-purge-ram-now');
    if (btnPurge) {
        btnPurge.addEventListener('click', async () => {
            btnPurge.disabled = true;
            try {
                const res = await fetch('/api/system/purge-ram', { method: 'POST' });
                const data = await res.json();
                if (res.ok) {
                    alert("Standby RAM caches purged successfully!");
                } else {
                    alert(data.error || "Failed to purge RAM");
                }
            } catch (err) {
                alert("Network error.");
            } finally {
                btnPurge.disabled = false;
            }
        });
    }

    // Settings tab additions
    const rpcCheckbox = document.getElementById('discord-rpc-checkbox');
    if (rpcCheckbox) {
        rpcCheckbox.addEventListener('change', async (e) => {
            const checked = e.target.checked;
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ discord_rpc_enabled: checked })
            });
        });
    }
    
    const breakSelector = document.getElementById('break-alarm-selector');
    if (breakSelector) {
        breakSelector.addEventListener('change', async (e) => {
            const val = parseInt(e.target.value);
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ break_alarm_interval: val })
            });
        });
    }

    // Accent Personalization Selector
    const accentSelect = document.getElementById('accent-selector');
    if (accentSelect) {
        accentSelect.addEventListener('change', async (e) => {
            const accent = e.target.value;
            applyAccent(accent);
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accent: accent })
            });
        });
    }

    // Backup restore uploader
    const importFile = document.getElementById('import-backup-file');
    if (importFile) {
        importFile.addEventListener('change', async (e) => {
            if (e.target.files.length === 0) return;
            const file = e.target.files[0];
            const formData = new FormData();
            formData.append('backup_file', file);
            try {
                const res = await fetch('/api/settings/restore', {
                    method: 'POST',
                    body: formData
                });
                const data = await res.json();
                if (res.ok) {
                    alert("Database backup imported and restored successfully!");
                    location.reload();
                } else {
                    alert(data.error || "Failed to restore backup.");
                }
            } catch (err) {
                alert("Network error during restore.");
            }
        });
    }

    // Init gamepad loop
    initGamepadLoop();
    
    // Initial fetch
    refreshAllData();
    
    // Poll active status every 1.5 seconds for live timers and state changes
    setInterval(() => {
        pollStatus();
        pollControllerBattery();
    }, 1500);
    // Poll game list every 5 seconds to catch process state changes
    setInterval(pollGamesOnly, 5000);
    
    window.lucide?.createIcons();
});

function renderRecentSessions() {
    const container = document.getElementById('dashboard-recent-sessions');
    if (!container) return;
    
    if (sessions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="hourglass"></i>
                <p>No gameplay sessions recorded yet.</p>
            </div>`;
        window.lucide?.createIcons();
        return;
    }
    
    container.innerHTML = "";
    
    // Show top 5 recent sessions
    const recent = sessions.slice(0, 5);
    
    recent.forEach(sess => {
        const item = document.createElement('div');
        item.className = "recent-item";
        
        const hasIdle = sess.idle_duration > 0 || sess.pause_duration > 0;
        
        item.innerHTML = `
            <div>
                <h4 class="recent-game-title">${sess.game_name}</h4>
                <span class="recent-date">${formatDate(sess.start_time)} • ${formatTime(sess.start_time)}</span>
            </div>
            <div class="recent-durations">
                <span class="recent-duration">${formatDuration(sess.play_duration)}</span>
                ${hasIdle ? `<span class="recent-sub-duration">Saved ${formatDuration(sess.idle_duration + sess.pause_duration)}</span>` : ""}
            </div>
        `;
        container.appendChild(item);
    });
}

// Refresh all dashboard metrics
async function refreshAllData() {
    await fetchGames();
    await fetchSessions();
    await loadSeriesList();
    updateDashboardStats();
    renderRecentSessions();
    renderGamesGrid();
    renderFinishedGames();
    renderHistoryTable();
    populateGameDropdowns();
    renderChart();
    window.lucide?.createIcons();
}

// REST API Queries
async function fetchGames() {
    try {
        const res = await fetch('/api/games');
        games = await res.json();
    } catch (err) {
        console.error("Error fetching games:", err);
    }
}

async function fetchSessions() {
    try {
        const res = await fetch('/api/sessions');
        sessions = await res.json();
    } catch (err) {
        console.error("Error fetching sessions:", err);
    }
}

async function pollGamesOnly() {
    if (Date.now() - lastReorderTime < 3000) return;
    // Quietly fetch games in background to check if process starts/stops
    await fetchGames();
    renderGamesGrid();
}

async function pollStatus() {
    try {
        const res = await fetch('/api/status');
        const data = await res.json();
        
        const oldKeys = Object.keys(activeSessions);
        const newKeys = Object.keys(data.active_sessions);
        
        activeSessions = data.active_sessions;
        manualPause = data.manual_pause;
        
        updateActiveSessionWidget();
        updateGlobalBadge(data.system_idle);
        updatePauseBanner();
        
        // Auto-refresh when a game goes offline/finishes tracking
        const gameFinished = oldKeys.some(k => !newKeys.includes(k));
        if (gameFinished) {
            refreshAllData();
        }
    } catch (err) {
        console.error("Error polling status:", err);
    }
}

// Tab Navigation Control
function initTabs() {
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            switchTab(tabId);
        });
    });
}

function switchTab(tabId) {
    // Update active tab class
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(tabId).classList.add('active');

    // Update active button class
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tabId) {
            btn.classList.add('active');
        }
    });

    // Auto refresh data when swapping views
    refreshAllData();

    if (tabId === 'dashboard-tab') {
        // Redraw chart to fit dimensions
        setTimeout(() => {
            if (playtimeChart) playtimeChart.resize();
        }, 50);
    }
}

// Card Size Selection Controller
function initCardSizeToggler() {
    const btnNormal = document.getElementById('btn-size-normal');
    const btnLarge = document.getElementById('btn-size-large');
    
    if (!btnNormal || !btnLarge) return;
    
    // Apply initial saved size from localStorage
    const savedSize = localStorage.getItem('grid-card-size') || 'normal';
    applyCardSize(savedSize);
    
    btnNormal.addEventListener('click', () => {
        applyCardSize('normal');
    });
    
    btnLarge.addEventListener('click', () => {
        applyCardSize('large');
    });
}

function applyCardSize(size) {
    const btnNormal = document.getElementById('btn-size-normal');
    const btnLarge = document.getElementById('btn-size-large');
    const grids = document.querySelectorAll('.games-grid');
    
    if (size === 'large') {
        grids.forEach(g => g.classList.add('grid-large'));
        if (btnLarge) btnLarge.classList.add('active');
        if (btnNormal) btnNormal.classList.remove('active');
        localStorage.setItem('grid-card-size', 'large');
    } else {
        grids.forEach(g => g.classList.remove('grid-large'));
        if (btnNormal) btnNormal.classList.add('active');
        if (btnLarge) btnLarge.classList.remove('active');
        localStorage.setItem('grid-card-size', 'normal');
    }
}

// Drag and Drop Cards Reordering
function initDragAndDrop() {
    const grid = document.getElementById('library-games-grid');
    if (!grid) return;
    
    grid.addEventListener('dragstart', (e) => {
        const card = e.target.closest('.game-card');
        if (card) {
            e.dataTransfer.setData('text/plain', card.getAttribute('data-game-id'));
            card.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            
            // Reset auto-scroll state
            if (dragScrollInterval) {
                clearInterval(dragScrollInterval);
                dragScrollInterval = null;
            }
            dragScrollSpeed = 0;
        }
    });
    
    grid.addEventListener('dragend', (e) => {
        const card = e.target.closest('.game-card');
        if (card) {
            card.classList.remove('dragging');
        }
        grid.querySelectorAll('.game-card').forEach(c => {
            c.classList.remove('drag-over');
        });
        
        // Terminate scroll interval
        if (dragScrollInterval) {
            clearInterval(dragScrollInterval);
            dragScrollInterval = null;
        }
        dragScrollSpeed = 0;
    });
    
    grid.addEventListener('dragover', (e) => {
        e.preventDefault();
        const draggingCard = grid.querySelector('.dragging');
        const targetCard = e.target.closest('.game-card');
        
        if (draggingCard && targetCard && targetCard !== draggingCard) {
            const rect = targetCard.getBoundingClientRect();
            const targetCenterX = rect.left + rect.width / 2;
            const targetCenterY = rect.top + rect.height / 2;
            
            // Determine insertion based on 2D quadrant positioning (below target center or to the right on the same row)
            const next = e.clientY > targetCenterY || 
                         (Math.abs(e.clientY - targetCenterY) < rect.height / 2 && e.clientX > targetCenterX);
            
            // Apply visual tilt state to the target card
            grid.querySelectorAll('.game-card').forEach(c => {
                if (c === targetCard) {
                    c.classList.add('drag-over');
                } else {
                    c.classList.remove('drag-over');
                }
            });
            
            // Live DOM insertion swap
            grid.insertBefore(draggingCard, next ? targetCard.nextSibling : targetCard);
        }
        
        // Boundary scroll check
        const mainContent = document.querySelector('.main-content');
        if (mainContent && draggingCard) {
            const scrollZone = 120;
            const clientY = e.clientY;
            const viewHeight = window.innerHeight;
            
            let speed = 0;
            if (clientY < scrollZone) {
                speed = -Math.max(4, Math.round((scrollZone - clientY) / 3.5));
            } else if (clientY > viewHeight - scrollZone) {
                speed = Math.max(4, Math.round((clientY - (viewHeight - scrollZone)) / 3.5));
            }
            
            dragScrollSpeed = speed;
            
            if (dragScrollSpeed !== 0) {
                if (!dragScrollInterval) {
                    dragScrollInterval = setInterval(() => {
                        mainContent.scrollBy(0, dragScrollSpeed);
                    }, 16);
                }
            } else {
                if (dragScrollInterval) {
                    clearInterval(dragScrollInterval);
                    dragScrollInterval = null;
                }
            }
        }
    });
    
    grid.addEventListener('dragleave', (e) => {
        if (e.relatedTarget && !grid.contains(e.relatedTarget)) {
            grid.querySelectorAll('.game-card').forEach(c => c.classList.remove('drag-over'));
        }
    });
    
    grid.addEventListener('drop', (e) => {
        e.preventDefault();
        
        grid.querySelectorAll('.game-card').forEach(c => {
            c.classList.remove('drag-over');
        });
        
        // Terminate scroll interval
        if (dragScrollInterval) {
            clearInterval(dragScrollInterval);
            dragScrollInterval = null;
        }
        dragScrollSpeed = 0;
        
        // Save new sequence (DOM is already sorted live during dragover)
        const orderedIds = [];
        grid.querySelectorAll('.game-card').forEach(card => {
            const gId = card.getAttribute('data-game-id');
            if (gId) orderedIds.push(gId);
        });
        
        saveGamesOrder(orderedIds);
    });
}

async function saveGamesOrder(orderedIds) {
    lastReorderTime = Date.now();
    try {
        const res = await fetch('/api/games/reorder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ordered_ids: orderedIds })
        });
        if (res.ok) {
            // Keep local state in sync to prevent resetting on poll
            const gamesById = {};
            games.forEach(g => { gamesById[g.id] = g; });
            
            const newGames = [];
            orderedIds.forEach(id => {
                if (gamesById[id]) newGames.push(gamesById[id]);
            });
            games.forEach(g => {
                if (!orderedIds.includes(g.id)) newGames.push(g);
            });
            games = newGames;
        } else {
            console.error("Failed to save games order");
        }
    } catch (err) {
        console.error("Error saving games order:", err);
    }
}

// Modal Form Controllers
function initModals() {
    // Open Add Game Modal
    document.getElementById('open-add-game-btn').addEventListener('click', () => {
        openModal('add-game-modal');
    });

    // Open Manual Log Modal
    document.getElementById('open-manual-log-btn').addEventListener('click', () => {
        openModal('manual-log-modal');
        // Pre-fill end date with current local time
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        document.getElementById('manual-log-end').value = now.toISOString().slice(0, 16);
        
        // Pre-fill start date with 1 hour ago
        const start = new Date(now.getTime() - 60 * 60 * 1000);
        document.getElementById('manual-log-start').value = start.toISOString().slice(0, 16);
        document.getElementById('manual-log-duration').value = 60;
    });

    // Close buttons on all modals
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal-overlay');
            if (modal) closeModal(modal.id);
        });
    });

    // Close modals on clicking outside content
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
}

function openModal(id) {
    document.getElementById(id).classList.add('open');
    if (id === 'onboarding-modal' && typeof window.resetOnboarding === 'function') {
        window.resetOnboarding();
    }
}

function closeModal(id) {
    document.getElementById(id).classList.remove('open');
    if (id === 'add-game-modal' && addCoverUpload) {
        addCoverUpload.setValue(null);
    }
    if (id === 'edit-game-modal' && editCoverUpload) {
        editCoverUpload.setValue(null);
    }
}

// Settings Listeners
function initSettingsListeners() {
    const slider = document.getElementById('global-idle-timeout-slider');
    const sliderVal = document.getElementById('global-idle-timeout-val');
    const themeSelector = document.getElementById('theme-selector');
    const languageSelector = document.getElementById('language-selector');

    // Fetch and apply initial settings
    fetch('/api/settings')
        .then(res => res.json())
        .then(settings => {
            globalIdleTimeout = settings.global_idle_threshold / 60;
            slider.value = globalIdleTimeout;
            sliderVal.textContent = `${globalIdleTimeout} ${getTranslation('unit_minute')}`;
            
            themeSelector.value = settings.theme;
            applyTheme(settings.theme);

            const accent = settings.accent || 'purple';
            const accentSelector = document.getElementById('accent-selector');
            if (accentSelector) {
                accentSelector.value = accent;
            }
            applyAccent(accent);

            const currentLang = settings.language || 'en';
            if (languageSelector) {
                languageSelector.value = currentLang;
            }
            applyLanguage(currentLang);
            
            const autoStartCheckbox = document.getElementById('auto-start-checkbox');
            if (autoStartCheckbox) {
                autoStartCheckbox.checked = settings.auto_start || false;
            }
            
            if (settings.first_launch) {
                openModal('onboarding-modal');
            }
        });

    const autoStartCheckbox = document.getElementById('auto-start-checkbox');
    if (autoStartCheckbox) {
        autoStartCheckbox.addEventListener('change', async (e) => {
            const checked = e.target.checked;
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ auto_start: checked })
            });
        });
    }

    slider.addEventListener('input', (e) => {
        const val = e.target.value;
        sliderVal.textContent = `${val} ${getTranslation('unit_minute')}`;
    });

    slider.addEventListener('change', async (e) => {
        const val = e.target.value;
        globalIdleTimeout = val;
        
        // Update setting on backend
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ global_idle_threshold: val * 60 })
        });
    });

    themeSelector.addEventListener('change', async (e) => {
        const theme = e.target.value;
        applyTheme(theme);
        
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ theme: theme })
        });
    });

    if (languageSelector) {
        languageSelector.addEventListener('change', async (e) => {
            const lang = e.target.value;
            applyLanguage(lang);
            
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ language: lang })
            });
        });
    }

    const btnReplay = document.getElementById('btn-replay-tutorial');
    if (btnReplay) {
        btnReplay.addEventListener('click', () => {
            openModal('onboarding-modal');
        });
    }

    // Series Management click & enter key handlers
    const btnAddSeries = document.getElementById('btn-add-global-series');
    const inputNewSeries = document.getElementById('new-series-name-input');
    if (btnAddSeries && inputNewSeries) {
        btnAddSeries.addEventListener('click', () => {
            const val = inputNewSeries.value.trim();
            if (val) {
                addGlobalSeries(val);
                inputNewSeries.value = "";
            }
        });
        inputNewSeries.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const val = inputNewSeries.value.trim();
                if (val) {
                    addGlobalSeries(val);
                    inputNewSeries.value = "";
                }
            }
        });
    }

    // Load initial series list
    loadSeriesList();
}

function applyTheme(theme) {
    if (theme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
    } else {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
    }
}

function applyAccent(accent) {
    document.body.classList.remove('accent-purple', 'accent-yellow', 'accent-green', 'accent-blue', 'accent-red');
    document.body.classList.add(`accent-${accent}`);
}

function setChartViewFilter(filterType) {
    activeChartViewFilter = filterType;
    
    document.querySelectorAll('.chart-filter-buttons button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.getElementById(`btn-chart-${filterType}`);
    if (activeBtn) activeBtn.classList.add('active');
    
    const title = document.getElementById('chart-view-title');
    if (title) {
        if (filterType === '7d') title.textContent = "Play Time Distribution (Last 7 Days)";
        else if (filterType === '30d') title.textContent = "Play Time Distribution (Last 30 Days)";
        else if (filterType === '1y') title.textContent = "Play Time Distribution (Last Year)";
    }
    
    renderChart();
}

// Form Handlers
function initFormHandlers() {
    const libraryFile = document.getElementById('library-csv');
    libraryFile.addEventListener('change', async () => {
        const file = libraryFile.files[0];
        if (!file) return;
        const status = document.getElementById('library-csv-result');
        const form = new FormData();
        form.append('library', file);
        try {
            const response = await fetch('/api/games/import-csv', { method: 'POST', body: form });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error);
            status.textContent = getTranslation('import_library_result')
                .replace('{count}', result.imported)
                .replace('{rows}', result.skipped.length);
            await refreshAllData();
        } catch (error) {
            status.textContent = error.message;
        } finally {
            libraryFile.value = '';
        }
    });

    const windowResults = document.getElementById('running-game-results');
    document.getElementById('scan-running-windows').addEventListener('click', async () => {
        try {
            const response = await fetch('/api/system/windows');
            if (!response.ok) throw new Error('Could not list running windows');
            const windows = await response.json();
            windowResults.replaceChildren(new Option(windows.length ? 'Select a window' : 'No windows found', ''));
            windows.forEach((entry) => {
                const option = new Option(entry.title + ' (' + entry.process_name + ')', entry.process_name);
                option.dataset.title = entry.title;
                windowResults.add(option);
            });
            windowResults.hidden = false;
        } catch (error) {
            alert(error.message);
        }
    });
    windowResults.addEventListener('change', () => {
        if (!windowResults.value) return;
        document.getElementById('add-game-process').value = windowResults.value;
        const name = document.getElementById('add-game-name');
        if (name && !name.value) name.value = windowResults.selectedOptions[0].dataset.title;
    });

    // Add Game Form Submit
    document.getElementById('add-game-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('add-game-name').value;
        const process_name = document.getElementById('add-game-process').value;
        const window_title = document.getElementById('add-game-window-title').value;
        const idle = document.getElementById('add-game-idle').value;
        const platform = document.getElementById('add-game-platform').value;
        const goal = document.getElementById('add-game-playtime-goal').value;
        const cover = addCoverUpload ? addCoverUpload.getValue() : null;

        const guide_url = document.getElementById('add-game-guide-url').value;
        const soundtrack_url = document.getElementById('add-game-soundtrack-url').value;
        const cpu_priority = document.getElementById('add-game-cpu-priority').value;
        const power_plan = document.getElementById('add-game-power-plan').value;
        const save_path = document.getElementById('add-game-save-path').value;
        const auto_backup = document.getElementById('add-game-auto-backup').checked;
        const category = document.getElementById('add-game-category').value;
        const series = document.getElementById('add-game-series').value;

        try {
            const res = await fetch('/api/games', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name,
                    process_name: process_name,
                    window_title: window_title,
                    idle_threshold: idle ? parseFloat(idle) * 60 : null,
                    platform: platform,
                    playtime_goal: goal ? parseFloat(goal) : null,
                    cover_art: cover,
                    launch_path: "",
                    guide_url: guide_url,
                    soundtrack_url: soundtrack_url,
                    cpu_priority: cpu_priority,
                    power_plan: power_plan,
                    save_path: save_path,
                    auto_backup: auto_backup,
                    category: category,
                    series: series
                })
            });
            const data = await res.json();
            if (res.ok) {
                closeModal('add-game-modal');
                document.getElementById('add-game-form').reset();
                if (addCoverUpload) addCoverUpload.setValue(null);
                document.getElementById('add-game-cover-results').innerHTML = "";
                document.getElementById('add-game-cover-results').classList.add('hidden');
                refreshAllData();
            } else {
                alert(data.error || "Failed to add game");
            }
        } catch (err) {
            alert(getTranslation('alert_network_error'));
        }
    });

    // Edit Game Form Submit
    document.getElementById('edit-game-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-game-id').value;
        const name = document.getElementById('edit-game-name').value;
        const process_name = document.getElementById('edit-game-process').value;
        const window_title = document.getElementById('edit-game-window-title').value;
        const idle = document.getElementById('edit-game-idle').value;
        const hours = document.getElementById('edit-game-playtime').value;
        const platform = document.getElementById('edit-game-platform').value;
        const goal = document.getElementById('edit-game-playtime-goal').value;
        const cover = editCoverUpload ? editCoverUpload.getValue() : null;

        const guide_url = document.getElementById('edit-game-guide-url').value;
        const soundtrack_url = document.getElementById('edit-game-soundtrack-url').value;
        const cpu_priority = document.getElementById('edit-game-cpu-priority').value;
        const power_plan = document.getElementById('edit-game-power-plan').value;
        const save_path = document.getElementById('edit-game-save-path').value;
        const auto_backup = document.getElementById('edit-game-auto-backup').checked;
        const category = document.getElementById('edit-game-category').value;
        const series = document.getElementById('edit-game-series').value;

        // Fix Playtime Overwrite Bug: Compare with original exact playtime
        const playtimeInput = document.getElementById('edit-game-playtime');
        const originalSeconds = parseFloat(playtimeInput.dataset.originalPlaytime || 0);
        const originalHoursText = (originalSeconds / 3600).toFixed(1);
        
        let finalPlaytime = originalSeconds;
        if (hours !== originalHoursText) {
            // User manually typed/changed the playtime value
            finalPlaytime = parseFloat(hours) * 3600;
        }

        try {
            const res = await fetch(`/api/games/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name,
                    process_name: process_name,
                    window_title: window_title,
                    idle_threshold: idle ? parseFloat(idle) * 60 : null,
                    total_playtime: finalPlaytime,
                    platform: platform,
                    playtime_goal: goal ? parseFloat(goal) : null,
                    cover_art: cover,
                    launch_path: "",
                    guide_url: guide_url,
                    soundtrack_url: soundtrack_url,
                    cpu_priority: cpu_priority,
                    power_plan: power_plan,
                    save_path: save_path,
                    auto_backup: auto_backup,
                    category: category,
                    series: series
                })
            });
            const data = await res.json();
            if (res.ok) {
                closeModal('edit-game-modal');
                if (editCoverUpload) editCoverUpload.setValue(null);
                document.getElementById('edit-game-cover-results').innerHTML = "";
                document.getElementById('edit-game-cover-results').classList.add('hidden');
                refreshAllData();
            } else {
                alert(data.error || getTranslation('alert_save_failed'));
            }
        } catch (err) {
            alert(getTranslation('alert_network_error'));
        }
    });

    // Manual Log Game Selection Change Handler
    const manualGameSelect = document.getElementById('manual-log-game');
    const customNameGroup = document.getElementById('manual-custom-game-name-group');
    manualGameSelect.addEventListener('change', () => {
        if (manualGameSelect.value === 'custom') {
            customNameGroup.classList.remove('hidden');
            document.getElementById('manual-custom-game-name').setAttribute('required', 'true');
        } else {
            customNameGroup.classList.add('hidden');
            document.getElementById('manual-custom-game-name').removeAttribute('required');
        }
    });

    // Manual Log Form Submit
    document.getElementById('manual-log-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const gameSelect = document.getElementById('manual-log-game').value;
        let gameId = null;
        let gameName = "";

        if (gameSelect === 'custom') {
            gameName = document.getElementById('manual-custom-game-name').value;
        } else {
            const gameObj = games.find(g => g.id === gameSelect);
            if (gameObj) {
                gameId = gameObj.id;
                gameName = gameObj.name;
            }
        }

        const startVal = document.getElementById('manual-log-start').value;
        const endVal = document.getElementById('manual-log-end').value;
        const durationMin = parseFloat(document.getElementById('manual-log-duration').value);
        const diary = document.getElementById('manual-log-diary').value;

        if (!gameName) {
            alert("Please select or specify a game");
            return;
        }

        try {
            const res = await fetch('/api/sessions/manual', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    game_id: gameId,
                    game_name: gameName,
                    start_time: new Date(startVal).toISOString(),
                    end_time: new Date(endVal).toISOString(),
                    play_duration: durationMin * 60,
                    diary_entry: diary
                })
            });
            const data = await res.json();
            if (res.ok) {
                closeModal('manual-log-modal');
                document.getElementById('manual-log-form').reset();
                customNameGroup.classList.add('hidden');
                refreshAllData();
            } else {
                alert(data.error || "Failed to log session");
            }
        } catch (err) {
            alert(getTranslation('alert_network_error'));
        }
    });

    // Manual Pause Toggle Button Action
    document.getElementById('manual-pause-btn').addEventListener('click', async () => {
        try {
            const res = await fetch('/api/pause', { method: 'POST' });
            const data = await res.json();
            manualPause = data.manual_pause;
            updateActiveSessionWidget();
            updatePauseBanner();
        } catch (err) {
            console.error("Error toggling pause state:", err);
        }
    });

    // Filters and search logic on History tab
    document.getElementById('history-search').addEventListener('input', renderHistoryTable);
    document.getElementById('history-filter-game').addEventListener('change', renderHistoryTable);
    document.getElementById('history-filter-type').addEventListener('change', renderHistoryTable);
    
    // Refresh button
    document.getElementById('btn-refresh-history').addEventListener('click', async () => {
        document.getElementById('btn-refresh-history').classList.add('rotating');
        await refreshAllData();
        setTimeout(() => {
            document.getElementById('btn-refresh-history').classList.remove('rotating');
        }, 600);
    });
}

// Open Edit Dialog prefilled
function editGame(gameId) {
    const game = games.find(g => g.id === gameId);
    if (!game) return;

    document.getElementById('edit-game-id').value = game.id;
    document.getElementById('edit-game-name').value = game.name;
    document.getElementById('edit-game-process').value = game.process_name;
    document.getElementById('edit-game-window-title').value = game.window_title || "";
    document.getElementById('edit-game-idle').value = game.inherits_idle_threshold ? '' : Math.round(game.idle_threshold / 60);
    
    // Store original exact seconds in a dataset attribute to prevent overwrite truncation
    const playtimeInput = document.getElementById('edit-game-playtime');
    playtimeInput.value = (game.total_playtime / 3600).toFixed(1);
    playtimeInput.dataset.originalPlaytime = game.total_playtime;
    
    document.getElementById('edit-game-platform').value = game.platform || 'Other';
    document.getElementById('edit-game-playtime-goal').value = game.playtime_goal || '';
    document.getElementById('edit-game-guide-url').value = game.guide_url || '';
    populateSeriesDropdowns(game.series);
    document.getElementById('edit-game-soundtrack-url').value = game.soundtrack_url || '';
    document.getElementById('edit-game-cpu-priority').value = game.cpu_priority || 'normal';
    document.getElementById('edit-game-power-plan').value = game.power_plan || '';
    document.getElementById('edit-game-save-path').value = game.save_path || '';
    document.getElementById('edit-game-auto-backup').checked = game.auto_backup || false;
    document.getElementById('edit-game-category').value = game.category || 'Currently Playing';
    document.getElementById('edit-game-series').value = game.series || '';

    if (editCoverUpload) {
        editCoverUpload.setValue(game.cover_art || null);
    }

    openModal('edit-game-modal');
}

// Delete Game Handler
async function deleteGame(gameId) {
    const game = games.find(g => g.id === gameId);
    if (!game) return;
    
    if (confirm(getTranslation('confirm_delete').replace('{gameName}', game.name))) {
        try {
            const res = await fetch(`/api/games/${gameId}`, { method: 'DELETE' });
            if (res.ok) {
                refreshAllData();
            } else {
                const data = await res.json();
                alert(data.error || getTranslation('alert_delete_failed'));
            }
        } catch (err) {
            alert(getTranslation('alert_network_error'));
        }
    }
}

// UI State Updates
let liveTimerInterval = null;

function updateActiveSessionWidget() {
    const panel = document.getElementById('active-session-panel');
    const keys = Object.keys(activeSessions);
    
    // Clear any active local ticking timer
    if (liveTimerInterval) {
        clearInterval(liveTimerInterval);
        liveTimerInterval = null;
    }
    
    if (keys.length === 0) {
        panel.classList.add('hidden');
        return;
    }
    
    panel.classList.remove('hidden');
    
    // For simplicity, display the first active game in the widget details
    // If multiple are active, they are all tracked in background correctly
    const firstSess = Object.values(activeSessions).find(session => !session.is_paused) || activeSessions[keys[0]];
    const quietPanel = document.getElementById('active-quiet-adjustment');
    const adjustment = firstSess.last_auto_adjustment;
    quietPanel.hidden = !adjustment;
    if (adjustment) {
        document.getElementById('active-quiet-summary').textContent = getTranslation('quiet_added')
            .replace('{duration}', formatSecondsToTimer(adjustment.seconds));
        const undo = document.getElementById('undo-active-quiet');
        undo.textContent = getTranslation('quiet_undo');
        undo.onclick = async () => {
            try {
                const response = await fetch('/api/games/' + firstSess.game_id + '/quiet/' + adjustment.id + '/undo', {method: 'POST'});
                if (!response.ok) throw new Error((await response.json()).error);
                await pollStatus();
            } catch (error) {
                alert(error.message);
            }
        };
    }
    const priorityStatus = document.getElementById('active-priority-status');
    const results = Object.values(firstSess.priority_results || {});
    const applied = results.filter(result => result === 'applied').length;
    priorityStatus.hidden = results.length === 0;
    priorityStatus.textContent = document.getElementById('language-selector')?.value === 'vi'
        ? `Ưu tiên CPU đã áp dụng cho ${applied}/${results.length} tiến trình`
        : `CPU priority applied to ${applied}/${results.length} processes`;
    
    document.getElementById('active-game-name').textContent = firstSess.name;
    
    // Set initial server value
    let displayTime = firstSess.play_duration;
    document.getElementById('active-session-time').textContent = formatSecondsToTimer(displayTime);
    
    // If game is actively running and not paused, tick smoothly every second in the UI
    if (!firstSess.is_paused) {
        liveTimerInterval = setInterval(() => {
            displayTime += 1;
            document.getElementById('active-session-time').textContent = formatSecondsToTimer(displayTime);
        }, 1000);
    }
    
    const pauseLabel = document.getElementById('active-pause-label');
    const pauseTime = document.getElementById('active-idle-time');
    const pauseBlock = document.getElementById('active-idle-block');
    const pauseBtnText = document.getElementById('manual-pause-btn-text');
    const pauseBtn = document.getElementById('manual-pause-btn');
 
    if (firstSess.is_paused) {
        pauseBlock.classList.remove('hidden');
        if (firstSess.pause_type === 'manual') {
            pauseLabel.textContent = getTranslation('manually_paused');
            pauseTime.textContent = formatSecondsToTimer(firstSess.pause_duration);
            pauseTime.className = "timer-value text-warning";
            
            pauseBtnText.textContent = getTranslation('resume_tracking');
            pauseBtn.className = "btn btn-primary";
            pauseBtn.innerHTML = '<i data-lucide="play"></i> <span id="manual-pause-btn-text" data-i18n="resume_tracking">' + getTranslation('resume_tracking') + '</span>';
        } else {
            const reasons = { locked: 'tracking_locked', background: 'tracking_background' };
            pauseLabel.textContent = getTranslation(reasons[firstSess.reason] || 'away_idle_pause');
            pauseTime.textContent = formatSecondsToTimer(firstSess.idle_duration);
            pauseTime.className = "timer-value text-warning";
            
            pauseBtnText.textContent = getTranslation('pause_tracking');
            pauseBtn.className = "btn btn-warning";
            pauseBtn.innerHTML = '<i data-lucide="pause"></i> <span id="manual-pause-btn-text" data-i18n="pause_tracking">' + getTranslation('pause_tracking') + '</span>';
        }
    } else {
        // Not paused
        pauseLabel.textContent = getTranslation('idle_pauses');
        pauseTime.textContent = formatSecondsToTimer(firstSess.idle_duration);
        pauseTime.className = "timer-value text-muted";
        
        pauseBtnText.textContent = getTranslation('pause_tracking');
        pauseBtn.className = "btn btn-warning";
        pauseBtn.innerHTML = '<i data-lucide="pause"></i> <span id="manual-pause-btn-text" data-i18n="pause_tracking">' + getTranslation('pause_tracking') + '</span>';
    }
    window.lucide?.createIcons();
}

function updateGlobalBadge(systemIdleSeconds) {
    const badge = document.getElementById('global-status-badge');
    const keys = Object.keys(activeSessions);
    
    if (keys.length > 0) {
        const mainSess = activeSessions[keys[0]];
        if (mainSess.is_paused) {
            badge.className = "tracker-status-indicator paused";
            badge.innerHTML = `<span class="status-dot"></span><span>${getTranslation('status_paused_lbl').replace('{type}', (mainSess.reason || mainSess.pause_type))}</span>`;
        } else {
            badge.className = "tracker-status-indicator active";
            badge.innerHTML = `<span class="status-dot"></span><span>${getTranslation('status_tracking_active').replace('{count}', keys.length)}</span>`;
        }
    } else {
        badge.className = "tracker-status-indicator inactive";
        badge.innerHTML = `<span class="status-dot"></span><span>${getTranslation('status_tracker_standby')}</span>`;
    }
}

function updateDashboardStats() {
    // Total playtime: sum of all sessions
    const totalPlaySeconds = sessions.reduce((acc, s) => acc + s.play_duration, 0);
    document.getElementById('stat-total-time').textContent = formatHoursDecimal(totalPlaySeconds);
    
    // Total tracked games in config
    document.getElementById('stat-total-games').textContent = games.length;
    
    // Total number of logged play sessions
    document.getElementById('stat-total-sessions').textContent = sessions.length;
    
    // Total idle time saved (prevented from logging)
    const totalIdleSeconds = sessions.reduce((acc, s) => acc + s.idle_duration + s.pause_duration, 0);
    document.getElementById('stat-idle-saved').textContent = formatHoursDecimal(totalIdleSeconds);

    updateGameplayInsights();
}

function updateGameplayInsights() {
    const mostPlayedEl = document.getElementById('insight-most-played');
    const avgLengthEl = document.getElementById('insight-avg-length');
    const idleRatioEl = document.getElementById('insight-idle-ratio');
    if (!mostPlayedEl || !avgLengthEl || !idleRatioEl) return;
    
    if (sessions.length === 0) {
        mostPlayedEl.textContent = "—";
        avgLengthEl.textContent = "—";
        idleRatioEl.textContent = "—";
        return;
    }
    
    // 1. Most Played this Week
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    const weekSessions = sessions.filter(s => new Date(s.start_time) >= cutoff);
    
    const weekPlay = {};
    weekSessions.forEach(s => {
        weekPlay[s.game_name] = (weekPlay[s.game_name] || 0) + s.play_duration;
    });
    
    let maxGame = "";
    let maxSecs = 0;
    for (const [gName, secs] of Object.entries(weekPlay)) {
        if (secs > maxSecs) {
            maxSecs = secs;
            maxGame = gName;
        }
    }
    mostPlayedEl.textContent = maxGame ? `${maxGame} (${formatHoursDecimal(maxSecs)})` : "No play this week";
    
    // 2. Avg Daily Session Length
    const totalPlaySecs = sessions.reduce((sum, s) => sum + s.play_duration, 0);
    const avgSessionSecs = totalPlaySecs / sessions.length;
    avgLengthEl.textContent = formatDuration(avgSessionSecs);
    
    // 3. Active vs. Idle Ratio
    const totalIdleSecs = sessions.reduce((sum, s) => sum + s.idle_duration + s.pause_duration, 0);
    const totalTime = totalPlaySecs + totalIdleSecs;
    if (totalTime > 0) {
        const pct = Math.min(100, Math.max(0, Math.round((totalPlaySecs / totalTime) * 100)));
        idleRatioEl.textContent = `${pct}% Active / ${100 - pct}% Idle`;
    } else {
        idleRatioEl.textContent = "100% Active";
    }
}

function renderGamesGrid() {
    const grid = document.getElementById('library-games-grid');
    const searchQuery = document.getElementById('library-search') ? document.getElementById('library-search').value.toLowerCase() : '';
    const platformFilter = document.getElementById('library-filter-platform') ? document.getElementById('library-filter-platform').value : 'all';
    const categoryFilter = document.getElementById('library-filter-category') ? document.getElementById('library-filter-category').value : 'all';
    
    const isFiltered = (searchQuery !== '') || (platformFilter !== 'all') || (categoryFilter !== 'all') || (filterSeries !== '');
    
    // Toggle active series filter banner
    const banner = document.getElementById('series-filter-active-container');
    const bannerName = document.getElementById('series-filter-name');
    if (banner && bannerName) {
        if (filterSeries) {
            bannerName.textContent = filterSeries;
            banner.classList.remove('hidden');
        } else {
            banner.classList.add('hidden');
        }
    }
    
    grid.innerHTML = "";
    
    const activeGames = games.filter(g => {
        const matchesSearch = g.name.toLowerCase().includes(searchQuery);
        const matchesPlatform = (platformFilter === 'all') || (g.platform === platformFilter);
        const matchesCategory = (categoryFilter === 'all') || ((g.category || 'Currently Playing') === categoryFilter);
        const matchesSeries = (!filterSeries) || (g.series && g.series.toLowerCase() === filterSeries.toLowerCase());
        return !g.completed && matchesSearch && matchesPlatform && matchesCategory && matchesSeries;
    });
    
    if (activeGames.length === 0) {
        grid.innerHTML = `
            <div class="empty-state grid-full">
                <i data-lucide="gamepad-2" class="large-icon"></i>
                <h3 data-i18n="library_empty_title">${getTranslation('library_empty_title')}</h3>
                <p data-i18n="library_empty_desc">${getTranslation('library_empty_desc')}</p>
                <button class="btn btn-primary" onclick="openModal('add-game-modal')">
                    <i data-lucide="plus"></i> <span data-i18n="add_game">${getTranslation('add_game')}</span>
                </button>
            </div>`;
        window.lucide?.createIcons();
        return;
    }
    
    activeGames.forEach(game => {
        const card = document.createElement('div');
        card.className = `game-card ${game.is_running ? 'running' : ''}`;
        card.setAttribute('data-game-id', game.id);
        if (!isFiltered) {
            card.setAttribute('draggable', 'true');
        }
        
        let statusBadge = `<span class="badge badge-inactive">${getTranslation('status_offline')}</span>`;
        if (game.is_running) {
            const liveSess = activeSessions[game.id];
            if (liveSess && liveSess.is_paused) {
                statusBadge = `<span class="badge badge-paused">${getTranslation('status_paused')}</span>`;
            } else {
                statusBadge = `<span class="badge badge-running">${getTranslation('status_playing')}</span>`;
            }
        }

        let coverElement = "";
        if (game.cover_art) {
            coverElement = `<img src="${game.cover_art}" alt="${game.name} cover" class="game-card-cover" draggable="false">`;
        } else {
            coverElement = `
                <div class="game-card-cover-fallback" style="background: ${getGradientForString(game.name)}">
                    <span>${getInitials(game.name)}</span>
                </div>`;
        }

        let goalElement = "";
        if (game.playtime_goal) {
            const goalHours = parseFloat(game.playtime_goal);
            const playedHours = game.total_playtime / 3600.0;
            const pct = Math.min(100, Math.round((playedHours / goalHours) * 100));
            const isCompleted = pct >= 100;
            goalElement = `
                <div class="goal-progress-container">
                    <div class="goal-progress-header">
                        <span data-i18n="modal_playtime_goal">${getTranslation('modal_playtime_goal')}</span>
                        <span>${getTranslation('hours_played_out_of').replace('{played}', playedHours.toFixed(1)).replace('{goal}', goalHours)} (${pct}%)</span>
                    </div>
                    <div class="goal-progress-bar-bg">
                        <div class="goal-progress-bar-fill ${isCompleted ? 'completed' : ''}" style="width: ${pct}%"></div>
                    </div>
                </div>`;
        }

        const platformClass = (game.platform || 'Other').toLowerCase().replace(' ', '-');
        const platformBadge = `<span class="platform-badge ${platformClass}">${game.platform || 'Other'}</span>`;
        const categoryBadge = `<span class="platform-badge" style="background-color: rgba(255,255,255,0.05); color: var(--text-secondary); margin-left: 5px;">${game.category || 'Currently Playing'}</span>`;
        
        let seriesBadge = "";
        if (game.series) {
            const seriesGames = games.filter(g => g.series && g.series.toLowerCase() === game.series.toLowerCase());
            const totalSeriesPlaytime = seriesGames.reduce((acc, curr) => acc + curr.total_playtime, 0);
            const seriesCount = seriesGames.length;
            const tooltipText = `Series: ${game.series} (${seriesCount} games, total: ${formatDuration(totalSeriesPlaytime)})`;
            seriesBadge = `<span class="series-badge" data-tooltip="${tooltipText}" onclick="setSeriesFilter('${game.series.replace(/'/g, "\\'")}')"><i data-lucide="folder" style="width: 10px; height: 10px;"></i><span>${game.series}</span></span>`;
        }
 
        let guideEl = "";
        if (game.guide_url) {
            guideEl = `
                <div style="margin-top: 8px;">
                    <a href="${game.guide_url}" target="_blank" class="btn-guide-link">
                        <i data-lucide="external-link" style="width: 12px; height: 12px;"></i>
                        <span>Wiki / Guide</span>
                    </a>
                </div>`;
        }

        let soundtrackEl = "";
        if (game.soundtrack_url) {
            let embedSrc = game.soundtrack_url;
            if (embedSrc.includes("youtube.com/watch?v=")) {
                const vid = embedSrc.split("v=")[1].split("&")[0];
                embedSrc = `https://www.youtube.com/embed/${vid}`;
            } else if (embedSrc.includes("youtu.be/")) {
                const vid = embedSrc.split("youtu.be/")[1].split("?")[0];
                embedSrc = `https://www.youtube.com/embed/${vid}`;
            }
            soundtrackEl = `
                <div class="soundtrack-embed-container">
                    <iframe src="${embedSrc}" width="100%" height="80" frameborder="0" allowtransparency="true" allow="encrypted-media"></iframe>
                </div>`;
        }

        card.innerHTML = `
            ${coverElement}
            <div class="game-card-body">
                <div class="game-card-header">
                    <div>
                        <h3 class="game-title">${game.name}</h3>
                        <span class="game-process">${game.process_name}</span>
                        ${game.window_title ? `<span class="game-process" style="margin-left: 5px; color: var(--accent-purple); border-color: rgba(139, 92, 246, 0.25);">Title: "${game.window_title}"</span>` : ''}
                        <div>${platformBadge}${categoryBadge}${seriesBadge}</div>
                    </div>
                    ${statusBadge}
                </div>
                
                <div class="game-stats">
                    <div class="game-stat-row">
                        <span class="label" data-i18n="label_total_playtime">${getTranslation('label_total_playtime')}</span>
                        <span class="val">${formatDuration(game.total_playtime)}</span>
                    </div>
                    <div class="game-stat-row">
                        <span class="label" data-i18n="label_idle_threshold">${getTranslation('label_idle_threshold')}</span>
                        <span class="val">${Math.round(game.inherits_idle_threshold ? globalIdleTimeout : game.idle_threshold / 60)} min</span>
                    </div>
                    ${goalElement}
                    ${guideEl}
                    ${soundtrackEl}
                </div>
            </div>
            <div class="game-card-footer">
                <button class="btn btn-success" onclick="toggleGameComplete('${game.id}', true)">
                    <i data-lucide="check-circle-2"></i> <span data-i18n="btn_finish">${getTranslation('btn_finish')}</span>
                </button>
                <div class="game-card-footer-actions">
                    <button class="btn btn-action-text btn-edit" onclick="editGame('${game.id}')" title="Edit Game">
                        <i data-lucide="pencil" style="width: 14px; height: 14px; margin-right: 4px;"></i> Edit
                    </button>
                    <button class="btn btn-action-text btn-quick-log" onclick="openQuickLog('${game.id}')" title="Log Session">
                        <i data-lucide="plus" style="width: 14px; height: 14px; margin-right: 4px;"></i> Log
                    </button>
                    <button class="btn btn-action-text btn-delete" onclick="deleteGame('${game.id}')" title="Delete Game">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px; margin-right: 4px;"></i> Delete
                    </button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
    window.lucide?.createIcons();
}

function setSeriesFilter(seriesName) {
    filterSeries = seriesName;
    renderGamesGrid();
}

function clearSeriesFilter() {
    filterSeries = "";
    renderGamesGrid();
}

function renderFinishedGames() {
    const grid = document.getElementById('finished-games-grid');
    grid.innerHTML = "";
    
    const completedGames = games.filter(g => g.completed);
    
    if (completedGames.length === 0) {
        grid.innerHTML = `
            <div class="empty-state grid-full">
                <i data-lucide="trophy" class="large-icon" style="color: var(--text-muted); opacity: 0.4;"></i>
                <h3 data-i18n="finished_empty_title">${getTranslation('finished_empty_title')}</h3>
                <p data-i18n="finished_empty_desc">${getTranslation('finished_empty_desc')}</p>
            </div>`;
        window.lucide?.createIcons();
        return;
    }
    
    completedGames.forEach(game => {
        const card = document.createElement('div');
        card.className = "game-card finished";
        
        const completedDate = game.completed_at ? formatDate(game.completed_at) : "N/A";
        const completedTime = game.completed_at ? formatTime(game.completed_at) : "";
        
        let coverElement = "";
        if (game.cover_art) {
            coverElement = `<img src="${game.cover_art}" alt="${game.name} cover" class="game-card-cover" draggable="false">`;
        } else {
            coverElement = `
                <div class="game-card-cover-fallback" style="background: ${getGradientForString(game.name)}">
                    <span>${getInitials(game.name)}</span>
                </div>`;
        }

        const platformClass = (game.platform || 'Other').toLowerCase().replace(' ', '-');
        const platformBadge = `<span class="platform-badge ${platformClass}">${game.platform || 'Other'}</span>`;

        let seriesBadge = "";
        if (game.series) {
            const seriesGames = games.filter(g => g.series && g.series.toLowerCase() === game.series.toLowerCase());
            const totalSeriesPlaytime = seriesGames.reduce((acc, curr) => acc + curr.total_playtime, 0);
            const seriesCount = seriesGames.length;
            const tooltipText = `Series: ${game.series} (${seriesCount} games, total: ${formatDuration(totalSeriesPlaytime)})`;
            seriesBadge = `<span class="series-badge" data-tooltip="${tooltipText}" onclick="setSeriesFilter('${game.series.replace(/'/g, "\\'")}')" style="margin-left: 5px;"><i data-lucide="folder" style="width: 10px; height: 10px;"></i><span>${game.series}</span></span>`;
        }

        // Generate interactive rating number input (allowing manual typing and decimals)
        const rating = game.rating !== undefined && game.rating !== null ? game.rating : "";
        let ratingSelectorHtml = `
            <div class="rating-number-row">
                <span class="label">Rate:</span>
                <input type="number" class="rating-input" min="0" max="10" step="0.1" value="${rating}" placeholder="--" onchange="rateGame('${game.id}', this.value)" style="width: 55px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: var(--text-normal); border-radius: 4px; padding: 3px 8px; font-size: 12px; text-align: center; font-weight: 600;">
                <span style="font-size: 12px; color: var(--text-muted);">/ 10</span>
            </div>`;

        // Generate interactive series dropdown selector
        const activeSeries = game.series || "";
        const allSeriesForDropdown = new Set(globalSeriesList);
        if (activeSeries) {
            allSeriesForDropdown.add(activeSeries);
        }
        let seriesSelectorHtml = `
            <div class="series-select-row">
                <span class="label">Series:</span>
                <select class="series-dropdown" title="${activeSeries ? `Series: ${activeSeries}` : 'No series assigned'}" onchange="updateFinishedGameSeries('${game.id}', this.value)">
                    <option value="">-- None --</option>
                    ${Array.from(allSeriesForDropdown).map(s => `<option value="${s}" ${s === activeSeries ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
            </div>`;

        // Generate archived runs history list
        let runsHistoryHtml = "";
        if (game.runs && game.runs.length > 0) {
            runsHistoryHtml += `
                <div class="game-runs-history" style="margin-top: 12px; border-top: 1px dashed var(--border-color); padding-top: 8px; width: 100%;">
                    <span class="label" style="font-size: 10px; text-transform: uppercase; color: var(--text-muted); display: block; margin-bottom: 6px; font-weight: 600; letter-spacing: 0.5px;">Playthrough History</span>
                    <div style="max-height: 80px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; padding-right: 4px;">`;
            
            game.runs.forEach(run => {
                const runDate = run.completed_at ? formatDate(run.completed_at) : "N/A";
                let runStars = "";
                if (run.rating) {
                    runStars = ` • ★ ${run.rating}/10`;
                }
                runsHistoryHtml += `
                    <div style="font-size: 11.5px; display: flex; justify-content: space-between; align-items: center; color: var(--text-secondary);">
                        <span>Run ${run.run_index}: <strong>${formatDuration(run.playtime)}</strong></span>
                        <span style="color: var(--text-muted); font-size: 10.5px;">${runDate}${runStars}</span>
                    </div>`;
            });
            runsHistoryHtml += `
                    </div>
                </div>`;
        }

        // Generate circular score badge for the bottom-right corner
        let scoreBadgeHtml = `
            <div class="game-score-badge" title="Rated Score: ${rating !== "" ? rating : 'Unrated'}/10">
                <span class="score-num">${rating !== "" ? rating : '-'}</span>
                <span class="score-max">/10</span>
            </div>`;

        card.innerHTML = `
            ${coverElement}
            <div class="game-card-body">
                <div class="game-card-header">
                    <div>
                        <h3 class="game-title" style="color: var(--warning);">${game.name}</h3>
                        <span class="game-process">${game.process_name}</span>
                        ${game.window_title ? `<span class="game-process" style="margin-left: 5px; color: var(--warning); border-color: rgba(245, 158, 11, 0.25);">Title: "${game.window_title}"</span>` : ''}
                        <div style="margin-top: 4px;">${platformBadge}${seriesBadge}</div>
                    </div>
                    <span class="badge badge-completed"><i data-lucide="award" style="width: 12px; height: 12px; display: inline-block; vertical-align: middle; margin-right: 2px;"></i> <span data-i18n="badge_finished">${getTranslation('badge_finished')}</span></span>
                </div>
                
                <div class="game-stats" style="padding-right: 64px;"> <!-- Add spacing to prevent overlapping badge -->
                    <div class="game-stat-row">
                        <span class="label" data-i18n="label_total_playtime">${getTranslation('label_total_playtime')}</span>
                        <span class="val" style="font-family: var(--font-title); font-weight: 700; color: var(--warning);">${formatDuration(game.total_playtime)}</span>
                    </div>
                    <div class="finished-date-row">
                        <i data-lucide="calendar"></i>
                        <span>${getTranslation('finished_on')} ${completedDate} ${getTranslation('finished_at')} ${completedTime}</span>
                    </div>
                    ${ratingSelectorHtml}
                    ${seriesSelectorHtml}
                    ${runsHistoryHtml}
                </div>
                ${scoreBadgeHtml}
            </div>
            <div class="game-card-footer finished-footer" style="display: flex; gap: 8px; justify-content: flex-end; padding: 12px 16px;">
                <button class="btn btn-secondary" onclick="toggleGameComplete('${game.id}', false)" style="flex: 1;" title="Mark this game as active to resume playing">
                    <i data-lucide="refresh-cw"></i> <span data-i18n="btn_play_again">${getTranslation('btn_play_again')}</span>
                </button>
                <button class="btn btn-primary" onclick="startNewRun('${game.id}')" style="flex: 1; background-color: var(--accent-purple); border-color: var(--accent-purple);" title="Archive current playthrough stats and start a fresh playtime run">
                    <i data-lucide="plus-circle"></i> <span>Another Run</span>
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
    window.lucide?.createIcons();
}

async function toggleGameComplete(gameId, completed) {
    try {
        const res = await fetch(`/api/games/${gameId}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: completed })
        });
        if (res.ok) {
            refreshAllData();
        } else {
            const data = await res.json();
            alert(data.error || "Failed to update game status");
        }
    } catch (err) {
        alert("Network error.");
    }
}

async function rateGame(gameId, rating) {
    try {
        const res = await fetch(`/api/games/${gameId}/rate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating: rating })
        });
        if (res.ok) {
            // Update local state quietly and re-render finished games list
            const game = games.find(g => g.id === gameId);
            if (game) {
                game.rating = rating;
            }
            renderFinishedGames();
        } else {
            console.error("Failed to update game rating");
        }
    } catch (err) {
        console.error("Error rating game:", err);
    }
}

async function updateFinishedGameSeries(gameId, seriesName) {
    try {
        const res = await fetch(`/api/games/${gameId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ series: seriesName })
        });
        if (res.ok) {
            const game = games.find(g => g.id === gameId);
            if (game) {
                game.series = seriesName;
            }
            refreshAllData();
        } else {
            console.error("Failed to update finished game series");
        }
    } catch (err) {
        console.error("Error updating finished game series:", err);
    }
}

async function startNewRun(gameId) {
    if (!confirm("Are you sure you want to start another playthrough run for this game? This will archive your current playthrough stats and reset the active counter back to 0.")) return;
    try {
        const res = await fetch(`/api/games/${gameId}/new-run`, {
            method: 'POST'
        });
        if (res.ok) {
            refreshAllData();
        } else {
            const data = await res.json();
            alert(data.error || "Failed to start another run");
        }
    } catch (err) {
        alert("Network error.");
    }
}

function renderHistoryTable() {
    const tbody = document.getElementById('history-table-body');
    const searchQuery = document.getElementById('history-search').value.toLowerCase();
    const gameFilter = document.getElementById('history-filter-game').value;
    const typeFilter = document.getElementById('history-filter-type').value;
    const platformFilter = document.getElementById('history-filter-platform') ? document.getElementById('history-filter-platform').value : 'all';
    
    tbody.innerHTML = "";
    
    const filtered = sessions.filter(sess => {
        const matchesSearch = sess.game_name.toLowerCase().includes(searchQuery);
        const matchesGame = (gameFilter === 'all') || 
                            (sess.game_id === gameFilter) || 
                            (gameFilter === 'custom_only' && !sess.game_id);
        const matchesType = (typeFilter === 'all') || 
                            (typeFilter === 'manual' && sess.manual) || 
                            (typeFilter === 'auto' && !sess.manual);
        
        const game = games.find(g => g.id === sess.game_id);
        const gamePlatform = game ? (game.platform || 'Other') : 'Other';
        const matchesPlatform = (platformFilter === 'all') || (gamePlatform === platformFilter);
                            
        return matchesSearch && matchesGame && matchesType && matchesPlatform;
    });
    
    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted" style="padding: 40px 0;">${getTranslation('no_sessions_found')}</td>
            </tr>`;
        return;
    }
    
    filtered.forEach(sess => {
        const row = document.createElement('tr');
        
        const totalIdle = sess.idle_duration + sess.pause_duration;
        const idleText = totalIdle > 0 ? `<span class="idle-cell-val">${formatDuration(totalIdle)}</span>` : `<span class="idle-cell-val none">—</span>`;
        
        const typeBadge = sess.manual 
            ? `<span class="history-badge manual"><i data-lucide="user-edit" style="width:12px;height:12px;"></i> ${getTranslation('badge_manual')}</span>`
            : `<span class="history-badge auto"><i data-lucide="cpu" style="width:12px;height:12px;"></i> ${getTranslation('badge_auto')}</span>`;
            
        const hasDiary = (sess.diary_entry && sess.diary_entry.trim() !== "") || (sess.video_clip && sess.video_clip.trim() !== "");
        const diaryBtn = `
            <td style="text-align: center;">
                <button class="btn-diary ${hasDiary ? 'has-entry' : ''}" onclick="${hasDiary ? `viewSessionJournal('${sess.id}')` : `openDiaryModal('${sess.id}')`}" title="${hasDiary ? 'View Journal' : 'Write Journal'}">
                    <i data-lucide="${hasDiary ? 'notebook' : 'notebook-pen'}"></i>
                </button>
            </td>`;

        const tagBadges = (sess.tags || []).map(t => `<span class="diary-tag-badge">${t}</span>`).join("");
        
        let mediaBadge = "";
        if (sess.video_clip) {
            if (sess.video_clip.endsWith(".mp4")) {
                mediaBadge = `<i data-lucide="video" class="inline-icon" style="color: var(--accent-purple); cursor: pointer; margin-left: 5px; vertical-align: middle;" onclick="window.open('/clips/${sess.video_clip}', '_blank')"></i>`;
            } else {
                mediaBadge = `<img src="${sess.video_clip}" style="max-height: 20px; max-width: 30px; border-radius: 2px; vertical-align: middle; cursor: pointer; margin-left: 5px;" onclick="viewMediaPopup('${sess.video_clip}')">`;
            }
        }

        const actionBtns = `
            <td style="text-align: center; white-space: nowrap;">
                <button class="btn btn-icon-only btn-edit" onclick="editSession('${sess.id}')" title="Edit Session" style="margin-right: 4px; padding: 4px 8px;">
                    <i data-lucide="pencil"></i>
                </button>
                <button class="btn btn-icon-only btn-delete" onclick="deleteSession('${sess.id}')" title="Delete Session" style="padding: 4px 8px;">
                    <i data-lucide="trash-2"></i>
                </button>
            </td>`;

        row.innerHTML = `
            <td style="font-weight: 600;">
                <div>${sess.game_name}</div>
                <div style="display: flex; align-items: center; flex-wrap: wrap;">${tagBadges} ${mediaBadge}</div>
            </td>
            <td>${formatDate(sess.start_time)}</td>
            <td>${formatTime(sess.start_time)}</td>
            <td>${formatTime(sess.end_time)}</td>
            <td style="font-family: var(--font-title); font-weight: 700;">${formatDuration(sess.play_duration)}</td>
            <td>${idleText}</td>
            <td>${typeBadge}</td>
            ${diaryBtn}
            ${actionBtns}
        `;
        tbody.appendChild(row);
    });
    window.lucide?.createIcons();
}

function populateGameDropdowns() {
    const filterSelect = document.getElementById('history-filter-game');
    const manualGameSelect = document.getElementById('manual-log-game');
    if (!filterSelect || !manualGameSelect) return;
    
    const currentFilterVal = filterSelect.value;
    const currentManualVal = manualGameSelect.value;
    
    filterSelect.innerHTML = `<option value="all">${getTranslation('all_games')}</option>`;
    manualGameSelect.innerHTML = `<option value="">${getTranslation('choose_game')}</option>`;
    
    games.forEach(g => {
        filterSelect.innerHTML += `<option value="${g.id}">${g.name}</option>`;
        manualGameSelect.innerHTML += `<option value="${g.id}">${g.name}</option>`;
    });
    
    filterSelect.innerHTML += `<option value="custom_only">${getTranslation('deleted_custom_games')}</option>`;
    manualGameSelect.innerHTML += `<option value="custom">${getTranslation('custom_game_not_in_library')}</option>`;
    
    filterSelect.value = currentFilterVal;
    if (!filterSelect.value) filterSelect.value = "all";
    
    manualGameSelect.value = currentManualVal;
}

function renderChart() {
    if (!window.Chart) return;
    const ctx = document.getElementById('playtime-chart').getContext('2d');
    const days = [];
    const dates = [];
    
    if (activeChartViewFilter === '7d') {
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            days.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
            dates.push(d.toDateString());
        }
    } else if (activeChartViewFilter === '30d') {
        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            days.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
            dates.push(d.toDateString());
        }
    } else if (activeChartViewFilter === '1y') {
        for (let i = 11; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            days.push(d.toLocaleDateString(undefined, { month: 'short' }));
            dates.push(`${d.getFullYear()}-${d.getMonth()}`);
        }
    }
    
    const chartSessions = sessions.filter(s => {
        const sessionDate = new Date(s.start_time);
        const cutoff = new Date();
        if (activeChartViewFilter === '7d') cutoff.setDate(cutoff.getDate() - 7);
        else if (activeChartViewFilter === '30d') cutoff.setDate(cutoff.getDate() - 30);
        else if (activeChartViewFilter === '1y') cutoff.setDate(cutoff.getDate() - 365);
        return sessionDate >= cutoff;
    });
    
    const uniqueGameNames = [...new Set(chartSessions.map(s => s.game_name))];
    
    const datasets = uniqueGameNames.map((gName, idx) => {
        const data = Array(dates.length).fill(0);
        
        dates.forEach((dStr, dayIdx) => {
            const daySessions = chartSessions.filter(s => {
                const sDate = new Date(s.start_time);
                if (activeChartViewFilter === '1y') {
                    return `${sDate.getFullYear()}-${sDate.getMonth()}` === dStr && s.game_name === gName;
                } else {
                    return sDate.toDateString() === dStr && s.game_name === gName;
                }
            });
            const totalSecs = daySessions.reduce((sum, s) => sum + s.play_duration, 0);
            data[dayIdx] = parseFloat((totalSecs / 3600).toFixed(2));
        });
        
        const colors = [
            '#8b5cf6',
            '#3b82f6',
            '#10b981',
            '#f59e0b',
            '#ec4899',
            '#06b6d4',
        ];
        const color = colors[idx % colors.length];
        
        return {
            label: gName,
            data: data,
            backgroundColor: color,
            borderColor: color,
            borderRadius: 6,
            borderSkipped: false
        };
    });

    if (playtimeChart) {
        playtimeChart.destroy();
    }

    playtimeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: days,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        font: { family: 'Inter', size: 12 },
                        padding: 15,
                        boxWidth: 12,
                        boxHeight: 12,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 15, 15, 0.95)',
                    titleColor: '#fff',
                    bodyColor: 'rgba(255, 255, 255, 0.8)',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            return ` ${context.dataset.label}: ${context.raw}h`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    grid: { display: false },
                    ticks: { 
                        color: 'rgba(255, 255, 255, 0.6)',
                        font: { size: activeChartViewFilter === '30d' ? 8 : 10 }
                    }
                },
                y: {
                    stacked: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.6)',
                        callback: function(val) { return val + 'h'; }
                    }
                }
            }
        }
    });

    renderExtraAnalytics();
}

function initOnboarding() {
    let currentSlide = 0;
    const slides = document.querySelectorAll('.onboarding-slide');
    const dots = document.querySelectorAll('.onboarding-dot');
    const btnPrev = document.getElementById('onboarding-btn-prev');
    const btnNext = document.getElementById('onboarding-btn-next');
    const btnFinish = document.getElementById('onboarding-btn-finish');
    const btnSkip = document.getElementById('onboarding-btn-skip');
    const modal = document.getElementById('onboarding-modal');

    if (!modal) return;

    function updateSlides() {
        slides.forEach((slide, idx) => {
            slide.classList.toggle('active', idx === currentSlide);
        });
        dots.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === currentSlide);
        });

        btnPrev.style.visibility = currentSlide === 0 ? 'hidden' : 'visible';
        
        if (currentSlide === slides.length - 1) {
            btnNext.classList.add('hidden');
            btnFinish.classList.remove('hidden');
        } else {
            btnNext.classList.remove('hidden');
            btnFinish.classList.add('hidden');
        }
    }

    btnNext.addEventListener('click', () => {
        if (currentSlide < slides.length - 1) {
            currentSlide++;
            updateSlides();
        }
    });

    btnPrev.addEventListener('click', () => {
        if (currentSlide > 0) {
            currentSlide--;
            updateSlides();
        }
    });

    dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
            currentSlide = idx;
            updateSlides();
        });
    });

    async function finishOnboarding() {
        try {
            const res = await fetch('/api/settings/onboarded', { method: 'POST' });
            if (res.ok) {
                closeModal('onboarding-modal');
            } else {
                closeModal('onboarding-modal');
            }
        } catch (err) {
            console.error("Error completing onboarding:", err);
            closeModal('onboarding-modal');
        }
    }

    window.resetOnboarding = () => {
        currentSlide = 0;
        updateSlides();
    };

    btnFinish.addEventListener('click', finishOnboarding);
    btnSkip.addEventListener('click', finishOnboarding);
}

async function setInitialLanguage(lang) {
    const btnEn = document.getElementById('btn-lang-en');
    const btnVi = document.getElementById('btn-lang-vi');
    if (btnEn) btnEn.classList.toggle('active', lang === 'en');
    if (btnVi) btnVi.classList.toggle('active', lang === 'vi');
    
    // Apply translation instantly to all elements
    applyLanguage(lang);

    // Update the dropdown selector in Settings tab
    const languageSelector = document.getElementById('language-selector');
    if (languageSelector) {
        languageSelector.value = lang;
    }

    // Save configuration immediately to settings
    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: lang })
        });
    } catch (err) {
        console.error("Error setting initial language:", err);
    }
}

/* === VERSION 1.2 NEW FUNCTIONS === */

// Direct Launcher
async function launchGame(gameId) {
    try {
        const res = await fetch(`/api/games/${gameId}/launch`, { method: 'POST' });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || "Failed to launch game");
        }
    } catch (err) {
        alert("Network error.");
    }
}

// Cover Search Utility
function triggerCoverSearch(query, resultsId, uploadObj) {
    const resultsContainer = document.getElementById(resultsId);
    if (!resultsContainer) return;
    
    resultsContainer.innerHTML = "Searching Steam Database...";
    resultsContainer.classList.remove('hidden');
    
    fetch(`/api/games/search-cover?query=${encodeURIComponent(query)}`)
        .then(res => res.json())
        .then(data => {
            resultsContainer.innerHTML = "";
            if (!data || data.length === 0) {
                resultsContainer.innerHTML = "<div style='grid-column: 1/-1;'>No covers found. Try another title spelling.</div>";
                return;
            }
            
            data.forEach(item => {
                const div = document.createElement('div');
                div.className = "cover-result-item";
                
                const img = document.createElement('img');
                img.title = item.title;
                
                const sources = [
                    item.cover_url_2x,
                    item.cover_url_1x,
                    item.header_url,
                    item.fallback_url
                ].filter(Boolean);
                
                let sourceIndex = 0;
                img.src = sources[sourceIndex];
                
                img.onerror = () => {
                    sourceIndex++;
                    if (sourceIndex < sources.length) {
                        img.src = sources[sourceIndex];
                    }
                };
                
                div.appendChild(img);
                
                div.addEventListener('click', () => {
                    resultsContainer.querySelectorAll('.cover-result-item').forEach(el => el.classList.remove('selected'));
                    div.classList.add('selected');
                    
                    resultsContainer.style.opacity = '0.5';
                    fetchImageAsBase64(img.src, (base64) => {
                        resultsContainer.style.opacity = '1';
                        openCropper(base64, (croppedBase64) => {
                            uploadObj.setValue(croppedBase64);
                        });
                    });
                });
                resultsContainer.appendChild(div);
            });
        })
        .catch(() => {
            resultsContainer.innerHTML = "Search query failed.";
        });
}

function fetchImageAsBase64(url, callback) {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = function() {
        const canvas = document.createElement('canvas');
        canvas.width = this.width;
        canvas.height = this.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(this, 0, 0);
        const dataURL = canvas.toDataURL('image/jpeg', 0.95);
        callback(dataURL);
    };
    img.onerror = function() {
        callback(url);
    };
    img.src = url;
}

// Image Cropping & Editing Modal Logic
function openCropper(imageSrc, onConfirm) {
    if (!window.Cropper) {
        onConfirm(imageSrc);
        return;
    }
    const targetImg = document.getElementById('cropper-target-image');
    targetImg.src = imageSrc;
    
    // Destroy any existing cropper instance
    if (activeCropper) {
        activeCropper.destroy();
        activeCropper = null;
    }
    
    // Open the modal
    openModal('crop-cover-modal');
    
    // Initialize Cropper.js instance (aspectRatio omitted for free cropping)
    activeCropper = new Cropper(targetImg, {
        viewMode: 1, // restrict crop box to image area
        autoCropArea: 0.95,
        background: false,
        dragMode: 'move',
        responsive: true,
        restore: true,
        checkCrossOrigin: false // since we pass base64
    });
    
    // Set confirm callback
    onCropConfirmCallback = onConfirm;
}

function closeCropModal() {
    closeModal('crop-cover-modal');
    if (activeCropper) {
        activeCropper.destroy();
        activeCropper = null;
    }
    onCropConfirmCallback = null;
}

// Bind Cropper controls and navigation
document.addEventListener('DOMContentLoaded', () => {
    const btnCloseCrop = document.getElementById('btn-close-crop-modal');
    const btnCancelCrop = document.getElementById('btn-cancel-crop');
    const btnConfirmCrop = document.getElementById('btn-confirm-crop');
    
    const btnZoomIn = document.getElementById('btn-crop-zoom-in');
    const btnZoomOut = document.getElementById('btn-crop-zoom-out');
    const btnRotateLeft = document.getElementById('btn-crop-rotate-left');
    const btnRotateRight = document.getElementById('btn-crop-rotate-right');
    const btnReset = document.getElementById('btn-crop-reset');
    
    if (btnCloseCrop) btnCloseCrop.addEventListener('click', closeCropModal);
    if (btnCancelCrop) btnCancelCrop.addEventListener('click', closeCropModal);
    
    if (btnZoomIn) btnZoomIn.addEventListener('click', () => activeCropper && activeCropper.zoom(0.1));
    if (btnZoomOut) btnZoomOut.addEventListener('click', () => activeCropper && activeCropper.zoom(-0.1));
    if (btnRotateLeft) btnRotateLeft.addEventListener('click', () => activeCropper && activeCropper.rotate(-90));
    if (btnRotateRight) btnRotateRight.addEventListener('click', () => activeCropper && activeCropper.rotate(90));
    if (btnReset) btnReset.addEventListener('click', () => activeCropper && activeCropper.reset());
    
    if (btnConfirmCrop) {
        btnConfirmCrop.addEventListener('click', () => {
            if (!activeCropper || !onCropConfirmCallback) return;
            
            const data = activeCropper.getData(true); // get crop box values
            
            // Limit output size proportionally so DB stays lightweight
            const maxDim = 800;
            let width = data.width;
            let height = data.height;
            if (width > maxDim || height > maxDim) {
                if (width > height) {
                    height = Math.round((height * maxDim) / width);
                    width = maxDim;
                } else {
                    width = Math.round((width * maxDim) / height);
                    height = maxDim;
                }
            }
            
            const canvas = activeCropper.getCroppedCanvas({
                width: width,
                height: height,
                imageSmoothingEnabled: true,
                imageSmoothingQuality: 'high'
            });
            
            if (canvas) {
                const croppedBase64 = canvas.toDataURL('image/jpeg', 0.92);
                onCropConfirmCallback(croppedBase64);
            }
            
            closeCropModal();
        });
    }
});

// Extra Analytics
function renderExtraAnalytics() {
    renderHeatmap();
    renderCircadianChart();
    renderPersonalBests();
}

function renderHeatmap() {
    const container = document.getElementById('yearly-heatmap');
    if (!container) return;
    container.innerHTML = "";
    
    const playData = {};
    sessions.forEach(sess => {
        const dateStr = new Date(sess.start_time).toDateString();
        playData[dateStr] = (playData[dateStr] || 0) + sess.play_duration;
    });
    
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - 365);
    
    const startDay = startDate.getDay();
    startDate.setDate(startDate.getDate() - startDay);
    
    const totalDays = 371; 
    for (let i = 0; i < totalDays; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        
        const dateStr = d.toDateString();
        const seconds = playData[dateStr] || 0;
        const hours = seconds / 3600;
        
        let level = 0;
        if (hours > 0 && hours < 1) level = 1;
        else if (hours >= 1 && hours < 2) level = 2;
        else if (hours >= 2 && hours < 4) level = 3;
        else if (hours >= 4) level = 4;
        
        const daySquare = document.createElement('div');
        daySquare.className = `heatmap-day level-${level}`;
        
        const formattedDate = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        daySquare.title = `${formattedDate}: ${hours.toFixed(1)} hrs played`;
        container.appendChild(daySquare);
    }
}

let circadianChart = null;
function renderCircadianChart() {
    if (!window.Chart) return;
    const ctx = document.getElementById('circadian-chart');
    if (!ctx) return;
    
    const hourlyPlay = Array(24).fill(0);
    sessions.forEach(sess => {
        const startHour = new Date(sess.start_time).getHours();
        hourlyPlay[startHour] += sess.play_duration / 3600;
    });
    
    const labels = Array.from({length: 24}, (_, i) => `${i}:00`);
    
    if (circadianChart) {
        circadianChart.destroy();
    }
    
    circadianChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Hours Played',
                data: hourlyPlay,
                backgroundColor: 'rgba(139, 92, 246, 0.6)',
                borderColor: 'rgba(139, 92, 246, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: 'rgba(255,255,255,0.6)' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: 'rgba(255,255,255,0.6)', font: { size: 9 } }
                }
            }
        }
    });
}

function renderPersonalBests() {
    const grid = document.getElementById('longest-sessions-grid');
    if (!grid) return;
    grid.innerHTML = "";
    
    const pbs = {};
    sessions.forEach(sess => {
        if (!pbs[sess.game_name] || sess.play_duration > pbs[sess.game_name].play_duration) {
            pbs[sess.game_name] = sess;
        }
    });
    
    const pbList = Object.values(pbs).sort((a,b) => b.play_duration - a.play_duration);
    if (pbList.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <i data-lucide="award"></i>
                <p>No records registered yet.</p>
            </div>`;
        window.lucide?.createIcons();
        return;
    }
    
    pbList.forEach(pb => {
        const item = document.createElement('div');
        item.className = "pb-item";
        item.innerHTML = `
            <div class="pb-item-info">
                <h4>${pb.game_name}</h4>
                <p>Logged on ${formatDate(pb.start_time)}</p>
            </div>
            <div class="pb-item-val">${(pb.play_duration / 3600).toFixed(2)}h</div>
        `;
        grid.appendChild(item);
    });
    window.lucide?.createIcons();
}

// Session Editing and Deletion
async function deleteSession(sessionId) {
    if (confirm("Are you sure you want to delete this session? This will reduce the game's cumulative playtime.")) {
        try {
            const res = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });
            if (res.ok) {
                refreshAllData();
            } else {
                alert("Failed to delete session");
            }
        } catch (err) {
            alert("Network error.");
        }
    }
}

function editSession(sessionId) {
    openDiaryModal(sessionId);
}

// Session Journal Viewer Modal
function viewSessionJournal(sessionId) {
    const sess = sessions.find(s => s.id === sessionId);
    if (!sess) return;
    
    const game = games.find(g => g.id === sess.game_id);
    const platform = game ? (game.platform || 'Steam') : 'Other';
    
    // Set text contents
    const platformTag = document.getElementById('view-journal-platform-tag');
    if (platformTag) {
        platformTag.textContent = platform;
        const platformClass = 'platform-' + platform.toLowerCase().replace(/\s+/g, '-');
        platformTag.className = `active-label ${platformClass}`;
    }
    
    const gameTitle = document.getElementById('view-journal-game-title');
    if (gameTitle) gameTitle.textContent = sess.game_name;
    
    const sessionDate = document.getElementById('view-journal-session-date');
    if (sessionDate) {
        sessionDate.textContent = `${formatDate(sess.start_time)} at ${formatTime(sess.start_time)} - ${formatTime(sess.end_time)}`;
    }
    
    const playtimeVal = document.getElementById('view-journal-playtime');
    if (playtimeVal) playtimeVal.textContent = formatDuration(sess.play_duration);
    
    const idletimeVal = document.getElementById('view-journal-idletime');
    if (idletimeVal) {
        const totalIdle = sess.idle_duration + sess.pause_duration;
        idletimeVal.textContent = totalIdle > 0 ? formatDuration(totalIdle) : 'None';
    }
    
    let quietList = document.getElementById('journal-quiet-segments');
    if (!quietList) {
        quietList = document.createElement('div');
        quietList.id = 'journal-quiet-segments';
        document.getElementById('view-journal-tags-container').before(quietList);
    }
    quietList.replaceChildren();
    for (const segment of sess.quiet_segments || []) {
        const line = document.createElement('p');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-sm';
        button.textContent = getTranslation(segment.counted ? 'quiet_keep_idle' : 'quiet_count');
        line.append(formatTime(segment.start_time) + ' · ' + formatSecondsToTimer(segment.seconds) + ' ', button);
        quietList.append(line);
        button.onclick = async () => {
            button.disabled = true;
            try {
                const response = await fetch('/api/sessions/' + sess.id + '/quiet/' + segment.id, {
                    method: 'PUT',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({counted: !segment.counted}),
                });
                if (!response.ok) throw new Error((await response.json()).error);
                await refreshAllData();
                viewSessionJournal(sessionId);
            } catch (error) {
                alert(error.message);
                button.disabled = false;
            }
        };
    }

    // Render tags
    const tagsContainer = document.getElementById('view-journal-tags-container');
    if (tagsContainer) {
        tagsContainer.innerHTML = "";
        if (sess.tags && sess.tags.length > 0) {
            sess.tags.forEach(t => {
                if (t.trim() !== "") {
                    const badge = document.createElement('span');
                    badge.className = "diary-tag-badge";
                    badge.textContent = t;
                    tagsContainer.appendChild(badge);
                }
            });
        }
    }
    
    // Notes text
    const notesBox = document.getElementById('view-journal-notes-text');
    if (notesBox) {
        if (sess.diary_entry && sess.diary_entry.trim() !== "") {
            notesBox.textContent = sess.diary_entry;
            notesBox.style.fontStyle = 'normal';
            notesBox.style.color = 'var(--text-secondary)';
        } else {
            notesBox.textContent = "No gameplay journal notes recorded for this session.";
            notesBox.style.fontStyle = 'italic';
            notesBox.style.color = 'var(--text-muted)';
        }
    }
    
    // Media attachment preview
    const mediaContainer = document.getElementById('view-journal-media-container');
    const imgPreview = document.getElementById('view-journal-img-preview');
    const videoPreview = document.getElementById('view-journal-video-preview');
    
    if (mediaContainer && imgPreview && videoPreview) {
        imgPreview.style.display = 'none';
        imgPreview.src = '';
        videoPreview.style.display = 'none';
        videoPreview.src = '';
        mediaContainer.style.display = 'none';
        
        if (sess.video_clip && sess.video_clip.trim() !== "") {
            mediaContainer.style.display = 'block';
            if (sess.video_clip.endsWith(".mp4")) {
                videoPreview.src = `/clips/${sess.video_clip}`;
                videoPreview.style.display = 'block';
            } else {
                imgPreview.src = sess.video_clip;
                imgPreview.style.display = 'block';
            }
        }
    }
    
    // Edit Button handler transition
    const editBtn = document.getElementById('view-journal-btn-edit');
    if (editBtn) {
        const newEditBtn = editBtn.cloneNode(true);
        editBtn.parentNode.replaceChild(newEditBtn, editBtn);
        
        newEditBtn.addEventListener('click', () => {
            closeModal('view-journal-detail-modal');
            setTimeout(() => {
                openDiaryModal(sessionId);
            }, 150);
        });
    }
    
    openModal('view-journal-detail-modal');
    window.lucide?.createIcons();
}

// Media popups helper
function viewMediaPopup(url) {
    window.open(url, '_blank');
}

// Gamepad Console Mode Navigation
let gamepadConnected = false;
let lastGamepadState = {};
function initGamepadLoop() {
    window.addEventListener("gamepadconnected", (e) => {
        gamepadConnected = true;
        document.getElementById("gamepad-status-indicator").style.display = "flex";
        requestAnimationFrame(pollGamepad);
    });
    
    window.addEventListener("gamepaddisconnected", () => {
        gamepadConnected = false;
        document.getElementById("gamepad-status-indicator").style.display = "none";
    });
}

function pollGamepad() {
    if (!gamepadConnected) return;
    
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gamepads[0];
    if (!gp) {
        requestAnimationFrame(pollGamepad);
        return;
    }
    
    const pressed = (btnIdx) => {
        const b = gp.buttons[btnIdx];
        return b && (typeof b === "object" ? b.pressed : b === 1.0);
    };
    
    const state = {
        a: pressed(0),
        b: pressed(1),
        x: pressed(2),
        y: pressed(3),
        up: pressed(12) || gp.axes[1] < -0.5,
        down: pressed(13) || gp.axes[1] > 0.5,
        left: pressed(14) || gp.axes[0] < -0.5,
        right: pressed(15) || gp.axes[0] > 0.5
    };
    
    if (state.a && !lastGamepadState.a) {
        const focused = document.activeElement;
        if (focused) focused.click();
    }
    if (state.b && !lastGamepadState.b) {
        const activeModal = document.querySelector(".modal-overlay.open");
        if (activeModal) {
            const closeBtn = activeModal.querySelector(".btn-close-modal");
            if (closeBtn) closeBtn.click();
        }
    }
    if (state.x && !lastGamepadState.x) {
        openModal('manual-log-modal');
    }
    if (state.y && !lastGamepadState.y) {
        switchTab('settings-tab');
    }
    if (state.down && !lastGamepadState.down) {
        navigateFocus(1);
    }
    if (state.up && !lastGamepadState.up) {
        navigateFocus(-1);
    }
    
    lastGamepadState = state;
    requestAnimationFrame(pollGamepad);
}

function navigateFocus(direction) {
    const focusables = Array.from(document.querySelectorAll('button, input, select, textarea, [tabindex="0"]'))
        .filter(el => el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && !el.classList.contains('hidden') && (el.closest('.modal-overlay.open') ? true : !el.closest('.modal-overlay')));
    
    if (focusables.length === 0) return;
    
    let index = focusables.indexOf(document.activeElement);
    if (index === -1) {
        focusables[0].focus();
    } else {
        index = (index + direction + focusables.length) % focusables.length;
        focusables[index].focus();
    }
}

// Controller battery status helper
function pollControllerBattery() {
    const badge = document.getElementById('controller-battery-badge');
    if (!badge) return;
    
    fetch('/api/system/controllers')
        .then(res => res.json())
        .then(data => {
            if (data.connected) {
                badge.textContent = `${data.type.toUpperCase()} (Battery: ${data.level.toUpperCase()})`;
                if (data.level === 'empty' || data.level === 'low') {
                    badge.style.backgroundColor = 'var(--danger)';
                    badge.style.color = '#fff';
                } else {
                    badge.style.backgroundColor = 'var(--success)';
                    badge.style.color = '#fff';
                }
            } else {
                badge.textContent = "Disconnected";
                badge.style.backgroundColor = 'rgba(255,255,255,0.05)';
                badge.style.color = 'var(--text-secondary)';
            }
        })
        .catch(() => {});
}

// Diary media handler helper
function handleDiaryMedia(file) {
    if (!file) return;
    
    const container = document.getElementById('diary-media-preview-container');
    const previewImg = document.getElementById('diary-media-img-preview');
    const previewVideo = document.getElementById('diary-media-video-preview');
    
    container.classList.add('hidden');
    previewImg.classList.add('hidden');
    previewVideo.classList.add('hidden');
    
    if (file.type.startsWith('video/')) {
        const formData = new FormData();
        formData.append('video', file);
        
        fetch('/api/sessions/upload-video', {
            method: 'POST',
            body: formData
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                activeDiaryMedia = data.filename;
                previewVideo.src = `/clips/${data.filename}`;
                previewVideo.classList.remove('hidden');
                container.classList.remove('hidden');
            } else {
                alert("Failed to upload video clip");
            }
        })
        .catch(() => alert("Error uploading video"));
    } else if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                const maxDim = 1200;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                const base64 = canvas.toDataURL('image/jpeg', 0.9);
                activeDiaryMedia = base64;
                previewImg.src = base64;
                previewImg.classList.remove('hidden');
                container.classList.remove('hidden');
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// Utility formatting helpers
function formatDuration(seconds) {
    if (seconds < 0) seconds = 0;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    
    if (h > 0) {
        return `${h}h ${m}m`;
    }
    if (m > 0) {
        return `${m}m`;
    }
    return `${s}s`;
}

function formatSecondsToTimer(seconds) {
    if (seconds < 0) seconds = 0;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    
    const hh = String(h).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    
    return `${hh}:${mm}:${ss}`;
}

function formatHoursDecimal(seconds) {
    const hrs = seconds / 3600;
    if (hrs === 0) return "0h";
    if (hrs < 0.1) return `${Math.round(seconds / 60)}m`;
    return `${hrs.toFixed(1)}h`;
}

function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function openQuickLog(gameId) {
    openModal('manual-log-modal');
    
    const manualSelect = document.getElementById('manual-log-game');
    if (manualSelect) {
        manualSelect.value = gameId;
        manualSelect.dispatchEvent(new Event('change'));
    }
    
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('manual-log-end').value = now.toISOString().slice(0, 16);
    
    const start = new Date(now.getTime() - 60 * 60 * 1000);
    document.getElementById('manual-log-start').value = start.toISOString().slice(0, 16);
    document.getElementById('manual-log-duration').value = 60;
}

async function browseSavesFolder(inputId) {
    try {
        const res = await fetch('/api/system/select-folder', { method: 'POST' });
        const data = await res.json();
        if (data.success && data.path) {
            document.getElementById(inputId).value = data.path;
        }
    } catch (err) {
        console.error("Error browsing folders:", err);
    }
}

// Series Management Global Handlers
async function loadSeriesList() {
    try {
        const res = await fetch('/api/settings/series');
        if (res.ok) {
            globalSeriesList = await res.json();
            renderSettingsSeriesList();
            populateSeriesDropdowns();
        }
    } catch (err) {
        console.error("Error loading series list:", err);
    }
}

function renderSettingsSeriesList() {
    const container = document.getElementById('settings-series-list-container');
    if (!container) return;
    
    container.innerHTML = "";
    if (globalSeriesList.length === 0) {
        container.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 13px; padding: 12px;">No series defined yet.</div>`;
        return;
    }
    
    globalSeriesList.forEach(seriesName => {
        const item = document.createElement('div');
        item.className = 'series-list-item';
        item.innerHTML = `
            <span>${seriesName}</span>
            <button type="button" onclick="deleteGlobalSeries('${seriesName.replace(/'/g, "\\'")}')" title="Delete series name">
                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
            </button>
        `;
        container.appendChild(item);
    });
    window.lucide?.createIcons();
}

async function addGlobalSeries(name) {
    try {
        const res = await fetch('/api/settings/series', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name })
        });
        if (res.ok) {
            await loadSeriesList();
            renderGamesGrid();
        } else {
            const errData = await res.json();
            alert(errData.error || "Failed to add series");
        }
    } catch (err) {
        console.error("Error adding series:", err);
    }
}

async function deleteGlobalSeries(name) {
    if (!confirm(`Are you sure you want to delete the series "${name}"? Games currently assigned to this series will still keep their tag until edited.`)) {
        return;
    }
    try {
        const res = await fetch('/api/settings/series', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name })
        });
        if (res.ok) {
            await loadSeriesList();
            renderGamesGrid();
        }
    } catch (err) {
        console.error("Error deleting series:", err);
    }
}

function populateSeriesDropdowns(selectedForEdit = null) {
    const addSelect = document.getElementById('add-game-series');
    if (addSelect) {
        addSelect.innerHTML = `<option value="">-- Select Series (Optional) --</option>` + 
            globalSeriesList.map(s => `<option value="${s}">${s}</option>`).join('');
    }
    
    const editSelect = document.getElementById('edit-game-series');
    if (editSelect) {
        const allSeries = new Set(globalSeriesList);
        if (selectedForEdit) {
            allSeries.add(selectedForEdit);
        }
        editSelect.innerHTML = `<option value="">-- Select Series (Optional) --</option>` + 
            Array.from(allSeries).map(s => `<option value="${s}" ${s === selectedForEdit ? 'selected' : ''}>${s}</option>`).join('');
    }
}

function updatePauseBanner() {
    const banner = document.getElementById('pause-status-banner');
    if (!banner) return;
    if (manualPause) {
        if (banner.style.display !== 'flex') {
            banner.style.display = 'flex';
            window.lucide?.createIcons();
        }
    } else {
        banner.style.display = 'none';
    }
}

async function resumeTrackingFromBanner() {
    try {
        const res = await fetch('/api/pause', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ manual_pause: false })
        });
        const data = await res.json();
        manualPause = data.manual_pause;
        updatePauseBanner();
        updateActiveSessionWidget();
    } catch (err) {
        console.error("Error resuming tracking from banner:", err);
    }
}
