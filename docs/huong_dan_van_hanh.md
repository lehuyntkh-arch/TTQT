# Hướng dẫn tự chạy hệ thống TTQT

24/11/2026 · Huy Le · Bản gốc soạn trên Claude Docs: https://claude.ai/artifact/USGM6PnfC15PmBhVzUGxMV

Mỗi hồ sơ đi qua các bước sau, cùng một mã hồ sơ: WF-0 bóc tách (tự gọi WF-B đối chiếu) → chuyên viên rà Findings (WF-R tự rà ý kiến, tự xuất phụ lục bằng WF-C1) → WF-C2 lập báo cáo theo phụ lục đã sửa → WF-C3 lập dự thảo quyết định theo báo cáo đã sửa → WF-X dọn. Chuyên viên không nhập tay thông tin dự án; chỉ rà soát và sửa chỗ hệ thống báo.

Người mới: đọc [Bắt đầu ở đây](bat_dau.md) (một trang, hồ sơ đầu tiên) trước; gặp từ lạ (Findings, Run_Log, mã cờ, chữ hoa không dấu) tra [Thuật ngữ](thuat_ngu.md).

## Tự học từ bộ hoàn chỉnh (2.3.0, chờ nghiệm thu)

Chuyên viên có thể tải bản xuất về Excel hoặc Word, rà soát rồi tải bản
hoàn chỉnh lên Drive. Giữ định dạng OOXML và hai thuộc tính TTQT, nếu
có. Đưa bản đã rà vào thư mục `Hoàn chỉnh` của hồ sơ. Bản hệ thống ở
`Ket_Qua` dùng để đối chiếu.

1. PL hoàn chỉnh đủ điều kiện thì WF-H chuyển sang WF-C2. BC hoàn chỉnh
   đủ điều kiện thì chuyển sang WF-C3. Chờ file đồng bộ đủ thời gian
   cấu hình rồi kiểm Run_Log khi chưa thấy kết quả.
2. Luồng học cần bộ đúng vai trò theo cùng mã hồ sơ. Nhóm C dùng PL, BC
   Phòng, QĐ STC. Nhóm A/B dùng PL, BC Tổ thẩm tra, QĐ UBND. QĐ PDF chỉ
   được dùng làm tín hiệu đủ bộ theo điều kiện Q3B.
3. Hộp đề xuất trong **Quản trị → Hệ thống** cho phép xem bằng chứng,
   duyệt, sửa và duyệt, hoặc từ chối. GitHub xử lý yêu cầu tạo PR bất
   đồng bộ. Trạng thái đã duyệt được giữ cho đến khi đối soát thấy PR
   đúng. Agent triển khai tiếp trên chính nhánh của PR. Người quản trị
   duyệt riêng việc gộp và publish.

Checklist triển khai, điều kiện nối luồng học và cách khôi phục được
ghi trong [sổ tự học tự động](ke_hoach/tu_hoc_tu_dong.md). Bản ứng viên
còn giữ nhánh tạm WF-H. Chỉ bật tự học sau nghiệm thu bộ TEST và cổng
khóa trên n8n cùng mạng Docker với máy chủ giao diện.

## Chuẩn bị

- **Một hồ sơ mỗi lần.** Thư mục Ho_So chỉ chứa bộ hồ sơ đang làm. Bộ cũ phải dọn bằng WF-X trước. Thư mục Ket_Qua giữ nguyên.
- **Chép hồ sơ vào Ho_So.** Có thể chia thư mục con (theo gói thầu hoặc theo nhóm); hệ thống quét mọi cấp.
- **Định dạng file.** Đọc được .pdf, .docx, .xlsx. File .doc, .xls phải lưu lại thành .docx, .xlsx. File trên 40 MB chỉ được xem trang đầu và báo ở Review_Flags.
- **Mã hồ sơ.** Đặt một mã ngắn, không dấu, dùng chung cho mọi bước, ví dụ `DS-2026-01`. Mã bắt đầu bằng `TEST-` chỉ dùng khi chạy thử.
- **Mở form.** Workflow đã publish có đường link form cố định (bảng dưới), mở bằng trình duyệt, không cần vào n8n. Workflow chưa publish (WF-X): mở workflow trong n8n, bấm **Execute workflow**, nhập mã vào form hiện ra. Mỗi form có ba dòng hướng dẫn (dùng khi nào, nhập gì, sau khi bấm thì xem kết quả ở đâu) và báo bằng tiếng Việt sau khi gửi. Form WF-B, WF-X, Báo lỗi giữ nguyên trang sau khi bấm rồi hiện **trang kết quả** (số dòng, nơi xem, việc tiếp); đóng trang trước khi trang kết quả hiện thì dữ liệu vẫn ghi đủ, chỉ lượt chạy nằm ở mục Executions của n8n với trạng thái Waiting (xóa được). Hiện trang *Problem submitting response* là workflow dừng vì lỗi: xem Run_Log hoặc báo lỗi.

| Form | Đường link cố định |
| --- | --- |
| WF-0 bóc tách hồ sơ | https://n8n.lehuyntkh.asia/form/8d6f57a2-1552-452b-9900-c80579a1a9f4 |
| WF-U cập nhật hồ sơ khi chủ đầu tư nộp lại | https://n8n.lehuyntkh.asia/form/628f8cac-4fd6-4f2a-9d90-b16018a5faa1 |
| WF-B chạy lại đối chiếu | https://n8n.lehuyntkh.asia/form/ff9e0732-36dd-4b48-b248-d7903ab2724b |
| WF-R rà ý kiến ngay (không chờ 5 phút) | https://n8n.lehuyntkh.asia/form/f28aeb79-5099-4564-8003-1907cf81bdec |
| WF-C1 xuất phụ lục ngay | https://n8n.lehuyntkh.asia/form/95104a53-471d-4149-8c8a-1e34010d57c7 |
| WF-C2 lập báo cáo theo phụ lục đã sửa | https://n8n.lehuyntkh.asia/form/5de4dfc7-bc0f-4459-8493-41ee9b0ac655 |
| WF-C3 lập dự thảo quyết định theo báo cáo đã sửa | https://n8n.lehuyntkh.asia/form/528821f0-9569-4a3d-953b-762c601689c8 |
| WF-C xuất cả 3 file một lần (cách cũ) | https://n8n.lehuyntkh.asia/form/8d0b635e-5081-43f2-bbc1-4bde6c0e822d |
| WF-E báo lỗi | https://n8n.lehuyntkh.asia/form/63723ae1-2915-4f37-afbc-fdb1def215b7 |
| WF-LT lưu trữ hồ sơ đã có quyết định | https://n8n.lehuyntkh.asia/form/f5baad69-0953-4bb0-be75-ae7368b34b9a |

| Bước | Workflow | Việc | Thời gian |
| --- | --- | --- | --- |
| 1 | WF-0_Chay_Tron_Goi | Bóc tách hồ sơ, tổng hợp thông tin dự án; xong đợt cuối tự gọi WF-B | 10–20 phút cho khoảng 50 file |
| 2 | WF-B_Quy_Tac_Doi_Chieu (tự chạy) | Đối chiếu, tính phí thẩm tra, khóa số | Khoảng 10 giây |
| 2 | WF-R_Ra_Soat_Y_Kien (tự chạy mỗi 5 phút) | AI rà ý kiến chuyên viên ghi ở Findings, áp số, chạy lại WF-B | Vài phút sau khi ghi ý kiến |
| 3 | WF-C1 (tự chạy) → WF-C2 → WF-C3 | Luồng xuất 3 bước: phụ lục → báo cáo theo phụ lục đã sửa → quyết định theo báo cáo đã sửa, mỗi file AI rà chữ | 1–3 phút mỗi bước |
| 3 (tự động) | WF-H_Theo_Doi_Hoan_Chinh (mỗi 30 phút) | File đã sửa bỏ vào thư mục "Hoàn chỉnh" thì tự gọi WF-C2 hoặc WF-C3 | 10–40 phút |
| 3 (cách cũ) | WF-C_Soan_Bao_Cao | Xuất báo cáo, dự thảo quyết định, phụ lục một lần | Khoảng 15 giây |
| 4 (khi cần) | WF-U_Cap_Nhat_Ho_So | Chủ đầu tư nộp lại tờ trình, mẫu biểu đã sửa | 2–5 phút đọc file, rồi WF-0, WF-B tự chạy |
| 5 | WF-X_Don_Dep | Dọn hồ sơ sau khi xong | Khoảng 1–2 phút |
| 5b | WF-LT_Luu_Tru | Lưu trữ kết quả sau khi có quyết định phê duyệt quyết toán (chép 4 file vào Luu_Tru, dọn TTQT_BoNho và Ho_So; lịch hằng ngày sao lưu Run_Log theo năm) | Khoảng 1–2 phút |

## Bước 1 – Bóc tách hồ sơ (WF-0)

WF-0 đọc từng file trong Ho_So, ghi số liệu vào TTQT_BoNho rồi tự tổng hợp thông tin dự án.

1. Mở form **WF-0** (đường link ở mục Chuẩn bị), nhập mã hồ sơ.
2. Chờ đến khi workflow báo xong. Mỗi file nghỉ khoảng 5 giây. File nào Gemini quá tải thì hết vòng workflow đợi 3 phút rồi đọc lại, tối đa 3 vòng.
3. Mở TTQT_BoNho và kiểm ba tab:
   - **Run_Log**, dòng *Tong_Hop*: mỗi vòng gửi bao nhiêu file, lỗi bao nhiêu. Gặp "CHUA BOC TACH DUOC" thì chạy lại WF-0 cùng mã; hệ thống chỉ đọc lại file còn thiếu.
   - **Review_Flags**: file cần xem tay. FILE_LON mức Cao là file trên 40 MB cần đọc; mức Thấp là file không cần cho quyết toán.
   - **Thong_Tin_Du_An**: tên dự án, chủ đầu tư, nhóm, địa điểm, QĐ phê duyệt, tờ trình, ngày hoàn thành… Ô trống hoặc sai thì sửa tay.
4. Ô đã sửa tay được giữ ở lần chạy sau. Muốn hệ thống tự điền lại ô nào thì xóa giá trị ô đó.

Nên kiểm kỹ `nhom_du_an` và `cap_quan_ly` (tinh/xa): WF-C dùng hai ô này để chọn mẫu Sở Tài chính hay UBND tỉnh phê duyệt.

## Bước 2 – Đối chiếu (WF-B)

WF-B chạy các quy tắc đối chiếu bằng code, tính lại chi phí thẩm tra, phê duyệt quyết toán theo Điều 20 Nghị định 193/2026/NĐ-CP và khóa các số tổng.

1. WF-0 xong đợt cuối thì tự gọi WF-B, không cần mở. Chỉ mở form **WF-B** (đường link ở mục Chuẩn bị), nhập cùng mã hồ sơ, khi cần chạy lại sau khi sửa số. Giữ nguyên trang khoảng 15 giây: trang kết quả báo số dòng Findings cần quyết (mức Cao, còn *Mới*), số thay thế đã ghi vào Raw_Chi_Phi_CDT, lệch khối lượng R13; nhắc khi Raw_Chi_Phi_CDT chưa có dòng của mã (gõ sai mã hoặc chưa chạy WF-0).
2. Mở tab **Findings**, đọc mức Cao trước. Đặt cột `status` là *Chấp nhận* hoặc *Bỏ qua*. Có ý kiến riêng hoặc số khác thì ghi vào cột `y_kien_cv` (ô vàng): status tự thành *Ý kiến riêng*, WF-R (AI) rà trong vài phút, ghi số anh/chị nêu vào Raw_Chi_Phi_CDT và soạn đoạn đưa vào báo cáo. Lần chạy sau WF-B giữ nguyên status và ý kiến; phát hiện không còn thì bỏ, trừ dòng đã có ý kiến.
3. Khoản nào số thẩm tra khác số chủ đầu tư thì nhập vào cột `verified_settlement_vnd` của tab **Raw_Chi_Phi_CDT** (số nguyên, đơn vị đồng). Ô trống nghĩa là chấp nhận số chủ đầu tư. Dòng chi phí thẩm tra, phê duyệt quyết toán để trống thì hệ thống lấy số tính lại. Trong tab này ô trắng là ô được sửa (I, J, K, L, M, O); ô xám do hệ thống ghi, sửa tay thì Sheets hỏi lại (không ảnh hưởng workflow). Rê chuột lên tiêu đề cột để xem giải thích. Cột I (giá trúng thầu) trống là bình thường: hệ thống dùng giá tự ghép từ quyết định kết quả lựa chọn nhà thầu, hợp đồng, hiện ở cột xám `gia_trung_thau_he_thong` (cột R) để đối chiếu; chỉ nhập cột I khi giá đó sai hoặc trống.
   - Phát hiện số Mẫu 04 của chủ đầu tư sai, đã thống nhất với chủ đầu tư nhưng chưa có file mới: sửa cột `cdt_settlement_vnd` (J) ở dòng con, rồi sửa dòng nhóm và dòng Tổng cho hết ô cam (ô cam = khác tổng các dòng con, vì các ô không có công thức tự cộng); dòng đó đã có số ở K, L thì xóa; chạy WF-B. Khi chủ đầu tư gửi file mới: chép vào Ho_So, chạy WF-0, rồi *Chấp nhận* bảng mới ở dòng R09 `bang-chi-phi` (hoặc dùng WF-X với chi_ref_id để xóa bảng cũ).
4. Sửa xong thì chạy lại WF-B để cập nhật Locked_Numbers.
5. Dòng R15 `nghi-dinh-thanh-toan`: đặt *Chấp nhận* để giữ Nghị định số 254/2025/NĐ-CP như mẫu; muốn ghi Nghị định số 193/2026/NĐ-CP thì gõ `193` vào cột `y_kien_cv` (dòng này không gửi AI, WF-C đọc thẳng). Đã ghi ý kiến vào dòng này thì phải có số `193` hoặc `254`, nếu không WF-C dừng và nhắc. Để *Mới* thì WF-C dừng như các dòng Mới khác.
6. Nếu Raw_Chi_Phi_CDT có nhiều bảng chi phí (ví dụ Mẫu 04 trong tờ trình và Mẫu 04 trong file Excel), Findings có mỗi bảng một dòng R09 `bang-chi-phi|<ref_id>`, ghi số dòng, tổng và vài dòng đầu; dòng ghi ĐANG DÙNG là bảng hệ thống tự chọn. Đặt *Chấp nhận* ở đúng một dòng (bảng muốn dùng), *Bỏ qua* ở các dòng còn lại. Nếu đổi sang bảng khác bảng ĐANG DÙNG thì chạy lại WF-B trước khi chạy WF-C. WF-C dừng và báo lỗi khi chưa chọn bảng, chọn nhiều bảng, hoặc chọn bảng khác mà chưa chạy lại WF-B.

| Mã | Kiểm tra gì |
| --- | --- |
| R_CHK | Tổng các dòng chi tiết bằng dòng tổng |
| R01 | Số thẩm tra khác số chủ đầu tư |
| R02, R03 | Vượt giá trị được duyệt (khoản mục, nhóm, tổng) |
| R04 | Chi phí thẩm tra, phê duyệt quyết toán (Điều 20) |
| R05 | Thanh toán thừa, nguồn vốn, vốn theo năm |
| R06 | Quyết toán khác giá trúng thầu (giá theo QĐ kết quả lựa chọn nhà thầu, chỉ định thầu) hoặc giá hợp đồng sau phụ lục cuối |
| R09 | Thiếu dữ liệu, văn bản khác dự án, cảnh báo Mẫu 07; thiếu mẫu biểu theo Điều 4 Thông tư 73/2026 (`thieu-mau-xx`: *Chấp nhận* = đưa đề nghị bổ sung vào báo cáo, *Bỏ qua* = hồ sơ giấy đã có); hồ sơ Mẫu 08 (`mau-08`, báo cáo soạn tay theo Điều 18 Nghị định 193/2026); vật tư, thiết bị tồn đọng theo Mẫu 06 (`vat-tu-ton-dong`: *Chấp nhận* khi đã kiểm số) |
| R11 | Thời hạn lập hồ sơ quyết toán (Điều 21) |
| R12 | Gói gộp xây dựng và thiết bị: đề xuất thiết bị = phần thiết bị của giá hợp đồng, xây dựng = phần còn lại |
| R13 | Khối lượng nghiệm thu (biên bản KLHT cuối) khác hợp đồng, thiếu biên bản |
| R14 | Tổng dự toán Mẫu 04 của chủ đầu tư khác quyết định dự toán mới nhất (mức Cao) |
| R15 | Chọn nghị định ghi trong câu "thanh toán qua Kho bạc Nhà nước theo quy định tại …" (mục III.2.3 báo cáo) |

## Bước 3 – Xuất phụ lục, báo cáo, quyết định (luồng 3 bước)

Cách làm mặc định: sửa phụ lục trước rồi để hệ thống lập báo cáo theo đúng phụ lục đã sửa, sau đó lập quyết định theo đúng báo cáo đã sửa. Mỗi file xuất ra được AI (SW-KT) rà chữ: chỉ sửa chính tả, câu chữ, không bao giờ đổi chữ số; chỗ sửa tô vàng, liệt kê ở sheet AI_Sua (Excel) hoặc cuối văn bản (Word).

1. **Phụ lục (WF-C1, tự chạy).** Khi Findings không còn dòng *Mới* và bảng tính để yên 5 phút, WF-R tự gọi WF-C1 xuất PhuLuc_&lt;mã&gt;_&lt;giờ&gt;.xlsx vào Ket_Qua (muốn chạy ngay thì mở form WF-C1, nhập mã). Phụ lục có sheet nội bộ **Thong_Tin_Chung**: phần A thông tin dự án, phần B từng đoạn báo cáo hệ thống soạn. Chuyên viên sửa số ở các sheet phụ lục, sửa chữ ở **cột E** sheet Thong_Tin_Chung (ô cột E để trống = bỏ đoạn đó); không sửa cột B, D.
2. **Lưu phụ lục đã sửa** vào thư mục máy đồng bộ với Drive (A- QUYẾT TOÁN), tên file tùy ý. Hệ thống nhận file nhờ dấu hồ sơ ẩn trong file, không theo tên. Đừng sửa thẳng file trong Ket_Qua.
3. **Báo cáo (WF-C2).** Mở form WF-C2, nhập mã (muốn chỉ định file thì dán link phụ lục). WF-C2 tìm file .xlsx sửa sau lần xuất phụ lục, mang đúng dấu hồ sơ, lập báo cáo theo phụ lục đó (đoạn theo cột E, bảng theo sheet BC-…) và ghi danh sách **ĐỐI CHIẾU SỐ LIỆU** tô vàng cuối báo cáo (số phụ lục không có trong báo cáo, phụ lục tự lệch…). Xử lý xong thì xóa danh sách này.
4. **Sửa báo cáo** rồi lưu như bước 2 (báo cáo xuất ra cũng mang dấu hồ sơ).
5. **Quyết định (WF-C3).** Mở form WF-C3, nhập mã (có thể dán link báo cáo, link phụ lục). WF-C3 tìm báo cáo (.docx) sửa sau lần xuất báo cáo và phụ lục (.xlsx) sửa sau lần xuất phụ lục, lập dự thảo quyết định theo **số liệu của báo cáo** (báo cáo khác phụ lục thì theo báo cáo) và ghi danh sách đối chiếu cuối quyết định: báo cáo khác phụ lục, số trong báo cáo chưa có trong quyết định, sheet QĐ-… của phụ lục lệch báo cáo (khi đó sửa phụ lục cho khớp rồi chạy lại WF-C3), số hệ thống không đọc được trong báo cáo (đã lấy theo phụ lục, cần kiểm tra). Sheet QĐ-… đi kèm quyết định trong file phụ lục Excel.

**Tự chạy bước 3, 5 (WF-H, đã publish 20/12/2026).** Thay vì mở form, chuyển file đã sửa xong vào một thư mục tên **Hoàn chỉnh** (tạo ở đâu trong A- QUYẾT TOÁN cũng được, mỗi hồ sơ một thư mục hoặc dùng chung). Khoảng 10–40 phút sau: phụ lục .xlsx thì WF-C2 tự lập báo cáo; báo cáo .docx (kèm hoặc không kèm phụ lục) thì WF-C3 tự lập dự thảo quyết định. Mỗi phiên bản file chỉ chạy một lần; muốn chạy lại thì sửa và lưu lại file. Chỉ cho vào thư mục này file đã hoàn chỉnh: báo cáo bỏ vào là coi như chốt, phụ lục cùng lượt đi kèm báo cáo, không lập lại báo cáo. File không có dấu hồ sơ ghi Run_Log trạng thái can_xem (WF-E gom thành lỗi), khi đó chạy form như bước 3, 5 và dán link.

Kết quả từng lần chạy ghi ở Run_Log (workflow WF-C1/WF-C2/WF-C3/WF-H): file đã dùng, file xuất, kết quả AI rà hoặc lý do dừng. Dừng với "Không có file … mang dấu hồ sơ": file chưa đồng bộ lên Drive, lưu thành file mới không qua Save As, hoặc là file lập tay không phải file hệ thống xuất; dán link file vào form để chỉ định.

Các nhãn [CẦN BỔ SUNG], [CẦN KIỂM TRA], [ĐIỀN TAY] trong file xuất: xử lý theo bảng ở mục dưới.

## Bước 3 (cách cũ) – Xuất cả 3 file một lần (WF-C)

Dùng khi không cần sửa phụ lục trước. WF-C chọn bộ mẫu theo thẩm quyền (QĐ 2475/QĐ-UBND), điền vào mẫu Word của Sở và xuất 3 file mới vào **Ho_So/Ket_Qua**; file mẫu không bị sửa.

1. Mở form **WF-C** (đường link ở mục Chuẩn bị), nhập cùng mã hồ sơ. WF-C dừng nếu chưa chạy WF-B.
2. Mở 3 file trong Ket_Qua. Tên file kèm giờ chạy nên mỗi lần chạy không ghi đè lần trước:
   - BaoCao_Phong_&lt;mã&gt;_&lt;giờ&gt;.docx (nhóm C cấp tỉnh) hoặc báo cáo Tổ thẩm tra (dự án UBND tỉnh phê duyệt);
   - DuThao_QD_&lt;STC hoặc UBND&gt;_&lt;mã&gt;_&lt;giờ&gt;.docx;
   - PhuLuc_&lt;mã&gt;_&lt;giờ&gt;.xlsx: PL01 văn bản pháp lý, PL02 thẩm tra chi tiết (có công thức), PL03 phân bổ tài sản, sheet Phát hiện (nội bộ).
3. Xử lý các nhãn trong file trước khi trình:

| Nhãn | Nghĩa | Việc cần làm |
| --- | --- | --- |
| [CẦN BỔ SUNG: …] | Thiếu dữ kiện | Điền vào Thong_Tin_Du_An rồi chạy lại WF-C, hoặc điền thẳng vào file |
| [CẦN KIỂM TRA] | Nhận xét hệ thống viết sẵn | Đối chiếu hồ sơ, sửa nếu cần, xóa nhãn khi đồng ý |
| [ĐIỀN TAY] | Phần hệ thống chưa tự làm | Chuyên viên viết (ví dụ chi tiết Phụ lục 03) |

Sheet *Phát hiện (nội bộ)* chỉ để chuyên viên dùng, xóa trước khi gửi phụ lục kèm hồ sơ trình.

WF-C dùng bộ mẫu Word, Excel Phòng thống nhất trong 03_Mau_bieu, tìm theo tên file: "Nhóm C - Báo cáo…", "Nhóm C - Quyết định…" (.docx), "Nhóm C - Phụ lục…" (.xlsx) và tương tự "Nhóm A,B - …"; có nhiều file cùng loại thì dùng file mới nhất. Muốn đổi mẫu chỉ cần chép file mới đúng tên vào 03_Mau_bieu. Cột Giá trúng thầu luôn là giá theo QĐ kết quả lựa chọn nhà thầu hoặc chỉ định thầu; phụ lục hợp đồng tăng giá chỉ nêu trong nhận xét. File phụ lục Excel được điền vào chính file mẫu của Phòng; các sheet BC-… được dán sẵn vào cuối báo cáo, các sheet QĐ-… vào cuối dự thảo quyết định (trang nằm ngang), thay cho dòng "[COPY …]" của mẫu. Sửa số trên file Excel thì phải sửa cả bảng đã dán trong Word (hoặc chạy lại WF-C).

## Bước 4 – Sửa và chạy lại

| Đã thay đổi gì | Chạy lại |
| --- | --- |
| Sửa Thong_Tin_Du_An (tên, địa điểm, ngày…) | WF-B → phụ lục mới (WF-C1) hoặc WF-C |
| Nhập số thẩm tra, sửa số chủ đầu tư (ô trắng) ở Raw_Chi_Phi_CDT | WF-B → phụ lục mới (WF-C1) hoặc WF-C |
| Đặt status phát hiện trong Findings | Không cần: WF-R tự xuất phụ lục mới khi Findings đổi (hoặc chạy WF-C) |
| Chủ đầu tư nộp bổ sung file (chép vào Ho_So) | WF-0 (tự chạy WF-B) → rà Findings |
| Chủ đầu tư nộp lại tờ trình, Mẫu 01–08/QTDA đã sửa (thay bản cũ) | WF-U (tự chạy WF-0, WF-B) → rà Findings |
| WF-0 báo còn file chưa bóc tách được | WF-0 (tự chạy WF-B) |

WF-0 chạy lại cùng mã chỉ đọc file mới hoặc file còn lỗi, không tốn lại lượt đọc các file đã xong.

### Chủ đầu tư nộp lại tờ trình, mẫu biểu (WF-U)

Dùng khi chủ đầu tư gửi bản sửa của tờ trình đề nghị quyết toán hoặc của Mẫu 01–08/QTDA (PDF, Word hay Excel) để thay bản cũ. Không cần biết bản cũ nằm ở file nào.

1. Trong Ho_So tạo thư mục con **Cap_Nhat** (chỉ tạo một lần), bỏ các file mới vào đó. Không xóa, không đổi tên file cũ.
2. Mở form **WF-U** (đường link ở mục Chuẩn bị), nhập mã hồ sơ. Giữ nguyên trang form: hệ thống đọc file mới (vài phút).
3. Trang xác nhận hiện ra, liệt kê: file cũ bị **thay cả** (sẽ chuyển sang Ho_So/_Ban_Cu), file cũ bị **thay một phần** (vd tờ trình cũ kèm Mẫu 02, 03, 06 không nộp lại: chỉ bỏ phần được nộp lại, phần kia giữ), số dòng bảng chi phí được chép số đã nhập tay. Chọn **Đồng ý thay** rồi Gửi; chọn Hủy thì không thay gì.
4. Hệ thống thay dữ liệu, chuyển file, rồi tự chạy WF-0 và WF-B. Khi Run_Log có dòng của WF-B: xem Review_Flags loại **CAP_NHAT** (dòng chi phí cũ có số nhập tay mà bảng mới không có, hoặc số chủ đầu tư đề nghị đã đổi nên phải xem lại số thẩm tra), rà Findings, chạy WF-C.

Ghi chú: hợp đồng, quyết định, chứng từ không bao giờ bị thay; nộp bổ sung văn bản mới (không thay bản cũ) thì chép thẳng vào Ho_So và chạy WF-0 như bảng trên. Báo lỗi đọc file thì chạy lại WF-U cùng mã (file đã đọc không đọc lại). File .doc phải lưu lại thành .docx hoặc .pdf.

## Bước 5 – Dọn hồ sơ (WF-X)

Chạy WF-X khi hồ sơ đã trình xong và trước khi làm hồ sơ mới. Xóa là vĩnh viễn, không hoàn tác được, nên trước khi chạy hãy tải về các file trong Ket_Qua cần giữ.

1. Mở **WF-X_Don_Dep**, bấm Execute workflow.
2. Form hỏi bốn ô:
   - **Mã hồ sơ cần dọn**;
   - **Gõ lại mã hồ sơ**: gõ lại đúng mã. Gõ khác thì workflow dừng, không xóa gì;
   - **Xóa cả file trong Ho_So?**: *Không* chỉ xóa dữ liệu trong TTQT_BoNho; *Có* xóa thêm mọi file và thư mục con trong Ho_So;
   - **Chỉ dọn dữ liệu của một số file (ref_id)**: để trống là dọn cả hồ sơ; điền ref_id (cách nhau dấu phẩy) thì chỉ xóa dòng của các file đó để WF-0 đọc lại.
   Bấm **Dọn hồ sơ**.
3. Chờ 1–2 phút (workflow nghỉ 5 giây giữa các tab để không vượt hạn mức Google Sheets). Dọn nhiều mã thì chạy lần lượt, cách nhau khoảng 1 phút; bị lỗi giữa chừng thì chạy lại cùng mã. Trang kết quả báo số dòng đã xóa từng tab và số file đã xóa; chi tiết (tên file) ở dòng *WF-X_Don_Dep* trong Run_Log. Hiện trang *Problem submitting response* thường do mã gõ lại không khớp: không có gì bị xóa.

| Bị xóa (chỉ dòng của mã hồ sơ đó) | Giữ lại |
| --- | --- |
| Index_Manifest, Exact_Store, Raw_Phap_Ly, Raw_Hop_Dong, Raw_Chi_Phi_CDT, Review_Flags, Findings, Locked_Numbers, Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam, Khoi_Luong, Nghiem_Thu | Legal_Store, Run_Log, Config_He_Thong, Config_Tham_Quyen |
| File và thư mục con trong Ho_So (khi chọn *Có*) | Thư mục Ho_So/Ket_Qua và các file báo cáo đã xuất |

Dòng của mã hồ sơ khác không bị đụng tới. Tab Thong_Tin_Du_An và Locked_Numbers khớp dòng theo khóa, nên dọn trước khi làm hồ sơ mới để không lẫn số liệu.

## Bước 5b – Lưu trữ hồ sơ đã có quyết định (WF-LT)

Chạy sau khi quyết định phê duyệt quyết toán đã ban hành (đã có đủ phụ lục, báo cáo và quyết định bản hoàn chỉnh):

1. Mở form **WF-LT** https://n8n.lehuyntkh.asia/form/f5baad69-0953-4bb0-be75-ae7368b34b9a, nhập **dossier_id** và gõ lại đúng mã ở ô **nhap_lai_dossier_id**.
2. Ba ô link (`link_phu_luc`, `link_bao_cao`, `link_quyet_dinh`) để trống thì hệ thống tự tìm theo dấu hồ sơ (riêng quyết định không mang dấu thì tìm file `.docx` sửa sau lần xuất cùng thư mục báo cáo chốt).
3. Hệ thống lập file đối chiếu 5 sheet (`Thong_Tin`, `Doi_Chieu`, `Loi_Gap`, `Phat_Hien`, `Truy_Vet`), chép đủ 4 file vào thư mục `Luu_Tru/<tên dự án>` và ghi vào `Danh_Muc_Luu_Tru`. Chỉ khi **kiểm đủ 4 file** mới xóa dòng của hồ sơ khỏi `TTQT_BoNho` và chuyển file đầu vào trong `Ho_So` vào thùng rác. Thiếu bản chốt nào thì hệ thống dừng an toàn (ghi `Run_Log` `can_xem`), không xóa gì.
4. Nhánh lịch hằng ngày (02:00) tự sao lưu các dòng `Run_Log` cũ hơn `RUN_LOG_GIU_NGAY` ngày (mặc định 90) sang file `Run_Log_<năm>` trong `Luu_Tru`, giữ nguyên nguồn chờ duyệt dọn.

## Báo lỗi khi thao tác (WF-E)

Gặp lỗi (số sai, câu chữ sai, thiếu dữ liệu, sai mẫu, workflow treo): mở form **Báo lỗi TTQT** https://n8n.lehuyntkh.asia/form/63723ae1-2915-4f37-afbc-fdb1def215b7, chọn bước, loại lỗi, ghi rõ lỗi ở đâu và đúng ra phải thế nào. Trang kết quả báo lỗi đã vào tab Loi\_Van\_Hanh và đã được báo mấy lần (cùng lỗi thì gộp một dòng, cột so\_lan tăng). Lỗi workflow dừng giữa chừng và lỗi trong Run\_Log, Review\_Flags, Xuat\_Tu\_Dong, Findings "Bỏ qua" được WF-E tự ghi mỗi 30 phút vào tab Loi\_Van\_Hanh (không sửa tay tab này). Định kỳ gõ `/xu-ly-loi` cho trợ lý AI: AI phân tích mọi lỗi đang mở và đề xuất sửa trong một lượt, chỉ sửa khi được duyệt.

## Học từ kết quả cuối cùng (/hoc-ket-qua)

Sau khi chuyên viên chốt xong phụ lục, báo cáo thẩm tra và dự thảo quyết định (đã chạy `WF-LT` lưu vào `Luu_Tru` hoặc muốn đối chiếu trực tiếp cặp file bản hệ thống tạo và bản hoàn chỉnh của một hồ sơ `TEST-…` mà không xóa dữ liệu), gõ `/hoc-ket-qua` cho trợ lý AI (Antigravity, Claude Code hoặc Codex):

- **Chế độ A (theo đợt từ `Luu_Tru`):** Gõ `/hoc-ket-qua` — trợ lý đọc `Danh_Muc_Luu_Tru` (tab `Danh_Muc` và `Nhat_Ky_Hoc`), tải tạm các file `DoiChieu_*.xlsx` chưa học vào `.tam_hoc/` (không đưa lên Git), chạy phân tích cục bộ 0 token (`scripts/hoc_ket_qua.js`).
- **Chế độ B (đối chiếu trực tiếp một hồ sơ, không xóa gì):** Gõ `/hoc-ket-qua TEST-…` kèm đường dẫn/link cặp file bản hệ thống và bản chuyên viên chốt — trợ lý chạy trực tiếp lõi `Doi_Chieu` chỉ đọc.
- Trợ lý lập **một báo cáo ẩn danh** gồm 5 chỉ số KPI (tỷ lệ khớp số ban đầu, số chỗ sửa số/sửa chữ theo PL/BC/QĐ, tỷ lệ `SW-KT` sửa lố, số chỗ điền trống và PDF đã ký) và các nhóm mẫu sai lệch xếp vào 4 rổ (lỗi kỹ thuật, quy tắc nghiệp vụ cần quyết, đặc thù dự án, văn phong cá nhân), rồi **dừng chờ người dùng duyệt** trước khi sửa kho hoặc cập nhật tab `Nhat_Ky_Hoc`.

## Xử lý sự cố thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| Run_Log báo "CHUA BOC TACH DUOC … sau 3 vong" | Gemini quá tải. Chờ 10–15 phút, chạy lại WF-0 cùng mã |
| WF-0 báo "Khong co file pdf/docx/xlsx" | Ho_So trống hoặc toàn file .doc/.xls hoặc trên 40 MB. Lưu lại định dạng mới hoặc tách file |
| Review_Flags có FILE_LON mức Cao | Đọc tay file đó, điền số liệu vào Thong_Tin_Du_An hoặc tách thành file nhỏ rồi chạy lại WF-0 |
| Findings có "VAN BAN KHAC DU AN" (mức Cao) | Hồ sơ nộp nhầm văn bản dự án khác; hệ thống không dùng văn bản đó. Đề nghị chủ đầu tư nộp lại |
| WF-C dừng với "Chua co Locked_Numbers" | Chạy WF-B trước |
| WF-C dừng với "Khong co dong nao trong Raw_Chi_Phi_CDT" | WF-0 chưa đọc được bảng chi phí (Mẫu 04/QTDA). Kiểm file Excel của chủ đầu tư đã là .xlsx chưa |
| Báo cáo chọn sai mẫu (Sở Tài chính / UBND tỉnh) | Sửa `nhom_du_an`, `cap_quan_ly` trong Thong_Tin_Du_An, chạy lại WF-C |
| Findings có R09 `mau-06-chua-doc`, hoặc hồ sơ làm trước 14/12/2026 có Mẫu 06 | Hệ thống chưa đọc số Mẫu 06. Chạy WF-X với chi_ref_id của file chứa Mẫu 06 (tờ trình hoặc file Excel bộ mẫu), rồi chạy lại WF-0 và WF-B. Không muốn đọc lại thì *Bỏ qua* và ghi số tay vào báo cáo |
| WF-C2/WF-C3 dừng "Không có file … mang dấu hồ sơ" | Kiểm file đã đồng bộ lên Drive (A- QUYẾT TOÁN) chưa; file phải sửa từ file hệ thống xuất (giữ dấu). Dán link file vào form để chỉ định |
| WF-X dừng với "Ma ho so nhap lai … khong trung" | Gõ lại đúng mã ở ô "Gõ lại mã hồ sơ"; chưa có gì bị xóa |

Lỗi khác: ghi lại mã hồ sơ, tên workflow và dòng Run_Log cuối cùng để kiểm tra.
