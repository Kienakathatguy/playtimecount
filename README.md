# PlayTime Tracker

PlayTime Tracker là ứng dụng Windows ghi lại thời gian chơi game PC và game giả lập. Lịch sử phiên chơi được lưu trên máy.

## Vì sao mình làm app này

Có hôm đi làm về mệt, mình chỉ muốn mở game chơi một chút để thư giãn. Chơi được một lúc thì ngủ quên, game vẫn mở. Đến lúc xem lại, bộ đếm đã cộng dư cả chục tiếng. Nhìn con số đó, mình chẳng còn biết mình đã thực sự chơi bao lâu.

Mình làm PlayTime Tracker để tách thời gian chơi khỏi lúc mình rời máy. App cũng có thể bù lại một đoạn không có thao tác nếu mình quay lại tương tác trong cùng game, chẳng hạn sau một cutscene dài.

## Tải và chạy trên Windows

1. Mở [GitHub Releases](https://github.com/Kienakathatguy/playtimecount/releases/latest), vào **Assets** và tải **PlayTimeTracker-cutscene.exe**.
2. Đặt file vào một thư mục bạn có quyền ghi, rồi mở file. Bạn không cần cài Python.
3. Trong **Games Library**, chọn **Add Game** rồi dùng **Find running games** để chọn cửa sổ game đang mở.
4. Đóng dashboard để app tiếp tục chạy trong khay hệ thống. Khi muốn dừng và lưu phiên đang theo dõi, chọn **Exit** ở biểu tượng PlayTime Tracker trong khay.

Nếu đang cập nhật từ bản cũ, hãy thoát bản cũ trước và đặt EXE mới cạnh file dữ liệu hiện có để tiếp tục dùng lịch sử.

## Cách dùng

- **Thêm game và bắt đầu đếm.** Mở game, chọn **Games Library → Add Game → Find running games**, chọn cửa sổ rồi lưu. Với game giả lập dùng chung một file EXE, điền thêm phần tiêu đề cửa sổ riêng của từng game vào **Window Title Filter**.
- **Theo dõi phiên.** Dashboard hiện thời gian chơi và trạng thái idle. App tự dừng đếm khi game chạy nền, màn hình khóa hoặc không có thao tác quá ngưỡng idle. Bạn cũng có thể chọn **Pause Tracking** để dừng thủ công.
- **Xem cutscene dài.** Nếu game vẫn giữ focus và bạn tương tác lại trong khoảng tự bù, app sẽ cộng lại đoạn đủ điều kiện. Chọn **Hoàn tác** trên dashboard nếu đó là lúc bạn thực sự rời máy.
- **Chỉnh lịch sử.** Mở **Session History** để xem hoặc sửa một phiên. Trong chi tiết phiên, bạn có thể chuyển từng đoạn không thao tác giữa giờ chơi và idle.
