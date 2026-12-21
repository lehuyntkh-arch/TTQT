---
name: context-hygiene
description: Vệ sinh ngữ cảnh, cắt lọc log/JSON lớn trước khi đọc, kiểm toán dung lượng AGENTS.md và .agents/skills/ (0 token), bàn giao phiên bằng sổ trạng thái. Dùng khi gặp file/log > 80 dòng hoặc > 8 KB, cần /compact, hoặc kiểm tra ngân sách token đầu phiên.
---

# Vệ sinh ngữ cảnh & Kiểm toán Token (`context-hygiene`)

Skill dùng chung đa repo giúp ngữ cảnh phiên chính luôn gọn, sạch và không mất quyết định đã chốt.

## 1. Kỷ luật đọc file & đầu ra lệnh

- **Đo trước khi mở:** Không đọc nguyên file > 30 KB (JSON lớn, lockfile, bundle, file tự sinh). Dùng `grep`/mục lục để xác định vị trí rồi chỉ đọc đúng khoảng dòng cần thiết.
- **Lọc đầu ra lớn (> 80 dòng hoặc > 8 KB):** Gom việc lọc/đếm/tóm tắt vào 1 script Node/Python/jq (`head`, `tail`, `slice`), hoặc ghi ra `scratch/` rồi chỉ đọc bản tóm tắt ≤ 40 dòng.
- **Không đọc file bí mật:** Tuyệt đối bỏ qua `.env*`, `*.key`, `*.pem`, `mcp_config.json` và mọi file bị `.gitignore` chặn.

## 2. Kỷ luật vòng đời phiên chat

- **Câu hỏi phụ giữa luồng việc:** Gợi ý người dùng dùng **`/btw <câu hỏi>`** để không làm phình ngữ cảnh chính *(tùy giao diện/gói cước)*.
- **Xong chặng khảo sát / mốc lớn:** Gợi ý **`/compact <trọng tâm cần giữ>`** trước khi chuyển sang chặng sửa code dài. Ví dụ:
  - `/compact Giữ nguyên mục tiêu, quyết định Q1–Q4, danh sách file sẽ sửa và lệnh kiểm cuối; bỏ chi tiết log khảo sát.`
- **Đổi sang việc không liên quan:** Mở phiên mới thay vì kéo dài phiên cũ (tránh phình cache và nén lặp).

## 3. Bàn giao giữa các phiên / khi đổi model

1. Tái sử dụng sổ trạng thái/kế hoạch sẵn có của repo (ví dụ `docs/ke_hoach/README.md`, `STATE.md`, `docs/trang_thai.md`) — không tạo sổ trùng lặp.
2. Đầu phiên mới: đọc sổ trạng thái trước mọi tác vụ.
3. Cuối phiên (hoặc trước khi đổi model): ghi lại quyết định đã chốt, việc đang dở, lệnh kiểm cuối và lỗi chưa khắc phục (nếu có).

## 4. Kiểm toán ngân sách ngữ cảnh (0 token)

Chạy script [scripts/kiem_ngu_canh.js](./scripts/kiem_ngu_canh.js) (Node.js ≥ 20, không thư viện ngoài, in ≤ 30 dòng):

```bash
node .agents/skills/context-hygiene/scripts/kiem_ngu_canh.js [đường_dẫn_repo]
```

Script báo:
- Dung lượng (byte, dòng, ước lượng token ≈ `bytes / 3.5`) của `AGENTS.md`, `GEMINI.md`, `CLAUDE.md` — cảnh báo nếu > 12 KB (nên cô đọng) hoặc > 24 KB (vượt trần 1 file rule trên Antigravity).
- Số skill trong `.agents/skills/`, tổng byte **frontmatter** (nạp cố định mọi lượt) và tổng byte **đầy đủ** (tải tăng tiến), báo skill thiếu `name`/`description`.
- Số file > 30 KB (chỉ `stat`, không đọc nội dung) và top 5 file lớn nhất (bỏ qua `.git`, `node_modules`).
- Trạng thái `.agents/environment.json`, `.gitignore` chặn `.env`, và sổ trạng thái/kế hoạch.
