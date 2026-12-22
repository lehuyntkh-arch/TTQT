---
name: model-routing
description: Phân vai model (Opus 5.5 High / Carbon High lập kế hoạch, Neon Extra thực thi khó, Helium Medium đơn giản/hỏi đáp; subagent flash_lite/flash/pro) và bàn giao subagent đủ 6 mục trên Antigravity Remote Agents. Dùng khi cần gọi define_subagent/invoke_subagent, chọn Model, hoặc quyết định chuyển vai Planner/Executor qua Orchestrator hay đổi model phiên chính.
---

# Điều phối Model & Bàn giao Subagent (`model-routing`)

Skill dùng chung đa repo cho Google Antigravity (ưu tiên Remote Agents / Web).

## 1. Ma trận phân vai & phân tầng Model

| Vai trò / Tầng | Phiên chính / Giao diện | Subagent (`invoke_subagent`) | Loại tác vụ |
| --- | --- | --- | --- |
| **Tầng 0 (0 token)** | 1 script Node/Python/Bash | — | Chờ tiến trình dài, poll API/CI, lọc/đếm log & JSON lớn (> 80 dòng / > 8 KB), kiểm cú pháp/format; in tóm tắt ≤ 40 dòng |
| **Tầng 1 — Đơn giản, hỏi đáp** | **`Gemini Helium (Medium)`** | `Model: "flash_lite"` (1 bước) hoặc `"flash"` (nhiều file) | Hỏi đáp nhanh, kiểm trạng thái, đọc/tóm tắt tài liệu, tra cứu file, chạy kiểm thử có sẵn không sửa code |
| **Tầng 2 — Lập kế hoạch (Planner)** | **`Claude Opus 5.5 (High)`** hoặc **`Gemini Carbon (High)`** *(tùy gói cước)* | — (phối hợp từ phiên chính) | Khảo sát đa file, chốt thiết kế, lập kế hoạch sửa code nhiều bước, rà soát rủi ro/kiến trúc |
| **Tầng 3 — Thực thi khó, phức tạp** | **`Gemini Neon (Extra / xhigh)`** | `Model: "pro"` (tối đa 1–2 subagent, tách phạm vi file) | Sửa logic phức tạp, refactor đa file, sửa lỗi khó sau khi đã chốt kế hoạch |

**Lưu ý kỹ thuật & An toàn 2 chiều:**
- Công cụ `invoke_subagent` chỉ hỗ trợ 4 giá trị `Model`: `"flash_lite"`, `"flash"`, `"pro"`, `"inherit"` (không truyền được tên model + thinking level cụ thể).
- Không gọi `pro` hoặc dùng `Opus 5.5` / `Carbon` / `Neon Extra` cho việc đọc/kiểm/hỏi đáp đơn giản.
- Không dùng `flash_lite` / `flash` hoặc `Helium Medium` để tự ý sửa logic phức tạp không qua kế hoạch.

## 2. Hai cách vận hành cặp Planner → Executor

- **Cách A — `Orchestrator` tùy chỉnh (App / CLI, gói Google AI Pro / Ultra):**
  - App: `Settings > Models > Orchestrator Settings` → đặt **Planner** = `Claude Opus 5.5 (High)` hoặc `Gemini Carbon (High)`, **Executor** = `Gemini Neon (Extra)`.
  - CLI: chạy `/model` → chọn dòng `Orchestrator` → chọn Planner, bấm `Tab` chọn Executor và mức suy nghĩ.
  - *Lưu ý:* Trên **Gemini Enterprise**, `Orchestrator` cố định `Carbon (High) + Hydrogen (High)` (không tùy chỉnh riêng). `Claude Opus 5.5` tùy thuộc gói cước / PAYG / credits.
- **Cách B — Đổi model tay ngay giữa phiên (Antigravity Web / Mobile):**
  1. Mở phiên bằng `Claude Opus 5.5 (High)` hoặc `Gemini Carbon (High)` để khảo sát và chốt kế hoạch.
  2. Chốt xong, bấm đổi model phiên chính sang `Gemini Neon (Extra)` để thực thi (giữ nguyên lịch sử chat).
  3. Khi xong việc, hỏi đáp nhanh hoặc kiểm trạng thái nhẹ → chuyển sang `Gemini Helium (Medium)`.

## 3. Quy tắc kỹ thuật trên Remote Agents

1. Luôn gọi subagent với **`Workspace: "inherit"`** (Remote Agents không hỗ trợ `branch` hoặc `share`).
2. Nếu chạy song song nhiều subagent: phân chia rõ subagent nào **chỉ đọc** và mỗi subagent ghi **tập file riêng không chồng chéo**.
3. Chỉ định tường minh `Model: "flash_lite" | "flash" | "pro"` theo bảng trên (dựa vào chỉ thị ủy quyền phân tầng trong `AGENTS.md`).
4. Tái sử dụng subagent đang `idle` bằng **`send_message`** nếu là bước nối tiếp cùng chủ đề — không tạo subagent mới dư thừa.

## 3. Hợp đồng bàn giao đầu vào (Subagent Brief — bắt buộc đủ 6 mục)

Subagent khởi chạy với ngữ cảnh sạch, **không** kế thừa lịch sử chat chính. Mọi lệnh `invoke_subagent` bắt buộc truyền đủ 6 mục sau trong `Prompt`:

```markdown
1. Mục tiêu: <1–2 câu nêu rõ việc cần làm và điều kiện hoàn thành>
2. Quyết định & ngữ cảnh đã chốt: <các quyết định người dùng đã duyệt, hoặc đường dẫn file sổ trạng thái>
3. Phạm vi file: <đường dẫn chính xác, kèm khoảng dòng nếu file > 30 KB>
4. Ràng buộc cứng: <những file/lệnh/hành động tuyệt đối không được làm>
5. Quyền hạn: <chỉ đọc (enable_write_tools: false) hay được sửa đúng các file nêu ở mục 3, Workspace: inherit>
6. Định dạng đầu ra: <giới hạn số dòng/mục, bắt buộc dẫn chứng file:dòng, tách mục "Chưa chắc chắn / Cần xác minh">
```

## 4. Định dạng trả về chuẩn (Structured Return)

Yêu cầu subagent trả về gọn theo 3 phần:
- **Kết quả chính:** bullet ngắn (tối đa 5–10 dòng), mỗi nhận định kèm `file:dòng`.
- **File đã sửa / lệnh đã kiểm:** ghi rõ nếu có quyền ghi, kèm kết quả thoát.
- **Chưa chắc chắn / Cần xác minh:** liệt kê trung thực điểm chưa đủ bằng chứng, không đoán.

## 5. Checklist trước khi gọi `invoke_subagent`

- [ ] Việc này có làm gọn được bằng script Tầng 0 (0 token) không?
- [ ] Có subagent `idle` cùng mạch việc để gửi `send_message` không?
- [ ] Đã chọn đúng `Model` (`flash_lite` / `flash` / `pro`) chưa?
- [ ] Đã đặt `Workspace: "inherit"` và tách quyền đọc/ghi nếu chạy song song chưa?
- [ ] `Prompt` đã đủ cả 6 mục bàn giao và giới hạn độ dài đầu ra chưa?
