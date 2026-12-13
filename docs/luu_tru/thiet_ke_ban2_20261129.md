# Thiết kế quy trình chuẩn: Hệ thống hỗ trợ thẩm tra quyết toán vốn đầu tư (n8n + Gemini) – bản 2

Nov 23, 2026 · @Huy Le

Hệ thống lập dự thảo báo cáo thẩm tra, dự thảo quyết định và phụ lục cho một hồ sơ quyết toán tại một thời điểm; chuyên viên rà soát, ký và chịu trách nhiệm. Bản 2 gộp các đính chính và trạng thái triển khai vào thân tài liệu, bỏ phần đã lỗi thời (ba cổng duyệt bằng Sheets Trigger, Google Docs template, tên mẫu biểu cũ) và ghi lại các tối ưu đã áp dụng ngày 23/11/2026.

## 1. Nguyên tắc và khung pháp lý

- **Code tính, Gemini đọc.** Mọi phép cộng trừ, chênh lệch, tổng, đối chiếu, phí làm bằng Code node; số tiền là số nguyên, đơn vị đồng. Gemini chỉ phân loại tài liệu và bóc tách ra JSON.
- **Khung pháp lý cố định:** Nghị định 193/2026/NĐ-CP và Thông tư 73/2026/TT-BTC. Văn bản nằm trong thư mục Drive Phap\_Luat, đã nạp theo Điều vào tab Legal\_Store. Mọi dẫn chiếu phải có dòng tương ứng trong Legal\_Store.
- **Một hồ sơ một lần.** Thư mục Ho\_So chỉ chứa hồ sơ của một dự án, không lưu trữ lâu dài. Xuất báo cáo xong, WF-X xóa vĩnh viễn file và dữ liệu của hồ sơ đó.
- **Hệ thống chỉ lập dự thảo và cảnh báo.** Mọi phát hiện có trạng thái do chuyên viên đặt; chỗ thiếu dữ kiện ghi \[CẦN BỔ SUNG\] hoặc \[ĐIỀN TAY\].
- **Quy ước vận hành:** chỉ dùng 3 credentials GDrive\_TTQT, GSheets\_TTQT, Gemini\_TTQT; tên mô hình và Folder ID đọc từ Config\_He\_Thong; mọi dòng ghi có dossier\_id; chạy thử dùng dossier\_id bắt đầu bằng TEST-; không bật (publish) workflow khi chưa được đồng ý.
- Hồ sơ là tài liệu công khai nên không đặt bước bảo mật riêng; không xét dự án quan trọng quốc gia.

## 2. Luồng chạy một hồ sơ

Mục tiêu là một lần bấm (WF-0) chạy từ bước 2 đến bước 5; hiện từng bước chạy tay bằng form với dossier\_id cho đến khi các workflow con chạy đúng với hồ sơ thật.

1. **Chuẩn bị (chuyên viên):** bỏ hồ sơ vào Ho\_So; nhập tab Thong\_Tin\_Du\_An, Nguon\_Von, Von\_Theo\_Nam (sẽ tự bóc từ Mẫu 01, 03, 07/QTDA ở giai đoạn sau).
2. **Liệt kê và lọc file (WF-0):** lấy pdf, docx, xlsx; bỏ file tạm, bản nháp, file trùng mã băm; ghi File\_Queue.
3. **Bóc tách từng file (SW-File\_Boc\_Tach):** mỗi file một lượt gọi; ghi Index\_Manifest, Exact\_Store, Raw\_\*, Review\_Flags, Run\_Log.
4. **Đối chiếu (WF-B\_Quy\_Tac\_Doi\_Chieu):** chạy quy tắc mục 5 bằng code; ghi Findings và Locked\_Numbers.
5. **Soạn và xuất (WF-C\_Soan\_Bao\_Cao):** dựng 2 file Word và 1 file Excel bằng code, tải lên thư mục XUAT\_FOLDER\_ID.
6. **Rà soát (chuyên viên):** xem Review\_Flags, đặt trạng thái Findings (Chấp nhận / Bỏ qua, kèm ghi chú), sửa số nếu cần, chạy lại bước 4 và 5. Chạy lại WF-B không làm mất trạng thái đã đặt.
7. **Dọn dẹp (WF-X\_Don\_Dep):** khi báo cáo đã đúng ý, xóa vĩnh viễn file trong Ho\_So và mọi dòng của dossier\_id; giữ Legal\_Store, Run\_Log và thư mục file xuất.

WF-L (nạp pháp luật) chạy riêng, chỉ khi thư mục Phap\_Luat có văn bản mới.

## 3. Workflow trên n8n

Ba workflow con đã chạy thử bằng dữ liệu giả lập ngày 23/11/2026 (không ghi vào Sheets, Drive); chưa chạy với hồ sơ thật, chưa bật workflow nào.

| Workflow | ID | Việc làm | Trạng thái |
| --- | --- | --- | --- |
| WF-L\_Nap\_Phap\_Luat (tên cũ BotTTQT) | Z0IdUlqh5fdnUrg8 | Nạp văn bản trong Phap\_Luat, tách theo Điều và Mẫu biểu, ghi Legal\_Store | Đã nạp NĐ 193/2026, TT 73/2026. Chưa chạy lại: bản hiện tại quét mọi thư mục con nên sẽ nạp cả mẫu báo cáo (03\_Mau\_bieu) vào Legal\_Store |
| WF-0\_Chay\_Tron\_Goi | czqPrXmPS1j2QtWM | Form dossier\_id; quét Ho\_So mọi cấp thư mục (trừ Ket\_Qua), lọc trùng md5, bỏ file đã bóc ở lần chạy trước; file > 40 MB hoặc tên thuộc nhóm không cần (bản vẽ, biện pháp, nhật ký, vật liệu, năng lực…) chỉ xem ảnh trang đầu rồi ghi Review\_Flags FILE\_LON (Cao: cần đọc, Thấp: không cần cho quyết toán); file còn lại gọi SW-File lần lượt từng file, file lỗi Gemini bóc lại theo vòng (chờ 3 phút, tối đa 3 vòng); tổng hợp Thong\_Tin\_Du\_An, Nguon\_Von, Von\_Theo\_Nam, phan\_bo\_json, danh\_muc\_vb\_json; ghi Run\_Log | Đã chạy thật với hồ sơ TEST-DS03 (24/11); chưa nối WF-B, WF-C 26/11: chạy theo đợt, mỗi lần tối đa 100 file mới (Gom\_File, hằng LO; lên 100 sau khi project Gemini lên Tier 1); chạy lại cùng mã để làm đợt tiếp. |
| SW-File\_Boc\_Tach | viain8livEBq0Q6N | Xử lý một file: Excel đọc bằng code (AI chỉ nhận diện cột), PDF/DOCX bóc tách bằng Gemini | Đã chạy thật với TEST-DS03; đọc mọi sheet Excel (Mẫu 01–04, 07/QTDA), Gemini bóc thêm nghiệm thu, khởi công, dự toán, văn bản dẫn chiếu; Gemini lỗi thì thử lại 5 lần và trả trang\_thai cho WF-0 26/11: hai mô hình. Gop\_Config chọn MODEL\_BOC theo tên file: hợp đồng, phụ lục, QĐ phê duyệt/điều chỉnh dự án, KQ LCNT/chỉ định thầu, mẫu QTDA → MODEL\_MANH; còn lại MODEL\_RE. Lần đọc rẻ bị lỗi hoặc Gemini nhận ra văn bản quan trọng (loai\_ho\_so hop\_dong, phu\_luc\_hop\_dong, quyet\_dinh\_du\_an, ket\_qua\_lcnt, mau\_01/03\_qtda) → Can\_Doc\_Manh → Gemini\_Boc\_Tach\_Manh (MODEL\_MANH, maxOutputTokens 24000, cùng prompt) → quay lại Phan\_Tich\_Json; đọc mạnh hỏng thì giữ kết quả rẻ kèm cờ GHI\_CHU; token cộng cả hai lần. |
| WF-B\_Quy\_Tac\_Doi\_Chieu | XzhYzZdTaZnYRyQ9 | Form dossier\_id; chạy quy tắc mục 5; ghi Findings, Locked\_Numbers | Bản 2, đã thử giả lập |
| WF-C\_Soan\_Bao\_Cao | d8yfSNKryWlEPoIw | Form dossier\_id; chọn bộ mẫu theo thẩm quyền, điền vào mẫu Word của Sở, dựng phụ lục Excel, tải lên XUAT\_FOLDER\_ID | Bản 5 (24/11): Phụ lục 01 lập từ danh mục văn bản, "xây dựng và thiết bị" tính vào chi phí xây dựng, mục 8 có kiến nghị chủ đầu tư; đã chạy thật với TEST-DS03 |
| WF-S\_Khoi\_Tao\_Cau\_Hinh | Rmcg4edUnITFUcTH | Chạy một lần: ghi khóa file mẫu vào Config\_He\_Thong, tạo tab Config\_Tham\_Quyen, tạo dòng nhập liệu TEST-01 | Đã chạy 23/11, đã lưu trữ (archive) |
| WF-X\_Don\_Dep | qKd1ghqkFR5ufohC | Xóa sạch dữ liệu và file của hồ sơ cũ; form yêu cầu gõ lại mã hồ sơ để xác nhận, chọn có/không xóa file Ho\_So; xóa dòng của dossier\_id ở 13 tab (gom đoạn, xóa từ dưới lên), xóa vĩnh viễn file/thư mục con của Ho\_So trừ Ket\_Qua, ghi Run\_Log | Bản 2 (24/11): đã dọn TEST-DS01/02/03, TEST-01 (340 dòng, đúng số đếm trước); nghỉ 5 giây mỗi tab vì hạn mức 60 lượt đọc/phút; nhánh xóa file Ho\_So chưa chạy thật |

SW-File, WF-B, WF-C đặt không lưu dữ liệu lần chạy thành công, để file nhị phân không nằm lại trong Docker; lần chạy lỗi vẫn được lưu để tra cứu. Hai workflow “My workflow” và “Nhắc việc mới” không thuộc hệ thống này.

## 4. Bộ nhớ TTQT\_BoNho (Google Sheets)

Một file, mỗi tab một bảng, mọi tab dữ liệu hồ sơ có cột dossier\_id. Quy ước ref\_id: tiền tố nhóm (PL, HD, CP, KB, KT, KH) + 6 ký tự cuối của file\_id, ví dụ HD-123456.

| Tab | Cột chính | Ghi bởi | WF-X xóa? |
| --- | --- | --- | --- |
| Config\_He\_Thong | key, value. Khóa: MODEL\_RE, MODEL\_MANH, XUAT\_FOLDER\_ID, HO\_SO\_FOLDER\_ID, PHAP\_LUAT\_FOLDER\_ID; ID file mẫu MAU\_BC\_PHONG, MAU\_QD\_STC, MAU\_BC\_TO\_THAM\_TRA, MAU\_QD\_UBND, MAU\_PHU\_LUC\_EXCEL | Nhập tay | Không |
| Legal\_Store | so\_hieu, dieu, tieu\_de\_dieu, noi\_dung, trang\_thai, source\_file | WF-L | Không |
| Thong\_Tin\_Du\_An | dossier\_id, key, value. Khóa: ten\_du\_an, chu\_dau\_tu, nhom\_du\_an (A/B/C), cap\_quan\_ly (tinh/xa), dia\_diem, hinh\_thuc\_dau\_tu, noi\_dung\_quy\_mo, thoi\_gian\_thuc\_hien, khoi\_cong, hoan\_thanh, qd\_phe\_duyet\_du\_an, to\_trinh, ngay\_hoan\_thanh, ngay\_nop\_ho\_so (YYYY-MM-DD), ket\_luan\_thanh\_tra; số tiền: ckt\_bat\_kha\_khang\_vnd, ckt\_khong\_tao\_ts\_vnd, vat\_tu\_ton\_dong\_vnd; ghi đè thẩm quyền: tham\_quyen (STC/UBND). Đã có sẵn 19 dòng trống cho TEST-01 | Nhập tay | Có |
| Nguon\_Von | dossier\_id, nguon\_von, amount\_vnd, ghi\_chu | Nhập tay | Có |
| Von\_Theo\_Nam | dossier\_id, nam, von\_bo\_tri\_vnd, von\_thanh\_toan\_vnd, ghi\_chu | Nhập tay | Có |
| File\_Queue | dossier\_id, package\_id, file\_id, ten\_file, ma\_bam, tier, trang\_thai, so\_lan\_thu, token\_vao, token\_ra | WF-0 | Có |
| Index\_Manifest | dossier\_id, package\_id, ref\_id, tier, doc\_group, doc\_no, doc\_date, title, headline\_amount\_vnd, risk\_hint, source\_file, updated\_at | SW-File | Có |
| Exact\_Store | dossier\_id, ref\_id, store\_type, chunk\_no, chunk\_total, checksum, payload\_json (mảnh ≤ 45.000 ký tự), source\_file | SW-File | Có |
| Raw\_Phap\_Ly | dossier\_id, ref\_id, doc\_content, doc\_number, doc\_date, issuing\_authority, amount\_vnd, signer\_name, signer\_title, category\_tag | SW-File | Có |
| Raw\_Hop\_Dong | dossier\_id, ref\_id, package\_name, contractor\_name, selection\_method, contract\_number, contract\_date, contract\_value\_vnd, addendums, acceptance\_*, liquidation\_* | SW-File | Có |
| Raw\_Chi\_Phi\_CDT | dossier\_id, ref\_id, code, parent\_code, name, is\_summary\_group, approved\_budget\_vnd, winning\_bid\_or\_contract\_vnd, cdt\_settlement\_vnd, verified\_settlement\_vnd, paid\_amount\_vnd, variance\_reason | SW-File | Có |
| Raw\_KBNN\_Cong\_No\_Tai\_San | (chưa dùng; dữ liệu nhóm này đang nằm trong Exact\_Store) | – | Có |
| Review\_Flags | dossier\_id, ref\_id, loai\_co (MANUAL, SUM\_MISMATCH, MISSING\_FIELD, RISK\_HINT, KHONG\_PHAN\_LOAI…), mo\_ta, nguoi\_xu\_ly, trang\_thai | SW-File | Có |
| Findings | finding\_id (khóa), dossier\_id, package\_id, rule\_id, severity, message, evidence\_refs, amount\_vnd, status, reviewer\_note | WF-B; chuyên viên sửa status, reviewer\_note | Có |
| Locked\_Numbers | dossier\_id, key (khóa), value\_vnd, source\_refs | WF-B | Có |
| Run\_Log | thoi\_diem, workflow, node, dossier\_id, trang\_thai, token\_vao, token\_ra, ghi\_chu | Mọi workflow | Không |
| Config\_Tham\_Quyen | ma, truong\_hop, cap\_phe\_duyet, bao\_cao\_tham\_tra, ky\_quyet\_dinh, mau\_bao\_cao, mau\_quyet\_dinh, can\_cu, ghi\_chu (3 dòng theo QĐ 2475, để đối chiếu; logic nằm trong WF-C) | WF-S, 23/11 | Không |
| Config\_Dinh\_Muc | tên định mức, hiệu lực, tỷ lệ hoặc bậc, căn cứ (Điều 20, 21 NĐ 193) | Sẽ tạo, nhập tay sau khi đối chiếu văn bản chính thức | Không |

Locked\_Numbers khớp theo cột key vì mỗi lần chỉ có một hồ sơ; nếu sau này cần giữ nhiều hồ sơ cùng lúc thì thêm cột lock\_id = dossier\_id|key và khớp theo cột đó.

## 5. Quy tắc đối chiếu (Code node, không dùng LLM)

WF-B hiện cài 7 quy tắc; 6 quy tắc còn lại cần dữ liệu chưa bóc được hoặc số định mức chưa đối chiếu. Mức độ dùng tiếng Việt: Cao, Trung bình, Thấp.

| Quy tắc | Kiểm tra | Mức | Đã cài |
| --- | --- | --- | --- |
| R\_CHK | Tổng các dòng chi tiết bằng dòng tổng của bảng (cột đề nghị, thẩm tra, được duyệt); SW-File cũng gắn cờ SUM\_MISMATCH ngay khi đọc | Cao | Có |
| R01 | Chênh lệch từng khoản mục giữa số đề nghị và số thẩm tra | Trung bình | Có |
| R02 | Giá trị thẩm tra vượt giá trị được duyệt, theo khoản mục và theo tổng | Cao | Có |
| R03 | Tổng thẩm tra của một nhóm chi phí (I, II…) vượt giá trị được duyệt của nhóm | Cao | Có |
| R05 | Thanh toán thừa theo khoản mục; nguồn vốn nhỏ hơn giá trị quyết toán; vốn thanh toán theo năm lệch số đã thanh toán | Cao / Trung bình | Có |
| R09 | Thiếu dữ liệu bắt buộc: bảng chi phí, cột thẩm tra, nguồn vốn, vốn theo năm, thông tin dự án. Sau này mở rộng sang đối chiếu danh mục hồ sơ bắt buộc | Cao → Thấp | Có (một phần) |
| R11 | Thời hạn lập hồ sơ theo Điều 21 NĐ 193 (đang dùng 9, 6, 4 tháng cho A, B, C, lấy từ bản OCR) | Trung bình | Có, cần đối chiếu số tháng |
| R00 | Mọi điều khoản được nêu trong Findings và dự thảo có thật trong Legal\_Store | Cao | Chưa |
| R04 | Tính lại chi phí thẩm tra, phê duyệt quyết toán theo bảng điểm c khoản 1 Điều 20 NĐ 193/2026 (cài trong code, nội suy, làm tròn nghìn, tối thiểu 500.000; chưa áp hệ số điều chỉnh) | Thấp | Đã cài (WF-B v4) |
| R06 | Logic tài sản hình thành, chi phí không tạo tài sản, thiệt hại bất khả kháng, dự án dừng | Trung bình | Chưa |
| R07 | Chi phí bồi thường, GPMB chưa hoàn thành mà chưa có văn bản chấp thuận quyết toán phần hoàn thành | Cao | Chưa |
| R08 | Trình tự ngày: chủ trương, dự án, thiết kế dự toán, lựa chọn nhà thầu, hợp đồng, nghiệm thu, thanh lý | Trung bình | Chưa |
| R10 | Tài sản hình thành + chi phí không tính vào tài sản = tổng chi phí đề nghị phê duyệt | Cao | Chưa |

**Trạng thái phát hiện** (cột status trong Findings): Mới → chuyên viên đặt Chấp nhận hoặc Bỏ qua. Chạy lại WF-B giữ nguyên status và reviewer\_note đã đặt; phát hiện cũ không còn xuất hiện được đánh Hết hiệu lực. WF-C bỏ phát hiện Bỏ qua khỏi báo cáo và bỏ phát hiện Hết hiệu lực khỏi mọi file xuất.

**Số khóa** (Locked\_Numbers): tmdt\_total, cdt\_total, verified\_total, giam\_tru\_total, paid\_total, nguon\_von\_total. WF-C lấy các tổng từ đây và dừng nếu chưa chạy WF-B. Nếu bảng chi phí chưa có cột thẩm tra, hệ thống tạm lấy số chủ đầu tư đề nghị và ghi R09.

## 6. Bóc tách bằng Gemini

Mỗi lần gọi Gemini chỉ gồm một file; không nhồi cả hồ sơ vào một prompt. Mô hình mặc định: MODEL\_RE = gemini-3.5-flash-lite cho bóc tách, MODEL\_MANH = gemini-3.5-flash dành cho bước cần suy luận.

| Loại file | Cách xử lý | Gemini nhận |
| --- | --- | --- |
| Excel (.xlsx) | Gemini nhận diện loại bảng và vị trí cột; code đọc toàn bộ dòng, chuẩn hóa số nguyên đồng, xác định nhóm (I, II) và dòng tổng | 25 dòng đầu, mỗi ô tối đa 60 ký tự |
| PDF, DOCX | Gemini phân loại doc\_group và bóc các trường chung (số, ngày, cơ quan, trích yếu ≤ 25 từ, giá trị, người ký) cùng khối riêng theo nhóm (hop\_dong, phap\_ly, kiem\_toan, kbnn) | Cả file, tối đa 4.000 token đầu ra |
| PDF scan văn bản pháp luật | Không dùng: Gemini chặn vì RECITATION. Nạp từ bản docx hoặc txt | – |

Nhóm doc\_group: PHAP\_LY, HOP\_DONG, CHI\_PHI, KBNN\_CONG\_NO\_TAI\_SAN, KIEM\_TOAN, KHAC. Ba tầng file: tầng 1 bóc đầy đủ (quyết định, hợp đồng, bảng chi phí, Mẫu 03/QTDA, kiểm toán); tầng 2 chỉ bóc số, ngày, giá trị (nghiệm thu từng đợt, chứng từ thanh toán); tầng 3 chỉ lập mục lục, không gọi LLM (bản vẽ, ảnh). SW-File hiện gán tầng 1 cho mọi file đọc được và tầng 3 cho KHAC.

**Nguyên tắc prompt chung:** chỉ dùng thông tin trong tài liệu; trường không đọc rõ để null và ghi tên vào uncertain\_fields; số tiền số nguyên đồng; ngày YYYY-MM-DD; chỉ trả JSON; risk\_hint một câu khi thấy thiếu chữ ký, thiếu ngày hoặc số liệu mâu thuẫn. Mỗi lần AI sai trên hồ sơ thử, thêm một quy tắc ngắn vào prompt và ghi phiên bản prompt vào ghi chú workflow.

**Các bước AI soạn thảo chưa dùng.** WF-C hiện điền số liệu vào mẫu Word của Sở và để phần nhận xét định tính là \[CẦN KIỂM TRA\]. Khi cần văn nhận xét định tính, thêm bước Gemini soạn theo từng mục Điều 11 (chỉ nhận Locked\_Numbers, Findings đã Chấp nhận và đoạn luật tra từ Legal\_Store), sau đó kiểm tra trích dẫn bằng code: câu nào dẫn ref\_id hoặc Điều không có thật thì gắn \[CẦN KIỂM TRA\].

## 7. Đầu ra và thẩm quyền ký

WF-C (bản 3, 23/11) điền thẳng vào file mẫu Word của Sở trong thư mục 03\_Mau\_bieu, giữ nguyên thể thức; ID file mẫu đọc từ Config\_He\_Thong. Bộ mẫu chọn theo Quyết định 2475/QĐ-UBND về ủy quyền phê duyệt quyết toán (file trong 04\_Van\_ban\_lien\_quan):

| Trường hợp | Cấp phê duyệt | Báo cáo thẩm tra | Quyết định | File xuất |
| --- | --- | --- | --- | --- |
| Nhóm C, cấp tỉnh quản lý, vốn NSNN, thuộc thẩm quyền quyết định đầu tư của Chủ tịch UBND tỉnh (hoặc được ủy quyền cho giám đốc sở, ngành) | Giám đốc Sở Tài chính (được ủy quyền) | Phòng Quản lý Đầu tư công; KT. Trưởng phòng – Phó Trưởng phòng ký | KT. Giám đốc – Phó Giám đốc Sở ký; QĐ-STC | BaoCao\_Phong, DuThao\_QD\_STC, PhuLuc |
| Các dự án cấp tỉnh còn lại (nhóm A, B) | Chủ tịch UBND tỉnh | Tổ thẩm tra (QĐ 2135/QĐ-UBND); KT. Giám đốc – Phó Giám đốc Sở ký; kèm báo cáo của Phòng để lưu nội bộ | KT. Chủ tịch – Phó Chủ tịch UBND tỉnh ký; QĐ-UBND | BaoCao\_ToThamTra, BaoCao\_Phong\_NoiBo, DuThao\_QD\_UBND, PhuLuc |
| Dự án cấp xã quản lý | Ngoài phạm vi QĐ 2475 | WF-C cảnh báo trong Run\_Log, tạm dùng mẫu Sở |  |  |

Trường hợp xác định từ nhom\_du\_an và cap\_quan\_ly (tinh/xa) trong Thong\_Tin\_Du\_An; khóa tham\_quyen = STC hoặc UBND để ghi đè. Bảng này cũng nằm trong tab Config\_Tham\_Quyen để đối chiếu. Không xét dự án quan trọng quốc gia.

- **Số liệu:** chia 7 khoản theo mẫu Sở (bồi thường; xây dựng; thiết bị; quản lý dự án; tư vấn; khác; dự phòng) dựa trên tên nhóm và khoản mục của bảng chi phí; tổng lấy từ Locked\_Numbers. Chênh lệch = thẩm tra − chủ đầu tư đề nghị (âm là giảm), đúng quy ước cột “TT/TH (-) giảm; (+) tăng”.
- **Chữ:** đoạn “Ví dụ” của mẫu được thay bằng kết quả đối chiếu tự động; nhận xét định tính ghi \[CẦN KIỂM TRA\]; dữ kiện thiếu ghi \[CẦN BỔ SUNG: khóa\]; các dòng chi tiết công nợ theo từng nhà thầu và số, ngày văn bản để nguyên “…” cho chuyên viên điền.
- **Phụ lục Excel:** Văn bản pháp lý (Phụ lục 01), Thẩm tra chi tiết (Phụ lục 02, công thức hiện rõ), Phân bổ TS (chỉ tổng; chi tiết lập tay theo mẫu Phụ lục 03), Phát hiện (nội bộ).
- **Chưa làm:** mẫu Phụ lục 01b, 01c; nhánh dự án dừng Điều 18; dòng ghi chú “Mẫu số 10B” ở đầu mẫu QĐ UBND được giữ nguyên để chuyên viên xóa.

## 8. Mẫu biểu theo Thông tư 73/2026

Tên mẫu cũ trong bản đặc tả (Phụ lục 01, 02, Biểu 03/QTDA) đã thay bằng tên mẫu của TT 73 (theo Điều 3; cần xác nhận với văn bản chính thức):

| Nội dung | Mẫu TT 73/2026 | Khối dữ liệu |
| --- | --- | --- |
| Báo cáo tổng hợp quyết toán | 01/QTDA | Thong\_Tin\_Du\_An (hiện nhập tay) |
| Danh mục văn bản pháp lý, hợp đồng, kết luận thanh tra, kiểm toán | 02/QTDA | Raw\_Phap\_Ly, Raw\_Hop\_Dong |
| Đối chiếu số liệu giải ngân | 03/QTDA | Von\_Theo\_Nam (hiện nhập tay) |
| Chi tiết chi phí đầu tư đề nghị quyết toán | 04/QTDA | Raw\_Chi\_Phi\_CDT |
| Chi tiết tài sản hình thành | 05/QTDA | Thong\_Tin\_Du\_An.tai\_san |
| Vật tư, thiết bị tồn đọng | 06/QTDA | Thong\_Tin\_Du\_An.vat\_tu\_ton\_dong |
| Tình hình công nợ | 07/QTDA | Tính từ Locked\_Numbers |
| Quyết định phê duyệt quyết toán | 10/QTDA | DuThao\_QuyetDinh |

- **Trùng số mẫu:** NĐ 193 cũng có Mẫu 01/QTDA (bảng quyết toán A-B) và 02/QTDA (văn bản đề nghị nhà thầu bổ sung hồ sơ). Mọi trích dẫn mẫu phải kèm số hiệu văn bản; Legal\_Store lưu mẫu dạng Mau-01/QTDA theo từng so\_hieu.
- **Hai nhánh loại dự án:** dự án quy hoạch, chuẩn bị đầu tư, dự án dừng chưa có khối lượng nghiệm thu thẩm tra theo Điều 18, dùng Mẫu 03, 07, 08/QTDA; các dự án khác theo Điều 11–17, Mẫu 01–07. WF-C hiện chỉ có nhánh thứ hai.
- **Bố cục báo cáo:** ngoài tám nội dung Điều 11, Điều 19 khoản 2 yêu cầu bốn phần (khái quát dự án; tóm tắt kết quả theo trình tự; kiến nghị giá trị phê duyệt; kiến nghị xử lý tồn tại vốn, tài sản, công nợ, vật tư). Mẫu báo cáo hiện tại cần rà lại theo cả hai.
- **Định mức Điều 20 và thời hạn Điều 21** do OCR đọc ra, công thức nội suy Điều 20 đang ghi \[KHÔNG RÕ\] trong Legal\_Store: phải đối chiếu từng số với bản chính thức trước khi nhập Config\_Dinh\_Muc và trước khi tin R11.

## 9. Tối ưu chi phí và token

Chi phí nằm chủ yếu ở token Gemini đọc và viết. Từ bản 2, Run\_Log ghi token vào/ra của từng file (token ra gồm cả token suy nghĩ, vốn tính giá như token ra), nên hãy đo trên 2–3 hồ sơ thật trước khi chọn biện pháp tiếp.

| Biện pháp | Trạng thái | Ghi chú |
| --- | --- | --- |
| Đọc bảng Excel bằng code, AI chỉ nhận diện cột | Đã làm | Thường là khoản tiết kiệm lớn nhất |
| Mỗi lần gọi một file; mô hình rẻ nhất cho bóc tách | Đã làm | MODEL\_RE trong Config\_He\_Thong |
| Ghi token vào Run\_Log; cờ khi hết maxOutputTokens | Đã làm (23/11) | Cơ sở để đặt trần token cho mỗi hồ sơ |
| Tự thử lại 3 lần, cách 5 giây khi Gemini lỗi | Đã làm (23/11) | Tránh hỏng cả lượt vì lỗi 429 |
| Lọc trước khi gọi: bỏ file trùng mã băm, bản nháp, file tạm | Làm trong WF-0 | Ghi lý do loại vào File\_Queue |
| Phân tầng theo tên file và thư mục (miễn phí); tầng 3 không gọi AI | Làm trong WF-0 | Quy tắc phân tầng cần chuyên viên rà |
| Giới hạn “suy nghĩ” của mô hình cho bước bóc tách | Nên thử | Tiết kiệm token ra và tránh JSON bị cắt; cần kiểm tra node Gemini có hỗ trợ tham số này không |
| PDF scan dài: chỉ gửi trang có dấu hiệu (số hiệu, Tổng cộng, chữ ký) | Nên thử | Ghi trang bị bỏ để chuyên viên phát hiện nếu thiếu |
| Xử lý tăng dần theo mã băm khi hồ sơ bổ sung | Nên thử | Hiện chạy lại cùng file sẽ ghi trùng dòng |
| Context caching, Batch API của Gemini | Sau cùng | Chỉ đáng khi hồ sơ lớn; kiểm tra giá và điều kiện hiện hành |

## 10. Hồ sơ nhiều file

Dự án lớn có hàng trăm đến hàng nghìn file; một vòng lặp trong một workflow sẽ quá thời gian, hết bộ nhớ và vượt giới hạn tốc độ Gemini, Sheets. Vì vậy WF-0 dùng hàng đợi ngay từ đầu:

- **File\_Queue thay vòng lặp dài:** mỗi lượt lấy tối đa N file cho\_xu\_ly, gọi SW-File cho từng file (bộ nhớ giải phóng sau mỗi lượt), ghi xong / loi / thu\_cong; lỗi thử lại tối đa 2 lần rồi chuyển thu\_cong. Dừng và chạy tiếp được, một file lỗi không hỏng cả hồ sơ.
- **Chia theo gói thầu:** package\_id lấy từ thư mục con, số hợp đồng hoặc tên gói; không xếp được thì CHUNG. Quy tắc chạy cấp gói (R01, R03, R08) rồi cấp dự án (R02, R05, R10).
- **Đối chiếu chéo bằng code 100%:** hợp đồng với phụ lục, nghiệm thu với thanh toán, thanh toán với Kho bạc. Phần cần AI đọc hiểu ưu tiên gói giá trị lớn hoặc có phát hiện Cao.
- **Soạn báo cáo theo mục:** mỗi mục chỉ nhận số khóa, phát hiện và đoạn luật của mục đó; sửa mục nào chạy lại mục đó.
- **n8n:** đặt N8N\_DEFAULT\_BINARY\_DATA\_MODE=filesystem (instance hiện đã chạy ở chế độ này).

| Quy mô (tham khảo) | Cấu hình |
| --- | --- |
| Dưới khoảng 50 file | WF-0 + File\_Queue, bộ nhớ Google Sheets |
| Khoảng 50–300 file | Thêm phân tầng và chia theo gói |
| Trên khoảng 300 file hoặc nhiều chục gói | Chuyển Raw\_\*, Exact\_Store, File\_Queue, Legal\_Store sang PostgreSQL (container trên cùng Docker); Sheets chỉ còn Review\_Flags, Findings, Locked\_Numbers để rà soát |

## 11. Rủi ro và cách kiểm soát

| Rủi ro | Kiểm soát |
| --- | --- |
| AI đọc sai số tiền, ngày | R\_CHK và cờ SUM\_MISMATCH; chuyên viên xem mọi cờ MANUAL, SUM\_MISMATCH trước khi dùng số |
| Dẫn chiếu điều khoản không có thật | R00 và bước kiểm tra trích dẫn đối chiếu Legal\_Store (chưa cài); hiện báo cáo chỉ nêu Điều 11–21 NĐ 193 cố định trong code |
| JSON bị cắt vì hết token ra | Cờ MANUAL khi finishReason là MAX\_TOKENS; tăng giới hạn hoặc giới hạn suy nghĩ |
| Lẫn dữ liệu giữa hồ sơ | Mỗi lần một hồ sơ; mọi dòng có dossier\_id; WF-X dọn trước hồ sơ mới |
| Chạy lại làm mất kết quả rà soát | WF-B giữ status, reviewer\_note theo finding\_id (bản 2) |
| Ghi trùng khi chạy lại SW-File cùng file | Dọn bằng WF-X hoặc xóa dòng của ref\_id đó trước; WF-0 sẽ kiểm tra mã băm |
| Tràn ô Google Sheets, hồ sơ rất lớn | Chia mảnh 45.000 ký tự; chuyển PostgreSQL theo ngưỡng mục 10 |
| Văn bản pháp luật thay đổi | Thêm file mới vào Phap\_Luat, chạy lại WF-L, đánh trang\_thai đã sửa đổi cho dòng cũ |
| Phụ thuộc quá mức vào AI | Chỉ lập dự thảo; chuyên viên rà soát và ký; Run\_Log để hậu kiểm |

## 12. Việc tiếp theo

Các bước chạy hồ sơ mẫu với dossier\_id TEST-01: WF-0 → xem Review\_Flags → WF-B → đặt status trong Findings → WF-C. Mỗi workflow mở bằng form trên n8n.

Bạn chuẩn bị:

- [ ] Kiểm tra ngày của QĐ 2475: bản scan ghi 13/12/2025 (ký số 15/12/2025), hai mẫu của Sở ghi 16/12/2025; sửa mẫu nếu cần.
- [ ] Bỏ hồ sơ mẫu vào Ho\_So (có thể chia thư mục con theo gói thầu).
- [ ] Điền Thong\_Tin\_Du\_An (19 dòng TEST-01 có sẵn), Nguon\_Von, Von\_Theo\_Nam với dossier\_id TEST-01.
- [ ] Đối chiếu Điều 20, 21 với bản chính thức.

Claude làm sau khi chạy mẫu:

- [ ] Soát kết quả TEST-01, sửa lỗi, báo các dòng thử đã ghi để xóa.
- [ ] Nối WF-B, WF-C vào WF-0 cho một lần bấm (WF-X đã dựng ngày 24/11/2026).
- [ ] Sửa WF-L chỉ nạp 01\_Nghi\_dinh, 02\_Thong\_tu (khi bạn đồng ý).
- [ ] Cài R00 và bước kiểm tra trích dẫn; sau đó R08, R10 (R04, R06 đã cài ngày 23/11/2026).
- [x] Bóc tự động Mẫu 01, 03, 07/QTDA thay cho nhập tay.
- [x] Danh mục văn bản: tách hai bản gốc trùng số (BB bàn giao mặt bằng và HĐ 52/2024/HĐXD đang gộp, mất dòng HĐ 52) trước khi chạy WF-C.
- [x] Chạy WF-B rồi WF-C với TEST-DS03, báo kết quả từng bước.
- [x] Cập nhật bản sao code trong TTQT\_Code cho các node WF-0, SW-File đã sửa.
- [ ] Dọn dòng thử TEST-DS01, TEST-DS02, TEST-DS03 (hoặc dùng WF-X khi có).

Việc dở ngày 26/11: Gemini API trả "Payment required" với mọi mô hình dù project đã Tier 1, nên TEST-B01 tạm dừng. Người dùng nạp tiền hoặc sửa phương thức thanh toán trong AI Studio, rồi chạy tiếp WF-0 theo đợt 100 file → WF-B → WF-C.

**Hạn chế đã biết:** Gemini hay quá tải (lỗi 503); WF-0 đã bóc lại theo vòng nhưng có file PDF scan dày vẫn không đọc được sau 3 vòng (BC kết quả kiểm tra công tác nghiệm thu, 14,5 MB, hồ sơ Diên Sơn). WF-0 chưa dùng File\_Queue; chạy lại cùng mã hồ sơ chỉ bóc file chưa có trong Exact\_Store. Chưa có nhánh dự án Điều 18.

## 12a. Bài học từ hồ sơ đã thẩm tra

Đối chiếu 5 bộ hồ sơ trong A- QUYẾT TOÁN (Nhà khách Tỉnh ủy, Tu bổ Đình Trường Đông, Đường Nguyễn Tất Thành, thiết bị Đài PTTH, BT-GPMB đường đôi Tháp Chàm) với 4 mẫu của Sở.

**Lối viết đã đưa vào WF-C v4:** căn cứ ghi đủ QĐ chủ trương, QĐ phê duyệt/điều chỉnh dự án, tờ trình CĐT; mục II ghi "Không có" khi không kiểm toán; mục 1.2, 2.3, 8 dùng câu nhận xét chuẩn kèm \[CẦN KIỂM TRA\]; mỗi khoản mục so giá quyết toán với giá trúng thầu kèm nguyên nhân rồi kết luận "Giá trị sau thẩm tra bằng giá trị quyết toán của chủ đầu tư"; bỏ khoản mục không phát sinh và đánh lại số; mục 7 "Không có"; bảng vốn của dự thảo QĐ theo cơ cấu Mẫu 01/QTDA (NSĐP → ngân sách tỉnh).

**Lỗi CĐT hay gặp (thành quy tắc hoặc cảnh báo):** tự duyệt dự toán phát sinh, dùng dự phòng làm đổi cơ cấu TMĐT hoặc tăng quy mô mà chưa trình người quyết định đầu tư điều chỉnh (Nhà khách); đề nghị quyết toán vượt dự toán khoản mục; chi phí tư vấn CĐT tự làm chưa thanh toán, thiếu hồ sơ; BT-GPMB chưa xong mà đề nghị quyết toán (khoản 5 Điều 5 NĐ 193/2026); số trong cùng bộ hồ sơ không khớp (Mẫu 01 với 04, tổng các năm với lũy kế Mẫu 03, nguồn vốn ghi hai nguồn nhưng bảng một nguồn).

**Bảng Mẫu 04/QTDA của CĐT:** lẫn dòng tạm ứng, thanh toán từng đợt, dòng "+" diễn giải, dòng lặp và cột rác; dự toán thường chỉ ghi ở dòng nhóm. SW-File v3 lọc các dòng này; WF-B, WF-C lấy số dòng nhóm. Hồ sơ hay nộp .xls/.doc: phải lưu lại .xlsx/.docx.

**Chưa tự động:** hệ số điều chỉnh phí thẩm tra (dự án không có cấu phần xây dựng, đã kiểm toán…) nếu có; tách giá trúng thầu khi một gói gồm cả xây dựng và thiết bị (hiện chia tạm theo tỷ lệ, có cảnh báo); công nợ khi Mẫu 07 chưa cập nhật bằng Mẫu 03 (hiện cảnh báo); mục II khi có kiểm toán; công văn đề nghị rà soát, bổ sung hồ sơ.

## 12b. Bảng tra node và bản sao code (thư mục Drive TTQT\_Code)

Thư mục Drive **TTQT\_Code** (id 1KLNOdVjiqEH8fmRP5KBhYKo8wcg0YUR4) giữ bản sao code của từng Code node và prompt Gemini, mỗi node một file tên `<workflow>__<node>.js` (prompt: `.txt`). Bản sao khớp n8n tại 25/11/2026: 35 file, gồm 32 Code node và 3 prompt Gemini của WF-0, SW-File, WF-B, WF-C. Quy trình sửa: đọc file của đúng node cần sửa → sửa → setNodeParameter chỉ node đó → chạy thử → tải file mới lên TTQT\_Code và chuyển file cũ vào thùng rác → thêm dòng nhật ký mục 13.

| Workflow | Node | Ký tự | Chức năng |
| --- | --- | --- | --- |
| SW-File | Mau\_Bang | 17086 | Đọc toàn bộ .xlsx, nhận Mẫu 01/03/04/07 TT 73/2026, bóc Mẫu 01/03/07 |
| SW-File | Ap\_Ban\_Do\_Cot | 8561 | Áp bản đồ cột Mẫu 04 (hoặc cột do Gemini nhận diện) thành dòng chi phí |
| SW-File | Chuan\_Hoa | 4731 | Chuẩn hóa dòng chi phí, tách nhóm/tổng, chuẩn bị Raw\_\* và Exact\_Store |
| SW-File | Gemini\_Boc\_Tach | 4913 | Prompt bóc PDF/DOCX ra JSON (thong\_tin\_du\_an, lcnt, hop\_dong...) |
| SW-File | Phan\_Tich\_Json | 1274 | Đọc trả lời Gemini, token, cờ MAX\_TOKENS |
| SW-File | Gop\_Config | 555 | Gộp Config\_He\_Thong cho một file |
| WF-0 | Tong\_Hop\_Thong\_Tin | 40292 | Tổng hợp Thong\_Tin\_Du\_An, Nguon\_Von, Von\_Theo\_Nam, phan\_bo\_json (giá trúng thầu, thanh toán từng dòng), danh\_muc\_vb\_json (bản gốc, dẫn chiếu, Mẫu 02); liệt kê file chưa bóc tách được; loại ngày hoàn thành sớm hơn khởi công |
| WF-0 | Hang\_Doi\_Thu\_Muc, Gop\_Cap, Gom\_File, Phan\_Loai\_File\_Lon, Hang\_Doi\_Boc, Kiem\_Ket\_Qua, Kiem\_Vong, Tong\_Hop, Loc\_Loi\_Gemini, Loc\_\* | nhỏ | Quét Ho\_So mọi cấp, lọc file, phân loại file lớn theo trang đầu, gọi SW-File từng file theo vòng, xét file lỗi sau mỗi vòng, ghi Run\_Log và Review\_Flags |
| WF-B | Chay\_Quy\_Tac | 20916 | Mọi quy tắc R\_CHK, R01–R06, R09, R11; Locked\_Numbers; phí Điều 20 |
| WF-C | Soan\_File | 75740 | Điền mẫu Word, dựng phụ lục Excel (thư viện zip/docx/xlsx + nội dung) |
| WF-X | Kiem\_Xac\_Nhan, Tinh\_Dong\_Xoa, Tong\_Ket, Loc\_File\_Xoa, Tao\_Run\_Log | 4381 | Xác nhận mã, gom dòng cần xóa theo đoạn, tổng hợp, lọc file Ho\_So, ghi Run\_Log |
| WF-C | Chon\_Mau | 2337 | Chọn mẫu theo thẩm quyền (nhóm, cấp quản lý, QĐ 2475) |
| WF-C | Tao\_Run\_Log | 459 | Dòng Run\_Log sau khi xuất file |

## 13. Nhật ký thay đổi

| Ngày | Thay đổi |
| --- | --- |
| 29/11/2026 | WF-B: Findings chỉ còn dòng cần chuyên viên quyết (TEST-B01: 103 → 9 dòng); ghi chú kỹ thuật (lệch ngày dẫn chiếu, ghép giá gói thầu, R02 nhỏ trong nhóm, chưa có cột thẩm tra) chuyển sang Run\_Log. Thêm cột can\_quyet (▼ chọn status, ✎ điền số) và gia\_tri\_thay\_the: R05 → paid\_amount\_vnd, R01/R02/R04/R06 → verified\_settlement\_vnd, ghi vào Raw\_Chi\_Phi\_CDT theo row\_number. Bỏ R01 trùng R04. Mỗi lần chạy xóa Findings cũ của hồ sơ rồi ghi lại (giữ status, ghi chú, số thay thế; dòng không còn chỉ giữ nếu đã quyết). Node mới: Xoa\_FD\_Tinh, Co\_FD\_Cu, Xoa\_FD\_Cu, Lay\_FD\_Moi, Loc\_Raw, Ghi\_Raw\_Cap\_Nhat, Ghi\_Run\_Log. TTQT\_BoNho: Findings sắp lại cột, dropdown status, ô vàng ✎, ghi chú tiêu đề; Raw\_Chi\_Phi\_CDT ô vàng ✎ cột I/K/L; tab hệ thống tiêu đề xám; Review\_Flags dropdown trang\_thai; tab HUONG\_DAN (workflow tạm WF-S3 đã chạy và archive). |
| 28/11/2026 (7) | Đối chiếu với báo cáo thật Đài PTTH (A- QUYẾT TOÁN), sửa WF-0 Tong\_Hop\_Thong\_Tin: (1) bảng chi phí lấy cả bộ mẫu biểu nằm trong tờ trình (bo\_mau), trước đây chỉ nhận file CHI\_PHI nên giá trúng thầu, thanh toán trống; (2) ghép gói/hợp đồng: gộp hợp đồng trùng số (bản sao, thông báo tiến độ), bỏ văn bản không số khi đã có HĐ, hợp đồng gắn vào gói có giá trúng thầu trùng duy nhất, bỏ từ của tên dự án khi so tên, so tên hai chiều (Dice), ghép theo số gói được nhắc trong tên, gói thuê TVQLDA vào chi phí QLDA, cùng mã gói nhưng tên khác thì là gói khác, dòng đã có giá không cộng thêm; (3) giá trúng thầu: phụ lục chỉ dùng khi làm giá cao hơn (quy tắc 23/11); (4) thanh toán từng dòng = giá hợp đồng cuối cùng (sau phụ lục; gói không có HĐ thì giá trúng thầu) khi tổng khớp đúng số giải ngân lũy kế Mẫu 03, không thì theo Mẫu 07; dòng chi phí thẩm tra, phê duyệt quyết toán coi như chưa thanh toán; (5) chủ trương: văn bản gốc phải là NQ/QĐ, chỉ có công văn thì lấy NQ/QĐ chủ trương được dẫn chiếu nhiều nhất; (6) khởi công dự án không có cấu phần xây dựng = ngày QĐ phê duyệt dự án \[CẦN KIỂM TRA\]; hoàn thành ưu tiên ngày đưa vào sử dụng ở Mẫu 05. Kết quả trên dữ liệu thật: giá trúng thầu thiết bị 174.964.610.000, QLDA 1.345.143.247, tư vấn 2.014.287.312, khác 423.562.000; thanh toán 174.755.685.600 / 1.345.143.247 / 2.001.895.057 / 423.562.000; phải trả 129.598.000, phải thu 23.213.861 — khớp từng đồng với báo cáo thật. SW-File Gemini\_Boc\_Mau: quy ước Mẫu 03 gán số dòng con cho năm đứng trên, giữ dòng năm kéo dài (cần đọc lại 16.signed.pdf để có hiệu lực). |
| 28/11/2026 (6) | WF-0 Tong\_Hop\_Thong\_Tin: theo chốt của người dùng (sau khi xuất báo cáo, chuyên viên rà soát và sửa tay trên file, không sửa trong hệ thống), mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè mọi khóa Thong\_Tin\_Du\_An có giá trị mới khác giá trị cũ; khóa không tính được thì giữ giá trị cũ. Giá trị còn \[số?\]/\[ngày?\] chỉ dùng khi không có giá trị đầy đủ nào (kể cả giá trị cũ, dẫn chiếu). QĐ phê duyệt/điều chỉnh dự án phải có số dạng QĐ, loại báo cáo NCKT, báo cáo thẩm định, QĐ duyệt nhiệm vụ khảo sát/chuẩn bị đầu tư. Nguon\_Von, Von\_Theo\_Nam: có Mẫu 01/03 thì xóa toàn bộ dòng cũ của hồ sơ rồi ghi lại (nhánh mới Loc\_\* → Xoa\_\*\_Tinh → Co\_\*\_Cu → Xoa\_\*\_Cu → Lay\_\*\_Moi → Ghi\_\*). Bản vá co\_kiem\_toan ở Loc\_Thong\_Tin nay thừa nhưng vô hại. Không cần quy tắc so tổng nguồn vốn với TMĐT (người dùng: hồ sơ đọc toàn vẹn thì không xảy ra). Code: WF-0\_\_Tong\_Hop\_Thong\_Tin.js, WF-0\_\_Xoa\_NV\_VTN\_Tinh.js. |
| 28/11/2026 (5) | WF-0 Loc\_Thong\_Tin: co\_kiem\_toan đang là mặc định (khong, nguon tu\_dong) mà Exact\_Store đã có báo cáo kiểm toán/thanh tra thì tự cập nhật thành co; chuyên viên sửa tay thì giữ. Người dùng chốt bỏ qua file KH16/16.11 Hợp đồng dịch vụ kiểm toán.docx (TEST-B01) không đọc được. |
| 28/11/2026 (4) | Bộ mẫu biểu QTDA trong PDF tờ trình (TEST-B01: 16.signed.pdf, 37 trang scan, có trang xoay) trước đây bị bỏ vì prompt chỉ bóc một văn bản mỗi file. SW-File thêm Can\_Boc\_Mau → Gan\_File\_Mau → Gemini\_Boc\_Mau (MODEL\_MANH, Gemini\_TTQT, prompt riêng Mẫu 01, 03, 04, 05, 07) → Gop\_Bo\_Mau (cấu trúc như đường Excel; bỏ dòng nhóm trung gian, dòng nguồn vốn cha, dòng năm trùng lũy kế, dòng tách thành viên liên danh; đối chiếu tổng; cờ đọc từ scan). Chuan\_Hoa ghi Raw\_Chi\_Phi\_CDT khi data.bo\_mau. WF-X thêm chi\_ref\_id để xóa dòng của một file rồi đọc lại. Kết quả: Raw\_Chi\_Phi\_CDT 28 dòng khớp tổng 178.609.407.043, Von\_Theo\_Nam 3 năm khớp lũy kế; WF-C xuất bộ UBND. Tồn tại: Thong\_Tin\_Du\_An chỉ ghi ô trống nên co\_kiem\_toan = khong (ghi từ đợt đầu) không tự cập nhật. |
| 28/11/2026 (3) | Đợt 2 TEST-B01 (exec 1785) đọc 81 file + 19 file xem trang đầu, dừng ở Ghi\_Thong\_Tin\_Du\_An vì danh\_muc\_vb\_json dài 131.262 ký tự. WF-0 Loc\_Thong\_Tin chia danh\_muc\_vb\_json, phan\_bo\_json (và giá trị > 45.000 ký tự) thành key, key\_\_2..key\_\_8 (mảnh thừa ghi rỗng). WF-B, WF-C: node Sheets đổi tên Doc\_TTDA\_Tho, node Code mới tên Doc\_Thong\_Tin\_Du\_An ghép mảnh, nên Chay\_Quy\_Tac, Chon\_Mau, Soan\_File giữ nguyên code (renameNode của API không sửa tham chiếu trong code). |
| 28/11/2026 (2) | Chạy lại TEST-B01 từ đầu (sau WF-X chỉ xóa dữ liệu, giữ file Ho\_So). Đợt 1 (exec 1688) đọc 96 file không lỗi Gemini (90 qua khóa miễn phí) nhưng dừng ở Ghi\_Run\_Log vì ghi\_chu > 50.000 ký tự/ô. WF-0 Tong\_Hop và Loc\_Log cắt ghi\_chu còn 45.000 ký tự. Review\_Flags còn \~80 dòng MANUAL cũ do exec 1381 (26/11) chạy tiếp sau WF-X. |
| 28/11/2026 | Người dùng đồng ý credential thứ tư Gemini\_TTQT\_Free (project riêng, không bật thanh toán; chỉ một khóa miễn phí, không lập nhiều project để lách hạn mức). SW-File: Gemini\_Boc\_Tach\_Free → Kiem\_Free → Free\_Loi; khóa miễn phí lỗi (429, quá tải, không có mô hình) thì gọi Gemini\_Boc\_Tach bằng Gemini\_TTQT (trả phí, thử 3 lần). Bỏ Gemini\_Boc\_Tach\_Manh: lần đọc lại bằng MODEL\_MANH đi lại cùng hai nhánh, mô hình chọn theo $('Can\_Doc\_Manh').isExecuted. Run\_Log ghi mô hình và nhánh (mien\_phi/tra\_phi). Thử 26/11 và 28/11 (TEST-FREE, mọi node ghi Sheets được pin): Flash-Lite qua khóa miễn phí đọc đúng; 3.8 Flash ở khóa miễn phí báo Service unavailable, tự chuyển sang khóa trả phí và đọc đúng. Chưa áp nhánh miễn phí cho Gemini\_Nhan\_Dien\_Cot và WF-0 Gemini\_Trang\_Dau. |
| 28/11/2026 (3) | WF-0 Gom\_File: gỡ “thương thảo” khỏi danh sách bỏ hẳn vì biên bản thương thảo hợp đồng là thành phần hồ sơ gói thầu phải liệt kê ở Phụ lục 01 (thư mời thương thảo vẫn bỏ). Người dùng nêu yêu cầu PL01 (5 thành phần mỗi gói, đối chiếu Mẫu 02), PL02 (nguồn từng cột), PL03 theo mẫu Sở + Mẫu 05, đơn vị tiếp nhận tài sản: đã gửi đề xuất, chờ chốt. |
| 28/11/2026 (2) | Phụ lục .xlsx không mở được bằng Excel trên Windows. Nguyên nhân trong hàm xlsx() của Soan\_File: workbook.xml đặt calcPr trước sheets (sai thứ tự phần tử), thiếu bookViews trong khi sheetView tham chiếu workbookViewId 0, styles.xml thiếu cellStyles Normal. WF-C thêm node Sua\_Xlsx giữa Soan\_File và Tai\_Len\_Drive vá các lỗi này, đặt \[Content\_Types\].xml đầu gói zip, bỏ ký tự điều khiển; .docx đi qua nguyên vẹn. Khi sửa Soan\_File lần tới: sửa thẳng hàm xlsx() rồi bỏ node Sua\_Xlsx. Thử trên file PLQT CA xã Diên Sơn: openpyxl hết cảnh báo, dữ liệu và công thức giữ nguyên. |
| 28/11/2026 | Đo Run\_Log (6 hồ sơ thử, 371 lượt Gemini\_Boc\_Tach, 2,16 triệu token; trung bình 5.900 vào + 790 ra mỗi file): khoảng 31% lượt (41% ở hồ sơ Đài PTTH 773 file) là file không cần cho quyết toán; 13% lượt trả KHONG\_DOC\_DUOC. WF-0 Gom\_File: thêm danh sách BO\_HAN theo tên file (chứng từ thanh toán; bảng xác định khối lượng từng lần; đấu thầu nội bộ: thẩm định năng lực, thư mời, thương thảo, biên bản họp, đăng tải), bỏ hẳn không gọi Gemini, ghi vào danh sách bỏ qua của Run\_Log; tên có quyết toán/thanh lý không bị bỏ. Thử trên 301 tên file thật: bỏ 91 (30%). Ghi mô hình từng lượt vào Run\_Log đã có từ SW-File 26/11 05:24; còn thiếu: lượt Gemini\_Trang\_Dau (WF-0) chưa ghi Run\_Log. |
| 26/11/2026 (2) | Project Gemini lên Tier 1: Gom\_File mỗi đợt 100 file. Config: MODEL\_RE = models/gemini-3.5-flash-lite, MODEL\_MANH = models/gemini-3.8-flash. SW-File dùng MODEL\_MANH cho hợp đồng, phụ lục, QĐ dự án, QĐ KQ LCNT, mẫu QTDA và cho file đọc rẻ bị lỗi (node mới Can\_Doc\_Manh, Gemini\_Boc\_Tach\_Manh). Thử bằng test\_workflow (TEST-MANH, mọi node ghi Sheets được pin, không ghi dòng nào): vòng đọc lại và nhánh giữ kết quả rẻ chạy đúng; API trả "Payment required" cho cả hai mô hình. |
| 26/11/2026 | Lần chạy TEST-B01 (Đài PTTH, 773 file) dừng ở 217 file: Gemini gói miễn phí hết hạn mức ngày và máy ảo n8n chỉ \~1 GB RAM (quá tải, Expression timed out). Người dùng chốt: WF-0 chạy theo đợt 50 file, chưa thêm swap/nâng máy/nâng gói Gemini. Gom\_File: mỗi lần tối đa 50 file mới (bóc tách hoặc xem trang đầu), số còn lại ghi cảnh báo Run\_Log; chạy lại WF-0 cùng mã để làm đợt tiếp. Thử: 259 file đã làm, đợt 50, còn 370. |
| 25/11/2026 (3) | Người dùng chốt: hợp đồng, phụ lục hợp đồng phải đọc hết dù > 40 MB; hồ sơ nhận như bình thường (word/excel/pdf lẫn lộn, có thể thiếu), hệ thống tự đọc và lọc. WF-0 Gom\_File: tên file là hợp đồng/phụ lục thì bóc tách đầy đủ; Phan\_Loai\_File\_Lon: trang đầu là hợp đồng/phụ lục thì cũng bóc tách đầy đủ. SW-File Phan\_Tich\_Json: tự sửa mã \\u hỏng trong JSON của Gemini, tính token vào từ totalTokenCount. Đã thử: hợp đồng 53 MB (46 nghìn token) và 82 MB (84 nghìn token) đọc đủ. Kiểm kê hồ sơ Đài PTTH: 773 file, 8,64 GiB. |
| 25/11/2026 (2) | Chuẩn bị chạy hồ sơ nhóm B. Thử nhánh UBND của WF-C (mẫu Tổ thẩm tra, QĐ UBND) trên dữ liệu TEST-ST01; sửa Soan\_File: QĐ UBND bỏ căn cứ dự án dừng thực hiện, Điều 3 mục 1.3 và 2 ghi đơn vị tiếp nhận và ghi tăng tài sản, Điều 4 điền đủ thành phần; báo cáo Phòng khi UBND phê duyệt kính trình “xem xét, trình UBND tỉnh phê duyệt”; sửa “Không có.;” và thiếu khoảng trắng sau dấu hai chấm. Thử prompt SW-File mới (không ghi): đơn vị tiếp nhận đúng theo biên bản, KHLCNT nghìn đồng đã quy đổi ra đồng; số văn bản viết tay có thể đọc sai (2469 → 2169). |
| 25/11/2026 | Sửa nhóm A sau khi đối chiếu 6 báo cáo, 4 QĐ đã ban hành; bóc tách đơn vị tiếp nhận tài sản. SW-File prompt: thong\_tin\_du\_an.don\_vi\_quan\_ly\_su\_dung, nghiem\_thu.don\_vi\_tiep\_nhan (gồm biên bản bàn giao đưa vào sử dụng), quy đổi nghìn/triệu đồng ra đồng. WF-0 Tong\_Hop\_Thong\_Tin: khóa don\_vi\_tiep\_nhan; phan\_bo\_json thêm qd\_du\_an và mỗi gói hd\_ngay, ket\_thuc (thanh lý/nghiệm thu có giá trị), phu\_luc. WF-C Soan\_File: giữ mọi khoản mục kể cả giá trị 0 (người dùng tự bỏ); mục I nhãn kết thúc dấu chấm, ngày dd/m/yyyy, câu căn cứ QĐ dự án; bỏ \[CẦN KIỂM TRA\] ở các câu chuẩn; hình thức lựa chọn nhà thầu lọc đúng; bảng 2.3 bỏ dòng Nguồn vốn; chênh lệch có dấu +; mục 6 công nợ gọn; 8.1 Nhận xét, 8.2 Kiến nghị (bàn giao cho đơn vị tiếp nhận), câu kính trình; dự thảo QĐ Điều 2 mục 4 (4.1, 4.2), Điều 3 (1.2 từng khoản nợ, ghi tăng tài sản, KBNN Khu vực XIV), Điều 4 theo chủ đầu tư. Nhận xét khoản mục theo hồ sơ thực tế: giá trúng thầu > dự toán nêu gói chuẩn bị đầu tư ký trước QĐ phê duyệt dự án; quyết toán ≠ giá trúng thầu nêu từng gói và nguyên nhân (thanh lý, nghiệm thu, phụ lục); chi phí thẩm tra trình bày phép tính lại và chênh lệch. Không làm WF-D (người dùng chốt). Thử TEST-ST01: khớp từng byte với bản chạy cục bộ. |
| 24/11/2026 (7) | Chạy hồ sơ Suối Tiên (TEST-ST01, 39 file): WF-0 15 phút 21 giây (27 file bóc vòng 1, không lỗi, 11 file chỉ xem trang đầu, 1 file .xls bỏ qua), WF-B 5 giây, WF-C 15 giây. Phát hiện và sửa: (1) WF-0 Tong\_Hop\_Thong\_Tin: QĐ kế hoạch LCNT và QĐ duyệt HSYC/HSMT chỉ cho giá gói thầu (không dùng làm giá trúng thầu; gói chỉ có giá gói thầu thì cảnh báo, gói có trong KHLCNT mà không có dòng chi phí thì cảnh báo); văn bản LCNT ghi giá nghìn đồng (có số lẻ dưới nghìn, < 1% TMĐT, ×1.000 ≤ 1,5 TMĐT) được nhân 1.000 và cảnh báo DON VI NGHIN DONG; nhận khóa diadiem; hình thức đầu tư suy từ đầu tên dự án \[CẦN KIỂM TRA\]; bỏ chứng chỉ, năng lực, phân công/bổ nhiệm khỏi danh mục văn bản; gộp hợp đồng lệch chữ thường trong ký hiệu (06B/2025/HĐ-KTNT/KTrNT), ưu tiên số theo Mẫu 02; cảnh báo DAN CHIEU MAU THUAN (cùng loại, cùng ngày, cùng ký hiệu, khác số: 51 và 56/NQ-HĐND). (2) WF-B: giá trúng thầu < 1/100 giá trị thẩm tra thì R09 nghi đơn vị thay R06; R09 từ danh\_muc\_vb\_json.canh\_bao. (3) WF-C: khoản mục chỉ coi là có khi có số (bỏ mục 3.x bồi thường bằng 0); gói thi công gồm lắp đặt thiết bị so với dự toán XD+TB; câu R09 thiếu thông tin ghi tên tiếng Việt; dẫn chiếu mâu thuẫn vào mục 1.2 và kiến nghị; PL01 chuẩn hóa mã gói XL01=XL1, lấy mã gói từ phan\_bo\_json.goi, không ghép phụ lục thi công vào HĐ tư vấn giám sát. Kết quả: hết R06 sai (Lập HSMT, Kiểm tra nghiệm thu), giá trúng thầu XL01 = 4.963.956.000 (QĐ 91/QĐ-CAT-PH10); giá trị thẩm tra không đổi 5.536.662.701. Chạy lại WF-0 (11 giây, không bóc lại), WF-B, WF-C trên n8n: file xuất khớp kích thước với bản chạy thử. TTQT\_Code đã cập nhật. |
| 24/11/2026 (6) | Chạy trọn WF-0 → WF-B → WF-C với TEST-DS04 (cùng hồ sơ Diên Sơn): WF-0 12 phút 26 giây (23/23 file vòng 1, không lỗi), WF-B 4 giây, WF-C 21 giây; số tổng khớp TEST-DS03. Phát hiện: biên bản nghiệm thu hoàn thành kỹ thuật không ghi ngày, Gemini tự điền 02/02/2025 (trước khởi công 03/03/2025) nên R11 báo sai quá hạn 4 tháng. Sửa WF-0 Tong\_Hop\_Thong\_Tin (chưa chạy lại trên n8n, đã thử trên máy): ngày nghiệm thu sớm hơn khởi công hoặc Gemini đánh dấu không chắc thì không dùng làm ngày hoàn thành, cảnh báo NGAY HOAN THANH KHONG DUNG DUOC (R09), xóa khóa hoan\_thanh/ngay\_hoan\_thanh cũ ghi từ văn bản đó; danh mục văn bản trích yếu trống thì điền theo loại (Phụ lục hợp đồng…). TTQT\_Code đã cập nhật. |
| 24/11/2026 (5) | Sao lưu Run\_Log (131 dòng) ra My Drive: Run\_Log\_luu\_20261124.xlsx. Chạy WF-X dọn TEST-DS01 (131 dòng), TEST-DS02 (88), TEST-DS03 (202), TEST-01 (5); các tab dữ liệu nay trống, Legal\_Store, Config\_\* giữ nguyên. Lần chạy 661 lỗi 429 (Google Sheets 60 lượt đọc/phút): thêm Wait Nghi\_Giua\_Tab 5 giây trước Doc\_Tab, thử lại 5 lần cách 5 giây; chạy lại xóa nốt phần còn sót. 6 file trong Ket\_Qua do n8n tạo được chuyển vào thùng rác bằng workflow tạm WF-S3\_Don\_Ket\_Qua (đã archive). Lưu ý: trình xem file iPhone (Zalo) không hiện sheet Thẩm tra chi tiết, kể cả bản bỏ cố định dòng; chưa sửa. |
| 24/11/2026 (4) | Dựng WF-X\_Don\_Dep (qKd1ghqkFR5ufohC, chưa publish): form nhập mã hai lần và chọn có/không xóa file Ho\_So; xóa dòng của dossier\_id ở 13 tab TTQT\_BoNho, giữ Legal\_Store, Run\_Log, Config; xóa vĩnh viễn file và thư mục con của Ho\_So trừ Ket\_Qua; ghi Run\_Log. Đã thử nhánh gõ sai mã (dừng, không xóa). Viết tài liệu Hướng dẫn tự chạy hệ thống TTQT. TTQT\_Code thêm 5 file WF-X. |
| 24/11/2026 (3) | Chạy WF-C với TEST-DS03 và sửa theo kết quả. WF-C Soan\_File: "Xây dựng và thiết bị" xếp vào chi phí xây dựng (XD 5.058.944.543, TB 139.945.000); Phụ lục 01 lập từ danh\_muc\_vb\_json (I văn bản pháp lý theo thời gian, II hợp đồng theo gói thầu, ghép phụ lục và biên bản vào hợp đồng theo số gốc, đuôi ký hiệu, mã gói; cột người ký chỉ cho văn bản có bản gốc; văn bản dẫn chiếu ghi nguồn; bỏ mã nội bộ; không còn văn bản khác dự án); mục II ghi "Không có" theo co\_kiem\_toan; phát hiện R01, R04, R06, R11, văn bản khác dự án viết lại theo lối hành chính, bỏ R01 trùng R04; mục 8 thêm "Đề nghị chủ đầu tư"; QĐ Điều 1 ghi khởi công – hoàn thành thực tế; căn cứ QĐ phê duyệt dự án kèm trích yếu. WF-B: cảnh báo văn bản khác dự án mức Cao. File n8n xuất khớp từng byte với bản chạy thử. TTQT\_Code đã cập nhật. |
| 24/11/2026 (2) | Chạy WF-B với TEST-DS03 và sửa theo kết quả. WF-B Chay\_Quy\_Tac: loại chi phí theo tên (nhóm "xây dựng và thiết bị", xây lắp, thi công là xây dựng), R04 không còn áp 70% sai: phí thẩm tra Diên Sơn 31.322.000 thay 21.925.000; R11 nêu rõ khóa thiếu. WF-0 Tong\_Hop\_Thong\_Tin: dòng Mẫu 07 ghi tên đơn vị ghép theo nhà thầu hoặc dòng chi phí duy nhất còn trống (Mẫu 07 = Mẫu 03 = 5.750.640.677, nợ phải trả 44.196.000); danh mục văn bản giữ riêng hai bản gốc khác loại trùng số (BB bàn giao mặt bằng / HĐ 52/2024/HĐXD); dia\_diem nhận cả khóa "diem"; văn bản ghi địa danh khác dự án (BC kiểm tra công tác nghiệm thu ghi "xã Diên Hòa") không dùng để tổng hợp, xóa khóa đã ghi từ văn bản đó, cảnh báo R09; báo cáo kiểm tra nghiệm thu không tính là kiểm toán. WF-0 Gom\_File + nút Co\_File\_Moi: không còn file mới thì vẫn chạy phần tổng hợp. TTQT\_Code đã cập nhật. |
| 24/11/2026 | Chạy thật hồ sơ Diên Sơn (TEST-DS03, 39 file) và sửa theo kết quả. WF-0: quét mọi cấp thư mục trừ Ket\_Qua, lọc trùng md5, chạy lại chỉ bóc file chưa có trong Exact\_Store; file > 40 MB hoặc tên thuộc nhóm không cần (bản vẽ, biện pháp, nhật ký, vật liệu, năng lực, nghiệm thu công việc) chỉ xem ảnh trang đầu, ghi Review\_Flags FILE\_LON mức Cao (hợp đồng, phụ lục, quyết định, tờ trình, dự toán, nghiệm thu hoàn thành/A-B/hạng mục) hoặc Thấp. Bóc lần lượt từng file, nghỉ 5 giây; hết vòng, file chưa vào Exact\_Store (thường do Gemini lỗi 503) được bóc lại sau 3 phút, tối đa 3 vòng (khóa Config\_He\_Thong: CHO\_GIUA\_FILE\_GIAY, CHO\_VONG\_GIAY, SO\_VONG\_TOI\_DA); còn lỗi thì ghi Review\_Flags MANUAL và Run\_Log ghi số lỗi từng vòng. Tong\_Hop\_Thong\_Tin: không lấy QĐ chỉ định thầu/KQLCNT làm QĐ phê duyệt dự án; khởi công theo biên bản khởi công; hoàn thành chỉ từ nghiệm thu đưa vào sử dụng có đủ ngày; ghép gói theo mã gói (XL1, TV5, PTV1…); khóa mới danh\_muc\_vb\_json (ưu tiên bản gốc > dẫn chiếu > Mẫu 02, không ghi người ký cho văn bản không có bản gốc). SW-File: đọc Mẫu 02/QTDA, sửa nhận Mẫu 03 ("Mẫu số:") và dòng Tổng ô gộp; prompt thêm loại nghiệm thu, khởi công, dự toán hạng mục, thanh lý, văn bản dẫn chiếu, giá HĐ bảo hiểm = phí bảo hiểm; Gemini thử lại 5 lần. Chẩn đoán lỗi 503: file không hỏng, Gemini quá tải, lệnh bóc tách đầy đủ trên PDF scan dày hay bị từ chối hơn; gemini-2.5-flash đã bị ngừng. Không dùng MarkItDown (file scan vẫn phải gọi AI, cần dựng thêm dịch vụ Python). |
| 23/11/2026 (6) | Tạo thư mục Drive TTQT\_Code: bản sao code 19 Code node và 2 prompt Gemini của SW-File, WF-0, WF-B, WF-C (không gồm WF-L). Thêm mục 12b bảng tra node. Quy định: chỉ sửa node có lỗi, đọc code từ TTQT\_Code trước khi đọc n8n, cập nhật lại file sau mỗi lần sửa. |
| 23/11/2026 (5) | WF-B v5, R04 theo Điều 20 NĐ 193/2026 trong Legal\_Store: công thức nội suy điểm a + bảng điểm c; điểm d thiết bị ≥ 50% giá trị CĐT đề nghị → 70%; điểm đ phần bồi thường, hỗ trợ, tái định cư → 50% (tỷ lệ tính trên toàn bộ giá trị); điểm e đã kiểm toán (co\_kiem\_toan = co) → 50%, kèm nhắc xác nhận đầy đủ nội dung Điều 11; các hệ số nhân dồn; là chi phí tối đa nên làm tròn xuống nghìn đồng; tối thiểu 500.000. Điểm a khoản 2: CĐT đã trả vượt → R04 phi-tra-vuot (chuyển trả, giảm trừ giá trị quyết toán). Mẫu 07 lệch Mẫu 03: không tự cộng dồn, R05 von-theo-nam cảnh báo chuyên viên (bỏ R09 trùng). R01 ghi tăng/giảm trừ đúng chiều. Thử pinData exec 503 (20 tỷ, thiết bị 60%, đã kiểm toán → 25.462.000), không ghi Sheets. |
| 23/11/2026 (4) | Phí thẩm tra, giá trúng thầu, công nợ theo dòng. SW-File v4: Mau\_Bang đọc thêm Mẫu 07/QTDA (công nợ theo đơn vị, hợp đồng); Gemini\_Boc\_Tach thêm khối lcnt.goi\_thau (giá trúng thầu từng gói theo QĐ KQLCNT/chỉ định thầu), hop\_dong thêm so\_goi\_thau, gia\_tri\_sau\_phu\_luc\_vnd; maxOutputTokens 8000. WF-0 v3: Tong\_Hop\_Thong\_Tin ghi khóa phan\_bo\_json (luôn tính lại): giá áp dụng từng dòng = giá trúng thầu, nếu phụ lục làm giá HĐ cuối cùng cao hơn thì lấy giá HĐ cuối; đã thanh toán từng dòng theo Mẫu 07; ghép theo số gói ở đầu tên, rồi theo độ giống tên (≥0,5, có chặn việc chính lập/thẩm tra/thẩm định/giám sát); một gói nhiều dòng thì chia theo tỷ lệ giá trị CĐT và cảnh báo. WF-B v4: R04 phí thẩm tra, phê duyệt quyết toán theo bảng điểm c khoản 1 Điều 20 NĐ 193/2026 (≤5 tỷ 0,57%; 10: 0,39; 50: 0,285; 100: 0,225; 500: 0,135; 1.000: 0,09; ≥10.000: 0,048; nội suy tuyến tính; cơ sở = giá trị CĐT đề nghị; làm tròn nghìn; tối thiểu 500.000; chưa áp hệ số điều chỉnh); dòng phí để trống số thẩm tra thì lấy số tính lại. R06 thẩm tra > giá trúng thầu/giá HĐ cuối. Cảnh báo phân bổ → R09 Thấp. Khóa mới no\_phai\_tra\_total, no\_phai\_thu\_total (cộng theo dòng cột 10 Phụ lục 02 = thẩm tra − thanh toán), phi\_tham\_tra\_vnd. WF-C v5: mục 6.1 liệt kê từng khoản nợ phải trả/thu kèm đơn vị (Mẫu 07); nhận xét 3.x so giá trúng thầu chỉ trên dòng có gói thầu. Kiểm trên hồ sơ Nhà khách Tỉnh ủy: phí 51.336.000 và giá trúng thầu TV 801.227.141 khớp báo cáo đã ban hành; Mẫu 07 trong hồ sơ cũ hơn Mẫu 03 nên công nợ lệch, đã cảnh báo. Thử WF-B bằng pinData (exec 502), không ghi Sheets. |
| 23/11/2026 (3) | Rút bài học từ 5 bộ hồ sơ đã thẩm tra (mục 12a). Thông tin dự án lấy tự động từ hồ sơ CĐT: SW-File v3 đọc mọi sheet Excel, nhận Mẫu 01/03/04/QTDA bằng code, Gemini bóc nhóm dự án, tờ trình, nghiệm thu; WF-0 v2 tổng hợp Thong\_Tin\_Du\_An, Nguon\_Von, Von\_Theo\_Nam (chỉ ghi ô trống), bỏ qua Ho\_So/Ket\_Qua. Kết quả xuất ra Ho\_So/Ket\_Qua (XUAT\_FOLDER\_ID mới), tên file kèm thời điểm, không ghi vào file mẫu. WF-B v3: dòng chưa có số thẩm tra tính bằng số CĐT, dự toán theo dòng nhóm, đã thanh toán lấy theo Mẫu 03. WF-C v4: lối viết theo báo cáo đã ban hành, thử với mẫu sửa lúc 03:22. |
| 23/11/2026 (2) | Đọc QĐ 2475 và 5 file mẫu của Sở. WF-C bản 3: chọn mẫu theo thẩm quyền, điền vào mẫu Word, phụ lục theo bố cục Sở. Tạo WF-0 bản 1. WF-S ghi khóa mẫu, chuẩn hóa MODEL\_RE, MODEL\_MANH thành models/gemini-3.5-flash-lite, tạo Config\_Tham\_Quyen và dòng TEST-01. Đổi tên BotTTQT thành WF-L\_Nap\_Phap\_Luat |
| 23/11/2026 | SW-File: ghi token vào Run\_Log, tự thử lại khi Gemini lỗi, cờ MAX\_TOKENS. WF-B: giữ kết quả rà soát khi chạy lại, đánh Hết hiệu lực, sửa khóa Locked\_Numbers, đổi R00 thiếu dữ liệu thành R09. WF-C: người ký theo nhóm, tổng từ Locked\_Numbers. Tài liệu viết lại thành bản 2 |
| 22/11/2026 | Dựng SW-File\_Boc\_Tach, WF-B, WF-C; WF-L (lúc đó tên BotTTQT) nạp NĐ 193/2026, TT 73/2026; đối chiếu mẫu biểu TT 73; thống nhất thẩm quyền theo nhóm, một hồ sơ một lần, WF-X |
| 21/11/2026 | Bản thiết kế đầu tiên từ system\_blueprint v1.0.0 |
