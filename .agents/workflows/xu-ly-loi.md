---
description: Phân tích mọi lỗi đang mở (tab Loi_Van_Hanh qua WF-E) và đề xuất sửa kho trong MỘT lượt, sửa khi được duyệt
---

<!-- Tự sinh từ lenh/xu-ly-loi.md bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->

Xử lý lỗi vận hành, phạm vi: (lời người dùng gõ kèm lệnh: <để trống = mọi lỗi mới; hoặc workflow, dossier_id, loi_id cần xử lý>) (trống = mọi lỗi trạng thái moi).

0. Đọc sổ điều phối: `docs/ke_hoach/README.md` và file kế hoạch của việc liên quan (AGENTS.md, mục "Sổ điều phối"). Việc đang dở hoặc lỗi chưa khắc phục chạm phần sắp làm, hoặc nằm trong mục "Đang dở, không được làm tiếp khi chưa hỏi": báo người dùng, dừng. Mỗi lần chạy lệnh này là một việc: chép `docs/ke_hoach/_mau.md` thành `docs/ke_hoach/xu_ly_loi_<yyyymmdd>.md`, thêm vào bảng tổng.
1. Lấy lỗi (chỉ đọc): qua n8n MCP, execute_workflow WF-E_Ghi_Loi trigger Lay_Loi_Mo, hành động lấy lỗi trạng thái moi (ID WF-E ở bảng workflow trong `CLAUDE.md`). Chưa có WF-E trên n8n (rà soát kho Đợt 3 chưa làm): báo người dùng; chỉ làm với lỗi người dùng dán vào và các lần chạy lỗi gần đây (search_workflow_executions trạng thái error, get_workflow_execution chỉ node lỗi). Không ghi gì vào Sheets ở bước này.
2. Gom lỗi theo chu_ky (dấu vân tay: workflow, node, thông điệp đã bỏ số, ID, ngày) rồi theo nguyên nhân gốc. Ánh xạ về node qua `docs/ban_do_node.md`, `docs/muc_luc_ham.md`; chỉ Read đúng khoảng dòng, không đọc `workflows/*.json`.
3. Phân loại từng nhóm: lỗi code; thiếu hoặc sai quy tắc (theo `/them-quy-tac`, Nguyên tắc số 1 trong AGENTS.md); prompt Gemini; dữ liệu chủ đầu tư nộp sai (không sửa kho, chỉ đề xuất Review_Flags hoặc hướng dẫn chuyên viên); môi trường, hạn mức (thử lại, chờ giãn cách, khóa Gemini).
4. Lập MỘT báo cáo rồi DỪNG chờ người dùng duyệt:
   - bảng nhóm lỗi: mã nhóm, số lỗi, tổng số lần, workflow/node, nguyên nhân gốc, loại, đề xuất sửa dạng tổng quát (không gắn một hồ sơ), ca thử hồi quy sẽ thêm, có phải sửa trên n8n không;
   - chỉ số tự động hóa: số lỗi mở theo workflow, tỷ lệ lỗi hệ thống tự xử lý (tự thử lại, chuyển khóa thành công), số lần chuyên viên can thiệp trên một hồ sơ, thời gian từ lúc lỗi xuất hiện đến lúc sửa, số chỗ [CẦN BỔ SUNG]/[ĐIỀN TAY]/[CẦN KIỂM TRA] trên file xuất nếu Run_Log có;
   - nhóm nào cần người dùng quyết (quy tắc mới, mâu thuẫn quy tắc đã chốt, dữ liệu chủ đầu tư).
5. Được duyệt: sửa TẤT CẢ nhóm đã duyệt trong một lượt theo `/sua-node` và `/them-quy-tac`; thêm ca thử bằng dữ liệu tự dựng (không lấy số hồ sơ thật); `npm run kiem` đạt; sửa `docs/thiet_ke_quy_trinh.md`, một dòng Nhật ký mục 8; commit. Sửa trên n8n chỉ bản nháp, KHÔNG publish (hỏi riêng), không chạy hồ sơ thật (chỉ TEST-…).
6. Hỏi người dùng rồi mới cập nhật trạng thái lỗi qua Lay_Loi_Mo: nhóm đã sửa → da_sua kèm mã commit và mã việc trong sổ; không sửa → khong_sua kèm lý do; cần người quyết → can_nguoi_quyet.
7. Ghi sổ (kể cả khi dừng giữa chừng): cập nhật trạng thái bước (xong + commit; lỗi + đã/chưa khắc phục), ghi mã lỗi đã đóng vào bước tương ứng, thêm một dòng "Phiên làm việc", sửa bảng tổng `README.md`; commit cùng code.
