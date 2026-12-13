---
description: Lấy workflow từ n8n về kho (workflows/, nodes/, bản đồ node) và kiểm
argument-hint: <tên hoặc ID workflow, để trống = workflow vừa sửa>
---

Đồng bộ workflow $ARGUMENTS từ n8n về kho:

1. get_workflow_details của workflow (ID ở bảng workflow trong `CLAUDE.md`). Kết quả dài thì lưu nguyên JSON trả về ra một file tạm, không in code ra màn hình.
2. `npm run dong-bo -- <file tạm>`: ghi `workflows/<tên>.json` (bỏ pinData, staticData, shared), tách `nodes/<WF>/`, sinh lại `docs/ban_do_node.md`, `docs/muc_luc_ham.md`.
3. `git diff --stat` rồi `git diff` các file trong `nodes/`: chỉ đổi đúng node đã sửa. Có thay đổi lạ (ai đó sửa trên n8n): báo người dùng trước khi commit.
4. `npm run kiem` đạt thì commit (ghi chú tiếng Việt, nêu updatedAt của workflow).
