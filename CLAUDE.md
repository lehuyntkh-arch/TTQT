# CLAUDE.md: bản đồ kiến trúc TTQT (đọc file này trước, chỉ mở file khác khi cần)

Quy tắc làm việc chung cho mọi trợ lý AI nằm trong AGENTS.md (dùng chung với Antigravity, Codex…). Sửa quy tắc ở AGENTS.md, không sửa ở đây; file này chỉ là bản đồ.

@AGENTS.md

**Việc lớn đang làm dở (17/12/2026): luồng xuất 3 bước WF-C1/WF-C2/WF-C3 + SW-KT (AI rà soát). Đọc `docs/ke_hoach_xuat_3_buoc.md` (bảng Trạng thái mục 6) trước khi làm tiếp; cập nhật bảng đó sau mỗi bước.**

## Cách tra nhanh (tiết kiệm token, người dùng chốt 24/11/2026)

- KHÔNG đọc `workflows/*.json` (100–300 KB). Code từng node: `nodes/<WF>/<Node>.js`, prompt Gemini: `nodes/<WF>/<Node>.txt`. Node đứng đâu, nối với gì, đọc/ghi tab nào, có thử lại không: tìm tên node trong `docs/ban_do_node.md` (tự sinh, đúng bằng workflows/).
- Node code > 40 KB (Soan_File, Dung_Phu_Luc, Tong_Hop_Thong_Tin, Chay_Quy_Tac): KHÔNG đọc cả file. Tra `docs/muc_luc_ham.md` (tự sinh: phần, hàm, khoảng dòng, chú thích; Chay_Quy_Tac có bảng mã quy tắc → dòng), rồi Read đúng khoảng dòng.
- Quy tắc nghiệp vụ: chỉ đọc đúng mục của `docs/thiet_ke_quy_trinh.md` (1 quy tắc đã chốt · 2 ID, Config · 3 luồng, 10 nhóm hồ sơ · 4 từng workflow, nguồn từng khóa TTDA · 5 R_CHK, R01–R15, Findings, Locked_Numbers · 6 phí, giá trúng thầu, công nợ, 7 khoản, thẩm quyền · 7 quy trình sửa, bẫy · 8 việc mở, 10 dòng nhật ký gần nhất). Nhật ký cũ: `docs/nhat_ky.md`.
- Chỉ đọc, chỉ sửa node liên quan đến việc được giao. Không "dọn dẹp" node khác: ghi vào Việc mở (mục 8) để làm sau nếu người dùng đồng ý. Không dựng lại workflow.
- Node lớn (Soan_File, Tong_Hop_Thong_Tin, Dung_Phu_Luc): gom các chỉnh sửa vào một lần gửi; chỉ đổi đầu ra thì thêm node Code nhỏ phía sau. Tìm đúng hàm trong `docs/muc_luc_ham.md` trước khi đọc.
- Sửa một mẫu code có ở nhiều node (mục "Hàm tiện ích chép ở nhiều node" dưới đây) thì sửa đủ mọi bản trong một lượt; `npm run kiem` bắt một số chỗ sót (Xoa_<X>_Tinh thiếu nhánh xóa hết, Sheets sau trigger lịch thiếu thử lại).
- Kiểm bằng test_workflow với pinData nhỏ, get_workflow_execution chỉ node đã sửa; không tải lại cả workflow.

## Workflow (n8n tự cài; JSON ở `workflows/`, code ở `nodes/<WF>/`)

| WF | ID | Trigger | Nhiệm vụ | Publish |
| --- | --- | --- | --- | --- |
| WF-0_Chay_Tron_Goi | czqPrXmPS1j2QtWM | Form dossier_id; Tu_Dot_Truoc (tự gọi đợt sau) | Quét Ho_So, gọi SW-File từng file, SW-NT, tổng hợp Thong_Tin_Du_An, khối lượng, dự toán vào Raw; tự gọi WF-B sau đợt cuối | Không (chạy tay) |
| SW-File_Boc_Tach | viain8livEBq0Q6N | Execute (dossier_id, package_id, file_id, ten_file, trang_dau) | Bóc MỘT file: Excel bằng code, PDF/DOCX bằng Gemini | Sub |
| SW-NT_Bien_Ban_KLHT | v0aVNWHKMoSeA5jW | Execute (dossier_id, files) | Tìm, bóc biên bản nghiệm thu KLHT cuối; đọc lại bảng HĐ/PL bị cắt | Không |
| WF-B_Quy_Tac_Doi_Chieu | XzhYzZdTaZnYRyQ9 | Form; Tu_WF0 (Execute) | Quy tắc R_CHK, R01–R16 → Findings, Locked_Numbers | Có (hỏi trước) |
| WF-R_Ra_Soat_Y_Kien | jTKQftoUX2oBAd50 | Form; lịch 5 phút | AI rà y_kien_cv trên Findings (bỏ dòng R15), áp số chuyên viên, gọi lại WF-B | Có (hỏi trước) |
| WF-C_Soan_Bao_Cao | d8yfSNKryWlEPoIw | Form_Nhap_Ma (dossier_id); Tu_WF_C1 (dossier_id, che_do) | Soạn Word (báo cáo, dự thảo QĐ) + phụ lục Excel vào Ket_Qua; che_do phu_luc = chỉ phụ lục | Có (hỏi trước; WF-C1 gọi) |
| WF-C1_Xuat_Phu_Luc | WJJqyR3XwZ0XecLn | Form dossier_id; Tu_WF_R (Execute) | Bước 1 luồng xuất 3 bước: gọi WF-C chỉ phụ lục (sheet Thong_Tin_Chung, dấu hồ sơ ẩn TTQT_ma_ho_so); Goi_WF_C (lỗi vẫn đi tiếp) → Ket_Qua (xong/loi, tên file kèm [file_id]) → Ghi_Xuat_Tu_Dong → Can_KT → Goi_SW_KT (AI rà phụ lục, nháp chưa publish) → Ket_KT → Ghi_KT | Có (hỏi trước; WF-R gọi) |
| WF-U_Cap_Nhat_Ho_So | zftfENiKknSvjcwD | Form dossier_id (file nộp lại ở Ho_So/Cap_Nhat) | Gọi SW-File đọc file mới, tự nhận khối cũ cùng loại (tờ trình, Mẫu 01–07, báo cáo kiểm toán), trang xác nhận, thay dữ liệu 6 tab, chép số tay Raw, chuyển file cũ sang _Ban_Cu, gọi WF-0 | Không |
| SW-KT_Kiem_Tra_AI | 8HdFigeBNN0FQNM6 | Form (dossier_id, file, loai PL/BC/QD, nhom); Tu_WF_Goi (Execute) | Bước 3c luồng xuất 3 bước: AI1 rà file theo khung SW-KM + Findings, AI2 sửa chữ (cặp khóa miễn phí), Ap_Sua, tối đa 2 vòng, ghi đè file, Run_Log token | Chưa (WF-C1 nháp gọi; publish cùng SW-KM, WF-C1, hỏi trước) |
| SW-KM_Khung_Mau | QUpYzgeCZwQWl7tO | Form (nhom A/B/C, lam_lai); Tu_SW_KT (Execute: nhom, lam_lai, dossier_id) | Bước 3b luồng xuất 3 bước: bộ hồ sơ mẫu Ho_So_Mau/Nhom_B (nhóm A, B) hoặc Nhom_C → AI tóm khung tham chiếu PL/BC/QD → tab Khung_Tham_Chieu (dùng lại tới khi bộ mẫu đổi) → trả khung cho SW-KT | Chưa (publish cùng SW-KT, hỏi trước) |
| WF-X_Don_Dep | qKd1ghqkFR5ufohC | Form (gõ lại mã, chi_ref_id) | Xóa dữ liệu một hồ sơ/một file ở 11 tab, tùy chọn xóa file Ho_So | Không |
| WF-L_Nap_Phap_Luat | Z0IdUlqh5fdnUrg8 | Manual | Nạp Phap_Luat → Legal_Store. Không sửa, không chạy lại | Không |

Sheets TTQT_BoNho, thư mục Drive, credentials, khóa Config_He_Thong: mục 2 tài liệu thiết kế.

## Luồng dữ liệu (Trigger → Xử lý → Output)

1. **WF-0**: Form → Doc_Config → quét Ho_So, .doc→.pdf, lọc md5, bỏ file đã có Exact_Store (Gom_File: BO_HAN, chỉ liệt kê chứng từ; đợt ≤ 100 file) → file > 40 MB: trang đầu (Gemini_Trang_Dau_Free → Kiem_Free_Trang_Dau → Free_Loi_Trang_Dau → Gemini_Trang_Dau trả phí → Gop_Trang_Dau Merge → Phan_Loai_File_Lon) → Review_Flags FILE_LON; còn lại → Goi_SW_File (vòng bóc lại lỗi: Kiem_Vong) → Lap_Yeu_Cau_NT → Goi_SW_NT → Tong_Hop → Doc_Exact_Store → **Tong_Hop_Thong_Tin** → Phan_Nhom_Ho_So → Loc_Thong_Tin / Loc_Nguon_Von / Loc_Von_Theo_Nam / Loc_Log; Dung_Khoi_Luong; Doc_Raw_DT → Dat_Du_Toan_Raw → Kiem_Goi_WF_B → Cho_Truoc_WF_B (chờ 60 s, hạn mức đọc Sheets) → Goi_WF_B (hoặc Goi_Dot_Tiep).
   Đọc: Config_He_Thong, Exact_Store, Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam, Review_Flags, Khoi_Luong, Nghiem_Thu, Raw_Chi_Phi_CDT. Ghi: Thong_Tin_Du_An (appendOrUpdate theo khoa), Nguon_Von, Von_Theo_Nam, Khoi_Luong, Nghiem_Thu (xóa rồi ghi lại), Raw_Chi_Phi_CDT (update dự toán), Review_Flags, Run_Log.
2. **SW-File**: Nhan_File → Gop_Config → Loai_File: Excel → Doi_Xls → (Excel_Lon: nhánh Google Sheets tạm) → Mau_Bang → Gemini_Nhan_Dien_Cot(_Free) → Chon_Sheet → Ap_Ban_Do_Cot → Gan_KL_Excel; PDF/DOCX → Gemini_Boc_Tach_Free → Kiem_Free → Free_Loi (ok / chờ Cho_Free_Tach rồi gọi lại / lỗi → Gemini_Boc_Tach trả phí) → Phan_Tich_Json → Can_Doc_Manh → Can_Boc_Mau → Gemini_Boc_Mau(_Free) → Gop_Bo_Mau → Can_Boc_KL → Gemini_Boc_KL(_Free) → Gop_KL → (báo cáo kiểm toán) Can_Boc_KT → Gemini_Boc_KT(_Free) → Gop_KT. Mỗi node Gemini X có cặp X_Free → Kiem_Free_<nhánh> → Re_Free_<nhánh> → Cho_Free_<nhánh> / X (khóa miễn phí trước) → Chuan_Hoa → Phan_Loai_Ghi → Ghi Index_Manifest, Exact_Store, Raw_Phap_Ly, Raw_Hop_Dong, Raw_Chi_Phi_CDT, Review_Flags, Run_Log → Tra_Ket_Qua.
3. **SW-NT**: Nhan_Yeu_Cau → Lap_Ke_Hoach → vòng Lay_Viec → Tai_Doan (HTTP Range) → Tach_Trang → Chon_Bac → Gemini_Free/Gemini_Tra_Phi → Danh_Gia → Doc_Ket_Qua → Ket_Thuc → Exact_Store (TB-, NT-, KC-), Review_Flags, Run_Log.
4. **WF-B**: Form_Nhap_Ma/Tu_WF0 → Form_Ma_Ho_So → Doc_* (Raw_Chi_Phi_CDT, TTDA qua Doc_Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam, Findings, Khoi_Luong, Nghiem_Thu) → Doi_Chieu_KL (R13) → **Chay_Quy_Tac** (R_CHK, R01–R12, R14, R15 chọn nghị định thanh toán: mọi hồ sơ có một dòng; R16 thẩm tra so báo cáo kiểm toán) → Phan_Loai_Ghi: 0 finding (Xoa_FD_Tinh → Co_FD_Cu → Xoa_FD_Cu → Lay_FD_Moi → Findings) · 1 lock (Locked_Numbers) · 2 raw (Raw_Chi_Phi_CDT update) · 3 log (Run_Log); Loc_Lech_KL/NT → cột lech Khoi_Luong/Nghiem_Thu.
5. **WF-R**: Lich_Moi_Phut (5 phút) → Doc_Findings_Nhanh → Lay_Gio_File (giờ sửa TTQT_BoNho) → Kiem_Status → Co_Doi_Status: 0 Ghi_Status (y_kien_cv có/xóa → status) · 1 Kiem_Moi (ý kiến mới, file yên 2 phút; bỏ dòng R15) → Ghi_Danh_Dau → Form_Nhap_Ma (Form_Nhap_Tay vào đây) → Doc_Config, Doc_Findings, Doc_Raw, Doc_TTDA, Doc_Exact → **Gom_Ngu_Canh** (dựng prompt từ Exact_Store, chọn model, bỏ R15) → vòng Loop_Y_Kien: Lay_Viec → Tim_File → Chon_File → Co_File_Goc: Tai_File → Gemini_Doc_Free / Gemini_Text_Free → Kiem_Free_Doc/Text → Free_Loi_Doc/Text (lỗi → Gemini_Doc / Gemini_Text trả phí) → Doc_Tra_Loi → Ghi_Ket_Qua (Findings ai_*); xong vòng: Tong_Ket → Run_Log, Tach_Raw → Ghi_Raw (Raw_Chi_Phi_CDT) → Lay_TT → Ghi_TTDA → Goi_B_Prep → Goi_WF_B. Nhánh tự xuất phụ lục (song song Kiem_Moi, 19/12/2026): Co_Doi_Status 1 → Kiem_Xuat (không còn dòng Mới/chờ AI/R15 chưa chọn, file yên 5 phút, dau_findings) → Doc_Xuat_Tu_Dong → Quyet_Xuat (chặn khi đang xuất < 60 phút, cùng dấu đã xong/lỗi hoặc đã gọi 2 lần) → Ghi_Xuat_Tu_Dong (tab Xuat_Tu_Dong, dang_xuat) → Goi_WF_C1 (không chờ).
6. **WF-C**: Form_Nhap_Ma / Tu_WF_C1 → Form_Ma_Ho_So (Code: dossier_id, che_do) → đọc Config, TTDA, Raw_Chi_Phi_CDT (Doc_Raw_Chi_Phi_CDT chọn một bảng), Nguon_Von, Von_Theo_Nam, Raw_Phap_Ly, Raw_Hop_Dong, Locked_Numbers, Nghiem_Thu, Findings (Doc_Findings: dừng khi còn dòng Mới chưa quyết, kể cả R15) → Liet_Ke_Mau (file trong 03_Mau_bieu) → Chon_Mau (thẩm quyền, mẫu theo tên file, không có thì ID MAU_* trong Config) → Tai_Mau → Giai_Nen_Mau → **Soan_File** (Word: mẫu 12/2026 ngoặc vuông → `dien1212`; mẫu cũ → `chuanHoaMau` rồi điền theo điểm neo) → **Dung_Phu_Luc** (Excel PL01–PL04 theo mẫu phụ lục) → Dan_Phu_Luc_Word → Nen_File → Tai_Len_Drive (Ket_Qua, tên kèm _YYYYMMDD-HHmm) → Run_Log.
7. **WF-U**: Form_Cap_Nhat → Doc_Config → Gop_Config → Liet_Ke_Goc → Tim_Thu_Muc (Cap_Nhat, _Ban_Cu) → Liet_Ke_Cap_Nhat → Doc_Exact_Truoc → Chon_File_Moi → vòng Loop_File: Goi_SW_File → Kiem_Ket_Qua → Cho_File_Ke; Tong_Doc (lỗi → dừng) → Doc_Exact_Moi, Doc_Raw → **Lap_Ke_Hoach** → Trang_Xac_Nhan (form) → Ghi_Raw (chép số tay theo row_number, trước khi xóa) → vòng Loop_Tab xóa dòng ref cũ (6 tab, như WF-X) → Ghi_Exact_Store (mảnh mới file thay một phần) → Ghi_Review_Flags (CAP_NHAT) → Tao_Ban_Cu → Tim_Tren_Drive → Chuyen_File → Run_Log → Goi_WF_0 (Tu_Dot_Truoc, không chờ). WF-0 Gop_Cap bỏ qua _Ban_Cu, Cap_Nhat.
8. **SW-KM**: Form_Nhap / Tu_SW_KT → Form_Ma → Doc_Config → Tim_Nhom (thư mục con HO_SO_MAU_FOLDER_ID) → Chon_Thu_Muc → Co_Thu_Muc → Liet_Ke_Mau → Doc_Khung → **Kiem_Khung** (dấu bộ mẫu; khong_co_mau / co_san / can_tom) → Can_Tom: Tach_File → Tai_File → **Tom_Bo_Mau** (dàn ý, lời nhắc) → Gemini_Tom_Khung_Free → Kiem_Free_Khung → Free_Loi_Khung (→ Gemini_Tom_Khung trả phí) → Doc_Khung_AI → Co_Khung → Tach_Khung → Ghi_Khung (Khung_Tham_Chieu theo khoa nhom_mau|loai) → Tao_Run_Log → Ghi_Run_Log → Ket_Qua (trang_thai, khung).
9. **SW-KT**: Form_Nhap / Tu_WF_Goi → Form_Ma → Doc_Config → Goi_SW_KM → Doc_Findings → Chuan_Bi → Tai_File → vòng (≤ 2): Doc_File → Lap_AI1 → Gemini_AI1_Free → Kiem_Free_AI1 → Free_Loi_AI1 (→ Gemini_AI1) → **Doc_AI1** → Can_Sua: Lap_AI2 → Gemini_AI2_Free → Kiem_Free_AI2 → Free_Loi_AI2 (→ Gemini_AI2) → Doc_AI2 → **Ap_Sua** → Sau_Sua → Con_Vong → **Ket_Thuc** → Co_Doi → Cap_Nhat_File (Drive ghi đè cùng ID) → Tao_Run_Log → Ghi_Run_Log → Ket_Qua.
10. **WF-X**: Form_Xac_Nhan → Kiem_Xac_Nhan → Tinh_Dong_Xoa (từng tab, nghỉ 5 s) → xóa dòng/làm trống tab → tùy chọn xóa file Ho_So → Run_Log.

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
| Sheet Thong_Tin_Chung (thông tin dự án, từng đoạn báo cáo cho WF-C2), dấu hồ sơ ẩn TTQT_ma_ho_so, chế độ chỉ phụ lục | Soan_File `thongTinChung`, `TTC_KHOA`, `luuDoan` trong `dien1212`, khối chạy (`cheDo`); Dung_Phu_Luc `ganDauHoSo`; Chon_Mau (`chi_doc`); thử `CHE_DO=phu_luc node test/chay_wfc.js …` (kiểm gói OOXML) |
| AI rà ý kiến chuyên viên | `nodes/WF-R/Kiem_Moi.js` (chọn dòng mới), `Gom_Ngu_Canh.js` (prompt trong code, model, ngữ cảnh), `Chon_File.js`, `Doc_Tra_Loi.js` |
| Khóa Gemini miễn phí trước, trả phí khi lỗi (mọi workflow; thêm node Gemini mới thì thêm cặp X_Free) | SW-File `Kiem_Free*.js` (+ Switch Free_Loi/Re_Free_*, Wait Cho_Free_*; lý do lỗi vào Run_Log ở `Chuan_Hoa.js`); WF-0 `Kiem_Free_Trang_Dau.js`, `Phan_Loai_File_Lon.js`; WF-R `Kiem_Free_Doc.js`, `Kiem_Free_Text.js`, `Tong_Ket.js`; SW-NT `Chon_Bac.js`, `Danh_Gia.js`; thử `test/thu_khoa_free.js`, `kiem_cau_truc.js` mục 10 |
| AI rà soát file xuất (SW-KT, luồng 3 bước): đọc ô/đoạn có mã, áp sửa chữ giữ định dạng, chặn đổi chữ số, sheet AI_Sua / danh sách cuối Word, kiểm cấu trúc | `nodes/SW-KT/Doc_File.js`, `Ap_Sua.js` (chặn nhầm ô: `tyLeGiu`, TOI_THIEU_GIU, kiểm `sai`); lời nhắc AI1 `Lap_AI1.js`, AI2 `Lap_AI2.js`; đọc kết quả `Doc_AI1.js`, `Doc_AI2.js`; vòng, tổng kết `Sau_Sua.js`, `Ket_Thuc.js` (khối `// <ooxml>` giống hệt ở cả hai, kiem_cau_truc so); thử `test/thu_sw_kt.js`; kiểm gói OOXML dùng chung `test/kiem_ooxml.js` |
| Khung tham chiếu từ hồ sơ mẫu (Ho_So_Mau): nhận vai trò file, dàn ý, lời nhắc tóm khung, dấu bộ mẫu, đọc JSON khung | `nodes/SW-KM/Tom_Bo_Mau.js` (khối `// <ooxml>` chép từ SW-KT), `Kiem_Khung.js`, `Doc_Khung_AI.js`, `Ket_Qua.js` |
| Thư viện ngoài (xlsx, pizzip): cần image ttqt-n8n | `SW-File/Doi_Xls.js`, `WF-C/Giai_Nen_Mau.js`, `WF-C/Nen_File.js`, `SW-KT/*.js`, `SW-KM/Tom_Bo_Mau.js`; `docker/` (hỏi trước khi sửa) |

## Hàm tiện ích chép ở nhiều node (n8n không cho Code node dùng chung code)

Sửa một bản thì xem các bản còn lại. Các bản KHÔNG giống hệt nhau, đừng gộp hay chép đè:
- `khoaDong` (khóa dòng parent_code|code|name[0:40]), giống hệt ở: WF-0 Dat_Du_Toan_Raw, Tong_Hop_Thong_Tin; WF-B Chay_Quy_Tac; WF-C Soan_File; WF-R Gom_Ngu_Canh; WF-U Lap_Ke_Hoach.
- `laTong`: WF-0 Dat_Du_Toan_Raw, WF-B Chay_Quy_Tac, WF-C Doc_Raw_Chi_Phi_CDT xét `code === 'TONG'` hoặc tên bắt đầu "tổng/tong"; WF-0 Tong_Hop_Thong_Tin chỉ xét tên.
- `num`: WF-0 Dat_Du_Toan_Raw, WF-B Chay_Quy_Tac trả `null` khi trống; WF-C Soan_File, Dung_Phu_Luc trả 0.
- `fmt` (1.234.567): WF-B Chay_Quy_Tac, Doi_Chieu_KL; WF-C Soan_File; WF-R Doc_Tra_Loi.
- `khongDau`/`chuan`: SW-NT Lay_Viec, Lap_Ke_Hoach; WF-0 Dung_Khoi_Luong; WF-B Doi_Chieu_KL.
- `Doc_Thong_Tin_Du_An` (ghép mảnh key__2…key__8): WF-B và WF-C giống hệt nhau.
- Khối `// <ooxml>` (canBang, kiemWord, dsDoan, docXlsx…): SW-KT Doc_File, Ap_Sua và SW-KM Tom_Bo_Mau giống hệt nhau (kiem_cau_truc so); `kiemWord` ở đây bỏ điều kiện w:p trong w:p (khung chữ hợp lệ), bản ở test/kiem_ooxml.js giữ (bắt lỗi Soan_File).
- Cụm xóa dòng cũ của hồ sơ trước khi ghi lại (node Code `Xoa_<X>_Tinh` → If → Sheets delete → `Lay_<X>_Moi`): WF-0 Xoa_KL_Tinh, Xoa_NT_Tinh, Xoa_NV_Tinh, Xoa_VTN_Tinh; WF-B Xoa_FD_Tinh. Tab chỉ còn dòng của hồ sơ này thì Sheets từ chối xóa hết: trả `xoa_het` → If → Sheets clear giữ tiêu đề (mẫu: Xoa_KL_Tinh → Het_KL_Cu → Lam_Trong_KL). Đầu ra khác nhau: WF-0 `{start, count}`, WF-B `{startIndex, numberToDelete}`. WF-X dùng Tinh_Dong_Xoa riêng; WF-U Tinh_Dong_Xoa chép từ WF-X nhưng lọc theo danh sách ref_id từng tab.
- Chọn model Gemini từ Config (`hopLe` = chuỗi bắt đầu `models/`, có mặc định khi Config trống): SW-File Gop_Config (MODEL_RE, MODEL_MANH, MODEL_BOC theo tên file); WF-0 Gop_Config; SW-NT Lap_Ke_Hoach, Chon_Bac (bậc khóa miễn phí → trả phí); WF-R Gom_Ngu_Canh. Mặc định KHÔNG giống nhau (SW-NT khác ba node còn lại); đổi model thì sửa Config_He_Thong, không sửa mặc định trong code.

## Quy ước bất di bất dịch (ngoài AGENTS.md)

- Tên node không đổi tùy tiện: renameNode không sửa `$('Tên')` trong code (vì thế Sheets đọc thô tên `*_Tho`, node Code ghép giữ tên cũ như Doc_Thong_Tin_Du_An, Doc_Exact_Store, Form_Ma_Ho_So).
- Tên workflow dạng WF-… hoặc SW-… kèm mô tả ngắn. Workflow tạm chạy một lần rồi archive.
- Số Điều 20 (định mức phí) và Điều 21 (thời hạn) lấy theo Legal_Store (so_hieu ND-193-2026); không tự sửa khi chưa được báo.
- Chỗ thiếu dữ kiện trong file xuất ghi `[CẦN BỔ SUNG: khóa]` hoặc `[ĐIỀN TAY]`; nhận xét định tính ghi `[CẦN KIỂM TRA]`.
- Khóa ghi Sheets: Thong_Tin_Du_An, Locked_Numbers theo `khoa` = dossier_id|key; Findings theo finding_id = dossier_id|rule|khóa; Raw/Khoi_Luong/Nghiem_Thu update theo row_number. Mọi dòng có dossier_id. Ô ≤ 50.000 ký tự (chia key__2…, mảnh Exact_Store ≤ 45.000).
- ref_id = tiền tố nhóm (PL, HD, CP, KB, KT, KH, KL) + 6 ký tự cuối file_id.

## Kho và kiểm thử

- Skill claude.ai `ttqt-tham-tra-quyet-toan` chỉ trỏ về kho này: bản gốc ở `skill/`, sửa ở đó rồi người dùng tải lên lại.
- Chỉ cần Node 22 (`.nvmrc`), không cần Python; cài máy mới: `docs/cai_dat_may_moi.md`. Lệnh slash: `/sua-node`, `/them-quy-tac`, `/dong-bo` (`.claude/commands/`).
- `npm run dong-bo -- <kết quả get_workflow_details>`: ghi `workflows/`, tách `nodes/`, sinh lại `docs/ban_do_node.md` và `docs/muc_luc_ham.md` (chỉ sinh lại hai file này: `npm run ban-do`). Chỉ tách lại: `npm run tach`. Tên file node, cách nhận prompt: `scripts/chung.js` (một nơi).
- Node Code quá lớn để gửi qua MCP (Soan_File…): `npm run day-node -- <workflowId> <tên node> <file .js> --luu <file>` (REST API n8n, khóa ở Network secrets môi trường đám mây ttqt; `--thu` chỉ so), rồi `npm run dong-bo -- <file>`. Lưu ý: REST PUT lên workflow đang publish (WF-B, WF-R, WF-C, WF-C1) thì n8n publish luôn bản mới; với các workflow này sửa nháp bằng MCP update_workflow, hoặc hỏi người dùng trước khi day-node.
- `npm run kiem`: cú pháp; cấu trúc (`$()` đúng tên, nodes/, bản đồ, mục lục hàm khớp workflows/, 4 credentials, khối chon-bang, không điều kiện theo một hồ sơ ngoài chú thích, không chuỗi giống khóa API, Sheets ngay sau trigger lịch có thử lại, Xoa_<X>_Tinh có nhánh xóa hết); hồi quy TEST-DS06 (`test/chay.js`, `--cap-nhat` ghi lại mẫu); quy tắc WF-B (`test/thu_quy_tac.js`); ghép gói WF-0 (`test/thu_ghep_goi.js`); chọn biên bản SW-NT (`test/thu_chon_bien_ban.js`); tổng, đơn giá Khoi_Luong/Nghiem_Thu WF-0 (`test/thu_khoi_luong.js`); cập nhật hồ sơ WF-U (`test/thu_cap_nhat.js`); khóa miễn phí trước (`test/thu_khoa_free.js`, cấu trúc mục 10: node Gemini trả phí phải có cặp X_Free); danh mục văn bản WF-0, số hiệu SW-File Chuan_Hoa (`test/thu_danh_muc.js`); thư viện (`test/thu_thu_vien.js`); SW-KT đọc file, áp sửa (`test/thu_sw_kt.js`). WF-C chạy cục bộ: `node test/chay_wfc.js <dữ liệu.json> <thư mục mẫu> <thư mục ra> [dossier_id]` (kiểm luôn cấu trúc Word: báo LỖI CẤU TRÚC WORD nếu bảng lồng thẻ sai, file Word sẽ không mở được).
