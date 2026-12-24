# TTQT trên VM Google Cloud và homeserver

Bản thử trong kho, chưa triển khai. Hai tệp cấu hình bổ sung dùng cho Docker Compose chạy web và n8n cùng mạng nội bộ. Máy đang chạy n8n riêng cần đối chiếu mạng, tên dịch vụ, đường dẫn dữ liệu và cách quản lý khóa trước khi ghép. Không dùng bộ cài mới để ghi đè hệ thống đang chạy.

## Chọn đúng nơi lưu

| Máy | Tệp ghép sau docker-compose.yml | Dữ liệu |
| --- | --- | --- |
| VM Google Cloud | vm-google.yml | Khai báo TTQT_VOLUME_N8N và TTQT_VOLUME_WEB trỏ đúng hai volume Docker sẵn có trên đĩa bền. Compose báo lỗi nếu không tìm thấy. Không dùng đĩa tạm. |
| Homeserver | homeserver.yml | Mặc định ttqt_n8n_data và ttqt_du_lieu trên ổ bền. Có thể đặt hai biến trên nếu tên khác. Khôi phục bản sao trước khi khởi động. |

Lệnh chỉ kiểm tra cấu hình, chạy từ thư mục cai_dat có .env của bộ cài. Mỗi máy chỉ dùng một dòng.

```sh
docker compose --profile tron-bo -f docker-compose.yml -f vm-google.yml config --quiet
docker compose --profile tron-bo -f docker-compose.yml -f homeserver.yml config --quiet
```

Web lưu số lượt và lần xử lý trong /du_lieu/han_muc.sqlite. n8n giữ các lượt Wait trong cơ sở dữ liệu của n8n. Cần giữ cả cơ sở dữ liệu, khóa mã hóa n8n và dữ liệu nhị phân nếu lưu riêng. Nếu dùng PostgreSQL bên ngoài thì sao lưu PostgreSQL riêng. Không sao chép nóng từng file SQLite khi đang ghi. Dữ liệu nhạy cảm phải được bảo vệ như hồ sơ.

Cổng web:8091 chỉ dùng nội bộ cho n8n. Không chuyển tiếp cổng này ra Internet, qua proxy, tunnel hoặc tường lửa Google Cloud. Chỉ dùng trên mạng Docker tin cậy. Khi không có dịch vụ cấp lượt, tác vụ phải tiếp tục theo nhánh miễn phí. Không dùng đồng thời hai máy ghi vào cùng bộ Sheets.

## Kiểm trước khi chạy

1. Chụp bản sao, ghi phiên bản và ID workflow, xác định vị trí dữ liệu thật. So riêng WF-W với cấu hình máy. Không ghi khóa vào Git.
2. Dựng bản sao thử nghiệm cách ly. Xác minh khóa miễn phí thuộc project thực sự dùng gói miễn phí. Tên credential không chứng minh gói cước. Thử 429, lỗi quyền và quota ngày bằng phản hồi giả. Đảm bảo file vẫn đọc được sau khi khởi động lại trong lúc đợi.
3. Vào Hệ thống → Hạn mức Gemini trả phí, nhập đúng mã và xem trần. Mặc định 0. Trần là tổng số lượt cấp cho lần xử lý, không phải số lượt mua thêm. Đổi 5 thành 7 sau khi đã cấp 4 thì chỉ còn 3. Nhập 0 để khóa cấp thêm. Lượt đã cấp không được trả lại nếu phản hồi bị mất. Không phải hạn mức tiền hoặc token. Chỉ quản trị được đổi trần.
4. Đối chiếu biên bản và số tiền trước khi cho xuất. Không chạy dọn hay chuyển máy nếu còn tác vụ đang ghi. Khi chuyển, dừng nhận việc, xác nhận không còn lượt chờ có thể chạy lặp, sao lưu nhất quán, kiểm phục hồi, tắt máy cũ rồi mới bật lịch ở máy đích sau khi được duyệt.
5. Nếu phải quay lại, dừng máy mới và đối chiếu thay đổi Sheets, Drive, hạn mức đã dùng trước khi khởi động lại máy cũ. Không hoàn lại lượt đã tiêu thụ bằng cách phục hồi bộ đếm cũ.
