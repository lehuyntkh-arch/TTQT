# Bắt đầu ở đây: hồ sơ đầu tiên

Trang này dành cho chuyên viên thẩm tra mới. Đọc hết mất khoảng 5 phút. Làm theo đúng thứ tự là ra được bộ dự thảo phụ lục, báo cáo, quyết định cho một hồ sơ. Chi tiết từng bước ở [Hướng dẫn vận hành](huong_dan_van_hanh.md); từ lạ tra [Thuật ngữ](thuat_ngu.md).

## Hệ thống làm gì, anh/chị làm gì

| Hệ thống tự làm | Chuyên viên làm |
| --- | --- |
| Đọc hồ sơ (PDF, Word, Excel), ghi số vào bảng tính TTQT_BoNho | Chép hồ sơ vào Drive, đặt mã hồ sơ |
| Đối chiếu, tính phí thẩm tra, liệt kê phát hiện ở tab Findings | Quyết định từng phát hiện: Chấp nhận, Bỏ qua hoặc ghi ý kiến |
| Xuất phụ lục, báo cáo, dự thảo quyết định; AI rà chính tả | Sửa phụ lục, sửa báo cáo, ký trình |

Hệ thống không bao giờ tự quyết số thẩm tra: số nào khác số chủ đầu tư đều do chuyên viên chốt.

## 7 bước

1. **Chép hồ sơ.** Dọn sạch thư mục Ho_So (hồ sơ cũ dọn bằng WF-X), chép bộ hồ sơ mới vào. File .doc, .xls phải lưu lại thành .docx, .xlsx. Đặt một mã ngắn không dấu, ví dụ `DS-2026-01` (mã `TEST-…` chỉ để chạy thử).
2. **Bóc tách (WF-0).** Mở form **WF-0** (đường link cố định ở mục Chuẩn bị của [Hướng dẫn vận hành](huong_dan_van_hanh.md)), nhập mã. Chờ 10–20 phút. Xong, WF-0 tự gọi WF-B đối chiếu.
3. **Kiểm thông tin dự án.** Mở bảng tính TTQT_BoNho, tab **Thong_Tin_Du_An**: ô trống hoặc sai thì sửa tay (hệ thống giữ ô đã sửa). Kiểm kỹ `nhom_du_an`, `cap_quan_ly` vì chúng quyết định mẫu Sở Tài chính hay UBND tỉnh. Tab **Review_Flags**: file cần đọc tay.
4. **Quyết định phát hiện.** Tab **Findings**, đọc mức Cao trước. Mỗi dòng đặt cột `status` là *Chấp nhận* hoặc *Bỏ qua*; có ý kiến khác thì ghi vào ô vàng `y_kien_cv`, AI (WF-R) rà trong vài phút. Số thẩm tra khác số chủ đầu tư thì nhập ở tab **Raw_Chi_Phi_CDT** (ô trắng).
5. **Nhận phụ lục.** Khi không còn dòng *Mới* và bảng tính để yên 5 phút, hệ thống tự xuất PhuLuc_&lt;mã&gt;_&lt;giờ&gt;.xlsx vào Ket_Qua. Tải về, sửa số ở các sheet phụ lục, sửa chữ ở cột E sheet Thong_Tin_Chung, lưu vào thư mục đồng bộ Drive (A- QUYẾT TOÁN), tên tùy ý. Không sửa thẳng file trong Ket_Qua.
6. **Nhận báo cáo, rồi quyết định.** Cách dễ nhất: bỏ phụ lục đã sửa vào một thư mục tên **Hoàn chỉnh**, 10–40 phút sau có báo cáo (WF-C2). Sửa báo cáo, bỏ vào thư mục Hoàn chỉnh, 10–40 phút sau có dự thảo quyết định (WF-C3). Muốn nhanh thì mở form WF-C2, WF-C3 (đường link ở mục Chuẩn bị của [Hướng dẫn vận hành](huong_dan_van_hanh.md)). Cuối mỗi file có danh sách **ĐỐI CHIẾU SỐ LIỆU** tô vàng: xử lý xong thì xóa.
7. **Dọn hồ sơ (WF-X).** Trình xong, tải về các file cần giữ, chạy WF-X để xóa dữ liệu hồ sơ trước khi làm hồ sơ mới.

## Thấy gì thì làm gì

| Thấy | Làm |
| --- | --- |
| Nhãn [CẦN BỔ SUNG: …] trong file | Thiếu dữ kiện: điền vào Thong_Tin_Du_An rồi xuất lại, hoặc điền thẳng vào file |
| Nhãn [CẦN KIỂM TRA] | Câu hệ thống viết sẵn: đối chiếu hồ sơ, đồng ý thì xóa nhãn |
| Nhãn [ĐIỀN TAY] | Phần hệ thống chưa làm: chuyên viên tự viết |
| Chữ tô vàng do AI sửa | AI chỉ sửa chữ, không đổi số; xem danh sách ở sheet AI_Sua hoặc cuối văn bản |
| Run_Log ghi "CHUA BOC TACH DUOC" | Gemini quá tải: chờ 10–15 phút, chạy lại WF-0 cùng mã (chỉ đọc lại file còn thiếu) |
| Findings ghi "VAN BAN KHAC DU AN" | Hồ sơ lẫn văn bản dự án khác: đề nghị chủ đầu tư nộp lại |
| Chờ quá lâu không thấy phụ lục | Findings còn dòng *Mới*, hoặc mở form WF-C1 xuất ngay |
| "Không có file … mang dấu hồ sơ" | File chưa đồng bộ lên Drive hoặc không sửa từ file hệ thống xuất: dán link file vào form WF-C2/WF-C3 |
| Lỗi khác, số sai, câu sai | Mở form báo lỗi WF-E (đường link ở [Hướng dẫn vận hành](huong_dan_van_hanh.md), mục Báo lỗi) |

Mọi lần chạy đều ghi một dòng ở tab **Run_Log** (cột `trang_thai`: `xong` là được, `loi`, `can_xem` là cần xem). Nghĩa từng mã: [Thuật ngữ](thuat_ngu.md).
