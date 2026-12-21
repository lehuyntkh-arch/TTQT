# Kế hoạch: tinh chỉnh UX/UI (tài liệu kho, form n8n, tab chuyên viên đọc)

## Thông tin chung

- Mã việc: ux_ui
- Mục tiêu: chuyên viên thẩm tra mới và trợ lý AI mới dùng hệ thống dễ, ít bước, không hiểu sai; làm theo `docs/prompt_ux.md`.
- Phạm vi: tài liệu và cấu trúc kho; form n8n và thông báo; tab TTQT_BoNho chuyên viên đọc. Chỉ đổi phần hiển thị: không đổi tên trường form, tên tab, cột, thứ tự cột, node, workflow, thư mục, giá trị lưu trong dữ liệu. Không gồm hình thức file Word/Excel xuất, logic nghiệp vụ.
- Người yêu cầu: người dùng
- Ngày mở: 21/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 21/12/2026 | P1 | Phạm vi: tài liệu và cấu trúc kho, form n8n và thông báo, tab TTQT_BoNho chuyên viên đọc (không gồm hình thức file xuất) | chọn trong hộp hỏi |
| 21/12/2026 | P2 | Đối tượng: chuyên viên thẩm tra mới, trợ lý AI mới | chọn trong hộp hỏi |
| 21/12/2026 | P3 | Chỉ đổi phần hiển thị | "Chỉ đổi phần hiển thị (Recommended)" |
| 21/12/2026 | P4 | Prompt lưu ở docs/prompt_ux.md, chạy 3 giai đoạn | "docs/prompt_ux.md, 3 giai đoạn (Recommended)" |
| 21/12/2026 | Q1 | Chuyên viên đọc hướng dẫn ở kho GitHub (riêng tư); mô tả form sau này gắn link tới trang Bắt đầu | "Kho GitHub (Recommended)" |
| 21/12/2026 | Q5 | Hướng dẫn cho người mới lấy luồng xuất 3 bước làm mặc định; WF-C xuất một lần ghi là cách cũ | "Luồng 3 bước (Recommended)" |
| 21/12/2026 | Đ1 | Duyệt Đợt 1 (chỉ sửa trong kho): U0, U1a–U1d, U3c, U5a, U5b | "Duyệt Đợt 1" |
| 21/12/2026 | Q2 | 6 form bản 2.3 (nhãn là khóa dữ liệu): giữ nhãn, chỉ sửa mô tả, gợi ý, nút, câu sau khi gửi | "Giữ nhãn, sửa phần khác (Recommended)" |
| 21/12/2026 | Đ2a | Câu sau khi gửi form: báo đã nhận, chờ bao lâu, xem kết quả ở đâu (viết riêng từng form) | "Báo đã nhận, chờ bao lâu (Recommended)" |
| 21/12/2026 | Đ2b | Đợt 2 sửa mọi form trừ WF-LT (bản nháp) | "Mọi form, trừ WF-LT (Recommended)" |
| 21/12/2026 | Q4 | Workflow đang publish: chạy thử đạt thì publish luôn, không hỏi lại | "Thử đạt thì publish luôn" |

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| U0 | Mở sổ ux_ui | — | xong | Claude Code | 21/12/2026 | cùng commit | `npm run kiem` (kiem_so) | |
| U1a | Hướng dẫn vận hành: sửa chỗ lỗi thời (bốn workflow, link form, WF-0 tự gọi WF-B, thiếu WF-R/WF-H), luồng 3 bước làm Bước 3 mặc định, link form cố định của workflow đã publish | U0 | xong | Claude Code | 21/12/2026 | cùng commit | đọc lại; kiểm liên kết (U5b) | WF-LT chưa đưa vào (bản nháp, chờ luu_tru_du_lieu B3) |
| U1b | Trang Bắt đầu ở đây `docs/bat_dau.md` (hồ sơ đầu tiên theo luồng 3 bước) | U1a | xong | Claude Code | 21/12/2026 | cùng commit | đọc lại | |
| U1c | Bảng thuật ngữ `docs/thuat_ngu.md` | U0 | xong | Claude Code | 21/12/2026 | cùng commit | đọc lại | |
| U1d | Mục lục `docs/README.md`; đầu README thêm 3 lối vào | U1b, U1c | xong | Claude Code | 21/12/2026 | cùng commit | kiểm mục lục đủ file (U5b) | |
| U3c | Chú giải mã trạng thái Run_Log, Loi_Van_Hanh, mã cờ Review_Flags, thông điệp viết hoa không dấu (giữ nguyên chuỗi gốc) | U1c | xong | Claude Code | 21/12/2026 | cùng commit | so với code ngày 21/12/2026 | Chuỗi gốc là dữ liệu WF-C, WF-E so khớp: không đổi |
| U5a | AGENTS.md: thứ tự đọc nhất quán, trỏ mục lục docs/ | U1d | xong | Claude Code | 21/12/2026 | cùng commit | `npm run kiem` (mục 12 không chép trùng) | |
| U5b | Bộ kiểm: liên kết trong tài liệu không gãy; mục lục docs/ đủ file; hướng dẫn nhắc đủ workflow có form chuyên viên dùng | U1a–U1d | xong | Claude Code | 21/12/2026 | cùng commit | `npm run kiem`; thử làm gãy một liên kết | |
| U2a | 6 form v2.6 (WF-0, WF-B, WF-C, WF-R, WF-U, WF-X): nhãn tiếng Việt, fieldName = khóa cũ, gợi ý, nút, mô tả 3 ý | Đợt 1 | xong | Claude Code | 21/12/2026 | cùng commit | khóa từng ô theo getFieldIdentifier của n8n: 13/13 form không đổi; chạy WF-R qua form mã TEST-UX-FORM: Form_Nhap_Ma nhận dossier_id; kiem_cau_truc mục 15 | WF-LT (bản nháp) để sau; publish WF-B, WF-C, WF-R |
| U2b | 6 form v2.3 (WF-C1, WF-C2, WF-C3, WF-E hai form, SW-KM, SW-KT): giữ nhãn, sửa mô tả 3 ý, gợi ý, nút | Q2 | xong | Claude Code | 21/12/2026 | cùng commit | như U2a | publish cả 6 workflow |
| U3a | Câu sau khi gửi form bằng tiếng Việt (chờ bao lâu, xem kết quả ở đâu) | Đ2a | xong | Claude Code | 21/12/2026 | cùng commit | đọc lại tham số trên n8n | WF-U giữ trang xác nhận riêng, không đặt câu |
| U4 | Trình bày tab Findings, Review_Flags, Run_Log | Q6 | chưa làm | — | — | — | — | Đợt 3, hỏi riêng |
| U3b | Trang kết thúc báo kết quả thật | Q3 | chưa làm | — | — | — | — | Đợt 4 |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 21/12/2026 | Claude Code | Rà soát Đợt 2 | So bản n8n trước/sau 12 workflow (chỉ node form đổi, không đổi nối); rà mọi node đọc đầu ra form (đều đọc theo khóa cũ); workflow tạm (đã archive) mở 10 trang form đã publish và kiểm tiêu đề, nhãn, nút, mô tả 3 ý, link Bắt đầu, câu sau gửi; gửi thật form WF-R qua trang form (TEST-UX-FORM2) | 10/10 trang form đúng; form WF-R nhãn "Mã hồ sơ" về đúng khóa dossier_id (Run_Log ghi TEST-UX-FORM2); `npm run kiem` đạt | Câu mặc định của n8n trên trang form còn tiếng Anh ("Form Submitted", "Select an option ...", "This field is required") | không sửa (do n8n sinh, ngoài tham số form) | Xóa 2 dòng thử Run_Log (TEST-UX-FORM, TEST-UX-FORM2); WF-0, WF-U, WF-X chưa publish nên chỉ kiểm được bản nháp |
| 21/12/2026 | Claude Code | U2a, U2b, U3a | Sửa nháp 13 form ở 12 workflow (MCP update_workflow), publish 9 workflow đang chạy thật (SW-KM, SW-KT, WF-C, WF-E, WF-C1, WF-C2, WF-C3, WF-B, WF-R); WF-0, WF-U, WF-X vẫn không publish; vá workflows/ theo bản n8n (form, versionId, updatedAt); kiem_cau_truc mục 15 kiểm khóa ô form | `npm run kiem` đạt; khóa 13/13 form không đổi; WF-R chạy qua form (TEST-UX-FORM) đạt | Proxy đám mây chặn REST n8n nên không chạy được `npm run keo`; vá tay workflows/ | đã khắc phục (vá theo tham số đã gửi, n8n lưu đúng như gửi, đối chiếu WF-C1 bản đầy đủ) | Dòng thử Run_Log TEST-UX-FORM cần xóa; Đợt 3 (U4) chờ Q6; Đợt 4 (U3b) chờ Q3 |
| 21/12/2026 | Claude Code | U0–U5b | Chạy docs/prompt_ux.md Giai đoạn 1, 2 (13 đề xuất, 4 đợt, Q1–Q6); làm Đợt 1 | `npm run kiem` đạt | Bản đồ node ghi "append" cho node Sheets không đặt operation (WF-LT Doc_*, WF-X Doc_Tab…), thực chất là đọc (ngoài phạm vi, báo người dùng) | chưa khắc phục (chờ người dùng) | Đợt 2 cần trả lời Q2, Q3, Q4, Q6 |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
