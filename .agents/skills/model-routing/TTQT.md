## Tối ưu Model, Token và Ngữ cảnh (Antigravity Remote Agents)

### 1. Phân vai Reviewer–Worker & phân tầng model (mặc định; cập nhật 25/12/2026)
Người dùng **ủy quyền và yêu cầu rõ** chọn `Model` khi gọi `invoke_subagent` theo đúng tác vụ (không mặc định giữ `inherit`; công cụ chỉ nhận `flash_lite`/`flash`/`pro`/`inherit`, còn tên model + thinking level chọn ở giao diện hoặc `Orchestrator`):
- **Tầng 0 (0 token):** Chờ tiến trình dài, poll trạng thái, lọc/đếm log hoặc JSON > 80 dòng / > 8 KB → gom vào **1 script** (Node/Python/Bash), chỉ in tóm tắt ≤ 40 dòng. **Cấm vòng lặp `sleep` trên LLM.**
- **Coordinator / Reviewer (`Gemini Neon (High)` — phiên chính):** Lên plan, chia việc, kiểm duyệt độc lập (diff, test, tiêu chí), tổng hợp và xuất kết quả.
- **Worker (`Gemini Helium (High)` | `invoke_subagent` `Model: "flash"`, hoặc `"flash_lite"` cho tra cứu/đọc 1 bước):** Thực thi gói việc đúng phạm vi đã chốt (đọc/sửa file, chạy kiểm thử).
- **Vòng kiểm duyệt tối đa 2 loop:** Sau mỗi lượt `Helium High` trả bài, `Neon High` bắt buộc kiểm tra. Không đạt → `send_message` bắt làm lại (tối đa **2 vòng**). **Quá 2 vòng vẫn không đạt → `Neon High` trực tiếp xử lý** (tự sửa ở phiên chính hoặc gọi `pro`).
- **Tác vụ chuyên sâu khác:** Lập kế hoạch/khảo sát kiến trúc đặc biệt nặng dùng `Claude Opus 5.5 (High)` / `Gemini Carbon (High)`; refactor/sửa lỗi rất khó dùng `Gemini Neon (Extra)` hoặc subagent `pro`.
- **An toàn 2 chiều:** Không gọi `pro` hoặc dùng model nặng cho việc đọc/kiểm/hỏi đáp đơn giản; không dùng `flash_lite`/`flash` tự ý sửa ngoài phạm vi đã chốt hoặc bỏ qua vòng kiểm duyệt của `Neon High`.

### 2. Hợp đồng giữ ngữ cảnh & vệ sinh phiên
- Remote Agents: luôn gọi subagent với `Workspace: "inherit"`; chạy song song thì tách rõ quyền đọc/ghi và phạm vi file.
- Mọi lệnh `invoke_subagent` truyền đủ **6 mục** trong `Prompt`: (1) Mục tiêu & điều kiện xong; (2) Quyết định đã chốt; (3) Đường dẫn/khoảng dòng; (4) Ràng buộc cứng; (5) Quyền đọc/ghi; (6) Đầu ra gọn có `file:dòng` và mục *"Chưa chắc chắn"*.
- Việc nối tiếp cùng mạch: dùng `send_message` tới subagent `idle` hiện có thay vì tạo mới.
- Dữ liệu/log lớn lưu tạm `scratch/`, chỉ giữ tóm tắt. Chi tiết quy trình ở `.agents/skills/`: `model-routing`, `zero-token-watch`, `context-hygiene`.
- Chờ > 90s: chạy script watcher 0-token hoặc gợi ý `/automation` (tier `Flash Lite`/`Flash`). Câu hỏi phụ: gợi ý `/btw`. Xong chặng khảo sát: gợi ý `/compact <trọng tâm>`.
