# Có gì mới

Số phiên bản nằm ở `giao_dien/package.json`. Trang Hệ thống báo khi có bản mới. Cập nhật bằng cách chạy lại lệnh cài.

## 1.1.2 (23/12/2026)

- Phụ lục 01 (Văn bản pháp lý) trên bản nháp web và `WF-C`: khử trùng văn bản trùng số hiệu + ngày (chuẩn `Đ → D`, biến thể thiếu năm/dấu/lệch ký hiệu, bản Word + PDF scan, biên bản không số trùng, bỏ hợp đồng nháp); gom đầy đủ phụ lục hợp đồng và hồ sơ con về đúng gói thầu; gom và sắp xếp các gói thầu tăng dần theo ngày ký hợp đồng đầu tiên; lọc gọn Mục I chỉ giữ kết quả phê duyệt/kết luận cuối cùng cấp dự án (bỏ QĐ kế hoạch vốn và tài liệu trung gian/hồ sơ đấu thầu nội bộ/hành chính).
- Mở rộng kiểm tra chéo `R_CHK` (`WF-B`) thêm từng dòng nhóm khoản mục so với tổng các dòng con.
- Không đổi `WF-W_Giao_Dien` (không cần nhập lại workflow trên n8n).

## 1.1.1 (23/12/2026)

- Bản nháp phụ lục tự tạm dùng bảng chi phí `ĐANG DÙNG` (khớp `Locked_Numbers`) để xem trước ngay cả khi hồ sơ có nhiều bảng chi phí mà chuyên viên chưa quyết dòng `R09 bang-chi-phi` (trạng thái dòng vẫn giữ `Mới`, bản chính thức `WF-C` vẫn yêu cầu chọn một bảng).
- Không đổi `WF-W_Giao_Dien` (không cần nhập lại workflow trên n8n).

## 1.1.0 (22/12/2026)

- Trang Hồ sơ: tổng số tiền đề nghị, sau thẩm tra; tìm không dấu; lọc của tôi, còn phải quyết, quá hạn; tải bảng tổng hợp mở bằng Excel.
- Phân công người phụ trách và hạn xong cho từng hồ sơ.
- Trao đổi ngay dưới từng phát hiện, không vào báo cáo.
- Phiếu tổng hợp xử lý phát hiện để in hoặc lưu PDF.
- Trang Hệ thống: phiên bản, kết nối n8n, lỗi vận hành đang mở, bản lưu, ổ đĩa.
- Máy chủ tự giữ bản lưu 14 ngày. Bộ cài sao lưu trước khi cập nhật và tự quay về bản cũ nếu bản mới không chạy.
- Đổi WF-W_Giao_Dien: ai đã nhập bản 1.0 vào n8n thì tải lại ở trang Hệ thống và nhập đè.
- Dữ liệu thử trong kho đã ẩn danh.

## 1.0.0 (22/12/2026)

- Giao diện xử lý phát hiện kèm bản nháp phụ lục, đăng nhập riêng từng người, WF-W_Giao_Dien, bộ cài một lệnh.
