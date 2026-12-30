# Cài TTQT lên máy chủ riêng

Một lệnh cài hết: tải mã, dựng, bật, tự chạy lại khi khởi động máy. Chạy lại đúng lệnh đó để cập nhật.

## 1. Cài

Máy cần Docker, từ 2 GB RAM trống nếu chỉ cài giao diện, 4 GB nếu cài trọn bộ có n8n. Chip Intel, AMD hay ARM đều được. Lần đầu dựng giao diện 2.0.0 (multi-stage build `giao_dien/Dockerfile`) thường mất khoảng 1–3 phút.

| Máy | Làm |
| --- | --- |
| Linux (Ubuntu, Debian, máy ảo Proxmox…) | Mở dòng lệnh, dán lệnh bên dưới. Chưa có Docker thì bộ cài hỏi rồi cài giúp |
| Windows | Cài và mở Docker Desktop, tải `Cai_TTQT.bat` trong thư mục này rồi bấm đúp |
| macOS | Cài và mở Docker Desktop, dán lệnh bên dưới vào Terminal |

```
curl -fsSL https://raw.githubusercontent.com/lehuyntkh-arch/TTQT/main/cai_dat/cai.sh | bash
```

Bộ cài hỏi hai câu, bấm Enter để lấy lựa chọn có sẵn:

1. **Cài gì.** Chỉ giao diện (n8n vẫn chạy ở máy ảo hiện nay), hoặc trọn bộ gồm cả n8n.
2. **Mở từ đâu.** Trong mạng nội bộ, qua Cloudflare Tunnel, hoặc tên miền trỏ thẳng về máy.

Cuối cùng màn hình in **địa chỉ trang** và **mã cài đặt**. Mở trang, nhập mã để tạo tài khoản quản trị. Rồi vào mục Người dùng tạo mã mời cho từng người: mỗi người tự đặt mật khẩu của mình.

Trước khi nối n8n, trang chạy bằng một hồ sơ mẫu đã đổi tên để mọi người làm quen.

> Trong mạng nội bộ trang chạy bằng http, nên người cùng mạng có thể nghe lén mật khẩu. Dùng Wi-Fi khách hay cần vào từ ngoài thì chọn Cloudflare Tunnel hoặc tên miền: cả hai đều là https.

## 2. Nối với n8n đang chạy (khi chỉ cài giao diện)

Trong trang, mục **Hệ thống** (chỉ quản trị thấy):

1. Tải `WF-W_Giao_Dien.json`. File này có khóa riêng của máy vừa cài.
2. Trên n8n tạo workflow trống, chọn Import from File, kiểm các node Google đã nhận GSheets_TTQT, GDrive_TTQT, rồi Publish.
3. Ghi địa chỉ n8n (ví dụ `https://n8n.tenmien.vn`), bấm Lưu và kiểm tra.

## 3. n8n mới trong bản trọn bộ

Bộ cài đã nhập đủ workflow và tạo sẵn bốn credential rỗng đúng tên, đúng mã. Bạn làm một lần:

1. Mở n8n, tạo tài khoản chủ.
2. Mở GSheets_TTQT và GDrive_TTQT, điền Client ID, Client Secret của Google rồi đăng nhập. Google chỉ cho đăng nhập khi n8n có địa chỉ https, hoặc mở ngay trên máy chủ bằng `http://localhost:5678`. Nhớ thêm Redirect URL n8n hiện ra vào Google Cloud.
3. Mở Gemini_TTQT và Gemini_TTQT_Free, dán khóa API.
4. Publish các workflow có chữ "Có" ở bảng trong `KIEN_TRUC.md`, workflow con (SW-…) trước. Với n8n 3.7.4, cần publish WF-B trước khi publish WF-W. Bộ cài mới tự bật WF-B rồi WF-W. Giữ biểu mẫu WF-B trong mạng riêng cho đến khi hoàn tất cấu hình và kiểm tra quyền. Khi khôi phục dữ liệu cũ, kiểm tra WF-B đã bật trước khi nhập WF-W.

Từ 2.3.0, bộ cài trọn bộ tạo thêm vỏ `GitHub_TTQT_PR` kiểu HTTP Header Auth
cho ba node GitHub của WF-W. Vỏ mới chưa có khóa. Chỉ nhập credential có
quyền trên repo đích đã duyệt và đặt `GITHUB_DISPATCH_URL` trong
`Config_He_Thong` khi cần thử luồng PR. Bản nâng cấp hoặc WF-W nhập tay cần
kiểm tra mapping credential trên n8n đích trước khi publish. Giữ nguyên
credential và khóa `Kiem_Khoa` đang sử dụng. Xem [sổ nghiệm thu TEST](../docs/ke_hoach/tu_hoc_tu_dong.md).

Bộ cài cũng tạo vỏ `TTQT_HOC_LOCK` cho WF-Hoc. Trên n8n hiện có, tạo
hoặc chọn credential HTTP Header Auth tương ứng rồi gắn vào
`Yeu_Cau_Khoa_Hoc`, `Gia_Han_Khoa_Hoc`, `Tra_Khoa_Hoc`. Dùng tên header
`x-ttqt-khoa-noi-bo` và giá trị `TTQT_HOC_LOCK_SECRET` của đúng dịch vụ web.
Giữ khóa riêng cho mỗi môi trường. `HOC_LOCK_URL` trong `Config_He_Thong`
chỉ chứa địa chỉ nội bộ `http://web:8091` (VM) hoặc `http://web-test:8091`
(TEST). Sau khi kiểm trên môi trường đích, publish WF-Hoc trước WF-H.
Đối chiếu ID thực tế ở node `Goi_WF_Hoc` khi dùng n8n đã cài.

**Không để hai n8n cùng publish.** Cả hai sẽ cùng đọc một bảng TTQT_BoNho theo lịch, tốn hai lần khóa Gemini và ghi trùng.

## 4. Chuyển nguyên n8n đang chạy về máy chủ riêng

Cách này giữ cả credential, lịch sử, không phải đăng nhập lại. Trên máy ảo cũ:

```
docker stop n8n
docker run --rm -v lehuyntkh_n8n_data:/d -v "$PWD:/ra" node:22-alpine tar czf /ra/n8n_cu.tgz -C /d .
```

Chép `n8n_cu.tgz` sang máy mới, chạy bộ cài, chọn trọn bộ, gõ đường dẫn file khi được hỏi. File này chứa khóa của mọi credential: chép bằng đường an toàn, xong thì xóa.

Giữ nguyên tên miền n8n cũ thì các đường link form không đổi. Kiểm xong mới tắt hẳn máy ảo; đừng bật lại n8n cũ.

## 5. Dùng hằng ngày

Chạy trong thư mục đã cài (mặc định `~/ttqt`). Windows: mở PowerShell ở đó, thay `bash cai_dat/cai.sh` bằng `powershell -ExecutionPolicy Bypass -File cai_dat\cai.ps1`.

| Việc | Lệnh |
| --- | --- |
| Cập nhật bản mới | chạy lại lệnh cài (tự sao lưu trước; bản mới không chạy thì tự quay về bản cũ; bản trọn bộ còn cập nhật WF-W trong n8n) |
| Đổi cổng, đổi cách mở trang | `bash cai_dat/cai.sh dat-lai` |
| Sao lưu tài khoản, nhật ký, n8n | `bash cai_dat/cai.sh sao-luu` (file ở `cai_dat/sao_luu/`) |
| Quản trị quên mật khẩu | `bash cai_dat/cai.sh quen-mat-khau <tên>` rồi dùng mã mời in ra |
| Xem nhật ký khi trang lỗi | `cd cai_dat && docker compose logs --tail 50 web` |

Máy chủ còn tự giữ bản lưu 14 ngày gần nhất trong volume `ttqt_du_lieu`, thư mục `sao_luu`. Nên chép file ở `cai_dat/sao_luu/` sang máy khác mỗi tuần, vì ổ đĩa hỏng thì mất cả hai.

Khôi phục từ file sao lưu (trang và n8n phải đang tắt, thay `FILE` bằng tên file):

```
cd cai_dat && docker compose down
docker run --rm -v ttqt_du_lieu:/luu/du_lieu -v ttqt_n8n_data:/luu/n8n -v "$PWD/sao_luu:/s" node:22-alpine tar xzf /s/FILE -C /luu --exclude=env
docker compose up -d
```

## 6. Dữ liệu nằm ở đâu

- Tài khoản (mật khẩu đã băm), quyết định đang soạn, nhật ký: volume Docker `ttqt_du_lieu` trên máy bạn.
- Khóa kết nối, mã cài đặt, token Cloudflare: `cai_dat/.env`, chỉ chủ máy đọc được.
- Hồ sơ, Findings, file xuất: vẫn ở Google Drive và TTQT_BoNho như trước.
- GitHub chỉ giữ mã. Bộ cài không gửi gì lên đó.

## 7. Cập nhật lên giao diện mới (2.0.0) & gắn nhận diện cơ quan

- **Máy đã cài bản cũ:** chạy lại đúng lệnh cài ở mục 1 (hoặc bấm đúp lại `Cai_TTQT.bat` trên Windows). Bộ cài tự sao lưu dữ liệu, giữ nguyên tài khoản, quyết định đang soạn và file `.env`; nếu bản mới lỗi sẽ tự quay về bản cũ. Không cần nhập lại `WF-W_Giao_Dien` vào n8n.
- **Tùy chỉnh tên cơ quan và màu chủ đạo (tùy chọn):** mở file `cai_dat/.env`, điền 3 dòng dưới đây (mặc định để trống, màu `#0b4a58`), rồi áp dụng bằng `cd cai_dat && docker compose up -d web`:

```
TTQT_TEN_SO=Sở Tài chính
TTQT_TEN_PHONG=Phòng Đầu tư
TTQT_MAU=#1e3a5f
```

- Khi cài mới bằng lệnh 1 dòng, cũng có thể truyền trực tiếp trước lệnh `bash`: `TTQT_TEN_SO="Sở Tài chính" TTQT_TEN_PHONG="Phòng Đầu tư" TTQT_MAU="#1e3a5f" bash cai_dat/cai.sh`.

