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

## Danh mục và nhật ký trong bản thử 2.1.1

Chuẩn bị các bảng riêng khi triển khai có duyệt. Trên cả VM và homeserver, tài khoản GSheets_TTQT cần quyền đọc và ghi các bảng này. Không dùng ID của TTQT_BoNho làm đích lưu.

| Khóa trong Config_He_Thong | Giá trị | Tên tab và dòng tiêu đề |
| --- | --- | --- |
| DANH_MUC_LUU_TRU_ID | ID bảng danh mục trên Drive | Danh_Muc với ma_luu, dossier_id, lan, ten_du_an, ngay_luu, thu_muc |
| RUN_LOG_2026_ID | ID bảng lưu nhật ký 2026 trong Luu_Tru, thay 2026 theo năm | Run_Log với cùng tên các cột như nguồn, không thêm row_number |
| RUN_LOG_GIU_NGAY | Số ngày giữ ở bảng làm việc, mặc định 90 | Dùng chung ở WF-H, WF-E và WF-LT |

WF-LT kiểm bốn tệp, ghi danh mục theo mã hồ sơ và lần xử lý, đọc lại từng cột rồi mới chuyển tới bước dọn. Khi có lỗi phải kiểm tra danh mục và thư mục đích trước khi chạy tiếp. Không chạy đồng thời hai lệnh dọn trên cùng một hồ sơ. WF-X theo ref giữ lần hiện tại. Dọn toàn bộ và lưu trữ gọi dịch vụ đóng lần sau khi ghi nhật ký thành công. Nếu mất kết nối ở bước này, đối chiếu nhật ký và bộ đếm trước khi tái sử dụng mã, không lặp thao tác xóa.

Giữ cơ sở dữ liệu n8n khi chuyển máy. Mã execution dùng để chặn tác vụ cũ xin lượt của lần mới nên cần bảo toàn thứ tự mã. Chưa hỗ trợ chuyển sang n8n trắng có dãy mã bắt đầu lại. Đặt web và n8n trong mạng riêng, không cho dịch vụ khác truy cập cổng 8091. Không cho chạy dọn trên máy thiếu dịch vụ này.

SW-File chỉ ghi bù Index_Manifest và Exact_Store sau khi nhận lỗi hạn mức. Mỗi lượt chờ 60, 120, 240 giây, đọc lại trước khi ghi. Khi trùng khóa, sai dữ liệu hoặc hết ba lượt thì dừng để kiểm tra. Các lỗi khác không được đưa vào nhánh bù.

## Dấu xuất v2 và nhật ký

Sau khi triển khai có duyệt, xem Run_Log, lọc workflow WF-LT_Luu_Tru và node Kiem_Log_Nam. Báo cáo ghi năm, số dòng đã đối chiếu và số dòng chép thêm. Nhánh lịch không xóa nhật ký. Khi nhiều năm cùng quá hạn, bản thử chỉ xử lý năm cũ nhất. Cần kiểm các năm còn lại trước khi cho phép dọn.

Trong Xuat_Tu_Dong, hồ sơ có lịch sử nhưng dau_findings trống hoặc chưa mang dấu v2 sẽ chờ. Chuyên viên kiểm tra file cũ, lưu lại ghi chú nếu cần, rồi nhập chính xác XAC_NHAN_XUAT_LAI TEST-A vào cột ghi_chu trên dòng tương ứng, thay TEST-A bằng mã hồ sơ. WF-R vẫn kiểm tra các điều kiện xuất bình thường và ghi đè xác nhận khi nhận việc. Không xác nhận hàng loạt. Nếu trùng dòng cùng mã, đối soát trước vì WF-R bỏ qua mã đó.

Dấu v2 bao gồm Findings, thông tin dự án, chi phí, nguồn vốn, vốn theo năm, pháp lý, hợp đồng, số khóa và nghiệm thu. Đổi mẫu trên Drive mà không đổi dữ liệu Sheets chưa tự tạo dấu mới.

## Kiểm tra lỗi `ENOTFOUND web:8091`

Khi gặp `ENOTFOUND web:8091`, kiểm tra lệnh chạy có ghép `-f cai_dat/homeserver.yml` hoặc `-f cai_dat/vm-google.yml` chưa (biến `TTQT_NOI_BO: "1"` chỉ bật ở hai file này, không bật trong `docker-compose.yml` mặc định). Chạy `docker compose ps` và `docker network inspect` (mạng Compose đang dùng) để xác nhận `web` và `n8n` chung mạng Docker nội bộ, rồi thử gọi từ trong container `n8n` (không mở cổng `8091` ra host):

```sh
docker compose -f cai_dat/docker-compose.yml -f cai_dat/homeserver.yml exec -T n8n node -e "fetch('http://web:8091/lan',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({did:'TEST-TTQT-DEPLOY'})}).then(async r=>console.log(r.status,await r.text())).catch(console.error)"
```
