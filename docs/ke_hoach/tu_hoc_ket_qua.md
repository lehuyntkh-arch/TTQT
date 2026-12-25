# Kế hoạch: Công cụ tự nghiên cứu kết quả cuối cùng của chuyên viên và cải tiến kho TTQT

## Thông tin chung

- Mã việc: tu_hoc_ket_qua
- Mục tiêu: Xây dựng vòng học có kiểm soát đối chiếu sản phẩm hệ thống xuất (`WF-C1` phụ lục, `WF-C2` báo cáo, `WF-C3` dự thảo QĐ) với sản phẩm cuối cùng chuyên viên chốt, tự động lọc nhiễu (chỗ chờ điền, chèn/xóa dòng Excel, `SW-KT` sửa lố), truy vết nguyên nhân gốc về đúng workflow/node/quy tắc để đề xuất cải tiến kho TTQT (Tầng 1 dùng chung có cổng duyệt; tách Tầng 2 hồ sơ văn phong cá nhân sang giai đoạn sau).
- Phạm vi:
  - **Giai đoạn 1 (Tầng 1 — Vòng cải tiến repo chung, 0% xung đột với `ui_ux_than_thien`):**
    - Gói Codex 1: `nodes/WF-LT/Doi_Chieu.js` (dưới `// </ooxml>`), `nodes/WF-LT/Lap_File_Luu.js`, `workflows/WF-LT_Luu_Tru.json`, `docs/ban_do_node.md`, `docs/muc_luc_ham.md`, `test/thu_luu_tru.js`.
    - Gói Codex 2: `scripts/hoc_ket_qua.js`, `test/thu_hoc_ket_qua.js`, `lenh/hoc-ket-qua.md`, `.claude/commands/hoc-ket-qua.md`, `.agents/workflows/hoc-ket-qua.md`, `.agents/skills/hoc-ket-qua/SKILL.md`, `.gitignore`.
    - Gói Antigravity: tab `Nhat_Ky_Hoc` trên Google Sheets `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`), tổng hợp & rà soát 2 nhánh Codex trên `feat/tu-hoc-ket-qua`, chạy thử nghiệm thực tế Chế độ B (chỉ đọc), đẩy bản nháp `WF-LT` lên n8n (chưa publish), cập nhật `docs/thiet_ke_quy_trinh.md`, `docs/huong_dan_van_hanh.md`, `docs/ke_hoach/tu_hoc_ket_qua.md`, `docs/ke_hoach/README.md`, mở PR vào `main`.
  - **Giai đoạn 2 (Tầng 2 — Hồ sơ văn phong cá nhân opt-in, chưa triển khai trong đợt này theo Q3A):** Dời sang đợt sau, chỉ mở khóa khi Giai đoạn 1 đã chạy ổn định và có từ 2 chuyên viên trở lên có nhu cầu khác gu văn phong.
  - **KHÔNG làm:** Không xây "second brain" tự học liên tục tự sửa repo; không sửa `giao_dien/`, `WF-B`, `WF-C`, `WF-W`; không sửa khối `// <ooxml> ... // </ooxml>`; không sửa tab `Danh_Muc` hay `Kiem_Danh_Muc.js`; không thêm tab nặng vào `TTQT_BoNho`; không lưu `Exact_Store` thô vào `Luu_Tru`; không gắn tên chuyên viên ở `WF-LT` (theo Q4B); không lưu file hồ sơ thật vào Git; không publish workflow live / chạy hồ sơ thật / merge `main` khi chưa duyệt.
- Người yêu cầu: người dùng
- Ngày mở: 25/12/2026
- Trạng thái chung: đã đóng
- Nhánh chính đang phát triển (nền `main` từ sau `91d3905`):
  - **Chế độ song song (mặc định — 50% Codex / 50% Antigravity):** 2 nhánh Codex độc lập tách từ `main` (`codex/tu-hoc-goi-1`, `codex/tu-hoc-goi-2`) → Antigravity gộp về nhánh tổng hợp `feat/tu-hoc-ket-qua` → mở PR vào `main`.
  - **Chế độ tuần tự (nếu dùng 1 nhánh):** làm nối tiếp `B1+B2` → `B4+B5` → `B6+B7` trên `feat/tu-hoc-ket-qua`.

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 25/12/2026 | Q0 | Không dùng "second brain" tự học liên tục tự sửa repo; dùng kiến trúc 2 tầng (Tầng 1 vòng học chủ động có cổng duyệt; Tầng 2 văn phong cá nhân tách khỏi repo). | "lên kế hoạch chi tiết để cải tiến repo theo hướng khuyến nghị..." |
| 25/12/2026 | Q1 | **Q1A:** Thêm sheet thứ 5 `Truy_Vet` gọn (~20–50 KB: metadata phiên bản/ngày xuất, tóm tắt `Raw_Chi_Phi_CDT`, `Locked_Numbers`, `phan_bo_json`, nhật ký `AI_Sua`/`TTQT_AI_SUA`) ngay trong `DoiChieu_<ma>.xlsx` để còn đủ bằng chứng truy nguyên nhân gốc sau khi `WF-LT` xóa `TTQT_BoNho`. Không lưu `Exact_Store` thô, vẫn giữ đúng 4 file trong `Luu_Tru/<tên dự án>`. *(Bổ sung trên Q2 ngày 20/12/2026 của `luu_tru_du_lieu`.)* | "Q1A" |
| 25/12/2026 | Q2 | **Q2A:** Tạo tab riêng `Nhat_Ky_Hoc` trong file Google Sheets `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`), không sửa tab `Danh_Muc` (giữ nguyên `WF-LT/Kiem_Danh_Muc`) và không thêm tab vào `TTQT_BoNho`. | "Q2A" |
| 25/12/2026 | Q3 | **Q3A:** Triển khai hoàn chỉnh Giai đoạn 1 (Tầng 1 — vòng học chung) trước; Giai đoạn 2 (Tầng 2 — hồ sơ văn phong cá nhân) tách đợt sau khi có nhu cầu thực tế. | "Q3A" |
| 25/12/2026 | Q4 | **Q4B:** Chưa gắn tên chuyên viên ở `WF-LT` (không sửa `POST /lan` hay `giao_dien/`); học chung theo chuẩn Phòng. | "Q4B" |
| 25/12/2026 | Q5 | Chia **50/50** giữa Codex và Antigravity: giao 2 phiên độc lập cho **Codex** (`codex/tu-hoc-goi-1`, `codex/tu-hoc-goi-2`) qua khung chat người dùng; **Antigravity** phụ trách hạ tầng Sheets/Drive (`B3`), tổng hợp, rà soát nghiệm thu, thử nghiệm thực tế, đẩy nháp n8n & mở PR (`B6`–`B8`). Sổ kế hoạch đủ chi tiết để Claude, Codex hay Antigravity phiên sau tiếp quản ngay. | "giao 1 nửa công việc cho codex làm bằng các phiên độc lập... Đến cuối cùng Antigravity sẽ chịu trách nhiệm tổng hợp, rà soát để đảm bảo tất cả các chỉnh sửa đạt yêu cầu" |

## Bản đồ thứ tự phiên & Điều phối liên agent (Claude / Codex / Antigravity)

Bất kỳ agent nào mở phiên mới chỉ cần đọc bảng này + bảng **Các bước** + bảng **Phiên làm việc** là biết ngay đã làm tới đâu và việc kế tiếp là gì:

```text
[Đã xong]  Phiên P0 (Antigravity) : Chốt Q0–Q5, lập sổ kế hoạch + hợp đồng giao diện v1
                 │
    ┌────────────┼────────────────────────────┐
    ▼            ▼                            ▼  (C1 và C2 chạy SONG SONG độc lập; A1 đã xong)
[Đợt song song — ĐÃ XONG]
  • Phiên C1 (Codex)       : [ĐÃ XONG]   Nhánh `codex/tu-hoc-goi-1` (`3d1d894`) — B1 + B2
  • Phiên C2 (Codex)       : [ĐÃ XONG]   Nhánh `codex/tu-hoc-goi-2` (`c0da32a`) — B4 + B5
  • Phiên A1 (Antigravity) : [ĐÃ XONG]   Hạ tầng Google Sheets & Drive (`69fb09b`) — B3 (`Nhat_Ky_Hoc` `sheetId=1094924814`)
    │            │                            │
    └────────────┴────────────────────────────┘
                 ▼
[Đợt tổng hợp & nghiệm thu — ĐÃ XONG]
  • Phiên A2 (Antigravity) : [ĐÃ XONG]   Nhánh `feat/tu-hoc-ket-qua` — B6 + B7 (Gộp C1+C2, sửa 3 điểm rà soát, chạy thử Chế độ B `TEST-DS08`, đồng bộ nháp `WF-LT` `exec 18860`, mở PR → `main`)
                 │
                 ▼  (CỔNG DUYỆT NGƯỜI DÙNG — ĐANG CHỜ DUYỆT)
[Đợt phát hành & giai đoạn sau]
  • Phiên A3 (Antigravity) : [CHỜ DUYỆT] B8 (Merge PR vào `main`; chỉ publish `WF-LT` khi người dùng đồng ý thử/bật `luu_tru_du_lieu`)
  • Phiên sau (Giai đoạn 2): B9 (Tầng 2 Hồ sơ văn phong cá nhân — chỉ mở khi Giai đoạn 1 ổn định và người dùng kích hoạt)
```

### Quy tắc xác định việc cần làm ở đầu mỗi phiên

1. **Nếu bạn là Codex (Phiên C1 hoặc C2):** Làm đúng 1 gói được người dùng dán prompt; tách nhánh mới từ `main`; **chỉ sửa file thuộc cột sở hữu độc quyền của gói mình**; chạy đủ lệnh kiểm và push nhánh; cuối phiên trả báo cáo 4 mục để người dùng gửi lại Antigravity.
2. **Nếu bạn là Antigravity / Claude ở phiên sau:**
   - Kiểm tra cột `Trạng thái` của `B1–B7`:
     - Nếu `B3` còn `chưa làm` (dù C1/C2 chưa xong hay đã xong): có thể làm **Phiên A1 (`B3`)** ngay mà không cần đợi Codex.
     - Nếu `C1` và `C2` đã push (`git fetch --all` thấy `origin/codex/tu-hoc-goi-1` và `origin/codex/tu-hoc-goi-2`) và `B3` đã `xong`: chạy **Phiên A2 (`B6` + `B7`)**.
     - Nếu `B7` đã mở PR và người dùng đã duyệt: chạy **Phiên A3 (`B8`)**.

## Phân vai Codex ↔ Antigravity & Ranh giới file (50/50 · chống xung đột 100%)

| Phiên / Gói | Phụ trách | Nhánh | Bước | File ĐƯỢC PHÉP sửa (sở hữu độc quyền) | File KHÔNG ĐƯỢC chạm |
| --- | --- | --- | --- | --- | --- |
| **Phiên C1 (Codex 1)** | Codex | `codex/tu-hoc-goi-1` | B1 + B2 | `nodes/WF-LT/Doi_Chieu.js` *(chỉ dưới `// </ooxml>`)*, `nodes/WF-LT/Lap_File_Luu.js`, `workflows/WF-LT_Luu_Tru.json`, `docs/ban_do_node.md`, `docs/muc_luc_ham.md`, `test/thu_luu_tru.js` | Mọi file của Phiên C2; khối `// <ooxml>` trong `Doi_Chieu.js`; `nodes/WF-LT/Kiem_Danh_Muc.js`, `Xac_Nhan_Lan.js`; `giao_dien/`; `WF-B`/`WF-C`/`WF-W`; `docs/thiet_ke_quy_trinh.md`; `docs/ke_hoach/README.md` |
| **Phiên C2 (Codex 2)** | Codex | `codex/tu-hoc-goi-2` | B4 + B5 | `scripts/hoc_ket_qua.js`, `test/thu_hoc_ket_qua.js`, `lenh/hoc-ket-qua.md`, `.claude/commands/hoc-ket-qua.md`, `.agents/workflows/hoc-ket-qua.md`, `.agents/skills/hoc-ket-qua/SKILL.md`, `.gitignore` | Mọi file của Phiên C1 (`nodes/`, `workflows/`, `docs/ban_do_node.md`, `docs/muc_luc_ham.md`, `test/thu_luu_tru.js`); `giao_dien/`; `docs/thiet_ke_quy_trinh.md`; `docs/ke_hoach/README.md` |
| **Phiên A1 (Antigravity 1)** | Antigravity | *(không sửa file kho, chỉ cập nhật sổ nếu cần trên nhánh `feat/tu-hoc-ket-qua` hoặc ghi chú lúc tổng hợp)* | B3 | Tạo tab `Nhat_Ky_Hoc` trên Google Sheets `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`), khảo sát read-only cặp file mẫu trên Drive cho B6 | Không sửa tab `Danh_Muc`; không đụng `TTQT_BoNho`; không xóa file Drive |
| **Phiên A2–A3 (Antigravity 2–3)** | Antigravity | `feat/tu-hoc-ket-qua` → PR `main` | B6 + B7 + B8 | Gộp C1 + C2, sửa nốt lỗi/lệch hợp đồng khi review, chạy thử Chế độ B, cập nhật bản nháp `WF-LT` trên n8n (chưa publish), `docs/thiet_ke_quy_trinh.md`, `docs/huong_dan_van_hanh.md`, `docs/ke_hoach/tu_hoc_ket_qua.md`, `docs/ke_hoach/README.md`, `docs/nhat_ky.md` *(nếu > 10 dòng)* | Không publish `WF-LT`, không chạy hồ sơ thật, không merge `main` khi chưa được duyệt |

## Hợp đồng dữ liệu cứng (Interface Contract v1) giữa Phiên C1 và Phiên C2

Hai phiên Codex C1 và C2 chạy song song dựa trên **đúng 4 hợp đồng dưới đây** để khi Antigravity gộp lại ở Phiên A2 khớp 100%:

### Hợp đồng 1 — Đầu ra từng item của `nodes/WF-LT/Doi_Chieu.js`
Mỗi item trả về trong mảng `out` có các khóa JSON:
- Các khóa cũ giữ nguyên 100%: `dossier_id`, `loai` (`PL` | `BC` | `QD`), `file_he_thong`, `file_hoan_chinh`, `vi_tri`, `ban_he_thong`, `ban_chuyen_vien`, `kieu`, `ghi_chu`.
- Giá trị `kieu`: giữ nguyên bộ cũ (`sửa số`, `sửa chữ`, `thêm`, `bỏ`, `không đổi`, `thiếu file`, `lỗi đọc`, `cắt bớt`) + bổ sung rõ ràng:
  - `thêm (dòng)`, `bỏ (dòng)` (cho dòng bảng Excel được thêm/xóa nguyên dòng ở `soXlsxDong` thay vì nổ từng ô; khi không chèn/xóa dòng mà chỉ thêm/bỏ 1 ô trong dòng đã khớp thì vẫn là `thêm` / `bỏ` như cũ → **100% tương thích ngược `test/thu_luu_tru.js`**).
  - `dien_cho_trong`: khi `ban_he_thong` là chỗ chờ điền có chủ đích (`[CẦN BỔ SUNG: …]`, `[ĐIỀN TAY]`, `[CẦN KIỂM TRA]`, hoặc dòng chờ số/ngày văn bản `Số: .../QĐ-...`, `ngày ... tháng ... năm 202...`) được chuyên viên điền hoàn chỉnh.
  - `pdf_da_ky`: khi bản chuyên viên chốt là file `.pdf` (nhận diện qua đuôi `.pdf` hoặc magic bytes `%PDF-`), không gắn `lỗi đọc` như lỗi workflow.
- Các khóa mới bổ sung trên từng item:
  - `nguon_sai`: `'sw_kt_sua_lo'` | `'wf_c'` | `'dien_cho_trong'` | `'pdf_da_ky'` | `''` (khi `không đổi`/`thiếu file`/`lỗi đọc`/`cắt bớt`).
  - `ban_goc_wfc`: chuỗi nội dung gốc của `WF-C` trước khi `SW-KT` sửa (chỉ điền khi `nguon_sai === 'sw_kt_sua_lo'`, cắt ≤ 2.000 ký tự; còn lại là `''`).
  - `_ai_sua`: mảng tóm tắt các dòng `AI_Sua`/`TTQT_AI_SUA` đọc từ file bản hệ thống tạo — **chỉ gắn vào item ĐẦU TIÊN của mỗi `loai`** để tránh lặp dữ liệu: `[{ vong, ma, cu, moi, ly_do, ket_qua }]` (cắt mỗi trường chữ ≤ 500 ký tự).

### Hợp đồng 2 — Cấu trúc file `DoiChieu_<ma>.xlsx` của `nodes/WF-LT/Lap_File_Luu.js` (5 sheet)
Thứ tự đúng 5 sheet: `Thong_Tin`, `Doi_Chieu`, `Loi_Gap`, `Phat_Hien`, `Truy_Vet`.
1. `Thong_Tin`: giữ cấu trúc cũ `[Mục, Giá trị]`, thêm các dòng:
   - `Ngày xuất hệ thống (PL/BC/QD)` (trích `YYYYMMDD-HHmm` từ tên file bản hệ thống tạo, ví dụ `PL:20261205-0900; BC:20261206-0900; QD:20261208-0900`).
   - `Nhóm dự án`, `Thẩm quyền` (từ `Doc_TTDA_Tho`: `nhom_du_an`, `tham_quyen`).
   - `Số chỗ SW-KT sửa lố`, `Số chỗ điền chỗ trống`.
2. `Doi_Chieu`: **10 cột cố định** (giữ nguyên 8 cột đầu theo thứ tự cũ, thêm 2 cột cuối trước `Ghi chú` hoặc ở cuối? → **Đặt 2 cột mới ở cuối để không làm lệch chỉ số cột 0..7 cũ!**):
   `['Loại', 'File hệ thống tạo', 'File chuyên viên chốt', 'Vị trí', 'Bản hệ thống', 'Bản chuyên viên', 'Kiểu', 'Ghi chú', 'Nguồn sai', 'Bản gốc trước AI sửa']`.
3. `Loi_Gap`, `Phat_Hien`: giữ nguyên cấu trúc cũ.
4. `Truy_Vet` (sheet thứ 5 mới — gọn ~20–50 KB, **3 cột cố định** `[Phần, Khóa, Giá trị]`):
   - Phần `META`: `ma_ho_so`, `ngay_luu`, `ngay_xuat_ht`, `nhom_du_an`, `tham_quyen`.
   - Phần `AI_SUA`: mỗi dòng `SW-KT` từ `_ai_sua` (khóa = `<loai>|<ma>|v<vong>`, giá trị = JSON gọn `{ ket_qua, cu, moi, ly_do }`).
   - Phần `LOCKED`: các dòng `Doc_Locked_Numbers` thuộc `dossier_id` (khóa = `key`, giá trị = `value` + `source`).
   - Phần `RAW_CP`: tóm tắt các dòng `Doc_Raw_Chi_Phi_CDT` thuộc `dossier_id` (tối đa 300 dòng; khóa = `row_key` hoặc `item_code|name`, giá trị = JSON gọn `{ dt, gt, gt_ht, cdt, tt, da_tt, nguon_dt }`).
   - Phần `PHAN_BO`: chuỗi `phan_bo_json` ghép mảnh từ `Doc_TTDA_Tho` (cắt theo ô ≤ 30.000 ký tự, tách thành `phan_bo__1`, `phan_bo__2` nếu dài).

### Hợp đồng 3 — Tab `Nhat_Ky_Hoc` trên file Sheets `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`)
10 cột cố định (hàng 1 header):
`ma_luu | dossier_id | lan | ngay_luu | ngay_xuat_ht | kpi_json | trang_thai_hoc | ngay_hoc | ma_viec | commit_sua | ghi_chu` *(11 cột)*
- `trang_thai_hoc`: `moi` | `dang_phan_tich` | `da_hoc` | `bo_qua_dac_thu`.
- `kpi_json`: chuỗi JSON gọn 5 chỉ số của hồ sơ: `{"ty_le_khop_so":96.5,"sua_so":{"PL":1,"BC":0,"QD":0},"sua_chu":{"PL":2,"BC":3,"QD":1},"sw_kt_sua_lo":1,"sw_kt_tong":8,"cho_trong":5}`.

### Hợp đồng 4 — Giao diện CLI của `scripts/hoc_ket_qua.js` (0-token)
- **Chế độ A (phân tích đợt từ thư mục chứa nhiều `DoiChieu_*.xlsx`):**
  `node scripts/hoc_ket_qua.js --thu-muc .tam_hoc [--out .tam_hoc/bao_cao.json]`
  - Đọc mọi `DoiChieu_*.xlsx` trong `--thu-muc` (hỗ trợ cả file 8 cột cũ không có `Truy_Vet` lẫn file 10 cột + `Truy_Vet` mới!).
- **Chế độ B (đối chiếu trực tiếp cặp file không xóa dữ liệu):**
  `node scripts/hoc_ket_qua.js --ma <DOSSIER_ID> [--ht-pl <file> --hc-pl <file>] [--ht-bc <file> --hc-bc <file>] [--ht-qd <file> --hc-qd <file>] [--out .tam_hoc/bao_cao.json]`
  - Nạp trực tiếp `nodes/WF-LT/Doi_Chieu.js` qua sandbox (như `test/thu_luu_tru.js`) để chạy cùng 1 thuật toán duy nhất; không sửa/xóa file đầu vào.
- **Đầu ra chuẩn:**
  - `stdout`: báo cáo tiếng Việt **≤ 40 dòng** (đúng `context-hygiene`), gồm: (1) Bảng tổng hợp 5 KPI theo hồ sơ; (2) Top cụm sai lệch lặp lại (xếp ưu tiên: `sua_so` → `sw_kt_sua_lo` → `thêm/bỏ (dòng)` → `sửa chữ`), ghi rõ số hồ sơ gặp và gợi ý tầng lỗi; (3) Số chỗ `dien_cho_trong` & `pdf_da_ky`; (4) Đường dẫn file JSON chi tiết (đã che email/API key/link nhạy cảm).
  - File `--out`: JSON đầy đủ các cụm, ví dụ đã che nhạy cảm, và dữ liệu `Truy_Vet` rút gọn để Coding Agent tra cứu khi chạy `/hoc-ket-qua`.

## Prompt giao việc mẫu cho Codex (copy-paste trực tiếp vào khung chat)

### Prompt Phiên Codex 1 — Lõi đối chiếu & lưu trữ `WF-LT` (`B1` + `B2`)

```text
Đọc AGENTS.md và docs/ke_hoach/tu_hoc_ket_qua.md (mục Phân vai Phiên C1, Hợp đồng 1–2 và đặc tả B1–B2).
Tạo nhánh `codex/tu-hoc-goi-1` từ `main` và thực hiện trọn Gói Codex 1 (`B1` + `B2`) theo đúng ranh giới file:

1. Nâng cấp `nodes/WF-LT/Doi_Chieu.js` (B1):
   - RÀNG BUỘC CỨNG: Giữ NGUYÊN TỪNG BYTE khối `// <ooxml> ... // </ooxml>` (dòng 3–122) vì `test/kiem_cau_truc.js` so khớp với `SW-KT/Doc_File.js`, `SW-KT/Ap_Sua.js`, `SW-KM/Tom_Bo_Mau.js`. Mọi code mới viết bên dưới `// </ooxml>`.
   - Viết hàm so Excel theo dòng thông minh `soXlsxDong` thay cho `soXlsx` so tọa độ cứng:
     + Sheet `Thong_Tin_Chung`: khớp dòng theo khóa cột `B`, so các cột dữ liệu (đặc biệt cột `E`).
     + Các sheet bảng khác: nhóm ô theo số dòng `r` trong mỗi sheet, dựng chữ ký ngữ nghĩa `(muc_cha_gan_nhat | chuoi_chu_khong_so)` (bỏ STT cột A và số tiền để đổi tiền/nhảy STT không lệch dòng), chạy LCS theo dòng + ghép cặp vùng lệch bằng Dice >= 0.55.
     + Khi 2 dòng ghép cặp giữ nguyên số dòng (`rA === rB`), giữ nguyên định dạng `vi_tri = Sheet!C3` và `kieu = 'sửa số' | 'sửa chữ' | 'thêm' | 'bỏ'` (tương thích ngược 100% ca thử cũ); khi dịch dòng ghi `Sheet!C12 / C13`; khi cả dòng chỉ có ở 1 phía thì gom thành 1 dòng `thêm (dòng)` hoặc `bỏ (dòng)` (tóm tắt các ô chữ/số chính của dòng) thay vì nổ từng ô.
   - Đọc `AI_Sua` (7 cột A..G trong Excel bản hệ thống tạo) và các đoạn sau mốc `TTQT_AI_SUA` (trong Word bản hệ thống tạo) TRƯỚC KHI cắt 2000 ký tự (`TOI_DA_CHU`):
     + Với Word, khớp theo vế trái `a[p].ma` của `vi_tri` (`P12 / P14` → `P12`).
     + Nếu cùng 1 ô/đoạn được `SW-KT` sửa qua nhiều vòng (`Kết quả === 'Đã sửa'`), lấy `Nội dung cũ` ở vòng nhỏ nhất làm `ban_goc_wfc`.
     + Nếu chuyên viên sửa lại đúng vị trí `SW-KT` đã sửa (`Đã sửa`), gắn `nguon_sai = 'sw_kt_sua_lo'` và điền `ban_goc_wfc` (cắt <= 2000 ký tự). Gắn mảng `_ai_sua` (tóm tắt tối đa 200 dòng, mỗi trường chữ <= 500 ký tự) vào item đầu tiên của mỗi `loai`.
   - Lọc nhiễu chỗ chờ điền có chủ đích (quy tắc E1–E6): nếu `ban_he_thong` chứa `[CẦN BỔ SUNG`, `[ĐIỀN TAY]`, `[CẦN KIỂM TRA]`, hoặc khung chờ số/ngày văn bản (`Số:\s*\.{2,}`, `ngày\s*\.{2,}\s*tháng`) và chuyên viên điền vào → đặt `kieu = 'dien_cho_trong'`, `nguon_sai = 'dien_cho_trong'`.
   - Nhận diện bản chốt PDF đã ký: nếu bản chuyên viên chốt có đuôi `.pdf` hoặc 5 byte đầu là `%PDF-` → trả 1 dòng `kieu = 'pdf_da_ky'`, `nguon_sai = 'pdf_da_ky'`, `ghi_chu = 'Bản chốt dạng PDF đã ký (không đối chiếu văn bản)'` thay vì `lỗi đọc`.
   - Các chỗ sửa thực chất khác đặt `nguon_sai = 'wf_c'`, `ban_goc_wfc = ''`; giữ nguyên thứ tự `PL`, `BC`, `QD` và không hard-code bất kỳ mã hồ sơ/dự án nào.

2. Nâng cấp `nodes/WF-LT/Lap_File_Luu.js` & đồng bộ `workflows/WF-LT_Luu_Tru.json` (B2):
   - Sheet `Doi_Chieu` mở rộng lên 10 cột đúng Hợp đồng 2: `['Loại', 'File hệ thống tạo', 'File chuyên viên chốt', 'Vị trí', 'Bản hệ thống', 'Bản chuyên viên', 'Kiểu', 'Ghi chú', 'Nguồn sai', 'Bản gốc trước AI sửa']`.
   - Sheet `Thong_Tin` bổ sung: `Ngày xuất hệ thống (PL/BC/QD)` (trích `_YYYYMMDD-HHmm` từ tên file `he_thong`), `Nhóm dự án`, `Thẩm quyền`, `Số chỗ SW-KT sửa lố`, `Số chỗ điền chỗ trống`.
   - Thêm sheet thứ 5 `Truy_Vet` (`['Phần', 'Khóa', 'Giá trị']`) đúng Hợp đồng 2: `META`, `AI_SUA` (từ `_ai_sua` của `Doi_Chieu`), `LOCKED` (từ `tat('Doc_Locked_Numbers')`), `RAW_CP` (từ `tat('Doc_Raw_Chi_Phi_CDT')`, tối đa 300 dòng), `PHAN_BO` (từ `G('phan_bo_json')`, cắt ô <= 30.000 ký tự). Đảm bảo `tat(...)` an toàn khi node chưa có dữ liệu.
   - Dùng 1 script Node tạm (chạy xong xóa script tạm, KHÔNG đọc thủ công toàn bộ JSON lớn) để cập nhật `workflows/WF-LT_Luu_Tru.json`:
     + Đồng bộ `jsCode` mới của `Doi_Chieu` và `Lap_File_Luu`.
     + Chèn thêm 2 node đọc Sheets (`Doc_Raw_Chi_Phi_CDT` đọc `Raw_Chi_Phi_CDT` và `Doc_Locked_Numbers` đọc `Locked_Numbers`, sao chép đúng cấu trúc `Doc_Xuat_Tu_Dong`: `typeVersion 4.7`, `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 5000`, `onError: "continueRegularOutput"`, credential `GSheets_TTQT`) nối chuỗi `Doc_Xuat_Tu_Dong` → `Doc_Raw_Chi_Phi_CDT` → `Doc_Locked_Numbers` → `Lap_File_Luu`.
   - Chạy `npm run ban-do` để tự sinh lại `docs/ban_do_node.md` và `docs/muc_luc_ham.md`.

3. Mở rộng `test/thu_luu_tru.js`:
   - Giữ đủ mọi ca cũ (chỉ cập nhật assertion `wb.SheetNames.join()` sang `'Thong_Tin,Doi_Chieu,Loi_Gap,Phat_Hien,Truy_Vet'`).
   - Thêm ca thử mới (dữ liệu tự dựng ẩn danh): (a) Excel chèn 1 dòng giữa bảng 10 dòng không làm lệch dòng sau & gom `thêm (dòng)`/`bỏ (dòng)`; (b) sheet `Thong_Tin_Chung` khớp theo khóa cột B; (c) `SW-KT` sửa lố qua 2 vòng trên cả Excel (`AI_Sua`) và Word (`TTQT_AI_SUA` kèm chèn đoạn phía trên để kiểm khớp vế trái `P<n>`); (d) lọc nhiễu `[CẦN BỔ SUNG]`/`[ĐIỀN TAY]`/`[CẦN KIỂM TRA]` sang `dien_cho_trong`; (e) bản QĐ là `%PDF-1.7` ra `pdf_da_ky`; (f) sheet `Truy_Vet` chứa đủ `META`, `AI_SUA`, `LOCKED`, `RAW_CP`, `PHAN_BO`.

4. Ranh giới cấm: KHÔNG chạm file của Phiên C2 (`scripts/hoc_ket_qua.js`, `lenh/`, `.gitignore`), KHÔNG sửa `Kiem_Danh_Muc.js`, `Xac_Nhan_Lan.js`, `giao_dien/`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/README.md`. Không publish n8n, không merge `main`.

5. Kiểm & bàn giao: Chạy `node test/thu_luu_tru.js` và `npm run kiem` đạt 100%, commit + push nhánh `codex/tu-hoc-goi-1`, rồi báo cáo đủ 4 mục: (1) nhánh & mã commit; (2) danh sách file sửa & cải tiến thêm; (3) kết quả test thực tế; (4) lưu ý cho Antigravity khi gộp.
```

### Prompt Phiên Codex 2 — Script 0-token `hoc_ket_qua.js` & Lệnh `/hoc-ket-qua` (`B4` + `B5`)

```text
Đọc AGENTS.md, lenh/xu-ly-loi.md (tham khảo chuẩn viết lệnh TTQT) và docs/ke_hoach/tu_hoc_ket_qua.md (mục Phân vai Phiên C2, Hợp đồng 1–4 và đặc tả B4–B5).
Tạo nhánh `codex/tu-hoc-goi-2` từ `main` và thực hiện trọn Gói Codex 2 (`B4` + `B5`) theo đúng ranh giới file:

1. Cập nhật `.gitignore`:
   - Thêm `.tam_hoc/` để chắc chắn không bao giờ commit dữ liệu hồ sơ thật tải về để nghiên cứu.

2. Viết script 0-token `scripts/hoc_ket_qua.js` (B4, đúng Hợp đồng 4):
   - Chỉ dùng thư viện chuẩn Node (`fs`, `path`, `crypto`) và `xlsx` đã có trong `package.json` (KHÔNG gọi Gemini API, KHÔNG phụ thuộc thư viện ngoài mới).
   - Hỗ trợ 2 chế độ CLI (và export các hàm chính để `test/thu_hoc_ket_qua.js` kiểm trực tiếp):
     + **Chế độ A:** `--thu-muc <dir>` đọc mọi `DoiChieu_*.xlsx` trong `<dir>` (tương thích cả file 8 cột cũ chưa có `Truy_Vet` lẫn file 10 cột + `Truy_Vet` mới theo Hợp đồng 2).
     + **Chế độ B:** `--ma <DOSSIER_ID>` kèm các cặp tùy chọn `--ht-pl/--hc-pl`, `--ht-bc/--hc-bc`, `--ht-qd/--hc-qd` — nạp và chạy TRỰC TIẾP `nodes/WF-LT/Doi_Chieu.js` qua sandbox (như `test/thu_luu_tru.js`, KHÔNG chép lại logic `Doi_Chieu.js`) ở chế độ chỉ đọc; đồng thời nhận được cả trường mới (`nguon_sai`, `ban_goc_wfc`, `_ai_sua`) khi gộp với Phiên C1 lẫn đầu ra cũ của `Doi_Chieu.js` trên `main` hiện tại!
   - Gom cụm mẫu lặp lại trên nhiều hồ sơ: chuẩn hóa dấu vân tay cụm = `loai | ten_sheet_hoac_muc | kieu | nguon_sai | mau_chu_bo_so` (bỏ mã hồ sơ, số tiền, ngày tháng, ID dài, link; giống tinh thần `WF-E/Gom_Loi.js`), xếp hạng ưu tiên: `sửa số` → `sw_kt_sua_lo` → `thêm (dòng)`/`bỏ (dòng)` → `sửa chữ`. Gắn gợi ý tầng nghi ngờ (`WF-0/SW-File`, `WF-B`, `WF-C`, `SW-KT`, `Mẫu biểu`).
   - Tính đủ 5 KPI theo từng hồ sơ và tổng hợp toàn đợt: (1) tỷ lệ khớp số ban đầu (nếu có tổng số ô/đoạn từ `Thong_Tin`/`Truy_Vet` hoặc đếm từ diff, ghi rõ khi chưa đủ mẫu số); (2) số chỗ `sửa số` theo PL/BC/QD; (3) số chỗ `sửa chữ` thực chất (loại trừ `dien_cho_trong`); (4) số chỗ & tỷ lệ `sw_kt_sua_lo` (trên tổng dòng `AI_Sua` `Đã sửa` nếu có); (5) số chỗ `dien_cho_trong` & `pdf_da_ky`.
   - Bộ lọc che dữ liệu nhạy cảm: che API key (`AIza...`), bearer/token, email, URL dài; cắt trích đoạn ví dụ gọn.
   - In ra `stdout` báo cáo tiếng Việt **luôn <= 40 dòng** (đúng `context-hygiene`), và ghi file JSON chi tiết khi có `--out <file>` (tự tạo thư mục cha nếu chưa có).

3. Viết bộ thử `test/thu_hoc_ket_qua.js` (tự động chạy trong `npm run kiem`):
   - Dùng 100% dữ liệu tự dựng ẩn danh (không tên dự án thật, không mã hồ sơ thật).
   - Kiểm đủ các ca:
     (a) Chế độ A đọc 3 file `DoiChieu_*.xlsx` (2 file chuẩn mới 10 cột + 5 sheet có `Truy_Vet`, 1 file bản cũ 8 cột + 4 sheet) → kiểm gom cụm lỗi lặp xuất hiện ở >= 2 hồ sơ xếp lên đầu, tách đúng `sw_kt_sua_lo`, loại `dien_cho_trong` khỏi `sửa chữ`, tính đúng KPI.
     (b) Chế độ B gọi trực tiếp `nodes/WF-LT/Doi_Chieu.js` trên cặp `.xlsx`/`.docx` tự dựng → không sửa file gốc, sinh đủ báo cáo.
     (c) Kiểm che email/API key/token trong cả stdout và file JSON `--out`.
     (d) Kiểm số dòng `stdout` <= 40 dòng ngay cả khi đầu vào có 50 cụm khác nhau.

4. Tạo lệnh quy trình `lenh/hoc-ket-qua.md` (B5) & đồng bộ:
   - Có frontmatter YAML hợp lệ (`description:`, `argument-hint:`), dùng `{{DOI_SO}}` giống `lenh/xu-ly-loi.md`.
   - Quy trình 7 bước rõ ràng cho mọi agent (Antigravity, Claude Code, Codex):
     0. Đọc sổ điều phối `docs/ke_hoach/README.md` và tạo kế hoạch đợt học `docs/ke_hoach/hoc_ket_qua_<yyyymmdd>.md` (nếu đợt sửa nhiều bước).
     1. Thu thập dữ liệu chỉ đọc vào `.tam_hoc/` (Chế độ A: đọc tab `Danh_Muc` & `Nhat_Ky_Hoc` trên `Danh_Muc_Luu_Tru` bằng `gsheets`, tải `DoiChieu_*.xlsx` chưa học từ `Luu_Tru` bằng `gdrive`; Chế độ B: tải cặp file chỉ định cho 1 hồ sơ `TEST-…` mà không xóa gì).
     2. Chạy `node scripts/hoc_ket_qua.js ... --out .tam_hoc/bao_cao.json` (0 token) để lấy báo cáo <= 40 dòng và cụm mẫu lặp.
     3. Kiểm tra chống học lỗi cũ (anti-stale): so `ngay_xuat_ht` với `git log` / code `HEAD` hiện tại để loại lỗi đã sửa ở bản mới; tra cứu đúng khoảng dòng node qua `node scripts/tra.js`, `docs/ban_do_node.md`, `docs/muc_luc_ham.md` (KHÔNG đọc `workflows/*.json`).
     4. Phân loại mọi cụm vào 4 rổ: Rổ A (lỗi kỹ thuật/code/prompt/`SW-KT` sửa lố — ưu tiên sửa ngay từ >= 1 hồ sơ nếu có bằng chứng lỗi code), Rổ B (quy tắc nghiệp vụ mới/mâu thuẫn quy tắc cũ — cần người dùng quyết theo Nguyên tắc số 1, ưu tiên khi >= 2 hồ sơ), Rổ C (đặc thù 1 dự án/CĐT bổ sung ngoài hồ sơ → `bo_qua_dac_thu`), Rổ D (văn phong cá nhân → ghi nhận cho Giai đoạn 2, chưa sửa repo).
     5. Lập MỘT báo cáo đề xuất (kèm bảng 5 KPI, bảng cụm theo 4 rổ, đề xuất sửa tổng quát ẩn danh, ca thử hồi quy sẽ thêm) rồi DỪNG CHỜ NGƯỜI DÙNG DUYỆT.
     6. Sau khi duyệt: áp sửa 1 lượt theo `/sua-node` + `/them-quy-tac`, thêm ca thử ẩn danh, chạy `npm run kiem`, cập nhật `docs/thiet_ke_quy_trinh.md` + 1 dòng Nhật ký mục 8, commit; KHÔNG tự publish n8n live (hỏi riêng), KHÔNG chạy hồ sơ thật.
     7. Hỏi người dùng rồi cập nhật trạng thái (`da_hoc`/`bo_qua_dac_thu`, `kpi_json`, `commit_sua`, `ma_viec`) vào tab `Nhat_Ky_Hoc` trên `Danh_Muc_Luu_Tru`, xóa `.tam_hoc/` nếu không cần giữ, ghi dòng `Phiên làm việc` vào sổ điều phối.
   - Chạy `npm run dong-bo-lenh` để sinh đồng bộ `.claude/commands/hoc-ket-qua.md`, `.agents/workflows/hoc-ket-qua.md`, `.agents/skills/hoc-ket-qua/SKILL.md`.

5. Ranh giới cấm: KHÔNG chạm file của Phiên C1 (`nodes/`, `workflows/`, `docs/ban_do_node.md`, `docs/muc_luc_ham.md`, `test/thu_luu_tru.js`), KHÔNG chạm `giao_dien/`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/README.md`. Không merge `main`.

6. Kiểm & bàn giao: Chạy `node test/thu_hoc_ket_qua.js` và `npm run kiem` đạt 100%, commit + push nhánh `codex/tu-hoc-goi-2`, rồi báo cáo đủ 4 mục: (1) nhánh & mã commit; (2) danh sách file sửa & cải tiến thêm; (3) kết quả test thực tế; (4) lưu ý cho Antigravity khi gộp.
```

## Đặc tả kỹ thuật & Checklist rà soát tổng hợp cho Antigravity (`B3`, `B6`, `B7`, `B8`)

### Phiên A1 — B3: Hạ tầng `Nhat_Ky_Hoc` trên Google Sheets (chạy độc lập, song song được với C1/C2)
- Dùng `gsheets` CLI kiểm tra file `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`):
  - Xác nhận tab `Danh_Muc` hiện có giữ nguyên 100% (không đổi tên/thêm cột để bảo vệ `WF-LT/Kiem_Danh_Muc`).
  - Tạo tab mới `Nhat_Ky_Hoc` với đúng 11 cột tiêu đề theo Hợp đồng 3 (`ma_luu`, `dossier_id`, `lan`, `ngay_luu`, `ngay_xuat_ht`, `kpi_json`, `trang_thai_hoc`, `ngay_hoc`, `ma_viec`, `commit_sua`, `ghi_chu`).
  - Ghi thử 1 dòng mẫu `TEST-HOC-CHECK`, đọc lại xác minh rồi xóa sạch dòng mẫu.
- Khảo sát read-only thư mục `Ket_Qua` (`18phy64rnB7rqAcXu5umeXv9Q5ctR1FdM`) và `A- QUYẾT TOÁN` (`1IrY50WPKC2x3cYfow7ZXozNDCMlgIdHc`) để ghi nhận cặp file phù hợp cho bước chạy thử Chế độ B (`B6`).

### Phiên A2 — B6 + B7: Tổng hợp, Rà soát 10 tiêu chí, Thử nghiệm thực tế & PR `main`
**Checklist rà soát tổng hợp bắt buộc của Antigravity (khi nhận 2 nhánh Codex C1 + C2):**
1. Tạo nhánh `feat/tu-hoc-ket-qua` từ `main`; gộp `codex/tu-hoc-goi-1` và `codex/tu-hoc-goi-2`; xác minh 0 xung đột file.
2. Kiểm chứng **10 tiêu chí bắt buộc**:
   - (1) Khối `// <ooxml> ... // </ooxml>` trong `WF-LT/Doi_Chieu.js` giống hệt `SW-KT/Doc_File.js` (`kiem_cau_truc.js` xanh).
   - (2) `soXlsxDong` xử lý sạch chèn/xóa dòng ở PL01–PL04, `Thong_Tin_Chung` khớp theo cột B, giữ tương thích ngược khi không chèn dòng.
   - (3) Bắt chính xác `sw_kt_sua_lo` trước khi cắt 2.000 ký tự trên cả Excel (`AI_Sua`) và Word (`TTQT_AI_SUA`, vế trái `P<n>`, nhiều vòng lấy bản gốc vòng đầu).
   - (4) Lọc sạch chỗ chờ `[CẦN BỔ SUNG]`/`[ĐIỀN TAY]`/`[CẦN KIỂM TRA]` sang `dien_cho_trong`; bản chốt PDF ra `pdf_da_ky`.
   - (5) `Lap_File_Luu.js` xuất đủ 5 sheet (kèm `Truy_Vet` gọn, không lưu `Exact_Store`), đọc an toàn `Doc_Raw_Chi_Phi_CDT`/`Doc_Locked_Numbers`, không đụng `Kiem_Danh_Muc`.
   - (6) `scripts/hoc_ket_qua.js` chạy liên thông trực tiếp với `Doi_Chieu.js` mới từ C1 ở cả Chế độ A và Chế độ B, 0 gọi Gemini, che sạch dữ liệu nhạy cảm, `stdout <= 40 dòng`.
   - (7) `lenh/hoc-ket-qua.md` đồng bộ đúng 3 nơi (`.claude/commands`, `.agents/workflows`, `.agents/skills`), có đủ bước chống stale (`HEAD`) và cổng dừng chờ duyệt.
   - (8) Không có điều kiện hard-code hồ sơ cụ thể ở bất kỳ file nào; `.gitignore` có `.tam_hoc/`.
   - (9) Không chạm bất kỳ file nào của `giao_dien/`, `WF-B`, `WF-C`, `WF-W` (tránh đụng `ui_ux_than_thien`).
   - (10) `npm run kiem` và `node test/kiem_so.js` xanh 100%.
   *(Mọi thiếu sót hoặc lệch nhỏ giữa C1 và C2, Antigravity tự sửa dứt điểm trên `feat/tu-hoc-ket-qua`.)*
3. **B6 (Thử nghiệm thực tế Chế độ B — chỉ đọc):** Tải tạm 1 cặp file bản hệ thống + bản hoàn chỉnh (từ hồ sơ `TEST-…` hoặc bộ mẫu `A- QUYẾT TOÁN`) vào `.tam_hoc/`, chạy `node scripts/hoc_ket_qua.js --ma ...`, đánh giá chất lượng gom cụm, lọc nhiễu và 5 KPI; xác nhận `git status` không có bất kỳ file thật nào trong `.tam_hoc/` lọt vào Git, sau đó dọn `.tam_hoc/`.
4. **B7 (Đồng bộ bản nháp n8n + Tài liệu + PR):**
   - So `updatedAt` của `WF-LT_Luu_Tru` (`viVwayrH5AaEVMsJ`) trên n8n với kho; cập nhật bản nháp trên n8n (dùng MCP `update_workflow`, **KHÔNG publish**); chạy `test_workflow` pinData nhỏ xác nhận luồng 5 sheet chạy sạch.
   - Cập nhật `docs/thiet_ke_quy_trinh.md` (mục 2 bảng thành phần `Danh_Muc_Luu_Tru`/`Nhat_Ky_Hoc`, mục 4 `WF-LT` & lệnh `/hoc-ket-qua`, thêm 1 dòng Nhật ký mục 8 — chuyển dòng cũ nhất sang `docs/nhat_ky.md` nếu > 10 dòng), `docs/huong_dan_van_hanh.md` (hướng dẫn dùng `/hoc-ket-qua`), `docs/ke_hoach/tu_hoc_ket_qua.md`, `docs/ke_hoach/README.md`.
   - Chạy lại `npm run kiem` + `node test/kiem_so.js`, mở PR `feat/tu-hoc-ket-qua` → `main`, chờ CI xanh.
   - **DỪNG TẠI CỔNG DUYỆT:** Báo cáo kết quả rà soát & thử nghiệm thực tế, chờ người dùng duyệt trước khi sang `B8`.

### Phiên A3 — B8 (Merge `main` & Quyết định publish `WF-LT`, chờ người dùng)
- Merge PR `feat/tu-hoc-ket-qua` vào `main` sau khi người dùng duyệt.
- Chỉ publish `WF-LT` khi người dùng xác nhận bật cùng bước nghiệm thu `luu_tru_du_lieu` B3.

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B0 | Khảo sát kho, 4 vòng tự phản biện, chốt Q1A/Q2A/Q3A/Q4B/Q5 và lập kế hoạch 50/50 Codex ↔ Antigravity kèm hợp đồng giao diện v1 & prompt giao việc | — | xong | Antigravity | 25/12/2026 | cùng commit | `node test/kiem_so.js`, `node test/kiem_cau_truc.js` | Phiên P0 hoàn tất; sẵn sàng mở đồng thời Phiên C1, C2 và A1 |
| B1 | Phiên Codex 1 (phần 1): nâng cấp `nodes/WF-LT/Doi_Chieu.js` dưới `// </ooxml>` (`soXlsxDong`, bắt `sw_kt_sua_lo` 1–2 vòng, lọc `dien_cho_trong`, nhận diện `pdf_da_ky`) | B0 | xong | Codex (C1) + Antigravity (rà soát) | 25/12/2026 | 3d1d894 | `node test/thu_luu_tru.js` (38/38 ca), `npm run kiem` | Antigravity bổ sung `_tong_so_o_so` và chống đổ oan `sw_kt_sua_lo` khi chỉ sửa số ở cùng commit tổng hợp |
| B2 | Phiên Codex 1 (phần 2): nâng cấp `nodes/WF-LT/Lap_File_Luu.js` (10 cột `Doi_Chieu`, sheet 5 `Truy_Vet`), chèn `Doc_Raw_Chi_Phi_CDT` + `Doc_Locked_Numbers` vào `workflows/WF-LT_Luu_Tru.json`, `npm run ban-do`, mở rộng `test/thu_luu_tru.js` | B1 | xong | Codex (C1) + Antigravity (rà soát) | 25/12/2026 | 3d1d894 | `node test/thu_luu_tru.js`, `npm run kiem` | Antigravity bổ sung `tong_so_o_so` trong `Thong_Tin` & `Truy_Vet` `META` |
| B3 | Phiên Antigravity 1: tạo tab `Nhat_Ky_Hoc` (11 cột theo Hợp đồng 3) trong `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`), khảo sát cặp file mẫu chỉ đọc cho B6 | B0 | xong | Antigravity | 25/12/2026 | 69fb09b | `gsheets` tạo tab `sheetId=1094924814`, ghi/đọc/xóa sạch dòng `TEST-HOC-CHECK`, xác nhận `Danh_Muc` giữ nguyên 6 cột | Cặp thử B6 sẵn sàng (đủ `.xlsx`/`.docx`/`.docx`): `TEST-DS08` trong `Ket_Qua` ↔ bộ chốt `Ho_So_Mau/Nhom_C` (`1dabmLN6kBUDrTOqkH_-90Cnq1n-qU4cS`) |
| B4 | Phiên Codex 2 (phần 1): viết script 0-token `scripts/hoc_ket_qua.js` (Chế độ A & B, gom cụm mẫu, 5 KPI, che nhạy cảm, stdout <= 40 dòng) + `.gitignore` (`.tam_hoc/`) + `test/thu_hoc_ket_qua.js` | B0 | xong | Codex (C2) + Antigravity (rà soát) | 25/12/2026 | c0da32a | `node test/thu_hoc_ket_qua.js`, `npm run kiem` | Antigravity nối `tong_so_o_so` Chế độ B, nhãn `Đoạn Word` & tách cụm `(ô số cột X)` |
| B5 | Phiên Codex 2 (phần 2): tạo lệnh chuẩn `lenh/hoc-ket-qua.md` (quy trình 7 bước, 4 rổ, anti-stale `HEAD`, cổng duyệt) và đồng bộ 3 đích bằng `npm run dong-bo-lenh` | B4 | xong | Codex (C2) | 25/12/2026 | c0da32a | `npm run dong-bo-lenh`, `npm run kiem` | Dùng chung Antigravity/Claude/Codex |
| B6 | Phiên Antigravity 2 (phần 1): gộp `codex/tu-hoc-goi-1` + `codex/tu-hoc-goi-2` vào `feat/tu-hoc-ket-qua`, rà soát đủ 10 tiêu chí, sửa nốt lệch hợp đồng, chạy thử thực tế Chế độ B (chỉ đọc) trên 1 bộ mẫu | B2, B3, B5 | xong | Antigravity | 25/12/2026 | cùng commit | `npm run kiem` (31/31 bộ), Chế độ B `TEST-DS08` ↔ `Ho_So_Mau/Nhom_C`: khớp số `92,71%`, `SW-KT` lố `2/4`, điền trống `7`, `stdout` 40 dòng, dọn sạch `.tam_hoc/` | Sửa 3 điểm rà soát liên thông C1↔C2; 0 file dữ liệu thật lọt Git |
| B7 | Phiên Antigravity 2 (phần 2): đồng bộ bản nháp `WF-LT` trên n8n (`test_workflow` pinData, chưa publish), cập nhật `docs/thiet_ke_quy_trinh.md`, `docs/huong_dan_van_hanh.md`, Nhật ký mục 8, mở PR `feat/tu-hoc-ket-qua` → `main` | B6 | xong | Antigravity | 25/12/2026 | cùng commit | `WF-LT` draft `742efa8b` (`active=false`, 72 node), `test_workflow` pinData `exec 18860` success, `npm run kiem` 31/31 đạt | Đã mở PR vào `main`, dừng tại cổng duyệt người dùng trước B8 |
| B8 | Phiên Antigravity 3: merge PR `feat/tu-hoc-ket-qua` vào `main` sau khi duyệt; chỉ publish `WF-LT` khi người dùng chốt thử/bật cùng `luu_tru_du_lieu` | B7 | xong | Antigravity | 25/12/2026 | 3eeb098 | PR #13 merged (`3eeb098`); `WF-LT` `active=true` (`742efa8b`, 3/3 trigger active) | Đã merge PR #13 và publish `WF-LT` live (`https://n8n.lehuyntkh.asia/form/f5baad69-0953-4bb0-be75-ae7368b34b9a`) |
| B9 | **(Giai đoạn 2 — Tầng 2 theo Q3A, tách đợt sau):** Hồ sơ văn phong cá nhân opt-in (`Phong_Cach` <= 2.000 ký tự/người, nạp `SW-KT` trong giới hạn tường lửa `Ap_Sua.js` 19/12/2026) | B8 | bỏ | Antigravity | 25/12/2026 | không cần | — | Tách thành kế hoạch riêng khi mở Giai đoạn 2 theo Q3A |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity | B8–B9 | Xác nhận PR #13 đã merge (`3eeb098`), publish `WF-LT_Luu_Tru` live (`viVwayrH5AaEVMsJ`, `742efa8b`, 3/3 trigger active), dời Giai đoạn 2 (`B9`) sang kế hoạch riêng khi có nhu cầu và đóng `tu_hoc_ket_qua`. Nhánh `chore/hoan-tat-ton-dong-publish-wflt`. | `npm run kiem` đạt 31/31; `WF-LT` `active=true`, `activeVersionId === versionId` | — | — | Đã đóng (chạy thử `TEST-…` qua form `WF-LT` theo dõi ở `luu_tru_du_lieu` B3) |
| 25/12/2026 13:40 | Antigravity (Coordinator) | B6–B7 (Phiên A2) | Tạo nhánh `feat/tu-hoc-ket-qua` từ `main` (`69fb09b`), gộp sạch `codex/tu-hoc-goi-1` (`3d1d894`) & `codex/tu-hoc-goi-2` (`c0da32a`) với 0 xung đột. Rà soát 10 tiêu chí và tự sửa 3 điểm liên thông: (1) nối mẫu số `_tong_so_o_so` xuyên suốt `Doi_Chieu.js` → `Lap_File_Luu.js` → `hoc_ket_qua.js` để KPI khớp số hiện % thật thay `?`; (2) tinh chỉnh `sw_kt_sua_lo` không đổ oan khi `SW-KT` chỉ sửa chữ còn chuyên viên chỉ sửa số; (3) cải thiện nhãn `Đoạn Word` & `(ô số cột X)` trong `hoc_ket_qua.js`. Chạy thử Chế độ B chỉ đọc trên `TEST-DS08` ↔ `Ho_So_Mau/Nhom_C` (khớp số `92,71%`, `SW-KT` lố `2/4`, điền trống `7`, `stdout` 40 dòng) rồi dọn `.tam_hoc/`. Đồng bộ bản nháp `WF-LT` (`viVwayrH5AaEVMsJ`, `active=false`, `742efa8b`, 72 node) + `test_workflow` pinData `exec 18860` success. Cập nhật `thiet_ke_quy_trinh.md`, `nhat_ky.md`, `huong_dan_van_hanh.md`, sổ điều phối và mở PR vào `main`. | `npm run kiem` đạt 31/31 bộ; `test_workflow` `exec 18860` success; `git status` không lọt `.tam_hoc/` | `day-node` 401 khi dùng `N8N_API_KEY` proxy | Đã chạy với `N8N_API_KEY="$N8N_API_KEY_RAW"` khớp 100% | **Chờ người dùng duyệt B8:** (1) Merge PR `feat/tu-hoc-ket-qua` → `main`; (2) Xác nhận có giữ `WF-LT` ở trạng thái nháp (`active=false`) đến khi chạy thử `luu_tru_du_lieu` B3 hay publish luôn. |
| 25/12/2026 13:27 | Antigravity (Coordinator) | B3 (Phiên A1) | Nhánh `main` (`69fb09b`). Tạo tab `Nhat_Ky_Hoc` (`sheetId=1094924814`, 11 cột tiêu đề in đậm + đóng băng hàng 1 theo Hợp đồng 3) trong `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`), giữ nguyên tab `Danh_Muc` (`sheetId=0`, 6 cột); ghi thử dòng `TEST-HOC-CHECK`, đọc kiểm chứng rồi dọn sạch `A2:K2`. Khảo sát read-only `Ket_Qua` và `Ho_So_Mau/Nhom_C`, chốt cặp thử nghiệm Chế độ B `TEST-DS08` ↔ `Ho_So_Mau/Nhom_C`. | `gsheets` ghi/đọc/dọn đạt; `node test/kiem_so.js` & `node test/kiem_cau_truc.js` đạt | — | — | Đã chuyển sang Phiên A2. |
| 25/12/2026 13:18 | Antigravity (Coordinator + subagent `research` `flash`, 1/2) | B0 (Phiên P0) | Ghi nhận chốt Q1A/Q2A/Q3A/Q4B/Q5; khảo sát `WF-LT`, `thu_luu_tru.js`, `package.json`, `ban_do.js`; hoàn thiện sổ kế hoạch `docs/ke_hoach/tu_hoc_ket_qua.md` và cập nhật `docs/ke_hoach/README.md` (`38231bd`, trên nhánh `main`, chưa sửa code/workflow). | `node test/kiem_so.js` & `node test/kiem_cau_truc.js` đạt | — | — | Đã chuyển sang Phiên A1 (`B3`) và 2 phiên Codex (`C1`, `C2`). |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có; Giai đoạn 2 theo Q3A sẽ mở kế hoạch mới khi có nhu cầu)
