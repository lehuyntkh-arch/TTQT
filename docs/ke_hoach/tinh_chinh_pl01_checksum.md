# Kế hoạch: Tinh chỉnh Phụ lục 01 (Văn bản pháp lý) và Kiểm tra chéo số liệu (Checksum)

## Thông tin chung

- Mã việc: tinh_chinh_pl01_checksum
- Mục tiêu: Làm sạch Phụ lục 01 (khử trùng số ký hiệu + ngày ban hành, gom phụ lục về đúng gói thầu, gom và sắp xếp gói thầu theo ngày ký hợp đồng đầu tiên, lọc gọn Mục I chỉ giữ kết quả phê duyệt/kết luận cuối cùng cấp dự án) và bổ sung kiểm chuẩn đầu ra (schema) + kiểm tra chéo cộng tổng số liệu (checksum, tự đọc lại khi lệch) miễn phí không cần hạ tầng rời.
- Phạm vi: `nodes/WF-0/Tong_Hop_Thong_Tin.js`, `nodes/WF-C/Dung_Phu_Luc.js`, `nodes/WF-C/Soan_File.js` (`pl01DanhMuc`), `nodes/SW-File/Phan_Tich_Json.js`, `nodes/WF-B/Chay_Quy_Tac.js`, bộ kiểm thử (`test/thu_danh_muc.js`, `test/thu_quy_tac.js`, `test/thu_checksum.js`), tài liệu (`docs/thiet_ke_quy_trinh.md`, `docs/nhat_ky.md`), phiên bản giao diện (`giao_dien/`). KHÔNG publish workflow, KHÔNG chạy hồ sơ thật khi chưa được người dùng đồng ý; KHÔNG cài thêm Vector DB rời.
- Người yêu cầu: người dùng
- Ngày mở: 23/12/2026
- Trạng thái chung: đã đóng

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 23/12/2026 | Q1 | Triển khai 4 nhóm tinh chỉnh PL01 (khử trùng `Đ/D` & biến thể/Word+scan/bản nháp; gom phụ lục về đúng gói; gom và sắp xếp gói theo ngày ký hợp đồng đầu tiên xa nhất → gần nhất; lọc gọn Mục I) áp dụng chung cho mọi hồ sơ | "1. Đồng ý." |
| 23/12/2026 | Q2 | Ranh giới Mục I: bỏ QĐ giao/điều chỉnh kế hoạch vốn và bỏ các tài liệu không phải kết quả phê duyệt cuối cùng (thông báo thẩm định, thẩm duyệt thiết kế, tờ trình, hồ sơ đấu thầu nội bộ, hành chính/năng lực, chứng từ thanh toán, VBQP) | "2. bỏ QĐ giao/điều chỉnh kế hoạch vốn; các tài liệu đó (không phải là kết quả cuối cùng) thì bỏ đi khỏi mục I, không cần liệt kê." |
| 23/12/2026 | Q3 | Văn bản chỉ xuất hiện qua dẫn chiếu ở Mục I: vẫn giữ nếu thuộc nhóm pháp lý cốt lõi, nhưng khử trùng theo đúng quy tắc chung | "3. Vẫn giữ nhưng cái nào trùng nhau thì bỏ đi (giống quy tắc chung)." |
| 23/12/2026 | Q4 | Tầng xử lý chính xác và ghép ca khó: chọn phương án ít tốn kém nhất mà vẫn hiệu quả (luật xác định + chuẩn hóa mã loại + đa tầng ghép phụ lục/gói không tốn token/hạ tầng; tận dụng sẵn nhánh đọc lại `Gemini_TTQT_Free` khi lệch tổng) | "2. chọn phương án nào ít tốn kém hơn mà vẫn hiệu quả." |
| 23/12/2026 | Q5 | Gộp chung kiểm tra chéo cộng tổng số liệu (Checksum + tự đọc lại khi lệch ở SW-File và kiểm tra từng dòng nhóm ở WF-B R_CHK) vào cùng đợt | "3. gộp chung luôn" |
| 23/12/2026 | Q6 | Đẩy 5 Code node đã sửa lên 4 workflow (`SW-File`, `WF-0`, `WF-B`, `WF-C`) bằng `day-node` (tự publish bản mới trên n8n) | "Đồng ý đẩy qua day-node" |

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Mở sổ kế hoạch và rà chi tiết mẫu dữ liệu PL01, checksum hiện có | — | xong | Antigravity | 23/12/2026 | cùng commit | `node test/kiem_so.js` | Đã kiểm `updatedAt` 4 WF khớp kho |
| B2 | Tinh chỉnh PL01 ở `WF-0/Tong_Hop_Thong_Tin.js`, `WF-0/Phan_Nhom_Ho_So.js`, `WF-C/Dung_Phu_Luc.js` | B1 | xong | Antigravity | 23/12/2026 | cùng commit | Mô phỏng `NDK-2026-01` (Mục I 155→21, Chưa XĐ 26→0, 20 gói theo ngày HĐ đầu) + `test/thu_danh_muc.js` | Không cần chạm `Soan_File.js` vì `Dung_Phu_Luc` thay toàn bộ sheet PL01 |
| B3 | Bổ sung chuẩn hóa schema + checksum số liệu ở `SW-File/Phan_Tich_Json.js` và mở rộng `R_CHK` từng nhóm ở `WF-B/Chay_Quy_Tac.js` | B1 | xong | Antigravity | 23/12/2026 | cùng commit | `test/thu_checksum.js` + `test/thu_quy_tac.js` | Dùng sẵn nhánh `can_manh` + `Gemini_TTQT_Free` |
| B4 | Bổ sung ca kiểm thử mới, chạy hồi quy `npm run kiem` và kiểm tra bản nháp `giao_dien/` | B2, B3 | xong | Antigravity | 23/12/2026 | cùng commit | `npm run kiem` 21/21 đạt | Đã chạy `TEST-DS06`, `thu_giao_dien`, `thu_danh_muc`, `thu_quy_tac`, `thu_checksum` |
| B5 | Đẩy 5 node đã sửa lên n8n (4 WF: `WF-0`, `WF-C`, `SW-File`, `WF-B`), đồng bộ về kho (`npm run dong-bo`) | B4 | xong | Antigravity | 23/12/2026 | cùng commit | `day_node.js` 5/5 KHỚP + `npm run dong-bo` + `npm run kiem` | Đã đẩy và đồng bộ: SW-File `3b80986e`, WF-0 `014e9598`, WF-B `6cebc4ad`, WF-C `66789a9e` |
| B6 | Cập nhật `docs/thiet_ke_quy_trinh.md`, `docs/nhat_ky.md`, phiên bản `giao_dien/` (`1.1.2`), `CHANGELOG.md`, cập nhật sổ và commit | B5 | xong | Antigravity | 23/12/2026 | cùng commit | `npm run kiem` 21/21 đạt + `git status` sạch | |

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 23/12/2026 13:50 | Antigravity | B5–B6 | Đẩy 5 node lên 4 WF qua `day-node`, đồng bộ kho (`npm run dong-bo`), cập nhật tài liệu thiết kế, Nhật ký, nâng `giao_dien` 1.1.2, đóng sổ kế hoạch | `npm run kiem` 21/21 đạt | `http_secret` 401 với header `X-N8N-API-KEY` | Chuyển `raw_secret` (`N8N_API_KEY_RAW`), đẩy 5/5 KHỚP | Đã đóng; người dùng cập nhật máy chủ web (`1.1.2`) để xem bản nháp PL01 mới |
| 23/12/2026 08:38 | Antigravity | B1–B4 | Hoàn tất sửa code cục bộ cho PL01 (`WF-0`, `WF-C`) + Schema/Checksum (`SW-File`, `WF-B`) + viết bổ sung kiểm thử (`thu_danh_muc.js`, `thu_quy_tac.js`, `thu_checksum.js`) | `thu_danh_muc`, `thu_quy_tac`, `thu_checksum`, `TEST-DS06`, `thu_giao_dien` đều đạt; trên `NDK-2026-01` Mục I 155→21, Chưa XĐ 26→0 | — | — | Chờ người dùng chốt cách đẩy lên n8n (B5) rồi chạy B6 |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
