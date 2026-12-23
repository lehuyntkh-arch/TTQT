# Bảo mật

## Báo lỗ hổng

Dùng nút "Report a vulnerability" ở tab Security của kho này (nếu chủ kho đã bật), hoặc nhắn riêng cho chủ kho. Đừng mở issue công khai kèm cách khai thác, địa chỉ máy chủ hay dữ liệu hồ sơ.

## Phiên bản được sửa lỗi

Chỉ bản mới nhất ở nhánh `main`. Cập nhật: chạy lại lệnh cài (`cai_dat/HUONG_DAN.md`).

## Hệ thống bảo vệ gì, bằng cách nào

| Mối lo | Cách xử lý |
| --- | --- |
| Lộ mật khẩu | Băm scrypt (N=2^17), muối riêng từng người; quản trị không xem được mật khẩu |
| Dò mật khẩu | Sai 5 lần khóa 15 phút; tên không có thật trả lời giống mật khẩu sai |
| Chiếm phiên | Cookie HttpOnly, SameSite=Strict, thêm Secure khi chạy https; nghỉ 8 giờ thì hết hạn; khóa tài khoản là đóng mọi phiên |
| Trang khác gửi lệnh hộ | Kiểm Origin và tiêu đề riêng ở mọi lệnh ghi |
| Chèn mã vào trang | CSP không cho mã ngoài, không eval; mọi dữ liệu hồ sơ được thoát ký tự |
| Lộ khóa n8n, Google | Trình duyệt không gọi n8n; n8n chỉ giữ bản băm khóa; khóa Google nằm trong n8n |
| Ghi đè dữ liệu | So giá trị cũ trước khi ghi, ở cả máy chủ và WF-W; nhật ký ai làm gì |
| Hỏng dữ liệu | Bản lưu hằng ngày (14 bản), sao lưu trước mỗi lần cập nhật, tự quay về bản cũ |

## Còn hạn chế

- Chưa có xác thực hai lớp.
- Mở trong mạng nội bộ là http: người cùng mạng có thể nghe lén. Dùng Cloudflare Tunnel hoặc tên miền nếu mạng không tin cậy.
- Thư viện `xlsx` 0.18.5 và `exceljs` 4 trong image n8n có cảnh báo bảo mật đã công bố khi đọc file độc hại. Chỉ đưa vào hệ thống file từ nguồn biết rõ (việc mở trong `docs/lo_trinh.md`).
- Ai vào được n8n thì đọc được mọi hồ sơ: đặt mật khẩu mạnh và bật xác thực hai lớp của n8n.
