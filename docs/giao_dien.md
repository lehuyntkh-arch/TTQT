# Quyết phát hiện trên trang web

Trang này thay việc sửa trực tiếp bảng Findings. Bạn chọn cách xử lý từng phát hiện và thấy ngay ô nào của phụ lục đổi. Ai quen bảng Findings vẫn dùng bảng như cũ.

## Bắt đầu

1. Mở địa chỉ trang do quản trị gửi, chọn "Tôi có mã mời", tự đặt mật khẩu.
2. Ở mục Hồ sơ, mở hồ sơ cần làm. Hồ sơ hiện ở đây sau khi WF-0 và WF-B chạy xong.

## Trang Hồ sơ

Đầu trang là tổng số tiền của các hồ sơ đang làm. Bên dưới tìm theo tên (không cần dấu) hoặc lọc: của tôi, còn phải quyết, quá hạn. Nút **Tải bảng tổng hợp** cho file mở bằng Excel để báo cáo.

Quản trị giao người phụ trách và hạn cho từng hồ sơ. Chuyên viên tự nhận hồ sơ chưa ai làm.

## Màn hình làm việc

| Phần | Có gì |
| --- | --- |
| Danh sách | Các phát hiện, chia theo số tiền, hồ sơ văn bản, nội dung báo cáo. Dấu vàng là đã quyết |
| Quyết định | Phép tính, các cách xử lý, mỗi cách ghi trước phụ lục sẽ đổi gì. Dấu đỏ ghi người và giờ quyết |
| Phụ lục | Bản nháp các sheet, ô đổi tô vàng kèm số cũ. Tải được file Excel, tên bắt đầu bằng NHAP_ |

Trên điện thoại, chuyển ba phần bằng thanh dưới cùng. Trên máy tính, bấm phím 1, 2, 3 để chọn và mũi tên để chuyển.

- **Ghi số hoặc ý kiến khác**: chọn khoản mục, nhập số, ghi căn cứ. Đây là kết luận cuối cùng, hệ thống viết báo cáo theo đó.
- **Chọn nhầm**: bấm Hoàn tác, hoặc Bỏ chọn.
- **Trao đổi**: viết cho đồng nghiệp ngay dưới phát hiện. Không vào báo cáo.
- **Phiếu tổng hợp để in**: ở cuối phần Danh sách. In ra hoặc lưu PDF để kẹp hồ sơ giấy.
- **Sinh thêm phát hiện**: có lựa chọn làm phát sinh phát hiện mới, trang báo ngay bên dưới.

## Ghi vào hệ thống

Quyết định được lưu trên máy chủ ngay khi bạn chọn, nhưng chưa vào bảng Findings. Bấm **Ghi vào hệ thống** thì các quyết định mới chép sang Findings và n8n tính lại. Khi không còn phát hiện nào chưa quyết, n8n tự xuất phụ lục chính thức như trước (thường sau khoảng 10 phút).

Trang báo "dòng chờ hệ thống tính lại" nghĩa là phát hiện đó mới sinh từ lựa chọn của bạn, bảng Findings chưa có. Chờ khoảng một phút, tải lại hồ sơ rồi ghi lần nữa.

## Nhiều người cùng làm

Người khác vừa quyết thì trang tự cập nhật và báo tên. Hai người sửa cùng một phát hiện thì người sau được báo để xem lại, không ai đè lên ai. Dòng vừa bị sửa thẳng trên Google Sheets cũng được giữ lại chờ bạn xem.

## Bản nháp có đúng bằng bản chính thức không

Bản nháp chạy đúng mã của WF-B và WF-C trên dữ liệu đang có, nên số liệu khớp khi dữ liệu không đổi. Riêng câu chữ của ý kiến riêng có thể khác, vì bản chính thức do AI (WF-R) viết lại theo ý kiến của bạn. File dùng để trình luôn là file n8n xuất.
