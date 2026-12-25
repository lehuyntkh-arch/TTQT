# Kế hoạch: chuyển sang Antigravity, giữ Claude Code chạy trơn tru

## Thông tin chung

- Mã việc: chuyen_antigravity
- Mục tiêu: kho dùng được đầy đủ từ Antigravity trên máy riêng (Windows, macOS) mà Claude Code (máy riêng và môi trường đám mây) vẫn chạy như cũ.
- Phạm vi: bộ sinh lệnh `scripts/dong_bo_lenh.js` (thêm `.agents/skills/`), lệnh `npm run keo` (tải workflow qua REST API), `npm run day-node` chạy được trên Windows, bộ kiểm chịu được CRLF, CI thêm Windows, hướng dẫn cài (`docs/cai_dat_may_moi.md` mục 4, 5), `.gitignore`. Không đụng n8n, không đổi logic nghiệp vụ, không sửa docker/.
- Người yêu cầu: người dùng
- Ngày mở: 21/12/2026
- Trạng thái chung: đã đóng

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 21/12/2026 | Q1 | Làm cả 6 điểm A1–A6 của lượt rà soát chuyển Antigravity; Claude vẫn phải thao tác trơn tru với kho | "Đồng ý cả 6 điểm, tuy nhiên vẫn phải đảm bảo là CLaude cũng vẫn sẽ thao tác trơn tru đối với repo này." |
| 21/12/2026 | Q2 | Giữ cả `.agents/workflows/` (dạng cũ) và `.agents/skills/` (dạng mới) tới khi Antigravity bỏ hẳn workflows; trùng tên thì Antigravity chạy skill. Vẫn không tạo `.agents/rules` (quyết định Q5 việc ra_soat_kho) | (trợ lý đề xuất trong A1, người dùng đồng ý A1) |

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | A1: `npm run dong-bo-lenh` sinh thêm `.agents/skills/<tên>/SKILL.md` (frontmatter name, description); kiểm mục 11 so cả skill, báo skill thừa | — | xong | Claude Code | 21/12/2026 | cùng commit | `npm run kiem`; thử sửa tay SKILL.md, thêm skill lạ: kiểm báo lỗi, dong-bo-lenh xóa skill thừa | `.claude/commands/` không đổi cách sinh |
| B2 | A2: hướng dẫn nối n8n MCP cho Antigravity (mục 4 cài máy mới); `.gitignore` chặn `.agents/mcp_config.json`, `.gemini/` | — | xong | Claude Code | 21/12/2026 | cùng commit | đọc lại tài liệu | Tên trường, đường dẫn file cấu hình MCP người dùng kiểm lại trong Antigravity (B7) |
| B3 | A3: `npm run keo -- <mã hoặc ID>` tải workflow qua REST API ra file tạm rồi chạy dong-bo; lệnh `/dong-bo` dùng keo trước, MCP get_workflow_details khi thiếu khóa | — | xong | Claude Code | 21/12/2026 | cùng commit | tra mã WF-C, SW-KT ra ID đúng; thiếu khóa báo rõ; môi trường đám mây đi qua proxy (n8n chưa mở cho phiên này: 403 của proxy, như trước) | |
| B4 | A4: `scripts/n8n_api.js` dùng chung (proxy, khóa `N8N_API_KEY`); `day-node` bỏ cách đặt biến kiểu Unix trong package.json; đọc file code bỏ CRLF; hướng dẫn đặt `N8N_API_KEY` (mục 5) | — | xong | Claude Code | 21/12/2026 | cùng commit | `npm run kiem`; chạy thử lệnh không khóa, có proxy | |
| B5 | A5: hướng dẫn an toàn cho Antigravity (không đọc file gitignore, lệnh terminal hỏi trước) | — | xong | Claude Code | 21/12/2026 | cùng commit | đọc lại tài liệu | Antigravity không đọc `.claude/settings.json` |
| B6 | A6: CI chạy `npm run kiem` trên Linux và Windows; kiểm cấu trúc, bộ sinh lệnh đổi CRLF thành LF trước khi so | — | xong | Claude Code | 21/12/2026 | fe8b36f | thử đổi một node, một lệnh sang CRLF: kiểm vẫn đạt; CI fe8b36f đạt trên ubuntu-latest và windows-latest | |
| B7 | Người dùng mở kho bằng Antigravity: nối n8n MCP, thấy 4 lệnh, đặt `N8N_API_KEY`, chạy `npm run kiem` và `npm run keo -- WF-H` | B1–B6 | xong | Antigravity | 25/12/2026 | không cần | `npm run kiem` 31/31 bộ, `npm run keo -- WF-H` (19 node, 2026-12-25T02:40:06.640Z), MCP `n8n-skills` hoạt động, 8 skill trong `.agents/skills/` | Đã xác minh chạy ổn định trên Antigravity (khóa `N8N_API_KEY_RAW`) |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity | B7 | Xác minh kho chạy đủ trên Antigravity (n8n MCP, 8 skill `.agents/skills/`, `N8N_API_KEY_RAW`, `npm run kiem`, `npm run keo -- WF-H`) và đóng việc (nhánh `chore/hoan-tat-ton-dong-publish-wflt`) | `npm run kiem` đạt 31/31; `npm run keo -- WF-H` kéo 19 node khớp live (hoàn nguyên đổi thứ tự khóa JSON) | — | — | Đã đóng |
| 21/12/2026 10:00 | Claude Code | B1–B6 | Rà soát kho cho việc chuyển Antigravity (6 điểm A1–A6), sửa theo đồng ý (commit fe8b36f) | `npm run kiem` đạt; thử CRLF, skill sửa tay, skill thừa; CI đạt Linux và Windows | Thêm quyền `npm run keo` vào `.claude/settings.json` bị chặn (không làm; Claude vẫn chạy được lệnh, chỉ hỏi quyền) | — | B7 người dùng thử trong Antigravity; gộp nhánh vào main |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
