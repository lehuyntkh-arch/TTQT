# Hướng dẫn dùng Antigravity Web (1 trang)

Trang ngắn dành cho người không viết code khi mở kho TTQT (hoặc bất kỳ repo nào khác) trên **Antigravity Web / Remote Agents**. Cài máy riêng, n8n MCP, khóa `N8N_API_KEY`: xem [cai_dat_may_moi.md](cai_dat_may_moi.md).

## 1. Chọn model theo loại việc

| Việc định làm | Chọn model |
| --- | --- |
| Hỏi đáp, tra cứu tài liệu, kiểm trạng thái, chạy `/dong-bo`, chạy `npm run kiem` không sửa code | **`Gemini Helium (Medium)`** |
| Lập kế hoạch cho việc khó, sửa code/node nhiều bước (`/sua-node`, `/them-quy-tac`, `/xu-ly-loi`), thiết kế workflow, rà soát rủi ro | **`Claude Opus 5.5 (High)`** hoặc **`Gemini Carbon (High)`** *(tùy gói cước)* |
| Thực thi việc khó, phức tạp (sửa `Soan_File`, `Tong_Hop_Thong_Tin`, `Dung_Phu_Luc`, refactor hoặc lỗi sâu đa file) | **`Gemini Neon (Extra / xhigh)`** |

## 2. Hai cách ghép Lập kế hoạch → Thực thi

- **Cách 1 — `Orchestrator` tùy chỉnh (App / CLI, gói Google AI Pro / Ultra):**
  - App: vào `Settings > Models > Orchestrator Settings` → đặt **Planner** = `Claude Opus 5.5 (High)` hoặc `Gemini Carbon (High)`, **Executor** = `Gemini Neon (Extra)`.
  - CLI: gõ `/model` → chọn `Orchestrator` → chọn Planner, bấm `Tab` chọn Executor.
  - *Lưu ý gói cước:* `Claude Opus 5.5` tùy thuộc gói cước / PAYG / credits; trên Gemini Enterprise, `Orchestrator` cố định `Carbon (High) + Hydrogen (High)` (không tùy chỉnh riêng).
- **Cách 2 — Đổi model tay giữa phiên (Antigravity Web / Mobile):**
  - Đổi model trên giao diện vẫn giữ nguyên lịch sử chat.
  - Mở phiên bằng **`Claude Opus 5.5 (High)`** hoặc **`Gemini Carbon (High)`** để khảo sát & chốt kế hoạch → chốt xong đổi sang **`Gemini Neon (Extra)`** để thực thi → xong việc, hỏi đáp nhanh hoặc kiểm trạng thái nhẹ thì chuyển về **`Gemini Helium (Medium)`**.

## 3. Bốn thói quen tiết kiệm quota nhất

*(Tên lệnh/tính năng có thể khác nhau theo phiên bản giao diện hoặc gói cước.)*

1. **`/btw <câu hỏi phụ>`** — hỏi nhanh một điều nhỏ giữa luồng việc mà không làm bẩn ngữ cảnh chính.
2. **`/compact <trọng tâm cần giữ>`** — sau khi khảo sát xong hoặc kết thúc một mốc lớn, nén lại trước khi sang chặng sửa code. Ví dụ: `/compact Giữ quyết định Q1–Q4, danh sách file cần sửa và lệnh kiểm cuối`.
3. **`/automation` (chọn tier `Flash Lite` / `Flash`)** — dùng khi cần theo dõi tiến trình dài (> 90 giây) thay vì để trợ lý tự lặp chờ.
4. **Tách phiên theo chặng** — xong một việc không liên quan thì mở phiên mới; trợ lý sẽ tự đọc sổ điều phối [ke_hoach/README.md](ke_hoach/README.md) để nắm đúng trạng thái mà không tốn ngữ cảnh cũ.

## 4. Mang bộ 3 skill dùng chung sang mọi repo khác (`Plugins > Skills`)

Repo đã đóng gói sẵn 3 skill nền tảng độc lập trong `.agents/skills/` (không chứa thông tin riêng của TTQT):
- `model-routing`: phân vai model (`Opus 5.5 High` / `Carbon High` lập kế hoạch, `Neon Extra` thực thi khó, `Helium Medium` hỏi đáp; subagent `flash_lite`/`flash`/`pro`) và mẫu bàn giao subagent đủ 6 mục.
- `zero-token-watch`: theo dõi tiến trình dài bằng script Node 0-token (`scripts/watch_cmd.js`).
- `context-hygiene`: lọc log/JSON lớn, `/compact`, và script kiểm ngân sách ngữ cảnh (`scripts/kiem_ngu_canh.js`).

**Cách dùng chung một lần cho mọi repo:**
1. Mở giao diện Antigravity → vào mục **`Plugins > Skills`** (hoặc `Personal Skills` tùy phiên bản giao diện).
2. Tải lên / thêm 3 thư mục: `.agents/skills/model-routing`, `.agents/skills/zero-token-watch`, `.agents/skills/context-hygiene` *(nếu trước đây bạn đã tải `model-routing` bản cũ thì tải đè bản cập nhật mới này)*.
3. Khi mở repo mới chưa có 3 skill này, chép khối mục `Tối ưu Model, Token và Ngữ cảnh` ở cuối [AGENTS.md](../AGENTS.md) vào `AGENTS.md` của repo đó.

## 5. Lệnh kiểm nhanh ngân sách ngữ cảnh (0 token)

```bash
node .agents/skills/context-hygiene/scripts/kiem_ngu_canh.js
```

Lệnh in tối đa 30 dòng cho biết dung lượng `AGENTS.md`/`CLAUDE.md`, chi phí frontmatter `.agents/skills/`, số file > 30 KB và tình trạng sẵn sàng Remote Agents.
