---
name: xu-ly-loi
description: Phân tích mọi lỗi đang mở (tab Loi_Van_Hanh qua WF-E) và đề xuất sửa kho trong MỘT lượt, sửa khi được duyệt
---

<!-- Tự sinh từ lenh/xu-ly-loi.md bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->

Xử lý lỗi vận hành, phạm vi: (lời người dùng gõ kèm lệnh: <để trống = mọi lỗi mới; hoặc workflow, dossier_id, loi_id cần xử lý>) (trống = mọi lỗi trạng thái moi).

0. Đọc sổ điều phối: `docs/ke_hoach/README.md` và file kế hoạch của việc liên quan (AGENTS.md, mục "Sổ điều phối"). Việc đang dở hoặc lỗi chưa khắc phục chạm phần sắp làm, hoặc nằm trong mục "Đang dở, không được làm tiếp khi chưa hỏi": báo người dùng, dừng. Mỗi lần chạy lệnh này là một việc: chép `docs/ke_hoach/_mau.md` thành `docs/ke_hoach/xu_ly_loi_<yyyymmdd>.md`, thêm vào bảng tổng.
1. Lấy lỗi (chỉ đọc): qua n8n MCP, execute_workflow WF-E_Ghi_Loi (ID ở bảng workflow trong `KIEN_TRUC.md`), executionMode manual, triggerNodeName Lay_Loi_Mo, không inputs; rồi get_workflow_execution includeData, nodeNames ["Tom_Tat_Loi"]: `tom_tat` (chỉ số) và `loi_mo` (lỗi trạng thái moi, dang_phan_tich, can_nguoi_quyet, xếp theo so_lan). Thêm các lần chạy lỗi gần đây chưa vào tab (search_workflow_executions trạng thái error, get_workflow_execution chỉ node lỗi) và lỗi người dùng dán vào. Không ghi gì vào Sheets ở bước này. Lược đồ tab Loi_Van_Hanh: mục 2 `docs/thiet_ke_quy_trinh.md`.
2. Lỗi trong tab đã gom theo dấu vân tay (khoa: nguon, workflow, node, mẫu thông điệp đã bỏ mã hồ sơ, tên file, số); gom tiếp theo nguyên nhân gốc (nhiều khoa có thể chung một nguyên nhân). Ánh xạ về node qua `docs/ban_do_node.md`, `docs/muc_luc_ham.md`; chỉ Read đúng khoảng dòng, không đọc `workflows/*.json`.
3. Phân loại từng nhóm: lỗi code; thiếu hoặc sai quy tắc (theo `/them-quy-tac`, Nguyên tắc số 1 trong AGENTS.md); prompt Gemini; dữ liệu chủ đầu tư nộp sai (không sửa kho, chỉ đề xuất Review_Flags hoặc hướng dẫn chuyên viên); môi trường, hạn mức (thử lại, chờ giãn cách, khóa Gemini).
4. Lập MỘT báo cáo rồi DỪNG chờ người dùng duyệt:
   - bảng nhóm lỗi: mã nhóm, số lỗi, tổng số lần, workflow/node, nguyên nhân gốc, loại, đề xuất sửa dạng tổng quát (không gắn một hồ sơ), ca thử hồi quy sẽ thêm, có phải sửa trên n8n không;
   - chỉ số tự động hóa (lấy từ `tom_tat` của Tom_Tat_Loi: mo_theo_workflow, ty_le_tu_xu_ly, lan_can_thiep_chuyen_vien_moi_ho_so, so_ngay_tu_loi_den_sua_tb): số lỗi mở theo workflow, tỷ lệ lỗi hệ thống tự xử lý (tự thử lại, chuyển khóa thành công), số lần chuyên viên can thiệp trên một hồ sơ, thời gian từ lúc lỗi xuất hiện đến lúc sửa, số chỗ [CẦN BỔ SUNG]/[ĐIỀN TAY]/[CẦN KIỂM TRA] trên file xuất nếu Run_Log có;
   - nhóm nào cần người dùng quyết (quy tắc mới, mâu thuẫn quy tắc đã chốt, dữ liệu chủ đầu tư).
5. Được duyệt: sửa TẤT CẢ nhóm đã duyệt trong một lượt theo `/sua-node` và `/them-quy-tac`; thêm ca thử bằng dữ liệu tự dựng (không lấy số hồ sơ thật); `npm run kiem` đạt; sửa `docs/thiet_ke_quy_trinh.md`, một dòng Nhật ký mục 8; commit. Sửa trên n8n chỉ bản nháp, KHÔNG publish (hỏi riêng), không chạy hồ sơ thật (chỉ TEST-…).
6. Hỏi người dùng rồi mới cập nhật trạng thái lỗi: execute_workflow WF-E, triggerNodeName Form_Cap_Nhat_Loi, inputs formData { du_lieu: chuỗi JSON mảng [{khoa, trang_thai, commit_sua, ma_viec, nhom_nguyen_nhan, ghi_chu}] }. Nhóm đã sửa → da_sua kèm commit_sua (bắt buộc) và ma_viec (file kế hoạch); không sửa → khong_sua kèm lý do trong ghi_chu; cần người quyết → can_nguoi_quyet. Cap_Nhat_Loi dừng, không ghi gì nếu có khoa lạ hoặc trạng thái sai; xem kết quả bằng get_workflow_execution node Cap_Nhat_Loi. Lỗi da_sua xuất hiện lại sẽ tự mở lại (ghi "tái phát").
7. Ghi sổ (kể cả khi dừng giữa chừng): cập nhật trạng thái bước (xong + commit; lỗi + đã/chưa khắc phục), ghi mã lỗi đã đóng vào bước tương ứng, thêm một dòng "Phiên làm việc", sửa bảng tổng `README.md`; commit cùng code.
