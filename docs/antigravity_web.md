# Hướng dẫn dùng Antigravity Web (1 trang)

Trang ngắn dành cho người không viết code khi mở kho TTQT (hoặc bất kỳ repo nào khác) trên **Antigravity Web / Remote Agents**. Cài máy riêng, n8n MCP, khóa `N8N_API_KEY`: xem [cai_dat_may_moi.md](cai_dat_may_moi.md).

## 1. Chọn model khi mở phiên mới ("Nhẹ trước, Mạnh sau")

| Việc định làm | Chọn model mở phiên |
| --- | --- |
| Hỏi đáp, tra cứu tài liệu, kiểm trạng thái, chạy `/dong-bo`, chạy `npm run kiem` không sửa code | **Model nhẹ** (ví dụ `Gemini 4 Hydrogen` — kiểm tên mới nhất trên bộ chọn giao diện / `antigravity.google/docs/models.md`) |
| Sửa code/node có kế hoạch (`/sua-node`, `/them-quy-tac`, `/xu-ly-loi`) hoặc nhiều bước rõ ràng | **`Orchestrator`** (lập kế hoạch bằng model mạnh, thực thi bằng model nhanh) |
| Thiết kế workflow mới, sửa lõi phức tạp (`Soan_File`, `Tong_Hop_Thong_Tin`, `Dung_Phu_Luc`), lỗi khó kéo dài | **`Gemini 4 Neon`** hoặc **`Gemini 4 Carbon`** *(tùy gói cước)* |

## 2. Khi nào đổi model ngay giữa phiên

- Đổi model trên giao diện vẫn giữ nguyên lịch sử chat.
- Mở phiên nhẹ để khảo sát, khi trợ lý tóm tắt xong và đề xuất sửa lớn → bấm đổi lên **`Orchestrator`** hoặc **`Neon`/`Carbon`**.
- Sửa xong việc khó, muốn hỏi đáp nhẹ hoặc chốt sổ → bấm hạ về model nhẹ để tiết kiệm quota.

## 3. Bốn thói quen tiết kiệm quota nhất

*(Tên lệnh/tính năng có thể khác nhau theo phiên bản giao diện hoặc gói cước.)*

1. **`/btw <câu hỏi phụ>`** — hỏi nhanh một điều nhỏ giữa luồng việc mà không làm bẩn ngữ cảnh chính.
2. **`/compact <trọng tâm cần giữ>`** — sau khi khảo sát xong hoặc kết thúc một mốc lớn, nén lại trước khi sang chặng sửa code. Ví dụ: `/compact Giữ quyết định Q1–Q4, danh sách file cần sửa và lệnh kiểm cuối`.
3. **`/automation` (chọn tier `Flash Lite` / `Flash`)** — dùng khi cần theo dõi tiến trình dài (> 90 giây) thay vì để trợ lý tự lặp chờ.
4. **Tách phiên theo chặng** — xong một việc không liên quan thì mở phiên mới; trợ lý sẽ tự đọc sổ điều phối [ke_hoach/README.md](ke_hoach/README.md) để nắm đúng trạng thái mà không tốn ngữ cảnh cũ.

## 4. Mang bộ 3 skill dùng chung sang mọi repo khác (`Plugins > Skills`)

Repo đã đóng gói sẵn 3 skill nền tảng độc lập trong `.agents/skills/` (không chứa thông tin riêng của TTQT):
- `model-routing`: phân tầng model Tầng 0–3 và mẫu bàn giao subagent đủ 6 mục.
- `zero-token-watch`: theo dõi tiến trình dài bằng script Node 0-token (`scripts/watch_cmd.js`).
- `context-hygiene`: lọc log/JSON lớn, `/compact`, và script kiểm ngân sách ngữ cảnh (`scripts/kiem_ngu_canh.js`).

**Cách dùng chung một lần cho mọi repo:**
1. Mở giao diện Antigravity → vào mục **`Plugins > Skills`** (hoặc `Personal Skills` tùy phiên bản giao diện).
2. Tải lên / thêm 3 thư mục: `.agents/skills/model-routing`, `.agents/skills/zero-token-watch`, `.agents/skills/context-hygiene`.
3. Khi mở repo mới chưa có 3 skill này, chép khối mục `Tối ưu Model, Token và Ngữ cảnh` ở cuối [AGENTS.md](../AGENTS.md) vào `AGENTS.md` của repo đó.

## 5. Lệnh kiểm nhanh ngân sách ngữ cảnh (0 token)

```bash
node .agents/skills/context-hygiene/scripts/kiem_ngu_canh.js
```

Lệnh in tối đa 30 dòng cho biết dung lượng `AGENTS.md`/`CLAUDE.md`, chi phí frontmatter `.agents/skills/`, số file > 30 KB và tình trạng sẵn sàng Remote Agents.
