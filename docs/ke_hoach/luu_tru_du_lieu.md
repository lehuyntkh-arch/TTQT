# Kế hoạch: Lưu trữ hồ sơ đã xong, giới hạn Run_Log

## Thông tin chung

- Mã việc: luu_tru_du_lieu
- Mục tiêu: TTQT_BoNho chỉ còn dữ liệu của hồ sơ đang làm và Run_Log gần đây, để lượng đọc mỗi lần chạy không tăng theo số hồ sơ đã làm. Hiện mọi node đọc Sheets (trừ SW-NT Doc_Exact) kéo nguyên tab của mọi hồ sơ vào n8n; Exact_Store (ô tới 45.000 ký tự) được WF-0 đọc 3 lần mỗi đợt, WF-R, WF-U cũng đọc nguyên tab; WF-E, WF-H đọc nguyên Run_Log mỗi 30 phút. Sau vài chục hồ sơ n8n sẽ chậm, có thể hết bộ nhớ; file Sheets còn giới hạn 10 triệu ô.
- Phạm vi: workflow mới WF-LT (lưu trữ kết quả một hồ sơ rồi dọn dữ liệu của hồ sơ khỏi TTQT_BoNho; dọn Run_Log theo lịch), WF-E Quet_Loi_Mem (chỉ xét dòng trong 90 ngày), WF-H Chon_File (bỏ file sửa trước 90 ngày, vì khóa chống gọi lại nằm trong Run_Log), Config_He_Thong (khóa mới), tài liệu. KHÔNG lưu trữ hồ sơ đầu vào, KHÔNG khôi phục; KHÔNG đổi tên tab, tên cột TTQT_BoNho; KHÔNG sửa WF-L.
- Người yêu cầu: người dùng
- Ngày mở: 20/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 20/12/2026 | Q0 | Lập kế hoạch lưu trữ dữ liệu (mục 1) và giới hạn Run_Log (mục 2) của báo cáo rà soát "chỗ phình to"; chờ duyệt rồi mới làm | "Ok, làm hết" |
| 20/12/2026 | Q1 | Chuyên viên chạy form WF-LT, gõ lại mã hồ sơ (như WF-X), sau khi quyết định phê duyệt quyết toán đã ban hành | "Đồng ý Q1, Q3" |
| 20/12/2026 | Q2 | Chỉ lưu trữ KẾT QUẢ (thường vài trăm KB): phụ lục, báo cáo, quyết định bản hoàn chỉnh, và một sheet đối chiếu (kết quả hệ thống tạo ban đầu so với kết quả chuyên viên chốt; lỗi gặp khi chạy workflow cho hồ sơ). Mỗi hồ sơ một thư mục đặt theo tên dự án/công trình trong thư mục Drive Luu_Tru. Dữ liệu hồ sơ trong TTQT_BoNho không lưu trữ, xóa sau khi lưu kết quả | "Hồ sơ chỉ cần lưu trữ kết quả đã tạo bao gồm phụ lục, báo cáo, quyết định, và sheet đối chiếu lỗi gặp phải trong quá trình chạy wf hồ sơ (đối chiếu giữa kết quả tạo ra ban đầu và kết quả chuyên viên chốt) thường chỉ vài trăm kb. Tạo riêng 1 folder, đặt tên theo dự án/công trình trong drive/Luu_Tru. Hồ sơ đầu vào không cần lưu trữ" |
| 20/12/2026 | Q3 | Run_Log giữ 90 ngày trong TTQT_BoNho (Config RUN_LOG_GIU_NGAY); dòng cũ hơn chuyển sang file lưu trữ Run_Log theo năm trong Luu_Tru, dọn mỗi ngày một lần | "Đồng ý Q1, Q3" |
| 20/12/2026 | Q4 | Không khôi phục hồ sơ đã lưu trữ | "cũng không cần khôi phục" |
| 20/12/2026 | Q5 | Sau khi lưu trữ xong (đủ file, kiểm xong), WF-LT luôn xóa file hồ sơ đầu vào của hồ sơ trên Drive (Ho_So), không có ô chọn | "Luôn xoá" |

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Người dùng chốt Q5. Thư mục Luu_Tru và số ngày giữ Run_Log không bắt buộc ghi Config: WF-LT đọc Config LUU_TRU_FOLDER_ID, RUN_LOG_GIU_NGAY nếu có; không có thì tìm/tạo thư mục "Luu_Tru" cạnh Ket_Qua và giữ 90 ngày | — | xong | Claude Code | 20/12/2026 | cùng commit | — | Không cần thêm dòng Config |
| B2 | Sheet đối chiếu (code, test trước; phần (a) xong: nodes/WF-LT/Doi_Chieu.js, (b), (c) làm cùng B3): (a) Doi_Chieu: so từng ô có mã của phụ lục và từng đoạn của báo cáo, quyết định giữa bản hệ thống tạo (Ket_Qua, lần xuất cuối của WF-C1, WF-C2, WF-C3 theo Run_Log) và bản hoàn chỉnh (theo dấu hồ sơ, như WF-C2, WF-C3 tìm), mỗi chỗ khác một dòng (file, vị trí, bản hệ thống, bản chuyên viên, loại: sửa số / sửa chữ / thêm / bỏ); dùng hàm đọc ô, đoạn của khối // <ooxml> (SW-KT); (b) Loi_Gap: dòng Loi_Van_Hanh, Run_Log lỗi/cần xem, Review_Flags (trừ ghi chú) của hồ sơ; (c) Phat_Hien: Findings có ý kiến chuyên viên (phát hiện, ý kiến, trạng thái cuối) | B1 | xong | Claude Code | 20/12/2026 | cùng commit | test/thu_luu_tru.js trên file tự dựng (đổi số, sửa chữ, thêm, xóa đoạn) | Không gửi AI; không tính số tiền |
| B3 | WF-LT chế độ luu_tru (đã dựng, chờ đồng ý chạy thật một hồ sơ TEST): form (mã hồ sơ, gõ lại mã, link tùy chọn) → tìm bản hoàn chỉnh và bản hệ thống tạo → tạo thư mục <tên dự án/công trình> trong Luu_Tru (trùng tên thì thêm mã hồ sơ) → chép phụ lục, báo cáo, quyết định hoàn chỉnh → tạo file đối chiếu (B2) → kiểm đủ file → mới xóa dữ liệu hồ sơ khỏi 14 tab TTQT_BoNho (cách tính dòng xóa, nhánh xóa hết của WF-X; thêm Xuat_Tu_Dong) và chuyển file hồ sơ đầu vào ở Ho_So vào thùng rác (Q5) → Run_Log | B2 | chờ người dùng | Claude Code | 20/12/2026 | cùng commit | test/thu_luu_tru.js 38 ca; test_workflow pinData lượt 14728, 18860; chạy thật một hồ sơ TEST (hỏi trước) | WF-LT `viVwayrH5AaEVMsJ` **đã publish 25/12/2026** (form cố định `https://n8n.lehuyntkh.asia/form/f5baad69-0953-4bb0-be75-ae7368b34b9a`), sẵn sàng cho người dùng chọn 1 hồ sơ `TEST-…` chạy thử thật |
| B4 | WF-LT nhánh lịch mỗi ngày: chuyển dòng Run_Log cũ hơn RUN_LOG_GIU_NGAY sang file lưu trữ Run_Log theo năm trong Luu_Tru, kiểm số dòng rồi xóa | B1, B5 | xong | Codex | 25/12/2026 | cca8803 | `test/thu_doi_soat.js`; WF-LT `Lich_Nhat_Ky` (02:00 hằng ngày) | Đã triển khai nhánh sao lưu `Run_Log` theo năm, giữ nguyên nguồn chờ duyệt dọn theo Q7 `audit_workflow_ttqt` |
| B5 | WF-H Chon_File: bỏ file sửa lần cuối trước RUN_LOG_GIU_NGAY ngày (khóa chống gọi lại id@modifiedTime nằm trong Run_Log, dọn Run_Log thì file cũ bị gọi lại) | B1 | xong | Codex | 25/12/2026 | cca8803 | `test/thu_hoan_chinh.js` | `WF-H` đã publish (`19af6080`) |
| B6 | WF-E Quet_Loi_Mem: chỉ xét dòng nguồn trong RUN_LOG_GIU_NGAY ngày; dòng đã dọn không làm giảm số đếm (Gom_Loi giữ số lớn nhất, đã có) | B1 | xong | Codex | 25/12/2026 | cca8803 | `test/thu_ghi_loi.js` | `WF-E` đã publish (`520244b0`) |
| B7 | Tài liệu (thiết kế mục 2, 4, 7; hướng dẫn vận hành: bước lưu trữ sau khi có quyết định), CLAUDE.md dòng WF-LT, Nhật ký; publish WF-LT, WF-E, WF-H (hỏi trước) | B2–B6 | xong | Antigravity | 25/12/2026 | cùng commit | `npm run kiem` 31/31; `WF-LT` `active=true` (`742efa8b`, 3/3 trigger active) | Đã cập nhật `KIEN_TRUC.md`, `huong_dan_van_hanh.md` (Bước 5b), `thiet_ke_quy_trinh.md` và publish `WF-LT`, `WF-E`, `WF-H` |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity | B4–B7 | Publish `WF-LT_Luu_Tru` (`viVwayrH5AaEVMsJ`, `742efa8b`, 3/3 trigger active, form `https://n8n.lehuyntkh.asia/form/f5baad69-0953-4bb0-be75-ae7368b34b9a`), cập nhật `KIEN_TRUC.md`, `docs/huong_dan_van_hanh.md` (Bước 5b), `docs/thiet_ke_quy_trinh.md`, đóng B4–B7 (B4–B6 đã có từ `cca8803`). Nhánh `chore/hoan-tat-ton-dong-publish-wflt`. | `npm run kiem` đạt 31/31; `WF-LT` `active=true`, `activeVersionId === versionId`; `WF-H`/`WF-E` đều active | — | — | Chỉ còn B3: người dùng chọn 1 hồ sơ `TEST-…` chạy thử thật qua form `WF-LT` rồi đóng việc |
| 20/12/2026 21:20 | Claude Code | B2 (b, c), B3 | Dựng WF-LT trên n8n (52 node, nháp): 17 node Code ở nodes/WF-LT, errorWorkflow WF-E; Loi_Gap, Phat_Hien trong Lap_File_Luu; file Ho_So vào thùng rác (không xóa vĩnh viễn) | npm run kiem đạt (thu_luu_tru 26 ca); test_workflow pinData thành công | — | — | Chạy thật với một hồ sơ TEST (hỏi người dùng trước); rồi B5, B6, B4, B7 |
| 20/12/2026 14:20 | Claude Code | B1, B2 | Ghi Q5 (luôn xóa file đầu vào); B1 bỏ việc thêm Config (mặc định trong code); B2 (a) Doi_Chieu: so ô Excel, đoạn Word (dãy con chung dài nhất), khối // <ooxml> chép từ SW-KT | npm run kiem đạt (thu_luu_tru 11 ca) | — | — | B3: dựng WF-LT trên n8n (tìm file, thư mục, Loi_Gap, Phat_Hien, xóa dữ liệu, xóa Ho_So) |
| 20/12/2026 14:00 | Claude Code | — | Ghi Q1–Q4 người dùng chốt (Q2 đổi: chỉ lưu kết quả và sheet đối chiếu; Q4: không khôi phục), viết lại B1–B7 | npm run kiem đạt | — | — | Chờ Q5 rồi làm B1, B2 |
| 20/12/2026 13:40 | Claude Code | — | Lập kế hoạch sau rà soát "chỗ phình to" (mục 1, 2); mục 3–5 đã làm ngoài kế hoạch này (Nhật ký 20/12/2026) | npm run kiem đạt | — | — | Chờ người dùng chốt Q1–Q4 rồi làm B1 |

## Đang dở, không được làm tiếp khi chưa hỏi

- Chỉ còn B3: người dùng chọn 1 hồ sơ `TEST-…` chạy thử thật qua form `WF-LT` (`https://n8n.lehuyntkh.asia/form/f5baad69-0953-4bb0-be75-ae7368b34b9a`). Không tự chạy xóa dữ liệu hồ sơ thật/TEST chưa chỉ định.
