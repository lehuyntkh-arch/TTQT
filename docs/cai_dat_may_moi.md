# Cài kho TTQT trên máy mới (Windows, macOS, Linux)

Kho chỉ cần **Git** và **Node.js 22** (bản ≥ 20 vẫn chạy). Không cần Python, không cần Docker trên máy làm việc (Docker chỉ ở máy ảo chạy n8n, xem `docker/HUONG_DAN.md`).

## 1. Cài công cụ (một lần)

| | Windows | macOS | Linux |
| --- | --- | --- | --- |
| Git | git-scm.com (Git for Windows, để mặc định) | `xcode-select --install` hoặc Homebrew `brew install git` | `sudo apt install git` |
| Node 22 | nodejs.org bản LTS 22, hoặc nvm-windows rồi `nvm install 22` | nodejs.org, hoặc `brew install node@22`, hoặc nvm: `nvm install` (đọc `.nvmrc`) | nvm: `nvm install` (đọc `.nvmrc`) |
| Claude Code | Ứng dụng Claude desktop, hoặc claude.ai/code (không cần cài gì) | như Windows | như Windows |
| Antigravity (tùy chọn, thay hoặc dùng song song Claude) | antigravity.google | như Windows | như Windows |

Kiểm: `git --version`, `node --version` (phải từ v20).

## 2. Lấy kho và kiểm

```
git clone https://github.com/lehuyntkh-arch/ttqt.git
cd ttqt
npm ci
npm run kiem
```

`npm run kiem` in "không lỗi" ở mọi bước và "TEST-DS06: KHỚP kết quả mẫu" là máy đã sẵn sàng. Lệnh giống nhau trên PowerShell, Terminal macOS và Linux.

Xuống dòng: `.gitattributes` ép mọi file văn bản dùng LF nên Windows không làm lệch `nodes/` với `workflows/`. Đừng đặt `git config core.autocrlf true` cho kho này.

## 3. Kết nối cho Claude

- **n8n MCP** (đọc, sửa workflow): trên n8n vào Settings, MCP Access, bật và lấy địa chỉ cùng token. Thêm vào Claude Code một lần mỗi máy:
  `claude mcp add --transport http n8n <địa chỉ MCP> --header "Authorization: Bearer <token>"`
  Token chỉ nằm trong cấu hình Claude Code của máy, không ghi vào kho.
- **Google Drive, Sheets** (TTQT_BoNho, Ho_So, Ket_Qua): bật connector Google Drive trong tài khoản claude.ai (dùng chung mọi máy).
- Phiên Claude Code trên cloud (claude.ai/code): kho được clone sẵn, chỉ cần `npm ci`.

Kho có sẵn `.claude/settings.json` (cho phép Claude chạy các lệnh kiểm, git đọc/commit mà không hỏi; chặn đọc `.env`) và các lệnh `/sua-node`, `/them-quy-tac`, `/dong-bo`, `/xu-ly-loi` trong `.claude/commands/`.

## 4. Kết nối cho Antigravity

Antigravity tự đọc `AGENTS.md` (quy tắc chung, như Claude), và lệnh quy trình `/sua-node`, `/them-quy-tac`, `/dong-bo`, `/xu-ly-loi` sinh sẵn ở hai dạng: `.agents/skills/<tên>/SKILL.md` (dạng mới) và `.agents/workflows/<tên>.md` (dạng cũ, Antigravity đã báo ngừng; trùng tên thì Antigravity chạy skill). Cả hai sinh từ `lenh/` bằng `npm run dong-bo-lenh`, không sửa tay. Ngoài ra `.agents/skills/` có 3 skill nền tảng dùng chung đa repo (`model-routing`, `zero-token-watch`, `context-hygiene`); thao tác tối ưu trên web xem [antigravity_web.md](antigravity_web.md).

- **n8n MCP**: trong Antigravity mở phần quản lý MCP server, xem cấu hình thô (mở đúng file `mcp_config.json` ở thư mục người dùng), thêm máy chủ `n8n` với địa chỉ MCP và header `Authorization: Bearer <token>` (lấy như mục 3). Tên trường, đường dẫn file theo ứng dụng đang dùng (kiểm lại trong Antigravity). KHÔNG tạo `.agents/mcp_config.json` trong kho: file chứa token (`.gitignore` đã chặn; `npm run kiem` báo chuỗi giống token).
- **Google Drive, Sheets**: chỉ cần khi trợ lý đọc thẳng TTQT_BoNho; lệnh `/xu-ly-loi` lấy lỗi qua n8n MCP (WF-E) nên không bắt buộc.
- **An toàn** (thay cho `.claude/settings.json`, Antigravity không đọc file này): giữ mặc định không cho trợ lý đọc file bị `.gitignore` chặn (`.env*`, khóa); để chế độ chạy lệnh terminal ở mức hỏi trước, chỉ cho tự chạy `npm run kiem`, `npm run tach`, `npm run ban-do`, `git status`, `git diff`. Không publish workflow, không chạy hồ sơ thật khi chưa hỏi (AGENTS.md).

## 5. Khóa API n8n trên máy riêng (cho `npm run keo`, `npm run day-node`)

Hai lệnh này gọi REST API n8n, không qua MCP (workflow lớn không tốn token). Trên n8n: Settings, n8n API, tạo khóa. Đặt biến môi trường `N8N_API_KEY` trên máy (không ghi vào kho, không dán vào khung chat):

- Windows (PowerShell, một lần rồi mở lại cửa sổ): `[Environment]::SetEnvironmentVariable('N8N_API_KEY', '<khóa>', 'User')`
- macOS, Linux: thêm `export N8N_API_KEY=<khóa>` vào `~/.zshrc` hoặc `~/.bashrc`.

Địa chỉ n8n khác mặc định thì đặt thêm `N8N_URL`. Môi trường đám mây Claude Code không cần biến này: proxy tự gắn khóa (Network secrets). Thiếu khóa thì `/dong-bo` quay về cách cũ: get_workflow_details (MCP), lưu nguyên kết quả ra file, `npm run dong-bo -- <file>`.

## 6. Lệnh thường dùng

| Lệnh | Việc |
| --- | --- |
| `npm run kiem` | Kiểm toàn bộ (cú pháp, cấu trúc, hồi quy TEST-DS06, quy tắc, ghép gói, thư viện) |
| `npm run keo -- <mã hoặc ID workflow>` | Tải workflow từ n8n qua REST API (cần `N8N_API_KEY`, mục 5) rồi đồng bộ về kho |
| `npm run dong-bo -- <file kết quả get_workflow_details>` | Lấy workflow từ n8n về `workflows/`, tách `nodes/`, sinh lại bản đồ node |
| `npm run day-node -- <ID> <tên node> <file .js> --luu <file>` | Đẩy code một node lớn lên n8n qua REST API (workflow đang publish: hỏi trước) |
| `npm run dong-bo-lenh` | Sinh lại lệnh cho Claude (`.claude/commands/`) và Antigravity (`.agents/skills/`, `.agents/workflows/`) từ `lenh/` |
| `npm run tach` | Tách lại mọi workflow trong `workflows/` ra `nodes/` và bản đồ node |
| `npm run thu-wfc -- <dữ liệu.json> <thư mục mẫu> <thư mục ra> [dossier_id]` | Chạy thử WF-C cục bộ |
| `node test/chay.js --cap-nhat` | Ghi lại kết quả mẫu khi thay đổi đã được kiểm là đúng |
