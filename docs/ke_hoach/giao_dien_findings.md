# Kế hoạch: giao diện xử lý phát hiện (Findings) kèm bản nháp phụ lục

## Thông tin chung

- Mã việc: giao_dien_findings
- Mục tiêu: chuyên viên quyết từng phát hiện trên một trang web, thấy ngay ô nào của phụ lục đổi (kể cả khi chưa quyết hết), mỗi quyết định ghi tên người và giờ.
- Phạm vi: thư mục mới `giao_dien/` (trang tĩnh, đặt trên GitHub Pages); workflow mới WF-W_Giao_Dien trên n8n (đăng nhập, đọc hồ sơ, ghi quyết định); hai Data Table n8n (người dùng, phiên). KHÔNG làm: sửa quy tắc WF-B, mẫu WF-C, sửa `docker/`, thêm credential; không thay luồng xuất 3 bước (bản chính thức vẫn do WF-C1 xuất).
- Người yêu cầu: người dùng
- Ngày mở: 22/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 22/12/2026 | Q1 | Findings đổi thì thấy ngay phụ lục đổi; dựng được bản nháp phụ lục khi chưa quyết | "khi findings thay đổi thì tôi phải thấy ngay được thay đổi đó ảnh hưởng đến file phụ lục thế nào (có thể dựng trước 1 bản nháp của phụ lục khi tôi chưa quyết định findings)" |
| 22/12/2026 | Q2 | Mỗi người dùng một mật khẩu riêng | "mật khẩu đặt riêng theo từng người dùng" |
| 22/12/2026 | Q3 | Trợ lý tự nghiên cứu, đề xuất, sửa giao diện | "đóng vai chuyên gia, tự nghiên cứu, đề xuất và chỉnh sửa cho tôi sao cho thân thiện, đẹp mắt nhất" |

Người dùng hỏi "đặt giao diện trên github được không": được, theo thiết kế dưới đây; việc bật GitHub Pages chờ người dùng đồng ý (B2).

## Thiết kế đề xuất (chờ duyệt)

- Chia hai phần: GitHub Pages chỉ giữ giao diện và mã node (kho đã công khai); hồ sơ, file mẫu, người dùng, phiên đăng nhập nằm ở n8n, trang gọi qua Webhook HTTPS sau khi đăng nhập. Trang Pages luôn công khai nên không có dữ liệu hồ sơ nào trong kho.
- Không để n8n phục vụ trang: từ 1.103.0 n8n bọc HTML của Webhook trong iframe hạn chế, trang mất localStorage và địa chỉ tương đối; tắt được bằng biến môi trường nhưng phải sửa Docker và giảm an toàn.
- Bản nháp chạy NGUYÊN mã node WF-B `Chay_Quy_Tac` và WF-C (`Soan_File`, `Dung_Phu_Luc`, che_do phu_luc) trong trình duyệt, sinh lại từ `nodes/` mỗi lần đẩy kho, không chép tay. Bản nháp không ghi vào Ket_Qua, tên file bắt đầu `NHAP_`.
- Mật khẩu: trình duyệt dẫn xuất bằng PBKDF2-HMAC-SHA256 600.000 vòng, muối 16 byte riêng từng người (WebCrypto); n8n chỉ lưu SHA-256 của kết quả (node Crypto; Code node hiện không mở `crypto`). Mật khẩu gốc không gửi đi, không ghi ở Sheets, kho hay chat.
- Phiên: mã ngẫu nhiên từ node Crypto, lưu bản băm, hết hạn 8 giờ, thu hồi được. Sai 5 lần khóa 15 phút; tên không tồn tại trả lời giống mật khẩu sai.
- Tạo tài khoản: quản trị tạo tên và vai trò, hệ thống cấp mã mời dùng một lần, người đó tự đặt mật khẩu. Vai trò: quản trị, chuyên viên (được quyết), chỉ xem. Mọi lệnh ghi kiểm vai trò ở n8n, không tin trang.
- Webhook chỉ nhận nguồn là địa chỉ Pages; gửi POST kiểu text/plain, mã phiên trong thân để không cần preflight.
- Ghi quyết định: update đúng dòng theo `finding_id` (status, y_kien_cv), kèm giá trị cũ để phát hiện người khác vừa sửa; tên người, giờ, giá trị cũ và mới ghi nhật ký ở Data Table (không thêm cột TTQT_BoNho). Nút "Xong" gọi luồng sẵn có (WF-R).
- Hai dòng R12 của cùng một gói phải quyết cùng nhau. Trên hồ sơ thử, chấp nhận chỉ một trong hai dòng làm tổng thẩm tra lệch đúng bằng phần thiết bị; bảng Findings hiện vẫn cho chọn lẻ. Sửa trong WF-B hay chỉ chặn ở giao diện: người dùng quyết (B7).

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Bản mẫu giao diện chạy được (dữ liệu hồ sơ thử đổi tên, đăng nhập giả) | — | xong | Claude Code | 22/12/2026 | không cần | Playwright 1440, 1000, 390, 360; so phụ lục với mã WF-C: 1.919 ô, 0 lệch | Artifact riêng tư, chưa đưa vào kho |
| B2 | Duyệt thiết kế; đồng ý bật GitHub Pages, tạo WF-W và hai Data Table | B1 | chờ người dùng | — | — | — | người dùng trả lời | |
| B3 | Đưa trang vào `giao_dien/`, script dựng từ `nodes/`, bộ thử so bản nháp với `test/chay_wfc.js`, workflow GitHub Pages | B2 | chưa làm | — | — | — | npm run kiem; mở trang Pages | Không kèm dữ liệu hồ sơ |
| B4 | WF-W: tạo người dùng, mã mời, đăng nhập, phiên, khóa khi sai | B2 | chưa làm | — | — | — | test_workflow: đúng, sai, hết hạn, sai vai trò, khóa | Để nháp, publish hỏi trước |
| B5 | WF-W: danh sách hồ sơ, đọc dữ liệu một hồ sơ, ghi quyết định, nhật ký | B4 | chưa làm | — | — | — | test_workflow trên hồ sơ TEST | |
| B6 | Rà bảo mật độc lập, publish, chạy trọn trên một hồ sơ TEST, viết hướng dẫn chuyên viên | B3, B5 | chưa làm | — | — | — | so phụ lục WF-C1 với bản nháp cuối | Hỏi trước khi publish |
| B7 | Quy tắc quyết R12 theo cặp | — | chờ người dùng | — | — | — | test/thu_quy_tac.js | Độc lập với giao diện |

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 22/12/2026 16:50 | Claude Code | B1 | Nghiên cứu, bản mẫu lần 2 (đăng nhập theo người, dấu quyết định, nhật ký, ba phần trên điện thoại), lập kế hoạch | Playwright đạt; npm run kiem đạt | — | — | Chờ người dùng duyệt B2, B7 |

## Đang dở, không được làm tiếp khi chưa hỏi

- B3 đến B6 khi chưa có đồng ý ở B2 (Pages, workflow mới, Data Table đều là thay đổi bên ngoài kho).
