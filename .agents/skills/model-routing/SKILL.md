---
name: model-routing
description: Phân tầng model theo chiến lược Nhẹ trước Mạnh sau (Tầng 0–3) và bàn giao subagent đủ 6 mục trên Antigravity Remote Agents. Dùng khi cần gọi define_subagent/invoke_subagent, chọn Model flash_lite/flash/pro, hoặc quyết định có cần leo thang lên Orchestrator/Neon/Carbon.
---

# Điều phối Model & Bàn giao Subagent (`model-routing`)

Skill dùng chung đa repo cho Google Antigravity (ưu tiên Remote Agents / Web).

## 1. Ma trận phân tầng Tầng 0–3

| Tầng | Động cơ / Model | Loại tác vụ | Ghi chú Remote Agents |
| --- | --- | --- | --- |
| **Tầng 0 (0 token)** | 1 script Node/Python/Bash | Chờ tiến trình dài, poll API/CI, lọc/đếm log & JSON lớn (> 80 dòng / > 8 KB), kiểm cú pháp/format | Chạy 1 lần, tự lọc và chỉ in bản tóm tắt ≤ 40 dòng |
| **Tầng 1 (Nhanh, rẻ)** | Phiên nhẹ (ví dụ `Gemini 4 Hydrogen` — kiểm tên model nhẹ thực tế trên giao diện / `antigravity.google/docs/models.md`); Subagent `Model: "flash_lite"` hoặc `"flash"` | Hỏi đáp nhanh, kiểm trạng thái, đọc/tóm tắt tài liệu, tra cứu file, chạy kiểm thử có sẵn không sửa code | `flash_lite` cho kiểm tra 1 bước; `flash` cho tra cứu nhiều file |
| **Tầng 2 (Sâu)** | Subagent `Model: "pro"` **hoặc** đổi phiên chính sang `Orchestrator` | Mọi tác vụ **đụng chạm tới code** (sửa logic, thêm tính năng, refactor, viết test mới), tìm nguyên nhân gốc lỗi khó, rà soát thiết kế/bảo mật đa file | Tối đa 1–2 subagent `pro` mỗi lượt, phạm vi file tách biệt |
| **Tầng 3 (Tối đa)** | Đổi phiên chính sang `Gemini 4 Neon` / `Gemini 4 Carbon` | Thiết kế kiến trúc mới, lỗi liên tầng hóc búa, hoặc Tầng 2 xử lý không dứt điểm sau 2 vòng | Tóm tắt bối cảnh gọn rồi đề xuất người dùng chuyển model trên giao diện |

**An toàn 2 chiều:**
- Không gọi `pro` cho việc đọc/kiểm tra/theo dõi đơn giản.
- Không dùng `flash_lite` / `flash` để tự quyết sửa logic phức tạp hay ra quyết định kiến trúc.

## 2. Quy tắc kỹ thuật trên Remote Agents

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
