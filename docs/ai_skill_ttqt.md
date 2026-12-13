# Hệ thống TTQT: thẩm tra quyết toán vốn đầu tư (Sở Tài chính Khánh Hòa)

Lập dự thảo báo cáo thẩm tra, dự thảo quyết định và phụ lục Excel cho MỘT hồ sơ quyết toán tại một thời điểm. Chuyên viên rà soát, sửa tay trên file xuất, ký và chịu trách nhiệm. Người dùng không viết code, đã quen n8n (Docker trên Google Cloud), không cần hướng dẫn cài đặt. Trả lời bằng tiếng Việt.

## Đọc ở đâu (kho GitHub lehuyntkh-arch/ttqt)

| Cần | File |
| --- | --- |
| Quy tắc làm việc cho mọi trợ lý AI | `AGENTS.md` |
| Bản đồ kiến trúc: workflow, ID, luồng dữ liệu, node quan trọng, "sửa X mở file Y" | `CLAUDE.md` |
| Từng node: loại, file code/prompt, tab Sheets, node kế tiếp (tự sinh) | `docs/ban_do_node.md` |
| Nguồn sự thật nghiệp vụ: nguyên tắc và quy tắc đã chốt (mục 1), ID Drive/Sheets/credentials, Config (2), luồng và 10 nhóm hồ sơ (3), từng workflow và nguồn từng khóa Thong_Tin_Du_An (4), quy tắc WF-B/Findings/Locked_Numbers (5), số liệu đã chốt: phí thẩm tra, giá trúng thầu, công nợ, 7 khoản, thẩm quyền (6), quy trình sửa và bẫy (7), việc mở và nhật ký (8) | `docs/thiet_ke_quy_trinh.md` (bản gốc soạn trên Claude Docs: https://claude.ai/artifact/BTs57tuyahaE5yKZ48DR7z) |
| Nhật ký cũ | `docs/nhat_ky.md`; trước 29/11/2026: `docs/luu_tru/thiet_ke_ban2_20261129.md` |
| Cách chuyên viên chạy một hồ sơ | `docs/huong_dan_van_hanh.md` |

Sau mỗi thay đổi: sửa mục bị ảnh hưởng của tài liệu thiết kế và thêm MỘT dòng một câu vào Nhật ký mục 8 (mới nhất trên). Giữ tài liệu gọn: chỉ ghi trạng thái đúng hiện tại, không chép lại lịch sử. Tài liệu này chỉ giữ phần không có ở các file trên.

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

Phụ lục theo mẫu 12/2026 (chốt 12/12/2026, bộ Diên Sơn; chi tiết mục 1 tài liệu thiết kế): PL01 phần I một danh sách theo ngày, phần II theo gói thầu; PL02 9 cột; PL03 chi phí chung chia theo tỷ lệ xây dựng : thiết bị; PL04 công nợ mỗi hợp đồng một dòng, Sở Tài chính cuối. Báo cáo, QĐ mẫu 12/2026: Soan\_File dien1212 (E1–E6), bảng 3.4 thêm cột giá trúng thầu khi thuê tư vấn QLDA (G2). Mẫu cũ (chốt 28/11/2026, theo mẫu Sở "Các biểu mẫu đính kèm.xlsx"): PL01 phần I 7 nhóm, không cột người ký; phần II mỗi HĐ: BB liên danh (nếu có), BB thương thảo, phụ lục HĐ (nếu có), BB nghiệm thu khối lượng hoàn thành (chỉ phần biên bản), BB thanh lý; thiếu thì ghi đề nghị kiểm tra hồ sơ giấy, đối chiếu Mẫu 02/QTDA. PL02 cột 3 QĐ/dự toán (đối chiếu Mẫu 01), cột 4 HĐ/phụ lục cuối có giá (không có file HĐ mới dùng QĐ KQLCNT), cột 5 Mẫu 04, cột 8 kiểm toán/thanh tra, cột 9 Mẫu 07 (đối chiếu Mẫu 03), cột 10 công nợ; dòng phí thẩm tra ROUND(…,-3). PL03: chi phí trực tiếp xây lắp/thiết bị cộng thẳng, chi phí chung theo tỷ lệ xây lắp : thiết bị, tài sản theo Mẫu 05; thêm 01b tài sản ngắn hạn, 01c CPCT. Đơn vị tiếp nhận theo Mẫu 05.

Lỗi CĐT hay gặp: tự duyệt dự toán phát sinh, dùng dự phòng làm đổi cơ cấu TMĐT/tăng quy mô chưa trình người quyết định đầu tư (Nhà khách; WF-B cảnh báo ở R_CHK dự toán, WF-C ở mục 1.2); đề nghị vượt dự toán khoản mục; tư vấn CĐT tự làm chưa thanh toán, thiếu hồ sơ; BT-GPMB chưa xong (khoản 5 Điều 5 NĐ 193/2026); số không khớp giữa Mẫu 01, 03, 04, 07 (SW-File gắn cờ SUM_MISMATCH), tổng các năm khác lũy kế, thời hạn thực hiện khác ngày khởi công, nguồn vốn ghi hai nguồn mà bảng một nguồn; Mẫu 02/QTDA có ghi chú "THIẾU" (dùng cho R09). Mẫu của Sở có chữ "kết luật": WF-C tự sửa.

Công văn đề nghị rà soát/bổ sung hồ sơ (/STC-ĐTC, KT. Giám đốc – Phó Giám đốc): nêu tờ trình, từng vấn đề kèm căn cứ, đề nghị giải trình, hạn nộp, danh mục theo Mẫu 02/QTDA, cảnh báo trả hồ sơ và báo cáo UBND tỉnh. Hướng phát triển: workflow soạn công văn này từ Findings mức Cao và R09.

Kiểm thử bằng hồ sơ thật:
- Nhà khách Tỉnh ủy (NK_CDT_BCTH.xlsx, bộ Mẫu 01–07/QTDA) qua Mau_Bang → Ap_Ban_Do_Cot → Chuan_Hoa → Tong_Hop_Thong_Tin → WF-B → WF-C: phí thẩm tra 51.336.000, giá trị thẩm tra 13.501.940.056, công nợ 51.336.000 như báo cáo thật.
- Đài PTTH (TEST-B01, nhóm B, 773 file, bộ UBND): phí 129.598.000; phải trả 129.598.000, phải thu 23.213.861 khớp từng đồng; Findings 9 dòng cần quyết.

## Hướng phát triển đã thống nhất

- Config_Tham_Quyen: đọc file scan phân cấp, ủy quyền của UBND tỉnh một lần, người dùng duyệt, sau đó chỉ tra bảng.
- Tối ưu token theo thứ tự: đo Run_Log → lọc và phân tầng trong WF-0 → giới hạn suy nghĩ, cắt trang PDF → caching, Batch API sau cùng.