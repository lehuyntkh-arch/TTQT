---
description: Sửa một Code node (hoặc prompt) của workflow TTQT trên n8n theo đúng quy trình
argument-hint: <WF> <tên node> <việc cần sửa>
---

Sửa node theo yêu cầu: $ARGUMENTS

Làm đúng thứ tự, mỗi bước xong mới sang bước sau:

1. Tra `CLAUDE.md` (bảng "Sửa X thì mở file nào", mục hàm chép ở nhiều node) và tìm node trong `docs/ban_do_node.md`. Node > 40 KB: tìm hàm trong `docs/muc_luc_ham.md`, chỉ Read khoảng dòng đó. Đọc mục liên quan của `docs/thiet_ke_quy_trinh.md`. Không đọc `workflows/*.json`.
2. Quy tắc nghiệp vụ mới hoặc sửa quy tắc cũ: làm theo `/them-quy-tac` trước. Yêu cầu mâu thuẫn quy tắc đã chốt: hỏi lại người dùng, dừng.
3. n8n: get_user_preferences; so `updatedAt` của workflow (search_workflows) với `workflows/<WF>.json`. Khác thì lấy về bằng `/dong-bo` trước.
4. Sửa `nodes/<WF>/<node>.js` (hoặc `.txt`) trên máy. Chỉ sửa node này; viết tổng quát, không điều kiện theo một hồ sơ. Chạy thử cục bộ (`npm run kiem`, thêm ca thử vào `test/thu_quy_tac.js` hoặc `test/thu_ghep_goi.js` nếu là quy tắc WF-B, ghép gói WF-0).
5. Đưa lên n8n: update_workflow setNodeParameter `/jsCode` (toàn bộ code), kèm versionName, versionDescription tiếng Việt. KHÔNG publish, KHÔNG chạy hồ sơ thật khi người dùng chưa đồng ý (chỉ TEST-…).
6. `/dong-bo` workflow vừa sửa; `git diff` chỉ đổi đúng node đã sửa; `npm run kiem` đạt.
7. Sửa mục liên quan của `docs/thiet_ke_quy_trinh.md`, thêm một dòng Nhật ký mục 8 (giữ 10 dòng, dòng cũ chuyển sang `docs/nhat_ky.md`); đổi vai trò node quan trọng thì sửa `CLAUDE.md`. Commit một lần cùng code (ghi chú tiếng Việt).
8. Báo người dùng ngắn gọn: đã đổi gì, kết quả kiểm, việc còn chờ họ quyết (publish, chạy TEST).
