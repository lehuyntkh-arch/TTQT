# Kế hoạch: <tên việc>

Chép file này thành `docs/ke_hoach/<ma_viec>.md` (mã việc chữ thường, gạch dưới, ví dụ `ra_soat_kho`), điền đủ các mục, thêm một dòng vào bảng tổng `docs/ke_hoach/README.md`. `npm run kiem` (test/kiem_so.js) kiểm đúng mẫu.

## Thông tin chung

- Mã việc: <ma_viec>
- Mục tiêu: <một hai câu>
- Phạm vi: <workflow, node, file sẽ chạm; việc KHÔNG làm>
- Người yêu cầu: người dùng
- Ngày mở: dd/mm/yyyy
- Trạng thái chung: đang mở

(Trạng thái chung là một trong: đang mở, tạm dừng, đã đóng.)

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| dd/mm/yyyy | Q1 | <quyết định> | "<trích lời>" |

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | <việc> | — | chưa làm | — | — | — | <lệnh, test_workflow, execution id> | |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dd/mm/yyyy hh:mm | Claude Code / Antigravity / Codex | B1 | <việc> | <npm run kiem đạt; exec …> | — | — | <việc phiên sau làm> |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
