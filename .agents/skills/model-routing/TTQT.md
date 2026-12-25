## Tối ưu Model, Token và Ngữ cảnh (Antigravity Remote Agents)

### 1. Chỉ thị phân tầng model của người dùng (mặc định; cập nhật 22/12/2026)
Người dùng **ủy quyền và yêu cầu rõ** chọn `Model` khi gọi `invoke_subagent` theo đúng tác vụ (không mặc định giữ `inherit`; lưu ý công cụ chỉ nhận `flash_lite`/`flash`/`pro`/`inherit`, còn tên model + thinking level do người dùng chọn trên giao diện hoặc `Orchestrator`):
- **Tầng 0 (0 token):** Chờ tiến trình dài, poll trạng thái, lọc/đếm log hoặc JSON > 80 dòng / > 8 KB → gom vào **1 script** (Node/Python/Bash), chỉ in tóm tắt ≤ 40 dòng. **Cấm vòng lặp `sleep` trên LLM.**
- **Tầng 1 — Đơn giản, hỏi đáp (`Gemini Helium Medium` | subagent `flash_lite` / `flash`):** Hỏi đáp nhanh, kiểm trạng thái, tra tài liệu, tóm tắt log, chạy kiểm thử có sẵn không sửa code (`flash_lite`: 1 bước; `flash`: nhiều file).
- **Tầng 2 — Lập kế hoạch (`Claude Opus 5.5 High` hoặc `Gemini Carbon High`):** Khảo sát đa file, chốt thiết kế, lập kế hoạch sửa code/node nhiều bước, rà soát rủi ro. Đang ở model nhẹ mà gặp việc cần lập kế hoạch sâu → tóm tắt bối cảnh gọn và đề nghị chuyển sang `Claude Opus 5.5 (High)` / `Gemini Carbon (High)` (hoặc `Orchestrator`).
- **Tầng 3 — Thực thi khó, phức tạp (`Gemini Neon Extra / xhigh` | subagent `pro`):** Sửa logic phức tạp, refactor đa file, sửa lỗi khó sau khi chốt kế hoạch. Đang ở phiên nhẹ thì việc đụng code nhỏ giao subagent `pro`; việc khó/lớn đề nghị thực thi bằng `Gemini Neon (Extra)` (làm Executor của `Orchestrator` hoặc đổi model phiên chính).
- **An toàn 2 chiều:** Không gọi `pro` hoặc dùng `Opus 5.5`/`Carbon`/`Neon Extra` cho việc đọc/kiểm/hỏi đáp đơn giản; không dùng `flash_lite`/`flash` hay `Helium Medium` tự ý sửa logic phức tạp không qua kế hoạch.

### 2. Hợp đồng giữ ngữ cảnh & vệ sinh phiên
- Remote Agents: luôn gọi subagent với `Workspace: "inherit"`; chạy song song thì tách rõ quyền đọc/ghi và phạm vi file.
- Mọi lệnh `invoke_subagent` truyền đủ **6 mục** trong `Prompt`: (1) Mục tiêu & điều kiện xong; (2) Quyết định đã chốt; (3) Đường dẫn/khoảng dòng; (4) Ràng buộc cứng; (5) Quyền đọc/ghi; (6) Đầu ra gọn có `file:dòng` và mục *"Chưa chắc chắn"*.
- Việc nối tiếp cùng mạch: dùng `send_message` tới subagent `idle` hiện có thay vì tạo mới.
- Dữ liệu/log lớn lưu tạm `scratch/`, chỉ giữ tóm tắt. Chi tiết quy trình ở `.agents/skills/`: `model-routing`, `zero-token-watch`, `context-hygiene`.
- Chờ > 90s: chạy script watcher 0-token hoặc gợi ý `/automation` (tier `Flash Lite`/`Flash`). Câu hỏi phụ: gợi ý `/btw`. Xong chặng khảo sát: gợi ý `/compact <trọng tâm>`.
