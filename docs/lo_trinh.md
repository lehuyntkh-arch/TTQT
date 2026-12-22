# Lộ trình sản phẩm

Rà ngày 22/12/2026 theo góc nhìn một sản phẩm bán được. Phần "Đã làm" nằm trong hướng hiện có. Phần "Chờ quyết" đổi hướng, tốn tiền hoặc không lùi lại được, nên chủ kho quyết từng mục.

## Đã làm

| Mảng | Có gì | Từ bản |
| --- | --- | --- |
| Người dùng | Tài khoản riêng, vai trò, nhật ký, phân công, hạn, trao đổi | 1.0, 1.1 |
| Công việc | Bản nháp phụ lục tức thì, chống ghi đè, phiếu in, bảng tổng hợp | 1.0, 1.1 |
| Vận hành | Cài một lệnh, cập nhật có đường lùi, bản lưu hằng ngày, trang tình trạng | 1.0, 1.1 |
| Chất lượng | Thử trên Chrome thật, cài thật trên GitHub Actions, quét CodeQL, dữ liệu thử ẩn danh | 1.0, 1.1 |

## Chờ quyết

Xếp theo lợi ích so với công sức.

| Mã | Việc | Được gì | Đánh đổi | Đề xuất |
| --- | --- | --- | --- | --- |
| N1 | Nộp hồ sơ ngay trên trang: tạo hồ sơ, tải file lên, bấm chạy WF-0, xem tiến độ | Chuyên viên không cần mở Drive, form n8n. Đây là chỗ khó dùng nhất còn lại | WF-W được quyền ghi Drive và chạy WF-0 (tốn hạn mức Gemini); cần giới hạn ai được chạy | Nên làm trước |
| N2 | Duyệt hai cấp: chuyên viên đề xuất, lãnh đạo duyệt rồi mới ghi Findings | Đúng quy trình cơ quan, rõ trách nhiệm | Thêm một bước, chậm hơn khi chỉ có một người | Làm dạng bật, tắt theo cơ quan |
| N3 | Xác thực hai lớp bằng ứng dụng trên điện thoại | Cần khi mở ra Internet | Người dùng thêm một thao tác; phải có cách cứu khi mất điện thoại | Làm cùng lúc mở ra Internet |
| N4 | Xem file gốc cạnh phát hiện, mở đúng trang có số liệu | Quyết nhanh hơn, ít phải lật hồ sơ giấy | WF-W đọc thêm file Drive; phát hiện cũ có thể chưa ghi trang | Sau N1 |
| N5 | Thay Google Sheets bằng PostgreSQL | Nhanh, chịu được nhiều hồ sơ, không vướng hạn mức Google | Sửa hầu hết workflow, mất cách sửa trực tiếp trên bảng quen thuộc | Chỉ khi có trên 20 hồ sơ cùng lúc hoặc nhiều cơ quan |
| N6 | Nhiều cơ quan dùng chung một hệ thống | Bán dạng dịch vụ | Cần N5, tách dữ liệu, trách nhiệm pháp lý khi giữ hồ sơ của người khác | Giai đoạn đầu nên cài riêng từng cơ quan |
| N7 | Giấy phép và kho riêng tư | Kho đang công khai, chưa có giấy phép: người khác xem được mã, chưa có điều khoản rõ | Riêng tư thì lệnh cài một dòng cần đổi cách tải | Quyết trước khi chào bán |
| N8 | Xóa tên thật khỏi lịch sử Git | Bản hiện tại đã ẩn danh, bản cũ trong lịch sử vẫn còn tên thật | Viết lại lịch sử, mọi máy phải tải lại kho | Làm cùng N7 |
| N9 | Nâng thư viện đọc Excel trong image n8n | Hết cảnh báo bảo mật của `xlsx` 0.18.5 | Sửa `docker/Dockerfile`, đổi image đang chạy, thử lại mọi node đọc Excel | Làm khi chuyển n8n về homeserver |
| N10 | Quy tắc quyết R12 theo cặp ngay trong WF-B | Bảng Findings hết đường chọn lẻ làm lệch tổng | Đổi quy tắc đang chạy | Nên làm |

## Cố ý không làm

- Trợ lý chat AI trong trang: trái nguyên tắc ý kiến chuyên viên là cuối cùng, tốn hạn mức, chưa có nhu cầu rõ.
- Ứng dụng điện thoại riêng: trang đã chạy tốt trên điện thoại.
- Cho sửa thẳng ô phụ lục trên trang: bản chính thức vẫn sửa bằng Excel theo luồng 3 bước.
