# Kế hoạch: rà soát, tối ưu kho (chuẩn dùng chung cho agent, vòng học từ lỗi)

## Thông tin chung

- Mã việc: ra_soat_kho
- Mục tiêu: kho chuẩn dùng chung cho Claude Code, Antigravity, Codex (một nguồn quy tắc, một nguồn lệnh, sổ điều phối); vòng học từ lỗi (WF-E gom lỗi hệ thống, lỗi mềm, lỗi chuyên viên báo; lệnh /xu-ly-loi sửa một lượt); tự động hóa tối đa, chuyên viên chỉ kiểm và chịu trách nhiệm báo cáo cuối.
- Phạm vi: tài liệu, lệnh, bộ kiểm, CI trong kho; workflow mới WF-E; settings và thử lại các node ghi Sheets. Không đổi logic nghiệp vụ, schema tab, kết nối node, credential. Prompt gốc: [../prompt_ra_soat.md](../prompt_ra_soat.md).
- Người yêu cầu: người dùng
- Ngày mở: 19/12/2026
- Trạng thái chung: đã đóng

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 19/12/2026 | Q1 | Kho lưu lỗi: tab mới Loi_Van_Hanh trong TTQT_BoNho (tạo tab hỏi riêng) | "Ok" (nhận khuyến nghị) |
| 19/12/2026 | Q2 | Chuyên viên báo lỗi bằng form n8n riêng | "Ok" |
| 19/12/2026 | Q3 | So bản cuối chuyên viên sửa với bản AI xuất: để đợt sau | "Ok" |
| 19/12/2026 | Q4 | /xu-ly-loi được sửa bản nháp trên n8n sau khi duyệt báo cáo; không publish | "Ok" |
| 20/12/2026 | Q5 | Antigravity: chỉ tạo .agents/workflows sinh từ một nguồn với .claude/commands; KHÔNG tạo .agents/rules (Antigravity tự đọc AGENTS.md ở gốc; thay Q5 ngày 19/12/2026) | C3 "đã thực hiện" |
| 19/12/2026 | Q6 | Nhánh claude/focused-johnson-zvmolo, người dùng tự gộp vào main | "Ok" |
| 20/12/2026 | Q7 | Sổ điều phối docs/ke_hoach/ làm đợt đầu; chuyển ke_hoach_xuat_3_buoc.md sang mẫu mới hỏi riêng | "Ok" |
| 20/12/2026 | C1 | Luồng xuất 3 bước đóng trước (bước 4, 5, 6) rồi mới làm Đợt 2 | "đã thực hiện" (commit 8252829) |
| 20/12/2026 | C2 | Nhánh tạo lại từ main sau khi PR #3 đã gộp | "đã thực hiện" |
| 20/12/2026 | C4 | Lỗi mềm: WF-E quét theo lịch 30 phút, không sửa 15 node ghi Run_Log | "đồng ý" |
| 20/12/2026 | C5 | /xu-ly-loi đọc, cập nhật lỗi qua n8n MCP (trigger Lay_Loi_Mo của WF-E) | "đồng ý" |
| 20/12/2026 | C6 | WF-0 giữ chạy tay (bỏ Đ14) | "giữ chạy tay" |
| 20/12/2026 | C10 | Đ2: chuyển kế hoạch xuất 3 bước sang mẫu sổ; skill claude.ai không bắt buộc (người dùng không còn giữ); không nhắc việc Antigravity | "Tôi k còn giữ skill. Xem lại có cần build skill gì không thì hỗ trợ tui build skill, không cần thì thôi. Antigravity tôi sẽ làm sau, không cần nhắc lại. đ2 đồng ý." |
| 20/12/2026 | C9 | Publish WF-H, WF-C2, WF-C3 | "Đồng ý" |
| 20/12/2026 | C8 | Publish WF-B, WF-R, WF-C (Đợt 4); Đ15 theo hướng thư mục "Hoàn chỉnh" (chuyên viên chuyển file đã chốt vào, workflow lịch tự gọi WF-C2/WF-C3) | "Ok, publish và làm Đ15 theo hướng thư mục Hoàn chỉnh" |
| 20/12/2026 | C7 | Làm tiếp các đợt còn lại không dừng hỏi, trừ khi lỗi kỹ thuật, sai tiêu chí ban đầu hoặc việc cần người dùng quyết (publish, ràng buộc cứng vẫn hỏi riêng) | "Ok, các bước tiếp theo nếu không có gì lỗi về kỹ thuật, sai tiêu chí ban đầu, hoặc không có gì cần tôi phải quyết định thì cứ tiếp tục triển khai cho tới hết." |

## Các bước

Bằng chứng khảo sát (20/12/2026): không workflow nào có errorWorkflow; khoảng 55 node ghi Sheets không thử lại; 15 node Ghi_Run_Log tự khớp cột, không có lược đồ chung; CI chạy 6/13 bộ thử; CLAUDE.md 26,8 KB; quy tắc "Cách tra nhanh", "Quy ước bất di bất dịch" chỉ ở CLAUDE.md; AGENTS.md:34 và skill/SKILL.md lệch thực tế.

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Đ1 | Sổ điều phối docs/ke_hoach/ (mẫu, bảng tổng, file này), quy tắc AGENTS.md, test/kiem_so.js vào npm run kiem | — | xong | Claude Code | 20/12/2026 | cùng commit | npm run kiem; kiem_so bắt lỗi cố ý | Đợt 1 |
| Đ16 | CI chạy npm ci && npm run kiem (đủ bộ thử) | — | xong | Claude Code | 20/12/2026 | cùng commit | Kết quả GitHub Actions trên nhánh | Đợt 1 |
| Đ17 | .claude/settings.json cho phép node test/*.js, npm run kiem | — | xong | Claude Code | 20/12/2026 | cùng commit | Đọc file | Đợt 1 |
| Đ3 | Chuyển "Cách tra nhanh", "Quy ước bất di bất dịch" sang AGENTS.md; sửa lệch AGENTS.md (node cần image), skill/SKILL.md (publish, danh sách workflow) | Đ1 | xong | Claude Code | 20/12/2026 | cùng commit | kiem_cau_truc: không chép trùng câu | Đợt 2. Thêm kiem_cau_truc mục 12 (trùng câu), 13 (node dùng thư viện có trong README); skill/SKILL.md sửa, người dùng tải lại skill lên claude.ai |
| Đ4 | Một nguồn lệnh lenh/*.md → .claude/commands, .agents/workflows (npm run dong-bo-lenh); thêm /xu-ly-loi; mọi lệnh đọc sổ đầu, ghi sổ cuối | Đ1 | xong | Claude Code | 20/12/2026 | cùng commit | kiem_cau_truc so hai bản | Đợt 2. lenh/ (4 lệnh, có /xu-ly-loi), scripts/dong_bo_lenh.js, kiem_cau_truc mục 11; .agents/workflows chưa thử trên Antigravity |
| Đ5 | CLAUDE.md ≤ 12 KB, luồng chi tiết sang docs/luong_du_lieu.md | Đ3 | xong | Claude Code | 20/12/2026 | cùng commit | Đo kích thước | Đợt 2. Luồng sang docs/luong_du_lieu.md; danh sách bộ thử sang README. CLAUDE.md 26,9 → 15,6 KB (chưa đạt 12 KB; gọn hơn phải chuyển bảng "Sửa X", không nên); tổng đầu phiên Claude 34,9 → 26,7 KB |
| Đ7 | Lược đồ Run_Log chung, lược đồ Loi_Van_Hanh (thiết kế mục 2) | — | xong | Claude Code | 20/12/2026 | cùng commit | Rà tài liệu | Đợt 3; tab Loi_Van_Hanh tạo bằng workflow tạm (đã archive), người dùng duyệt ("Ok" Đợt 3) |
| Đ8 | WF-E_Ghi_Loi: Error Trigger, form Báo lỗi, lịch 30 phút quét Run_Log/Review_Flags/Xuat_Tu_Dong/Findings bác AI; khử trùng chu_ky | Đ7 | xong | Claude Code | 20/12/2026 | cùng commit | test_workflow pinData; ca thử chu_ky | Đợt 3; WF-E baHEAAKuonVj3SNA, publish 20/12/2026 (người dùng "Ok"); test/thu_ghi_loi.js |
| Đ10 | WF-E trigger Execute Lay_Loi_Mo (trả lỗi mở, nhận cập nhật trạng thái) | Đ8 | xong | Claude Code | 20/12/2026 | cùng commit | test_workflow | Đợt 3; Lay_Loi_Mo là Manual Trigger (MCP execute_workflow không chạy được Execute Workflow Trigger), cập nhật qua Form_Cap_Nhat_Loi; Lay_Loi_Mo đã chạy đọc tab thật |
| Đ11 | Chỉ số tự động hóa trong báo cáo /xu-ly-loi | Đ4, Đ10 | xong | Claude Code | 20/12/2026 | cùng commit | Chạy thử lệnh | Đợt 3; Tom_Tat_Loi tính, lenh/xu-ly-loi.md đọc; chạy thật lệnh khi tab có lỗi (sau publish) |
| Đ9 | errorWorkflow = WF-E cho mọi workflow; kiem_cau_truc kiểm | Đ8 | xong | Claude Code | 20/12/2026 | cùng commit | npm run kiem | Đợt 4 (C7); 13 workflow, trừ WF-E, WF-L; cài đặt cấp workflow có hiệu lực ngay; kiem_cau_truc mục 14 |
| Đ12 | Thử lại (3 lần, 5 s) cho node ghi Sheets còn thiếu; kiem_cau_truc kiểm | — | xong | Claude Code | 20/12/2026 | cùng commit | npm run kiem | Đợt 4 (C7); 34 node, bỏ node delete; đã publish 20/12/2026 (C8) |
| Đ13 | Run_Log ghi số chỗ [CẦN BỔ SUNG]/[ĐIỀN TAY]/[CẦN KIỂM TRA] mỗi file xuất | Đ7 | xong | Claude Code | 20/12/2026 | cùng commit | thu_thu_vien (ca đếm docx, xlsx) | Đợt 4 (C7); Nen_File đếm, Tao_Run_Log ghi vào ghi_chu (không thêm cột); WF-C đã publish 20/12/2026 (C8) |
| Đ2 | Chuyển ke_hoach_xuat_3_buoc.md sang mẫu sổ | Đ1 | xong | Claude Code | 20/12/2026 | cùng commit | So nội dung; npm run kiem | C10; docs/ke_hoach/xuat_3_buoc.md (git mv, giữ lịch sử), sửa chỗ trỏ trong CLAUDE.md, thiết kế, prompt_ra_soat |
| Đ15 | Tự gọi WF-C2, WF-C3 khi thấy file hoàn chỉnh mang dấu | — | xong | Claude Code | 20/12/2026 | cùng commit | pinData; thu_hoan_chinh | Đợt 5 (C8); WF-H pJY9TK6OO25FYA9I; publish WF-H, WF-C2, WF-C3 20/12/2026 (C9) |
| Đ18 | Dữ liệu thử TEST-DS06 có tên thật: ẩn danh khi có kế hoạch chia sẻ | — | bỏ | — | 20/12/2026 | — | — | Chưa có kế hoạch chia sẻ; giữ ở Việc mở mục 8 thiết kế |
| Đ6 | .claude/agents | — | bỏ | — | 20/12/2026 | — | — | Chưa có bằng chứng lợi |
| Đ14 | WF-0 tự chạy theo lịch | — | bỏ | — | 20/12/2026 | — | — | C6: giữ chạy tay |

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20/12/2026 | Claude Code | Đ2, đóng việc | Chuyển kế hoạch xuất 3 bước sang mẫu sổ; xét skill claude.ai: không cần dựng thêm (Claude Code tự đọc CLAUDE.md, AGENTS.md, lệnh); đóng việc ra_soat_kho | npm run kiem đạt | — | — | Người dùng thử hồ sơ TEST-… qua thư mục Hoàn chỉnh (Việc mở mục 8) |
| 20/12/2026 | Claude Code | publish, Đ15 | Publish WF-B, WF-R, WF-C (C8); dựng WF-H_Theo_Doi_Hoan_Chinh (bản nháp, errorWorkflow = WF-E), bộ thử thu_hoan_chinh.js, tài liệu | thu_hoan_chinh 15/15; test_workflow pinData đạt; npm run kiem đạt | — | — | Đã publish WF-H, WF-C2, WF-C3 (C9); thử hồ sơ TEST-… qua thư mục Hoàn chỉnh; Đ2 |
| 20/12/2026 | Claude Code | Đ9, Đ12, Đ13 | Đợt 4 (C7): errorWorkflow = WF-E cho 13 workflow; thử lại 34 node ghi Sheets; WF-C Nen_File đếm chỗ trống, Tao_Run_Log ghi vào ghi_chu; kiem_cau_truc mục 14; bản sao workflows/ vá bằng script theo versionId mới | npm run kiem đạt; kiem_cau_truc mục 14 bắt đủ 2 lỗi cố ý; thu_thu_vien ca đếm đạt | Máy đám mây không vào REST n8n | Vá workflows/ từ kết quả MCP | Đợt 5 (Đ15); hỏi publish bản nháp WF-B, WF-R, WF-C |
| 20/12/2026 | Claude Code | Đ7, Đ8, Đ10, Đ11 | Đợt 3: tạo tab Loi_Van_Hanh (workflow tạm, archive), dựng WF-E_Ghi_Loi (bản nháp), lược đồ Run_Log/Loi_Van_Hanh, bộ thử thu_ghi_loi.js, lệnh /xu-ly-loi gọi WF-E | thu_ghi_loi 20/20; npm run kiem đạt; test_workflow nhánh lịch (pinData) ra 5 dòng gom đúng; Lay_Loi_Mo đọc tab thật đạt | Tên file có dấu cách không gộp được (lần thử đầu); máy đám mây không vào REST n8n | Đã khắc phục (bỏ tên file tính từ dấu ngăn gần nhất); dong-bo dựng từ get_workflow_details | Người dùng đồng ý, đã publish WF-E; tiếp Đợt 4 (Đ9, Đ12, Đ13) |
| 20/12/2026 | Claude Code | Đ3, Đ4, Đ5 | Đợt 2: quy tắc "Cách tra nhanh", "Quy ước bất di bất dịch" sang AGENTS.md; nguồn lệnh lenh/ sinh .claude/commands và .agents/workflows (thêm /xu-ly-loi, mọi lệnh đọc/ghi sổ); CLAUDE.md gọn (luồng sang docs/luong_du_lieu.md); sửa lệch AGENTS.md, README (node cần image, danh sách bộ thử), skill/SKILL.md | npm run kiem đạt; kiem_cau_truc mục 11, 12, 13 bắt đủ 4 lỗi cố ý | — | — | Người dùng tải lại skill lên claude.ai; thử /sua-node bên Antigravity; duyệt Đợt 3 (Đ7, Đ8, Đ10, Đ11: tạo tab Loi_Van_Hanh, WF-E, hỏi riêng) |
| 20/12/2026 | Claude Code | Đ1, Đ16, Đ17 | Đợt 1: sổ điều phối, kiem_so.js, quy tắc AGENTS.md, CI đủ bộ thử, quyền lệnh thử; sửa Q5 trong prompt | npm run kiem đạt (kể cả kiem_so); kiem_so bắt đúng các lỗi cố ý | — | — | Chờ người dùng duyệt Đợt 2 (Đ3, Đ4, Đ5) |
| 20/12/2026 | Claude Code | khảo sát | Giai đoạn 1, 2 của prompt: khảo sát chỉ đọc, 18 đề xuất, 5 đợt, câu hỏi C1–C6 | Chỉ đọc | — | — | Người dùng trả lời C1–C6 |
| 19/12/2026 | Claude Code | — | Soạn docs/prompt_ra_soat.md (nghiên cứu agents.md, Antigravity, spec-kit, BMAD, n8n Error Trigger), thêm Nhóm 0 | npm run kiem đạt | — | — | Người dùng chạy prompt |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
