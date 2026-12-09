---
name: "ttqt-tham-tra-quyet-toan"
description: "Dùng khi làm việc với hệ thống TTQT (thẩm tra quyết toán vốn đầu tư trên n8n + Gemini + Google Sheets): sửa, thử, dựng workflow, cập nhật tài liệu thiết kế."
---

# Hệ thống TTQT: thẩm tra quyết toán vốn đầu tư (Sở Tài chính Khánh Hòa)

Lập dự thảo báo cáo thẩm tra, dự thảo quyết định và phụ lục Excel cho MỘT hồ sơ quyết toán tại một thời điểm. Chuyên viên rà soát, sửa tay trên file xuất, ký và chịu trách nhiệm. Người dùng không viết code, đã quen n8n (Docker trên Google Cloud), không cần hướng dẫn cài đặt. Trả lời bằng tiếng Việt.

## Nguồn sự thật

- Tài liệu thiết kế bản 3 (gọn, chỉ trạng thái hiện hành): `docs/thiet_ke_quy_trinh.md` trong repo này (bản gốc soạn trên Claude Docs: https://claude.ai/artifact/BTs57tuyahaE5yKZ48DR7z). Mục: 1 nguyên tắc, 2 ID và Config, 3 luồng, 4 từng workflow và nguồn từng khóa Thong_Tin_Du_An, 5 quy tắc WF-B/Findings/Locked_Numbers, 6 số liệu đã chốt, 7 bẫy + quy trình sửa, 8 việc mở + nhật ký. Đọc mục liên quan trước khi sửa; sau mỗi thay đổi sửa mục bị ảnh hưởng và thêm MỘT dòng một câu vào bảng Nhật ký mục 8 (mới nhất trên). Giữ tài liệu gọn: không chép lại lịch sử, chỉ ghi trạng thái đúng hiện tại.
- Bản 2 đầy đủ (lịch sử chi tiết 21–29/11/2026): TTQT_Code/Thiet_ke_ban2_luu_20261129.md, chỉ đọc khi cần tra một lần sửa cũ.
- n8n: luôn gọi get_user_preferences trước khi sửa; không dựa vào code nhớ từ phiên trước.

## Bản đồ hệ thống

| Thành phần | ID | Vai trò |
| --- | --- | --- |
| WF-L_Nap_Phap_Luat (tên cũ BotTTQT) | Z0IdUlqh5fdnUrg8 | Nạp Phap_Luat vào Legal_Store. Không sửa trừ khi được yêu cầu rõ. Đừng chạy lại: quét mọi thư mục con nên nạp nhầm 03_Mau_bieu |
| WF-0_Chay_Tron_Goi | czqPrXmPS1j2QtWM | Form dossier_id; quét Ho_So mọi cấp (trừ Ket_Qua), lọc md5, bỏ file đã có Exact_Store; Gom_File bỏ hẳn theo danh sách BO_HAN, đợt ≤ 100 file mới (chạy lại cùng mã để làm đợt tiếp); file > 40 MB hoặc tên không cần → chỉ xem trang đầu (Gemini_Trang_Dau) → Review_Flags FILE_LON (hợp đồng, phụ lục luôn đọc hết); gọi SW-File từng file, bóc lại file lỗi theo vòng (CHO_GIUA_FILE_GIAY, CHO_VONG_GIAY, SO_VONG_TOI_DA), còn lỗi → MANUAL; Tong_Hop_Thong_Tin tính lại và GHI ĐÈ Thong_Tin_Du_An (kể cả phan_bo_json, danh_muc_vb_json), xóa-ghi lại Nguon_Von, Von_Theo_Nam |
| SW-File_Boc_Tach | viain8livEBq0Q6N | Một file (dossier_id, package_id, file_id, ten_file): Excel đọc bằng code (Mau_Bang); PDF/DOCX Gemini (khóa miễn phí trước, lỗi thì khóa trả phí); MODEL_MANH cho hợp đồng, phụ lục, QĐ dự án, KQ LCNT, mẫu QTDA, file đọc rẻ lỗi; bộ mẫu QTDA trong PDF tờ trình: Can_Boc_Mau → Gemini_Boc_Mau → Gop_Bo_Mau |
| SW-NT_Bien_Ban_KLHT | v0aVNWHKMoSeA5jW | WF-0 gọi trước Tong_Hop: tìm trang biên bản nghiệm thu khối lượng hoàn thành trong file quyết toán/thanh toán/nghiệm thu (kể cả scan lớn, đọc theo đoạn byte), chọn biên bản cuối mỗi hợp đồng (liên danh: mỗi thành viên một biên bản, quyết toán trước rồi ngày), bóc toàn bộ bảng (KL HĐ, lũy kế) → Exact_Store NT- (nguon bbnt_klht) → Nghiem_Thu; đọc lại bảng HĐ/PL bị cắt (KC-). Khóa miễn phí rẻ → mạnh → trả phí chỉ khi hết hạn mức ngày. Không có BBNT → WF-B R13 chua-co-bbnt Cao |
| WF-B_Quy_Tac_Doi_Chieu | XzhYzZdTaZnYRyQ9 | Chay_Quy_Tac → Phan_Loai_Ghi: finding (xóa Findings cũ của hồ sơ rồi ghi lại), lock, raw (số ✎ → Raw theo row_number), log (Run_Log) |
| WF-C_Soan_Bao_Cao | d8yfSNKryWlEPoIw | Đọc tab → Chon_Mau (thẩm quyền) → Tai_Mau → Soan_File (giải nén, điền, đóng gói FILE MỚI; không bao giờ ghi vào file mẫu) → Dung_Phu_Luc (điền vào chính file mẫu phụ lục Excel của Phòng, MAU_PL_STC/MAU_PL_UBND) → Dan_Phu_Luc_Word (dán sheet BC-*/QĐ-* vào Word tại đoạn "[COPY …]", trang ngang) → Nen_File → Tai_Len_Drive vào Ket_Qua, tên kèm _YYYYMMDD-HHmm. Bộ mẫu Word, Excel Phòng thống nhất từ 09/12/2026 |
| WF-X_Don_Dep | qKd1ghqkFR5ufohC | Gõ lại mã; xóa dòng của dossier_id ở 13 tab (giữ Legal_Store, Run_Log, Config_*), tùy chọn xóa vĩnh viễn file Ho_So (giữ Ket_Qua); chi_ref_id = chỉ xóa dữ liệu một file để đọc lại. Chỉ chạy khi người dùng yêu cầu |
| WF-S, WF-S2, WF-S3_* | đã archive | Workflow tạm chạy một lần (Config, thư mục xuất, định dạng TTQT_BoNho). Không chạy lại |
| Thư mục Drive | Phap_Luat 15t8TFSvsJens_SnkeF7pCwOyOB2hwFBy (con 01_Nghi_dinh, 02_Thong_tu, 03_Mau_bieu 1G9Zpa06cVRp3Ir6uT9zeVMPnzFZ8xpYh, 04_Van_ban_lien_quan 1oIq3fZDWw7wJ04sNAvsMgVrq1JO6h5ox); Ho_So 1mSb2XN_yZgkYMH6pITgRE9znblOSLk8S; Ket_Qua 18phy64rnB7rqAcXu5umeXv9Q5ctR1FdM; TTQT_Code 1KLNOdVjiqEH8fmRP5KBhYKo8wcg0YUR4; A- QUYẾT TOÁN 1IrY50WPKC2x3cYfow7ZXozNDCMlgIdHc | |
| Google Sheets TTQT_BoNho | 1Htk_KZfZyaXvKmpX4T9lSmkW3WW-eih47nNRcv_KA6Q | Bộ nhớ trung gian; tab HUONG_DAN đầu file giải thích ký hiệu ▼/✎ |
| Credentials | GSheets_TTQT sr7OwZdBJDmop91t, GDrive_TTQT D0E9YITOxgcG8ySR, Gemini_TTQT Bc8dqTf6LD73S423 (trả phí), Gemini_TTQT_Free UnRKo3IVM9Wka4rQ (một khóa miễn phí duy nhất, không lập thêm project) | Chỉ dùng 4 credentials này |

Luồng: chuyên viên chỉ bỏ hồ sơ CĐT vào Ho_So (không nhập tay thông tin dự án) → WF-0 → xem Review_Flags và dòng Tong_Hop_Thong_Tin trong Run_Log → WF-B → chuyên viên rà Findings (▼ chọn status; ✎ ghi ý kiến/số vào y_kien_cv, WF-R tự rà và áp số) → WF-C → WF-X. Người dùng đã từ chối nối các workflow thành một.

## Quy tắc bắt buộc

0. **Quy tắc chung cho mọi hồ sơ (người dùng chốt 08/12/2026).** Mọi yêu cầu, quyết định người dùng đưa ra khi chạy một hồ sơ là quy tắc chung cho mọi hồ sơ thẩm tra quyết toán đưa vào bot. Quy tắc mới thì thêm vào tài liệu thiết kế (bảng "Quy tắc nghiệp vụ người dùng đã chốt" mục 1, mục 5, 6); quy tắc cũ được sửa/giải thích lại thì sửa chính câu cũ (ghi "thay quy tắc ngày …"), không để mâu thuẫn giữa tài liệu, code và chú thích file xuất. Quy tắc và code viết tổng quát, không gắn tên dự án, mã hồ sơ, số văn bản, tên nhà thầu, số tiền của một hồ sơ (TEST-… chỉ làm ví dụ). Không tự ý sửa, thu hẹp hay bỏ quy tắc người dùng để một hồ sơ ra kết quả khớp: báo, đề xuất cách tổng quát, chờ đồng ý. Sửa xong chạy lại bộ thử hồi quy và hồ sơ khác nếu có.
1. Mọi phép tính số tiền (cộng trừ, chênh lệch, tổng, đối chiếu, phí) làm trong Code node. Gemini chỉ phân loại và bóc tách ra JSON. Số tiền là số nguyên, đơn vị đồng.
2. Khung pháp lý cố định: NĐ 193/2026/NĐ-CP và TT 73/2026/TT-BTC. Không so sánh với NĐ 254. Trích mẫu biểu luôn kèm số hiệu văn bản (hai văn bản trùng số Mẫu 01, 02/QTDA).
3. Tên mô hình (MODEL_RE, MODEL_MANH, dạng models/gemini-…) và Folder ID đọc từ Config_He_Thong, không ghi cứng. Mọi dòng ghi có cột dossier_id.
4. Mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè (người dùng chốt 28/11): chuyên viên sửa tay trên file xuất, không sửa các tab hệ thống. Chỗ nhập vào hệ thống: status và y_kien_cv ở Findings (từ 30/11/2026 bỏ gia_tri_thay_the, reviewer_note), số ✎ ở Raw_Chi_Phi_CDT (cột I giá trúng thầu, K thẩm tra, L đã thanh toán); số chuyên viên nhập luôn được ưu tiên; ý kiến chuyên viên là kết luận cuối cùng, AI không tranh luận.
5. Tên workflow dạng WF-… hoặc SW-… kèm mô tả ngắn. Không publish workflow khi chưa hỏi và được đồng ý. Workflow tạm chạy một lần rồi archive.
6. Hồ sơ công khai: không thêm bước bảo mật. Không xét dự án quan trọng quốc gia.
7. Thong_Tin_Du_An và Locked_Numbers khớp theo cột khoa = dossier_id|key (từ 07/12/2026, giữ kết quả hồ sơ cũ khi chạy hồ sơ mới); Findings khớp theo finding_id = dossier_id|rule|khóa.
8. Thẩm quyền theo QĐ 2475/QĐ-UBND ngày 13/12/2025 (báo cáo cũ ghi nhầm 16/12/2025): nhóm C cấp tỉnh quản lý, vốn NSNN → Giám đốc Sở Tài chính phê duyệt; báo cáo của Phòng Quản lý Đầu tư công (KT. Trưởng phòng – Phó Trưởng phòng ký), quyết định KT. Giám đốc – Phó Giám đốc, QĐ-STC. Các dự án cấp tỉnh còn lại (A, B) → Chủ tịch UBND tỉnh; báo cáo của Tổ thẩm tra (QĐ 2135/QĐ-UBND ngày 18/11/2025, KT. Giám đốc – Phó Giám đốc Sở ký) kèm báo cáo của Phòng lưu nội bộ; quyết định KT. Chủ tịch – Phó Chủ tịch, QĐ-UBND. Cấp xã → ngoài phạm vi, WF-C chỉ cảnh báo. Xác định từ nhom_du_an và cap_quan_ly; khóa tham_quyen = STC|UBND để ép. Người ký, thể thức lấy từ file mẫu Word của Sở, không viết trong code.
9. Số liệu Điều 20 (định mức) và Điều 21 (thời hạn) lấy theo Legal_Store (so_hieu ND-193-2026); không tự sửa khi chưa được báo.
10. Số liệu lệch giữa các mẫu biểu của CĐT (ví dụ Mẫu 07 với Mẫu 03): không tự cộng dồn hay điều chỉnh, chỉ cảnh báo. Không có quy tắc so nguồn vốn với TMĐT.
11. Chạy thật chỉ với dossier_id TEST-…; xong báo các dòng đã ghi vào tab nào.

## Quy ước dữ liệu

- Mức độ: Cao, Trung bình, Thấp. Mã quy tắc: R_CHK tổng dòng = dòng tổng; R01 chênh lệch khoản mục (bỏ khi trùng R04); R02 vượt dự toán khoản mục/TMĐT; R03 vượt theo nhóm; R04 phí thẩm tra (Điều 20); R05 thanh toán thừa, nguồn vốn, Mẫu 07 ≠ Mẫu 03; R06 đề nghị/thẩm tra khác giá trúng thầu (giá HĐ đầu tiên) hoặc giá sau phụ lục cuối; R09 thiếu dữ liệu, cảnh báo phân bổ/danh mục, chọn bảng chi phí; R11 thời hạn Điều 21 (QG/A 9, B 6, C 4 tháng); R12 chia gói gộp XD+TB theo cơ cấu giá HĐ; R13 lệch khối lượng nghiệm thu (BBNT KLHT) với hợp đồng; R14 dự toán Mẫu 04 khác QĐ dự toán mới nhất (Cao). Chưa cài: R00, R07, R08, R10. Không dùng lại mã cho nghĩa khác.
- Findings (cột: finding_id, dossier_id, rule_id, severity, message, can_quyet, status, y_kien_cv, ai_ra_soat, ai_noi_dung_bc, ai_luc, ai_da_ra, amount_vnd, evidence_refs, package_id): chỉ ghi dòng cần chuyên viên quyết; ghi chú kỹ thuật (R09 danh-muc trừ DAN CHIEU MAU THUAN, R09 phan-bo trừ VAN BAN KHAC DU AN/Mẫu 07 ghi tên đơn vị/DON VI NGHIN DONG/NGAY HOAN THANH KHONG DUNG DUOC, chua-co-cot-tham-tra, R02 Thấp) vào Run_Log. status: Mới / Chấp nhận / Bỏ qua, hệ thống đặt Ý kiến riêng khi có y_kien_cv; WF-R (AI) rà y_kien_cv, ghi số chuyên viên nêu vào Raw/Thong_Tin_Du_An, soạn ai_noi_dung_bc; R12 Chấp nhận thì WF-B ghi số đề xuất vào Raw. Chạy lại giữ status, y_kien_cv, cột AI; phát hiện không còn chỉ giữ khi có y_kien_cv hoặc R12 đã áp. WF-C: dừng nếu còn Mới hoặc ý kiến chưa rà; Chấp nhận in không kèm [CẦN KIỂM TRA]; Bỏ qua bỏ; Ý kiến riêng dùng ai_noi_dung_bc.
- Locked_Numbers keys: tmdt_total, cdt_total, verified_total, giam_tru_total (= CĐT − thẩm tra), paid_total, nguon_von_total, no_phai_tra_total, no_phai_thu_total, phi_tham_tra_vnd. WF-C lấy tổng từ đây và dừng nếu chưa có.
- Thong_Tin_Du_An (dossier_id, key, value, nguon). Nguồn từng khóa: xem mục 4 tài liệu. Giá trị > 45.000 ký tự chia key, key__2…key__8; WF-B, WF-C ghép qua node Code tên Doc_Thong_Tin_Du_An (node Sheets tên Doc_TTDA_Tho). Giá trị còn [số?]/[ngày?] chỉ dùng khi không có giá trị đầy đủ.
- Raw_Chi_Phi_CDT có cột tmdt_vnd (cột TMĐT Mẫu 04) và cột _dich; approved_budget_vnd là cột Tổng dự toán được duyệt của Mẫu 04 CĐT. Mục I báo cáo dùng tmdt_vnd; bảng 2.2/3.x và cột 3 PL02 dùng approved_budget_vnd (Mẫu 04, người dùng chốt 08/12/2026); khác QĐ dự toán mới nhất đọc từ hồ sơ → R14 Cao. verified trống = chấp nhận số CĐT (dòng phí thẩm tra lấy số tính lại).
- ref_id = tiền tố nhóm (PL, HD, CP, KB, KT, KH) + 6 ký tự cuối file_id. Exact_Store chia mảnh ≤ 45.000 ký tự.
- Chỗ thiếu dữ kiện trong file xuất ghi [CẦN BỔ SUNG: khóa] hoặc [ĐIỀN TAY]; nhận xét định tính ghi [CẦN KIỂM TRA].
- Chi phí chia 7 khoản theo mẫu Sở (BT, XD, TB, QLDA, TV, KHAC, DP), so khớp: dự phòng → QLDA → tư vấn → bồi thường → thiết bị → xây dựng → khác; nhóm "xây dựng và thiết bị", xây lắp, thi công là xây dựng. Dự toán chỉ ở dòng nhóm thì lấy ở nhóm. Chênh lệch trong báo cáo = thẩm tra − CĐT.

## Phí thẩm tra, giá trúng thầu, công nợ (chi tiết mục 6 tài liệu)

- Phí (bảng điểm c khoản 1 Điều 20 NĐ 193/2026): cơ sở = giá trị CĐT đề nghị (dòng Tổng); tỷ đồng ≤ 5 → 0,57%; 10 → 0,39; 50 → 0,285; 100 → 0,225; 500 → 0,135; 1.000 → 0,09; ≥ 10.000 → 0,048; nội suy tuyến tính; hệ số nhân dồn: điểm d thiết bị ≥ 50% → 70%, điểm đ phần BT-HỖ-TĐC → 50%, điểm e đã kiểm toán/thanh tra đầy đủ → 50%; làm tròn XUỐNG nghìn đồng, tối thiểu 500.000; CĐT đã trả vượt → chuyển trả, giảm trừ (điểm a khoản 2). Kiểm: Nhà khách Tỉnh ủy 13.478.699.594 → 51.336.000; Đài PTTH 178.609.407.043 → 129.598.000.
- Giá trúng thầu (cột 4 PL02) = giá hợp đồng ĐẦU TIÊN của gói; không có file hợp đồng thì QĐ KQLCNT/chỉ định thầu; giá sau phụ lục cuối ghi riêng (hdc) cho R06 (người dùng chốt 02/12/2026, thay quy tắc "giá HĐ cuối"); QĐ KHLCNT, duyệt HSMT chỉ là giá gói thầu; giá nghìn đồng ×1.000 kèm cảnh báo.
- phan_bo_json (WF-0, luôn tính lại): rows[parent_code|code|name.slice(0,40)] = {gt, tt, don_vi, hop_dong}, goi, canh_bao. Ghép gói: số/mã gói, rồi tính chất công việc trước (tư vấn hay thi công; việc, đối tượng, giai đoạn — chốt 08/12/2026), rồi độ giống tên hai chiều (Dice, bỏ từ tên dự án TU_DA, mở viết tắt, chặn việc chính lập/thẩm tra/thẩm định/giám sát); TVQLDA vào chi phí QLDA; cùng mã khác tên là gói khác; HĐ gộp trùng số, gắn vào gói có giá trùng duy nhất; dòng đã có giá không cộng thêm; một giá nhiều dòng chia theo tỷ lệ giá trị CĐT và cảnh báo.
- Thanh toán từng dòng: Σ giá HĐ cuối = giải ngân lũy kế Mẫu 03 thì tt = giá HĐ cuối (tt_nguon hop_dong_cuoi); không thì theo Mẫu 07 (chỉ ghép trong cùng khoản mục). Dòng phí thẩm tra coi như chưa thanh toán.
- Công nợ: cột 10 PL02 = thẩm tra − thanh toán theo từng dòng; phải trả cộng phần dương, phải thu phần âm; không có số từng dòng thì paid_total = da_giai_ngan_vnd (Mẫu 03).

## Tiết kiệm token: sửa đúng node, không làm lại từ đầu (người dùng yêu cầu)

- QUY TẮC BẮT BUỘC (chốt 24/11/2026): trước khi sửa lỗi, đọc code của đúng node liên quan và chỉ sửa các node liên quan đến lỗi. Không đọc, không gửi lại, không "dọn dẹp" code node khác (ghi vào Việc mở mục 8 tài liệu để làm sau nếu người dùng đồng ý).
- Không dựng lại workflow, không sửa node không liên quan.
- Bản sao code từng node ở kho GitHub lehuyntkh-arch/ttqt (từ 05/12/2026, thay TTQT_Code trên Drive): `nodes/<WF>/<node>.js`, prompt `.txt`, JSON workflow ở `workflows/`. Trước khi tin bản sao: so updatedAt (search_workflows hoặc get_workflow_details detailLevel "execution") với `workflows/`; khác thì lấy bản đầy đủ và chạy `scripts/dong_bo.py`.
- Khi buộc phải lấy cả workflow: kết quả dài bị lưu ra file tạm; tách code bằng script Python (jsCode → `<wf>__<node>.js`; prompt options.systemMessage, text, messages → `.txt`), kiểm cú pháp và tham chiếu `$('Tên node')`, không in code ra màn hình.
- Sau khi setNodeParameter thành công: get_workflow_details, `python3 scripts/dong_bo.py <file kết quả>`, so node đã gửi khớp file cục bộ, `npm run kiem`, commit và push (không tải lên Drive TTQT_Code nữa).
- Kiểm bằng test_workflow với pinData nhỏ và get_workflow_execution chỉ node đã sửa, không tải lại cả workflow.
- Node lớn (Soan_File, Tong_Hop_Thong_Tin): gom nhiều chỉnh sửa vào một lần gửi; nếu chỉ cần đổi đầu ra thì thêm node nhỏ phía sau thay vì gửi lại node lớn.

## Quy trình sửa một workflow

1. get_user_preferences, rồi đọc code node cần sửa (mục trên).
2. Chép code ra file trong thư mục làm việc, sửa, chạy thử bằng node với `$`/`$input` giả lập (và `this.helpers.prepareBinaryData` cho WF-C); dữ liệu: tải TTQT_BoNho bằng download_file_content exportMimeType xlsx, mở openpyxl; file .docx/.xlsx xuất ra mở bằng python-docx/openpyxl hoặc LibreOffice.
3. update_workflow setNodeParameter "/jsCode" (toàn bộ code), luôn kèm versionName và versionDescription tiếng Việt. Node mới: addNode kèm credentials đúng tên ở trên.
4. Thử không gây tác dụng phụ: test_workflow với pinData cho trigger và MỌI node có credentials; hoặc chạy thật với TEST-… khi hồ sơ đã có trong Ho_So, rồi báo các dòng đã ghi.
5. Đồng bộ kho GitHub (dong_bo.py, npm run kiem, commit); sửa mục liên quan và thêm dòng nhật ký trong tài liệu thiết kế; báo người dùng ngắn gọn điều đã đổi.

## Bẫy đã gặp

- Google Sheets appendOrUpdate chỉ dùng cột khớp ĐẦU TIÊN trong matchingColumns; đặt một cột khóa duy nhất. Update khớp theo row_number được.
- autoMapInputData + handlingExtraData ignoreIt bỏ qua cột thừa im lặng; insertInNewColumn (bật cho Raw_Chi_Phi_CDT, Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam) tạo cột mới: phải xóa trường điều hướng _dich trước khi ghi. Khi chạy thật lần đầu luôn kiểm cột tab khớp tên trường.
- Ô Sheets tối đa 50.000 ký tự; 60 lượt đọc/phút (nghỉ giữa các tab). Xóa dòng: gom khoảng theo row_number, xóa từ dưới lên (operation delete, startIndex = số dòng, numberToDelete).
- Định dạng Sheets (dropdown, màu, ghi chú): workflow tạm HTTP Request tới Sheets API batchUpdate, authentication predefinedCredentialType googleSheetsOAuth2Api; addConditionalFormatRule chạy lại sẽ nhân đôi quy tắc. Cập nhật Config_He_Thong: workflow tạm (trigger → Code → Sheets appendOrUpdate theo key), execute_workflow manual, archive.
- renameNode không sửa tham chiếu $('Tên') trong code.
- Node Gemini: simplify=false trả {candidates[0].content.parts, finishReason, usageMetadata}; simplify=true trả {content.parts}; parser chịu cả hai. Token ra = candidatesTokenCount + thoughtsTokenCount; maxOutputTokens gồm cả suy nghĩ nên JSON có thể bị cắt (MAX_TOKENS). PDF scan văn bản pháp luật bị chặn RECITATION (nạp từ docx/txt); PDF scan dày hay lỗi 503. Node Gemini document đọc được .docx.
- Extract From File không đọc .docx và chỉ đọc sheet đầu (CĐT gộp Mẫu 01–07, 12/QTDA trong một workbook, sheet đầu là bìa): Mau_Bang đọc mọi sheet bằng code, nhận mẫu theo chữ "Mẫu số NN/QTDA" và dòng đánh số cột "1 | 2 | 3 | 4=5+6…".
- Code node không có zlib, không đọc .xls/.doc (người dùng phải lưu lại .xlsx/.docx). WF-C tự giải nén bằng inflate thuần JS, đóng gói kiểu store; khi sửa: tách khối bằng splitBlocks (đếm thẻ lồng nhau), nhận diện đoạn theo chữ (pText), bảng theo tiêu đề cột và gridSpan.
- Mẫu 04 của CĐT lẫn dòng tạm ứng, thanh toán từng đợt, dòng "+", dòng lặp, cột rác; dự toán/TMĐT hay chỉ ở dòng nhóm. Ap_Ban_Do_Cot lọc; WF-B, WF-C lấy số dòng nhóm.
- Node Google Drive download giữ nguyên json đầu vào (không trả id file): Soan_File nối mẫu qua json.file_id.
- Kiểm WF-C không ghi gì: test_workflow, pin mọi node Sheets và Tai_Len_Drive, KHÔNG pin Tai_Mau; file ra phải khớp từng byte bản chạy cục bộ.
- SDK validate_workflow không cho gọi .join() hay phương thức mảng/chuỗi ngoài code node: jsCode viết thành một chuỗi có \n. Credentials trong SDK dùng đúng ID, ví dụ { googleSheetsOAuth2Api: { id: 'sr7OwZdBJDmop91t', name: 'GSheets_TTQT' } }.
- Code dài: tách chuỗi JSON đã escape thành phần ~13–16 KB (cắt sau \n), ghép vào setNodeParameter; sau khi ghi kiểm lại (so file hoặc chạy thử so kết quả).
- Ba workflow con đặt saveDataSuccessExecution = none; muốn soi lần chạy thành công thì chạy tay hoặc test_workflow.
- Máy ảo n8n ~1 GB RAM: chạy theo đợt, binary data mode filesystem.
- Claude Docs: khi ghi markdown, dấu * liền sau _ (ví dụ Xoa_*_Tinh) bị hiểu là in nghiêng; viết tên node đầy đủ hoặc thoát ký tự.

## Bài học từ hồ sơ đã thẩm tra

Nguồn: 5 bộ trong A- QUYẾT TOÁN: Nhà khách Tỉnh ủy, Tu bổ Đình Trường Đông (STC phê duyệt); Đường Nguyễn Tất Thành, thiết bị Đài PTTH (Tổ thẩm tra, UBND phê duyệt); BT-GPMB đường đôi Tháp Chàm (bị trả). WF-C đã áp dụng phần lối viết.

Báo cáo:
- Căn cứ: NĐ 193/2026, TT 73/2026, QĐ 2475/QĐ-UBND (13/12/2025); dự án UBND thêm QĐ 2135/QĐ-UBND (18/11/2025) thành lập Tổ thẩm tra; rồi QĐ/NQ chủ trương, QĐ phê duyệt và điều chỉnh dự án, hồ sơ kèm Tờ trình CĐT. Báo cáo cũ còn căn cứ NĐ 254/2025, TT 91/2025: không dùng lại.
- Mục II: không kiểm toán thì một dòng "…: Không có."; có kiểm toán độc lập thì 5 mục (hợp đồng kiểm toán theo CMKT 1000/TT 67/2015, nội dung báo cáo, văn bản áp dụng, kiến nghị kèm bảng kết quả kiểm toán, việc CĐT thực hiện), cột "Báo cáo QT của CĐT" ở 2.1 là số sau kiểm toán. Chưa tự động.
- Mục I.4 cơ cấu theo TMĐT; bảng 2.2, 3.x theo Tổng dự toán điều chỉnh lần cuối. Khoản mục không có thì bỏ, đánh lại số.
- Nhận xét khoản mục: so quyết toán với giá trúng thầu (hợp đồng + phụ lục) kèm nguyên nhân; chốt "Giá trị sau thẩm tra bằng giá trị quyết toán của chủ đầu tư" hoặc nêu lý do chênh.
- Chi phí khác: luôn tính lại phí thẩm tra, phê duyệt quyết toán (R04), chênh lệch thành nợ phải trả Sở Tài chính.
- Công nợ: liệt kê phải trả (phí thẩm tra, kiểm toán, tư vấn CĐT tự làm) và phải thu (giảm trừ đã thanh toán) theo Mẫu 07.
- Dự án thiết bị: mục 5 có bảng tài sản dài hạn/ngắn hạn và Phụ lục 03.
- Kết STC: "8.1 Nhận xét / 8.2 Kiến nghị", "Kính trình lãnh đạo Sở Tài chính phê duyệt quyết toán … với giá trị quyết toán là X đồng"; Tổ thẩm tra "kính trình UBND tỉnh".
- Dự thảo QĐ: bảng vốn theo cơ cấu Mẫu 01 (NSĐP → ngân sách tỉnh); Điều 3 tất toán, công nợ, ghi tăng tài sản, KBNN Khu vực XIV.

Phụ lục (chốt 28/11/2026, theo mẫu Sở "Các biểu mẫu đính kèm.xlsx"): PL01 phần I 7 nhóm, không cột người ký; phần II mỗi HĐ: BB liên danh (nếu có), BB thương thảo, phụ lục HĐ (nếu có), BB nghiệm thu khối lượng hoàn thành (chỉ phần biên bản), BB thanh lý; thiếu thì ghi đề nghị kiểm tra hồ sơ giấy, đối chiếu Mẫu 02/QTDA. PL02 cột 3 QĐ/dự toán (đối chiếu Mẫu 01), cột 4 HĐ/phụ lục cuối có giá (không có file HĐ mới dùng QĐ KQLCNT), cột 5 Mẫu 04, cột 8 kiểm toán/thanh tra, cột 9 Mẫu 07 (đối chiếu Mẫu 03), cột 10 công nợ; dòng phí thẩm tra ROUND(…,-3). PL03: chi phí trực tiếp xây lắp/thiết bị cộng thẳng, chi phí chung theo tỷ lệ xây lắp : thiết bị, tài sản theo Mẫu 05; thêm 01b tài sản ngắn hạn, 01c CPCT. Đơn vị tiếp nhận theo Mẫu 05.

Lỗi CĐT hay gặp: tự duyệt dự toán phát sinh, dùng dự phòng làm đổi cơ cấu TMĐT/tăng quy mô chưa trình người quyết định đầu tư (Nhà khách; WF-B cảnh báo ở R_CHK dự toán, WF-C ở mục 1.2); đề nghị vượt dự toán khoản mục; tư vấn CĐT tự làm chưa thanh toán, thiếu hồ sơ; BT-GPMB chưa xong (khoản 5 Điều 5 NĐ 193/2026); số không khớp giữa Mẫu 01, 03, 04, 07 (SW-File gắn cờ SUM_MISMATCH), tổng các năm khác lũy kế, thời hạn thực hiện khác ngày khởi công, nguồn vốn ghi hai nguồn mà bảng một nguồn; Mẫu 02/QTDA có ghi chú "THIẾU" (dùng cho R09). Mẫu của Sở có chữ "kết luật": WF-C tự sửa.

Công văn đề nghị rà soát/bổ sung hồ sơ (/STC-ĐTC, KT. Giám đốc – Phó Giám đốc): nêu tờ trình, từng vấn đề kèm căn cứ, đề nghị giải trình, hạn nộp, danh mục theo Mẫu 02/QTDA, cảnh báo trả hồ sơ và báo cáo UBND tỉnh. Hướng phát triển: workflow soạn công văn này từ Findings mức Cao và R09.

Kiểm thử bằng hồ sơ thật:
- Nhà khách Tỉnh ủy (NK_CDT_BCTH.xlsx, bộ Mẫu 01–07/QTDA) qua Mau_Bang → Ap_Ban_Do_Cot → Chuan_Hoa → Tong_Hop_Thong_Tin → WF-B → WF-C: phí thẩm tra 51.336.000, giá trị thẩm tra 13.501.940.056, công nợ 51.336.000 như báo cáo thật.
- Đài PTTH (TEST-B01, nhóm B, 773 file, bộ UBND): phí 129.598.000; phải trả 129.598.000, phải thu 23.213.861 khớp từng đồng; Findings 9 dòng cần quyết.

## Hướng phát triển đã thống nhất

- Hồ sơ trên khoảng 300 file hoặc nhiều chục gói: cân nhắc chuyển Raw_*, Exact_Store, Legal_Store sang PostgreSQL.
- Config_Tham_Quyen: đọc file scan phân cấp, ủy quyền của UBND tỉnh một lần, người dùng duyệt, sau đó chỉ tra bảng.
- Tối ưu token theo thứ tự: đo Run_Log → lọc và phân tầng trong WF-0 → giới hạn suy nghĩ, cắt trang PDF → caching, Batch API sau cùng.