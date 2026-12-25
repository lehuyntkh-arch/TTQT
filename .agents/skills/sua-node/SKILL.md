---
name: sua-node
description: Sửa một Code node (hoặc prompt) của workflow TTQT trên n8n theo đúng quy trình
---

<!-- Tự sinh từ lenh/sua-node.md bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->

Sửa node theo yêu cầu: (lời người dùng gõ kèm lệnh: <WF> <tên node> <việc cần sửa>)

Làm đúng thứ tự, mỗi bước xong mới sang bước sau:

0. Đọc sổ điều phối: `docs/ke_hoach/README.md` và file kế hoạch của việc liên quan (AGENTS.md, mục "Sổ điều phối"). Việc đang dở hoặc lỗi chưa khắc phục chạm phần sắp làm, hoặc nằm trong mục "Đang dở, không được làm tiếp khi chưa hỏi": báo người dùng, dừng.
1. Tra `KIEN_TRUC.md` (bảng "Sửa X thì mở file nào", mục hàm chép ở nhiều node) và tìm node trong `docs/ban_do_node.md`. Node > 40 KB: tìm hàm trong `docs/muc_luc_ham.md`, chỉ Read khoảng dòng đó. Đọc mục liên quan của `docs/thiet_ke_quy_trinh.md`. Không đọc `workflows/*.json`.
2. Quy tắc nghiệp vụ mới hoặc sửa quy tắc cũ: làm theo `/them-quy-tac` trước. Yêu cầu mâu thuẫn quy tắc đã chốt: hỏi lại người dùng, dừng.
3. n8n: get_user_preferences; so `updatedAt` của workflow (search_workflows) với `workflows/<WF>.json`. Khác thì lấy về bằng `/dong-bo` trước.
4. Sửa `nodes/<WF>/<node>.js` (hoặc `.txt`) trên máy. Chỉ sửa node này; viết tổng quát, không điều kiện theo một hồ sơ. Chạy thử cục bộ (`npm run kiem`, thêm ca thử vào `test/thu_quy_tac.js` hoặc `test/thu_ghep_goi.js` nếu là quy tắc WF-B, ghép gói WF-0).
5. Đưa lên n8n: update_workflow setNodeParameter `/jsCode` (toàn bộ code), kèm versionName, versionDescription tiếng Việt. KHÔNG publish, KHÔNG chạy hồ sơ thật khi người dùng chưa đồng ý (chỉ TEST-…).
6. `/dong-bo` workflow vừa sửa; `git diff` chỉ đổi đúng node đã sửa; `npm run kiem` đạt.
7. Sửa mục liên quan của `docs/thiet_ke_quy_trinh.md`, thêm một dòng Nhật ký mục 8 (giữ 10 dòng, dòng cũ chuyển sang `docs/nhat_ky.md`); đổi vai trò node quan trọng thì sửa `KIEN_TRUC.md`. Commit một lần cùng code (ghi chú tiếng Việt).
8. Báo người dùng ngắn gọn: đã đổi gì, kết quả kiểm, việc còn chờ họ quyết (publish, chạy TEST).
9. Ghi sổ (kể cả khi dừng giữa chừng): việc thuộc một kế hoạch trong `docs/ke_hoach/` thì cập nhật trạng thái bước (xong + commit; lỗi + đã/chưa khắc phục), thêm một dòng "Phiên làm việc", sửa bảng tổng `README.md`; commit cùng code.
