# Cài kho TTQT trên máy mới (Windows, macOS, Linux)

Kho chỉ cần **Git** và **Node.js 22** (bản ≥ 20 vẫn chạy). Không cần Python, không cần Docker trên máy làm việc (Docker chỉ ở máy ảo chạy n8n, xem `docker/HUONG_DAN.md`).

## 1. Cài công cụ (một lần)

| | Windows | macOS | Linux |
| --- | --- | --- | --- |
| Git | git-scm.com (Git for Windows, để mặc định) | `xcode-select --install` hoặc Homebrew `brew install git` | `sudo apt install git` |
| Node 22 | nodejs.org bản LTS 22, hoặc nvm-windows rồi `nvm install 22` | nodejs.org, hoặc `brew install node@22`, hoặc nvm: `nvm install` (đọc `.nvmrc`) | nvm: `nvm install` (đọc `.nvmrc`) |
| Claude Code | Ứng dụng Claude desktop, hoặc claude.ai/code (không cần cài gì) | như Windows | như Windows |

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

Kho có sẵn `.claude/settings.json` (cho phép Claude chạy các lệnh kiểm, git đọc/commit mà không hỏi; chặn đọc `.env`) và các lệnh `/sua-node`, `/them-quy-tac`, `/dong-bo` trong `.claude/commands/`.

## 4. Lệnh thường dùng

| Lệnh | Việc |
| --- | --- |
| `npm run kiem` | Kiểm toàn bộ (cú pháp, cấu trúc, hồi quy TEST-DS06, quy tắc, ghép gói, thư viện) |
| `npm run dong-bo -- <file kết quả get_workflow_details>` | Lấy workflow từ n8n về `workflows/`, tách `nodes/`, sinh lại bản đồ node |
| `npm run tach` | Tách lại mọi workflow trong `workflows/` ra `nodes/` và bản đồ node |
| `npm run thu-wfc -- <dữ liệu.json> <thư mục mẫu> <thư mục ra> [dossier_id]` | Chạy thử WF-C cục bộ |
| `node test/chay.js --cap-nhat` | Ghi lại kết quả mẫu khi thay đổi đã được kiểm là đúng |
