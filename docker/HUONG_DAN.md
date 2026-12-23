# Chuyển n8n sang image TTQT (có thư viện xlsx, docxtemplater, pizzip, exceljs)

Image được GitHub Actions dựng sẵn (`.github/workflows/dung_image.yml`) thành `ghcr.io/lehuyntkh-arch/ttqt-n8n:3.7.4`.
Máy ảo không phải dựng gì. Dữ liệu n8n nằm ở volume `lehuyntkh_n8n_data`, giữ nguyên.

## 0. Một lần trên GitHub
Sau lần dựng đầu: GitHub → trang cá nhân → Packages → `ttqt-n8n` → Package settings → Change visibility → **Public**
(image chỉ có n8n và thư viện công khai), để máy ảo tải không cần đăng nhập.

## 1. Sao lưu (trên máy ảo — bắt buộc dừng n8n trước khi lên 3.x)
```bash
mkdir -p ~/n8n ~/sao_luu
docker stop n8n
docker run --rm -v lehuyntkh_n8n_data:/d -v ~/sao_luu:/b alpine tar czf /b/n8n_data_$(date +%F).tgz -C /d .
```

## 2. Lưu biến môi trường đang dùng (file này ở lại máy ảo, không gửi ai)
```bash
docker inspect n8n --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -E '^(N8N_|WEBHOOK_URL|GENERIC_TIMEZONE|TZ=|DB_|EXECUTIONS_)' > ~/n8n/n8n.env
```

## 3. Đổi container
Chép `docker/docker-compose.yml` vào `~/n8n/docker-compose.yml`, rồi:
```bash
cd ~/n8n && docker compose pull
docker rename n8n n8n_cu
cd ~/n8n && docker compose up -d
```

## 4. Kiểm
- Mở https://n8n.lehuyntkh.asia, đăng nhập, thấy đủ workflow và mục About ghi đúng `3.7.4`.
- Chạy một workflow tạm có Code node `require('xlsx')` để xác nhận thư viện dùng được, rồi archive.
- Ổn thì xóa container cũ: `docker rm n8n_cu`.

## Quay lại như cũ nếu có lỗi
Lưu ý: nâng từ `2.x` lên `3.x` đổi cấu trúc cơ sở dữ liệu một chiều — phải khôi phục lại bản sao lưu volume trước khi khởi động lại `n8n_cu`:
```bash
cd ~/n8n && docker compose down
docker run --rm -v lehuyntkh_n8n_data:/d -v ~/sao_luu:/b alpine sh -c 'rm -rf /d/* /d/.[!.]* && tar xzf /b/n8n_data_YYYY-MM-DD.tgz -C /d'
docker rename n8n_cu n8n && docker start n8n
```
