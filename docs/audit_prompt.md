# Sổ audit lời nhắc Gemini: lỗi hay gặp, cách kiểm

Dành cho trợ lý AI tinh chỉnh kho: đọc trước khi rà hoặc sửa lời nhắc (prompt) và code dựng, đọc lời nhắc. Mỗi lần audit thì thêm lỗi mới vào mục 3, thêm một dòng mục 6, không mở file mới. Lỗi vận hành từng hồ sơ ở tab Loi_Van_Hanh (`/xu-ly-loi`), bẫy n8n và Sheets ở mục 7 [thiet_ke_quy_trinh.md](thiet_ke_quy_trinh.md); file này không chép lại.

## 1. Yêu cầu tiên quyết, audit không được làm yếu đi

Nguồn sự thật là mục 1 [thiet_ke_quy_trinh.md](thiet_ke_quy_trinh.md) và [../AGENTS.md](../AGENTS.md). Đề xuất đụng một dòng dưới đây thì dừng, hỏi người dùng:

| Yêu cầu | Khi sửa lời nhắc phải giữ |
| --- | --- |
| Code tính, Gemini đọc | Không bảo Gemini cộng, trừ, suy ra số. Cần tổng thì cho chép từng dòng, code cộng |
| Ý kiến chuyên viên là kết luận cuối cùng | WF-R không tranh luận, không đánh giá đúng sai, đoạn báo cáo thống nhất với ý kiến |
| Số lệch giữa các mẫu của chủ đầu tư | Chỉ cảnh báo, không tự điều chỉnh |
| Khung pháp lý NĐ 193/2026/NĐ-CP, TT 73/2026/TT-BTC | Không thay, không thêm bước so nghị định khác (ngoại lệ R15) |
| AI sửa file xuất chỉ sửa chữ | Không đổi chữ số, không dùng hiểu biết ngoài hồ sơ để đổi tên, trích yếu |
| Hợp đồng, phụ lục, Mẫu QTDA… đọc bằng MODEL_MANH | Không đổi sang mô hình rẻ để tiết kiệm |
| Khóa miễn phí trước, trả phí khi lỗi | Sửa node Gemini thì sửa cả cặp X, X_Free |
| Ngữ cảnh WF-R tối đa 20.000 ký tự | Rút gọn bên trong, không nâng trần |
| Quy tắc chung cho mọi hồ sơ | Không ghi tên dự án, số văn bản, số tiền của một hồ sơ vào lời nhắc làm điều kiện |
| Không publish, không chạy hồ sơ thật khi chưa được đồng ý | Sửa bản nháp bằng MCP update_workflow |

## 2. Cách audit một lượt

1. Đọc [ke_hoach/README.md](ke_hoach/README.md), rồi file này. So `updatedAt` n8n với `workflows/`; lệch thì `/dong-bo` trước.
2. Đọc lời nhắc ở `nodes/`: file `.txt` (SW-File, WF-0) và chuỗi trong code: WF-R `Gom_Ngu_Canh.js`, SW-KT `Lap_AI1.js`, `Lap_AI2.js`, SW-KM `Tom_Bo_Mau.js`, SW-NT `Chon_Bac.js`.
3. Với mỗi lời nhắc, đọc luôn node dựng dữ liệu phía trước và node đọc kết quả phía sau. Phần lớn lỗi nằm ở chỗ nối, không ở câu chữ.
4. Đối chiếu bảng lỗi mục 3. Nghi vấn mới phải có bằng chứng: tên node và ca thử hỏng trên bản hiện tại.
5. Đối chiếu từng đề xuất với mục 1 và mục 4 trước khi báo người dùng.
6. Được duyệt thì theo `/sua-node`. Thêm ca vào `test/thu_prompt.js`; chạy ca đó trên bản cũ (`git archive HEAD nodes | tar x -C <thư mục>`, `GOC_NODES=<thư mục>/nodes node test/thu_prompt.js`) phải báo LỖI, bản mới phải đạt. Rồi `npm run kiem`.

## 3. Lỗi hay gặp

| Mã | Dấu hiệu | Hậu quả | Cách tìm | Cách sửa chung | Đã gặp |
| --- | --- | --- | --- | --- | --- |
| P1 | Lời nhắc nói có thứ thực tế không gửi (file đính kèm, khung, bảng) | AI bịa căn cứ, số trang | Với mỗi nhánh If sau node dựng lời nhắc: nhánh thiếu dữ liệu có đổi câu không | Đổi câu ở node biết dữ liệu có hay không | WF-R Chon_File, sửa 22/12/2026 |
| P2 | Cắt chuỗi JSON ở cuối bằng `slice(0, N)` | Mất phần xếp sau, JSON hỏng, AI tưởng hồ sơ không có | Tìm `slice(0,` gần `prompt`, `JSON.stringify`; xem khóa nào nằm cuối | Rút từng phần theo mức quan trọng, giữ id, ghi `da_rut_gon` | WF-R Gom_Ngu_Canh (`rutGon`), sửa 22/12/2026 |
| P3 | Danh sách từ cấm quá rộng | Sai tên gói thầu ("Hệ thống…"), sai thuật ngữ ("ý kiến kiểm toán") | Thử từ cấm với tên gói, tên văn bản thường gặp | Cấm theo nghĩa (nói về ai, cái gì), nêu ngoại lệ tên riêng | WF-R, sửa 22/12/2026 |
| P4 | Hai câu lệnh trái nhau trong một lời nhắc | AI chọn tùy lần chạy | Tìm cặp "không… / thì…" cùng một việc (cộng, bỏ dòng, viết lại) | Bỏ một câu, hoặc ghi rõ ngoại lệ | Gemini_Boc_Mau Mẫu 03 (không tự cộng / nhiều nguồn thì cộng); WF-R (cấm viết thiếu văn bản / phải theo ý kiến), sửa 22/12/2026 |
| P5 | Giao phép tính tiền cho Gemini | Số sai không ai biết | Tìm "cộng", "tổng", "chia", "trừ" trong lời nhắc | Chép từng dòng, code cộng; thử cả trường hợp dòng cha có số để không cộng hai lần | Gemini_Boc_Mau Mẫu 03, Gop_Bo_Mau, sửa 22/12/2026 |
| P6 | Bảo AI làm "theo hiểu biết" về văn bản mới (sau thời điểm học của mô hình) | Sửa theo mẫu tưởng tượng | Tìm "theo hiểu biết", "theo quy định" không kèm nội dung | Không có căn cứ thì thu hẹp việc, nói rõ không nhận xét phần đó | SW-KT Lap_AI1 khi chưa có khung, sửa 22/12/2026 |
| P7 | Lời nhắc còn hướng dẫn việc đã chuyển sang workflow khác | Tốn token, dễ hiểu nhầm | So từng loại tài liệu trong lời nhắc với node Can_* phía trước | Bỏ phần thừa, giữ dạng đầu ra (số phần tử mảng) | Gemini_Boc_KL phần biên bản nghiệm thu, sửa 22/12/2026 |
| P8 | Hai bản lời nhắc chép tay lệch nhau | Kết quả khác nhau giữa khóa miễn phí và trả phí | `npm run kiem` (kiem_cau_truc mục 10) | Lời nhắc tĩnh dùng `$('X').params.text`; có biểu thức thì sửa cả hai | Chưa lệch; có nguy cơ: Gemini_Boc_KL, Gemini_Trang_Dau |
| P9 | Cùng một trường, hai lời nhắc quy ước khác nhau | Số vào sai cột | So quy ước cột giữa SW-File và SW-NT | Theo workflow đang ghi dữ liệu cuối cùng | Cột khối lượng biên bản (kl_ky_nay / kl_luy_ke), hết sau khi sửa P7 |

## 4. Đã xét, không sửa (đừng đề xuất lại nếu không có bằng chứng mới)

| Đề xuất | Vì sao không |
| --- | --- |
| Bỏ lần đọc lại bằng MODEL_MANH của Mẫu 01, 03, 05 dạng PDF vì `Gemini_Boc_Mau` đọc tiếp | Trái yêu cầu Mẫu QTDA đọc bằng MODEL_MANH; `Can_Boc_Mau` loại một số tên file nên có file chỉ được đọc ở lần này |
| Bỏ trường `trang_nguon`, `phuong_thuc`, `so_kien_nghi`… vì không node nào gọi tên | WF-R gửi cả khối dữ liệu đã bóc cho AI tra căn cứ (hàm `gon`), nên vẫn có dùng. "Không node nào gọi tên" chưa đủ để kết luận là thừa |
| Tách `Gemini_Boc_Tach` thành nhiều lời nhắc theo loại văn bản | Thêm lượt gọi mỗi file; chưa có số đo cho thấy đọc đúng hơn |

## 5. Còn mở

- Ho_So_Mau/Nhom_B trống: SW-KT với dự án nhóm A, B chỉ rà chính tả, mâu thuẫn tới khi có hồ sơ mẫu.
- Sửa ngày 22/12/2026 mới thử bằng dữ liệu tự dựng, chưa chạy Gemini thật. Lần chạy TEST tới xem: Mẫu 03 nhiều nguồn vốn, một ý kiến chuyên viên có nhiều văn bản căn cứ, một gói tên bắt đầu bằng "Hệ thống".
- File đã đọc trước khi publish giữ kết quả cũ trong Exact_Store; muốn áp cách đọc Mẫu 03 mới phải đọc lại file đó (WF-X chi_ref_id rồi WF-0).

## 6. Lịch sử audit

| Ngày | Agent | Phạm vi | Kết quả |
| --- | --- | --- | --- |
| 22/12/2026 | Claude Code | Lời nhắc của SW-File, WF-0, WF-R, SW-KT, SW-KM, SW-NT | Sửa P1–P7 (bản nháp n8n), rút lại 2 đề xuất (mục 4), thêm `test/thu_prompt.js` |
