# CLAUDE.md: bản đồ kiến trúc TTQT (đọc file này trước, chỉ mở file khác khi cần)

Quy tắc làm việc chung cho mọi trợ lý AI (kể cả cách tra nhanh tiết kiệm token, quy ước bất di bất dịch, sổ điều phối) nằm trong AGENTS.md, dùng chung với Antigravity, Codex. Sửa quy tắc ở AGENTS.md, không sửa ở đây; file này chỉ là bản đồ (`npm run kiem` báo khi chép trùng câu).

@AGENTS.md

Luồng xuất 3 bước WF-C1/WF-C2/WF-C3 + SW-KT (AI rà soát) đã xong 20/12/2026; kế hoạch, quyết định đã chốt: `docs/ke_hoach/xuat_3_buoc.md` (sổ điều phối); việc còn lại ở Việc mở mục 8 tài liệu thiết kế.

## Workflow (n8n tự cài; JSON ở `workflows/`, code ở `nodes/<WF>/`)

| WF | ID | Trigger | Nhiệm vụ | Publish |
| --- | --- | --- | --- | --- |
| WF-0_Chay_Tron_Goi | czqPrXmPS1j2QtWM | Form dossier_id; Tu_Dot_Truoc (tự gọi đợt sau) | Quét Ho_So, gọi SW-File từng file, SW-NT, tổng hợp Thong_Tin_Du_An, khối lượng, dự toán vào Raw; tự gọi WF-B sau đợt cuối | Có (publish 21/12/2026, link form cố định; sửa thì hỏi trước) |
| SW-File_Boc_Tach | viain8livEBq0Q6N | Execute (dossier_id, package_id, file_id, ten_file, trang_dau) | Bóc MỘT file: Excel bằng code, PDF/DOCX bằng Gemini | Có (publish 21/12/2026: WF-0, WF-U gọi bản publish; sửa thì hỏi trước) |
| SW-NT_Bien_Ban_KLHT | v0aVNWHKMoSeA5jW | Execute (dossier_id, files, co_cu) | Tìm, bóc biên bản nghiệm thu KLHT cuối; đọc lại bảng HĐ/PL bị cắt | Có (publish 21/12/2026; WF-0 gọi; sửa thì hỏi trước) |
| WF-B_Quy_Tac_Doi_Chieu | XzhYzZdTaZnYRyQ9 | Form; Tu_WF0 (Execute) | Quy tắc R_CHK, R01–R16 → Findings, Locked_Numbers | Có (hỏi trước) |
| WF-R_Ra_Soat_Y_Kien | jTKQftoUX2oBAd50 | Form; lịch 5 phút | AI rà y_kien_cv trên Findings (bỏ dòng R15), áp số chuyên viên, gọi lại WF-B | Có (hỏi trước) |
| WF-C_Soan_Bao_Cao | d8yfSNKryWlEPoIw | Form_Nhap_Ma (dossier_id); Tu_WF_C1 (dossier_id, che_do, pl_file_id, tham_quyen, bc_file_id) | Soạn Word (báo cáo, dự thảo QĐ) + phụ lục Excel vào Ket_Qua; che_do phu_luc = chỉ phụ lục (WF-C1); che_do bao_cao = chỉ báo cáo chính theo phụ lục hoàn chỉnh pl_file_id, mang dấu hồ sơ (WF-C2); che_do quyet_dinh = chỉ dự thảo QĐ theo báo cáo hoàn chỉnh bc_file_id (WF-C3) | Có (hỏi trước; WF-C1 gọi) |
| WF-C1_Xuat_Phu_Luc | WJJqyR3XwZ0XecLn | Form dossier_id; Tu_WF_R (Execute) | Bước 1 luồng xuất 3 bước: gọi WF-C chỉ phụ lục (sheet Thong_Tin_Chung, dấu hồ sơ ẩn TTQT_ma_ho_so); Goi_WF_C (lỗi vẫn đi tiếp) → Ket_Qua (xong/loi, tên file kèm [file_id]) → Ghi_Xuat_Tu_Dong → Can_KT → Goi_SW_KT (AI rà phụ lục, publish 20/12/2026) → Ket_KT → Ghi_KT | Có (hỏi trước; WF-R gọi) |
| WF-C2_Xuat_Bao_Cao | 6Zjmhio0auPjwz5d | Form (dossier_id, link_phu_luc tùy chọn); Tu_WF_Goi (dossier_id, file_id) | Bước 4 luồng xuất 3 bước: tìm phụ lục hoàn chỉnh theo dấu hồ sơ (file .xlsx sửa sau lần xuất, ngoài thư mục xuất) → Goi_WF_C (che_do bao_cao) → Goi_SW_KT (loai BC) → Run_Log | Có (publish 20/12/2026; WF-H gọi; sửa thì hỏi trước) |
| WF-C3_Xuat_Quyet_Dinh | FxyAHw1r5YGsLJuK | Form (dossier_id, link_bao_cao, link_phu_luc tùy chọn); Tu_WF_Goi (dossier_id, bc_file_id, pl_file_id) | Bước 5 luồng xuất 3 bước: tìm báo cáo (.docx) và phụ lục (.xlsx) hoàn chỉnh theo dấu hồ sơ (sửa sau lần xuất mỗi loại, ngoài thư mục xuất) → Goi_WF_C (che_do quyet_dinh) → Goi_SW_KT (loai QD) → Run_Log | Có (publish 20/12/2026; WF-H gọi; sửa thì hỏi trước) |
| WF-U_Cap_Nhat_Ho_So | zftfENiKknSvjcwD | Form dossier_id (file nộp lại ở Ho_So/Cap_Nhat) | Gọi SW-File đọc file mới, tự nhận khối cũ cùng loại (tờ trình, Mẫu 01–07, báo cáo kiểm toán), trang xác nhận, thay dữ liệu 6 tab, chép số tay Raw, chuyển file cũ sang _Ban_Cu, gọi WF-0 | Có (publish 21/12/2026, link form cố định; sửa thì hỏi trước) |
| SW-KT_Kiem_Tra_AI | 8HdFigeBNN0FQNM6 | Form (dossier_id, file, loai PL/BC/QD, nhom); Tu_WF_Goi (Execute) | Bước 3c luồng xuất 3 bước: AI1 rà file theo khung SW-KM + Findings, AI2 sửa chữ (cặp khóa miễn phí), Ap_Sua, tối đa 2 vòng, ghi đè file, Run_Log token | Có (WF-C1 gọi; sửa thì hỏi trước) |
| SW-KM_Khung_Mau | QUpYzgeCZwQWl7tO | Form (nhom A/B/C, lam_lai); Tu_SW_KT (Execute: nhom, lam_lai, dossier_id) | Bước 3b luồng xuất 3 bước: bộ hồ sơ mẫu Ho_So_Mau/Nhom_B (nhóm A, B) hoặc Nhom_C → AI tóm khung tham chiếu PL/BC/QD → tab Khung_Tham_Chieu (dùng lại tới khi bộ mẫu đổi) → trả khung cho SW-KT | Có (SW-KT gọi; sửa thì hỏi trước) |
| WF-E_Ghi_Loi | baHEAAKuonVj3SNA | Error Trigger (errorWorkflow); Form_Bao_Loi; Lich_30_Phut; Lay_Loi_Mo (manual); Form_Cap_Nhat_Loi | Vòng học từ lỗi: gom lỗi hệ thống, lỗi chuyên viên báo, lỗi mềm (Run_Log, Review_Flags, Xuat_Tu_Dong, Findings Bỏ qua) vào tab Loi_Van_Hanh theo dấu vân tay; trả lỗi mở, cập nhật trạng thái cho /xu-ly-loi | Có (publish 20/12/2026; sửa thì hỏi trước) |
| WF-H_Theo_Doi_Hoan_Chinh | pJY9TK6OO25FYA9I | Lich_30_Phut; Chay_Tay | Đ15: file .xlsx/.docx mới trong thư mục "Hoàn chỉnh" → đọc dấu hồ sơ → gọi WF-C2 (chỉ phụ lục) hoặc WF-C3 (có báo cáo); ghi Run_Log trước khi gọi (khóa file id@modifiedTime, mỗi phiên bản một lần), tối đa 3 lần gọi mỗi lượt | Có (publish 20/12/2026; sửa thì hỏi trước) |
| WF-W_Giao_Dien | WFWGiaoDienTTQT1 (ID trong kho; n8n đang chạy chưa có) | Webhook POST ttqt-giao-dien (khóa ở tiêu đề x-ttqt-khoa) | Cổng cho giao diện `giao_dien/`: thu, ds, doc, mau, tinh_trang (chỉ đọc), ghi (so giá trị cũ rồi update Findings, Run_Log, gọi WF-B). Bản băm khóa do máy chủ giao diện điền khi tải file, không sửa tay `DIEN_KHI_CAI_SHA256_KHOA` | Chưa (người dùng tự nhập qua mục Hệ thống, hoặc bộ cài trọn bộ) |
| WF-X_Don_Dep | qKd1ghqkFR5ufohC | Form (gõ lại mã, chi_ref_id) | Xóa dữ liệu một hồ sơ/một file ở 11 tab, tùy chọn xóa file Ho_So | Không |
| WF-LT_Luu_Tru | viVwayrH5AaEVMsJ | Form (gõ lại mã, link phụ lục/báo cáo/quyết định tùy chọn) | Lưu trữ hồ sơ đã có QĐ (kế hoạch luu_tru_du_lieu): tìm bản hệ thống xuất (thư mục xuất) và bản chuyên viên chốt (dấu hồ sơ; QĐ không dấu, cùng thư mục báo cáo) → Doi_Chieu → file đối chiếu (Thong_Tin, Doi_Chieu, Loi_Gap, Phat_Hien) → chép vào Luu_Tru/<tên dự án> → Kiem_Luu đủ 4 file mới xóa dòng hồ sơ ở 14 tab và chuyển file Ho_So vào thùng rác; thiếu thì Run_Log can_xem, không xóa | Không (nháp; hỏi trước) |
| WF-L_Nap_Phap_Luat | Z0IdUlqh5fdnUrg8 | Manual | Nạp Phap_Luat → Legal_Store. Không sửa, không chạy lại | Không |

Sheets TTQT_BoNho, thư mục Drive, credentials, khóa Config_He_Thong: mục 2 tài liệu thiết kế.

## Luồng dữ liệu

Luồng từng workflow (node nối nhau, tab đọc/ghi): `docs/luong_du_lieu.md`. Từng node: `docs/ban_do_node.md`.

## Sửa X thì mở file nào

| Việc | File |
| --- | --- |
| Quy tắc đối chiếu R_CHK, R01–R12, R14, R15, R16 (báo cáo kiểm toán chưa phù hợp); Locked_Numbers; chọn bảng chi phí | `nodes/WF-B/Chay_Quy_Tac.js` (khối `// <chon-bang>` phải giống hệt `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js`; kiem_cau_truc.js so) |
| R13 khối lượng nghiệm thu | `nodes/WF-B/Doi_Chieu_KL.js` |
| Thông tin dự án, phan_bo_json (ghép gói, giá trúng thầu, thanh toán từng dòng), danh_muc_vb_json | `nodes/WF-0/Tong_Hop_Thong_Tin.js` (tra `docs/muc_luc_ham.md`; ghép gói: khối `if (cpDoc)`, hàm `timDong`; danh mục: `themVB`, `chuanSoVB`/`khopSo` (số đọc lỗi ký tự), `cungVB` (số + ngày + trích yếu trên 80%), thieuKHLCNT; thử `test/thu_danh_muc.js`) |
| 10 nhóm hồ sơ, thiếu nhóm; bộ mẫu QTDA có trong hồ sơ (mau_qtda_co), Mẫu 06 (vat_tu_ton_dong_*) | `nodes/WF-0/Phan_Nhom_Ho_So.js` |
| Dự toán theo quyết định vào Raw | `nodes/WF-0/Dat_Du_Toan_Raw.js` |
| Bảng khối lượng HĐ/PL, Nghiem_Thu (đơn giá nghiệm thu, 3 dòng tổng XD/TB/cộng loai tong_he_thong) | `nodes/WF-0/Dung_Khoi_Luong.js` (thử: `test/thu_khoi_luong.js`) |
| Lọc file, chia đợt, danh sách chỉ liệt kê | `nodes/WF-0/Gom_File.js`, `Phan_Loai_File_Lon.js` |
| Bỏ khối mẫu rỗng, dòng nhóm Mẫu 07 | `nodes/WF-0/Doc_Exact_Store.js` |
| Bóc PDF/DOCX (prompt) | `nodes/SW-File/Gemini_Boc_Tach.txt`, `Gemini_Boc_Mau.txt`, `Gemini_Boc_KL.txt`; parse: `Phan_Tich_Json.js`, `Gop_Bo_Mau.js`, `Gop_KL.js` |
| Excel: nhận mẫu QTDA (01–08; Mẫu 06 `boc06`, Mẫu 08 đọc như 01; ô bị che dưới vùng gộp bỏ ở `docWorkbook`), chọn sheet, lọc dòng rác | `nodes/SW-File/Mau_Bang.js`, `Chon_Sheet.js`, `Ap_Ban_Do_Cot.js`, `Chuan_Hoa.js` |
| Chủ đầu tư nộp lại tờ trình, mẫu biểu, báo cáo kiểm toán (nhận khối, thay cả/một phần, chép số tay) | `nodes/WF-U/Lap_Ke_Hoach.js` (thử: `test/thu_cap_nhat.js`); xóa dòng `Tinh_Dong_Xoa.js`; chuyển file `Tim_File_Cu.js`, `Lap_Chuyen_File.js` |
| Biên bản nghiệm thu KLHT | `nodes/SW-NT/Lap_Ke_Hoach.js`, `Lay_Viec.js`, `Doc_Ket_Qua.js`, `Ket_Thuc.js` |
| Văn bản Word báo cáo, quyết định | `nodes/WF-C/Soan_File.js` (mẫu 12/2026: `dien1212`; dữ liệu chung `S.*`; tra `docs/muc_luc_ham.md`); chọn mẫu: `Liet_Ke_Mau.js`, `Chon_Mau.js` |
| Báo cáo kiểm toán độc lập (nguồn độc lập, không lấy theo CĐT): bóc chi tiết, ghép dòng, R16, mục II báo cáo | SW-File `Can_Boc_KT.js`, `Gemini_Boc_KT.txt`, `Gop_KT.js`; WF-0 `Tong_Hop_Thong_Tin.js` (khối báo cáo kiểm toán trong `if (cpDoc)`: pb.kt, rows[].kt, mau_thuan); WF-B `Chay_Quy_Tac.js` (R16); WF-C `Soan_File.js` (`S.kt`, `S.ktKhoan`, `bangKT`, mục II trong `dien1212`), `Dung_Phu_Luc.js` (`pl02` cột 8) |
| Câu nghị định thanh toán (R15: Chấp nhận = NĐ 254/2025, y_kien_cv có "193" = NĐ 193/2026) | WF-B `Chay_Quy_Tac.js` (tạo dòng); WF-C `Soan_File.js` `S.ndThanhToan`, `Doc_Findings.js`; WF-R `Kiem_Moi.js`, `Gom_Ngu_Canh.js` (bỏ dòng R15) |
| Phụ lục Excel PL01–PL04; dán vào Word | `nodes/WF-C/Dung_Phu_Luc.js` (tra `docs/muc_luc_ham.md`); `Dan_Phu_Luc_Word.js` |
| Báo cáo theo phụ lục hoàn chỉnh (WF-C2, che_do bao_cao): đọc phụ lục, áp số, đoạn theo cột E, đối chiếu số | Soan_File `docPhuLucHC`, `apPhuLucHC`, `doiChieuHC`, `themGhiChuHC`, `theoPL` trong `dien1212`, khối chạy (`cheDo0`, `hc`); Chon_Mau (vai trò PL_HC); Dan_Phu_Luc_Word (binary pl_hc); WF-C2 `nodes/WF-C2/Chon_Ung_Vien.js`, `Chon_Phu_Luc.js` (dấu hồ sơ); thử `test/thu_wfc2.js`, `CHE_DO=bao_cao PL_HC=<file> node test/chay_wfc.js …` |
| Dự thảo quyết định theo báo cáo hoàn chỉnh (WF-C3, che_do quyet_dinh): đọc báo cáo, áp số (báo cáo thắng phụ lục), đối chiếu với sheet QĐ-…, dấu hồ sơ của báo cáo | Soan_File `docBaoCaoHC`, `apBaoCaoHC`, `doiChieuQD`, `ganDauWord`, `docPhuLucHC` (KQ.qd), câu "Báo cáo kết quả thẩm tra" trong `thayChung` (`S._bcHC`), khối chạy (`laQD`, `bc`); Chon_Mau (vai trò BC_HC); WF-C3 `nodes/WF-C3/Chon_Ung_Vien.js`, `Chon_Ho_So.js`; thử `test/thu_wfc2.js`, `CHE_DO=quyet_dinh PL_HC=<xlsx> BC_HC=<docx> node test/chay_wfc.js …` |
| Trang kết quả sau khi gửi form (WF-B, WF-X, WF-E Form_Bao_Loi: số dòng, nơi xem, việc tiếp; cổng Tu_Form_KQ chặn nhánh Execute, lịch, Error Trigger) | `nodes/WF-B/Tom_Tat_Form.js`, `nodes/WF-X/Tom_Tat_Form.js`, `nodes/WF-E/Tom_Tat_Form.js` (node Form Trang_Ket_Qua chạy cuối; WF-B nối sau Doi_Chieu_KL ở vị trí thấp nhất để chạy sau mọi nhánh) |
| Sheet Thong_Tin_Chung (thông tin dự án, từng đoạn báo cáo cho WF-C2), dấu hồ sơ ẩn TTQT_ma_ho_so, chế độ chỉ phụ lục | Soan_File `thongTinChung`, `TTC_KHOA`, `luuDoan` trong `dien1212`, khối chạy (`cheDo`); Dung_Phu_Luc `ganDauHoSo`; Chon_Mau (`chi_doc`); thử `CHE_DO=phu_luc node test/chay_wfc.js …` (kiểm gói OOXML) |
| AI rà ý kiến chuyên viên | `nodes/WF-R/Kiem_Moi.js` (chọn dòng mới), `Gom_Ngu_Canh.js` (prompt trong code, model, ngữ cảnh), `Chon_File.js`, `Doc_Tra_Loi.js` |
| Rà, sửa lời nhắc Gemini ở bất kỳ workflow nào | Đọc `docs/audit_prompt.md` trước (lỗi hay gặp P1–P9, đề xuất đã loại); thử `test/thu_prompt.js` |
| Khóa Gemini miễn phí trước, trả phí khi lỗi (mọi workflow; thêm node Gemini mới thì thêm cặp X_Free) | SW-File `Kiem_Free*.js` (+ Switch Free_Loi/Re_Free_*, Wait Cho_Free_*; lý do lỗi vào Run_Log ở `Chuan_Hoa.js`); WF-0 `Kiem_Free_Trang_Dau.js`, `Phan_Loai_File_Lon.js`; WF-R `Kiem_Free_Doc.js`, `Kiem_Free_Text.js`, `Tong_Ket.js`; SW-NT `Chon_Bac.js`, `Danh_Gia.js`; thử `test/thu_khoa_free.js`, `kiem_cau_truc.js` mục 10 |
| AI rà soát file xuất (SW-KT, luồng 3 bước): đọc ô/đoạn có mã, áp sửa chữ giữ định dạng, chặn đổi chữ số, sheet AI_Sua / danh sách cuối Word, kiểm cấu trúc | `nodes/SW-KT/Doc_File.js`, `Ap_Sua.js` (chặn nhầm ô: `tyLeGiu`, TOI_THIEU_GIU, kiểm `sai`); lời nhắc AI1 `Lap_AI1.js`, AI2 `Lap_AI2.js`; đọc kết quả `Doc_AI1.js`, `Doc_AI2.js`; vòng, tổng kết `Sau_Sua.js`, `Ket_Thuc.js` (khối `// <ooxml>` giống hệt ở cả hai, kiem_cau_truc so); thử `test/thu_sw_kt.js`; kiểm gói OOXML dùng chung `test/kiem_ooxml.js` |
| Khung tham chiếu từ hồ sơ mẫu (Ho_So_Mau): nhận vai trò file, dàn ý, lời nhắc tóm khung, dấu bộ mẫu, đọc JSON khung | `nodes/SW-KM/Tom_Bo_Mau.js` (khối `// <ooxml>` chép từ SW-KT), `Kiem_Khung.js`, `Doc_Khung_AI.js`, `Ket_Qua.js` |
| Lưu trữ hồ sơ đã xong (WF-LT): chọn bản chốt, so bản hệ thống/chuyên viên, file đối chiếu, thư mục Luu_Tru, kiểm trước khi xóa | `nodes/WF-LT/Lap_Tim_Chot.js`, `Chon_Ung_Vien.js`, `Chon_Ban_Chot.js` (dấu hồ sơ), `Doi_Chieu.js` (khối `// <ooxml>` chép từ SW-KT), `Lap_File_Luu.js`, `Chon_Thu_Muc.js`, `Kiem_Luu.js`, `Loc_File_Xoa.js`; thử `test/thu_luu_tru.js` |
| Giao diện xử lý phát hiện (đăng nhập, bàn làm việc, bản nháp phụ lục) | Mã nguồn `giao_dien/nguon/` (Vite + React 19 + TS strict + Tailwind + shadcn/ui + TanStack + Zod + Recharts; build ra `giao_dien/web/`, quy tắc `LOAI`/`LUA`/`muc` ở `src/lib/findings-logic.ts`); bản nháp `giao_dien/web/may.js` + `tho.js` chạy NGUYÊN mã `nodes/WF-B`, `nodes/WF-C` (danh sách node ở `giao_dien/dung.js`); máy chủ `giao_dien/may_chu/` (tài khoản `tai_khoan.js`, n8n `ho_so.js`, thương hiệu `GET /api/thuong-hieu` trong `may_chu.js`); n8n `nodes/WF-W/`; hồ sơ mẫu `npm run ho-so-mau`; thử `test/thu_giao_dien.js` |
| Bộ cài một lệnh lên máy chủ riêng | `cai_dat/cai.sh`, `cai.ps1` (cùng các bước, sửa cả hai), hỏi đáp `cai.js`, `docker-compose.yml`; thử `test/thu_cai_dat.js`, cài thật: GitHub Actions "Thu bo cai" |
| Ghi lỗi vận hành, dấu vân tay lỗi, chỉ số tự động hóa (WF-E, lệnh /xu-ly-loi); lược đồ Run_Log, Loi_Van_Hanh ở mục 2 thiết kế | `nodes/WF-E/Quet_Loi_Mem.js` (nguồn lỗi mềm), `Gom_Loi.js` (dấu vân tay, đếm, tái phát), `Tom_Tat_Loi.js`, `Cap_Nhat_Loi.js`; thử `test/thu_ghi_loi.js`; lệnh `lenh/xu-ly-loi.md` |
| Tự gọi WF-C2/WF-C3 khi có file trong thư mục "Hoàn chỉnh" (tên thư mục, thời gian chờ, chia việc, chống gọi lại) | `nodes/WF-H/Lap_Tim_Thu_Muc.js`, `Chon_File.js`, `Chia_Viec.js` (khối đọc dấu chép từ WF-C3 Chon_Ho_So), `Tao_Log_Truoc.js`, `Tao_Run_Log.js`; thử `test/thu_hoan_chinh.js` |
| Thư viện ngoài (xlsx, pizzip): cần image ttqt-n8n | Danh sách node ở `README.md` mục "Phụ thuộc image ttqt-n8n" (`npm run kiem` so với `require` trong nodes/); `docker/` (hỏi trước khi sửa) |

## Hàm tiện ích chép ở nhiều node (n8n không cho Code node dùng chung code)

Sửa một bản thì xem các bản còn lại. Các bản KHÔNG giống hệt nhau, đừng gộp hay chép đè:
- `khoaDong` (khóa dòng parent_code|code|name[0:40]), giống hệt ở: WF-0 Dat_Du_Toan_Raw, Tong_Hop_Thong_Tin; WF-B Chay_Quy_Tac; WF-C Soan_File; WF-R Gom_Ngu_Canh; WF-U Lap_Ke_Hoach.
- `laTong`: WF-0 Dat_Du_Toan_Raw, WF-B Chay_Quy_Tac, WF-C Doc_Raw_Chi_Phi_CDT xét `code === 'TONG'` hoặc tên bắt đầu "tổng/tong"; WF-0 Tong_Hop_Thong_Tin chỉ xét tên.
- `num`: WF-0 Dat_Du_Toan_Raw, WF-B Chay_Quy_Tac trả `null` khi trống; WF-C Soan_File, Dung_Phu_Luc trả 0.
- `fmt` (1.234.567): WF-B Chay_Quy_Tac, Doi_Chieu_KL; WF-C Soan_File; WF-R Doc_Tra_Loi.
- `khongDau`/`chuan`: SW-NT Lay_Viec, Lap_Ke_Hoach; WF-0 Dung_Khoi_Luong; WF-B Doi_Chieu_KL.
- `Doc_Thong_Tin_Du_An` (ghép mảnh key__2…key__8): WF-B và WF-C giống hệt nhau.
- Khối `// <ooxml>` (canBang, kiemWord, dsDoan, docXlsx…): SW-KT Doc_File, Ap_Sua, SW-KM Tom_Bo_Mau và WF-LT Doi_Chieu giống hệt nhau (kiem_cau_truc so); `kiemWord` ở đây bỏ điều kiện w:p trong w:p (khung chữ hợp lệ), bản ở test/kiem_ooxml.js giữ (bắt lỗi Soan_File).
- Khối `// <manh-sach>` (`manhSach`: lọc mảnh Exact_Store ghi trùng, lấy lượt ghi cuối theo checksum): WF-0 Doc_Exact_Store, SW-NT Lap_Ke_Hoach, WF-R Gom_Ngu_Canh, WF-U Lap_Ke_Hoach giống hệt nhau (kiem_cau_truc so); node mới ghép mảnh Exact_Store thì chép khối này.
- Cụm xóa dòng cũ của hồ sơ trước khi ghi lại (node Code `Xoa_<X>_Tinh` → If → Sheets delete → `Lay_<X>_Moi`): WF-0 Xoa_KL_Tinh, Xoa_NT_Tinh, Xoa_NV_Tinh, Xoa_VTN_Tinh; WF-B Xoa_FD_Tinh. Tab chỉ còn dòng của hồ sơ này thì Sheets từ chối xóa hết: trả `xoa_het` → If → Sheets clear giữ tiêu đề (mẫu: Xoa_KL_Tinh → Het_KL_Cu → Lam_Trong_KL). Đầu ra khác nhau: WF-0 `{start, count}`, WF-B `{startIndex, numberToDelete}`. WF-X dùng Tinh_Dong_Xoa riêng; WF-U Tinh_Dong_Xoa chép từ WF-X nhưng lọc theo danh sách ref_id từng tab.
- Chọn model Gemini từ Config (`hopLe` = chuỗi bắt đầu `models/`, có mặc định khi Config trống): SW-File Gop_Config (MODEL_RE, MODEL_MANH, MODEL_BOC theo tên file); WF-0 Gop_Config; SW-NT Lap_Ke_Hoach, Chon_Bac (bậc khóa miễn phí → trả phí); WF-R Gom_Ngu_Canh. Mặc định KHÔNG giống nhau (SW-NT khác ba node còn lại); đổi model thì sửa Config_He_Thong, không sửa mặc định trong code.

## Kho và kiểm thử

- Skill claude.ai `ttqt-tham-tra-quyet-toan` (`skill/`) chỉ trỏ về kho này, không bắt buộc: Claude Code tự đọc CLAUDE.md, AGENTS.md và lệnh `.claude/commands/`; chỉ cần khi bàn TTQT ở claude.ai chat (người dùng không tải lên, 20/12/2026). Sửa ở `skill/` nếu có dùng lại.
- Chỉ cần Node 22 (`.nvmrc`), không cần Python; cài máy mới: `docs/cai_dat_may_moi.md`. Lệnh slash `/sua-node`, `/them-quy-tac`, `/dong-bo`, `/xu-ly-loi`: sửa ở `lenh/` rồi `npm run dong-bo-lenh` (sinh `.claude/commands/`, `.agents/skills/`, `.agents/workflows/`).
- `npm run keo -- <mã hoặc ID workflow>` (ví dụ WF-C): tải workflow qua REST API rồi tự chạy dong-bo, không tốn token; thiếu khóa thì `npm run dong-bo -- <kết quả get_workflow_details>`: ghi `workflows/`, tách `nodes/`, sinh lại `docs/ban_do_node.md` và `docs/muc_luc_ham.md` (chỉ sinh lại hai file này: `npm run ban-do`). Chỉ tách lại: `npm run tach`. Tên file node, cách nhận prompt: `scripts/chung.js` (một nơi).
- Node Code quá lớn để gửi qua MCP (Soan_File…): `npm run day-node -- <workflowId> <tên node> <file .js> --luu <file>` (REST API n8n; khóa: máy riêng biến `N8N_API_KEY`, đám mây Network secrets, xem `docs/cai_dat_may_moi.md` mục 5; `--thu` chỉ so), rồi `npm run dong-bo -- <file>`. Lưu ý: REST PUT lên workflow đang publish (cột Publish "Có" ở bảng workflow) thì n8n publish luôn bản mới; với các workflow này sửa nháp bằng MCP update_workflow, hoặc hỏi người dùng trước khi day-node.
- Sổ điều phối `docs/ke_hoach/` (quy tắc ở AGENTS.md): bảng tổng `README.md`, mẫu `_mau.md`, mỗi việc lớn một file; `test/kiem_so.js` kiểm.
- `npm run kiem`: mọi bộ kiểm và bộ thử, chạy song song, tự nhận file `test/kiem_*.js`, `test/thu_*.js` mới (CI chạy đúng lệnh này; xem đủ từng dòng: `npm run kiem -- --day-du`); từng bộ kiểm gì: `README.md` mục "Kiểm thử". WF-C chạy cục bộ: `node test/chay_wfc.js <dữ liệu.json> <thư mục mẫu> <thư mục ra> [dossier_id]` (báo LỖI CẤU TRÚC WORD nếu Word sẽ không mở được).
