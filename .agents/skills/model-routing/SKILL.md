---
name: model-routing
description: Phân vai Reviewer–Worker (Gemini Neon High điều phối/kiểm duyệt, Gemini Helium High thực thi qua flash/flash_lite tối đa 2 vòng lặp; Opus 5.5/Carbon/Neon Extra/pro cho tác vụ đặc biệt nặng) và bàn giao subagent đủ 6 mục trên Antigravity Remote Agents. Dùng khi cần gọi invoke_subagent, chọn Model, hoặc vận hành quy trình 6 chặng.
---

# Điều phối Model & Bàn giao Subagent (`model-routing`)

Skill dùng chung đa repo cho Google Antigravity (ưu tiên Remote Agents / Web).

## 1. Ma trận phân vai & phân tầng Model

| Vai trò / Tầng | Phiên chính / Giao diện | Subagent (`invoke_subagent`) | Loại tác vụ |
| --- | --- | --- | --- |
| **Tầng 0 (0 token)** | 1 script Node/Python/Bash | — | Chờ tiến trình dài, poll API/CI, lọc/đếm log & JSON lớn (> 80 dòng / > 8 KB), kiểm cú pháp/format; in tóm tắt ≤ 40 dòng |
| **Coordinator / Reviewer (mặc định)** | **`Gemini Neon (High)`** | — (điều phối từ phiên chính) | Lên plan, chia việc, kiểm duyệt độc lập (diff, test, tiêu chí), tổng hợp và xuất kết quả |
| **Worker thực thi (mặc định)** | `Gemini Helium (High)` (nếu chạy trực tiếp) | `Model: "flash"` (nhiều file/sửa code) hoặc `"flash_lite"` (tra cứu/đọc 1 bước) | Thực thi gói việc đúng phạm vi đã chốt, chạy kiểm thử, trả bằng chứng `file:dòng` |
| **Chuyên sâu đặc biệt nặng** | `Claude Opus 5.5 (High)` / `Gemini Carbon (High)` / `Gemini Neon (Extra)` | `Model: "pro"` (chỉ khi `Neon High` tự xử lý sau 2 vòng hoặc refactor rất khó) | Khảo sát kiến trúc lớn, lập kế hoạch đa bước phức tạp, sửa lỗi khó quá 2 vòng |

**Lưu ý kỹ thuật & An toàn 2 chiều:**
- Công cụ `invoke_subagent` chỉ hỗ trợ 4 giá trị `Model`: `"flash_lite"`, `"flash"`, `"pro"`, `"inherit"` (không truyền được tên model + thinking level cụ thể).
- Không gọi `pro` hoặc dùng `Opus 5.5` / `Carbon` / `Neon Extra` cho việc đọc/kiểm/hỏi đáp đơn giản.
- Không dùng `flash_lite` / `flash` để tự ý sửa ngoài phạm vi đã chốt hoặc bỏ qua bước kiểm duyệt độc lập của `Neon High`.

## 2. Hai cách vận hành cặp Planner → Executor

- **Cách A — `Orchestrator` tùy chỉnh (App / CLI, gói Google AI Pro / Ultra):**
  - App: `Settings > Models > Orchestrator Settings` → đặt **Planner** = `Claude Opus 5.5 (High)` hoặc `Gemini Carbon (High)`, **Executor** = `Gemini Neon (Extra)`.
  - CLI: chạy `/model` → chọn dòng `Orchestrator` → chọn Planner, bấm `Tab` chọn Executor và mức suy nghĩ.
  - *Lưu ý:* Trên **Gemini Enterprise**, `Orchestrator` cố định `Carbon (High) + Hydrogen (High)` (không tùy chỉnh riêng). `Claude Opus 5.5` tùy thuộc gói cước / PAYG / credits.
- **Cách B — Đổi model tay ngay giữa phiên (Antigravity Web / Mobile):**
  1. Mở phiên bằng `Claude Opus 5.5 (High)` hoặc `Gemini Carbon (High)` để khảo sát và chốt kế hoạch.
  2. Chốt xong, bấm đổi model phiên chính sang `Gemini Neon (Extra)` để thực thi (giữ nguyên lịch sử chat).
  3. Khi xong việc, hỏi đáp nhanh hoặc kiểm trạng thái nhẹ → chuyển sang `Gemini Helium (Medium)`.

## 3. Quy trình 6 chặng & Vòng kiểm duyệt Reviewer–Worker (`Neon High` ↔ `Helium High`, tối đa 2 loop)

1. **Quy trình chuẩn 6 chặng:** **Lên plan → Chia việc → Thực thi → Kiểm tra → Tổng hợp → Xuất kết quả**. Chủ động đi hết tuần tự; **chỉ dừng báo người dùng khi có điểm rẽ nhánh hoặc xung đột** (giữ nguyên quy tắc phải duyệt trước khi publish workflow live / chạy hồ sơ thật / merge `main` / đóng PR).
2. **Vòng kiểm duyệt tối đa 2 loop:**
   - **Vòng 1/2:** `Gemini Neon (High)` giao gói việc đủ 6 mục cho `Gemini Helium (High)` (`invoke_subagent`, `Model: "flash"`, hoặc `"flash_lite"` nếu chỉ đọc/tra 1 bước, `Workspace: "inherit"`).
   - **Kiểm tra:** Sau khi Worker trả bài, `Neon High` bắt buộc kiểm tra độc lập (xem `git diff`, chạy test, đối chiếu tiêu chí).
   - **Vòng 2/2 (nếu chưa đạt):** Dùng `send_message` tới chính subagent `idle` đó, nêu rõ lỗi/điểm thiếu và bắt sửa lại (không tạo subagent mới).
   - **Quá 2 vòng vẫn không đạt:** Dừng lặp Worker; **`Neon High` trực tiếp xử lý** (tự sửa tại phiên chính hoặc gọi `Model: "pro"`).
3. **Ghi nhật ký đa-agent vào sổ điều phối:**
   - Cập nhật `docs/ke_hoach/<ma_viec>.md` và `docs/ke_hoach/README.md` (kiểm bằng `node test/kiem_so.js`). Luôn ghi rõ **nhánh chính đang phát triển**.
   - Mỗi dòng `Phiên làm việc` ghi đủ cột chuẩn: `Ngày giờ | Agent/Model | Bước | Đã làm (kèm nhánh/commit & số vòng kiểm duyệt: 1/2, 2/2, hoặc Coordinator xử lý sau 2 vòng) | Kết quả kiểm thực tế | Lỗi gặp | Đã khắc phục | Giao lại (file:dòng, lệnh chạy tiếp, điểm rẽ nhánh nếu có)`.

## 4. Quy tắc kỹ thuật trên Remote Agents

1. Luôn gọi subagent với **`Workspace: "inherit"`** (Remote Agents không hỗ trợ `branch` hoặc `share`).
2. Nếu chạy song song nhiều subagent: phân chia rõ subagent nào **chỉ đọc** và mỗi subagent ghi **tập file riêng không chồng chéo**.
3. Chỉ định tường minh `Model: "flash_lite" | "flash" | "pro"` theo bảng trên (dựa vào chỉ thị ủy quyền phân tầng trong `AGENTS.md`).
4. Tái sử dụng subagent đang `idle` bằng **`send_message`** nếu là bước nối tiếp cùng chủ đề — không tạo subagent mới dư thừa.

## 5. Hợp đồng bàn giao đầu vào (Subagent Brief — bắt buộc đủ 6 mục)

Subagent khởi chạy với ngữ cảnh sạch, **không** kế thừa lịch sử chat chính. Mọi lệnh `invoke_subagent` bắt buộc truyền đủ 6 mục sau trong `Prompt`:

```markdown
1. Mục tiêu: <1–2 câu nêu rõ việc cần làm và điều kiện hoàn thành>
2. Quyết định & ngữ cảnh đã chốt: <các quyết định người dùng đã duyệt, hoặc đường dẫn file sổ trạng thái>
3. Phạm vi file: <đường dẫn chính xác, kèm khoảng dòng nếu file > 30 KB>
4. Ràng buộc cứng: <những file/lệnh/hành động tuyệt đối không được làm>
5. Quyền hạn: <chỉ đọc (enable_write_tools: false) hay được sửa đúng các file nêu ở mục 3, Workspace: inherit>
6. Định dạng đầu ra: <giới hạn số dòng/mục, bắt buộc dẫn chứng file:dòng, tách mục "Chưa chắc chắn / Cần xác minh">
```

## 6. Định dạng trả về chuẩn (Structured Return)

Yêu cầu subagent trả về gọn theo 3 phần:
- **Kết quả chính:** bullet ngắn (tối đa 5–10 dòng), mỗi nhận định kèm `file:dòng`.
- **File đã sửa / lệnh đã kiểm:** ghi rõ nếu có quyền ghi, kèm kết quả thoát.
- **Chưa chắc chắn / Cần xác minh:** liệt kê trung thực điểm chưa đủ bằng chứng, không đoán.

## 7. Checklist trước khi gọi `invoke_subagent`

- [ ] Việc này có làm gọn được bằng script Tầng 0 (0 token) không?
- [ ] Có subagent `idle` cùng mạch việc để gửi `send_message` không?
- [ ] Đã chọn đúng `Model` (`flash_lite` / `flash` / `pro`) chưa?
- [ ] Đã đặt `Workspace: "inherit"` và tách quyền đọc/ghi nếu chạy song song chưa?
- [ ] `Prompt` đã đủ cả 6 mục bàn giao và giới hạn độ dài đầu ra chưa?
