---
name: zero-token-watch
description: Theo dõi tiến trình dài (build, CI, workflow, batch job) không tốn token LLM bằng script watcher nền 0-token và hướng dẫn /automation. Dùng khi cần chờ, poll, theo dõi trạng thái > 90 giây hoặc tránh vòng lặp sleep trên LLM.
---

# Theo dõi tiến trình không tốn token (`zero-token-watch`)

Skill dùng chung đa repo. Mục tiêu: **tuyệt đối không lặp `sleep` trên LLM**.

## 1. Quy tắc ngưỡng thời gian

- **Chờ ≤ 90 giây:** chạy tối đa 1 lệnh chờ đơn hoặc 1 lần kiểm tra sau khi tiến trình xong.
- **Chờ > 90 giây:**
  1. Chạy **1 script watcher nền (0 token LLM)** — dùng sẵn [scripts/watch_cmd.js](./scripts/watch_cmd.js) — tự kiểm tra định kỳ, phát hiện kẹt/hết hạn và chỉ in **1 bản tóm tắt cuối ≤ 30 dòng**.
  2. **Hoặc** dừng lượt báo người dùng trạng thái hiện tại và gợi ý dùng **`/automation`** (chọn tier `Flash Lite` / `Flash` nếu giao diện hỗ trợ) để kiểm tra tự động sau.

## 2. Dùng script watcher Node.js (`scripts/watch_cmd.js`)

Script chỉ dùng Node.js ≥ 20 thuần (không thư viện ngoài, chạy Linux/macOS/Windows).

```bash
node .agents/skills/zero-token-watch/scripts/watch_cmd.js \
  --cmd "<lệnh kiểm tra trạng thái>" \
  --interval 15 \
  --timeout 600 \
  --done-regex "SUCCESS|COMPLETED|READY" \
  --fail-regex "FAILED|ERROR|CANCELLED" \
  --max-lines 30
```

| Cờ | Ý nghĩa | Mặc định |
| --- | --- | --- |
| `--cmd` | Lệnh shell chạy lặp để lấy trạng thái (bắt buộc) | — |
| `--interval` | Khoảng nghỉ giữa 2 lần kiểm tra (giây) | `15` |
| `--timeout` | Thời gian chờ tối đa (giây) | `600` |
| `--done-regex` | Biểu thức chính quy khớp đầu ra hoàn tất | — |
| `--fail-regex` | Biểu thức chính quy khớp đầu ra lỗi | — |
| `--max-stall` | Số lần liên tiếp đầu ra y hệt nhau trước khi cảnh báo kẹt | `20` |
| `--max-lines` | Giới hạn số dòng tóm tắt in ra cuối cùng | `30` |

**Mã thoát (exit code):** `0` = hoàn tất (`done-regex` khớp), `1` = thất bại (`fail-regex` khớp hoặc lỗi tham số), `124` = hết thời gian (`timeout`).

## 3. Lưu ý an toàn & phát hiện kẹt

- Lệnh trong `--cmd` phải là lệnh **chỉ đọc trạng thái** (không sửa dữ liệu, không tạo lặp tác vụ).
- Không in khóa API, token hay biến môi trường bí mật trong `--cmd`.
- Khi script báo cảnh báo kẹt (`stall`) hoặc timeout `124`, đọc 1 bản tóm tắt cuối rồi quyết định — **không** tự chạy lại vòng watcher thứ hai nếu chưa rõ nguyên nhân.

## 4. Mẫu gọn khi không có file script đi kèm

Nếu dùng trong repo chưa có file script, chạy 1 khối lệnh nền (Node/Bash/Python) tự lặp với `timeout`, tự lưu log vào `scratch/watch.log`, và chỉ `tail -n 30` một lần khi hoàn tất.
