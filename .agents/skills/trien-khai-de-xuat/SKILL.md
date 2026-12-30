---
name: trien-khai-de-xuat
description: Triển khai code và ca thử hồi quy cho một PR khung đề xuất đã được quản trị duyệt (Q5A)
---

<!-- Tự sinh từ lenh/trien-khai-de-xuat.md bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->

Nhiệm vụ: triển khai đầy đủ code, đồng bộ workflow/node và ca thử hồi quy cho đề xuất đã được quản trị duyệt: `(lời người dùng gõ kèm lệnh: <mã đề xuất DX-... hoặc số PR>)`.

## Quy trình bắt buộc

1. **Xác định PR khung và nhánh mục tiêu**
   - Đọc `AGENTS.md` và `docs/ke_hoach/README.md`.
   - Tìm PR mở gắn nhãn `duyet-quy-tac` ứng với `(lời người dùng gõ kèm lệnh: <mã đề xuất DX-... hoặc số PR>)` (nhánh `de-xuat/<ma-de-xuat-thuong>`).
   - Chuyển sang đúng nhánh `de-xuat/...` đó (không mở nhánh mới song song, không sửa trực tiếp `main`).

2. **Đọc nội dung đề xuất và kiểm tra quy tắc gốc**
   - Đọc mô tả PR khung (bảng 3 cột `Quy tắc cũ · Quy tắc mới · Đề xuất`, cờ `cham_nguyen_tac` nếu có).
   - Nếu là nhóm `quy_tac`: xác minh `docs/thiet_ke_quy_trinh.md` mục 1 và `docs/quy_tac_goc.json` đã cập nhật đúng (`node scripts/kiem_quy_tac.js`).
   - Nếu là nhóm `loi_thuc_thi`: xác minh `docs/de_xuat_loi/<ma>.md` và **giữ nguyên quy tắc nghiệp vụ hiện hành** ở mục 1.
   - Nếu đề xuất chạm `NT-01..NT-07`: dừng hỏi xác nhận lại người dùng trước khi viết code.

3. **Viết code tổng quát (tuân thủ Nguyên tắc số 1 / NT-07)**
   - Chỉ sửa các node/file liên quan (tra nhanh bằng `node scripts/tra.js <từ_khóa>` và `docs/ban_do_node.md`).
   - Viết tổng quát cho mọi hồ sơ; không gắn mã hồ sơ, tên dự án, nhà thầu hay số tiền thật.
   - Mọi phép tính số tiền làm trong Code node; giữ nguyên credentials chuẩn và quy tắc khóa miễn phí trước.
   - Nếu sửa `nodes/WF-B/` thêm quy tắc mới: cập nhật `test/thu_quy_tac.js` và mảng `LOAI` trong `giao_dien/nguon/src/lib/findings-logic.ts`.
   - Đồng bộ workflow JSON và bản đồ node (`npm run ban-do`).

4. **Kiểm thử hồi quy bắt buộc**
   - Thêm ca thử đơn vị/hồi quy dùng dữ liệu `TEST-…` ẩn danh phủ đúng thay đổi của đề xuất.
   - Chạy `node scripts/kiem_quy_tac.js`, `node test/chay.js` (TEST-DS06), và `npm run kiem` — phải đạt 100%.

5. **Đẩy tiếp vào chính PR khung & chờ người dùng duyệt**
   - Commit tiếng Việt rõ ràng và push lên chính nhánh `de-xuat/...` của PR khung.
   - Báo cáo ngắn gọn kết quả kiểm thử và các node cần cập nhật/publish trên n8n.
   - **Không tự merge `main`, không tự publish workflow n8n, không chạy hồ sơ thật** khi chưa được người dùng duyệt.
