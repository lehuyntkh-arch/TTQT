# Kế hoạch: luồng xuất 3 bước (phụ lục → báo cáo → quyết định) có AI rà soát

Chuyển sang mẫu sổ điều phối ngày 20/12/2026 (rà soát kho Đ2, người dùng đồng ý), giữ nguyên nội dung kế hoạch gốc `docs/ke_hoach_xuat_3_buoc.md` (tạo 17/12/2026; lịch sử file theo `git log --follow`). Việc còn lại sau khi đóng nằm ở Việc mở mục 8 `docs/thiet_ke_quy_trinh.md`.

## Thông tin chung

- Mã việc: xuat_3_buoc
- Mục tiêu: phụ lục hoàn chỉnh căn cứ Findings (đã quyết) và bộ hồ sơ mẫu thực tế mới nhất; báo cáo hoàn chỉnh căn cứ CHỈ trên phụ lục chuyên viên đã hoàn chỉnh và mẫu ở 03_Mau_bieu; quyết định hoàn chỉnh căn cứ trên báo cáo chuyên viên đã hoàn chỉnh và mẫu ở 03_Mau_bieu (người dùng chốt 17/12/2026).
- Phạm vi: WF-C (che_do phu_luc, bao_cao, quyet_dinh), WF-C1, WF-C2, WF-C3, WF-R (tự gọi WF-C1), SW-KT, SW-KM, tab Xuat_Tu_Dong, Khung_Tham_Chieu, Config HO_SO_MAU_FOLDER_ID, HOAN_CHINH_FOLDER_ID. Không làm: bỏ WF-C cũ (giữ làm dự phòng, xuất cả 3 file một lần, không AI).
- Người yêu cầu: người dùng
- Ngày mở: 17/12/2026
- Trạng thái chung: đã đóng

Luồng:

1. WF-R (5 phút/lần) thấy Findings không còn dòng "Mới" (kể cả R15), Findings yên 5 phút và có thay đổi so với lần xuất trước → gọi **WF-C1** dựng phụ lục (.xlsx) theo mẫu 03_Mau_bieu.
2. **SW-KT** (kế hoạch gốc gọi là WF-KT) rà phụ lục: AI1 (review) đối chiếu Findings + bộ hồ sơ mẫu cùng nhóm → danh sách điểm chưa hợp lý → AI2 (sửa) sửa trực tiếp vào file, không đổi bố cục, định dạng → AI1 kiểm lại, góp ý; tối đa 2 vòng → phụ lục ra Ket_Qua.
3. Chuyên viên tải phụ lục về máy, sửa, hoàn chỉnh, đưa lại lên Drive (Q1).
4. Chuyên viên gọi **WF-C2** (form): WF tự tìm phụ lục đã hoàn chỉnh → dựng báo cáo theo mẫu → SW-KT rà (tối đa 2 vòng) → báo cáo ra Ket_Qua. Nhóm A, B chỉ xuất báo cáo Tổ thẩm tra.
5. Chuyên viên hoàn chỉnh báo cáo, gọi **WF-C3** (form): dùng báo cáo đã hoàn chỉnh + sheet "QĐ-…" của phụ lục hoàn chỉnh + mẫu → dự thảo quyết định → SW-KT rà (tối đa 2 vòng) → Ket_Qua.

(Sau khi đóng: rà soát kho Đ15 thêm WF-H tự gọi bước 4, 5 khi chuyên viên chuyển file vào thư mục "Hoàn chỉnh", xem `ra_soat_kho.md`.)

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 17/12/2026 | K1 | Thư mục mẫu: "Mau_Bieu"/"Bieu_Mau" = Phap_Luat/03_Mau_bieu (MAU_BIEU_FOLDER_ID), chọn mẫu theo tên như WF-C hiện tại | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K2 | Kích hoạt WF-C1: tự động từ WF-R: không còn "Mới" (kể cả R15), Findings yên 5 phút, Findings đổi so với lần xuất trước; khóa khi đang chạy | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K3 | Định dạng phụ lục: .xlsx vào Ket_Qua | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K4 | Findings đổi sau khi đã sửa phụ lục: WF-C1 tạo phụ lục mới, bản cũ giữ; AI1 liệt kê chỗ khác nhau để chuyên viên chép tay | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K5 | Hồ sơ mẫu: thư mục mới Ho_So_Mau: 1 bộ nhóm B, 1 bộ nhóm C (bộ người dùng ưng ý nhất), Word/Excel. Nhóm A dùng bộ nhóm B (Q4) | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K6 | Khung tham chiếu: lần đầu đọc bộ mẫu thì AI tóm thành khung (bố cục, cách ghi), lưu lại dùng cho mọi lần sau; bộ mẫu đổi thì tóm lại | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K7 | AI1 đối chiếu: phụ lục phản ánh đúng Findings Chấp nhận, không đưa Findings Bỏ qua; bố cục, cách ghi theo hồ sơ mẫu; chỗ bất hợp lý về chữ. Vấn đề mới ngoài Findings: chỉ ghi chú, không tự sửa | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 19/12/2026 | K8 | AI2 sửa: chỉ sửa chữ, KHÔNG làm đổi bất kỳ chữ số nào: số tiền, ngày tháng, số hiệu văn bản, số thứ tự (thay quy tắc ngày 17/12/2026 "không sửa số tiền"). Ap_Sua từ chối mọi đề xuất làm đổi dãy chữ số; chỗ bị từ chối và số nghi sai ghi vào AI_Sua / danh sách cuối Word để chuyên viên sửa | người dùng chốt 19/12/2026 |
| 17/12/2026 | K9 | Đánh dấu chỗ AI sửa: Excel tô màu ô + sheet "AI_Sua" (ô, cũ → mới, lý do); Word tô vàng đoạn sửa + danh sách cuối văn bản | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K10 | Hết 2 vòng chưa đạt: vẫn xuất, kèm danh sách việc còn tồn | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K11 | Model: AI1 và AI2 đều Gemini MODEL_MANH (Config), hai lần gọi riêng, lời nhắc riêng: tách quyền review và quyền sửa. Khóa miễn phí trước (cặp X_Free) | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K12 | Báo cáo chỉ dùng thông tin từ phụ lục đã hoàn chỉnh (Q2 về thông tin không có trong phụ lục) | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K13 | Nhóm A, B chỉ xuất báo cáo Tổ thẩm tra (không xuất báo cáo Phòng nội bộ) | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K14 | Quyết định: số từ báo cáo hoàn chỉnh + sheet "QĐ-…" của phụ lục hoàn chỉnh; có SW-KT rà, tối đa 2 vòng | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K15 | Báo kết quả: Run_Log kèm link file (chưa có kênh email) | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | K16 | WF-C hiện tại giữ làm dự phòng (xuất cả 3 file một lần, không AI) | chốt 17/12/2026 (13 mục theo mặc định, 4 mục người dùng điều chỉnh; kế hoạch gốc không ghi mục nào) |
| 17/12/2026 | Q1 | File hoàn chỉnh lưu trên máy, tự đồng bộ lên Drive thư mục "A- QUYẾT TOÁN" (HOAN_CHINH_FOLDER_ID), tên tùy ý; nhận file bằng dấu hồ sơ ẩn TTQT_ma_ho_so (thuộc tính ẩn trong file, ô "Mã hồ sơ" sheet Thong_Tin_Chung; báo cáo .docx WF-C2 xuất cũng mang dấu), dấu ẩn không làm hỏng file. WF-C2 tìm .xlsx (WF-C3 tìm .docx) sửa SAU lần xuất, loại bản gốc trong Ket_Qua, chọn file mới nhất có dấu đúng mã; không thấy thì dừng, báo; form có ô dán link chỉ định file | người dùng đồng ý đề xuất dấu hồ sơ, yêu cầu dấu ẩn không làm hỏng file |
| 17/12/2026 | Q2 | WF-C1 thêm sheet nội bộ "Thong_Tin_Chung" vào phụ lục (không dán vào Word), chứa mọi thông tin báo cáo cần mà PL01–PL04 không có; báo cáo, quyết định chỉ tham chiếu phụ lục | "Đồng ý" |
| 17/12/2026 | Q3 | Ho_So_Mau là thư mục con của 03_Mau_bieu (con Nhom_B, Nhom_C). Liet_Ke_Mau chỉ lấy file trực tiếp trong 03_Mau_bieu nên không lẫn. WF-L quét mọi thư mục con của Phap_Luat: không chạy lại WF-L. Q3a: trong Nhom_B, Nhom_C nhận vai trò file theo nội dung (dòng đầu "BÁO CÁO"/"QUYẾT ĐỊNH", .xlsx là phụ lục), không cần đặt tên theo quy ước | người dùng chốt |
| 17/12/2026 | Q4 | Nhóm A dùng bộ mẫu nhóm B | người dùng chốt |
| 17/12/2026 | Q5 | Không giữ bản trước khi AI sửa; sheet AI_Sua / danh sách cuối văn bản ghi đủ cũ → mới | người dùng chốt |
| 17/12/2026 | Q6 | Quy tắc mới: phụ lục hoàn chỉnh là nguồn số liệu cho báo cáo; báo cáo hoàn chỉnh là nguồn cho quyết định (thay quy tắc 28/11/2026 "WF-C tính từ tab hệ thống" cho luồng 3 bước) | người dùng chốt |
| 19/12/2026 | Q7 | Chặn AI nhầm ô: A (lời nhắc: không sửa dữ liệu hồ sơ bằng hiểu biết ngoài, chép nguyên văn đoạn sai), B (code: đoạn sai phải có trong ô, giữ ≥ 50% nội dung) | đồng ý A, B |
| 20/12/2026 | Q8 | Chốt kế hoạch không chờ chạy thật: bước 4, 5, 6 xong; việc còn lại sang Việc mở mục 8 thiết kế | "cái nào gọn rồi thì chốt luôn, đừng đợi kiểm thử trên hồ sơ thật" |

## Các bước

Cách làm (kế hoạch gốc): một phiên làm tuần tự (các bước phụ thuộc nhau), dễ trước khó sau; mỗi bước: sửa → thử cục bộ → đẩy n8n → dong-bo → kiem → tài liệu → commit + push. Chỉ dùng agent phụ cho việc độc lập, đọc nhiều, chỉ cần kết luận.

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B0 | Chốt Q1; người dùng tạo 03_Mau_bieu/Ho_So_Mau (2 bộ); thêm Config HO_SO_MAU_FOLDER_ID, HOAN_CHINH_FOLDER_ID (= A- QUYẾT TOÁN) | người dùng | xong | Claude Code | 19/12/2026 | 252c47e | Đọc Config | Người dùng tạo Ho_So_Mau (Nhom_C có một bộ; Nhom_B còn trống); WF-S15 tạm thêm 2 khóa Config, tạo tab Khung_Tham_Chieu, đã archive |
| B1 | WF-C1: phần phụ lục của WF-C thành workflow riêng (Form + Execute), sheet Thong_Tin_Chung, dấu hồ sơ | B0 | xong | Claude Code | 17/12/2026 | e431ef7 | Chạy TEST-DS08 (exec 13933); kiểm gói OOXML, openpyxl, LibreOffice | WF-C1 WJJqyR3XwZ0XecLn gọi WF-C che_do phu_luc (không tách code); Thong_Tin_Chung: A thông tin dự án, B từng đoạn báo cáo, khóa = đầu đoạn mẫu #thứ tự, cột E chuyên viên sửa |
| B2 | WF-R: node kiểm điều kiện + gọi WF-C1; thử pinData; hỏi rồi publish | B1 | xong | Claude Code | 19/12/2026 | 9081236, b5ef17d | pinData exec 14417, 14418 | Nhánh Kiem_Xuat → Quyet_Xuat → Goi_WF_C1, tab Xuat_Tu_Dong; người dùng đồng ý, publish WF-C, WF-C1, WF-R |
| B3a | SW-KT phần code: đọc file thành ô/đoạn, áp sửa giữ định dạng, chặn sửa số, đánh dấu, kiểm cấu trúc | — | xong | Claude Code | 19/12/2026 | 811a1d5 | test/thu_sw_kt.js (24 ca); file TEST-DS08: ExcelJS, openpyxl, LibreOffice mở được | Doc_File, Ap_Sua (khối `// <ooxml>` giống hệt, kiem_cau_truc so). Phụ lục ~3.400 ô (~310 nghìn ký tự JSON): gửi AI theo sheet, bỏ ô số không cần |
| B3b | Khung tham chiếu từ Ho_So_Mau; lưu và dùng lại | B0 | xong | Claude Code | 19/12/2026 | 252c47e | Chạy thật exec 14521 (ghi 3 dòng), 14522 (dùng lại, không gọi AI), 14523 (Nhom_B trống) | SW-KM_Khung_Mau QUpYzgeCZwQWl7tO; Nhom_C: 17.924 token vào, 3.361 ra, khóa miễn phí. Không cần agent phụ. Nhóm A, B chưa có khung |
| B3c | SW-KT phần AI: AI1, AI2 (cặp free/trả phí), vòng ≤ 2, Run_Log token; nối WF-C1 | B3a, B3b | xong | Claude Code | 19/12/2026 | 7547a17, a82c41e, 4c65410 | Chạy thật exec 14527, 14539 → 14541 phụ lục TEST-DS08 | SW-KT_Kiem_Tra_AI 8HdFigeBNN0FQNM6; ~26k token vào mỗi lượt AI1, 2 vòng ~53k, khóa miễn phí. Publish SW-KM, SW-KT, WF-C1 ngày 20/12/2026 (người dùng: "Ok") |
| B4 | WF-C2: đọc phụ lục hoàn chỉnh, điền mẫu báo cáo (dien1212), dán BC-…, đối chiếu số, SW-KT | B1, B3c | xong | Claude Code | 20/12/2026 | ea3b1e4, 35451dd | test/thu_wfc2.js; chạy cục bộ TEST-DS08; phụ lục thật bộ Suối Tiên đọc số đúng | WF-C che_do bao_cao (docPhuLucHC, apPhuLucHC, theoPL, doiChieuHC; Chon_Mau PL_HC; Dan_Phu_Luc_Word pl_hc); WF-C2 6Zjmhio0auPjwz5d. Publish WF-C2 20/12/2026 (rà soát kho C9) |
| B5 | WF-C3: đọc báo cáo hoàn chỉnh, điền mẫu quyết định, dán QĐ-…, đối chiếu số, SW-KT | B4 | xong | Claude Code | 20/12/2026 | 7945c04 | test/thu_wfc2.js (26 ca mới); chạy cục bộ: báo cáo sửa nợ phải trả → quyết định ghi số mới | WF-C che_do quyet_dinh (docBaoCaoHC, apBaoCaoHC, doiChieuQD; Chon_Mau BC_HC; ganDauWord); WF-C3 FxyAHw1r5YGsLJuK. Khác kế hoạch: chưa dùng Gemini cho số code không đọc được (lấy theo phụ lục, ghi chú); sheet QĐ-… đi kèm file phụ lục. Publish WF-C3 20/12/2026 (C9) |
| B6 | Tài liệu: thiết kế mục 1, 2, 4; huong_dan_van_hanh; CLAUDE.md | từng bước | xong | Claude Code | 20/12/2026 | 8252829 | npm run kiem | AGENTS.md không cần sửa |

## Phiên làm việc

Mới nhất trên. Chép từ "Nhật ký thực hiện" của kế hoạch gốc; trước 20/12/2026 chưa có mẫu sổ nên không tách cột lỗi.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20/12/2026 | Claude Code | Đ2 rà soát kho | Chuyển kế hoạch gốc sang mẫu sổ (file này), sửa các chỗ trỏ | npm run kiem đạt | — | — | — |
| 20/12/2026 | Claude Code | B4, B5, B6 | Chốt kế hoạch (Q8): việc còn lại sang Việc mở thiết kế mục 8: chạy thật trọn luồng với hồ sơ TEST mới, Gemini cho số báo cáo code không đọc được, khung nhóm A, B (Ho_So_Mau/Nhom_B trống) | npm run kiem đạt | — | — | Người dùng chạy thật trọn luồng |
| 20/12/2026 | Claude Code | B5 | WF-C che_do quyet_dinh (báo cáo hoàn chỉnh thắng phụ lục; đối chiếu sheet QĐ-…, số then chốt, nguồn vốn); WF-C3 tạo trên n8n; người dùng đồng ý, đẩy WF-C (tự publish) | 26 ca mới thu_wfc2; chế độ form, phu_luc giữ nguyên từng byte, bao_cao chỉ thêm dấu (LibreOffice mở, lưu lại giữ dấu) | — | — | B6 |
| 20/12/2026 | Claude Code | B4 | WF-C che_do bao_cao (đoạn theo cột E Thong_Tin_Chung, ô trống bỏ đoạn, đoạn thiếu gắn [CẦN KIỂM TRA]; bảng Word theo sheet BC-…; đối chiếu số cuối báo cáo); WF-C2 tạo trên n8n; đẩy WF-C (tự publish) | thu_wfc2; cục bộ TEST-DS08 đúng; phụ lục thật Suối Tiên đọc số đúng | WF-C2 chạy thật dừng vì file lập tay không có dấu | Đúng thiết kế (không phải lỗi) | Cần một hồ sơ có phụ lục WF-C1 xuất rồi chuyên viên sửa |
| 19/12/2026 | Claude Code | B3c | Người dùng đồng ý chặn A, B; WF-C1 nháp nối SW-KT | exec 14539 → 14541: sửa 4, 3 chỗ nhầm ô thành ghi chú, 52.749/1.367 token | — | — | Publish SW-KM, SW-KT, WF-C1 |
| 19/12/2026 | Claude Code | B3c | Dựng SW-KT_Kiem_Tra_AI (AI1/AI2 cặp khóa miễn phí, ≤ 2 vòng, ghi chú, ghi đè file, Run_Log) | exec 14527 phụ lục TEST-DS08: 52.102 token vào / 1.149 ra, 12 giây; sửa đúng 2 chỗ | 3 chỗ AI nhầm ô (thay trích yếu bằng tên cơ quan) | Đã khắc phục bằng chặn A, B (Q7) | Nối WF-C1 |
| 19/12/2026 | Claude Code | B3a | SW-KT phần code (Doc_File, Ap_Sua, tô vàng, sheet AI_Sua / danh sách cuối Word, kiểm cấu trúc) | thu_sw_kt 24 ca; file TEST-DS08 | — | — | B3b |
| 19/12/2026 | Claude Code | B0, B3b | Người dùng tạo Ho_So_Mau; thêm Config, tab Khung_Tham_Chieu; SW-KM tóm bộ mẫu Nhom_C thành khung PL/BC/QD | exec 14521, 14522, 14523 | — | — | B3c |
| 19/12/2026 | Claude Code | K8 | Người dùng chốt: AI2 không được đổi bất kỳ chữ số nào | — | — | — | — |
| 19/12/2026 | Claude Code | B2 | WF-R tự gọi WF-C1 (4 điều kiện); người dùng đồng ý, publish WF-C, WF-C1, WF-R | pinData exec 14417, 14418 | — | — | B3a |
| 17/12/2026 | Claude Code | B1 | WF-C chế độ chỉ phụ lục + trigger Tu_WF_C1, sheet Thong_Tin_Chung, dấu hồ sơ ẩn; WF-C1 tạo mới | exec 13933 TEST-DS08; kiểm gói OOXML, openpyxl, LibreOffice | — | — | B2 |
| 17/12/2026 | Claude Code | Q1–Q5 | Người dùng chốt Q2–Q5; Q1 đề xuất nhận file bằng dấu hồ sơ | — | — | — | Chốt Q1 |
| 17/12/2026 | Claude Code | lập kế hoạch | Lập kế hoạch, chốt 13 mục theo mặc định + 4 mục người dùng điều chỉnh | — | — | — | Chờ Q1–Q5 |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có; việc còn lại ở Việc mở mục 8 `docs/thiet_ke_quy_trinh.md`)

## Thiết kế kỹ thuật (giữ từ kế hoạch gốc)

- **WF-C1_Xuat_Phu_Luc**: trigger Execute (WF-R gọi) + Form. Tái dùng code WF-C (chuanBi + phuLuc của Soan_File, Dung_Phu_Luc điền mẫu .xlsx của Phòng). Không tạo Word. Gọi SW-KT. Ghi Run_Log (link file, dấu Findings đã xuất).
- **WF-R**: node Code kiểm điều kiện (không "Mới", yên 5 phút, dấu Findings khác lần xuất trước, không có lần xuất đang chạy) → Execute WF-C1 (không chờ).
- **SW-KT_Kiem_Tra_AI** (dùng chung cho cả 3 bước), đầu vào: file (.xlsx/.docx), loại (PL/BC/QD), dossier_id, nhóm:
  1. Code đọc file thành danh sách ô/đoạn có mã (sheet!ô hoặc đoạn số), đánh dấu ô số, ô công thức (cấm sửa).
  2. Lấy khung tham chiếu của bộ mẫu cùng nhóm (SW-KM; chưa có hoặc bộ mẫu đổi thì AI tóm một lần).
  3. AI1 (MODEL_MANH, free trước): đối chiếu → JSON {van_de[]: ma, o_doan, mo_ta, de_xuat, loai: chu|so|ghi_chu}.
  4. AI2 (MODEL_MANH, free trước): chỉ nhận vấn đề loại chữ → JSON {sua[]: ma, cu, moi, ly_do}.
  5. Code áp sửa: chỉ ô/đoạn chữ, giữ kiểu; từ chối sửa ô số/công thức, thêm/bớt dòng, cột, đoạn; kiểm cấu trúc.
  6. AI1 kiểm lại → đạt thì dừng; chưa đạt và còn lượt (≤ 2 vòng) thì về bước 4.
  7. Ghi dấu chỗ sửa (tô màu + AI_Sua/danh sách cuối), xuất file, Run_Log (token, khóa dùng, số vòng, việc còn tồn).
- **WF-C2_Xuat_Bao_Cao**: Form dossier_id (+ link tùy chọn) → tìm phụ lục hoàn chỉnh (Q1) → đọc phụ lục thành dữ liệu S → dien1212 điền mẫu báo cáo → Dan_Phu_Luc_Word dán sheet "BC-…" → đối chiếu số báo cáo với phụ lục → SW-KT → Ket_Qua.
- **WF-C3_Xuat_Quyet_Dinh**: Form → tìm báo cáo + phụ lục hoàn chỉnh → đọc số trong báo cáo (giá trị quyết toán, nguồn vốn, công nợ, tài sản, đơn vị tiếp nhận…) → điền mẫu quyết định → sheet "QĐ-…" → đối chiếu số → SW-KT → Ket_Qua.

Ước tính token Gemini (một hồ sơ, xấu nhất 2 vòng, kế hoạch gốc): phụ lục khoảng 300 nghìn token vào; báo cáo khoảng 250–300 nghìn; quyết định khoảng 100 nghìn; cộng khoảng 0,6–0,8 triệu vào, 0,1 triệu ra; có khung tham chiếu lưu sẵn thì giảm khoảng một nửa. Đo thật: phụ lục TEST-DS08 khoảng 53 nghìn vào cho 2 vòng.
