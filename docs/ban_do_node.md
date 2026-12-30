# Bản đồ node (TỰ SINH: `node scripts/ban_do.js`, không sửa tay)

Mỗi workflow: node theo thứ tự trên canvas (trái → phải), loại, chi tiết (file code/prompt, tab Sheets, workflow gọi, `$()` đọc, credentials, xử lý lỗi), node kế tiếp (`n:` = cổng ra thứ n của IF/Switch).

## SW-File_Boc_Tach (`viain8livEBq0Q6N`, 93 node)

Sub-workflow TTQT: xử lý một file hồ sơ (tải từ Drive, bóc tách bằng Gemini hoặc đọc bảng Excel bằng code, ghi Index_Manifest, Exact_Store, Raw_*, Review_Flags, Run_Log).

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Nhan_File | executeWorkflowTrigger | vào: dossier_id, package_id, file_id, ten_file, trang_dau | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Gop_Config |
| Gop_Config | code | `nodes/SW-File/Gop_Config.js` (20 dòng); đọc `Nhan_File` | Doc_Trang_Dau |
| Doc_Trang_Dau | if |  | 0: Tai_Doan_Dau_File · 1: Tai_File |
| Tai_File | googleDrive | file.download; GDrive_TTQT | Loai_File |
| Tai_Doan_Dau_File | httpRequest | GET =https://www.googleapis.com/drive/v3/files/{{ $json.file_id…; GDrive_TTQT | Ghep_PDF_Trang_Dau |
| Ghep_PDF_Trang_Dau | code | `nodes/SW-File/Ghep_PDF_Trang_Dau.js` (64 dòng); đọc `Gop_Config` | Loai_File |
| Loai_File | switch | đọc `Gop_Config` | 0: Doi_Xls · 1: Gemini_Boc_Tach_Free |
| Doi_Xls | code | `nodes/SW-File/Doi_Xls.js` (44 dòng) | Excel_Lon |
| Excel_Lon | if |  | 0: Tao_Sheets_Tam · 1: Mau_Bang |
| Mau_Bang | code | `nodes/SW-File/Mau_Bang.js` (355 dòng); đọc `Gop_Config` | Gemini_Nhan_Dien_Cot_Free |
| Tao_Sheets_Tam | httpRequest | POST =https://www.googleapis.com/drive/v3/files/{{ $('Gop_Config…; đọc `Gop_Config`; GDrive_TTQT; onError continueRegularOutput | Doc_Sheets_Tam |
| Doc_Sheets_Tam | httpRequest | GET =https://sheets.googleapis.com/v4/spreadsheets/{{ $json.id …; GDrive_TTQT; onError continueRegularOutput | Cat_Sheets_Tam |
| Gemini_Nhan_Dien_Cot_Free | googleGemini | text.message; đọc `Gop_Config`, `Gemini_Nhan_Dien_Cot`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_Cot |
| Gemini_Nhan_Dien_Cot | googleGemini | prompt `nodes/SW-File/Gemini_Nhan_Dien_Cot.txt`; text.message; đọc `Gop_Config`; Gemini_TTQT; onError continueRegularOutput | Chon_Sheet |
| Gemini_Boc_Tach_Free | googleGemini | document.analyze; đọc `Can_Doc_Manh`, `Gop_Config`, `Gemini_Boc_Tach`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free |
| Gemini_Boc_Tach | googleGemini | prompt `nodes/SW-File/Gemini_Boc_Tach.txt`; document.analyze; đọc `Can_Doc_Manh`, `Gop_Config`; Gemini_TTQT; onError continueRegularOutput | Phan_Tich_Json |
| Cat_Sheets_Tam | code | `nodes/SW-File/Cat_Sheets_Tam.js` (21 dòng); đọc `Tao_Sheets_Tam` | Sua_Sheets_Tam |
| Chon_Sheet | code | `nodes/SW-File/Chon_Sheet.js` (174 dòng); đọc `Mau_Bang` | Ap_Ban_Do_Cot |
| Kiem_Free_Cot | code | `nodes/SW-File/Kiem_Free_Cot.js` (28 dòng); đọc `Mau_Bang` | Re_Free_Cot |
| Kiem_Free | code | `nodes/SW-File/Kiem_Free.js` (28 dòng); đọc `Ghep_PDF_Trang_Dau`, `Tai_File` | Free_Loi |
| Sua_Sheets_Tam | httpRequest | POST =https://sheets.googleapis.com/v4/spreadsheets/{{ $json.id …; GDrive_TTQT; onError continueRegularOutput | Xuat_Xlsx_Tam |
| Ap_Ban_Do_Cot | code | `nodes/SW-File/Ap_Ban_Do_Cot.js` (166 dòng); đọc `Chon_Sheet` | Gan_KL_Excel |
| Phan_Tich_Json | code | `nodes/SW-File/Phan_Tich_Json.js` (219 dòng); đọc `Gop_Config`, `Can_Doc_Manh`, `Ghep_PDF_Trang_Dau`, `Tai_File` | Can_Doc_Manh |
| Cho_Free_Cot | wait | chờ ={{ Math.max($json._cho_giay, Number($(…; đọc `Gop_Config` | Gemini_Nhan_Dien_Cot_Free |
| Re_Free_Cot | switch |  | 0: Chon_Sheet · 1: Xin_Luot_Nhan_Dien_Cot · 2: Xin_Luot_Nhan_Dien_Cot |
| Xin_Luot_Nhan_Dien_Cot | httpRequest | POST http://web:8091/cap; đọc `Gop_Config`; onError continueRegularOutput | Lay_Lai_Nhan_Dien_Cot |
| Gan_KL_Excel | code | `nodes/SW-File/Gan_KL_Excel.js` (33 dòng); đọc `Chon_Sheet` | Chuan_Hoa |
| Loi_Goi_Gemini | if |  | 0: Tra_Loi_Gemini · 1: Chuan_Hoa |
| Xuat_Xlsx_Tam | httpRequest | GET =https://www.googleapis.com/drive/v3/files/{{ $('Cat_Sheets…; đọc `Cat_Sheets_Tam`; GDrive_TTQT; onError continueRegularOutput | Xoa_Sheets_Tam |
| Cho_Free_Tach | wait | chờ ={{ Math.max($json._cho_giay, Number($(…; đọc `Gop_Config` | Gemini_Boc_Tach_Free |
| Free_Loi | switch |  | 0: Phan_Tich_Json · 1: Xin_Luot_Boc_Tach · 2: Xin_Luot_Boc_Tach |
| Xin_Luot_Boc_Tach | httpRequest | POST http://web:8091/cap; đọc `Gop_Config`; onError continueRegularOutput | Lay_Lai_Boc_Tach |
| Can_Doc_Manh | if |  | 0: Gemini_Boc_Tach_Free · 1: Can_Boc_Mau |
| Chuan_Hoa | code | `nodes/SW-File/Chuan_Hoa.js` (127 dòng) | Phan_Loai_Ghi |
| Lay_Lai_Nhan_Dien_Cot | code | `nodes/SW-File/Lay_Lai_Nhan_Dien_Cot.js` (8 dòng); đọc `Re_Free_Cot` | Free_Loi_Duyet_Nhan_Dien_Cot |
| Xoa_Sheets_Tam | httpRequest | DELETE =https://www.googleapis.com/drive/v3/files/{{ $('Cat_Sheets…; đọc `Cat_Sheets_Tam`; GDrive_TTQT; onError continueRegularOutput | Lay_File_Lon |
| Tra_Loi_Gemini | code | `nodes/SW-File/Tra_Loi_Gemini.js` (4 dòng); đọc `Gop_Config` |  |
| Can_Boc_Mau | if |  | 0: Gan_File_Mau · 1: Can_Boc_KL |
| Lay_Lai_Boc_Tach | code | `nodes/SW-File/Lay_Lai_Boc_Tach.js` (8 dòng); đọc `Free_Loi` | Free_Loi_Duyet_Boc_Tach |
| Phan_Loai_Ghi | switch |  | 0: Ghi_Index_Manifest · 1: Ghi_Exact_Store · 2: Ghi_Raw_Phap_Ly · 3: Ghi_Raw_Hop_Dong · 4: Ghi_Raw_Chi_Phi_CDT · 5: Ghi_Review_Flags · 6: Ghi_Run_Log |
| Lay_File_Lon | code | `nodes/SW-File/Lay_File_Lon.js` (11 dòng); đọc `Doi_Xls`, `Cat_Sheets_Tam`, `Xuat_Xlsx_Tam` | Mau_Bang |
| Free_Loi_Duyet_Nhan_Dien_Cot | if |  | 0: Gemini_Nhan_Dien_Cot · 1: Cho_Free_Cot |
| Free_Loi_Duyet_Boc_Tach | if |  | 0: Gemini_Boc_Tach · 1: Cho_Free_Tach |
| Gan_File_Mau | code | `nodes/SW-File/Gan_File_Mau.js` (3 dòng); đọc `Ghep_PDF_Trang_Dau`, `Tai_File` | Gemini_Boc_Mau_Free |
| Ghi_Index_Manifest | googleSheets | append Index_Manifest; GSheets_TTQT; onError continueErrorOutput | 0: – · 1: Loi_manifest |
| Ghi_Exact_Store | googleSheets | append Exact_Store; GSheets_TTQT; onError continueErrorOutput | 0: – · 1: Loi_exact |
| Ghi_Raw_Phap_Ly | googleSheets | append Raw_Phap_Ly; GSheets_TTQT |  |
| Ghi_Raw_Hop_Dong | googleSheets | append Raw_Hop_Dong; GSheets_TTQT |  |
| Ghi_Raw_Chi_Phi_CDT | googleSheets | append Raw_Chi_Phi_CDT; GSheets_TTQT |  |
| Ghi_Review_Flags | googleSheets | append Review_Flags; GSheets_TTQT; thử lại 3 |  |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Tra_Ket_Qua |
| Gemini_Boc_Mau_Free | googleGemini | document.analyze; đọc `Gop_Config`, `Gemini_Boc_Mau`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_Mau |
| Gemini_Boc_Mau | googleGemini | prompt `nodes/SW-File/Gemini_Boc_Mau.txt`; document.analyze; đọc `Gop_Config`; Gemini_TTQT; onError continueRegularOutput | Gop_Bo_Mau |
| Tra_Ket_Qua | code | `nodes/SW-File/Tra_Ket_Qua.js` (4 dòng); đọc `Gop_Config` |  |
| Loi_manifest | code | `nodes/SW-File/Loi_manifest.js` (7 dòng) | Cho_manifest |
| Loi_exact | code | `nodes/SW-File/Loi_exact.js` (7 dòng) | Cho_exact |
| Kiem_Free_Mau | code | `nodes/SW-File/Kiem_Free_Mau.js` (28 dòng); đọc `Gan_File_Mau` | Re_Free_Mau |
| Gop_Bo_Mau | code | `nodes/SW-File/Gop_Bo_Mau.js` (234 dòng); đọc `Can_Boc_Mau` | Can_Boc_KL |
| Cho_manifest | wait | chờ ={{ $json.seconds }} | Doc_Lai_manifest |
| Cho_exact | wait | chờ ={{ $json.seconds }} | Doc_Lai_exact |
| Cho_Free_Mau | wait | chờ ={{ Math.max($json._cho_giay, Number($(…; đọc `Gop_Config` | Gemini_Boc_Mau_Free |
| Re_Free_Mau | switch |  | 0: Gop_Bo_Mau · 1: Xin_Luot_Boc_Mau · 2: Xin_Luot_Boc_Mau |
| Can_Boc_KL | code | `nodes/SW-File/Can_Boc_KL.js` (34 dòng); đọc `Ghep_PDF_Trang_Dau`, `Tai_File` | Re_Boc_KL |
| Xin_Luot_Boc_Mau | httpRequest | POST http://web:8091/cap; đọc `Gop_Config`; onError continueRegularOutput | Lay_Lai_Boc_Mau |
| Doc_Lai_manifest | googleSheets | read Index_Manifest; đọc `Gop_Config`; GSheets_TTQT; onError continueErrorOutput; thử lại 3 | Bu_manifest |
| Doc_Lai_exact | googleSheets | read Exact_Store; đọc `Gop_Config`; GSheets_TTQT; onError continueErrorOutput; thử lại 3 | Bu_exact |
| Re_Boc_KL | if |  | 0: Gemini_Boc_KL_Free · 1: Can_Boc_KT |
| Lay_Lai_Boc_Mau | code | `nodes/SW-File/Lay_Lai_Boc_Mau.js` (8 dòng); đọc `Re_Free_Mau` | Free_Loi_Duyet_Boc_Mau |
| Bu_manifest | code | `nodes/SW-File/Bu_manifest.js` (21 dòng); đọc `Chuan_Hoa` | Ghi_Index_Manifest |
| Bu_exact | code | `nodes/SW-File/Bu_exact.js` (21 dòng); đọc `Chuan_Hoa` | Ghi_Exact_Store |
| Gemini_Boc_KL_Free | googleGemini | prompt `nodes/SW-File/Gemini_Boc_KL_Free.txt`; document.analyze; đọc `Gop_Config`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_KL |
| Gemini_Boc_KL | googleGemini | prompt `nodes/SW-File/Gemini_Boc_KL.txt`; document.analyze; đọc `Gop_Config`; Gemini_TTQT; onError continueRegularOutput | Gop_KL |
| Free_Loi_Duyet_Boc_Mau | if |  | 0: Gemini_Boc_Mau · 1: Cho_Free_Mau |
| Can_Boc_KT | code | `nodes/SW-File/Can_Boc_KT.js` (15 dòng); đọc `Ghep_PDF_Trang_Dau`, `Tai_File` | Re_Boc_KT |
| Kiem_Free_KL | code | `nodes/SW-File/Kiem_Free_KL.js` (28 dòng); đọc `Can_Boc_KL` | Re_Free_KL |
| Gop_KL | code | `nodes/SW-File/Gop_KL.js` (112 dòng); đọc `Can_Boc_KL` | Loi_Goi_Gemini |
| Re_Boc_KT | if |  | 0: Gemini_Boc_KT_Free · 1: Loi_Goi_Gemini |
| Cho_Free_KL | wait | chờ ={{ Math.max($json._cho_giay, Number($(…; đọc `Gop_Config` | Gemini_Boc_KL_Free |
| Re_Free_KL | switch |  | 0: Gop_KL · 1: Xin_Luot_Boc_KL · 2: Xin_Luot_Boc_KL |
| Gemini_Boc_KT_Free | googleGemini | document.analyze; đọc `Gop_Config`, `Gemini_Boc_KT`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_KT |
| Gemini_Boc_KT | googleGemini | prompt `nodes/SW-File/Gemini_Boc_KT.txt`; document.analyze; đọc `Gop_Config`; Gemini_TTQT; onError continueRegularOutput | Gop_KT |
| Xin_Luot_Boc_KL | httpRequest | POST http://web:8091/cap; đọc `Gop_Config`; onError continueRegularOutput | Lay_Lai_Boc_KL |
| Kiem_Free_KT | code | `nodes/SW-File/Kiem_Free_KT.js` (28 dòng); đọc `Can_Boc_KT` | Re_Free_KT |
| Gop_KT | code | `nodes/SW-File/Gop_KT.js` (108 dòng); đọc `Can_Boc_KT` | Loi_Goi_Gemini |
| Lay_Lai_Boc_KL | code | `nodes/SW-File/Lay_Lai_Boc_KL.js` (8 dòng); đọc `Re_Free_KL` | Free_Loi_Duyet_Boc_KL |
| Cho_Free_KT | wait | chờ ={{ Math.max($json._cho_giay, Number($(…; đọc `Gop_Config` | Gemini_Boc_KT_Free |
| Re_Free_KT | switch |  | 0: Gop_KT · 1: Xin_Luot_Boc_KT · 2: Xin_Luot_Boc_KT |
| Free_Loi_Duyet_Boc_KL | if |  | 0: Gemini_Boc_KL · 1: Cho_Free_KL |
| Xin_Luot_Boc_KT | httpRequest | POST http://web:8091/cap; đọc `Gop_Config`; onError continueRegularOutput | Lay_Lai_Boc_KT |
| Lay_Lai_Boc_KT | code | `nodes/SW-File/Lay_Lai_Boc_KT.js` (8 dòng); đọc `Re_Free_KT` | Free_Loi_Duyet_Boc_KT |
| Free_Loi_Duyet_Boc_KT | if |  | 0: Gemini_Boc_KT · 1: Cho_Free_KT |

## SW-KM_Khung_Mau (`QUpYzgeCZwQWl7tO`, 27 node)

Bước 3b luồng xuất 3 bước: đọc bộ hồ sơ mẫu Ho_So_Mau (Nhom_B cho nhóm A/B, Nhom_C cho nhóm C), AI tóm khung tham chiếu, lưu Khung_Tham_Chieu; SW-KT gọi. Không publish khi chưa hỏi.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap | formTrigger | form "Khung tham chiếu từ hồ sơ mẫu (SW-KM)" webhookId 49b0bbb1-f1b7-4779-a618-7905a718b3f1 | Form_Ma |
| Tu_SW_KT | executeWorkflowTrigger | vào: nhom, lam_lai, dossier_id | Form_Ma |
| Form_Ma | code | `nodes/SW-KM/Form_Ma.js` (9 dòng) | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Tim_Nhom |
| Tim_Nhom | googleDrive | fileFolder.download; đọc `Doc_Config`; GDrive_TTQT; onError continueRegularOutput | Chon_Thu_Muc |
| Chon_Thu_Muc | code | `nodes/SW-KM/Chon_Thu_Muc.js` (9 dòng); đọc `Form_Ma` | Co_Thu_Muc |
| Co_Thu_Muc | if |  | 0: Liet_Ke_Mau · 1: Ket_Qua |
| Liet_Ke_Mau | googleDrive | fileFolder.download; GDrive_TTQT; onError continueRegularOutput | Doc_Khung |
| Doc_Khung | googleSheets | read Khung_Tham_Chieu; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Kiem_Khung |
| Kiem_Khung | code | `nodes/SW-KM/Kiem_Khung.js` (30 dòng); đọc `Chon_Thu_Muc`, `Doc_Config`, `Liet_Ke_Mau`, `Doc_Khung` | Can_Tom |
| Can_Tom | if |  | 0: Tach_File · 1: Ket_Qua |
| Tach_File | code | `nodes/SW-KM/Tach_File.js` (4 dòng) | Tai_File |
| Tai_File | googleDrive | file.download; GDrive_TTQT; thử lại 3 | Tom_Bo_Mau |
| Tom_Bo_Mau | code | `nodes/SW-KM/Tom_Bo_Mau.js` (171 dòng); đọc `Kiem_Khung` | Gemini_Tom_Khung_Free |
| Gemini_Tom_Khung_Free | googleGemini | text.message; đọc `Tom_Bo_Mau`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_Khung |
| Kiem_Free_Khung | code | `nodes/SW-KM/Kiem_Free_Khung.js` (27 dòng); đọc `Tom_Bo_Mau` | Free_Loi_Khung |
| Free_Loi_Khung | if |  | 0: Gemini_Tom_Khung · 1: Can_Cho_Free_Khung |
| Cho_Free_Khung | wait | chờ ={{ $json._cho_giay }} | Gemini_Tom_Khung_Free |
| Gemini_Tom_Khung | googleGemini | text.message; đọc `Tom_Bo_Mau`; Gemini_TTQT_Free; onError continueRegularOutput | Doc_Khung_AI |
| Can_Cho_Free_Khung | if |  | 0: Cho_Free_Khung · 1: Doc_Khung_AI |
| Doc_Khung_AI | code | `nodes/SW-KM/Doc_Khung_AI.js` (42 dòng); đọc `Tom_Bo_Mau`, `Kiem_Free_Khung`, `Form_Ma` | Co_Khung |
| Co_Khung | if |  | 0: Tach_Khung · 1: Tao_Run_Log |
| Tach_Khung | code | `nodes/SW-KM/Tach_Khung.js` (3 dòng) | Ghi_Khung |
| Ghi_Khung | googleSheets | appendOrUpdate Khung_Tham_Chieu; GSheets_TTQT; thử lại 3 | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/SW-KM/Tao_Run_Log.js` (3 dòng); đọc `Doc_Khung_AI` | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Ket_Qua |
| Ket_Qua | code | `nodes/SW-KM/Ket_Qua.js` (16 dòng); đọc `Form_Ma`, `Chon_Thu_Muc`, `Kiem_Khung`, `Doc_Khung_AI` |  |

## SW-KT_Kiem_Tra_AI (`8HdFigeBNN0FQNM6`, 54 node)

Luồng xuất 3 bước (bước 3c): AI1 rà file xuất, AI2 sửa chữ, tối đa 2 vòng; ghi đè file, Run_Log.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap | formTrigger | form "AI rà soát file xuất (SW-KT)" webhookId ba9f28d2-ab48-49ae-8e20-476c25c04585 | Form_Ma |
| Tu_WF_Goi | executeWorkflowTrigger | vào: dossier_id, file_id, loai, nhom | Form_Ma |
| Form_Ma | code | `nodes/SW-KT/Form_Ma.js` (12 dòng) | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Goi_SW_KM |
| Goi_SW_KM | executeWorkflow | gọi SW-KM_Khung_Mau; đọc `Form_Ma`; onError continueRegularOutput | Doc_Findings |
| Doc_Findings | googleSheets | read Findings; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chuan_Bi |
| Doc_Phien_Drive | httpRequest | GET ={{ 'https://www.googleapis.com/drive/v2/files/' + encodeUR…; đọc `Chuan_Bi`; GDrive_TTQT | Ban_Dau |
| Chuan_Bi | code | `nodes/SW-KT/Chuan_Bi.js` (10 dòng); đọc `Form_Ma`, `Doc_Config`, `Goi_SW_KM` | Doc_Phien_Drive |
| Ban_Dau | code | `nodes/SW-KT/Ban_Dau.js` (13 dòng); đọc `Chuan_Bi`, `Ban_Dau` | Tai_File |
| Tai_File | googleDrive | file.download; GDrive_TTQT; thử lại 3 | Doc_File |
| Doc_File | code | `nodes/SW-KT/Doc_File.js` (142 dòng) | Lap_AI1 |
| Lap_AI1 | code | `nodes/SW-KT/Lap_AI1.js` (50 dòng); đọc `Chuan_Bi`, `Doc_Findings`, `Ap_Sua` | Gemini_AI1_Free |
| Phien_Sau_Cho_AI1 | httpRequest | GET ={{ 'https://www.googleapis.com/drive/v2/files/' + encodeUR…; đọc `Chuan_Bi`; GDrive_TTQT | Doi_Sau_Cho_AI1 |
| Gemini_AI1_Free | googleGemini | text.message; đọc `Lap_AI1`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_AI1 |
| Doi_Sau_Cho_AI1 | if | đọc `Chuan_Bi`, `Ban_Dau` | 0: Ket_Thuc · 1: Gemini_AI1_Free |
| Chi_Free_AI1 | if | đọc `Ban_Dau` | 0: Cho_Free_AI1 · 1: Xin_Luot_AI1 |
| Kiem_Free_AI1 | code | `nodes/SW-KT/Kiem_Free_AI1.js` (27 dòng); đọc `Lap_AI1` | Free_Loi_AI1 |
| Free_Loi_AI1 | if |  | 0: Chi_Free_AI1 · 1: Can_Cho_Free_AI1 |
| Cho_Free_AI1 | wait | chờ ={{ $json._cho_giay }} | Phien_Sau_Cho_AI1 |
| Xin_Luot_AI1 | httpRequest | POST http://web:8091/cap; đọc `Form_Ma`; onError continueRegularOutput | Lay_Lai_AI1 |
| Gemini_AI1 | googleGemini | text.message; đọc `Lap_AI1`; Gemini_TTQT; onError continueRegularOutput | Doc_AI1 |
| Can_Cho_Free_AI1 | if |  | 0: Chi_Free_AI1 · 1: Doc_AI1 |
| Lay_Lai_AI1 | code | `nodes/SW-KT/Lay_Lai_AI1.js` (8 dòng); đọc `Can_Cho_Free_AI1` | Free_Loi_Duyet_AI1 |
| Doc_AI1 | code | `nodes/SW-KT/Doc_AI1.js` (35 dòng); đọc `Lap_AI1`, `Doc_File`, `Kiem_Free_AI1`, `Doc_AI1` | Can_Sua |
| Free_Loi_Duyet_AI1 | if |  | 0: Gemini_AI1 · 1: Cho_Free_AI1 |
| Can_Sua | if |  | 0: Lap_AI2 · 1: Ap_Sua |
| Lap_AI2 | code | `nodes/SW-KT/Lap_AI2.js` (18 dòng); đọc `Lap_AI1` | Gemini_AI2_Free |
| Gemini_AI2_Free | googleGemini | text.message; đọc `Lap_AI2`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_AI2 |
| Phien_Sau_Cho_AI2 | httpRequest | GET ={{ 'https://www.googleapis.com/drive/v2/files/' + encodeUR…; đọc `Chuan_Bi`; GDrive_TTQT | Doi_Sau_Cho_AI2 |
| Chi_Free_AI2 | if | đọc `Ban_Dau` | 0: Cho_Free_AI2 · 1: Xin_Luot_AI2 |
| Kiem_Free_AI2 | code | `nodes/SW-KT/Kiem_Free_AI2.js` (27 dòng); đọc `Lap_AI2` | Free_Loi_AI2 |
| Doi_Sau_Cho_AI2 | if | đọc `Chuan_Bi`, `Ban_Dau` | 0: Ket_Thuc · 1: Gemini_AI2_Free |
| Free_Loi_AI2 | if |  | 0: Chi_Free_AI2 · 1: Can_Cho_Free_AI2 |
| Cho_Free_AI2 | wait | chờ ={{ $json._cho_giay }} | Phien_Sau_Cho_AI2 |
| Xin_Luot_AI2 | httpRequest | POST http://web:8091/cap; đọc `Form_Ma`; onError continueRegularOutput | Lay_Lai_AI2 |
| Gemini_AI2 | googleGemini | text.message; đọc `Lap_AI2`; Gemini_TTQT; onError continueRegularOutput | Doc_AI2 |
| Can_Cho_Free_AI2 | if |  | 0: Chi_Free_AI2 · 1: Doc_AI2 |
| Lay_Lai_AI2 | code | `nodes/SW-KT/Lay_Lai_AI2.js` (8 dòng); đọc `Can_Cho_Free_AI2` | Free_Loi_Duyet_AI2 |
| Doc_AI2 | code | `nodes/SW-KT/Doc_AI2.js` (19 dòng); đọc `Doc_AI1`, `Kiem_Free_AI2` | Ap_Sua |
| Free_Loi_Duyet_AI2 | if |  | 0: Gemini_AI2 · 1: Cho_Free_AI2 |
| Ap_Sua | code | `nodes/SW-KT/Ap_Sua.js` (358 dòng) | Sau_Sua |
| Sau_Sua | code | `nodes/SW-KT/Sau_Sua.js` (7 dòng) | Con_Vong |
| Con_Vong | if |  | 0: Doc_File · 1: Ket_Thuc |
| Ket_Thuc | code | `nodes/SW-KT/Ket_Thuc.js` (30 dòng); đọc `Chuan_Bi`, `Ket_Thuc` | So_Phien_Drive |
| Co_Doi | if |  | 0: Cap_Nhat_File · 1: Tao_Run_Log |
| So_Phien_Drive | httpRequest | GET ={{ 'https://www.googleapis.com/drive/v2/files/' + encodeUR…; đọc `Chuan_Bi`; GDrive_TTQT | Kiem_Phien_Drive |
| Cap_Nhat_File | httpRequest | PUT ={{ 'https://www.googleapis.com/upload/drive/v2/files/' + e…; GDrive_TTQT | Kiem_Ghi_Drive |
| Kiem_Phien_Drive | code | `nodes/SW-KT/Kiem_Phien_Drive.js` (12 dòng); đọc `Chuan_Bi`, `Ban_Dau`, `Ket_Thuc` | Da_Doi_Phien |
| Kiem_Ghi_Drive | code | `nodes/SW-KT/Kiem_Ghi_Drive.js` (7 dòng); đọc `Chuan_Bi` | Xung_Dot_Ghi |
| Tao_Run_Log | code | `nodes/SW-KT/Tao_Run_Log.js` (16 dòng); đọc `Ket_Thuc` | Ghi_Run_Log |
| Da_Doi_Phien | if |  | 0: Doc_Phien_Drive · 1: Co_Doi |
| Xung_Dot_Ghi | if |  | 0: Doc_Phien_Drive · 1: Tao_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Ket_Qua |
| Ket_Qua | code | `nodes/SW-KT/Ket_Qua.js` (7 dòng); đọc `Ket_Thuc` |  |

## SW-NT_Bien_Ban_KLHT (`v0aVNWHKMoSeA5jW`, 26 node)

Tìm biên bản nghiệm thu khối lượng hoàn thành trong hồ sơ (kể cả file scan lớn), chọn biên bản cuối từng hợp đồng, bóc bảng theo cửa sổ trang; đọc lại bảng HĐ/PL bị cắt. WF-0 gọi.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Nhan_Yeu_Cau | executeWorkflowTrigger | vào: dossier_id, files, co_cu | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Doc_Exact |
| Doc_Exact | googleSheets | read Exact_Store; đọc `Nhan_Yeu_Cau`; GSheets_TTQT; thử lại 3 | Lap_Ke_Hoach |
| Lap_Ke_Hoach | code | `nodes/SW-NT/Lap_Ke_Hoach.js` (70 dòng); đọc `Nhan_Yeu_Cau`, `Doc_Config`, `Doc_Exact` | Lay_Viec |
| Lay_Viec | code | `nodes/SW-NT/Lay_Viec.js` (95 dòng) | Con_Viec |
| Con_Viec | if |  | 0: Tai_Doan · 1: Ket_Thuc |
| Tai_Doan | httpRequest | GET =https://www.googleapis.com/drive/v3/files/{{ $json._job.fi…; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Tach_Trang |
| Ket_Thuc | code | `nodes/SW-NT/Ket_Thuc.js` (64 dòng); đọc `Nhan_Yeu_Cau` | Phan_Loai_Ghi |
| Tach_Trang | code | `nodes/SW-NT/Tach_Trang.js` (99 dòng); đọc `Lay_Viec` | Can_Gemini |
| Phan_Loai_Ghi | switch |  | 0: Ghi_Exact_Store · 1: Ghi_Review_Flags · 2: Ghi_Run_Log |
| Can_Gemini | if |  | 0: Chon_Bac · 1: Doc_Ket_Qua |
| Ghi_Exact_Store | googleSheets | append Exact_Store; GSheets_TTQT |  |
| Ghi_Review_Flags | googleSheets | append Review_Flags; GSheets_TTQT; thử lại 3 |  |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Tra_Ket_Qua |
| Chon_Bac | code | `nodes/SW-NT/Chon_Bac.js` (48 dòng) | Khoa_Nao |
| Tra_Ket_Qua | code | `nodes/SW-NT/Tra_Ket_Qua.js` (5 dòng); đọc `Ket_Thuc` |  |
| Khoa_Nao | switch |  | 0: Gemini_Free · 1: Xin_Luot_Tra_Phi · 2: Doc_Ket_Qua |
| Gemini_Free | googleGemini | document.analyze; Gemini_TTQT_Free; onError continueRegularOutput | Danh_Gia |
| Gemini_Tra_Phi | googleGemini | document.analyze; Gemini_TTQT; onError continueRegularOutput | Danh_Gia |
| Danh_Gia | code | `nodes/SW-NT/Danh_Gia.js` (39 dòng); đọc `Lay_Lai_Tra_Phi`, `Chon_Bac` | Sau_Goi |
| Sau_Goi | switch |  | 0: Xin_Luot_Tra_Phi · 1: Chon_Bac · 2: Doc_Ket_Qua |
| Cho_Han_Muc | wait | chờ ={{ $json._cho_giay }} | Chon_Bac |
| Doc_Ket_Qua | code | `nodes/SW-NT/Doc_Ket_Qua.js` (97 dòng) | Lay_Viec |
| Xin_Luot_Tra_Phi | httpRequest | POST http://web:8091/cap; đọc `Nhan_Yeu_Cau`; onError continueRegularOutput | Lay_Lai_Tra_Phi |
| Lay_Lai_Tra_Phi | code | `nodes/SW-NT/Lay_Lai_Tra_Phi.js` (8 dòng); đọc `Sau_Goi` | Free_Loi_Duyet_Tra_Phi |
| Free_Loi_Duyet_Tra_Phi | if |  | 0: Gemini_Tra_Phi · 1: Cho_Han_Muc |

## WF-0_Chay_Tron_Goi (`czqPrXmPS1j2QtWM`, 118 node)

TTQT: quét mọi cấp Ho_So (trừ Ket_Qua), lọc trùng md5; file ≤40MB gọi SW-File_Boc_Tach; file >40MB xem trang đầu, ghi Review_Flags FILE_LON; tổng hợp Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam; Run_Log.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap_Ma_HS | formTrigger | form "Bóc tách hồ sơ quyết toán trong thư mục Ho_So" webhookId 8d6f57a2-1552-452b-9900-c80579a1a9f4 | Form_Chay_Ho_So |
| Tu_Dot_Truoc | executeWorkflowTrigger | vào: dossier_id, dot | Form_Chay_Ho_So |
| Form_Chay_Ho_So | code | `nodes/WF-0/Form_Chay_Ho_So.js` (4 dòng); đọc `Form_Chay_Ho_So` | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Gop_Config |
| Gop_Config | code | `nodes/WF-0/Gop_Config.js` (8 dòng); đọc `Form_Chay_Ho_So` | Doc_Da_Boc |
| Hang_Doi_Thu_Muc | code | `nodes/WF-0/Hang_Doi_Thu_Muc.js` (9 dòng); đọc `Gop_Config` | Liet_Ke_Cap |
| Doc_Da_Boc | googleSheets | read Exact_Store; GSheets_TTQT; thử lại 3 | Doc_Da_Co |
| Liet_Ke_Cap | httpRequest | GET https://www.googleapis.com/drive/v3/files; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Gop_Cap |
| Doc_Da_Co | googleSheets | read Review_Flags; GSheets_TTQT; thử lại 3 | Hang_Doi_Thu_Muc |
| Gop_Cap | code | `nodes/WF-0/Gop_Cap.js` (30 dòng); đọc `Hang_Doi_Thu_Muc` | Con_Thu_Muc |
| Con_Thu_Muc | if |  | 0: Hang_Doi_Thu_Muc · 1: Tim_File_Cu |
| Tim_File_Cu | code | `nodes/WF-0/Tim_File_Cu.js` (21 dòng); đọc `Gop_Config` | Co_File_Cu |
| Tra_Danh_Sach | code | `nodes/WF-0/Tra_Danh_Sach.js` (31 dòng); đọc `Tim_File_Cu`, `Tai_Len_File_Moi` | Gom_File |
| Co_File_Cu | if |  | 0: Can_Tao_Thu_Muc · 1: Tra_Danh_Sach |
| Gom_File | code | `nodes/WF-0/Gom_File.js` (79 dòng); đọc `Gop_Config`, `Doc_Da_Boc`, `Doc_Da_Co` | Tach_File_Lon, Hang_Doi_Boc |
| Doc_Exact_Store_Tho | googleSheets | read Exact_Store; GSheets_TTQT; thử lại 3 | Doc_Exact_Store |
| Can_Tao_Thu_Muc | if |  | 0: Tao_Thu_Muc_Goc · 1: Gan_Thu_Muc_Goc |
| Doc_Exact_Store | code | `nodes/WF-0/Doc_Exact_Store.js` (95 dòng); đọc `Doc_Exact_Store`, `Doc_Exact_Store_Tho` | Doc_TTDA_Cu |
| Tach_File_Lon | code | `nodes/WF-0/Tach_File_Lon.js` (2 dòng) | Tai_Doan_Dau |
| Hang_Doi_Boc | code | `nodes/WF-0/Hang_Doi_Boc.js` (5 dòng) | Co_File_Moi |
| Doc_TTDA_Cu | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; thử lại 3 | Doc_NV_Cu |
| Tao_Thu_Muc_Goc | httpRequest | POST https://www.googleapis.com/drive/v3/files; GDrive_TTQT; thử lại 3 | Gan_Thu_Muc_Goc |
| Co_File_Moi | if |  | 0: Loop_File · 1: Ket_Qua_Vong |
| Tai_Doan_Dau | httpRequest | GET =https://www.googleapis.com/drive/v3/files/{{ $json.file_id…; GDrive_TTQT; onError continueRegularOutput | Tach_Anh_Trang_Dau |
| Loop_File | splitInBatches |  | 0: Ket_Qua_Vong · 1: Goi_SW_File |
| Doc_NV_Cu | googleSheets | read Nguon_Von; GSheets_TTQT; thử lại 3 | Doc_VTN_Cu |
| Gan_Thu_Muc_Goc | code | `nodes/WF-0/Gan_Thu_Muc_Goc.js` (7 dòng); đọc `Tao_Thu_Muc_Goc`, `Tim_File_Cu` | Chuyen_Sang_Google |
| Tach_Anh_Trang_Dau | code | `nodes/WF-0/Tach_Anh_Trang_Dau.js` (32 dòng); đọc `Tach_File_Lon` | Can_Anh_Drive |
| Ket_Qua_Vong | code | `nodes/WF-0/Ket_Qua_Vong.js` (3 dòng) | Doc_Exact_Vong |
| Goi_SW_File | executeWorkflow | gọi SW-File_Boc_Tach; onError continueRegularOutput | Kiem_Ket_Qua |
| Doc_VTN_Cu | googleSheets | read Von_Theo_Nam; GSheets_TTQT; thử lại 3 | Tong_Hop_Thong_Tin |
| Chuyen_Sang_Google | httpRequest | POST =https://www.googleapis.com/drive/v3/files/{{ $json.id }}/c…; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Xuat_File |
| Can_Anh_Drive | if |  | 0: Lay_Link_Anh_Drive · 1: Gemini_Trang_Dau_Free |
| Doc_Exact_Vong | googleSheets | read Exact_Store; GSheets_TTQT; thử lại 3 | Kiem_Vong |
| Kiem_Ket_Qua | code | `nodes/WF-0/Kiem_Ket_Qua.js` (15 dòng); đọc `Doc_Config`, `Loop_File` | Cho_File_Ke |
| Tong_Hop_Thong_Tin | code | `nodes/WF-0/Tong_Hop_Thong_Tin.js` (1502 dòng); đọc `Gop_Config`, `Tra_Danh_Sach`, `Gom_File`, `Loc_Doc_Them` | Dung_Khoi_Luong, Phan_Nhom_Ho_So |
| Xuat_File | httpRequest | GET =https://www.googleapis.com/drive/v3/files/{{ $json.id }}/e…; đọc `Gan_Thu_Muc_Goc`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Tai_Len_File_Moi |
| Phan_Nhom_Ho_So | code | `nodes/WF-0/Phan_Nhom_Ho_So.js` (153 dòng); đọc `Gop_Config`, `Doc_TTDA_Cu`, `Doc_Exact_Store`, `Gom_File` | Loc_Thong_Tin, Loc_Nguon_Von, Loc_Von_Theo_Nam, Loc_Log, Doc_Raw_DT |
| Lay_Link_Anh_Drive | httpRequest | GET =https://www.googleapis.com/drive/v3/files/{{ $json.file_id…; GDrive_TTQT; onError continueRegularOutput | Tai_Anh_Drive |
| Kiem_Vong | code | `nodes/WF-0/Kiem_Vong.js` (21 dòng); đọc `Doc_Config`, `Gop_Config`, `Hang_Doi_Boc`, `Ket_Qua_Vong` | Con_File_Loi |
| Cho_File_Ke | wait | chờ ={{ $json.cho_giay }} | Loop_File |
| Loc_Thong_Tin | code | `nodes/WF-0/Loc_Thong_Tin.js` (42 dòng); đọc `Gop_Config`, `Doc_TTDA_Cu`, `Doc_Exact_Store` | Ghi_Thong_Tin_Du_An |
| Loc_Nguon_Von | code | `nodes/WF-0/Loc_Nguon_Von.js` (1 dòng) | Xoa_NV_Tinh |
| Loc_Von_Theo_Nam | code | `nodes/WF-0/Loc_Von_Theo_Nam.js` (1 dòng) | Xoa_VTN_Tinh |
| Dung_Khoi_Luong | code | `nodes/WF-0/Dung_Khoi_Luong.js` (227 dòng); đọc `Gop_Config`, `Doc_Exact_Store` | Doc_KL_Cu, Doc_NT_Cu, Loc_Log_KL |
| Doc_Raw_DT | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Dat_Du_Toan_Raw |
| Loc_Log | code | `nodes/WF-0/Loc_Log.js` (12 dòng) | Ghi_Run_Log_TT |
| Tai_Len_File_Moi | googleDrive | file.upload; đọc `Gan_Thu_Muc_Goc`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Xoa_Ban_Google |
| Xoa_NV_Tinh | code | `nodes/WF-0/Xoa_NV_Tinh.js` (16 dòng); đọc `Gop_Config`, `Doc_NV_Cu` | Het_NV_Cu |
| Xoa_VTN_Tinh | code | `nodes/WF-0/Xoa_VTN_Tinh.js` (16 dòng); đọc `Gop_Config`, `Doc_VTN_Cu` | Het_VTN_Cu |
| Tai_Anh_Drive | httpRequest | GET ={{ String($json.thumbnailLink \|\| '').replace(/=s\d+$/, '…; onError continueRegularOutput | Gemini_Trang_Dau_Free |
| Con_File_Loi | if |  | 0: Cho_Vong_Sau · 1: Loc_Loi_Gemini, Lap_Yeu_Cau_NT |
| Cho_Vong_Sau | wait | chờ ={{ $json.cho_vong_giay }} | Hang_Doi_Boc |
| Ghi_Thong_Tin_Du_An | googleSheets | appendOrUpdate Thong_Tin_Du_An; GSheets_TTQT; thử lại 3 |  |
| Ghi_Nguon_Von | googleSheets | append Nguon_Von; GSheets_TTQT |  |
| Ghi_Von_Theo_Nam | googleSheets | append Von_Theo_Nam; GSheets_TTQT |  |
| Ghi_Run_Log_TT | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Kiem_Goi_WF_B |
| Xoa_Ban_Google | httpRequest | DELETE =https://www.googleapis.com/drive/v3/files/{{ $('Chuyen_San…; đọc `Chuyen_Sang_Google`; GDrive_TTQT; onError continueRegularOutput | Chuyen_Ban_Goc |
| Doc_KL_Cu | googleSheets | read Khoi_Luong; GSheets_TTQT; thử lại 3 | Xoa_KL_Tinh |
| Doc_NT_Cu | googleSheets | read Nghiem_Thu; GSheets_TTQT; thử lại 3 | Xoa_NT_Tinh |
| Loc_Log_KL | code | `nodes/WF-0/Loc_Log_KL.js` (2 dòng) | Ghi_Run_Log_KL |
| Dat_Du_Toan_Raw | code | `nodes/WF-0/Dat_Du_Toan_Raw.js` (87 dòng); đọc `Gop_Config`, `Phan_Nhom_Ho_So`, `Doc_TTDA_Cu` | Ghi_Du_Toan_Raw |
| Het_NV_Cu | if |  | 0: Lam_Trong_NV · 1: Co_NV_Cu |
| Het_VTN_Cu | if |  | 0: Lam_Trong_VTN · 1: Co_VTN_Cu |
| Lap_Yeu_Cau_NT | code | `nodes/WF-0/Lap_Yeu_Cau_NT.js` (18 dòng); đọc `Gop_Config`, `Tra_Danh_Sach`, `Doc_Da_Co` | Goi_SW_NT |
| Co_NV_Cu | if |  | 0: Xoa_NV_Cu · 1: Lay_NV_Moi |
| Co_VTN_Cu | if |  | 0: Xoa_VTN_Cu · 1: Lay_VTN_Moi |
| Gemini_Trang_Dau_Free | googleGemini | prompt `nodes/WF-0/Gemini_Trang_Dau_Free.txt`; image.analyze; đọc `Gop_Config`, `Tach_Anh_Trang_Dau`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_Trang_Dau |
| Gemini_Trang_Dau | googleGemini | prompt `nodes/WF-0/Gemini_Trang_Dau.txt`; image.analyze; đọc `Gop_Config`, `Tach_Anh_Trang_Dau`; Gemini_TTQT; onError continueRegularOutput | Gop_Trang_Dau |
| Loc_Loi_Gemini | code | `nodes/WF-0/Loc_Loi_Gemini.js` (16 dòng); đọc `Gop_Config`, `Kiem_Them`, `Doc_Da_Co` | Ghi_Review_Flags_Loi |
| Kiem_Goi_WF_B | code | `nodes/WF-0/Kiem_Goi_WF_B.js` (19 dòng); đọc `Gom_File`, `Gop_Config`, `Form_Chay_Ho_So`, `Kiem_Vong` | Het_File_Cho |
| Chuyen_Ban_Goc | httpRequest | PATCH =https://www.googleapis.com/drive/v3/files/{{ $('Gan_Thu_Mu…; đọc `Tai_Len_File_Moi`, `Gan_Thu_Muc_Goc`; GDrive_TTQT; onError continueRegularOutput | Tra_Danh_Sach |
| Xoa_KL_Tinh | code | `nodes/WF-0/Xoa_KL_Tinh.js` (14 dòng); đọc `Gop_Config`, `Doc_KL_Cu` | Het_KL_Cu |
| Xoa_NT_Tinh | code | `nodes/WF-0/Xoa_NT_Tinh.js` (14 dòng); đọc `Gop_Config`, `Doc_NT_Cu` | Het_NT_Cu |
| Ghi_Run_Log_KL | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Ghi_Du_Toan_Raw | googleSheets | update Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 |  |
| Xoa_NV_Cu | googleSheets | delete Nguon_Von; GSheets_TTQT; thử lại 5 | Lay_NV_Moi |
| Lam_Trong_NV | googleSheets | clear Nguon_Von; GSheets_TTQT; thử lại 3 | Lay_NV_Moi |
| Xoa_VTN_Cu | googleSheets | delete Von_Theo_Nam; GSheets_TTQT; thử lại 5 | Lay_VTN_Moi |
| Lam_Trong_VTN | googleSheets | clear Von_Theo_Nam; GSheets_TTQT; thử lại 3 | Lay_VTN_Moi |
| Goi_SW_NT | executeWorkflow | gọi SW-NT_Bien_Ban_KLHT; onError continueRegularOutput | Tong_Hop |
| Het_KL_Cu | if |  | 0: Lam_Trong_KL · 1: Co_KL_Cu |
| Het_NT_Cu | if |  | 0: Lam_Trong_NT · 1: Co_NT_Cu |
| Kiem_Free_Trang_Dau | code | `nodes/WF-0/Kiem_Free_Trang_Dau.js` (32 dòng); đọc `Tai_Anh_Drive`, `Can_Anh_Drive` | Free_Loi_Trang_Dau |
| Phan_Loai_File_Lon | code | `nodes/WF-0/Phan_Loai_File_Lon.js` (61 dòng); đọc `Tach_Anh_Trang_Dau`, `Kiem_Free_Trang_Dau`, `Doc_Config` | Loc_Co_Trang_Dau, Loc_Doc_Them |
| Ghi_Review_Flags_Loi | googleSheets | append Review_Flags; GSheets_TTQT; thử lại 3 |  |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Het_File_Cho | if |  | 0: Cho_Truoc_WF_B · 1: Can_Dot_Tiep |
| Co_KL_Cu | if |  | 0: Xoa_KL_Cu · 1: Lay_KL_Moi |
| Co_NT_Cu | if |  | 0: Xoa_NT_Cu · 1: Lay_NT_Moi |
| Lay_NV_Moi | code | `nodes/WF-0/Lay_NV_Moi.js` (3 dòng); đọc `Loc_Nguon_Von` | Ghi_Nguon_Von |
| Lay_VTN_Moi | code | `nodes/WF-0/Lay_VTN_Moi.js` (3 dòng); đọc `Loc_Von_Theo_Nam` | Ghi_Von_Theo_Nam |
| Tong_Hop | code | `nodes/WF-0/Tong_Hop.js` (30 dòng); đọc `Gom_File`, `Kiem_Vong`, `Gop_Config`, `Loc_Doc_Them`, `Kiem_Them`, `Goi_SW_NT` | Ghi_Run_Log, Doc_Exact_Store_Tho |
| Free_Loi_Trang_Dau | if |  | 0: Xin_Luot_Trang_Dau · 1: Can_Cho_Free_Trang_Dau |
| Loc_Co_Trang_Dau | code | `nodes/WF-0/Loc_Co_Trang_Dau.js` (3 dòng) | Ghi_Review_Flags_File_Lon |
| Cho_Free_Trang_Dau | wait | chờ ={{ $json._cho_giay }} | Gemini_Trang_Dau_Free |
| Loc_Doc_Them | code | `nodes/WF-0/Loc_Doc_Them.js` (2 dòng) | Goi_SW_File_Them |
| Xin_Luot_Trang_Dau | httpRequest | POST http://web:8091/cap; đọc `Gop_Config`; onError continueRegularOutput | Lay_Lai_Trang_Dau |
| Cho_Truoc_WF_B | wait | chờ 60 | Goi_WF_B |
| Goi_WF_B | executeWorkflow | gọi WF-B_Quy_Tac_Doi_Chieu; onError continueRegularOutput |  |
| Can_Dot_Tiep | if |  | 0: Goi_Dot_Tiep · 1: Ghi_Log_Dung |
| Xoa_KL_Cu | googleSheets | delete Khoi_Luong; GSheets_TTQT | Lay_KL_Moi |
| Lam_Trong_KL | googleSheets | clear Khoi_Luong; GSheets_TTQT; thử lại 3 | Lay_KL_Moi |
| Xoa_NT_Cu | googleSheets | delete Nghiem_Thu; GSheets_TTQT | Lay_NT_Moi |
| Lam_Trong_NT | googleSheets | clear Nghiem_Thu; GSheets_TTQT; thử lại 3 | Lay_NT_Moi |
| Ghi_Review_Flags_File_Lon | googleSheets | append Review_Flags; GSheets_TTQT; thử lại 3 |  |
| Can_Cho_Free_Trang_Dau | if |  | 0: Xin_Luot_Trang_Dau · 1: Gop_Trang_Dau |
| Goi_SW_File_Them | executeWorkflow | gọi SW-File_Boc_Tach; onError continueRegularOutput | Kiem_Them |
| Lay_Lai_Trang_Dau | code | `nodes/WF-0/Lay_Lai_Trang_Dau.js` (8 dòng); đọc `Can_Cho_Free_Trang_Dau` | Free_Loi_Duyet_Trang_Dau |
| Goi_Dot_Tiep | executeWorkflow | gọi WF-0_Chay_Tron_Goi |  |
| Ghi_Log_Dung | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Lay_KL_Moi | code | `nodes/WF-0/Lay_KL_Moi.js` (3 dòng); đọc `Dung_Khoi_Luong` | Ghi_Khoi_Luong |
| Lay_NT_Moi | code | `nodes/WF-0/Lay_NT_Moi.js` (3 dòng); đọc `Dung_Khoi_Luong` | Ghi_Nghiem_Thu |
| Gop_Trang_Dau | merge |  | Phan_Loai_File_Lon |
| Kiem_Them | code | `nodes/WF-0/Kiem_Them.js` (9 dòng); đọc `Loc_Doc_Them` |  |
| Free_Loi_Duyet_Trang_Dau | if |  | 0: Gemini_Trang_Dau · 1: Cho_Free_Trang_Dau |
| Ghi_Khoi_Luong | googleSheets | append Khoi_Luong; GSheets_TTQT |  |
| Ghi_Nghiem_Thu | googleSheets | append Nghiem_Thu; GSheets_TTQT |  |

## WF-B_Quy_Tac_Doi_Chieu (`XzhYzZdTaZnYRyQ9`, 34 node)

TTQT: chạy quy tắc đối chiếu bằng code; ghi Findings chỉ dòng cần chuyên viên quyết (▼ status, ✎ số thay thế), áp số thay thế vào Raw_Chi_Phi_CDT, ghi chú kỹ thuật vào Run_Log, ghi Locked_Numbers.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap_Ma | formTrigger | form "Chạy quy tắc đối chiếu thẩm tra" webhookId ff9e0732-36dd-4b48-b248-d7903ab2724b | Form_Ma_Ho_So |
| Tu_WF0 | executeWorkflowTrigger | vào: dossier_id | Form_Ma_Ho_So |
| Form_Ma_Ho_So | code | `nodes/WF-B/Form_Ma_Ho_So.js` (3 dòng); đọc `Form_Ma_Ho_So` | Doc_Raw_Chi_Phi_CDT |
| Doc_Raw_Chi_Phi_CDT | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_TTDA_Tho |
| Doc_TTDA_Tho | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Thong_Tin_Du_An |
| Doc_Thong_Tin_Du_An | code | `nodes/WF-B/Doc_Thong_Tin_Du_An.js` (18 dòng); đọc `Doc_TTDA_Tho` | Doc_Nguon_Von |
| Doc_Nguon_Von | googleSheets | read Nguon_Von; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Von_Theo_Nam |
| Doc_Von_Theo_Nam | googleSheets | read Von_Theo_Nam; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Findings_Cu |
| Doc_Findings_Cu | googleSheets | read Findings; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Khoi_Luong |
| Doc_Khoi_Luong | googleSheets | read Khoi_Luong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Nghiem_Thu |
| Chay_Quy_Tac | code | `nodes/WF-B/Chay_Quy_Tac.js` (637 dòng); đọc `Form_Ma_Ho_So` | Phan_Loai_Ghi |
| Doc_Nghiem_Thu | googleSheets | read Nghiem_Thu; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doi_Chieu_KL |
| Doi_Chieu_KL | code | `nodes/WF-B/Doi_Chieu_KL.js` (193 dòng); đọc `Form_Ma_Ho_So`, `Doc_Findings_Cu`; onError continueRegularOutput | Chay_Quy_Tac, Loc_Lech_KL, Loc_Lech_NT, Tu_Form_KQ |
| Phan_Loai_Ghi | switch | đọc `Chay_Quy_Tac` | 0: Xoa_FD_Tinh · 1: Them_Khoa_LN · 2: Loc_Raw · 3: Ghi_Run_Log · 4: Luu_Lich_Su_R09 |
| Loc_Lech_KL | code | `nodes/WF-B/Loc_Lech_KL.js` (3 dòng); đọc `Doi_Chieu_KL` | Ghi_Lech_KL |
| Loc_Lech_NT | code | `nodes/WF-B/Loc_Lech_NT.js` (3 dòng); đọc `Doi_Chieu_KL` | Ghi_Lech_NT |
| Tu_Form_KQ | if | đọc `Form_Nhap_Ma` | Tom_Tat_Form |
| Luu_Lich_Su_R09 | googleSheets | append Run_Log; GSheets_TTQT | Xoa_FD_Tinh |
| Xoa_FD_Tinh | code | `nodes/WF-B/Xoa_FD_Tinh.js` (11 dòng); đọc `Form_Ma_Ho_So`, `Doc_Findings_Cu` | Het_FD_Cu |
| Ghi_Locked_Numbers | googleSheets | appendOrUpdate Locked_Numbers; GSheets_TTQT; thử lại 3 |  |
| Loc_Raw | code | `nodes/WF-B/Loc_Raw.js` (3 dòng) | Ghi_Raw_Cap_Nhat |
| Them_Khoa_LN | code | `nodes/WF-B/Them_Khoa_LN.js` (7 dòng) | Ghi_Locked_Numbers |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Het_FD_Cu | if |  | 0: Lam_Trong_FD · 1: Co_FD_Cu |
| Ghi_Lech_KL | googleSheets | update Khoi_Luong; GSheets_TTQT; thử lại 5 |  |
| Ghi_Lech_NT | googleSheets | update Nghiem_Thu; GSheets_TTQT; thử lại 5 |  |
| Tom_Tat_Form | code | `nodes/WF-B/Tom_Tat_Form.js` (17 dòng); đọc `Form_Ma_Ho_So` | Trang_Ket_Qua |
| Co_FD_Cu | if |  | 0: Xoa_FD_Cu · 1: Lay_FD_Moi |
| Ghi_Raw_Cap_Nhat | googleSheets | update Raw_Chi_Phi_CDT; GSheets_TTQT; thử lại 3 |  |
| Trang_Ket_Qua | form |  |  |
| Xoa_FD_Cu | googleSheets | delete Findings; GSheets_TTQT; thử lại 5 | Lay_FD_Moi |
| Lam_Trong_FD | googleSheets | clear Findings; GSheets_TTQT; thử lại 3 | Lay_FD_Moi |
| Lay_FD_Moi | code | `nodes/WF-B/Lay_FD_Moi.js` (7 dòng); đọc `Doi_Chieu_KL`, `Chay_Quy_Tac` | Ghi_Findings |
| Ghi_Findings | googleSheets | appendOrUpdate Findings; GSheets_TTQT; thử lại 3 |  |

## WF-C1_Xuat_Phu_Luc (`WJJqyR3XwZ0XecLn`, 10 node)

TTQT luồng xuất 3 bước, bước 1: gọi WF-C chế độ chỉ phụ lục (Ket_Qua, sheet Thong_Tin_Chung, dấu hồ sơ ẩn TTQT_ma_ho_so). WF-R tự gọi khi Findings không còn dòng Mới; chạy tay bằng form.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap_Ma | formTrigger | form "Xuất phụ lục (bước 1 luồng xuất 3 bước)" webhookId 95104a53-471d-4149-8c8a-1e34010d57c7 | Form_Ma_Ho_So |
| Tu_WF_R | executeWorkflowTrigger | vào: dossier_id | Form_Ma_Ho_So |
| Form_Ma_Ho_So | code | `nodes/WF-C1/Form_Ma_Ho_So.js` (5 dòng) | Goi_WF_C |
| Goi_WF_C | executeWorkflow | gọi WF-C_Soan_Bao_Cao; onError continueRegularOutput | Ket_Qua |
| Ket_Qua | code | `nodes/WF-C1/Ket_Qua.js` (14 dòng); đọc `Form_Ma_Ho_So` | Ghi_Xuat_Tu_Dong |
| Ghi_Xuat_Tu_Dong | googleSheets | appendOrUpdate Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | Can_KT |
| Can_KT | if | đọc `Ket_Qua` | Goi_SW_KT |
| Goi_SW_KT | executeWorkflow | gọi SW-KT_Kiem_Tra_AI; đọc `Ket_Qua`; onError continueRegularOutput | Ket_KT |
| Ket_KT | code | `nodes/WF-C1/Ket_KT.js` (9 dòng); đọc `Ket_Qua` | Ghi_KT |
| Ghi_KT | googleSheets | update Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 |  |

## WF-C2_Xuat_Bao_Cao (`6Zjmhio0auPjwz5d`, 20 node)

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap | formTrigger | form "Xuất báo cáo từ phụ lục hoàn chỉnh (bước 2 luồng …" webhookId 5de4dfc7-bc0f-4459-8493-41ee9b0ac655 | Form_Ma |
| Tu_WF_Goi | executeWorkflowTrigger | vào: dossier_id, file_id | Form_Ma |
| Form_Ma | code | `nodes/WF-C2/Form_Ma.js` (11 dòng) | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Lap_Tim_Goc |
| Lap_Tim_Goc | code | `nodes/WF-C2/Lap_Tim_Goc.js` (9 dòng); đọc `Doc_Config`, `Form_Ma` | Tim_Ban_Goc |
| Tim_Ban_Goc | googleDrive | fileFolder.search; đọc `Lap_Tim_Goc`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Lap_Tim_Moi |
| Lap_Tim_Moi | code | `nodes/WF-C2/Lap_Tim_Moi.js` (11 dòng); đọc `Form_Ma`, `Lap_Tim_Goc` | Tim_Ung_Vien |
| Tim_Ung_Vien | googleDrive | fileFolder.search; đọc `Lap_Tim_Moi`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Ung_Vien |
| Chon_Ung_Vien | code | `nodes/WF-C2/Chon_Ung_Vien.js` (11 dòng); đọc `Form_Ma`, `Lap_Tim_Moi` | Co_Ung_Vien |
| Co_Ung_Vien | if |  | 0: Tai_Ung_Vien · 1: Tao_Run_Log |
| Tai_Ung_Vien | googleDrive | file.download; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Phu_Luc |
| Chon_Phu_Luc | code | `nodes/WF-C2/Chon_Phu_Luc.js` (38 dòng); đọc `Form_Ma`, `Chon_Ung_Vien` | Co_Phu_Luc |
| Co_Phu_Luc | if |  | 0: Goi_WF_C · 1: Tao_Run_Log |
| Goi_WF_C | executeWorkflow | gọi WF-C_Soan_Bao_Cao; onError continueRegularOutput | Ket_WF_C |
| Ket_WF_C | code | `nodes/WF-C2/Ket_WF_C.js` (10 dòng) | Can_KT |
| Can_KT | if |  | 0: Goi_SW_KT · 1: Tao_Run_Log |
| Goi_SW_KT | executeWorkflow | gọi SW-KT_Kiem_Tra_AI; đọc `Form_Ma`; onError continueRegularOutput | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/WF-C2/Tao_Run_Log.js` (19 dòng); đọc `Form_Ma` | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Ket_Qua |
| Ket_Qua | code | `nodes/WF-C2/Ket_Qua.js` (4 dòng); đọc `Tao_Run_Log`, `Ket_WF_C` |  |

## WF-C3_Xuat_Quyet_Dinh (`FxyAHw1r5YGsLJuK`, 20 node)

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap | formTrigger | form "Xuất dự thảo quyết định từ báo cáo hoàn chỉnh (bư…" webhookId 528821f0-9569-4a3d-953b-762c601689c8 | Form_Ma |
| Tu_WF_Goi | executeWorkflowTrigger | vào: dossier_id, bc_file_id, pl_file_id | Form_Ma |
| Form_Ma | code | `nodes/WF-C3/Form_Ma.js` (15 dòng) | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Lap_Tim_Goc |
| Lap_Tim_Goc | code | `nodes/WF-C3/Lap_Tim_Goc.js` (9 dòng); đọc `Doc_Config`, `Form_Ma` | Tim_Ban_Goc |
| Tim_Ban_Goc | googleDrive | fileFolder.search; đọc `Lap_Tim_Goc`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Lap_Tim_Moi |
| Lap_Tim_Moi | code | `nodes/WF-C3/Lap_Tim_Moi.js` (16 dòng); đọc `Form_Ma`, `Lap_Tim_Goc` | Tim_Ung_Vien |
| Tim_Ung_Vien | googleDrive | fileFolder.search; đọc `Lap_Tim_Moi`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Ung_Vien |
| Chon_Ung_Vien | code | `nodes/WF-C3/Chon_Ung_Vien.js` (17 dòng); đọc `Form_Ma`, `Lap_Tim_Moi` | Co_Ung_Vien |
| Co_Ung_Vien | if |  | 0: Tai_Ung_Vien · 1: Tao_Run_Log |
| Tai_Ung_Vien | googleDrive | file.download; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Ho_So |
| Chon_Ho_So | code | `nodes/WF-C3/Chon_Ho_So.js` (51 dòng); đọc `Form_Ma`, `Chon_Ung_Vien` | Co_Du |
| Co_Du | if |  | 0: Goi_WF_C · 1: Tao_Run_Log |
| Goi_WF_C | executeWorkflow | gọi WF-C_Soan_Bao_Cao; onError continueRegularOutput | Ket_WF_C |
| Ket_WF_C | code | `nodes/WF-C3/Ket_WF_C.js` (10 dòng) | Can_KT |
| Can_KT | if |  | 0: Goi_SW_KT · 1: Tao_Run_Log |
| Goi_SW_KT | executeWorkflow | gọi SW-KT_Kiem_Tra_AI; đọc `Form_Ma`; onError continueRegularOutput | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/WF-C3/Tao_Run_Log.js` (21 dòng); đọc `Form_Ma` | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Ket_Qua |
| Ket_Qua | code | `nodes/WF-C3/Ket_Qua.js` (4 dòng); đọc `Tao_Run_Log`, `Ket_WF_C` |  |

## WF-C_Soan_Bao_Cao (`d8yfSNKryWlEPoIw`, 27 node)

TTQT: chọn mẫu theo thẩm quyền (QĐ 2475), điền báo cáo thẩm tra và dự thảo quyết định vào file mẫu Word của Sở, dựng phụ lục Excel, tải lên XUAT_FOLDER_ID, ghi Run_Log.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Nhap_Ma | formTrigger | form "Soạn báo cáo, dự thảo quyết định và phụ lục" webhookId 8d0b635e-5081-43f2-bbc1-4bde6c0e822d | Form_Ma_Ho_So |
| Tu_WF_C1 | executeWorkflowTrigger | vào: dossier_id, che_do, pl_file_id, tham_quyen, bc_file_id | Form_Ma_Ho_So |
| Form_Ma_Ho_So | code | `nodes/WF-C/Form_Ma_Ho_So.js` (7 dòng); đọc `Form_Ma_Ho_So` | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_TTDA_Tho |
| Doc_TTDA_Tho | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Thong_Tin_Du_An |
| Doc_Thong_Tin_Du_An | code | `nodes/WF-C/Doc_Thong_Tin_Du_An.js` (18 dòng); đọc `Doc_TTDA_Tho` | Doc_Raw_CP_Tho |
| Doc_Raw_CP_Tho | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Nguon_Von |
| Doc_Nguon_Von | googleSheets | read Nguon_Von; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Von_Theo_Nam |
| Doc_Von_Theo_Nam | googleSheets | read Von_Theo_Nam; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Raw_Phap_Ly |
| Doc_Raw_Phap_Ly | googleSheets | read Raw_Phap_Ly; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Raw_Hop_Dong |
| Doc_Raw_Hop_Dong | googleSheets | read Raw_Hop_Dong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Locked_Numbers |
| Doc_Locked_Numbers | googleSheets | read Locked_Numbers; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Nghiem_Thu |
| Doc_Nghiem_Thu | googleSheets | read Nghiem_Thu; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Findings_Tho |
| Doc_Findings_Tho | googleSheets | read Findings; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Findings |
| Chon_Mau | code | `nodes/WF-C/Chon_Mau.js` (98 dòng); đọc `Form_Ma_Ho_So`, `Doc_Config`, `Doc_Thong_Tin_Du_An`, `Liet_Ke_Mau` | Tai_Mau |
| Doc_Findings | code | `nodes/WF-C/Doc_Findings.js` (27 dòng); đọc `Form_Ma_Ho_So` | Doc_Raw_Chi_Phi_CDT |
| Tai_Mau | googleDrive | file.download; GDrive_TTQT | Giai_Nen_Mau |
| Doc_Raw_Chi_Phi_CDT | code | `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js` (133 dòng); đọc `Form_Ma_Ho_So`, `Doc_Raw_CP_Tho`, `Doc_Findings_Tho`, `Doc_Locked_Numbers`, `Doc_Thong_Tin_Du_An` | Liet_Ke_Mau |
| Giai_Nen_Mau | code | `nodes/WF-C/Giai_Nen_Mau.js` (15 dòng) | Soan_File |
| Soan_File | code | `nodes/WF-C/Soan_File.js` (2280 dòng); đọc `Form_Ma_Ho_So`, `Chon_Mau` | Dung_Phu_Luc |
| Liet_Ke_Mau | googleDrive | fileFolder.download; đọc `Doc_Config`; GDrive_TTQT; onError continueRegularOutput | Chon_Mau |
| Dung_Phu_Luc | code | `nodes/WF-C/Dung_Phu_Luc.js` (1612 dòng); đọc `Form_Ma_Ho_So` | Dan_Phu_Luc_Word |
| Dan_Phu_Luc_Word | code | `nodes/WF-C/Dan_Phu_Luc_Word.js` (199 dòng) | Nen_File |
| Nen_File | code | `nodes/WF-C/Nen_File.js` (34 dòng) | Tai_Len_Drive |
| Tai_Len_Drive | googleDrive | file.upload; GDrive_TTQT | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/WF-C/Tao_Run_Log.js` (7 dòng); đọc `Form_Ma_Ho_So`, `Soan_File`, `Nen_File` | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |

## WF-E_Ghi_Loi (`baHEAAKuonVj3SNA`, 25 node)

Vòng học từ lỗi: gom lỗi hệ thống (Error Trigger), lỗi chuyên viên báo (form), lỗi mềm trong Run_Log/Review_Flags/Xuat_Tu_Dong/Findings (lịch 30 phút) vào tab Loi_Van_Hanh theo dấu vân tay; Lay_Loi_Mo và Form_Cap_Nhat_Loi cho lệnh /xu-ly-loi.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Loi_He_Thong | errorTrigger |  | Tu_Loi_HT |
| Form_Bao_Loi | formTrigger | form "Báo lỗi TTQT" webhookId 63723ae1-2915-4f37-afbc-fdb1def215b7 | Tu_Form |
| Lich_30_Phut | scheduleTrigger | lịch [{"field":"minutes","minutesInterval":30}] | Cau_Hinh_Log |
| Lay_Loi_Mo | manualTrigger |  | Doc_Loi_Mo |
| Form_Cap_Nhat_Loi | formTrigger | form "Cập nhật trạng thái lỗi TTQT" webhookId cbf6fc59-f5bd-4bd5-9bd6-0d7387541697 | Doc_Loi_Cap_Nhat |
| Cau_Hinh_Log | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Doc_Run_Log |
| Doc_Run_Log | googleSheets | read Run_Log; GSheets_TTQT; thử lại 3 | Doc_Review_Flags |
| Doc_Loi_Mo | googleSheets | read Loi_Van_Hanh; GSheets_TTQT; thử lại 3 | Tom_Tat_Loi |
| Doc_Loi_Cap_Nhat | googleSheets | read Loi_Van_Hanh; GSheets_TTQT; thử lại 3 | Cap_Nhat_Loi |
| Tu_Loi_HT | code | `nodes/WF-E/Tu_Loi_HT.js` (9 dòng) | Loi_Moi |
| Tu_Form | code | `nodes/WF-E/Tu_Form.js` (6 dòng) | Loi_Moi |
| Doc_Review_Flags | googleSheets | read Review_Flags; GSheets_TTQT; thử lại 3 | Doc_Xuat_Tu_Dong |
| Tom_Tat_Loi | code | `nodes/WF-E/Tom_Tat_Loi.js` (28 dòng) |  |
| Cap_Nhat_Loi | code | `nodes/WF-E/Cap_Nhat_Loi.js` (27 dòng); đọc `Form_Cap_Nhat_Loi` | Ghi_Cap_Nhat |
| Doc_Xuat_Tu_Dong | googleSheets | read Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | Doc_Findings |
| Ghi_Cap_Nhat | googleSheets | appendOrUpdate Loi_Van_Hanh; GSheets_TTQT; thử lại 3 |  |
| Doc_Findings | googleSheets | read Findings; GSheets_TTQT; thử lại 3 | Quet_Loi_Mem |
| Quet_Loi_Mem | code | `nodes/WF-E/Quet_Loi_Mem.js` (38 dòng) | Loi_Moi |
| Loi_Moi | code | `nodes/WF-E/Loi_Moi.js` (3 dòng) | Doc_Loi |
| Doc_Loi | googleSheets | read Loi_Van_Hanh; GSheets_TTQT; thử lại 3 | Gom_Loi |
| Gom_Loi | code | `nodes/WF-E/Gom_Loi.js` (51 dòng); đọc `Loi_Moi` | Ghi_Loi |
| Ghi_Loi | googleSheets | appendOrUpdate Loi_Van_Hanh; GSheets_TTQT; thử lại 3 | Tu_Form_KQ |
| Tu_Form_KQ | if | đọc `Form_Bao_Loi` | Tom_Tat_Form |
| Tom_Tat_Form | code | `nodes/WF-E/Tom_Tat_Form.js` (10 dòng); đọc `Gom_Loi` | Trang_Ket_Qua |
| Trang_Ket_Qua | form |  |  |

## WF-H_Theo_Doi_Hoan_Chinh (`pJY9TK6OO25FYA9I`, 22 node)

TTQT (tu_hoc_tu_dong B3): theo dõi thư mục Hoàn chỉnh, phân biệt Điểm dừng 1 (PL→WF-C2), Điểm dừng 2 (BC→WF-C3) và Mốc đủ bộ 3 (PL+BC+QĐ→nhánh tự học B4), hỗ trợ QĐ PDF ký số (Q3B), chống lặp bo3_key.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Lich_30_Phut | scheduleTrigger | lịch [{"field":"minutes","minutesInterval":30}] | Doc_Config |
| Chay_Tay | manualTrigger |  | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Lap_Tim_Thu_Muc |
| Lap_Tim_Thu_Muc | code | `nodes/WF-H/Lap_Tim_Thu_Muc.js` (19 dòng); đọc `Doc_Config` | Tim_Thu_Muc |
| Tim_Thu_Muc | googleDrive | fileFolder.search; đọc `Lap_Tim_Thu_Muc`; GDrive_TTQT; thử lại 3 | Lap_Tim_File |
| Lap_Tim_File | code | `nodes/WF-H/Lap_Tim_File.js` (14 dòng); đọc `Lap_Tim_Thu_Muc` | Tim_File |
| Tim_File | googleDrive | fileFolder.search; đọc `Lap_Tim_File`; GDrive_TTQT; thử lại 3 | Doc_Run_Log |
| Doc_Run_Log | googleSheets | read Run_Log; GSheets_TTQT; thử lại 3 | Doc_Xuat_Tu_Dong |
| Doc_Xuat_Tu_Dong | googleSheets | read Xuat_Tu_Dong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chon_File |
| Chon_File | code | `nodes/WF-H/Chon_File.js` (113 dòng); đọc `Lap_Tim_Thu_Muc`, `Doc_Run_Log`, `Tim_File` | Tai_File |
| Tai_File | googleDrive | file.download; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chia_Viec |
| Chia_Viec | code | `nodes/WF-H/Chia_Viec.js` (407 dòng); đọc `Chon_File`, `Lap_Tim_Thu_Muc`, `Doc_Run_Log`, `Doc_Xuat_Tu_Dong`, `Tim_File` | Tao_Log_Truoc |
| Tao_Log_Truoc | code | `nodes/WF-H/Tao_Log_Truoc.js` (26 dòng) | Ghi_Log_Truoc |
| Ghi_Log_Truoc | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Viec_C2, Viec_C3, Viec_Hoc |
| Viec_C2 | code | `nodes/WF-H/Viec_C2.js` (4 dòng); đọc `Chia_Viec` | Goi_WF_C2 |
| Viec_C3 | code | `nodes/WF-H/Viec_C3.js` (4 dòng); đọc `Chia_Viec` | Goi_WF_C3 |
| Viec_Hoc | code | `nodes/WF-H/Viec_Hoc.js` (19 dòng); đọc `Chia_Viec` | Goi_WF_Hoc |
| Goi_WF_C2 | executeWorkflow | gọi WF-C2_Xuat_Bao_Cao; onError continueRegularOutput | Tao_Run_Log |
| Goi_WF_C3 | executeWorkflow | gọi WF-C3_Xuat_Quyet_Dinh; onError continueRegularOutput | Tao_Run_Log |
| Goi_WF_Hoc | code | `nodes/WF-H/Goi_WF_Hoc.js` (17 dòng); onError continueRegularOutput | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/WF-H/Tao_Run_Log.js` (28 dòng) | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; onError continueRegularOutput; thử lại 3 |  |

## WF-Hoc_Tu_Dong (`WFHocTuDongTTQT1`, 48 node)

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Tu_WF_H | executeWorkflowTrigger | vào:  | Nhan_Payload |
| Chay_Tay | manualTrigger |  | Nhan_Payload |
| Nhan_Payload | code | `nodes/WF-Hoc/Nhan_Payload.js` (48 dòng); đọc `Tu_WF_H` | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Run_Log |
| Doc_Run_Log | googleSheets | read Run_Log; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_De_Xuat |
| Doc_De_Xuat | googleSheets | read De_Xuat_Quy_Tac; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Tu_Choi |
| Doc_Tu_Choi | googleSheets | read Tu_Choi_Quy_Tac; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chot_Quyen_Hoc |
| Chot_Quyen_Hoc | code | `nodes/WF-Hoc/Chot_Quyen_Hoc.js` (212 dòng); đọc `Nhan_Payload`, `Tu_WF_H`, `Chay_Tay` | Chia_Tung_Bo |
| Chia_Tung_Bo | splitInBatches |  | 0: Gom_Ket_Qua_Hoc · 1: Co_Cong_Khoa_Noi_Bo |
| Co_Cong_Khoa_Noi_Bo | if |  | 0: Yeu_Cau_Khoa_Hoc · 1: Ket_Thuc_Hoc |
| Co_Quyen_Hoc | if |  | 0: Da_Co_Batch_Retry · 1: Ket_Thuc_Hoc |
| Yeu_Cau_Khoa_Hoc | httpRequest | POST ={{ $json.hoc_lock_url.replace(/\/+$/, "") + "/hoc/claim" }}; TTQT_HOC_LOCK; onError continueRegularOutput | Xac_Nhan_Khoa_Hoc |
| Da_Co_Batch_Retry | if |  | 0: Chuan_Hoa_De_Xuat · 1: Doc_Meta_Hoan_Chinh |
| Gom_Ket_Qua_Hoc | code | `nodes/WF-Hoc/Gom_Ket_Qua_Hoc.js` (91 dòng); đọc `Ket_Thuc_Hoc`, `Chot_Quyen_Hoc` |  |
| Xac_Nhan_Khoa_Hoc | code | `nodes/WF-Hoc/Xac_Nhan_Khoa_Hoc.js` (66 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc` | Co_Quyen_Hoc |
| Doc_Meta_Hoan_Chinh | googleDrive | fileFolder.search; GDrive_TTQT; onError continueRegularOutput | Tim_Ban_He_Thong |
| Tim_Ban_He_Thong | googleDrive | fileFolder.search; đọc `Chia_Tung_Bo`; GDrive_TTQT; onError continueRegularOutput | Kiem_Phien_Ban |
| Kiem_Phien_Ban | code | `nodes/WF-Hoc/Kiem_Phien_Ban.js` (123 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc` | Phien_Ban_Hop_Le |
| Phien_Ban_Hop_Le | if |  | 0: Khong_Phai_Pdf_Tin_Hieu · 1: Ket_Thuc_Hoc |
| Khong_Phai_Pdf_Tin_Hieu | if |  | 0: Tai_File · 1: Ghep_File_Doi_Chieu |
| Tai_File | googleDrive | download; GDrive_TTQT; onError continueRegularOutput | Ghep_File_Doi_Chieu |
| Ghep_File_Doi_Chieu | merge |  | Doi_Chieu |
| Doi_Chieu | code | `nodes/WF-Hoc/Doi_Chieu.js` (363 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc` | Tai_File_Hop_Le |
| Tai_File_Hop_Le | if |  | 0: Tim_Thu_Muc_Hoc_Tam, Gom_Sai_Lech · 1: Ket_Thuc_Hoc |
| Tim_Thu_Muc_Hoc_Tam | googleDrive | fileFolder.search; đọc `Chia_Tung_Bo`; GDrive_TTQT | Co_Thu_Muc_Hoc_Tam |
| Gom_Sai_Lech | code | `nodes/WF-Hoc/Gom_Sai_Lech.js` (146 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc`, `Doc_Config`, `Doc_Tu_Choi` | Co_Sai_Lech |
| Co_Thu_Muc_Hoc_Tam | if |  | 0: Tao_File_Tam · 1: Tao_Thu_Muc_Hoc_Tam |
| Co_Sai_Lech | if |  | 0: Phan_Tich_Quy_Tac_Free · 1: Ket_Thuc_Hoc |
| Tao_Thu_Muc_Hoc_Tam | googleDrive | folder.create; đọc `Chia_Tung_Bo`; GDrive_TTQT | Tao_File_Tam |
| Phan_Tich_Quy_Tac_Free | googleGemini | prompt `nodes/WF-Hoc/Phan_Tich_Quy_Tac_Free.txt`; .; đọc `Chia_Tung_Bo`, `Gom_Sai_Lech`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Ket_Qua_AI |
| Tao_File_Tam | code | `nodes/WF-Hoc/Tao_File_Tam.js` (48 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc`, `Doi_Chieu` | Luu_File_Tam |
| Kiem_Ket_Qua_AI | code | `nodes/WF-Hoc/Kiem_Ket_Qua_AI.js` (84 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc`, `Gom_Sai_Lech` | Re_Ket_Qua_AI |
| Luu_File_Tam | googleDrive | upload; đọc `Chia_Tung_Bo`; GDrive_TTQT |  |
| Re_Ket_Qua_AI | if |  | 0: Chuan_Hoa_De_Xuat · 1: La_Cho_429 |
| Chuan_Hoa_De_Xuat | code | `nodes/WF-Hoc/Chuan_Hoa_De_Xuat.js` (291 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc`, `Doc_Config`, `Doc_Tu_Choi`, `Doc_De_Xuat` | Gia_Han_Khoa_Hoc |
| La_Cho_429 | if |  | 0: Cho_429 · 1: Ket_Thuc_Hoc |
| Gia_Han_Khoa_Hoc | httpRequest | POST ={{ $("Chia_Tung_Bo").first().json.hoc_lock_url.replace(/\/…; đọc `Chia_Tung_Bo`, `Xac_Nhan_Khoa_Hoc`; TTQT_HOC_LOCK; onError continueRegularOutput | Kiem_Gia_Han_Khoa |
| Kiem_Gia_Han_Khoa | code | `nodes/WF-Hoc/Kiem_Gia_Han_Khoa.js` (64 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc`, `Chuan_Hoa_De_Xuat` | Co_Quyen_Ghi_Hoc |
| Co_Dong_Can_Ghi | if |  | 0: Ghi_Checkpoint_Batch · 1: Ket_Thuc_Hoc |
| Cho_429 | wait | chờ 90 | Phan_Tich_Quy_Tac_Free |
| Co_Quyen_Ghi_Hoc | if |  | 0: Co_Dong_Can_Ghi · 1: Ket_Thuc_Hoc |
| Ghi_Checkpoint_Batch | googleSheets | append Run_Log; đọc `Chia_Tung_Bo`; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chuan_Bi_Ghi_De_Xuat |
| Chuan_Bi_Ghi_De_Xuat | code | `nodes/WF-Hoc/Chuan_Bi_Ghi_De_Xuat.js` (35 dòng); đọc `Chuan_Hoa_De_Xuat` | Ghi_De_Xuat |
| Ghi_De_Xuat | googleSheets | appendOrUpdate De_Xuat_Quy_Tac; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Ket_Thuc_Hoc |
| Ket_Thuc_Hoc | code | `nodes/WF-Hoc/Ket_Thuc_Hoc.js` (82 dòng); đọc `Chia_Tung_Bo`, `Chot_Quyen_Hoc`, `Chuan_Hoa_De_Xuat` | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Co_Tra_Khoa_Hoc |
| Co_Tra_Khoa_Hoc | if | đọc `Xac_Nhan_Khoa_Hoc`, `Ket_Thuc_Hoc` | 0: Tra_Khoa_Hoc · 1: Chia_Tung_Bo |
| Tra_Khoa_Hoc | httpRequest | POST ={{ $("Chia_Tung_Bo").first().json.hoc_lock_url.replace(/\/…; đọc `Chia_Tung_Bo`, `Xac_Nhan_Khoa_Hoc`, `Ket_Thuc_Hoc`; TTQT_HOC_LOCK; onError continueRegularOutput | Chia_Tung_Bo |

## WF-LT_Luu_Tru (`viVwayrH5AaEVMsJ`, 75 node)

Lưu trữ kết quả một hồ sơ đã có QĐ phê duyệt (phụ lục, báo cáo, QĐ chốt + file đối chiếu) vào Luu_Tru/<tên dự án>, rồi xóa dữ liệu hồ sơ khỏi TTQT_BoNho và file đầu vào Ho_So (kế hoạch luu_tru_du_lieu B3)

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Xac_Nhan | formTrigger | form "Lưu trữ hồ sơ đã có quyết định phê duyệt quyết to…" webhookId f5baad69-0953-4bb0-be75-ae7368b34b9a | Doc_Config |
| Lich_Nhat_Ky | scheduleTrigger | lịch [{"field":"days","daysInterval":1,"triggerAtHour"… | Cau_Hinh_Log |
| Cau_Hinh_Log | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Log_Nguon |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Kiem_Xac_Nhan |
| Log_Nguon | googleSheets | read Run_Log; GSheets_TTQT; thử lại 3 | Chon_Nam_Log |
| Kiem_Xac_Nhan | code | `nodes/WF-LT/Kiem_Xac_Nhan.js` (20 dòng); đọc `Form_Xac_Nhan`, `Doc_Config` | Tim_Ban_He_Thong |
| Chon_Nam_Log | code | `nodes/WF-LT/Chon_Nam_Log.js` (16 dòng); đọc `Cau_Hinh_Log`, `Log_Nguon` | Log_Da_Luu |
| Tim_Ban_He_Thong | googleDrive | fileFolder.search; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Lap_Tim_Chot |
| Lay_Lan_Xu_Ly | httpRequest | POST http://web:8091/lan; đọc `Kiem_Xac_Nhan` | Xac_Nhan_Lan |
| Log_Da_Luu | googleSheets | read Run_Log; đọc `Chon_Nam_Log`; GSheets_TTQT; thử lại 3 | Loc_Log_Thieu |
| Lap_Tim_Chot | code | `nodes/WF-LT/Lap_Tim_Chot.js` (21 dòng); đọc `Kiem_Xac_Nhan` | Tim_Ban_Chot |
| Xac_Nhan_Lan | code | `nodes/WF-LT/Xac_Nhan_Lan.js` (7 dòng); đọc `Kiem_Luu`, `Doc_Config`, `Lap_File_Luu` | Ghi_Danh_Muc |
| Loc_Log_Thieu | code | `nodes/WF-LT/Loc_Log_Thieu.js` (13 dòng); đọc `Chon_Nam_Log` | Can_Chep_Log |
| Tim_Ban_Chot | googleDrive | fileFolder.search; đọc `Lap_Tim_Chot`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Ung_Vien |
| Ghi_Danh_Muc | googleSheets | appendOrUpdate Danh_Muc; đọc `Doc_Config`; GSheets_TTQT; thử lại 3 | Doc_Danh_Muc |
| Can_Chep_Log | if |  | 0: Chep_Log_Nam · 1: Doc_Lai_Log_Nam |
| Chon_Ung_Vien | code | `nodes/WF-LT/Chon_Ung_Vien.js` (18 dòng); đọc `Kiem_Xac_Nhan`, `Lap_Tim_Chot` | Tai_File |
| Chep_Log_Nam | googleSheets | append Run_Log; đọc `Chon_Nam_Log`; GSheets_TTQT | Doc_Lai_Log_Nam |
| Doc_Danh_Muc | googleSheets | read Danh_Muc; đọc `Doc_Config`, `Xac_Nhan_Lan`; GSheets_TTQT; thử lại 3 | Kiem_Danh_Muc |
| Tai_File | googleDrive | file.download; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Ban_Chot |
| Doc_Lai_Log_Nam | googleSheets | read Run_Log; đọc `Chon_Nam_Log`; GSheets_TTQT; thử lại 3 | Kiem_Log_Nam |
| Chon_Ban_Chot | code | `nodes/WF-LT/Chon_Ban_Chot.js` (75 dòng); đọc `Kiem_Xac_Nhan`, `Lap_Tim_Chot` | Du_File |
| Kiem_Danh_Muc | code | `nodes/WF-LT/Kiem_Danh_Muc.js` (5 dòng); đọc `Xac_Nhan_Lan` | Lap_Tab_Xoa |
| Kiem_Log_Nam | code | `nodes/WF-LT/Kiem_Log_Nam.js` (14 dòng); đọc `Chon_Nam_Log` | Bao_Cao_Luu_Log |
| Du_File | if |  | 0: Doi_Chieu · 1: Bao_Dung |
| Dong_Lan_Xu_Ly | httpRequest | POST http://web:8091/dong; đọc `Kiem_Xac_Nhan`, `Lay_Lan_Xu_Ly` |  |
| Bao_Cao_Luu_Log | code | `nodes/WF-LT/Bao_Cao_Luu_Log.js` (5 dòng); đọc `Loc_Log_Thieu` | Ghi_Bao_Cao_Log |
| Doi_Chieu | code | `nodes/WF-LT/Doi_Chieu.js` (337 dòng) | Doc_TTDA_Tho |
| Ghi_Bao_Cao_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Doc_TTDA_Tho | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; thử lại 3 | Doc_Findings |
| Doc_Findings | googleSheets | read Findings; GSheets_TTQT; thử lại 3 | Doc_Review_Flags |
| Doc_Review_Flags | googleSheets | read Review_Flags; GSheets_TTQT; thử lại 3 | Doc_Loi_Van_Hanh |
| Doc_Loi_Van_Hanh | googleSheets | read Loi_Van_Hanh; GSheets_TTQT; thử lại 3 | Doc_Run_Log |
| Doc_Run_Log | googleSheets | read Run_Log; GSheets_TTQT; thử lại 3 | Doc_Xuat_Tu_Dong |
| Doc_Xuat_Tu_Dong | googleSheets | read Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | Doc_Raw_Chi_Phi_CDT |
| Doc_Raw_Chi_Phi_CDT | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Locked_Numbers |
| Lap_File_Luu | code | `nodes/WF-LT/Lap_File_Luu.js` (125 dòng); đọc `Kiem_Xac_Nhan`, `Doi_Chieu`, `Chon_Ban_Chot` | Lay_Cha_Ket_Qua |
| Doc_Locked_Numbers | googleSheets | read Locked_Numbers; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Lap_File_Luu |
| Lay_Cha_Ket_Qua | httpRequest | GET ={{ "https://www.googleapis.com/drive/v3/files/" + $("Kiem_…; đọc `Kiem_Xac_Nhan`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Tim_Luu_Tru |
| Tim_Luu_Tru | googleDrive | fileFolder.search; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Luu_Tru |
| Chon_Luu_Tru | code | `nodes/WF-LT/Chon_Luu_Tru.js` (8 dòng); đọc `Kiem_Xac_Nhan`, `Lay_Cha_Ket_Qua` | Co_Luu_Tru |
| Co_Luu_Tru | if |  | 0: Tim_Thu_Muc_Du_An · 1: Tao_Luu_Tru |
| Tao_Luu_Tru | googleDrive | folder.create; GDrive_TTQT | Tim_Thu_Muc_Du_An |
| Tim_Thu_Muc_Du_An | googleDrive | fileFolder.search; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Chon_Thu_Muc |
| Chon_Thu_Muc | code | `nodes/WF-LT/Chon_Thu_Muc.js` (11 dòng); đọc `Kiem_Xac_Nhan`, `Lap_File_Luu`, `Tao_Luu_Tru`, `Chon_Luu_Tru` | Can_Tao_Thu_Muc |
| Can_Tao_Thu_Muc | if |  | 0: Tao_Thu_Muc · 1: Lap_Chep |
| Tao_Thu_Muc | googleDrive | folder.create; GDrive_TTQT | Lap_Chep |
| Lap_Chep | code | `nodes/WF-LT/Lap_Chep.js` (8 dòng); đọc `Kiem_Xac_Nhan`, `Chon_Ban_Chot` | Chep_File |
| Chep_File | googleDrive | file.copy; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Lap_Tai_Len |
| Lap_Tai_Len | code | `nodes/WF-LT/Lap_Tai_Len.js` (3 dòng); đọc `Lap_File_Luu`, `Lap_Chep` | Tai_Len_Doi_Chieu |
| Tai_Len_Doi_Chieu | googleDrive | file.upload; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Liet_Ke_Luu |
| Liet_Ke_Luu | googleDrive | fileFolder.download; đọc `Lap_Chep`; GDrive_TTQT; thử lại 3 | Kiem_Luu |
| Kiem_Luu | code | `nodes/WF-LT/Kiem_Luu.js` (13 dòng); đọc `Lap_Chep`, `Lap_Tai_Len`, `Chep_File`, `Tai_Len_Doi_Chieu`, `Kiem_Xac_Nhan` | Luu_Dat |
| Luu_Dat | if |  | 0: Lay_Lan_Xu_Ly · 1: Bao_Dung |
| Lap_Tab_Xoa | code | `nodes/WF-LT/Lap_Tab_Xoa.js` (5 dòng); đọc `Kiem_Xac_Nhan` | Loop_Tab |
| Bao_Dung | code | `nodes/WF-LT/Bao_Dung.js` (3 dòng); đọc `Kiem_Xac_Nhan` | Ghi_Log_Dung |
| Loop_Tab | splitInBatches |  | 0: Tong_Ket · 1: Nghi_Giua_Tab |
| Ghi_Log_Dung | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Tong_Ket | code | `nodes/WF-LT/Tong_Ket.js` (13 dòng); đọc `Tinh_Dong_Xoa`, `Kiem_Xac_Nhan`, `Lap_Chep`, `Chon_Thu_Muc`, `Chon_Ban_Chot` | Liet_Ke_Ho_So |
| Nghi_Giua_Tab | wait | chờ  | Doc_Tab |
| Liet_Ke_Ho_So | googleDrive | fileFolder.download; GDrive_TTQT; thử lại 3 | Loc_File_Xoa |
| Doc_Tab | googleSheets | read ={{ $json.tab }}; GSheets_TTQT; onError continueRegularOutput; thử lại 5 | Tinh_Dong_Xoa |
| Loc_File_Xoa | code | `nodes/WF-LT/Loc_File_Xoa.js` (8 dòng); đọc `Tong_Ket` | Co_File_Xoa |
| Tinh_Dong_Xoa | code | `nodes/WF-LT/Tinh_Dong_Xoa.js` (14 dòng); đọc `Loop_Tab` | Het_Tab |
| Co_File_Xoa | if |  | 0: Xoa_File · 1: Tao_Run_Log |
| Het_Tab | if |  | 0: Lam_Trong_Tab · 1: Co_Dong_Xoa |
| Xoa_File | googleDrive | deleteFile; GDrive_TTQT | Tao_Run_Log |
| Lam_Trong_Tab | googleSheets | clear ={{ $json.tab }}; GSheets_TTQT; thử lại 3 | Loop_Tab |
| Co_Dong_Xoa | if |  | 0: Xoa_Dong · 1: Loop_Tab |
| Tao_Run_Log | code | `nodes/WF-LT/Tao_Run_Log.js` (13 dòng); đọc `Tong_Ket`, `Lap_File_Luu`, `Lap_Chep`, `Loc_File_Xoa`, `Xoa_File` | Ghi_Run_Log |
| Xoa_Dong | googleSheets | delete ={{ $json.tab }}; GSheets_TTQT | Loop_Tab |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Dong_Bo_Nhat_Ky_Hoc |
| Dong_Bo_Nhat_Ky_Hoc | code | `nodes/WF-LT/Dong_Bo_Nhat_Ky_Hoc.js` (42 dòng); đọc `Lap_File_Luu`, `Xac_Nhan_Lan` | Co_Dong_Bo_Hoc |
| Co_Dong_Bo_Hoc | if |  | 0: Ghi_Nhat_Ky_Hoc · 1: Dong_Lan_Xu_Ly |
| Ghi_Nhat_Ky_Hoc | googleSheets | appendOrUpdate Nhat_Ky_Hoc; đọc `Doc_Config`; GSheets_TTQT; thử lại 3 | Dong_Lan_Xu_Ly |

## WF-L_Nap_Phap_Luat (`Z0IdUlqh5fdnUrg8`, 7 node)

TTQT: nạp văn bản trong thư mục Phap_Luat (docx/txt), tách theo Điều và Mẫu biểu, ghi tab Legal_Store. Chạy tay khi có văn bản mới.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Chay_Tay | manualTrigger |  | Liet_Ke_Thu_Muc_Con |
| Liet_Ke_Thu_Muc_Con | googleDrive | fileFolder.download; GDrive_TTQT | Liet_Ke_File |
| Liet_Ke_File | googleDrive | fileFolder.download; GDrive_TTQT | Tai_File |
| Tai_File | googleDrive | download; GDrive_TTQT | Doc_TXT |
| Doc_TXT | googleGemini | prompt `nodes/WF-L/Doc_TXT.txt`; document.; Gemini_TTQT_Free | Tach_Theo_Dieu |
| Tach_Theo_Dieu | code | `nodes/WF-L/Tach_Theo_Dieu.js` (38 dòng); đọc `Tai_File` | Ghi_Legal_Store |
| Ghi_Legal_Store | googleSheets | append Legal_Store; GSheets_TTQT |  |

## WF-R_Ra_Soat_Y_Kien (`jTKQftoUX2oBAd50`, 67 node)

TTQT: rà soát nhanh bằng AI các dòng Findings có ý kiến chuyên viên mới (cột y_kien_cv): chỉ gom dữ liệu đã bóc liên quan và mở 1 file gốc liên quan; ghi kết quả vào ai_ra_soat, ai_da_ra, ai_luc; ghi Run_Log.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Lich_Moi_Phut | scheduleTrigger | lịch [{"field":"minutes","minutesInterval":5}] | Doc_Findings_Nhanh |
| Doc_Findings_Nhanh | googleSheets | read Findings; GSheets_TTQT; thử lại 3 | Lay_Gio_File |
| Form_Nhap_Tay | formTrigger | form "Rà soát nhanh ý kiến chuyên viên trên Findings" webhookId f28aeb79-5099-4564-8003-1907cf81bdec | Form_Nhap_Ma |
| Kiem_Moi | code | `nodes/WF-R/Kiem_Moi.js` (17 dòng); đọc `Lay_Gio_File`, `Doc_Findings_Nhanh` | Ghi_Danh_Dau |
| Form_Nhap_Ma | code | `nodes/WF-R/Form_Nhap_Ma.js` (5 dòng); đọc `Kiem_Moi` | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Findings |
| Doc_Findings | googleSheets | read Findings; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Raw |
| Lay_Gio_File | httpRequest | GET https://www.googleapis.com/drive/v3/files/1Htk_KZfZyaXvKmpX…; GDrive_TTQT; onError continueRegularOutput | Kiem_Status |
| Doc_Raw | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_TTDA |
| Kiem_Status | code | `nodes/WF-R/Kiem_Status.js` (7 dòng); đọc `Doc_Findings_Nhanh` | Co_Doi_Status |
| Doc_TTDA | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Exact |
| Co_Doi_Status | if |  | 0: Ghi_Status · 1: Kiem_Moi, Kiem_Xuat |
| Doc_Exact | googleSheets | read Exact_Store; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Gom_Ngu_Canh |
| Ghi_Status | googleSheets | appendOrUpdate Findings; GSheets_TTQT; thử lại 3 |  |
| Kiem_Xuat | code | `nodes/WF-R/Kiem_Xuat.js` (39 dòng); đọc `Lay_Gio_File`, `Doc_Findings_Nhanh` | Nguon_Xuat |
| Nguon_Xuat | httpRequest | GET ={{ 'https://sheets.googleapis.com/v4/spreadsheets/' + enco…; đọc `Doc_Findings_Nhanh`; GSheets_TTQT; thử lại 3 | Dau_Nguon_Xuat |
| Gom_Ngu_Canh | code | `nodes/WF-R/Gom_Ngu_Canh.js` (114 dòng); đọc `Form_Nhap_Ma`, `Doc_Config` | Co_Viec |
| Ghi_Danh_Dau | googleSheets | appendOrUpdate Findings; GSheets_TTQT; thử lại 3 | Form_Nhap_Ma |
| Doc_Xuat_Tu_Dong | googleSheets | read Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | Quyet_Xuat |
| Dau_Nguon_Xuat | code | `nodes/WF-R/Dau_Nguon_Xuat.js` (27 dòng); đọc `Kiem_Xuat` | Doc_Xuat_Tu_Dong |
| Co_Viec | if |  | 0: Loop_Y_Kien · 1: Log_Rong |
| Quyet_Xuat | code | `nodes/WF-R/Quyet_Xuat.js` (25 dòng); đọc `Dau_Nguon_Xuat` | Ghi_Xuat_Tu_Dong |
| Loop_Y_Kien | splitInBatches |  | 0: Tong_Ket · 1: Lay_Viec |
| Log_Rong | code | `nodes/WF-R/Log_Rong.js` (5 dòng); đọc `Form_Nhap_Ma` | Ghi_Run_Log |
| Ghi_Xuat_Tu_Dong | googleSheets | appendOrUpdate Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | Goi_WF_C1 |
| Tong_Ket | code | `nodes/WF-R/Tong_Ket.js` (11 dòng); đọc `Doc_Tra_Loi`, `Gom_Ngu_Canh` | Ghi_Run_Log, Tach_Raw |
| Lay_Viec | code | `nodes/WF-R/Lay_Viec.js` (3 dòng) | Tim_File |
| Goi_WF_C1 | executeWorkflow | gọi WF-C1_Xuat_Phu_Luc; đọc `Quyet_Xuat`; onError continueRegularOutput |  |
| Tach_Raw | code | `nodes/WF-R/Tach_Raw.js` (5 dòng); đọc `Doc_Tra_Loi` | Co_Raw |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 |  |
| Tim_File | googleDrive | fileFolder.search; GDrive_TTQT; onError continueRegularOutput | Chon_File |
| Co_Raw | if |  | 0: Ghi_Raw · 1: Lay_TT |
| Chon_File | code | `nodes/WF-R/Chon_File.js` (13 dòng); đọc `Lay_Viec` | Co_File_Goc |
| Ghi_Raw | googleSheets | update Raw_Chi_Phi_CDT; GSheets_TTQT; thử lại 3 | Lay_TT |
| Co_File_Goc | if |  | 0: Tai_File · 1: Gemini_Text_Free |
| Lay_TT | code | `nodes/WF-R/Lay_TT.js` (5 dòng); đọc `Doc_Tra_Loi` | Co_TT |
| Tai_File | googleDrive | file.download; GDrive_TTQT; onError continueRegularOutput | Gemini_Doc_Free |
| Co_TT | if |  | 0: Ghi_TTDA · 1: Goi_B_Prep |
| Gemini_Doc_Free | googleGemini | document.analyze; đọc `Chon_File`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_Doc |
| Gemini_Text_Free | googleGemini | text.message; đọc `Chon_File`; Gemini_TTQT_Free; onError continueRegularOutput | Kiem_Free_Text |
| Gemini_Doc | googleGemini | document.analyze; đọc `Chon_File`; Gemini_TTQT; onError continueRegularOutput | Doc_Tra_Loi |
| Gemini_Text | googleGemini | text.message; đọc `Chon_File`; Gemini_TTQT; onError continueRegularOutput | Doc_Tra_Loi |
| Ghi_TTDA | googleSheets | appendOrUpdate Thong_Tin_Du_An; GSheets_TTQT; thử lại 3 | Goi_B_Prep |
| Kiem_Free_Doc | code | `nodes/WF-R/Kiem_Free_Doc.js` (31 dòng); đọc `Tai_File` | Free_Loi_Doc |
| Kiem_Free_Text | code | `nodes/WF-R/Kiem_Free_Text.js` (31 dòng); đọc `Co_File_Goc` | Free_Loi_Text |
| Doc_Tra_Loi | code | `nodes/WF-R/Doc_Tra_Loi.js` (105 dòng); đọc `Chon_File` | Ghi_Ket_Qua |
| Goi_B_Prep | code | `nodes/WF-R/Goi_B_Prep.js` (3 dòng); đọc `Gom_Ngu_Canh` | Goi_WF_B |
| Free_Loi_Doc | if |  | 0: Xin_Luot_Doc · 1: Can_Cho_Free_Doc |
| Free_Loi_Text | if |  | 0: Xin_Luot_Text · 1: Can_Cho_Free_Text |
| Ghi_Ket_Qua | googleSheets | appendOrUpdate Findings; GSheets_TTQT; thử lại 3 | Loop_Y_Kien |
| Cho_Free_Doc | wait | chờ ={{ $json._cho_giay }} | Doc_Findings_Sau_Cho_Doc |
| Cho_Free_Text | wait | chờ ={{ $json._cho_giay }} | Doc_Findings_Sau_Cho_Text |
| Xin_Luot_Doc | httpRequest | POST http://web:8091/cap; đọc `Form_Nhap_Ma`; onError continueRegularOutput | Lay_Lai_Doc |
| Xin_Luot_Text | httpRequest | POST http://web:8091/cap; đọc `Form_Nhap_Ma`; onError continueRegularOutput | Lay_Lai_Text |
| Doc_Findings_Sau_Cho_Doc | googleSheets | read Findings; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Raw_Sau_Cho_Doc |
| Doc_Findings_Sau_Cho_Text | googleSheets | read Findings; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Raw_Sau_Cho_Text |
| Goi_WF_B | executeWorkflow | gọi WF-B_Quy_Tac_Doi_Chieu; onError continueRegularOutput |  |
| Can_Cho_Free_Doc | if |  | 0: Xin_Luot_Doc · 1: Doc_Tra_Loi |
| Can_Cho_Free_Text | if |  | 0: Xin_Luot_Text · 1: Doc_Tra_Loi |
| Lay_Lai_Doc | code | `nodes/WF-R/Lay_Lai_Doc.js` (8 dòng); đọc `Can_Cho_Free_Doc` | Free_Loi_Duyet_Doc |
| Lay_Lai_Text | code | `nodes/WF-R/Lay_Lai_Text.js` (8 dòng); đọc `Can_Cho_Free_Text` | Free_Loi_Duyet_Text |
| Doc_Raw_Sau_Cho_Doc | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Xac_Minh_Sau_Cho_Doc |
| Doc_Raw_Sau_Cho_Text | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Xac_Minh_Sau_Cho_Text |
| Free_Loi_Duyet_Doc | if |  | 0: Gemini_Doc · 1: Cho_Free_Doc |
| Free_Loi_Duyet_Text | if |  | 0: Gemini_Text · 1: Cho_Free_Text |
| Xac_Minh_Sau_Cho_Doc | code | `nodes/WF-R/Xac_Minh_Sau_Cho_Doc.js` (13 dòng); đọc `Chon_File`, `Doc_Findings_Sau_Cho_Doc`, `Doc_Findings`, `Doc_Raw`, `Cho_Free_Doc` | Gemini_Doc_Free |
| Xac_Minh_Sau_Cho_Text | code | `nodes/WF-R/Xac_Minh_Sau_Cho_Text.js` (13 dòng); đọc `Chon_File`, `Doc_Findings_Sau_Cho_Text`, `Doc_Findings`, `Doc_Raw`, `Cho_Free_Text` | Gemini_Text_Free |

## WF-U_Cap_Nhat_Ho_So (`zftfENiKknSvjcwD`, 56 node)

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Cap_Nhat | formTrigger | form "Cập nhật hồ sơ: chủ đầu tư nộp lại tờ trình, mẫu …" webhookId 628f8cac-4fd6-4f2a-9d90-b16018a5faa1 | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Gop_Config |
| Gop_Config | code | `nodes/WF-U/Gop_Config.js` (9 dòng); đọc `Form_Cap_Nhat` | Liet_Ke_Goc |
| Liet_Ke_Goc | httpRequest | GET https://www.googleapis.com/drive/v3/files; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Tim_Thu_Muc |
| Tim_Thu_Muc | code | `nodes/WF-U/Tim_Thu_Muc.js` (12 dòng); đọc `Gop_Config` | Liet_Ke_Cap_Nhat |
| Liet_Ke_Cap_Nhat | httpRequest | GET https://www.googleapis.com/drive/v3/files; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Doc_Exact_Truoc |
| Doc_Exact_Truoc | googleSheets | read Exact_Store; GSheets_TTQT; thử lại 5 | Chon_File_Moi |
| Chon_File_Moi | code | `nodes/WF-U/Chon_File_Moi.js` (24 dòng); đọc `Tim_Thu_Muc`, `Liet_Ke_Cap_Nhat`, `Doc_Exact_Truoc` | Co_File_Moi |
| Co_File_Moi | if |  | 0: Can_Doc · 1: Trang_Khong_Co |
| Can_Doc | if |  | 0: Tach_Viec · 1: Tong_Doc |
| Trang_Khong_Co | form |  |  |
| Tach_Viec | code | `nodes/WF-U/Tach_Viec.js` (4 dòng); đọc `Chon_File_Moi` | Loop_File |
| Loop_File | splitInBatches |  | 0: Tong_Doc · 1: Goi_SW_File |
| Goi_SW_File | executeWorkflow | gọi SW-File_Boc_Tach; onError continueRegularOutput | Kiem_Ket_Qua |
| Tong_Doc | code | `nodes/WF-U/Tong_Doc.js` (10 dòng); đọc `Kiem_Ket_Qua` | Doc_Loi |
| Kiem_Ket_Qua | code | `nodes/WF-U/Kiem_Ket_Qua.js` (8 dòng); đọc `Loop_File`, `Gop_Config` | Cho_File_Ke |
| Doc_Loi | if |  | 0: Trang_Loi_Doc · 1: Nghi_Truoc_Doc |
| Cho_File_Ke | wait | chờ ={{ $json.cho_giay }} | Loop_File |
| Nghi_Truoc_Doc | wait | chờ 30 | Doc_Exact_Moi |
| Trang_Loi_Doc | form |  |  |
| Doc_Exact_Moi | googleSheets | read Exact_Store; GSheets_TTQT; thử lại 5 | Doc_Raw |
| Doc_Raw | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; thử lại 5 | Lap_Ke_Hoach |
| Lap_Ke_Hoach | code | `nodes/WF-U/Lap_Ke_Hoach.js` (179 dòng); đọc `Gop_Config`, `Chon_File_Moi`, `Doc_Exact_Moi`, `Doc_Raw` | Trang_Xac_Nhan |
| Trang_Xac_Nhan | form |  | Dong_Y |
| Dong_Y | if |  | 0: Lay_Raw · 1: Trang_Huy |
| Lay_Raw | code | `nodes/WF-U/Lay_Raw.js` (15 dòng); đọc `Lap_Ke_Hoach` | Co_Raw |
| Trang_Huy | form |  |  |
| Co_Raw | if |  | 0: Ghi_Raw · 1: Ke_Hoach_Xoa |
| Ghi_Raw | googleSheets | update Raw_Chi_Phi_CDT; GSheets_TTQT; thử lại 5 | Ke_Hoach_Xoa |
| Ke_Hoach_Xoa | code | `nodes/WF-U/Ke_Hoach_Xoa.js` (6 dòng); đọc `Lap_Ke_Hoach` | Co_Xoa |
| Co_Xoa | if |  | 0: Loop_Tab · 1: Lay_Manh |
| Loop_Tab | splitInBatches |  | 0: Lay_Manh · 1: Nghi_Giua_Tab |
| Nghi_Giua_Tab | wait | chờ 5 | Doc_Tab |
| Lay_Manh | code | `nodes/WF-U/Lay_Manh.js` (5 dòng); đọc `Lap_Ke_Hoach` | Co_Manh |
| Doc_Tab | googleSheets | read ={{ $json.tab }}; GSheets_TTQT; thử lại 5 | Tinh_Dong_Xoa |
| Co_Manh | if |  | 0: Ghi_Exact_Store · 1: Lay_Co |
| Tinh_Dong_Xoa | code | `nodes/WF-U/Tinh_Dong_Xoa.js` (16 dòng); đọc `Loop_Tab` | Het_Tab |
| Ghi_Exact_Store | googleSheets | append Exact_Store; GSheets_TTQT; thử lại 5 | Lay_Co |
| Het_Tab | if |  | 0: Lam_Trong_Tab · 1: Co_Dong_Xoa |
| Lay_Co | code | `nodes/WF-U/Lay_Co.js` (6 dòng); đọc `Lap_Ke_Hoach`, `Chon_File_Moi` | Co_Co |
| Lam_Trong_Tab | googleSheets | clear ={{ $json.tab }}; GSheets_TTQT; thử lại 5 | Loop_Tab |
| Co_Dong_Xoa | if |  | 0: Xoa_Dong · 1: Loop_Tab |
| Co_Co | if |  | 0: Ghi_Review_Flags · 1: Can_Tao_Ban_Cu |
| Xoa_Dong | googleSheets | delete ={{ $json.tab }}; GSheets_TTQT; thử lại 5 | Loop_Tab |
| Ghi_Review_Flags | googleSheets | append Review_Flags; GSheets_TTQT; thử lại 5 | Can_Tao_Ban_Cu |
| Can_Tao_Ban_Cu | if | đọc `Tim_Thu_Muc` | 0: Tao_Ban_Cu · 1: Tim_File_Cu |
| Tao_Ban_Cu | httpRequest | POST https://www.googleapis.com/drive/v3/files; đọc `Tim_Thu_Muc`; GDrive_TTQT; thử lại 3 | Tim_File_Cu |
| Tim_File_Cu | code | `nodes/WF-U/Tim_File_Cu.js` (9 dòng); đọc `Lap_Ke_Hoach`, `Tao_Ban_Cu`, `Tim_Thu_Muc` | Tim_Tren_Drive |
| Tim_Tren_Drive | httpRequest | GET https://www.googleapis.com/drive/v3/files; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Lap_Chuyen_File |
| Lap_Chuyen_File | code | `nodes/WF-U/Lap_Chuyen_File.js` (21 dòng); đọc `Tim_File_Cu`, `Tim_Thu_Muc`, `Chon_File_Moi` | Chuyen_File |
| Chuyen_File | httpRequest | PATCH =https://www.googleapis.com/drive/v3/files/{{ $json.id }}; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/WF-U/Tao_Run_Log.js` (11 dòng); đọc `Lap_Ke_Hoach`, `Chuyen_File`, `Lap_Chuyen_File` | Ghi_Run_Log |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 5 | Cho_Truoc_WF_0 |
| Cho_Truoc_WF_0 | wait | chờ 30 | Goi_WF_0 |
| Goi_WF_0 | executeWorkflow | gọi WF-0_Chay_Tron_Goi; đọc `Lap_Ke_Hoach` | Trang_Xong |
| Trang_Xong | form | đọc `Lap_Ke_Hoach` |  |

## WF-W_Giao_Dien (`WFWGiaoDienTTQT1`, 71 node)

Cổng cho giao diện xử lý phát hiện (giao_dien/): đọc hồ sơ từ TTQT_BoNho, ghi quyết định của chuyên viên vào Findings (so giá trị cũ, không đè người vừa sửa) rồi gọi WF-B tính lại. Chỉ nhận yêu cầu có khóa khớp bản băm trong Kiem_Khoa.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Webhook_Giao_Dien | webhook |  | Bam_Khoa |
| Bam_Khoa | crypto |  | Kiem_Khoa |
| Kiem_Khoa | code | `nodes/WF-W/Kiem_Khoa.js` (17 dòng); đọc `Webhook_Giao_Dien` | Re_Viec |
| Re_Viec | switch |  | 0: Tra_Thu · 1: DS_Findings · 2: HS_Config · 3: Tai_File_Mau · 4: Ghi_Doc_Findings · 5: Tra_Loi · 6: TT_Loi · 7: DX_Doc_De_Xuat · 8: DX_Doc_Truoc_Quyet · 9: DX_Doc_Thu_Lai · 10: DX_Doc_Doi_Soat |
| Tra_Thu | respondToWebhook |  |  |
| DS_Findings | googleSheets | read Findings; GSheets_TTQT; thử lại 3 | DS_TTDA |
| HS_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | HS_TTDA |
| Tai_File_Mau | googleDrive | file.download; GDrive_TTQT; thử lại 3 | Doi_Base64 |
| Ghi_Doc_Findings | googleSheets | read Findings; GSheets_TTQT; thử lại 3 | So_Truoc_Ghi |
| DX_Doc_De_Xuat | googleSheets | read De_Xuat_Quy_Tac; GSheets_TTQT; thử lại 3 | Gop_De_Xuat |
| Tra_Loi | respondToWebhook |  |  |
| DX_Doc_Truoc_Quyet | googleSheets | read De_Xuat_Quy_Tac; GSheets_TTQT; thử lại 3 | Kiem_Quyet_De_Xuat |
| TT_Loi | googleSheets | read Loi_Van_Hanh; GSheets_TTQT; thử lại 3 | Gop_Tinh_Trang |
| DX_Doc_Thu_Lai | googleSheets | read De_Xuat_Quy_Tac; GSheets_TTQT; thử lại 3 | DX_Config_Thu_Lai |
| DX_Doc_Doi_Soat | googleSheets | read De_Xuat_Quy_Tac; GSheets_TTQT; thử lại 3 | DX_Config_Doi_Soat |
| DX_Config_Thu_Lai | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chuan_Bi_Thu_Lai_PR |
| DX_Config_Doi_Soat | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chuan_Bi_Doi_Soat_PR |
| DS_TTDA | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; thử lại 3 | DS_Locked |
| HS_TTDA | googleSheets | read Thong_Tin_Du_An; GSheets_TTQT; thử lại 3 | HS_Raw_CP |
| Doi_Base64 | code | `nodes/WF-W/Doi_Base64.js` (5 dòng) | Tra_File_Mau |
| So_Truoc_Ghi | code | `nodes/WF-W/So_Truoc_Ghi.js` (37 dòng); đọc `Webhook_Giao_Dien`, `Kiem_Khoa`, `Ghi_Doc_Findings` | Co_Dong_Ghi |
| Gop_Tinh_Trang | code | `nodes/WF-W/Gop_Tinh_Trang.js` (7 dòng); đọc `TT_Loi` | Tra_Tinh_Trang |
| Gop_De_Xuat | code | `nodes/WF-W/Gop_De_Xuat.js` (39 dòng); đọc `Webhook_Giao_Dien` | Tra_Loi |
| Kiem_Quyet_De_Xuat | code | `nodes/WF-W/Kiem_Quyet_De_Xuat.js` (93 dòng); đọc `Webhook_Giao_Dien` | Co_Ghi_Quyet_DX |
| Chuan_Bi_Thu_Lai_PR | code | `nodes/WF-W/Chuan_Bi_Thu_Lai_PR.js` (80 dòng); đọc `Webhook_Giao_Dien`, `DX_Doc_Thu_Lai`, `DX_Config_Thu_Lai` | Co_Thu_Lai_PR |
| Chuan_Bi_Doi_Soat_PR | code | `nodes/WF-W/Chuan_Bi_Doi_Soat_PR.js` (54 dòng); đọc `Webhook_Giao_Dien`, `DX_Doc_Doi_Soat`, `DX_Config_Doi_Soat` | Co_Doi_Soat_PR |
| DS_Locked | googleSheets | read Locked_Numbers; GSheets_TTQT; thử lại 3 | DS_Xuat |
| HS_Raw_CP | googleSheets | read Raw_Chi_Phi_CDT; GSheets_TTQT; thử lại 3 | HS_Nguon_Von |
| Tra_File_Mau | respondToWebhook |  |  |
| Co_Dong_Ghi | if |  | 0: Tach_Dong_Ghi · 1: Ket_Ghi |
| Tra_Tinh_Trang | respondToWebhook |  |  |
| Co_Ghi_Quyet_DX | if |  | 0: DX_Ghi_Quyet · 1: Tra_Loi |
| Co_Thu_Lai_PR | if |  | 0: Goi_GitHub_Dispatch_Thu_Lai · 1: Tra_Loi |
| Co_Doi_Soat_PR | if |  | 0: Tra_Cuu_PR_GitHub · 1: Tra_Loi |
| DS_Xuat | googleSheets | read Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | Gop_Danh_Sach |
| HS_Nguon_Von | googleSheets | read Nguon_Von; GSheets_TTQT; thử lại 3 | HS_Von_Theo_Nam |
| Tach_Dong_Ghi | code | `nodes/WF-W/Tach_Dong_Ghi.js` (3 dòng); đọc `So_Truoc_Ghi` | Ghi_Findings |
| DX_Ghi_Quyet | googleSheets | appendOrUpdate De_Xuat_Quy_Tac; GSheets_TTQT; thử lại 3 | La_Tu_Choi_DX |
| Goi_GitHub_Dispatch_Thu_Lai | httpRequest | POST ={{ $json.dispatch_url }}; GitHub_TTQT_PR; onError continueRegularOutput | Ket_Thu_Lai_PR |
| Tra_Cuu_PR_GitHub | httpRequest | GET ={{ $json.pulls_url }}; GitHub_TTQT_PR; onError continueRegularOutput | Xac_Minh_PR_B8 |
| Gop_Danh_Sach | code | `nodes/WF-W/Gop_Danh_Sach.js` (15 dòng) | Tra_Danh_Sach |
| HS_Von_Theo_Nam | googleSheets | read Von_Theo_Nam; GSheets_TTQT; thử lại 3 | HS_Raw_Phap_Ly |
| Ghi_Findings | googleSheets | update Findings; GSheets_TTQT; thử lại 3 | Ket_Ghi |
| La_Tu_Choi_DX | if | đọc `Kiem_Quyet_De_Xuat` | 0: Tach_Tu_Choi_De_Xuat · 1: DX_Config_Dispatch |
| Ket_Thu_Lai_PR | code | `nodes/WF-W/Ket_Thu_Lai_PR.js` (16 dòng); đọc `Chuan_Bi_Thu_Lai_PR` | Tra_Loi |
| Xac_Minh_PR_B8 | code | `nodes/WF-W/Xac_Minh_PR_B8.js` (78 dòng); đọc `Chuan_Bi_Doi_Soat_PR` | Co_Cap_Nhat_Da_Mo_PR |
| DX_Config_Dispatch | googleSheets | read Config_He_Thong; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | Chuan_Bi_Dispatch_B8 |
| Tra_Danh_Sach | respondToWebhook |  |  |
| HS_Raw_Phap_Ly | googleSheets | read Raw_Phap_Ly; GSheets_TTQT; thử lại 3 | HS_Raw_Hop_Dong |
| Ket_Ghi | code | `nodes/WF-W/Ket_Ghi.js` (4 dòng); đọc `So_Truoc_Ghi` | Tra_Ket_Ghi |
| Tach_Tu_Choi_De_Xuat | code | `nodes/WF-W/Tach_Tu_Choi_De_Xuat.js` (14 dòng); đọc `Kiem_Quyet_De_Xuat` | DX_Ghi_Tu_Choi |
| Chuan_Bi_Dispatch_B8 | code | `nodes/WF-W/Chuan_Bi_Dispatch_B8.js` (71 dòng); đọc `Kiem_Quyet_De_Xuat`, `DX_Config_Dispatch` | Co_Dispatch_B8 |
| Co_Cap_Nhat_Da_Mo_PR | if |  | 0: DX_Ghi_Da_Mo_PR · 1: Tra_Loi |
| HS_Raw_Hop_Dong | googleSheets | read Raw_Hop_Dong; GSheets_TTQT; thử lại 3 | HS_Nghiem_Thu |
| Tra_Ket_Ghi | respondToWebhook |  | Can_Tinh_Lai |
| Co_Dispatch_B8 | if |  | 0: Goi_GitHub_Dispatch · 1: Ket_Quyet_De_Xuat |
| DX_Ghi_Tu_Choi | googleSheets | appendOrUpdate Tu_Choi_Quy_Tac; GSheets_TTQT; thử lại 3 | Ket_Quyet_De_Xuat |
| DX_Ghi_Da_Mo_PR | googleSheets | appendOrUpdate De_Xuat_Quy_Tac; GSheets_TTQT; thử lại 3 | Tra_Loi |
| HS_Nghiem_Thu | googleSheets | read Nghiem_Thu; GSheets_TTQT; thử lại 3 | HS_Findings |
| Can_Tinh_Lai | if | đọc `So_Truoc_Ghi` | Tao_Run_Log |
| Goi_GitHub_Dispatch | httpRequest | POST ={{ $json.dispatch_url }}; GitHub_TTQT_PR; onError continueRegularOutput | Ket_Quyet_De_Xuat |
| Ket_Quyet_De_Xuat | code | `nodes/WF-W/Ket_Quyet_De_Xuat.js` (64 dòng); đọc `Kiem_Quyet_De_Xuat`, `Chuan_Bi_Dispatch_B8` | Tra_Loi |
| HS_Findings | googleSheets | read Findings; GSheets_TTQT; thử lại 3 | HS_Xuat |
| Tao_Run_Log | code | `nodes/WF-W/Tao_Run_Log.js` (4 dòng); đọc `So_Truoc_Ghi` | Ghi_Run_Log |
| HS_Xuat | googleSheets | read Xuat_Tu_Dong; GSheets_TTQT; thử lại 3 | HS_Index_Manifest |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Goi_WF_B |
| HS_Index_Manifest | googleSheets | read Index_Manifest; GSheets_TTQT; onError continueRegularOutput; thử lại 3 | HS_Liet_Ke_Mau |
| HS_Liet_Ke_Mau | googleDrive | fileFolder.download; đọc `HS_Config`; GDrive_TTQT; onError continueRegularOutput; thử lại 3 | Gop_Ho_So |
| Goi_WF_B | executeWorkflow | gọi WF-B_Quy_Tac_Doi_Chieu; đọc `So_Truoc_Ghi`; onError continueRegularOutput |  |
| Gop_Ho_So | code | `nodes/WF-W/Gop_Ho_So.js` (17 dòng); đọc `Kiem_Khoa` | Tra_Ho_So |
| Tra_Ho_So | respondToWebhook |  |  |

## WF-X_Don_Dep (`qKd1ghqkFR5ufohC`, 23 node)

TTQT: form gõ lại mã hồ sơ; xóa mọi dòng của dossier_id trong 11 tab TTQT_BoNho (giữ Legal_Store, Run_Log, Config); tùy chọn xóa vĩnh viễn file trong Ho_So, giữ Ket_Qua; ghi Run_Log.

| Node | Loại | Chi tiết | → Tiếp |
| --- | --- | --- | --- |
| Form_Xac_Nhan | formTrigger | form "Dọn hồ sơ thẩm tra quyết toán" webhookId c08924ba-2337-4b16-a0a0-48e1dc1c2e29 | Doc_Config |
| Doc_Config | googleSheets | read Config_He_Thong; GSheets_TTQT; thử lại 3 | Kiem_Xac_Nhan |
| Kiem_Xac_Nhan | code | `nodes/WF-X/Kiem_Xac_Nhan.js` (16 dòng); đọc `Form_Xac_Nhan`, `Doc_Config` | Lay_Lan_Xu_Ly |
| Loop_Tab | splitInBatches |  | 0: Tong_Ket · 1: Nghi_Giua_Tab |
| Nghi_Giua_Tab | wait | chờ  | Doc_Tab |
| Lay_Lan_Xu_Ly | httpRequest | POST http://web:8091/lan; đọc `Kiem_Xac_Nhan` | Xac_Nhan_Lan |
| Tong_Ket | code | `nodes/WF-X/Tong_Ket.js` (11 dòng); đọc `Tinh_Dong_Xoa`, `Kiem_Xac_Nhan` | Liet_Ke_Ho_So |
| Doc_Tab | googleSheets | read ={{ $json.tab }}; GSheets_TTQT; onError continueRegularOutput; thử lại 5 | Tinh_Dong_Xoa |
| Xac_Nhan_Lan | code | `nodes/WF-X/Xac_Nhan_Lan.js` (4 dòng); đọc `Kiem_Xac_Nhan` | Loop_Tab |
| Liet_Ke_Ho_So | googleDrive | fileFolder.download; GDrive_TTQT | Loc_File_Xoa |
| Tinh_Dong_Xoa | code | `nodes/WF-X/Tinh_Dong_Xoa.js` (19 dòng); đọc `Loop_Tab` | Het_Tab |
| Het_Tab | if |  | 0: Lam_Trong_Tab · 1: Co_Dong_Xoa |
| Loc_File_Xoa | code | `nodes/WF-X/Loc_File_Xoa.js` (7 dòng); đọc `Tong_Ket` | Co_File_Xoa |
| Co_Dong_Xoa | if |  | 0: Xoa_Dong · 1: Loop_Tab |
| Co_File_Xoa | if |  | 0: Xoa_File · 1: Tao_Run_Log |
| Xoa_Dong | googleSheets | delete ={{ $json.tab }}; GSheets_TTQT | Loop_Tab |
| Lam_Trong_Tab | googleSheets | clear ={{ $json.tab }}; GSheets_TTQT; thử lại 3 | Loop_Tab |
| Xoa_File | googleDrive | deleteFile; GDrive_TTQT | Tao_Run_Log |
| Tao_Run_Log | code | `nodes/WF-X/Tao_Run_Log.js` (11 dòng); đọc `Tong_Ket`, `Loc_File_Xoa`, `Xoa_File` | Ghi_Run_Log |
| Dong_Lan_Xu_Ly | httpRequest | POST http://web:8091/dong; đọc `Kiem_Xac_Nhan`, `Lay_Lan_Xu_Ly` | Tom_Tat_Form |
| Ghi_Run_Log | googleSheets | append Run_Log; GSheets_TTQT; thử lại 3 | Dong_Lan_Xu_Ly |
| Tom_Tat_Form | code | `nodes/WF-X/Tom_Tat_Form.js` (17 dòng); đọc `Tong_Ket`, `Kiem_Xac_Nhan`, `Loc_File_Xoa`, `Xoa_File` | Trang_Ket_Qua |
| Trang_Ket_Qua | form |  |  |
