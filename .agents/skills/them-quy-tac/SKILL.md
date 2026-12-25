---
name: them-quy-tac
description: Ghi một quy tắc nghiệp vụ người dùng vừa chốt (hoặc sửa quy tắc cũ) vào tài liệu, code và bộ thử
---

<!-- Tự sinh từ lenh/them-quy-tac.md bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->

Quy tắc người dùng đưa ra: (lời người dùng gõ kèm lệnh: <nội dung quy tắc>)

Theo "Nguyên tắc số 1" trong `AGENTS.md`, quy tắc này áp dụng cho MỌI hồ sơ. Kiểm từng mục:

0. Đọc sổ điều phối: `docs/ke_hoach/README.md` và file kế hoạch của việc liên quan (AGENTS.md, mục "Sổ điều phối"). Việc đang dở hoặc lỗi chưa khắc phục chạm phần sắp làm, hoặc nằm trong mục "Đang dở, không được làm tiếp khi chưa hỏi": báo người dùng, dừng.
1. Viết lại quy tắc ở dạng tổng quát "gặp trường hợp nào thì xử lý thế nào": không tên dự án, mã hồ sơ, số văn bản, tên nhà thầu, số tiền của một hồ sơ (TEST-… chỉ làm ví dụ trong ngoặc). Đọc lại cho người dùng nếu cách hiểu có thể khác ý họ.
2. Tìm quy tắc cũ cùng chủ đề trong `docs/thiet_ke_quy_trinh.md` (bảng mục 1, mục 5 quy tắc WF-B, mục 6 cách lấy số). Mâu thuẫn mà người dùng chưa nói rõ thay thế: hỏi lại, dừng. Đã chốt thay thế: sửa chính câu cũ, ghi "thay quy tắc ngày …".
3. Ghi vào tài liệu: bảng mục 1 (chủ đề, quy tắc hiện hành, ngày chốt), thêm mục 5/6 nếu liên quan.
4. Tìm mọi chỗ phải đổi: code node (`KIEN_TRUC.md` bảng "Sửa X thì mở file nào", các hàm chép ở nhiều node), chú thích trong file xuất (WF-C), prompt Gemini. Không để hai quy tắc mâu thuẫn ở tài liệu, code, chú thích.
5. Code: không điều kiện theo một hồ sơ (`kiem_cau_truc.js` bắt `'TEST-…'`, so dossier_id ngoài chú thích). Thêm ca thử dữ liệu tự dựng: quy tắc WF-B → `test/thu_quy_tac.js`; ghép gói, dòng chi phí WF-0 → `test/thu_ghep_goi.js`.
6. Sửa node trên n8n theo `/sua-node`; chạy `npm run kiem` (hồi quy TEST-DS06) và, khi có dữ liệu, một hồ sơ khác hồ sơ đang chạy.
7. Thêm một dòng Nhật ký mục 8 ("Người dùng chốt …").
8. Ghi sổ (kể cả khi dừng giữa chừng): việc thuộc một kế hoạch trong `docs/ke_hoach/` thì cập nhật trạng thái bước (xong + commit; lỗi + đã/chưa khắc phục), thêm một dòng "Phiên làm việc", sửa bảng tổng `README.md`; commit cùng code.
