---
name: dong-bo
description: Lấy workflow từ n8n về kho (workflows/, nodes/, bản đồ node) và kiểm
---

<!-- Tự sinh từ lenh/dong-bo.md bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->

Đồng bộ workflow (lời người dùng gõ kèm lệnh: <tên hoặc ID workflow, để trống = workflow vừa sửa>) từ n8n về kho:

0. Đọc sổ điều phối: `docs/ke_hoach/README.md` và file kế hoạch của việc liên quan (AGENTS.md, mục "Sổ điều phối"). Việc đang dở hoặc lỗi chưa khắc phục chạm phần sắp làm, hoặc nằm trong mục "Đang dở, không được làm tiếp khi chưa hỏi": báo người dùng, dừng.
1. Cách chính (không tốn token, chạy được trên máy riêng có biến `N8N_API_KEY` và trên môi trường đám mây có Network secrets): `npm run keo -- <mã hoặc ID workflow>` (ví dụ `npm run keo -- WF-C`; mã, ID ở bảng workflow trong `KIEN_TRUC.md`). Lệnh tải workflow qua REST API ra file tạm rồi tự chạy `npm run dong-bo`: ghi `workflows/<tên>.json` (bỏ pinData, staticData, shared), tách `nodes/<WF>/`, sinh lại `docs/ban_do_node.md`, `docs/muc_luc_ham.md`.
2. Chỉ khi `npm run keo` báo thiếu khóa hoặc không gọi được n8n: get_workflow_details (n8n MCP), lưu NGUYÊN JSON trả về ra một file tạm (không in code ra màn hình, không tự gõ lại JSON), rồi `npm run dong-bo -- <file tạm>`.
3. `git diff --stat` rồi `git diff` các file trong `nodes/`: chỉ đổi đúng node đã sửa. Có thay đổi lạ (ai đó sửa trên n8n): báo người dùng trước khi commit.
4. `npm run kiem` đạt thì commit (ghi chú tiếng Việt, nêu updatedAt của workflow).
5. Ghi sổ (kể cả khi dừng giữa chừng): việc thuộc một kế hoạch trong `docs/ke_hoach/` thì cập nhật trạng thái bước (xong + commit; lỗi + đã/chưa khắc phục), thêm một dòng "Phiên làm việc", sửa bảng tổng `README.md`; commit cùng code.
