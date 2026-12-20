# Kế hoạch: xuất kết quả 3 bước (phụ lục → báo cáo → quyết định) có AI rà soát

Tạo 17/12/2026 theo yêu cầu người dùng. **Phiên mới tiếp tục việc này: đọc file này trước, xem bảng "Trạng thái" (mục 6), làm bước đầu tiên chưa xong.** Xong mỗi bước: đánh dấu [x], ghi ngày, commit + push ngay (để phiên sau biết đang ở đâu).

## 1. Mục tiêu (người dùng chốt 17/12/2026)

- Phụ lục được hoàn chỉnh căn cứ Findings (đã quyết) và bộ hồ sơ mẫu thực tế mới nhất.
- Báo cáo được hoàn chỉnh căn cứ CHỈ trên phụ lục đã được chuyên viên hoàn chỉnh và mẫu ở 03_Mau_bieu.
- Quyết định được hoàn chỉnh căn cứ trên báo cáo đã được chuyên viên hoàn chỉnh và mẫu ở 03_Mau_bieu.

Luồng:

1. WF-R (5 phút/lần) thấy Findings không còn dòng "Mới" (kể cả R15), Findings yên 5 phút và có thay đổi so với lần xuất trước → gọi **WF-C1** dựng phụ lục (.xlsx) theo mẫu 03_Mau_bieu.
2. **WF-KT** rà phụ lục: AI1 (review) đối chiếu Findings + bộ hồ sơ mẫu cùng nhóm → danh sách điểm chưa hợp lý → AI2 (sửa) sửa trực tiếp vào file, không đổi bố cục, định dạng → AI1 kiểm lại, góp ý; tối đa 2 vòng → phụ lục ra Ket_Qua.
3. Chuyên viên tải phụ lục về máy, sửa, hoàn chỉnh, đưa lại lên Drive (xem câu hỏi Q1).
4. Chuyên viên gọi **WF-C2** (form): WF tự tìm phụ lục đã hoàn chỉnh → dựng báo cáo theo mẫu → WF-KT rà (tối đa 2 vòng) → báo cáo ra Ket_Qua. Nhóm A, B chỉ xuất báo cáo Tổ thẩm tra.
5. Chuyên viên hoàn chỉnh báo cáo, gọi **WF-C3** (form): dùng báo cáo đã hoàn chỉnh + sheet "QĐ-…" của phụ lục hoàn chỉnh + mẫu → dự thảo quyết định → WF-KT rà (tối đa 2 vòng) → Ket_Qua.

## 2. Quyết định đã chốt (17/12/2026)

| Mục | Chốt |
| --- | --- |
| Thư mục mẫu | "Mau_Bieu"/"Bieu_Mau" = Phap_Luat/03_Mau_bieu (MAU_BIEU_FOLDER_ID), chọn mẫu theo tên như WF-C hiện tại |
| Kích hoạt WF-C1 | Tự động từ WF-R: không còn "Mới" (kể cả R15), Findings yên 5 phút, Findings đổi so với lần xuất trước; khóa khi đang chạy |
| Định dạng phụ lục | .xlsx vào Ket_Qua |
| Findings đổi sau khi đã sửa phụ lục | WF-C1 tạo phụ lục mới, bản cũ giữ; AI1 liệt kê chỗ khác nhau để chuyên viên chép tay |
| Hồ sơ mẫu | Thư mục mới Ho_So_Mau: 1 bộ nhóm B, 1 bộ nhóm C (bộ người dùng ưng ý nhất), Word/Excel. Nhóm A dùng bộ nhóm B (xem Q4) |
| Khung tham chiếu | Lần đầu đọc bộ mẫu thì AI tóm thành khung (bố cục, cách ghi), lưu lại dùng cho mọi lần sau; bộ mẫu đổi thì tóm lại |
| AI1 đối chiếu | Phụ lục phản ánh đúng Findings Chấp nhận, không đưa Findings Bỏ qua; bố cục, cách ghi theo hồ sơ mẫu; chỗ bất hợp lý về chữ. Vấn đề mới ngoài Findings: chỉ ghi chú, không tự sửa |
| AI2 sửa | Chỉ sửa chữ, KHÔNG làm đổi bất kỳ chữ số nào: số tiền, ngày tháng, số hiệu văn bản, số thứ tự (người dùng chốt 19/12/2026, thay quy tắc ngày 17/12/2026 "không sửa số tiền"). Ap\_Sua từ chối mọi đề xuất làm đổi dãy chữ số; chỗ bị từ chối và số nghi sai ghi vào AI\_Sua / danh sách cuối Word để chuyên viên sửa |
| Đánh dấu chỗ AI sửa | Excel: tô màu ô + sheet "AI_Sua" (ô, cũ → mới, lý do). Word: tô vàng đoạn sửa + danh sách cuối văn bản |
| Hết 2 vòng chưa đạt | Vẫn xuất, kèm danh sách việc còn tồn |
| Model | AI1 và AI2 đều Gemini MODEL_MANH (Config), hai lần gọi riêng, lời nhắc riêng: tách quyền review và quyền sửa. Khóa miễn phí trước (cặp X_Free) |
| Báo cáo | Chỉ dùng thông tin từ phụ lục đã hoàn chỉnh (xem Q2 về thông tin không có trong phụ lục) |
| Nhóm A, B | Chỉ xuất báo cáo Tổ thẩm tra (không xuất báo cáo Phòng nội bộ) |
| Quyết định | Số từ báo cáo hoàn chỉnh + sheet "QĐ-…" của phụ lục hoàn chỉnh; có WF-KT rà, tối đa 2 vòng |
| Báo kết quả | Run_Log kèm link file (chưa có kênh email) |
| WF-C hiện tại | Giữ làm dự phòng (xuất cả 3 file một lần, không AI) |
| Q2 Sheet thông tin chung | Đồng ý (17/12/2026): WF-C1 thêm sheet nội bộ "Thong_Tin_Chung" vào phụ lục (không dán vào Word), chứa mọi thông tin báo cáo cần mà PL01–PL04 không có; báo cáo, quyết định chỉ tham chiếu phụ lục |
| Q3 Ho_So_Mau | Thư mục con của 03_Mau_bieu: 03_Mau_bieu/Ho_So_Mau (đề xuất con Nhom_B, Nhom_C). Liet_Ke_Mau chỉ lấy file trực tiếp trong 03_Mau_bieu nên không lẫn. Lưu ý: WF-L quét mọi thư mục con của Phap_Luat, không chạy lại WF-L |
| Q4 Nhóm A | Dùng bộ mẫu nhóm B |
| Q5 Bản trước AI | Không giữ; sheet AI_Sua / danh sách cuối văn bản ghi đủ cũ → mới |
| Quy tắc mới | Phụ lục hoàn chỉnh là nguồn số liệu cho báo cáo; báo cáo hoàn chỉnh là nguồn cho quyết định (thay quy tắc 28/11/2026 "WF-C tính từ tab hệ thống" cho luồng 3 bước) |

## 3. Câu hỏi (Q1 đã chốt)

- Q1 — ĐÃ CHỐT (người dùng đồng ý đề xuất dấu hồ sơ, yêu cầu dấu ẩn không làm hỏng file; người dùng trả lời 17/12/2026: bản hoàn chỉnh lưu trên máy, tự đồng bộ lên Drive thư mục "A- QUYẾT TOÁN" 1IrY50WPKC2x3cYfow7ZXozNDCMlgIdHc, tên file có thể đổi tùy ý). Đề xuất chờ chốt: nhận file bằng "dấu hồ sơ" thay vì tên —
  WF-C1 ghi dấu vào phụ lục (ô "Mã hồ sơ" ở sheet Thong_Tin_Chung + thuộc tính ẩn TTQT_ma_ho_so trong file; WF-C2 ghi thuộc tính ẩn vào báo cáo .docx). Excel, Word giữ nguyên dấu khi lưu, đổi tên, Lưu thành.
  WF-C2 tìm file .xlsx (WF-C3 tìm .docx báo cáo) sửa SAU lần xuất của WF, loại bản gốc chưa sửa trong Ket_Qua, tải vài file mới nhất, chọn file mới nhất có dấu đúng mã hồ sơ; ghi Run_Log tên file đã dùng.
  Không thấy thì dừng, báo; form có ô dán link để chỉ định file khi cần.
- Q3a. Trong Ho_So_Mau/Nhom_B, Nhom_C nhận vai trò file theo nội dung (dòng đầu "BÁO CÁO"/"QUYẾT ĐỊNH", .xlsx là phụ lục), không cần đặt tên theo quy ước.

## 4. Thiết kế kỹ thuật (tóm tắt)

- **WF-C1_Xuat_Phu_Luc**: trigger Execute (WF-R gọi) + Form. Tái dùng code WF-C hiện có: chuanBi + phuLuc (Soan_File) và Dung_Phu_Luc (điền mẫu .xlsx của Phòng). Không tạo Word. Gọi SW-KT. Ghi Run_Log (link file, dấu Findings đã xuất).
- **WF-R**: node Code mới kiểm điều kiện (không "Mới", yên 5 phút, dấu Findings khác lần xuất trước, không có lần xuất đang chạy) → Execute WF-C1 (không chờ). Phải publish lại WF-R (hỏi trước).
- **SW-KT_Kiem_Tra_AI** (dùng chung cho cả 3 bước), đầu vào: file (.xlsx/.docx), loại (PL/BC/QD), dossier_id, nhóm:
  1. Code đọc file thành danh sách ô/đoạn có mã (sheet!ô hoặc đoạn số), đánh dấu ô số, ô công thức (cấm sửa).
  2. Lấy khung tham chiếu của bộ mẫu cùng nhóm (đã tóm và lưu; chưa có hoặc bộ mẫu đổi thì gọi AI tóm một lần).
  3. AI1 (MODEL_MANH, free trước): đối chiếu → JSON {van_de[]: ma, o_doan, mo_ta, de_xuat, loai: chu|so|ghi_chu}.
  4. AI2 (MODEL_MANH, free trước): chỉ nhận vấn đề loại chữ → JSON {sua[]: ma, cu, moi, ly_do}.
  5. Code áp sửa: chỉ ô/đoạn chữ, giữ kiểu; từ chối sửa ô số/công thức, từ chối thêm/bớt dòng, cột, đoạn; kiểm cấu trúc (như kiemWord của test/chay_wfc.js).
  6. AI1 kiểm lại → đạt thì dừng; chưa đạt và còn lượt (≤ 2 vòng) thì về bước 4.
  7. Ghi dấu chỗ sửa (tô màu + AI_Sua/danh sách cuối), xuất file, Run_Log (token, khóa dùng, số vòng, việc còn tồn).
- **WF-C2_Xuat_Bao_Cao**: Form dossier_id (+ link tùy chọn) → tìm phụ lục hoàn chỉnh (Q1) → code đọc phụ lục thành dữ liệu S (module mới đọc theo tiêu đề cột như loaiSheet của Dung_Phu_Luc) → dien1212 (Soan_File) điền mẫu báo cáo → Dan_Phu_Luc_Word dán sheet "BC-…" → code đối chiếu số báo cáo với phụ lục → SW-KT → Ket_Qua.
- **WF-C3_Xuat_Quyet_Dinh**: Form → tìm báo cáo + phụ lục hoàn chỉnh → code đọc số trong báo cáo (giá trị quyết toán, nguồn vốn, công nợ, tài sản, đơn vị tiếp nhận…; chỗ code không đọc được thì Gemini bóc tách, không tính) → điền mẫu quyết định → dán sheet "QĐ-…" → đối chiếu số → SW-KT → Ket_Qua.
- Config mới: HO_SO_MAU_FOLDER_ID, HOAN_CHINH_FOLDER_ID (theo Q1, Q3). Credentials chỉ 4 cái đã có.

## 5. Ước tính token Gemini (một hồ sơ, xấu nhất 2 vòng)

Phụ lục khoảng 300 nghìn token vào; báo cáo khoảng 250–300 nghìn; quyết định khoảng 100 nghìn; cộng khoảng 0,6–0,8 triệu token vào, khoảng 0,1 triệu ra. Có khung tham chiếu lưu sẵn thì giảm khoảng một nửa. Đo thật ở giai đoạn 3 (Run_Log ghi token từng lần gọi).

## 6. Trạng thái (dễ trước, khó sau) — ĐÃ XONG 20/12/2026

Cách làm: một phiên làm tuần tự (các bước phụ thuộc nhau). Chỉ dùng agent phụ cho việc độc lập, đọc nhiều, chỉ cần kết luận: (a) đọc 2 bộ hồ sơ mẫu để soạn bản nháp khung tham chiếu và lời nhắc AI1; (b) rà độc lập code SW-KT và node mới của WF-R trước khi publish. Mỗi bước: sửa → thử cục bộ → đẩy n8n → dong-bo → kiem → tài liệu → commit + push.

| # | Bước | Độ khó | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- |
| 0 | Chốt Q1 (Q2–Q5 đã chốt); người dùng tạo 03_Mau_bieu/Ho_So_Mau (2 bộ); thêm khóa Config HO_SO_MAU_FOLDER_ID, HOAN_CHINH_FOLDER_ID (= A- QUYẾT TOÁN) | Dễ | người dùng | [x] 19/12: người dùng tạo Ho_So_Mau (Nhom_C có bộ Diên Sơn; Nhom_B còn trống); WF-S15 tạm thêm 2 khóa Config, tạo tab Khung_Tham_Chieu, đã archive |
| 1 | WF-C1: tách phần phụ lục của WF-C thành workflow riêng (Form + Execute), sheet Thong_Tin_Chung (nếu Q2 đồng ý); thử TEST-DS08 | Dễ | 0 | [x] 17/12: WF-C1 WJJqyR3XwZ0XecLn gọi WF-C che\_do phu\_luc (không tách code, WF-C dùng chung); Thong_Tin_Chung (A thông tin dự án, B từng đoạn báo cáo, khóa = đầu đoạn mẫu #thứ tự, cột E chuyên viên sửa); dấu TTQT_ma_ho_so; chạy TEST-DS08 13933 xong. Còn: Ket_Qua chưa trả file_id cho SW-KT (thêm ở bước 3c) |
| 2 | WF-R: node kiểm điều kiện + gọi WF-C1; thử bằng pinData; hỏi rồi publish | Vừa | 1 | [x] 19/12: nhánh Kiem\_Xuat → Quyet\_Xuat → Goi\_WF\_C1 trong bản nháp WF-R, tab Xuat\_Tu\_Dong, WF-C1 ghi kết quả; thử pinData 14417, 14418 đúng. Người dùng đồng ý, đã publish WF-C, WF-C1, WF-R |
| 3a | SW-KT phần code: đọc file thành ô/đoạn, áp sửa giữ định dạng, chặn sửa số, đánh dấu, kiểm cấu trúc; ca thử trong test/ | Vừa | — | [x] 19/12: nodes/SW-KT/Doc_File.js, Ap_Sua.js (khối `// <ooxml>` giống hệt, kiem_cau_truc so), test/thu_sw_kt.js (24 ca, vào npm run kiem); thử trên phụ lục, báo cáo TEST-DS08 xuất cục bộ: ExcelJS, openpyxl, LibreOffice mở được. Chưa có workflow SW-KT trên n8n (dựng ở 3c). Chặn sửa mọi dãy chữ số (số tiền, ngày, số hiệu): người dùng chốt 19/12. Lưu ý 3c: phụ lục ~3.400 ô (~310 nghìn ký tự JSON), cần gửi AI theo sheet, bỏ ô số không cần |
| 3b | Khung tham chiếu từ Ho_So_Mau (agent phụ đọc bộ mẫu, soạn nháp); lưu và dùng lại | Vừa | 0 | [x] 19/12: workflow con SW-KM_Khung_Mau QUpYzgeCZwQWl7tO (publish 20/12 cùng SW-KT; SW-KT gọi qua Tu_SW_KT với nhom, dossier_id): code đọc bộ mẫu thành dàn ý (số tiền thay &lt;số&gt;), Gemini MODEL_MANH tóm khung PL/BC/QD (khóa miễn phí trước), lưu tab Khung_Tham_Chieu theo dấu bộ mẫu; lần sau cùng dấu trả khung đã lưu không gọi AI. Chạy thật Nhom_C: 17.924 token vào, 3.361 ra, khóa miễn phí. Không cần agent phụ (AI trong workflow tự tóm). Lưu ý 3c: publish SW-KM cùng lúc SW-KT (workflow được gọi phải publish); nhóm A, B chưa có khung |
| 3c | SW-KT phần AI: AI1, AI2 (cặp free/trả phí), vòng ≤ 2, Run_Log token; nối vào WF-C1; thử phụ lục TEST-DS08, đo token | Khó | 3a, 3b | [x] 19/12: SW-KT_Kiem_Tra_AI 8HdFigeBNN0FQNM6; chặn AI nhầm ô (người dùng đồng ý A, B); WF-C1 nháp nối Goi_SW_KT; chạy thật TEST-DS08: ~26k token vào mỗi lượt AI1, 2 vòng ~53k, khóa miễn phí. Publish SW-KM, SW-KT, WF-C1 ngày 20/12/2026 (người dùng: "Ok") |
| 4 | WF-C2: đọc phụ lục hoàn chỉnh thành S, điền mẫu báo cáo (dien1212), dán BC-…, đối chiếu số, SW-KT; thử bằng phụ lục người dùng sửa | Khó | 1, 3c | [x] 20/12 (chốt, người dùng 20/12: chưa cần chạy thật): WF-C che\_do bao\_cao (Soan\_File docPhuLucHC/apPhuLucHC/theoPL/doiChieuHC, Chon\_Mau vai trò PL\_HC, Dan\_Phu\_Luc\_Word binary pl\_hc) xong và thử cục bộ; WF-C2\_Xuat\_Bao\_Cao 6Zjmhio0auPjwz5d đã tạo (chưa publish). Còn: đẩy WF-C (đang publish → tự publish, chờ người dùng đồng ý), chạy thật TEST-DS08 với một phụ lục hoàn chỉnh trên Drive |
| 5 | WF-C3: đọc báo cáo hoàn chỉnh, điền mẫu quyết định, dán QĐ-…, đối chiếu số, SW-KT | Khó | 4 | [x] 20/12 (chốt, người dùng 20/12: chưa cần chạy thật): WF-C che\_do quyet\_dinh (Soan\_File docBaoCaoHC/apBaoCaoHC/doiChieuQD, đọc sheet QĐ-… vào qd; Chon\_Mau vai trò BC\_HC; báo cáo WF-C2 gắn dấu ganDauWord) thử cục bộ; WF-C3\_Xuat\_Quyet\_Dinh FxyAHw1r5YGsLJuK đã tạo (chưa publish). Khác kế hoạch: chưa dùng Gemini cho số code không đọc được (lấy theo phụ lục, ghi chú); mẫu quyết định không có chỗ dán nên sheet QĐ-… đi kèm ở file phụ lục. Đã đẩy WF-C 20/12 (người dùng: "Ok", tự publish bản 338f67d5). Còn: chạy thật trọn luồng với hồ sơ TEST mới (người dùng sẽ thử) |
| 6 | Tài liệu (thiet_ke mục 1, 3, 4; huong_dan_van_hanh), CLAUDE.md, AGENTS.md nếu cần; quy tắc mới mục 1 | Dễ | từng bước | [x] 20/12: thiet\_ke mục 1, 2, 4 (từng bước), huong\_dan\_van\_hanh mục "Luồng xuất 3 bước", CLAUDE.md; AGENTS.md không cần sửa |

## 7. Nhật ký thực hiện

| Ngày | Việc |
| --- | --- |
| 20/12/2026 | Chốt kế hoạch (người dùng: "cái nào gọn rồi thì chốt luôn, đừng đợi kiểm thử trên hồ sơ thật"): bước 4, 5, 6 xong. Việc còn lại chuyển sang Việc mở thiet\_ke mục 8: chạy thật trọn luồng với hồ sơ TEST mới, publish WF-C2/WF-C3 khi cần link form cố định, Gemini cho số báo cáo code không đọc được, khung nhóm A, B (Ho\_So\_Mau/Nhom\_B trống) |
| 20/12/2026 | Bước 5 (người dùng: "Ok, làm Bước 5 WF-C3"): WF-C che\_do quyet\_dinh (báo cáo hoàn chỉnh thắng phụ lục; đối chiếu sheet QĐ-…, số then chốt, nguồn vốn, ghi cuối quyết định); WF-C3 tạo trên n8n; 26 ca mới trong test/thu\_wfc2.js; chế độ form, phu\_luc giữ nguyên từng byte, bao\_cao chỉ thêm dấu (LibreOffice mở, lưu lại giữ dấu); thử cục bộ: báo cáo sửa nợ phải trả → quyết định ghi số mới, ngày báo cáo mới, ghi chú sheet QĐ-Công nợ lệch. Người dùng đồng ý, đã đẩy WF-C (tự publish) |
| 20/12/2026 | Bước 4 (người dùng: "Ok"): WF-C che\_do bao\_cao (đoạn theo cột E Thong\_Tin\_Chung, ô trống bỏ đoạn, đoạn thiếu gắn [CẦN KIỂM TRA]; bảng Word theo sheet BC-…; dán sheet của file hoàn chỉnh; đối chiếu số cuối báo cáo); WF-C2 tạo trên n8n; test/thu\_wfc2.js; thử cục bộ TEST-DS08 đúng. Đã đẩy WF-C (tự publish). Thử bằng phụ lục thật bộ Suối Tiên (A- QUYẾT TOÁN): đọc số đúng, đối chiếu với báo cáo thật không ra ghi chú sai; WF-C2 chạy thật dừng đúng (file lập tay không có dấu). Chưa chạy được trọn luồng: cần một hồ sơ có phụ lục WF-C1 xuất rồi chuyên viên sửa |
| 19/12/2026 | Bước 3c (tiếp): người dùng đồng ý chặn A (lời nhắc: không sửa dữ liệu hồ sơ bằng hiểu biết ngoài, chép nguyên văn đoạn sai) và B (code: đoạn sai phải có trong ô, giữ ≥ 50% nội dung); WF-C1 nháp nối SW-KT; chạy thật WF-C1 14539 → SW-KT 14541: sửa 4, 3 chỗ nhầm ô thành ghi chú, 52.749/1.367 token |
| 19/12/2026 | Bước 3c: dựng SW-KT_Kiem_Tra_AI (AI1/AI2 cặp khóa miễn phí, ≤ 2 vòng, ghi chú, ghi đè file, Run_Log); chạy thật 14527 phụ lục TEST-DS08: 52.102 token vào / 1.149 ra, 12 giây; sửa đúng 2 (Đia chất → địa chất), 3 chỗ AI nhầm ô thay trích yếu bằng tên cơ quan → đề xuất chặn, chưa nối WF-C1 |
| 17/12/2026 | Lập kế hoạch, chốt 13 mục theo mặc định + 4 mục người dùng điều chỉnh; chờ Q1–Q5 |
| 17/12/2026 | Bước 1 xong: WF-C chế độ chỉ phụ lục + trigger Tu_WF_C1, sheet Thong_Tin_Chung, dấu hồ sơ ẩn (kiểm gói OOXML, openpyxl, LibreOffice); WF-C1 tạo mới, chạy TEST-DS08 |
| 19/12/2026 | Bước 0, 3b: người dùng tạo Ho_So_Mau; thêm Config, tab Khung_Tham_Chieu; SW-KM_Khung_Mau tóm bộ mẫu Nhom_C thành khung PL/BC/QD, lưu và dùng lại (chạy thật 14521 ghi 3 dòng, 14522 dùng lại không gọi AI, 14523 Nhom_B trống) |
| 19/12/2026 | Người dùng chốt: AI2 không được đổi bất kỳ chữ số nào (thay "không sửa số tiền" ngày 17/12) |
| 19/12/2026 | Bước 3a: SW-KT phần code (Doc_File đọc ô/đoạn có mã, Ap_Sua áp sửa chữ giữ định dạng, tô vàng, sheet AI_Sua / danh sách cuối Word, kiểm cấu trúc và không gian tên); thử tự dựng + file TEST-DS08 |
| 19/12/2026 | Bước 2: WF-R tự gọi WF-C1 (4 điều kiện: hết dòng Mới gồm R15, file yên 5 phút, dấu Findings đổi, không đang xuất); thử pinData xong; người dùng đồng ý, đã publish WF-C, WF-C1, WF-R |
| 17/12/2026 | Người dùng chốt Q2–Q5; Q1: file hoàn chỉnh đồng bộ vào A- QUYẾT TOÁN, tên tùy ý → đề xuất nhận bằng dấu hồ sơ, chờ chốt |
