# Kế hoạch: Tự động hóa vòng tự học bộ 3 file hoàn chỉnh, đối chiếu Bộ nguyên tắc gốc và Hộp duyệt quy tắc trên giao diện quản trị

## Thông tin chung

- Mã việc: tu_hoc_tu_dong
- Mục tiêu: Nâng cấp vòng tự học từ chế độ chạy tay (trói với bước xóa dữ liệu `WF-LT` và lệnh chat `/hoc-ket-qua`) lên cơ chế tự động hóa tối đa: tự kích hoạt ngay khi có đủ bộ 3 file hoàn chỉnh (`PL + BC + QĐ`) mà không nhầm với các điểm dừng quy ước và không xóa dữ liệu; AI hậu trường tự đối chiếu với Bộ nguyên tắc đầu tiên đã đánh mã để chỉ trình quản trị bảng đề xuất tối giản 3 cột (`Quy tắc cũ | Quy tắc mới | Đề xuất: Thay thế / Cập nhật mới`) ngay trên tab Quản trị giao diện web; sau khi quản trị bấm Duyệt thì tự động lập nhánh, cập nhật tài liệu/code/test hồi quy và mở Pull Request chờ xác nhận gộp & publish.
- Phạm vi:
  - **Sẽ làm:**
    - Chuẩn hóa mục 1 `docs/thiet_ke_quy_trinh.md` (gắn mã `NT-01..NT-07`, `QT-01..QT-xx`) + sinh `docs/quy_tac_goc.json` + kiểm đồng bộ `scripts/kiem_quy_tac.js` (`npm run kiem`).
    - Bổ sung thuộc tính ẩn `TTQT_loai_file` (`PL` | `BC` | `QD`) cùng `TTQT_ma_ho_so` cho **cả 3 loại file** ở `WF-C/Soan_File.js` và `WF-C/Dung_Phu_Luc.js`.
    - Tạo 2 tab mới trong file Google Sheets `Danh_Muc_Luu_Tru` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`): `De_Xuat_Quy_Tac` và `Tu_Choi_Quy_Tac` (giữ nguyên `Danh_Muc` và `Nhat_Ky_Hoc`, không thêm tab vào `TTQT_BoNho`).
    - Nâng cấp `WF-H_Theo_Doi_Hoan_Chinh` phân biệt rõ Điểm dừng 1 (`PL` → `WF-C2`), Điểm dừng 2 (`PL + BC` → `WF-C3`), và Mốc đủ bộ 3 (`PL + BC + QĐ` gồm cả QĐ `.pdf` ký số theo Q3B → gọi `WF-Hoc_Tu_Dong`), chống chạy lặp bằng `bo3_key`.
    - Xây workflow mới `WF-Hoc_Tu_Dong` (chỉ đọc `TTQT_BoNho`, không xóa dữ liệu; tách lõi đối chiếu + lọc nhiễu + đối chiếu `quy_tac_goc.json` bằng `Gemini_TTQT_Free` trước; trình đề xuất ngay sau mỗi 1 bộ 3 file theo Q2B).
    - Nâng cấp `WF-LT_Luu_Tru` đồng bộ trạng thái `bo3_key` với `WF-Hoc_Tu_Dong` để không đối chiếu trùng khi chuyên viên lưu trữ & dọn dẹp.
    - Mở rộng `WF-W_Giao_Dien` + backend `giao_dien/may_chu/` + tab Quản trị `giao_dien/nguon/src/features/admin/` (Q1A) hiển thị Hộp duyệt đề xuất quy tắc 3 cột gọn nhẹ (ẩn chi tiết kỹ thuật vào mục mở rộng), ghi nhớ mẫu đã Từ chối.
    - Thiết lập đường ống tự động lập nhánh + cập nhật quy tắc/code/test + mở Pull Request sau khi quản trị bấm Duyệt (Q4A, chi tiết cơ chế kích hoạt chờ chốt Q5).
    - Kiểm thử hồi quy đầy đủ (`npm run kiem`, `node test/chay.js`, build & audit UI 4 viewport, thử `pinData` an toàn trên n8n), đóng gói `giao_dien` `2.3.0`.
  - **KHÔNG làm:**
    - Không bóc nội dung/OCR file QĐ bản `.pdf` đã ký trong đợt này (theo Q3B; `.pdf` chỉ làm tín hiệu đủ bộ 3 để học PL và BC).
    - Không để AI tự merge vào `main` hay tự publish workflow live trên n8n khi chưa có xác nhận người dùng.
    - Không lưu dữ liệu hồ sơ thật, tên dự án thật hay khóa bí mật lên GitHub (mọi đề xuất quy tắc và ca thử đều tổng quát/ẩn danh theo Nguyên tắc số 1).
    - Không sửa khối `// <ooxml> ... // </ooxml>` trong `Doi_Chieu.js` nếu không đồng bộ đồng thời các bản chép liên quan.
    - Không thêm tab vào `TTQT_BoNho`, không sửa cấu trúc tab `Danh_Muc` của `WF-LT`.
- Người yêu cầu: người dùng
- Ngày mở: 29/12/2026
- Trạng thái chung: đang mở
- Nhánh phát triển chính: `feat/tu-hoc-tu-dong` (tách từ `main`; Worker Antigravity thực hiện theo từng nhánh gói `ag/tu-hoc-b<x>` rồi bàn giao cho **Codex** điều phối gộp vào `feat/tu-hoc-tu-dong` và mở PR về `main`).

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 29/12/2026 | Q1 | **Q1A:** Hiển thị & bấm duyệt bảng đề xuất quy tắc 3 cột trực tiếp trên **tab Quản trị của giao diện web TTQT** (`giao_dien/nguon/src/features/admin/`). Sổ gốc kỹ thuật lưu ở tab `De_Xuat_Quy_Tac` + `Tu_Choi_Quy_Tac` trong `Danh_Muc_Luu_Tru` (không làm phình `TTQT_BoNho`), giao diện web đọc/ghi qua `WF-W` kèm bộ đệm ngắn tránh giới hạn `429`. | "Q1A" |
| 29/12/2026 | Q2 | **Q2B:** Trình đề xuất ngay sau **mỗi 1 bộ 3 file hoàn chỉnh** (không chờ đủ 2 hồ sơ) để quản trị chủ động lọc; mỗi thẻ ghi rõ số hồ sơ đã gặp và số lần lặp. | "Q2B" |
| 29/12/2026 | Q3 | **Q3B:** Chỉ đối chiếu nội dung Quyết định `.docx`; Quyết định bản `.pdf` đã ký vẫn được nhận diện là mảnh thứ 3 của bộ 3 file để kích hoạt tự học cho PL & BC nhưng chưa bóc nội dung PDF trong đợt này. | "Q3B" |
| 29/12/2026 | Q4 | **Q4A:** Sau khi quản trị bấm **Duyệt** một quy tắc mới trên web, hệ thống/AI tự động lập nhánh, cập nhật `docs/thiet_ke_quy_trinh.md` (+ `docs/quy_tac_goc.json`), sửa code/test, chạy kiểm thử hồi quy và mở **Pull Request** chờ quản trị xác nhận gộp & publish n8n. | "Q4A" |
| 29/12/2026 | Q0-ROLE | **Phân vai Codex điều phối chính · Antigravity làm Worker:** Codex giữ vai trò điều phối chính (Lead Coordinator), chỉ thực hiện **review chéo 2 mô hình ở các bước trọng yếu (`★`)**; các bước thường quy (`○`) Antigravity trực tiếp kiểm thử nghiệm thu rồi bàn giao thẳng cho Codex. | "Codex là người điều phối chính, Antigravity sẽ đóng vai trò worker; chỉ những bước quan trọng mới cần review chéo giữa 2 mô hình, không thì Antigravity sẽ trực tiếp kiểm thử và bàn giao cho Codex" |

## Điểm rẽ nhánh chờ người dùng chốt (trước khi chạy B1)

Cần người dùng xác nhận 2 điểm rẽ nhánh nhỏ sau trước khi **Codex** phát lệnh chạy các bước triển khai (B1–B9):

1. **Q5 — Cơ chế kích hoạt tự động mở Pull Request sau khi bấm "Duyệt" trên web (cho Q4A):**
   - **Q5A (Khuyến nghị — không cần nạp API key AI riêng lên GitHub Secrets):** Khi quản trị bấm **Duyệt** trên web, `WF-W` ghi `trang_thai = da_duyet` và gọi webhook GitHub (`repository_dispatch`) tự tạo **PR khung + nhánh** (cập nhật sẵn `docs/quy_tac_goc.json` & mục 1 `docs/thiet_ke_quy_trinh.md`, gắn nhãn `duyet-quy-tac`) hoặc tạo GitHub Issue chờ xử lý; sau đó **Codex/Antigravity** nhận việc viết code + ca thử hồi quy + đẩy tiếp vào chính PR đó chờ quản trị gộp.
   - **Q5B (Tự động hóa 100% trên GitHub Actions):** Nạp khóa AI API + GitHub PAT vào GitHub Actions Secrets để ngay khi bấm **Duyệt**, GitHub Actions tự gọi AI viết code + chạy `npm run kiem` + mở PR hoàn chỉnh trong vài phút (phát sinh chi phí API riêng trên GitHub Actions).
2. **Q6 — Quy ước bộ 3 file với dự án nhóm A, B (thẩm quyền UBND tỉnh):**
   - **Q6A (Khuyến nghị — đồng nhất 100% yêu cầu ii):** Mọi nhóm dự án đều chỉ kích hoạt tự học khi có **đủ 3 file** trong `Hoàn chỉnh` (`PL + BC Phòng + QĐ STC` với nhóm C; `PL + BC Tổ thẩm tra + QĐ UBND` dạng `.docx`/`.pdf` với nhóm A, B).
   - **Q6B:** Riêng dự án nhóm A, B (vốn `WF-C3` không xuất QĐ STC) cho phép kích hoạt sớm khi có đủ **2 file** (`PL + BC Tổ thẩm tra`) nếu không lưu QĐ UBND trong `Hoàn chỉnh`.

## Phân vai Codex (Điều phối chính) ↔ Antigravity (Worker) & Cơ chế bàn giao liên agent

### Nguyên tắc điều phối dùng chung cho mọi agent (Codex, Antigravity, Claude)
1. **Đọc đầu mỗi phiên:** Đọc `docs/ke_hoach/README.md` + file này (`docs/ke_hoach/tu_hoc_tu_dong.md`), kiểm bảng **Các bước** và dòng mới nhất ở bảng **Phiên làm việc** để biết ngay bước đang mở và nhánh hiện hành.
2. **Vai trò Codex (Điều phối chính):**
   - Giữ quyền duyệt tiến độ, rà soát chéo **đúng 5 bước trọng yếu (`★`: B1, B2, B3, B4, B8)** và chủ trì tổng hợp phát hành **B9**.
   - Nếu review bước `★` phát hiện lỗi/lệch hợp đồng, trả yêu cầu sửa cụ thể cho Antigravity (tối đa 2 vòng; quá 2 vòng vẫn chưa đạt thì Codex trực tiếp xử lý và ghi rõ trong `Phiên làm việc`).
   - Với các bước thường quy (`○`: B5, B6, B7), chỉ kiểm tra báo cáo kiểm thử bàn giao & gộp nhánh vào `feat/tu-hoc-tu-dong` nếu đủ tiêu chí nghiệm thu, không cần đọc lại toàn bộ chi tiết code.
3. **Vai trò Antigravity (Worker):**
   - Thực thi trọn gói kỹ thuật cho từng bước được giao (ưu tiên chạy trên nhánh riêng `ag/tu-hoc-b<x>` tách từ `feat/tu-hoc-tu-dong`), tận dụng lợi thế có sẵn **n8n MCP**, **Google Sheets/Drive CLI (`gsheets`, `gdrive`)**, và **Playwright audit** trong VM.
   - Bắt buộc tự chạy đủ lệnh kiểm thử ở cột `Cách kiểm` trước khi đổi trạng thái bước và bàn giao.
   - Cuối mỗi phiên ghi đầy đủ 1 dòng vào bảng `Phiên làm việc` (nhánh/commit, kết quả kiểm thực tế, bằng chứng `exec`/test, việc giao lại tiếp theo).

### Bản đồ lộ trình & cổng kiểm duyệt

```text
[Xong]  B0 (Antigravity): Lập sổ kế hoạch, chốt Q1A/Q2B/Q3B/Q4A, push & gộp main
              │
              ▼  [CHỜ NGƯỜI DÙNG CHỐT Q5 & Q6]
┌─────────────┴──────────────────────────────┐
▼  (ĐỢT 1 — Nền tảng dữ liệu & Dấu loại file) │
B1 ★ [AG thực thi → Codex review]            B2 ★ [AG thực thi → Codex review]
Chuẩn hóa Bộ nguyên tắc (NT/QT + JSON)       Tab Sheets + gắn TTQT_loai_file ở WF-C
└─────────────┬──────────────────────────────┘
              ▼  (ĐỢT 2 — Phát hiện bộ 3 & Tự học ngầm)
B3 ★ [AG thực thi → Codex review]: Nâng cấp WF-H (điểm dừng 1/2 vs mốc đủ bộ 3)
              │
              ▼
B4 ★ [AG thực thi → Codex review]: Xây mới WF-Hoc_Tu_Dong (không xóa dữ liệu, 3 cột đề xuất)
              │
              ├──────────────────────────────┐
              ▼  (Các bước ○ chạy song song)  ▼
B5 ○ [AG tự kiểm → bàn giao Codex]           B6 ○ [AG tự kiểm → bàn giao Codex]
WF-LT tái sử dụng bo3_key                    WF-W + backend /api/quan-tri/de-xuat
                                             │
                                             ├──────────────────────────────┐
                                             ▼                              ▼
                              B7 ○ [AG tự kiểm UI → Codex]    B8 ★ [AG thực thi → Codex review]
                              Tab Quản trị Hộp duyệt 3 cột    Đường ống tự động tạo PR (Q4A/Q5)
                                             │                              │
                                             └──────────────┬───────────────┘
                                                            ▼
              B9 ★ [Codex chủ trì tổng hợp, kiểm thử cuối, mở PR → main]
                             │
                             ▼  [CỔNG DUYỆT NGƯỜI DÙNG: gộp main · publish n8n · cập nhật VM 2.3.0]
```

## Hợp đồng dữ liệu cứng (Interface Contracts v1)

### Hợp đồng 1 — Dấu ẩn OOXML trong 3 loại file xuất (`B2`, `B3`, `B4`, `B5`)
Trong `docProps/custom.xml` của **cả 3 loại file** do `WF-C` tạo (`WF-C/Dung_Phu_Luc.js` cho `.xlsx`, `WF-C/Soan_File.js` cho `.docx` BC và QĐ):
- `TTQT_ma_ho_so` = `<dossier_id>` *(gắn cho cả PL, BC và QĐ — bỏ quy ước cũ "QĐ không gắn dấu")*.
- `TTQT_loai_file` = `'PL'` | `'BC'` | `'QD'`.
- Tương thích ngược với file xuất trước bản `2.3.0` (chỉ có `TTQT_ma_ho_so`, chưa có `TTQT_loai_file`): `.xlsx` suy ra `'PL'`; `.docx` có `TTQT_ma_ho_so` suy ra `'BC'`; `.docx` không dấu nằm cùng thư mục BC và sửa sau mốc `WF-C3` suy ra `'QD'`.

### Hợp đồng 2 — Phân biệt Điểm dừng quy ước vs Mốc kích hoạt Tự học (`B3`)
`WF-H_Theo_Doi_Hoan_Chinh` quét các thư mục `Hoàn chỉnh` (luôn loại trừ `XUAT_FOLDER_ID` / `Ket_Qua`), chỉ xét file đã yên ≥ `HOAN_CHINH_CHO_PHUT` phút (mặc định 10) và có `modifiedTime` **sau** mốc xuất gần nhất tương ứng trong `Xuat_Tu_Dong`/`Ket_Qua`:
1. **Điểm dừng 1 (`PL` mới, chưa có `BC` mới sau mốc `WF-C2`):** gọi `WF-C2_Xuat_Bao_Cao`. **KHÔNG gọi `WF-Hoc_Tu_Dong`.**
2. **Điểm dừng 2 (`BC` mới có dấu `TTQT_loai_file=BC` hoặc legacy `.docx` có dấu `TTQT_ma_ho_so`, chưa có `QĐ` mới sau mốc `WF-C3`):** gọi `WF-C3_Xuat_Quyet_Dinh`. **KHÔNG gọi `WF-Hoc_Tu_Dong`.**
3. **Mốc kích hoạt Tự học (đủ bộ 3 `PL + BC + QĐ` cùng `dossier_id`):**
   - `PL`: `.xlsx` mang `TTQT_ma_ho_so = did` (`TTQT_loai_file = PL` hoặc legacy).
   - `BC`: `.docx` mang `TTQT_ma_ho_so = did` (`TTQT_loai_file = BC` hoặc legacy).
   - `QĐ`: `.docx` mang `TTQT_ma_ho_so = did` + `TTQT_loai_file = QD` **hoặc** (Q3B) file `.pdf` nằm cùng thư mục `Hoàn chỉnh` với `BC`/`PL`, sửa sau mốc `WF-C3`, tên khớp mẫu quyết định (`QĐ|QD|Quyet.*dinh|Quyết.*định`, không phân biệt hoa/thường) hoặc là `.pdf` duy nhất mới hơn mốc `WF-C3` trong thư mục đó.
   - Chữ ký chống lặp: `bo3_key = did + '|' + idPL + '@' + tPL + '|' + idBC + '@' + tBC + '|' + idQD + '@' + tQD`.
   - Nếu `bo3_key` đã ghi `da_hoc` / `dang_hoc` trong `Run_Log` (của `WF-H` / `WF-Hoc`) → bỏ qua. Nếu chuyên viên sửa lại 1 trong 3 file → `bo3_key` mới → gọi `WF-Hoc_Tu_Dong` với cờ `ghi_de = true`.
   - QĐ `.docx` có `TTQT_loai_file = QD` **không bao giờ** ghi lỗi `can_xem` trên `Run_Log` và **không bao giờ** kích hoạt lại `WF-C3`.

### Hợp đồng 3 — Bộ nguyên tắc gốc đánh mã (`B1`, `B4`, `B8`)
File `docs/quy_tac_goc.json` (sinh/kiểm đồng bộ 1-1 với mục 1 `docs/thiet_ke_quy_trinh.md` qua `scripts/kiem_quy_tac.js`):
```json
{
  "phien_ban": "2026-12-29",
  "nguyen_tac_bat_bien": [
    { "ma": "NT-01", "ten": "Code tính, Gemini đọc", "noi_dung": "..." }
  ],
  "quy_tac_nghiep_vu": [
    { "ma": "QT-01", "chu_de": "Tính lại", "noi_dung": "...", "ngay_chot": "28/11/2026" }
  ]
}
```

### Hợp đồng 4 — Hai tab mới trong Google Sheets `Danh_Muc_Luu_Tru` (`B2`, `B4`, `B6`)
1. Tab **`De_Xuat_Quy_Tac`** (15 cột cố định hàng 1):
   `de_xuat_id | ngay_tao | bo3_key | nhom_de_xuat | ma_quy_tac_cu | quy_tac_cu | quy_tac_moi | loai_de_xuat | cham_nguyen_tac | so_ho_so | danh_sach_ho_so | tom_tat_bang_chung | trang_thai | nguoi_quyet | ghi_chu_quyet`
   - `nhom_de_xuat`: `quy_tac` (thay đổi/bổ sung quy tắc) | `loi_thuc_thi` (phần mềm làm sai quy tắc cũ, không đổi quy tắc).
   - `loai_de_xuat`: `Thay thế` | `Cập nhật mới` | `Khắc phục đúng quy tắc cũ`.
   - `cham_nguyen_tac`: mã `NT-xx` nếu chạm nguyên tắc bất biến, rỗng nếu không.
   - `trang_thai`: `cho_duyet` | `da_duyet` | `da_tu_choi` | `da_mo_pr` | `da_ap_dung`.
   - `tom_tat_bang_chung`: JSON ẩn danh (đã che tên dự án, nhà thầu, số tiền thật, khóa/email) phục vụ nút "Xem bằng chứng" thu gọn trên giao diện quản trị.
2. Tab **`Tu_Choi_Quy_Tac`** (6 cột cố định hàng 1):
   `dau_van_tay | ma_quy_tac_cu | tom_tat_mau | ly_do_tu_choi | nguoi_tu_choi | ngay_tu_choi`
   - `WF-Hoc_Tu_Dong` kiểm tra `dau_van_tay` trước khi ghi `De_Xuat_Quy_Tac` để không gợi ý lại đề xuất quản trị đã bác.

### Hợp đồng 5 — API Quản trị web (`B6`, `B7`, `B8`)
Chỉ tài khoản vai trò `quan_tri` (`muc = 3` trong `giao_dien/may_chu/may_chu.js`):
- `GET /api/quan-tri/de-xuat?trang_thai=cho_duyet` → gọi `WF-W` hành động `ds_de_xuat` (có bộ đệm 60 giây, hỗ trợ `?moi=1`), trả `{ de_xuat: [...], dem: { cho_duyet, da_duyet, da_tu_choi, da_mo_pr } }`.
- `POST /api/quan-tri/de-xuat/quyet` với thân `{ de_xuat_id, quyet_dinh: 'duyet' | 'tu_choi', quy_tac_moi_sua?: string, ly_do?: string }` → gọi `WF-W` hành động `quyet_de_xuat` (ghi `De_Xuat_Quy_Tac`, nếu `tu_choi` thì ghi thêm `Tu_Choi_Quy_Tac`; nếu `duyet` thì kích hoạt luồng Q4A theo Q5) và ghi `kho.nhatKy`.

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …".

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B0 | Lập sổ kế hoạch chi tiết `tu_hoc_tu_dong.md` (chốt Q1A/Q2B/Q3B/Q4A, phân vai Codex điều phối / Antigravity worker, hợp đồng 1–5, ghi điểm rẽ nhánh Q5–Q6), cập nhật `docs/ke_hoach/README.md`, push & gộp `main` | — | xong | Antigravity | 29/12/2026 | cùng commit | `node test/kiem_so.js && npm run kiem` | Đã push lên `main` theo lệnh người dùng |
| B1 | ★ **[Review chéo]** Chuẩn hóa Bộ nguyên tắc gốc đánh mã (`NT-01..NT-07`, `QT-01..QT-xx`) ở mục 1 `docs/thiet_ke_quy_trinh.md`, sinh `docs/quy_tac_goc.json` và script kiểm đồng bộ `scripts/kiem_quy_tac.js` (móc vào `npm run kiem`) | B0, chốt Q5–Q6 | chờ người dùng | Antigravity → Codex review | — | — | `node scripts/kiem_quy_tac.js && npm run kiem` | Chờ chốt Q5–Q6 trước khi khởi chạy |
| B2 | ★ **[Review chéo]** Tạo 2 tab `De_Xuat_Quy_Tac`, `Tu_Choi_Quy_Tac` trên `Danh_Muc_Luu_Tru`; nâng cấp `WF-C/Soan_File.js` & `WF-C/Dung_Phu_Luc.js` gắn `TTQT_ma_ho_so` + `TTQT_loai_file` (`PL`/`BC`/`QD`) cho cả 3 loại file; thêm ca thử hồi quy | B0 | chưa làm | Antigravity → Codex review | — | — | `npm run kiem && node test/chay.js` + đọc thử `docProps/custom.xml` 3 file + kiểm 2 tab Sheets | Giữ tương thích ngược file cũ không có `TTQT_loai_file` |
| B3 | ★ **[Review chéo]** Nâng cấp `WF-H_Theo_Doi_Hoan_Chinh` (`Chon_File.js`, `Chia_Viec.js`, nhánh gọi `WF-Hoc_Tu_Dong`): nhận `TTQT_loai_file`, xóa lỗi giả `can_xem` với QĐ `.docx`, nhận diện QĐ `.pdf` ký số (Q3B), phân biệt Điểm dừng 1/2 vs Mốc đủ bộ 3 (`bo3_key`), mở rộng ca thử đơn vị `test/thu_hoan_chinh.js` | B2, chốt Q6 | chưa làm | Antigravity → Codex review | — | — | `node test/thu_hoan_chinh.js && npm run kiem` + `test_workflow` `pinData` trên `WF-H` | Cấm gọi lặp `WF-C2`/`WF-C3` khi đủ bộ 3 |
| B4 | ★ **[Review chéo]** Xây mới `WF-Hoc_Tu_Dong` (tách lõi đối chiếu không xóa dữ liệu khỏi `WF-LT`): lưu `DoiChieu_Tam_<ma>.xlsx` vào `Luu_Tru/_Hoc_Tam`, lọc nhiễu & lọc `Tu_Choi_Quy_Tac`, gọi `Gemini_TTQT_Free` (kèm nhánh dự phòng `Gemini_TTQT` theo chuẩn `kiem_cau_truc`) đối chiếu `quy_tac_goc.json`, ghi bảng đề xuất 3 cột vào `De_Xuat_Quy_Tac` (mỗi 1 bộ 3 trình ngay theo Q2B); tránh `429` Sheets; thêm `test/thu_hoc_tu_dong.js` | B1, B2, B3 | chưa làm | Antigravity → Codex review | — | — | `node test/thu_hoc_tu_dong.js && npm run kiem` + `test_workflow` `pinData` trên bản nháp `WF-Hoc_Tu_Dong` (chưa publish) | Không xóa bất kỳ dòng `TTQT_BoNho` hay file `Ho_So` nào |
| B5 | ○ **[AG tự kiểm → bàn giao Codex]** Nâng cấp `WF-LT_Luu_Tru` đồng bộ `bo3_key` với `WF-Hoc_Tu_Dong` và `Nhat_Ky_Hoc` (tái sử dụng dấu đã học, tránh ghi lặp khi lưu trữ & dọn dẹp), cập nhật `test/thu_luu_tru.js` | B2, B4 | chưa làm | Antigravity | — | — | `node test/thu_luu_tru.js && npm run kiem` | Bước thường quy, không cần review chéo |
| B6 | ○ **[AG tự kiểm → bàn giao Codex]** Mở rộng `WF-W_Giao_Dien` (`ds_de_xuat`, `quyet_de_xuat`) và backend `giao_dien/may_chu/` (`GET /api/quan-tri/de-xuat`, `POST /api/quan-tri/de-xuat/quyet`, bộ đệm 60s chống `429`, quyền `quan_tri`, ghi `Tu_Choi_Quy_Tac` khi từ chối); giữ nguyên khóa `Kiem_Khoa` trên n8n live | B2 | chưa làm | Antigravity | — | — | Kiểm thử API tự động + `npm run kiem` + `test_workflow` `pinData` `WF-W` | Ghi rõ trong `CHANGELOG.md` việc nhập lại/cập nhật `WF-W` |
| B7 | ○ **[AG tự kiểm → bàn giao Codex]** Dựng Hộp duyệt "Đề xuất cải tiến" ngay trên tab Quản trị web (`giao_dien/nguon/src/features/admin/`, Q1A): bảng 3 cột `Quy tắc cũ · Quy tắc mới · Đề xuất`, cờ cảnh báo đỏ khi chạm `NT-xx`, số hồ sơ gặp (Q2B), nút xem bằng chứng thu gọn, nhóm phụ `Lỗi thực thi`, 3 nút thao tác (`Duyệt`, `Sửa & Duyệt`, `Từ chối`); kiểm thử build + Playwright 4 viewport (`1440`, `1280`, `1000`, `390`) | B6 | chưa làm | Antigravity | — | — | `npx tsc --noEmit && npm run build && node dung.js` + `playwright_audit.py` 4 viewport | Ẩn toàn bộ KPI/tọa độ ô/tên node khỏi mặt chính |
| B8 | ★ **[Review chéo]** Xây đường ống tự động hóa sau nút **Duyệt** (Q4A theo phương án Q5): tự động tạo nhánh + cập nhật `docs/thiet_ke_quy_trinh.md` & `docs/quy_tac_goc.json` + kích hoạt sửa code/test hồi quy & mở Pull Request chờ xác nhận gộp; đồng bộ lệnh `/trien-khai-de-xuat` ở `lenh/`, `.claude/commands/`, `.agents/workflows/`, `.agents/skills/` | B1, B6, chốt Q5 | chưa làm | Antigravity → Codex review | — | — | Chạy thử dry-run với 1 đề xuất giả định `TEST-DX-01` → kiểm kiểm thử & kiểm bảo mật không lộ dữ liệu thật | Không tự merge `main`, không tự publish n8n |
| B9 | ★ **[Codex chủ trì chốt + Cổng duyệt]** Codex tổng hợp toàn bộ nhánh vào `feat/tu-hoc-tu-dong`, chạy toàn bộ bộ kiểm thử (`npm run kiem`, `node test/chay.js`, build `giao_dien` `2.3.0`), đồng bộ bản nháp `WF-C`/`WF-H`/`WF-Hoc`/`WF-W`/`WF-LT` lên n8n (chưa publish), cập nhật `docs/thiet_ke_quy_trinh.md` mục 8 + `CHANGELOG.md` + `docs/huong_dan_van_hanh.md`, mở PR về `main` chờ người dùng duyệt gộp, publish live & cập nhật VM | B1–B8 | chưa làm | Codex (chủ trì) + Antigravity (hỗ trợ n8n/VM) | — | — | `npm run kiem && node test/chay.js` + CI GitHub xanh 100% + chạy thử 1 bộ 3 file `TEST-…` | Chỉ gộp `main` và publish n8n sau khi người dùng đồng ý |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 29/12/2026 09:15 | Antigravity (Gemini) | B0 | Lập sổ kế hoạch chi tiết `docs/ke_hoach/tu_hoc_tu_dong.md` (chốt Q1A/Q2B/Q3B/Q4A, phân vai Codex điều phối chính ↔ Antigravity worker, 5 hợp đồng dữ liệu cứng, phân loại bước trọng yếu `★` cần review chéo vs bước thường quy `○` tự kiểm), cập nhật `docs/ke_hoach/README.md`, push lên `main` | `node test/kiem_so.js` (16/16 file kế hoạch: 0 lỗi) & `npm run kiem` (đạt 31/31 bộ, 16.6s) | — | — | Chờ người dùng chốt 2 điểm rẽ nhánh **Q5** (cơ chế tạo PR sau nút Duyệt) và **Q6** (nhóm A, B đủ 3 file hay 2 file). Sau khi chốt, **Codex** khởi tạo nhánh `feat/tu-hoc-tu-dong` và giao Antigravity làm song song **B1** + **B2**. |

## Đang dở, không được làm tiếp khi chưa hỏi

- Chưa có mã nguồn làm dở; **đang chờ người dùng chốt 2 điểm rẽ nhánh Q5 và Q6** (mục "Điểm rẽ nhánh chờ người dùng chốt" phía trên) trước khi Codex khởi động B1–B2.
