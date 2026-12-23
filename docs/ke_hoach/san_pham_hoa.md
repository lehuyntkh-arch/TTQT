# Kế hoạch: tinh chỉnh kho theo chuẩn sản phẩm

## Thông tin chung

- Mã việc: san_pham_hoa
- Mục tiêu: bổ sung những phần một sản phẩm bán được phải có (quản lý nhiều hồ sơ, vận hành an toàn, chất lượng, bảo mật) mà không đổi hướng hiện tại.
- Phạm vi: `giao_dien/`, `cai_dat/`, WF-W (chỉ ở kho), dữ liệu thử, GitHub Actions, tài liệu. KHÔNG làm: n8n đang chạy, quy tắc WF-B, mẫu WF-C, `docker/`, credential; các việc rẽ hướng ở `docs/lo_trinh.md` mục Chờ quyết.
- Người yêu cầu: người dùng
- Ngày mở: 22/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 22/12/2026 | Q1 | Trợ lý tự chọn, tự làm phần trong hướng hiện có; việc rẽ hướng thì hỏi | "tiếp tục suy nghĩ, đề xuất thêm các hướng tinh chỉnh, tối ưu hoặc phát triển thêm đối với repo này giống như các mô hình thương mại. Tự quyết định, tự làm hết. Cái nào rẽ nhánh mới cần tôi quyết" |

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Ẩn danh test/du_lieu/TEST-DS06.json, kết quả mẫu, hồ sơ mẫu | — | xong | Claude Code | 22/12/2026 | cùng commit | test/chay.js: số liệu y nguyên, chỉ tên đổi | Lịch sử Git còn tên cũ (lộ trình N8) |
| B2 | Trang Hồ sơ: tổng quan, tìm, lọc, phân công, hạn, bảng tổng hợp; trao đổi; phiếu in | — | xong | Claude Code | 22/12/2026 | cùng commit | test/thu_giao_dien.js, giao_dien/thu_trinh_duyet.js | |
| B3 | Trang Hệ thống, bản lưu hằng ngày, báo bản mới; WF-W thêm tổng tiền, lệnh tinh_trang | — | xong | Claude Code | 22/12/2026 | cùng commit | test/thu_giao_dien.js | |
| B4 | Bộ cài: sao lưu trước khi cập nhật, tự quay về bản cũ | — | xong | Claude Code | 22/12/2026 | cùng commit | Actions "Thu bo cai", bước bản mới hỏng | |
| B5 | Thử trên Chrome ở Actions, CodeQL, SECURITY.md, CHANGELOG.md, lộ trình | — | xong | Claude Code | 22/12/2026 | cùng commit | Actions | |
| B6 | Người dùng quyết N1 đến N10 | B5 | chờ người dùng | — | — | — | docs/lo_trinh.md | |

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 22/12/2026 18:20 | Claude Code | B1–B5 | Như trên | npm run kiem đạt 20 bộ; thử trên trình duyệt đạt | WF-W trả trường "loi" trùng tên trường báo lỗi | đã khắc phục (đổi thành ds_loi) | Chờ người dùng: B6 |

## Đang dở, không được làm tiếp khi chưa hỏi

- Các mục N1 đến N10 ở `docs/lo_trinh.md`.
