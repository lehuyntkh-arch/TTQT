# Kế hoạch: giao diện xử lý phát hiện (Findings) kèm bản nháp phụ lục

## Thông tin chung

- Mã việc: giao_dien_findings
- Mục tiêu: chuyên viên quyết từng phát hiện trên một trang web, thấy ngay ô nào của phụ lục đổi (kể cả khi chưa quyết hết), mỗi quyết định ghi tên người và giờ.
- Phạm vi: `giao_dien/` (trang web và máy chủ đăng nhập), WF-W_Giao_Dien (n8n: đọc hồ sơ, ghi quyết định), `cai_dat/` (bộ cài một lệnh lên máy chủ riêng). KHÔNG làm: sửa quy tắc WF-B, mẫu WF-C, `docker/`, thêm credential; không thay luồng xuất 3 bước (bản chính thức vẫn do WF-C1 xuất).
- Người yêu cầu: người dùng
- Ngày mở: 22/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 22/12/2026 | Q1 | Findings đổi thì thấy ngay phụ lục đổi; dựng được bản nháp phụ lục khi chưa quyết | "khi findings thay đổi thì tôi phải thấy ngay được thay đổi đó ảnh hưởng đến file phụ lục thế nào (có thể dựng trước 1 bản nháp của phụ lục khi tôi chưa quyết định findings)" |
| 22/12/2026 | Q2 | Mỗi người dùng một mật khẩu riêng | "mật khẩu đặt riêng theo từng người dùng" |
| 22/12/2026 | Q3 | Trợ lý tự nghiên cứu, đề xuất, sửa giao diện | "đóng vai chuyên gia, tự nghiên cứu, đề xuất và chỉnh sửa cho tôi sao cho thân thiện, đẹp mắt nhất" |
| 22/12/2026 | Q4 | Giao diện chạy trên máy chủ riêng (homeserver), không dùng GitHub Pages; GitHub chỉ giữ mã; có bộ cài một lệnh | "Thiết kế luôn cho tôi bộ front-end đẹp mắt để sau này tôi deploy về homeserver. Tất cả tối ưu trên github và làm bộ cài one-click" |

## Thiết kế

- Ba phần: trình duyệt → máy chủ giao diện (homeserver) → n8n (WF-W). Trình duyệt không gọi thẳng n8n, nên không cần CORS và khóa n8n không ra khỏi máy chủ. (Bản đầu ngày 22/12/2026 định dùng GitHub Pages và Data Table n8n: bỏ theo Q4.)
- Không để n8n phục vụ trang: từ 1.103.0 n8n bọc HTML của Webhook trong iframe hạn chế.
- Bản nháp chạy NGUYÊN mã `nodes/WF-B`, `nodes/WF-C` trong Web Worker, sinh lúc dựng image, không chép tay. Không ghi Ket_Qua; file tải về bắt đầu `NHAP_`.
- Mật khẩu: scrypt N=2^17, r=8, p=1, muối 16 byte riêng từng người, băm ở máy chủ. Mã mời dùng một lần, 72 giờ. Phiên: cookie HttpOnly, SameSite=Strict, lưu bản băm, nghỉ 8 giờ thì hết, tối đa 24 giờ. Sai 5 lần khóa 15 phút theo tên và địa chỉ, 20 lần theo tên.
- Vai trò: quan_tri, chuyen_vien, chi_xem; kiểm ở máy chủ cho từng lệnh.
- Quyết định lưu ngay ở máy chủ (đang soạn), bấm "Ghi vào hệ thống" mới vào Findings: để lần xuất tự động của WF-R không chạy khi chuyên viên còn đang cân nhắc. Ghi có so giá trị cũ; dòng vừa bị sửa trả về để xem lại.
- WF-W ghi xong gọi WF-B để R12 vào Raw và phát hiện phụ thuộc được tính lại. Phát hiện mới sinh từ bản nháp chưa có trong Findings thì giữ lại, ghi ở lần sau (không tự thêm dòng vào Findings).
- Hai dòng R12 của cùng một gói quyết cùng nhau ở giao diện. Bảng Findings vẫn cho chọn lẻ: B7.
- Bộ cài: Docker Compose, dựng image tại chỗ (chạy được cả ARM). n8n mới nhận workflow giữ nguyên ID và bốn vỏ credential rỗng cùng ID nên các workflow gọi nhau không đứt.

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Bản mẫu giao diện chạy được (dữ liệu hồ sơ thử đổi tên, đăng nhập giả) | — | xong | Claude Code | 22/12/2026 | không cần | Playwright 1440, 1000, 390, 360; so phụ lục với mã WF-C: 1.919 ô, 0 lệch | Artifact riêng tư, chưa đưa vào kho |
| B2 | Duyệt hướng làm | B1 | xong | người dùng | 22/12/2026 | không cần | Q4 | Đổi từ GitHub Pages sang máy chủ riêng |
| B3 | Trang web và máy chủ: đăng nhập, mã mời, vai trò, danh sách hồ sơ, bàn làm việc, quản trị; bản nháp chạy mã nodes/ | B2 | xong | Claude Code | 22/12/2026 | cùng commit | test/thu_giao_dien.js; Playwright hai người dùng cùng lúc, 1440, 1000, 390 | |
| B4 | WF-W_Giao_Dien (nodes/WF-W, workflows/) | B2 | xong | Claude Code | 22/12/2026 | cùng commit | n8n 2.46.6 chạy tại chỗ: đủ nhánh, sai khóa, xung đột; node Google thay bằng dữ liệu mẫu | Chưa chạy với Google thật |
| B5 | Bộ cài một lệnh, tài liệu, GitHub Actions cài thật | B3, B4 | xong | Claude Code | 22/12/2026 | cùng commit | test/thu_cai_dat.js; Actions "Thu bo cai": giao diện, trọn bộ, PowerShell, cú pháp Windows | Chưa thử trên Windows có Docker Desktop, chưa thử Cloudflare thật |
| B5b | Gộp nhánh claude/giao-dien-findings vào main | B5 | xong | Claude Code | 22/12/2026 | cùng commit | Actions trên main; tải thử lệnh cài từ main | Người dùng đồng ý 22/12/2026 |
| B6 | Cài lên homeserver; nhập WF-W vào n8n đang chạy, publish; chạy trọn một hồ sơ TEST | B5b | chờ người dùng | Antigravity | 25/12/2026 | — | so phụ lục WF-C1 với bản nháp cuối | Đã cài VM và publish `WF-W` live (`7k1l66pdIa0jvFPP`, giữ `Kiem_Khoa` thật); chỉ còn đối chiếu 1 hồ sơ `TEST` sau khi cập nhật VM lên `2.2.2` |
| B7 | Quy tắc quyết R12 theo cặp trong WF-B | — | xong | Codex | 25/12/2026 | cca8803 | `test/thu_bao_ve_tien.js`, `test/thu_quy_tac.js` | Đã thực hiện & publish trong `2.1.11` |

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity | B6–B7 | Đồng bộ trạng thái: B7 đã xong & publish ở `2.1.11` (`cca8803`); B6 đã cài VM và publish `WF-W` (`7k1l66pdIa0jvFPP`). Nhánh `chore/hoan-tat-ton-dong-publish-wflt`. | `npm run kiem` đạt 31/31; `WF-W` live active | — | — | Chờ người dùng cập nhật VM lên `2.2.2` và đối chiếu 1 hồ sơ `TEST` (B6) |
| 22/12/2026 18:00 | Claude Code | B5b | Gộp vào main theo đồng ý của người dùng | npm run kiem đạt | — | — | Chờ người dùng: B6, B7 |
| 22/12/2026 17:40 | Claude Code | B3, B4, B5 | Dựng giao diện thật, WF-W, bộ cài, tài liệu; npm run kiem chạy song song | npm run kiem đạt 20 bộ; Actions "Thu bo cai" đạt | cai.ps1 chạy trên Linux không đọc được .env do container ghi bằng root | đã khắc phục (chạy container bằng người dùng hiện tại) | Chờ người dùng: B6, B7 |
| 22/12/2026 16:50 | Claude Code | B1 | Nghiên cứu, bản mẫu lần 2 (đăng nhập theo người, dấu quyết định, nhật ký, ba phần trên điện thoại), lập kế hoạch | Playwright đạt; npm run kiem đạt | — | — | Chờ người dùng duyệt B2, B7 |

## Đang dở, không được làm tiếp khi chưa hỏi

- B6: `WF-W` đã publish (`7k1l66pdIa0jvFPP`); chờ người dùng cập nhật VM lên `2.2.2` và chạy thử đối chiếu 1 hồ sơ `TEST`.
