# Kế hoạch: Lưu trữ hồ sơ đã xong, giới hạn Run_Log

## Thông tin chung

- Mã việc: luu_tru_du_lieu
- Mục tiêu: TTQT_BoNho chỉ còn dữ liệu của hồ sơ đang làm và Run_Log gần đây, để lượng đọc mỗi lần chạy không tăng theo số hồ sơ đã làm. Hiện mọi node đọc Sheets (trừ SW-NT Doc_Exact) kéo nguyên tab của mọi hồ sơ vào n8n; Exact_Store (ô tới 45.000 ký tự) được WF-0 đọc 3 lần mỗi đợt, WF-R, WF-U cũng đọc nguyên tab; WF-E, WF-H đọc nguyên Run_Log mỗi 30 phút. Sau vài chục hồ sơ n8n sẽ chậm, có thể hết bộ nhớ; file Sheets còn giới hạn 10 triệu ô.
- Phạm vi: workflow mới WF-LT (lưu trữ, khôi phục một hồ sơ; dọn Run_Log theo lịch), WF-E Quet_Loi_Mem (chỉ xét dòng trong N ngày), WF-H Chon_File (bỏ file sửa trước N ngày, vì khóa chống gọi lại nằm trong Run_Log), Config_He_Thong (khóa mới), tài liệu. KHÔNG đổi tên tab, tên cột TTQT_BoNho; KHÔNG xóa file Ho_So, Ket_Qua; KHÔNG sửa WF-L.
- Người yêu cầu: người dùng
- Ngày mở: 20/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 20/12/2026 | Q0 | Lập kế hoạch lưu trữ dữ liệu (mục 1) và giới hạn Run_Log (mục 2) của báo cáo rà soát "chỗ phình to"; chờ duyệt rồi mới làm | "Ok, làm hết" |

Cần người dùng chốt trước khi làm (đề xuất của agent ghi trong ngoặc):
- Q1. Khi nào lưu trữ một hồ sơ: (đề xuất) chuyên viên chạy form WF-LT, gõ lại mã hồ sơ như WF-X, sau khi quyết định phê duyệt quyết toán đã ban hành; hay tự động khi WF-C3 xong được N ngày.
- Q2. Lưu ở đâu: (đề xuất) mỗi hồ sơ một file Sheets riêng `TTQT_LuuTru_<dossier_id>` trong thư mục Drive mới Luu_Tru (khóa Config LUU_TRU_FOLDER_ID), mỗi tab nguồn một tab cùng tên, cùng cột; hay một file lưu trữ chung theo năm (lại phình theo thời gian).
- Q3. Run_Log giữ bao lâu trong TTQT_BoNho: (đề xuất) 90 ngày (khóa Config RUN_LOG_GIU_NGAY); dòng cũ hơn chuyển sang file `TTQT_LuuTru_Run_Log_<năm>` trong Luu_Tru, dọn mỗi ngày một lần.
- Q4. Có cần khôi phục hồ sơ đã lưu trữ (chép ngược về TTQT_BoNho để chạy lại WF-B, WF-C) không: (đề xuất) có, cùng form WF-LT, chế độ khoi_phuc.

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Người dùng chốt Q1–Q4; tạo thư mục Drive Luu_Tru, thêm khóa Config (LUU_TRU_FOLDER_ID, RUN_LOG_GIU_NGAY) | — | chờ người dùng | — | — | — | Config_He_Thong có khóa mới | Thêm khóa Config là thêm dòng, không thêm tab, cột |
| B2 | WF-LT chế độ luu_tru: form gõ lại mã → đọc từng tab dữ liệu (11 tab như WF-X) → lọc dòng của hồ sơ → tạo file lưu trữ, ghi từng tab → đếm lại số dòng đã ghi khớp số dòng nguồn → mới xóa khỏi TTQT_BoNho (dùng lại cách tính dòng xóa, nhánh xóa hết của WF-X) → Run_Log | B1 | chưa làm | — | — | — | test/thu_luu_tru.js (lọc, đếm khớp, không xóa khi đếm lệch); test_workflow pinData; chạy thật một hồ sơ TEST | Đếm lệch thì dừng, không xóa |
| B3 | WF-LT chế độ khoi_phuc: đọc file lưu trữ → kiểm TTQT_BoNho chưa có dòng của hồ sơ → chép về từng tab | B2 | chưa làm | — | — | — | test_workflow; khôi phục hồ sơ TEST vừa lưu trữ, WF-B chạy ra cùng Findings | |
| B4 | WF-LT nhánh lịch mỗi ngày: chuyển dòng Run_Log cũ hơn RUN_LOG_GIU_NGAY sang file lưu trữ Run_Log theo năm, kiểm số dòng rồi xóa | B1 | chưa làm | — | — | — | test/thu_luu_tru.js; Run_Log thật trước, sau | Lượt chạy thành công không lưu (kiem_cau_truc mục 14) |
| B5 | WF-H Chon_File: bỏ file sửa lần cuối trước RUN_LOG_GIU_NGAY ngày (khóa chống gọi lại id@modifiedTime nằm trong Run_Log, dọn Run_Log thì file cũ bị gọi lại) | B4 | chưa làm | — | — | — | test/thu_hoan_chinh.js thêm ca | Phải xong cùng lúc hoặc trước B4 |
| B6 | WF-E Quet_Loi_Mem: chỉ xét dòng nguồn trong RUN_LOG_GIU_NGAY ngày; dòng đã lưu trữ không làm giảm số đếm (Gom_Loi giữ số lớn nhất, đã có) | B4 | chưa làm | — | — | — | test/thu_ghi_loi.js thêm ca | |
| B7 | Tài liệu (thiết kế mục 2, 4, 7; hướng dẫn vận hành: bước lưu trữ sau khi có quyết định), CLAUDE.md dòng WF-LT, Nhật ký; publish WF-LT, WF-E, WF-H (hỏi trước) | B2–B6 | chưa làm | — | — | — | npm run kiem | |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20/12/2026 13:40 | Claude Code | — | Lập kế hoạch sau rà soát "chỗ phình to" (mục 1, 2); mục 3–5 đã làm ngoài kế hoạch này (Nhật ký 20/12/2026) | npm run kiem đạt | — | — | Chờ người dùng chốt Q1–Q4 rồi làm B1 |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
