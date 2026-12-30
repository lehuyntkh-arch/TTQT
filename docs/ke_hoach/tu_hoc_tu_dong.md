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
    - Thiết lập đường ống tự động lập nhánh + cập nhật quy tắc/code/test + mở Pull Request sau khi quản trị bấm Duyệt (Q4A, kích hoạt theo Q5A).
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
| 29/12/2026 | Q5 | **Q5A:** Khi quản trị bấm **Duyệt** trên web, `WF-W` ghi `trang_thai = da_duyet` và kích hoạt GitHub (`repository_dispatch`) tự tạo **nhánh + PR khung** (cập nhật sẵn `docs/quy_tac_goc.json` và mục 1 `docs/thiet_ke_quy_trinh.md`, gắn nhãn `duyet-quy-tac`); sau đó **Codex/Antigravity** nhận việc viết code + ca thử hồi quy + đẩy tiếp vào chính PR đó chờ quản trị gộp (không nạp API key AI riêng lên GitHub Secrets). | "Q5A" |
| 29/12/2026 | Q6 | **Q6A:** Đồng nhất điều kiện đủ **bộ 3 file hoàn chỉnh** trong `Hoàn chỉnh` cho mọi nhóm dự án: nhóm C cần `PL + BC Phòng + QĐ STC`; nhóm A, B cần `PL + BC Tổ thẩm tra + QĐ UBND` (`.docx` hoặc `.pdf` ký số theo Q3B). | "Q6A" |
| 29/12/2026 | Q0-ROLE | **Phân vai Codex điều phối chính · Antigravity làm Worker:** Codex giữ vai trò điều phối chính (Lead Coordinator), chỉ thực hiện **review chéo 2 mô hình ở các bước trọng yếu (`★`)**; các bước thường quy (`○`) Antigravity trực tiếp kiểm thử nghiệm thu rồi bàn giao thẳng cho Codex. | "Codex là người điều phối chính, Antigravity sẽ đóng vai trò worker; chỉ những bước quan trọng mới cần review chéo giữa 2 mô hình, không thì Antigravity sẽ trực tiếp kiểm thử và bàn giao cho Codex" |

## Trạng thái sẵn sàng triển khai

- Đã chốt đủ **Q1A, Q2B, Q3B, Q4A, Q5A, Q6A** và phân vai **Q0-ROLE**. Không còn điểm rẽ nhánh nào chặn B1–B9.
- **Việc kế tiếp:** Antigravity nhận brief Đợt 1 bên dưới, tách hai nhánh từ `origin/feat/tu-hoc-tu-dong` rồi bàn giao cho Codex review. Nhánh tích hợp đã tạo từ `main` tại `6024965`.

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
[Xong]  B0 (Antigravity): Lập sổ kế hoạch, chốt đủ Q1A/Q2B/Q3B/Q4A/Q5A/Q6A, push & gộp main
              │
              ▼  [SẴN SÀNG — Codex tách nhánh feat/tu-hoc-tu-dong & khởi chạy Đợt 1]
┌─────────────┴──────────────────────────────┐
▼  (ĐỢT 1 — Nền tảng dữ liệu & Dấu loại file) │
B1 ★ [AG thực thi → Codex review]            B2 ★ [AG thực thi → Codex review]
Chuẩn hóa Bộ nguyên tắc (NT/QT + JSON)       Tab Sheets + gắn TTQT_loai_file ở WF-C
└─────────────┬──────────────────────────────┘
              ▼  (ĐỢT 2 — Phát hiện bộ 3 & Tự học ngầm)
B3 ★ [AG thực thi → Codex review]: Nâng cấp WF-H (điểm dừng 1/2 vs mốc đủ bộ 3, Q6A)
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
                              Tab Quản trị Hộp duyệt 3 cột    Đường ống tự động tạo PR khung (Q4A/Q5A)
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

## Đợt 1 — Prompt chuyển cho Antigravity

Sao chép toàn bộ khối dưới đây. Đây là lệnh thực thi B1/B2 và tiêu chí bàn giao.

```text
Bạn là Antigravity Worker của TTQT (lehuyntkh-arch/TTQT). Codex điều phối,
review chéo với mô hình Worker ở các bước ★. Thực hiện Đợt 1 gồm B1 và B2.
Đọc AGENTS.md, docs/ke_hoach/README.md và docs/ke_hoach/tu_hoc_tu_dong.md.
Fetch origin, đối chiếu HEAD với sổ, lấy origin/feat/tu-hoc-tu-dong làm nền.
Tách ag/tu-hoc-b1 và ag/tu-hoc-b2. Nếu đã có nhánh Worker tương ứng,
đọc tiến độ và tiếp tục nhánh đó. Giữ diff hai gói riêng để review độc lập.
Các quyết định Q1A–Q6A và phân vai Q0-ROLE đã chốt.

B1 — Chuẩn hóa Bộ nguyên tắc gốc. Gắn NT-01 đến NT-07 và mã QT ổn định
cho từng dòng nghiệp vụ ở mục 1 docs/thiet_ke_quy_trinh.md. Giữ nghĩa và
ngày chốt hiện hành. Sinh docs/quy_tac_goc.json theo Hợp đồng 3 từ mục 1.
Viết scripts/kiem_quy_tac.js để báo lệch theo mã. Runner hiện chỉ tự dò
test/kiem_*.js, nên móc checker vào qua test/kiem_quy_tac.js.
Nghiệm thu B1: sinh lại cho kết quả giống nhau, hai nguồn khớp một-một,
mã lặp, thiếu dòng và nội dung lệch đều bị bắt. Chạy node scripts/kiem_quy_tac.js
và npm run kiem. Dùng fixture hoặc bản tạm cho ca cố tình làm lệch.

B2 — Kiểm updatedAt của WF-C trên n8n với bản nguồn theo AGENTS.md.
Nếu lệch, so từng node và ghi phần cần đồng bộ trước khi sửa.
Gắn TTQT_ma_ho_so và TTQT_loai_file vào docProps/custom.xml bằng
Dung_Phu_Luc.js cho PL và Soan_File.js cho BC/QĐ.
Giữ thuộc tính cũ, PID duy nhất, xử lý cả mẫu chưa có custom.xml.
Tạo đúng hai tab trong Danh_Muc_Luu_Tru, theo đúng thứ tự cột của Hợp đồng 4.
Tạo lặp an toàn. Nếu tab đã có và header lệch, báo sai khác trước khi
ghi đè. Giữ Danh_Muc, Nhat_Ky_Hoc và TTQT_BoNho theo kế hoạch.
Nghiệm thu B2: đọc custom.xml từ ba file TEST xuất thực tế, xác nhận đúng
mã hồ sơ và PL/BC/QD, file mở được, gắn lại không tạo dấu/PID trùng.
Kiểm mẫu cũ, quan hệ và khai báo nội dung OOXML. Đọc lại header 15/6 cột
trên Sheets, ghi kết quả thử chạy lại. Chạy npm run kiem và node test/chay.js,
ghi rõ kết quả TEST-DS06. Nếu thiếu quyền truy cập, nêu chính xác bước
chưa thực hiện và bàn giao phần cục bộ đã kiểm. Triển khai WF-C live
cùng B3 sau khi được duyệt vì WF-H cũ chưa phân biệt loại file.

Bàn giao: commit tiếng Việt, push từng nhánh Worker lên origin. Trên mỗi
nhánh cập nhật dòng bước tương ứng và thêm dòng Phiên làm việc gồm nhánh,
commit, file:dòng, lệnh đã chạy và kết quả đạt/lỗi/bỏ qua, khác biệt
n8n/Sheets, điểm chưa chắc chắn và bước tiếp theo. Dùng fixture TEST và
bằng chứng đã ẩn danh. Gửi lại hai URL nhánh cùng SHA và kết quả kiểm
để Codex review rồi tích hợp vào nhánh feature. Để bước ở đang làm
và ghi chờ review nếu đã bàn giao. Chỉ thử workflow trên bản nháp với
pinData TEST khi cần. Chờ người dùng duyệt trước khi merge main, publish
n8n, chạy hồ sơ thật hoặc cấu hình triển khai.
```

## Tiếp quản và bàn giao

- Bắt đầu ở bảng **Các bước** và dòng **Phiên làm việc** mới nhất trong file này. Fetch nhánh tích hợp cùng nhánh Worker được ghi trong bàn giao trước khi sửa.
- Mỗi gói để lại trên GitHub nhánh và SHA, phạm vi thay đổi, đường dẫn/file:dòng, lệnh kiểm có kết quả thực tế, thao tác đã thực hiện trên n8n/Sheets, việc còn lại và điều kiện để chạy tiếp. Hồ sơ bàn giao chỉ gồm tài liệu, mã, fixture TEST và bằng chứng đã ẩn danh. Dữ liệu thật và khóa tiếp tục nằm trong hệ thống được cấp quyền.
- Với B1, B2, B3, B4 và B8, ghi rõ bằng chứng Worker và kết quả review của Codex theo vòng. Với B5–B7, Codex kiểm báo cáo bàn giao và điều kiện tích hợp. Ở B9 ghi kết quả tổng hợp và điểm duyệt còn mở.
- Giữ bước chưa thực thi ở trạng thái chưa làm. Khi bắt đầu đổi thành đang làm. Codex cập nhật kết quả sau review/tích hợp, đồng thời giữ dòng phiên làm việc của Worker để tra lại.

## B2 — Prompt sửa sau review vòng 1

```text
Tiếp tục lehuyntkh-arch/TTQT trên origin/ag/tu-hoc-b2 từ e906f4e.
Đọc dòng review Codex mới nhất trong sổ trên origin/feat/tu-hoc-tu-dong.
Sửa B2, giữ B1 và B3 ngoài phạm vi. Codex đã tái hiện mất thuộc tính cũ
ở Dung_Phu_Luc.js:1454 và Soan_File.js:2010. Mẫu hợp lệ có
<cp:Properties> và <cp:property pid="5" name="GiuNguyen"> với
<v:lpwstr>ok</v:lpwstr>, cp trỏ namespace custom-properties, v trỏ
docPropsVTypes. Sau gắn dấu, GiuNguyen bị xóa do nhánh giuLai = ''.

Giữ nguyên các thuộc tính và khai báo namespace sẵn có ở cả hai hàm,
thay đúng hai thuộc tính TTQT, duy trì PID duy nhất. Thêm fixture trên
cho cả XLSX và DOCX, kiểm gắn lại hai lần vẫn giữ GiuNguyen và đúng hai
dấu TTQT, xác minh namespace, rels và Content_Types.
Đồng bộ WF-C JSON và bản đồ node. Chạy node test/thu_dau_loai_file.js,
npm run kiem và node test/chay.js. Ghi bằng chứng, commit tiếng Việt và
push lên chính nhánh ag/tu-hoc-b2, trả SHA cho Codex review vòng 2.
Bằng chứng hai tab Sheets từ vòng 1 đã được lưu trong sổ. Chờ duyệt
riêng trước khi publish, gộp main hoặc chạy hồ sơ thật.
```

## Đợt 2 — Prompt B3 chuyển cho Antigravity

```text
Bạn là Antigravity Worker của lehuyntkh-arch/TTQT. Làm B3 trên
ag/tu-hoc-b3, tách từ origin/feat/tu-hoc-tu-dong đã tích hợp B2.
Đọc AGENTS.md, sổ điều phối, Hợp đồng 1–2 và Q3B/Q6A. So updatedAt
WF-H trên n8n với bản kho và ghi kết quả trước khi sửa.
Giữ phạm vi WF-H, bộ thử và tài liệu B3. B4 sẽ triển khai lõi tự học.

Phân biệt đúng PL, BC, QĐ theo dấu TTQT và các nhánh legacy đã duyệt.
Áp dụng đúng bộ C (BC Phòng, QĐ STC) và A/B (BC Tổ thẩm tra, QĐ UBND).
Chỉ ghép PDF QĐ bằng điều kiện Q3B và liên kết duy nhất theo Hợp đồng 2.
Không bóc nội dung PDF. Loại Ket_Qua, bảo toàn các mốc xuất, thời gian
yên và phân biệt PL → WF-C2, BC → WF-C3, đủ bộ → nhánh tự học. Giữ đủ
các file thành phần khi lần quét sau chỉ có một file đổi hoặc số file
vượt giới hạn một lượt. Không dùng trạng thái học để chặn luồng xuất cũ.

Chuẩn hóa payload bàn giao B4 gồm dossier_id, file ID và modifiedTime
của 3 thành phần, loại QĐ, bo3_key và ghi_de. Cùng bộ không gọi lặp,
đổi một thành phần tạo khóa mới. Thử hai lượt quét đồng thời. Ghi rõ
cách đặt trạng thái và thử lại khi thất bại. Trước khi B4 sẵn sàng,
kiểm nhánh tự học bằng stub/fixture TEST trên bản nháp và xác nhận
không ghi da_hoc giả hoặc làm mất một bộ đang chờ xử lý.

Nghiệm thu: test/thu_hoan_chinh.js bao phủ hai điểm dừng, bộ đủ 3 cho
C và A/B, QĐ DOCX không sinh can_xem, PDF mơ hồ không tự ghép, legacy,
trùng khóa, file cập nhật lại, nhiều hồ sơ và mốc thời gian. Chạy
node test/thu_hoan_chinh.js, npm run kiem, node test/chay.js và
test_workflow pinData TEST cho WF-H bản nháp. Ghi rõ ca nào chưa chạy
được và lý do. Đồng bộ node/workflow, cập nhật sổ rồi commit tiếng Việt,
push nhánh ag/tu-hoc-b3 và trả SHA để Codex review chéo. Giữ WF-C/WF-H
live chờ duyệt và phối hợp với B4 trước khi bật tự học.
```

## B3 — Prompt sửa sau review vòng 1

```text
Tiếp tục origin/ag/tu-hoc-b3 từ ecdbb39. Đọc AGENTS.md và dòng review
mới nhất trong docs/ke_hoach/tu_hoc_tu_dong.md trên nhánh tích hợp.
Giữ phạm vi B3, B4 chờ kết quả review này.

1. Sửa mốc xuất trong Chia_Viec.js. Xuat_Tu_Dong thật do
   nodes/WF-C1/Ket_Qua.js ghi trang_thai, luc_xong, file_phu_luc.
   Ca hiện tại giả lập loai:QD và thoi_diem. Đổi sang dòng thật dạng
   {dossier_id:'TEST-C',trang_thai:'xong',luc_xong:mocSauQD,
    file_phu_luc:'PL TEST'} trong fixture bộ C. Worker hiện vẫn trả HOC
   dù PL có modifiedTime trước luc_xong. Thêm ca không lấy mốc của
   lượt lỗi và ca đọc mốc BC/QĐ từ cấu trúc Run_Log WF-C2/WF-C3 thật.
   Với PDF và DOCX QĐ không dấu phải có mốc WF-C3 xác minh được.
2. Kiểm đúng cặp Q6A. Hiện docDau đọc tham_quyen nhưng không dùng để
   phân biệt, BC/QĐ chỉ mang loại chung, test A/B chỉ đổi tên giả lập.
   Xác minh cách liên kết vai trò từ thẩm quyền, kết quả xuất và metadata
   sẵn có. Thêm ca âm nhóm C có BC Tổ hoặc QĐ UBND, nhóm A/B có BC Phòng
   hoặc QĐ STC. Nếu metadata hiện có thiếu, ghi rõ điểm cần bổ sung và
   giữ bộ chưa xác định ở trạng thái chờ, không suy từ tên tùy ý.
3. Phân biệt quét sau khi đã ghi dang_hoc với hai lượt đọc cùng snapshot
   trước ghi. Xác minh cơ chế tuần tự/claim thực sự hoặc ghi rõ phần
   chống chạy chồng còn thiếu để B4 xử lý trước khi bật. Thử nhiều hơn
   3 bộ đang chờ, trong đó các bộ đầu cho_hoc hoặc loi_hoc, để bộ sau và
   hồ sơ cần xuất không bị bỏ đói. Stub không được ghi da_hoc giả.

Đồng bộ JSON, bản đồ node và test. Chạy node test/thu_hoan_chinh.js,
npm run kiem, node test/chay.js. Ghi rõ bằng chứng chạy trên n8n TEST
nếu có, khác biệt môi trường và ca chưa thực hiện. Ghi sổ, commit tiếng
Việt, push lên chính ag/tu-hoc-b3 và trả SHA. Chờ duyệt trước khi
publish n8n, merge main hoặc chạy hồ sơ thật.
```

## Đợt 2 — Prompt B4 chuyển cho Antigravity

```text
Bạn là Antigravity Worker của lehuyntkh-arch/TTQT. Làm B4 ★ trên
ag/tu-hoc-b4 tách từ origin/feat/tu-hoc-tu-dong đã tích hợp B3.
Đọc AGENTS.md, sổ và các Hợp đồng 2–4. Bám payload thực tế trong
nodes/WF-H/Viec_Hoc.js và test/thu_hoan_chinh.js, gồm dossier_id,
ID và modified time ba thành phần, loai_qd, bo3_key và ghi_de.
Chỉ đồng bộ workflow có liên quan và so updatedAt WF-H/WF-LT nếu đọc
hoặc sửa phần liên quan trên n8n; ghi rõ kết quả đối chiếu.

Xây WF-Hoc_Tu_Dong. Tái dùng lõi đối chiếu từ WF-LT, giữ nguyên luồng
lưu trữ hiện có. Đọc bản gốc và bản hoàn chỉnh đúng bộ, minh định phiên
bản và chờ quét lại nếu file đã đổi. Lưu báo cáo DoiChieu_Tam ở
Luu_Tru/_Hoc_Tam. Đối với QĐ PDF chỉ nhận tín hiệu đủ bộ, đối chiếu PL/BC.
Không xóa hoặc ghi TTQT_BoNho, không đụng dữ liệu hồ sơ thật khi thử.
Tách sai quy tắc với lỗi thực thi, đối chiếu docs/quy_tac_goc.json,
ưu tiên Gemini_TTQT_Free, chỉ dùng Gemini_TTQT theo quota đã duyệt.
Lọc đề xuất đã từ chối theo dấu vân tay dùng chung với B6. Ghi một
bộ cũng trình ngay theo Q2B. Dùng header 15/6 cột từ Hợp đồng 4.
Che tên, số tiền thật, email và khóa trong bằng chứng đưa lên GitHub.

Hai lượt WF-H có thể gửi cùng bo3_key trước khi đọc được dang_hoc.
Thiết kế chốt quyền xử lý theo khóa trước gọi Gemini hoặc ghi đề xuất,
và đảm bảo thử lại không tạo thêm dòng khi đã ghi một phần. Test hai
lượt cùng khóa, lỗi giữa chừng, phục hồi trạng thái treo, đổi một thành
phần có khóa mới, bỏ đề xuất đã từ chối và xử lý 429. Đọc rồi append
Sheets không chứng minh chống ghi trùng. Nếu chưa có cơ chế tuần tự
hoặc chốt khóa thực sự ở runtime, ghi blocker cụ thể và giữ stub B3.
Chỉ nối WF-H sang WF-Hoc trong bản nháp sau khi chứng minh được cổng này.

Chạy node test/thu_hoc_tu_dong.js, npm run kiem và node test/chay.js.
Thử workflow bản nháp với fixture TEST phù hợp từng node, ghi ca chưa
thể chạy do hạn chế binary hoặc môi trường. Cập nhật bản đồ, thiết kế
và sổ. Commit tiếng Việt, push nhánh Worker và trả SHA kèm kết quả,
điểm chưa chắc chắn và giới hạn n8n/Sheets để Codex review chéo.
Không publish workflow, merge main hoặc chạy hồ sơ thật trước khi duyệt.
```

## B4 — Prompt sửa sau review vòng 1

```text
Tiếp tục ag/tu-hoc-b4 từ 9a369cc. Đọc AGENTS.md và dòng review B4
mới nhất trên origin/feat/tu-hoc-tu-dong. Giữ stub WF-H cho tới khi
có cổng chống xử lý đồng thời đã kiểm chứng.

1. Sửa luồng nhận payload. Chot_Quyen_Hoc hiện đọc $input.first()
   sau Doc_Tu_Choi nên thấy hàng Sheets, mất dossier_id và bo3_key.
   Bảo toàn mọi bộ trong input WF-H, không rơi bộ thứ hai/thứ ba.
   Phân biệt sheet rỗng hợp lệ với lỗi đọc. Sheet rỗng vẫn chạy tiếp,
   lỗi đọc Run_Log, đề xuất, từ chối phải dừng an toàn.
2. Sửa hoàn tất và retry. Ket_Thuc_Hoc với một dòng ghi được và
   một lỗi 429 hiện trả da_hoc. Chỉ hoàn tất nếu mọi ghi cần thiết
   thành công, hoặc hợp lệ và không còn đề xuất. AI trả JSON sai,
   tất cả bị lọc, ghi lỗi và lỗi tải file phải có kết quả riêng,
   không mất tín hiệu vì node trả 0 item. Retry cùng đề xuất đã duyệt
   hiện trả cho_duyet và xóa nguoi_quyet. Giữ quyết định cũ, không
   hồi sinh đề xuất đã từ chối. Kiểm lại cùng batch sau ghi một phần,
   kể cả AI diễn đạt khác nếu phải gọi lại. Lưu/đọc lại batch đã chuẩn
   hóa khi retry hoặc dùng cơ chế tương đương có bằng chứng.
3. Sửa Co_Thu_Muc_Hoc_Tam đang có Boolean(.id). Kiểm hai nhánh tạo
   và tái dùng _Hoc_Tam. Nạp docs/quy_tac_goc.json thực tế ở runtime
   từ nguồn xác định, ví dụ bundle cấu hình có thể tái sinh từ B1.
   Hiện test tự đưa quy tắc vào nhưng luồng thật chỉ có tên dải NT/QT.
   Kiểm mã cũ và phân loại trên quy tắc thật, thiếu/bản lỗi phải báo rõ.
4. Chứng minh khóa cùng bo3_key chặn trước Gemini và trước ghi đề xuất
   trên topology dự kiến, gồm quyền sở hữu, hết hạn và retry. Nếu chưa
   có phụ thuộc runtime hoặc chưa thử được, ghi blocker và giữ stub,
   chỉ ra cách ngăn đường vào chạy tay gọi Gemini khi thiếu cổng khóa.
   Không coi appendOrUpdate Sheets là khóa hoặc atomic claim.

Thêm bộ thử đi sát thứ tự node hoặc sandbox n8n với fixture TEST: ít
nhất 2 payload, sheet rỗng, quyền đọc lỗi, mọi đề xuất bị lọc, JSON AI
sai, lỗi 429 ghi một phần, dòng đã duyệt và tải thiếu binary.
Chạy node test/thu_hoc_tu_dong.js, npm run kiem và node test/chay.js.
Đồng bộ JSON và tài liệu, ghi kết quả chính xác vào sổ, commit tiếng
Việt và push chính ag/tu-hoc-b4. Trả SHA để Codex review vòng 2.
Chưa publish, merge main hoặc chạy hồ sơ thật.
```

## Prompt B5 và B6 chuyển cho Antigravity

```text
Bạn là Antigravity Worker của TTQT. Fetch origin/feat/tu-hoc-tu-dong
đã tích hợp B4. Đọc AGENTS.md, sổ và Hợp đồng 1–5. Tách ag/tu-hoc-b5
và ag/tu-hoc-b6 từ nền này. Hai gói có thể làm song song, giữ diff riêng.
Đây là bước ○, bạn tự kiểm rồi bàn giao cho Codex tích hợp.

B5: đọc updatedAt và đối chiếu WF-LT, chỉ sửa phần cần thiết để đồng bộ
bo3_key và Nhat_Ky_Hoc với B3/B4. Đã học đúng phiên bản thì tái sử dụng,
khác phiên bản giữ luồng thích hợp. Kiểm trường hợp đang học, lỗi, đổi
tập file, và retry. Giữ thứ tự xác minh lưu trữ trước dọn dữ liệu hiện
hành. Thử bằng TEST, không chạy xóa hồ sơ thật. Chạy node test/thu_luu_tru.js
và npm run kiem, ghi rõ những phần chạy được trên bản nháp.

B6: đối chiếu WF-W live, giữ Kiem_Khoa, xây API quản trị và backend theo
Hợp đồng 4–5. Đọc đúng tên 15/6 cột đã có. Chỉ vai quan_tri được đọc
và quyết. Kiểm cache 60 giây, moi=1, xóa cache sau quyết, từ chối lưu
đúng dau_van_tay lấy từ tom_tat_bang_chung, giữ trạng thái đã quyết khi
gửi lặp hoặc hai quản trị cùng thao tác. Chuẩn bị hợp đồng cho B7/B8.
B8 phụ trách repository_dispatch và PR, B6 không tự kích hoạt trên live.

B6 đồng thời triển khai và kiểm cổng chốt quyền xử lý bộ 3 đã bàn giao
từ B4. Nếu không phù hợp topology, báo lý do và phương án đã kiểm thử.
Chỉ dùng kết quả từ cổng nội bộ có xác thực, không tin _khoa_nguyen_tu
do payload tự khai. Chốt độc quyền theo bo3_key trước Gemini, kiểm
owner, TTL/gia hạn, giữ quyền tới khi ghi xong và xử lý khi lỗi hoặc
khởi động lại. Kiểm bằng hai lượt thực sự trên topology dự kiến, cùng
khóa chỉ một lượt tới Gemini và tạo đề xuất, thử lại sau checkpoint
và giữ nguyên quyết định quản trị khi học lại. Không nối WF-H hoặc
bật Chay_Tay trên bản live nếu chưa chứng minh được cổng này.
Chạy bộ kiểm API tự động + npm run kiem, ghi kết quả TEST trên bản nháp.

Quy trình bàn giao: cập nhật sổ trên từng nhánh, ghi commit, lệnh và kết
quả, phần chưa thử, cấu hình/phiên bản workflow và tệp liên quan. Dùng
bằng chứng TEST đã ẩn danh. Commit tiếng Việt, push chính nhánh B5/B6
và trả hai SHA. Chờ duyệt trước khi publish n8n, merge main hoặc chạy
hồ sơ thật.
```

## Prompt B7 và B8 chuyển cho Antigravity

```text
Bạn là Antigravity Worker của TTQT. Fetch origin/feat/tu-hoc-tu-dong,
đọc AGENTS.md, sổ và bảng API. Tách ag/tu-hoc-b7, ag/tu-hoc-b8 từ nhánh
đã tích hợp B5/B6. B7 ○ tự kiểm. B8 ★ bàn giao Codex review chéo.
Hai gói có thể chạy song song, phối hợp tránh cùng sửa file chung.

B7: Hộp duyệt trên tab Quản trị với đúng ba cột Q1A, hiện cảnh báo NT,
số hồ sơ, bằng chứng thu gọn và nhóm lỗi thực thi. Dùng API B6 thực tế
và quyền quản trị. Duyệt, Sửa & Duyệt, Từ chối hiển thị kết quả chính
xác, xử lý tải/lỗi/409, không gửi đúp hoặc làm mất nội dung đang sửa.
Chạy TypeScript, Vite, dựng worker và Playwright 1440/1280/1000/390
với fixture TEST. Bao phủ thao tác bàn phím và 2 phiên xung đột.

B8: triển khai Q5A từ đề xuất đã duyệt sang repository_dispatch, nhánh
và PR khung, nhãn duyet-quy-tac. Cập nhật mục 1 Markdown và sinh JSON
bằng checker B1. Đồng bộ lệnh /trien-khai-de-xuat qua nguồn lenh/.
Chỉ nhận trường đã xác thực và ẩn danh, không đưa payload vào lệnh
shell, expression động, đường dẫn hoặc ref chưa kiểm tra. Không đưa
khóa, email hoặc bằng chứng hồ sơ thật lên GitHub. Scope quyền tối
thiểu, không tự merge/publish. Duyệt lặp chỉ sinh một nhánh/PR; retry
sau lỗi nửa chừng phải tìm đúng PR hoặc phục hồi đúng nhánh. Giữ trạng
thái da_duyet nếu dispatch thất bại, chỉ đánh dấu da_mo_pr khi xác minh
PR đã tồn tại. Giữ nguyên quy tắc nghiệp vụ với loai loi_thuc_thi.
Dry-run TEST-DX-01, kiểm payload rác, gửi lặp, lỗi sau push, đồng bộ
bundle và kiểm thử repo. Thử dry-run không đẩy PR hoặc dùng repo/đích TEST
được phép, không chạy dispatch thật cho đề xuất hồ sơ thật.

Commit tiếng Việt, ghi sổ và bằng chứng TEST, push từng nhánh và trả
hai SHA. Giữ stub WF-H. Tại B9 cần thử mạng riêng n8n ↔ web:8091, cấu
hình bí mật qua cơ chế bảo mật của nơi triển khai, đồng thời xác minh
lượt học không thể ghi sau khi khóa hết hạn (giới hạn thời gian thực thi
hoặc gia hạn và kiểm quyền trước ghi). Nhập lại WF-W giữ Kiem_Khoa,
chờ người dùng duyệt riêng trước khi publish, merge main hoặc chạy thật.
```

## B8 — Prompt sửa sau review vòng 1

```text
Tiếp tục origin/ag/tu-hoc-b8 từ 70642c1. Đọc AGENTS.md và dòng review
B8 mới nhất trên feat/tu-hoc-tu-dong. Giữ phạm vi B8, B7 đã tích hợp.

1. Workflow .github/workflows/tu_dong_pr_de_xuat.yml:42-68 tái tạo
   nhánh từ main rồi --force-with-lease. Vòng gửi lặp có thể đè commit
   Worker dù lease hợp lệ. Tìm PR theo cùng ID/head, kể cả PR đã đóng/
   đã merge. Nếu PR đã có, giữ nguyên nhánh và nội dung PR do Worker sửa,
   xác nhận PR hoặc bổ sung nhãn. Nếu có nhánh hợp lệ nhưng chưa có PR,
   tạo PR từ đúng nhánh đó. Nếu nhánh xung đột không thuộc đề xuất thì
   dừng và báo. Nhánh mới push thường, không force. Kiểm bare repo TEST
   có commit Worker, retry sau push và PR đã merge. So SHA trước/sau.
2. git add hiện luôn truyền docs/de_xuat_loi/ dù ca quy tắc không có thư
   mục đó. Stage đúng danh sách file cho từng nhánh xử lý. Khi sinh
   quy_tac_goc.json và bundle hai node WF-Hoc, đồng bộ jsCode trong JSON
   workflow và bản đồ node. Ca TEST-DX-01 trên bản sao hiện làm
   Gom_Sai_Lech và Chuan_Hoa_De_Xuat lệch JSON. Chạy npm run kiem trên
   bản thực sự sinh thay đổi. Ca loi_thuc_thi giữ nguyên chính sách.
3. repository_dispatch thành công trả 204, không trả số hoặc URL PR.
   Cần đường có xác thực để đối soát PR theo đúng repo, head, ID và cập
   nhật da_mo_pr sau khi đã xác minh. Cần đường thử lại có xác thực từ
   da_duyet khi dispatch lỗi hoặc job thất bại, không yêu cầu duyệt lại
   hoặc sửa quyết định. Kiểm 204, mất callback/đọc lỗi, gửi lại và PR
   đã tồn tại. Chỉ chuyển trạng thái sau xác nhận, bảo toàn trạng thái
   cũ khi lỗi. Dùng cơ chế bí mật phù hợp runtime, giữ token ngoài item
   JSON/kết quả/lịch sử thực thi và che dữ liệu riêng trong payload.

Chạy test/thu_pr_de_xuat.js, npm run kiem, node test/chay.js. Bổ sung
dry-run/fixture sát luồng GitHub, ghi rõ phần chưa kiểm runtime. Không
dispatch hồ sơ thật. Ghi sổ, commit tiếng Việt, push lại ag/tu-hoc-b8
và trả SHA review vòng 2. Giữ stub WF-H, chưa merge main hoặc publish.
```

## B9 — Prompt nghiệm thu môi trường TEST

```text
Bạn là Antigravity, hỗ trợ Codex nghiệm thu B9 cho lehuyntkh-arch/TTQT.
Đọc AGENTS.md, sổ, bản ứng viên 2.3.0 trên origin/feat/tu-hoc-tu-dong
và PR nháp tổng hợp. Chỉ làm trên bản thử cô lập, không chỉnh WF
đang publish, không dùng hồ sơ thật và không merge main.

So updatedAt, workflow ID và phiên bản của WF-C, WF-H, WF-Hoc, WF-W
và WF-LT. Tạo hoặc đồng bộ các bản nháp cô lập cho TEST, tách Sheet,
thư mục và kết nối khỏi hồ sơ đang vận hành. Giữ Kiem_Khoa riêng
và cấp khóa/token từ nơi lưu bí mật. Không ghi token, cấu hình thật
hoặc bằng chứng hồ sơ thật vào repo.

Chạy một bộ TEST từ PL → BC → QĐ, sau đó thử học và duyệt/đối soát
trên sandbox. Chứng minh n8n tới được cổng web:8091, hai lượt cùng
bo3_key chỉ một lượt được ghi, lượt hết hạn không được ghi. Kiểm
giới hạn thời gian hoặc gia hạn và giữ quyền tới khi ghi xong.
Thử thay đổi phiên bản và retry, từ chối, 429, không xóa hồ sơ thật.
Kiểm GitHub dispatch bằng đích TEST đã được phép hoặc mock;
không tạo PR thử trên repo chính. Báo đủ kết quả qua từng cổng,
mã lỗi, phiên bản và cách quay lui, không suy từ test Node rằng
topology n8n hoạt động. Giữ stub WF-H nếu còn thiếu một cổng.

Push bằng chứng TEST đã ẩn danh lên nhánh ag/tu-hoc-b9 và trả SHA.
Codex kiểm CI, tích hợp phần đạt và xin duyệt riêng trước khi gộp,
publish hoặc cập nhật VM.
```

**Khôi phục khi nghiệm thu không đạt:** Giữ hoặc khôi phục stub WF-H
trước. Nếu đã được duyệt triển khai ở bước sau, quay lại bộ JSON
WF-C/WF-H/WF-W/WF-LT và bản web đã sao lưu cùng phiên bản. Giữ dữ liệu
đề xuất/quyết định và bản lưu SQLite để đối chiếu trước khi thử lại.

## Điều kiện sau nghiệm thu B9

- Bằng chứng Antigravity xác nhận kết nối Docker nội bộ `n8n → web:8091` qua `/lan` và nhập được nháp WF-Hoc. VM hiện còn bản 2.2.x nên `/hoc/claim` trả 404. Kiểm SQLite và kiểm trước ghi đã chạy cục bộ. Không coi chúng là ca đầu-cuối trên n8n.
- Ưu tiên credential HTTP Header Auth phạm vi riêng cho GitHub, giữ chính sách chặn `$env` trong n8n. Người dùng đã duyệt phương án cho TEST. Bản kho chuyển cả ba node HTTP sang credential `GitHub_TTQT_PR` và đọc URL không bí mật từ `GITHUB_DISPATCH_URL` trong Config_He_Thong. Gắn credential riêng và đích TEST tại môi trường thử. Không đưa khóa vào item JSON hoặc Sheets.
- Sau khi được phép cập nhật, kiểm `/hoc/claim`, `/hoc/gia-han` và `/hoc/xong` từ n8n TEST sang web 2.3.0. Thử hai lượt cùng khóa, mất quyền trước ghi và chạy kéo dài qua TTL. Giới hạn thời gian thực thi/ghi đủ ngắn hoặc chứng minh quyền còn hiệu lực tới lúc commit. Kiểm cả lỗi 429 và ghi checkpoint một phần.
- Dùng đích GitHub TEST được phép để xác nhận dispatch, tạo PR và đối soát, rồi quay lại PR #15 kèm bằng chứng. Kiểm CI theo SHA mới. Chờ duyệt riêng cho gộp main, cập nhật VM và publish. Giữ stub WF-H trước khi đủ các cổng.

## B9 — Prompt nghiệm thu credential đã duyệt

```text
Bạn là Antigravity hỗ trợ B9 cho TTQT, PR nháp #15. Người dùng đã
duyệt credential GitHub riêng và nghiệm thu trong môi trường TEST 2.3.0.
Fetch origin/feat/tu-hoc-tu-dong, đọc AGENTS.md và hai brief B9 trong sổ.
Chỉ làm với n8n, web, Sheets, Drive và đích GitHub TEST cô lập. Giữ chính
sách N8N_BLOCK_ENV_ACCESS_IN_NODE, không sửa cấu hình VM đang vận hành.
Xác nhận lại updatedAt và ràng buộc riêng trước khi nhập bản nháp.
Nếu thiếu GitHub TEST hoặc token phạm vi repo TEST, nêu rõ điểm chặn,
tiếp tục phần khóa/n8n có thể kiểm. Không dùng repo chính để thử dispatch.

Tạo hoặc gắn HTTP Header Auth tên GitHub_TTQT_PR ở đúng 3 node WF-W:
Goi_GitHub_Dispatch, Goi_GitHub_Dispatch_Thu_Lai, Tra_Cuu_PR_GitHub.
Trong credential đích TEST đặt header Authorization kiểu Bearer và
nhập khóa ở n8n. Không lưu khóa vào JSON, Sheets, log hoặc chat.
Repo TEST riêng tư đã sẵn sàng: lehuyntkh-arch/TTQT-TEST. Đặt
GITHUB_DISPATCH_URL trong Config_He_Thong TEST thành
https://api.github.com/repos/lehuyntkh-arch/TTQT-TEST/dispatches .
Dùng đề xuất TEST-DX-01 mới, nhóm quy_tac, loại Cập nhật mới, để trống
ma_quy_tac_cu. Giữ PR TTQT-TEST#1 của TEST-DX-BOOT làm bằng chứng Codex.
Repo đích phải có GitHub Actions cho phép tạo PR, đã được chủ repo bật. Đích chưa cấu hình hoặc đọc lỗi phải giữ da_duyet.
Kiểm 204, đích sai, GitHub lỗi, đối soát trước/sau có PR, thử lại cùng ID
và giữ commit Worker. Kiểm bản nhập không cần truy cập $env trên ba node.

Chạy B9 theo brief trước: TEST 2.3.0 từ n8n tới web:8091, hai lượt cùng
bo3_key, TTL/gia hạn, ghi checkpoint, đổi phiên bản và PL → BC → QĐ.
Chỉ kết nối nhánh học trong bản sao TEST, giữ stub trên bản chính.
Push bằng chứng ẩn danh và SHA lên ag/tu-hoc-b9. Ghi rõ ca nào thực sự
chạy trên n8n/GitHub TEST, ca nào mô phỏng, và điểm còn chặn.
Chờ duyệt riêng khi merge main, cập nhật VM đang chạy hoặc publish.
```

## B9 — Prompt kiểm cửa khóa và đọc lại Sheets

```text
Tiếp tục B9 TEST theo PR nháp TTQT #15. Fetch origin/feat/tu-hoc-tu-dong
bản mới nhất. Hai PR nháp TTQT-TEST#1 và #2 đã là bằng chứng, giữ nguyên.
Không cần gửi lại dispatch cho hai mã đã qua nghiệm thu.

1. Trên n8n nháp TEST cô lập và web-test:8091 2.3.0, chuẩn bị khóa nội bộ
   TEST qua cơ chế lưu bí mật được phép. Giữ nguyên VM đang vận hành
   và N8N_BLOCK_ENV_ACCESS_IN_NODE. Không đưa secret vào output, Git,
   log hoặc chat. Nếu chưa thể gắn secret đúng cách, báo đúng điểm chặn.
   Dùng mã TEST riêng, kiểm POST /hoc/claim đã xác thực, cùng bo3_key
   có đúng một owner thắng, gia hạn/chốt hợp lệ, ca hết hạn bị 409 và
   không ghi đề xuất. Ghi exec ID và số dòng trước/sau trên Sheets TEST.
2. Chạy nhánh đối soát WF-W bản nháp cho TEST-DX-01 trên Sheets TEST.
   Xác nhận ghi thật da_mo_pr kèm URL TTQT-TEST#2, đọc lại dòng sau ghi,
   giữ nguyên người duyệt. Chạy lại đối soát và kiểm không ghi trùng.
   Không sửa bảng đang vận hành.

Cập nhật sổ, push bằng chứng đã ẩn danh lên ag/tu-hoc-b9 và trả SHA.
Giữ WF-H stub, không merge main, cập nhật VM hoặc publish n8n.
```

## Bàn giao triển khai 2.3.0 sau PR #15

Người dùng đã duyệt gộp PR #15, cập nhật VM 2.3.0 và publish workflow
cho đợt này. PR #15 đã gộp vào main tại `59f2bf2`. Kiểm sau triển khai
chỉ dùng bộ TEST. Không suy ra quyền chạy hồ sơ thật hoặc dọn dữ liệu.

```text
Bạn là Antigravity Worker của lehuyntkh-arch/TTQT. Triển khai bản
2.3.0 đã gộp qua PR #15, main 59f2bf2. Người dùng đã duyệt cập nhật
VM và publish workflow của đợt này. Đọc AGENTS.md, sổ và
cai_dat/HUONG_DAN.md. Phần TEST chỉ dùng fixture và tài nguyên TEST.
Không cần hỏi lại việc đã duyệt. Dừng nhánh bị chặn nếu có sai lệch
live chưa giải thích, mất quyền hoặc lỗi số liệu. Báo phần đã làm.

1. Trước khi cập nhật, xác nhận commit nguồn, build hiện hành, quyền
   truy cập và dịch vụ đang chạy. Sao lưu web và dữ liệu/SQLite, n8n
   và các workflow liên quan, kèm updatedAt/version ID và cách khôi phục.
   Giữ bản khóa riêng Kiem_Khoa của WF-W, cấu hình thư mục, Sheets và
   binding credential hiện hành. Tránh ghi đè thay đổi live khác repo.
2. Cập nhật web 2.3.0 bằng bộ cài/cơ chế VM hiện hành. Trước khi nhập
   WF-W, xác nhận mapping GitHub_TTQT_PR đúng repo được phép. Bộ cài cũ
   có thể thiếu vỏ credential ID GitHubTTQTPR0001. Gắn credential hợp lệ
   từ kho bí mật trên môi trường đích. Không sao chép PAT TEST vào live.
   Xác nhận /suc-khoe, phiên bản, đăng nhập và luồng API quản trị.
3. Đồng bộ và publish WF-C, WF-H, WF-W và WF-LT theo nhánh đã duyệt.
   Giữ stub WF-H trong lượt triển khai nền. Nhập WF-Hoc với ID thật,
   so binding n8n và kiểm /hoc/claim, /hoc/gia-han, /hoc/xong từ n8n
   với web 2.3.0. Không đưa khóa vào Sheets, item JSON, Git hay log.
   Dùng credential riêng và giữ chính sách chặn env. Nếu workflow
   hiện hành chưa hỗ trợ binding khóa nội bộ an toàn hoặc chưa có
   credential prod hợp lệ, giữ stub và báo blocker cụ thể. Không dùng
   secret TEST hoặc thay các chốt quyền hiện hành để mở luồng.
4. Nếu các cổng đã đạt, bàn giao bản nối ID WF-Hoc thực tế để đồng bộ
   Git. Kiểm bằng TEST trên đúng topology: PL → BC → QĐ, cùng bo3_key
   chỉ một lượt ghi, khóa hết hạn 409 không ghi, Sheets giữ nguyên
   quyết định, và PR chỉ thử ở TTQT-TEST. Khi bật nhánh lịch, kiểm lại
   liên kết, trạng thái publish, Run_Log và điều kiện quay lui.
5. Nếu kiểm lỗi, khôi phục từ bản sao và giữ stub. Ghi chính xác phần
   đã cập nhật/publish và phần giữ nguyên. Push bằng chứng ẩn danh
   vào ag/tu-hoc-b9-release kèm SHA, phiên bản VM, workflow ID, mốc
   updatedAt và exec TEST để Codex đối chiếu và khép sổ.
```

## Bàn giao cập nhật web và kiểm cổng khóa sau publish nền

Antigravity ghi bằng chứng đã publish WF-C, WF-H, WF-W, WF-LT tại
`a796c4c`. WF-Hoc đã nhập với ID `NcrMlVEJcW1X4pTf` và đang tắt.
Repo chuẩn bị bản gắn HTTP Header Auth cho cổng khóa ở PR #16. Vỏ
`TTQTHocLock00001` dùng cho cài mới; khi cập nhật n8n hiện có, gắn ID
credential thực tế của từng môi trường.

```text
Bạn là Antigravity Worker của TTQT. Pull ag/tu-hoc-b9-release mới nhất
và đọc mục bàn giao này. Bốn workflow nền đã publish, hãy đối chiếu
metadata đã báo ở a796c4c trước khi chỉnh bất cứ workflow nào.

1. Dùng quyền quản trị VM để chạy bản web 2.3.0 theo
   cai_dat/VM_VA_HOMESERVER.md. Sao lưu web, cấu hình và SQLite, giữ
   dữ liệu hiện hành, kiểm phiên bản, /suc-khoe và đường mạng nội bộ
   web:8091. Nếu n8n có proxy HTTP, đưa đúng tên dịch vụ nội bộ
   vào NO_PROXY (web trên VM, web-test trong TEST). Nếu vẫn thiếu
   quyền VM, ghi rõ bước bị chặn.
2. Trên nháp TEST, dùng ba node HTTP từ WF-Hoc của nhánh này. Gắn
   TTQT_HOC_LOCK_TEST (HTTP Header Auth, x-ttqt-khoa-noi-bo) cho cả ba
   node và đặt HOC_LOCK_URL=http://web-test:8091 trong bảng TEST.
   Trên VM dùng TTQT_HOC_LOCK_SECRET riêng của web và credential
   Header Auth tương ứng trong n8n. Bảng cấu hình chỉ nhận URL
   http://web:8091, còn giá trị khóa nằm trong web VM và n8n.
   Giữ N8N_BLOCK_ENV_ACCESS_IN_NODE. Không ghi khóa vào Git, chat,
   Sheets, item JSON hay log. Nếu đã có khóa cũ ở Sheets, báo để
   quản trị luân chuyển và xử lý riêng.
3. Nghiệm thu nháp bằng PL → BC → QĐ và kiểm cùng bo3_key chỉ một lượt
   ghi, claim/gia hạn/chốt hợp lệ, TTL hết trả 409 và Sheets TEST 0→0.
   Kiểm quyền quản trị và luồng PR trên TTQT-TEST. Kiểm credential
   GitHub và URL theo repo đích đã duyệt. Nếu chỉ có PAT TEST, giữ
   URL production trống, ghi lại điểm chặn.
4. Bàn giao bản diff an toàn để nối WF-H tới ID live NcrMlVEJcW1X4pTf
   và phương án quay lui. Giữ stub WF-H và WF-Hoc tắt khi hậu kiểm
   chưa đạt hoặc chưa qua cổng chạy hồ sơ thật. Không gọi hồ sơ thật,
   xóa dữ liệu, hoặc dùng token TEST cho đích vận hành. Push bằng
   chứng ẩn danh và các điểm còn chặn lên ag/tu-hoc-b9-release.
```

### Bản diff nối `WF-H` → `WF-Hoc_Tu_Dong` (`NcrMlVEJcW1X4pTf`) đã áp dụng trên live

Web VM đã cập nhật 2.3.0 và ba node khóa WF-Hoc đã được gắn credential.
Xem bằng chứng exec `24267` và `24272` trong bảng Phiên làm việc.
Đã xác nhận `HOC_LOCK_URL=http://web:8091` trên `Config_He_Thong` live (chỉ đọc, 23 khóa, giữ trống `GITHUB_DISPATCH_URL`).
Đã áp bản WF-Hoc 48 node và publish bản nối theo duyệt của người dùng ngày 30/12/2026. ID WF-Hoc trong bộ cài là `WFHocTuDongTTQT1`. Khi đồng bộ bản chạy trên VM, giữ ánh xạ ID live và credential tại chỗ.
**Thứ tự publish bắt buộc trên n8n 3.7.4:** phải cập nhật và publish `WF-Hoc_Tu_Dong` (`NcrMlVEJcW1X4pTf`) **trước**, sau đó mới áp diff và publish `WF-H_Theo_Doi_Hoan_Chinh` (`pJY9TK6OO25FYA9I`); làm ngược lại n8n sẽ từ chối `HTTP 400`.

Trong `workflows/WF-H_Theo_Doi_Hoan_Chinh.json`, thay duy nhất node `Goi_WF_Hoc` (`id: 6bfd261d-5fcc-4489-864a-340224217cf6`, giữ nguyên kết nối `Viec_Hoc → Goi_WF_Hoc → Tao_Run_Log` và `onError: "continueRegularOutput"`):

```diff
-  "type": "n8n-nodes-base.code",
-  "typeVersion": 2,
-  "parameters": { "jsCode": "// Nhánh gọi tạm (stub B3)..." },
+  "type": "n8n-nodes-base.executeWorkflow",
+  "typeVersion": 1.2,
+  "parameters": {
+    "source": "database",
+    "workflowId": { "__rl": true, "mode": "id", "value": "NcrMlVEJcW1X4pTf" },
+    "options": { "waitForSubWorkflow": true }
+  },
```

**Phương án quay lui tức thì:**
1. Khôi phục `WF-H_Theo_Doi_Hoan_Chinh` (`pJY9TK6OO25FYA9I`) về `versionId: 1d14ce41-0fc1-477d-9fe7-413cd0e61316` (bản 2.3.0 có stub B3) hoặc `19af6080-a235-4f40-827e-659842269369` (bản 2.2.x).
2. Kiểm lượt đang chạy rồi tắt `WF-Hoc_Tu_Dong` (`NcrMlVEJcW1X4pTf` → `active: false`).
3. Nếu cần quay lui `web` trên VM: khôi phục ảnh `ttqt-web:truoc` (`docker tag ttqt-web:truoc ttqt-web:tai-cho && docker compose up -d --no-build web`), giữ nguyên SQLite `khoa_hoc` và các tab Sheets để đối chiếu.


### Hậu kiểm bản nối trước khi bật

```text
Antigravity: kéo ag/tu-hoc-b9-release mới nhất. HOC_LOCK_URL live
đã xác nhận khớp http://web:8091. Dùng tài nguyên TEST cô lập.
Giữ WF-H stub và WF-Hoc live tắt trong đợt này.

Chạy lại bản nối nháp WF-H → WF-Hoc trên n8n 3.7.4 với hai bộ có
Ket_Thuc_Hoc chạy ở hai run riêng. Verify một kết quả/bo3_key, đủ
dossier_id, trạng thái và ghi chú. Chạy ca một bộ mất khóa 409, bộ
còn lại giữ khóa. Với bộ mất khóa, kiểm Co_Quyen_Ghi_Hoc quay thẳng
về Chia_Tung_Bo, không có lượt Ghi_Checkpoint_Batch, Ghi_De_Xuat,
Ghi_Run_Log của WF-Hoc hay Tra_Khoa_Hoc. Gom_Ket_Qua_Hoc phải trả
mat_quyen_khoa_hoc đúng bộ. Đọc lại Run_Log của WF-H trong Sheets
TEST sau khi hạn mức 429 phục hồi để xác nhận nhật ký của cả hai bộ.

Push bằng chứng, exec ID và commit đã kiểm lên ag/tu-hoc-b9-release.
Người dùng đã duyệt gộp PR #16 khi Sheets TEST đạt. Codex đối chiếu
commit, đọc bằng chứng và gộp khi CI đạt. Cổng duyệt publish và chạy
hồ sơ thật vẫn cần được xác nhận riêng.
```

### Trình tự triển khai sau hậu kiểm

Exec TEST `24350` và `24351` tại `569da44` đã đạt, gồm đọc lại
`Run_Log` và `De_Xuat_Quy_Tac` trên Sheets cô lập. Dùng bằng chứng
này làm mốc nghiệm thu của bản sắp triển khai.

**Phạm vi cập nhật live có chọn lọc.** Đối chiếu WF-Hoc với bản nền
47 node tại `versionId=bca6e201-25db-4390-9291-e83fe9b6e1f6` và WF-H
với bản stub `1d14ce41-0fc1-477d-9fe7-413cd0e61316`. Từ bản WF-Hoc
trên `main` sau PR #16, lấy năm node đã sửa `Ghi_Checkpoint_Batch`,
`Ket_Thuc_Hoc`, `Ghi_Run_Log`, `Xac_Nhan_Khoa_Hoc`,
`Kiem_Gia_Han_Khoa`, node mới `Gom_Ket_Qua_Hoc` và kết nối
`Chia_Tung_Bo`. Giữ binding thật của các node và cấu hình riêng của
VM. Nếu live đã khác các mốc trên, so từng node trước khi nhập để
tránh đè thay đổi phát sinh. Ghi mốc cũ/mới và kết quả so vào sổ.


- Nghiệm thu Sheets TEST bằng một lượt ghi và đọc lại theo mã bộ,
  không chạy dồn vượt quota. Giữ bằng chứng đủ mã bộ, trạng thái,
  số dòng đề xuất của bộ mất khóa và exec ID. Khi đọc lại gặp 429,
  đọc lại dữ liệu của lượt đã chạy sau khi hạn mức hồi phục để tránh
  nhân đôi bản ghi TEST.
- Sau khi gộp PR #16 và được duyệt publish, đối chiếu workflow live
  và sao lưu phiên bản hiện hành. Cập nhật WF-Hoc từ commit đã gộp.
  Gắn credential n8n đang dùng vào ba node khóa, kiểm URL nội bộ và
  giữ cấu hình tách biệt của VM. Publish WF-Hoc trước.
- Áp bản nối đã thử vào WF-H rồi publish. Kiểm phiên bản active,
  liên kết workflow và lịch chạy, giữ cách khôi phục ở mục trên.
  Chỉ chạy dữ liệu TEST có phạm vi cô lập trong lượt xác minh.
- Cấu hình GitHub dispatch live cần credential riêng đúng repo
  được duyệt. Dùng branch/repo TEST cho thử luồng tạo PR. Nếu PAT
  hợp lệ chưa có, để trống GITHUB_DISPATCH_URL và ghi rõ luồng
  duyệt đề xuất còn chờ mở chức năng tạo PR tự động.

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …".

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B0 | Lập sổ kế hoạch chi tiết `tu_hoc_tu_dong.md` (chốt đủ Q1A/Q2B/Q3B/Q4A/Q5A/Q6A, phân vai Codex điều phối / Antigravity worker, hợp đồng 1–5), cập nhật `docs/ke_hoach/README.md`, push & gộp `main` | — | xong | Antigravity | 29/12/2026 | cùng commit | `node test/kiem_so.js && npm run kiem` | Đã chốt đủ Q1–Q6 và push lên `main` (nền `20ba06f`) |
| B1 | ★ **[Review chéo]** Chuẩn hóa Bộ nguyên tắc gốc đánh mã (`NT-01..NT-07`, `QT-01..QT-xx`) ở mục 1 `docs/thiet_ke_quy_trinh.md`, sinh `docs/quy_tac_goc.json` và script kiểm đồng bộ `scripts/kiem_quy_tac.js` (móc vào `npm run kiem`) | B0 | xong | Antigravity + Codex | cùng commit | b2e5536 | npm run kiem
| B2 | ★ **[Review chéo]** Tạo 2 tab `De_Xuat_Quy_Tac`, `Tu_Choi_Quy_Tac` trên `Danh_Muc_Luu_Tru`; nâng cấp `WF-C/Soan_File.js` & `WF-C/Dung_Phu_Luc.js` gắn `TTQT_ma_ho_so` + `TTQT_loai_file` (`PL`/`BC`/`QD`) cho cả 3 loại file; thêm ca thử hồi quy | B0 | xong | Antigravity + Codex | 29/12/2026 | cùng commit | Đạt review vòng 2. Codex giữ tương thích bộ đọc vt:lpwstr. Đã tích hợp Git, triển khai WF-C cùng B3 sau duyệt. |
| B3 | ★ **[Review chéo]** Nâng cấp `WF-H_Theo_Doi_Hoan_Chinh` (`Chon_File.js`, `Chia_Viec.js`, nhánh gọi `WF-Hoc_Tu_Dong`): nhận `TTQT_loai_file`, xóa lỗi giả `can_xem` với QĐ `.docx`, nhận diện QĐ `.pdf` ký số (Q3B), áp dụng đồng nhất đủ bộ 3 file cho mọi nhóm dự án (Q6A), phân biệt Điểm dừng 1/2 vs Mốc đủ bộ 3 (`bo3_key`), mở rộng ca thử đơn vị `test/thu_hoan_chinh.js` | B2 | xong | Antigravity + Codex | 29/12/2026 | cùng commit | Review vòng 2 đạt trên Git. B4 phải xác minh chống xử lý song song cùng bo3_key trước khi bật. |
| B4 | ★ **[Review chéo]** Xây mới `WF-Hoc_Tu_Dong` (tách lõi đối chiếu không xóa dữ liệu khỏi `WF-LT`): lưu `DoiChieu_Tam_<ma>.xlsx` vào `Luu_Tru/_Hoc_Tam`, lọc nhiễu & lọc `Tu_Choi_Quy_Tac`, gọi `Gemini_TTQT_Free` (kèm nhánh dự phòng `Gemini_TTQT` theo chuẩn `kiem_cau_truc`) đối chiếu `quy_tac_goc.json`, ghi bảng đề xuất 3 cột vào `De_Xuat_Quy_Tac` (mỗi 1 bộ 3 trình ngay theo Q2B); tránh `429` Sheets; thêm `test/thu_hoc_tu_dong.js` | B1, B2, B3 | xong | Antigravity + Codex | 29/12/2026 | cùng commit | Qua review vòng 2 trên Git. Giữ stub WF-H và workflow học tắt. Chờ B6 cung cấp khóa nguyên tử đã kiểm chứng. |
| B5 | ○ **[AG tự kiểm → bàn giao Codex]** Nâng cấp `WF-LT_Luu_Tru` đồng bộ `bo3_key` với `WF-Hoc_Tu_Dong` và `Nhat_Ky_Hoc` (tái sử dụng dấu đã học, tránh ghi lặp khi lưu trữ & dọn dẹp), cập nhật `test/thu_luu_tru.js` | B2, B4 | xong | Antigravity → Codex | cùng commit | 40043eb | node test/thu_luu_tru.js
| B6 | ○ **[AG tự kiểm → bàn giao Codex]** Mở rộng `WF-W_Giao_Dien` (`ds_de_xuat`, `quyet_de_xuat`) và backend `giao_dien/may_chu/` (`GET /api/quan-tri/de-xuat`, `POST /api/quan-tri/de-xuat/quyet`, bộ đệm 60s chống `429`, quyền `quan_tri`, ghi `Tu_Choi_Quy_Tac` khi từ chối); giữ nguyên khóa `Kiem_Khoa` trên n8n live | B2 | xong | — | — | 68ac4b7 | Đã tích hợp API và cổng khóa; cần nghiệm thu topology và TTL ở B9 trước khi nối WF-H. |
| B7 | ○ **[AG tự kiểm → bàn giao Codex]** Dựng Hộp duyệt "Đề xuất cải tiến" ngay trên tab Quản trị web (`giao_dien/nguon/src/features/admin/`, Q1A): bảng 3 cột `Quy tắc cũ · Quy tắc mới · Đề xuất`, cờ cảnh báo đỏ khi chạm `NT-xx`, số hồ sơ gặp (Q2B), nút xem bằng chứng thu gọn, nhóm phụ `Lỗi thực thi`, 3 nút thao tác (`Duyệt`, `Sửa & Duyệt`, `Từ chối`); kiểm thử build + Playwright 4 viewport (`1440`, `1280`, `1000`, `390`) | B6 | xong | Antigravity → Codex | 29/12/2026 | d214f7c | Đã tích hợp theo bàn giao Worker, Codex chạy lại TypeScript, Vite, worker và hồi quy. |
| B8 | ★ **[Review chéo]** Xây đường ống tự động hóa sau nút **Duyệt** theo **Q4A + Q5A**: `WF-W` gọi GitHub `repository_dispatch` → GitHub Actions tự tạo nhánh + PR khung (cập nhật sẵn `docs/quy_tac_goc.json` & mục 1 `docs/thiet_ke_quy_trinh.md`, gắn nhãn `duyet-quy-tac`); đồng bộ lệnh `/trien-khai-de-xuat` ở `lenh/`, `.claude/commands/`, `.agents/workflows/`, `.agents/skills/` để Codex/Antigravity viết code + ca thử hồi quy đẩy tiếp vào chính PR đó | B1, B6 | xong | Antigravity → Codex | 29/12/2026 | cùng commit | Review vòng 2 đạt cục bộ. GitHub dispatch thật chờ nghiệm thu B9. |
| B9 | ★ **[Codex chủ trì chốt + Cổng duyệt]** Codex tổng hợp toàn bộ nhánh vào `feat/tu-hoc-tu-dong`, chạy toàn bộ bộ kiểm thử (`npm run kiem`, `node test/chay.js`, build `giao_dien` `2.3.0`), đồng bộ bản nháp `WF-C`/`WF-H`/`WF-Hoc`/`WF-W`/`WF-LT` lên n8n (chưa publish), cập nhật `docs/thiet_ke_quy_trinh.md` mục 8 + `CHANGELOG.md` + `docs/huong_dan_van_hanh.md`, mở PR về `main` chờ người dùng duyệt gộp, publish live & cập nhật VM | B1–B8 | xong | Codex + Antigravity | 30/12/2026 | cùng commit | Sheets TEST exec 24350/24351 đạt. PR #16 đã gộp main 89acf44. Live WF-Hoc và WF-H đã publish đúng bản theo lịch 30 phút. | Đang mở riêng phần B8 trên production vì thiếu credential GitHub đích và URL dispatch. |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 30/12/2026 | Codex | B9 publish live | Theo duyệt, publish WF-Hoc 48 node (active `be2de6f7-a0aa-4f87-8887-7080bf751f8b`, 04:39:58 UTC), sau đó cập nhật WF-H 22 node (active `74ac5dc4-123d-40ce-a67d-3a8f06396a7c`, 04:40:20 UTC) | GET n8n xác nhận đúng bản active, node gọi đúng ID live, chờ kết quả subworkflow, lịch 30 phút hoạt động. Sheets TEST đã nghiệm thu trước đó (24350/24351) | Kiểm cấu hình Actions của repo bằng kết nối Cloud trả HTTP 403. Chưa có credential GitHub production và URL dispatch | Đồng bộ node gọi theo ID của bộ cài, giữ credential và cấu hình riêng trên VM. Sao lưu hai bản trước khi đổi ngoài Git | Theo dõi vòng lịch thực tế qua Run_Log. B8 cần cấu hình GitHub production riêng trước khi tạo PR tự động. |
| 30/12/2026 | Codex | B9 chuẩn bị publish | API Cloud đã xác thực. Đọc WF-Hoc và WF-H live, đối chiếu đúng mốc đã bàn giao, lưu bản sao và payload áp chọn lọc ở thư mục riêng ngoài Git | PR #16 đã gộp vào main 89acf44, CI kiểm thử, bộ cài và bảo mật trên main đều đạt. WF-Hoc 47 node đang tắt, WF-H 22 node đang active bản stub. Payload đã kiểm giữ binding của ba node khóa và chỉ đổi đúng 6 node, 1 kết nối trong WF-Hoc, 1 node trong WF-H | — | Đã chuẩn bị bản sao và đối chiếu chỉ đọc | Chờ người dùng duyệt publish WF-Hoc rồi WF-H để bật tự học theo lịch. Đọc lại phiên bản live trước khi gửi cập nhật. |
| 30/12/2026 | Codex | B9 chốt cổng gộp | Nhận 569da44, đối chiếu bằng chứng 24350/24351, diff schema và phạm vi cập nhật n8n | Sheets TEST theo bằng chứng Worker: đủ 3 dòng kết quả WF-H, bộ 409 bỏ qua mọi ghi của WF-Hoc. Codex kiểm đủ 8 cột, nhánh quay thẳng về vòng, hồi quy WF-Hoc, cấu trúc, sổ và CI Linux/Windows | Cloud API n8n trả 401, thiếu quyền xác minh trực tiếp live | Đủ điều kiện gộp PR #16 đã duyệt. Ghi phạm vi áp bản cập nhật và thứ tự publish | Chờ xác nhận cổng publish và chạy hồ sơ thật. Dùng bản `main` đã gộp để thực hiện quy trình và lưu bằng chứng vào GitHub. |
| 30/12/2026 04:09 UTC | Antigravity (Worker) | B9 hậu kiểm Sheets TEST (`00141ce`) | Nhánh `ag/tu-hoc-b9-release` (PR #16, từ `00141ce`): (1) Chạy bản nối nháp `WF-H → WF-Hoc` trên n8n 3.7.4 với bảng Sheets TEST cô lập (`18qBdeJqNpmiRPpEXYvNEelSseAZSAcKOHjWit3YTLAs`) và 3 bộ `[OK1, MATKHOA-409, OK2]` trong cùng 1 lượt: lượt đầu (exec `24344`/`24345`) bắt lỗi thật n8n 3.7.4 tại `Ghi_Checkpoint_Batch` (`"` + `columns.schema` + `" is required when mappingMode is defineBelow`); (2) Vá bổ sung đủ 8 cột `columns.schema` cho `Ghi_Checkpoint_Batch` và mảng `columns.schema` cho `Ghi_Run_Log` trong `workflows/WF-Hoc_Tu_Dong.json`, thêm kiểm hồi quy ở `test/thu_hoc_tu_dong.js`; (3) Chạy lại 1 lượt 3 bộ `[OK1, MATKHOA-409, OK2]` (`ts=my9m7by5`, **exec `24350` WF-H / `24351` WF-Hoc**, cả 2 `status=success`, không 429): `Gia_Han_Khoa_Hoc` trả `ok=true` cho `OK1`/`OK2` và **HTTP 409 thật** cho `MATKHOA`; `Co_Quyen_Ghi_Hoc` đưa `MATKHOA` quay thẳng về `Chia_Tung_Bo` (**0 lượt** `Ghi_Checkpoint_Batch`, `Ghi_De_Xuat`, `Ket_Thuc_Hoc`, `Ghi_Run_Log` WF-Hoc, `Tra_Khoa_Hoc`), trong khi `OK1` và `OK2` chạy `Ket_Thuc_Hoc` ở **2 run riêng** (`run#0`, `run#1`); `Gom_Ket_Qua_Hoc` trả đúng 3 bộ theo thứ tự `[OK1: da_hoc, MATKHOA: mat_quyen_khoa_hoc, OK2: da_hoc]`; (4) **Đọc lại trực tiếp Sheets TEST (`18qBdeJqNpmiRPpEXYvNEelSseAZSAcKOHjWit3YTLAs`, không 429):** tab `De_Xuat_Quy_Tac` có đúng **2 dòng** (`DX-TEST-HK0014-OK1-my9m7by5`, `DX-TEST-HK0014-OK2-my9m7by5`; **`MATKHOA`: 0 dòng**); tab `Run_Log` có đúng 2 dòng `Ghi_Checkpoint_Batch` + 2 dòng `Ket_Thuc_Hoc` của `WF-Hoc` (**0 dòng WF-Hoc cho `MATKHOA`**) và đủ **3 dòng `WF-H_Theo_Doi_Hoan_Chinh / Goi_WF_Hoc`** đúng mã bộ và trạng thái (`OK1: da_hoc`, `MATKHOA: mat_quyen_khoa_hoc`, `OK2: da_hoc`). Đã xóa sạch toàn bộ nháp `WF-TEST_HK*` (0 còn sót). Giữ nguyên `WF-H` live stub (`pJY9TK6OO25FYA9I`, `active=true`) và `WF-Hoc` live tắt (`NcrMlVEJcW1X4pTf`, `active=false`). | **n8n 3.7.4 + Sheets TEST thật:** exec `24350` (`WF-H`, `success`) & `24351` (`WF-Hoc`, `success`); đọc lại Sheets TEST khớp 100% (`De_Xuat_Quy_Tac` 2 dòng `OK1`/`OK2`, `MATKHOA` 0 dòng; `Run_Log` 0 dòng WF-Hoc cho `MATKHOA` và đủ 3 dòng `WF-H` `da_hoc`/`mat_quyen_khoa_hoc`/`da_hoc`). **Hồi quy cục bộ:** `npm run kiem` 37/37 bộ đạt, `node test/kiem_so.js` 16/16 đạt. | Lỗi thật n8n 3.7.4 (exec `24345`): `Ghi_Checkpoint_Batch` (`mappingMode: defineBelow`) thiếu `columns.schema`. | Đã bổ sung đủ 8 cột `columns.schema` cho `Ghi_Checkpoint_Batch` + `schema: []` cho `Ghi_Run_Log`, kiểm hồi quy và xác minh chạy xanh 100% qua exec `24350`/`24351`. | Bàn giao commit cho Codex đối chiếu bằng chứng Sheets TEST + CI rồi gộp PR #16 theo duyệt đã có. Cổng publish `WF-Hoc` (trước) → `WF-H` (sau) và chạy hồ sơ thật chờ xác nhận riêng. |
| 30/12/2026 | Codex | B9 chuẩn bị gộp và triển khai | Người dùng duyệt gộp PR #16 sau khi Sheets TEST đạt. Giữ cổng publish riêng. Hậu kiểm thật bản nối executeWorkflow 1.2 trên n8n 3.7.4 cô lập: publish con trước, publish cha, chạy qua webhook của dịch vụ | Ba bộ TEST giữ đúng dossier_id, bo3_key và trạng thái tới Tao_Run_Log, kể cả một bộ mất khóa. Google Sheets được mô phỏng trong phép thử này. CI Linux/Windows của f8ec9db đạt 4/4 | n8n live trả 401 từ Cloud. Lượt CLI cô lập đầu tiên báo workflow chưa active ngay sau publish | Khởi động dịch vụ n8n cô lập rồi gọi webhook, xác nhận kết quả đủ ba bộ. Ghi trình tự và điều kiện đọc lại Sheets TEST | Antigravity chạy ca cuối và push bằng chứng đọc lại Sheets thật. Codex gộp PR #16 khi bằng chứng và CI đạt. |
| 30/12/2026 | Codex | B9 review 52f9ee4 | Xác nhận Worker đọc URL live đúng và tái hiện lỗi rơi trường. Giữ Gom_Ket_Qua_Hoc, đọc từng run riêng, đưa nhánh mất khóa quay thẳng về vòng lặp. Bỏ ghi JSON lỗi HTTP thô. Cập nhật PR #16 | npm run kiem 37/37 và TEST-DS06 khớp 26 dòng. n8n 3.7.4 cô lập chạy 3 bộ, mock ghi Sheets 429, bộ mất khóa trả đúng trạng thái và không gọi node ghi. Exec 24317/24318 là bằng chứng Worker trước bản chỉnh | Bản Worker đưa ca 409 qua Ghi_Run_Log của WF-Hoc. Đọc lại bảng TEST gặp quota 429 | Bản chỉnh trả trạng thái mất khóa cho WF-H mà không ghi Sheets từ WF-Hoc | Chạy brief hậu kiểm bản nối trên nháp n8n. Giữ live tắt và chờ duyệt gộp PR #16. |
| 30/12/2026 03:45 UTC | Antigravity (Worker) | B9 hậu kiểm bản nối (`bc65a52`) | Nhánh `ag/tu-hoc-b9-release` (PR #16): (1) **Chỉ đọc `Config_He_Thong` live** (`1Htk_KZfZyaXvKmpX4T9lSmkW3WW-eih47nNRcv_KA6Q`, 23 khóa): `HOC_LOCK_URL = http://web:8091` (**`khớp http://web:8091`**), `GITHUB_DISPATCH_URL` chưa đặt (trống), `HOC_LOCK_SECRET` không có trên Sheets; (2) **Chạy 2 bộ TEST xuyên nháp `WF-H → WF-Hoc`** trên n8n 3.7.4 (đã xóa sạch 0 nháp còn sót, giữ nguyên `WF-H` stub & `WF-Hoc` tắt): bản chưa vá xác nhận đúng nghi vấn của Codex — **exec `24300`/`24301`** (`Goi_WF_Hoc` nhận raw `/hoc/xong` `{ ok: true, bo3_key, trang_thai }`, **rơi `dossier_id`, `ghi_chu`, `ly_do`**) và **exec `24297`/`24298` + `24302`/`24303`** (khi `Ghi_Run_Log` gặp Sheets 429, `Goi_WF_Hoc` chỉ nhận `{ error }` làm mất `dossier_id`, `bo3_key`, `trang_thai`, biến `cho_hoc` thành `loi_hoc`); ngoài ra bắt thêm `[object Object]` ở `Xac_Nhan_Khoa_Hoc.js` (**exec `24295`/`24296`**) và thứ tự publish bắt buộc của n8n 3.7.4 (phải publish `WF-Hoc` trước khi publish `WF-H` có `executeWorkflow`, nếu không trả `HTTP 400`); (3) **Vá gọn `WF-Hoc_Tu_Dong.json` (47 → 48 node):** thêm `nodes/WF-Hoc/Gom_Ket_Qua_Hoc.js` nối vào `Chia_Tung_Bo[0]` (`done`) giữ đúng thứ tự `Chot_Quyen_Hoc` & trả đủ 1 item/`bo3_key` khớp `Ket_Thuc_Hoc`, nối `Co_Quyen_Ghi_Hoc[1]` (mất khóa) về `Ket_Thuc_Hoc`, cho `Co_Tra_Khoa_Hoc` bỏ qua `/hoc/xong` khi `mat_quyen_khoa_hoc`, sửa `[object Object]` ở `Xac_Nhan_Khoa_Hoc.js`/`Kiem_Gia_Han_Khoa.js`/`Ket_Thuc_Hoc.js`, cập nhật `npm run ban-do` và ca hồi quy #14 trong `test/thu_hoc_tu_dong.js`; (4) **Chạy lại bản đã vá trên n8n 3.7.4:** **exec `24317`/`24318`** xác nhận `Gom_Ket_Qua_Hoc` trả đúng thứ tự `[OK2, MATKHOA]` và bảo toàn đủ `dossier_id`, `bo3_key`, `trang_thai`, `ly_do`, `ghi_chu` khớp `Ket_Thuc_Hoc` ngay cả khi `Ghi_Run_Log` gặp Sheets 429. Giữ nguyên live `WF-H` stub (`pJY9TK6OO25FYA9I`, `active=true`) và `WF-Hoc` (`NcrMlVEJcW1X4pTf`, `active=false`). | `HOC_LOCK_URL` live: **`khớp http://web:8091`**. Live n8n: exec `24300`/`24301` (rơi trường trước vá), exec `24297`/`24298` (429 mất metadata trước vá), exec `24317`/`24318` (đúng thứ tự & đủ trường sau vá). Hồi quy cục bộ: `node test/thu_hoan_chinh.js` đạt (nhánh C2/C3 giữ nguyên), `node test/thu_hoc_tu_dong.js` đạt, **`npm run kiem` 37/37 bộ (18.8s)**, `node test/kiem_so.js` đạt. | Shared CLI/OAuth Google Sheets đạt hạn mức `300 read/min` khi chạy dồn 3 lượt nên `gsheets readonly read` lại bảng TEST `18qBdeJqNpmiRPpEXYvNEelSseAZSAcKOHjWit3YTLAs` và `run2` bị `429` tạm thời. `TTQT_HOC_LOCK_TEST` trả `401` trên `web-test` nên đã chạy nhánh khóa bằng `http://web:8091` chỉ với khóa giả lập `TEST-HK-*` (0 hồ sơ thật, 0 ghi Sheets live). | Đã vá đủ 3 điểm (`Gom_Ket_Qua_Hoc`, `Co_Quyen_Ghi_Hoc → Ket_Thuc_Hoc`, định dạng `AxiosError`) và xác nhận bằng exec `24317`/`24318` + 37/37 bộ kiểm. Đã xóa sạch toàn bộ workflow nháp `WF-TEST_HK_*` (0 còn sót). | Bàn giao SHA cho Codex rà diff bản vá `WF-Hoc_Tu_Dong.json` (48 node), gộp PR #16 khi duyệt, và lưu ý **thứ tự publish khi bật thật**: cập nhật & publish `WF-Hoc_Tu_Dong` (`NcrMlVEJcW1X4pTf`) **trước** rồi mới áp diff & publish `WF-H_Theo_Doi_Hoan_Chinh` (`pJY9TK6OO25FYA9I`). |
| 30/12/2026 | Codex | B9 rà bàn giao live | Đối chiếu e31670b, PR #16 và diff nối workflow. Cập nhật sổ, thứ tự quay lui WF-H trước WF-Hoc và tiêu chí kiểm đầu ra bản nối trên cùng nhánh | CI Linux/Windows của e31670b 4/4. Bằng chứng khóa VM do Worker cung cấp, exec 24267/24272 | Cloud GET n8n trả 401. Chưa có bằng chứng HOC_LOCK_URL live hoặc hai bộ chạy xuyên bản nối. Nhánh done của Chia_Tung_Bo chưa có node trả kết quả rõ ràng | Làm rõ ca hai bộ và đối chiếu Run_Log trên nháp TEST | Chờ hậu kiểm và duyệt riêng gộp PR #16, publish bản nối có thể chạy hồ sơ thật. |
| 30/12/2026 03:25 UTC | Antigravity (Worker) | B9 (xác minh `web` live `2.3.0` + gắn `TTQT_HOC_LOCK`) | Nhánh `ag/tu-hoc-b9-release` (PR #16): (1) Chủ VM đã cập nhật `web` live lên `2.3.0` (kèm `docker-compose.override.yml` truyền `TTQT_HOC_LOCK_SECRET` riêng, giữ nguyên `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`) và tạo credential prod `TTQT_HOC_LOCK` (`id=GDWZlz1OHw0eB5jv`, `Header Auth`, `x-ttqt-khoa-noi-bo`, không đưa secret ra Git/log/chat/Sheets); (2) Kiểm không khóa từ `n8n` live (exec `24267`, nháp tạm đã xóa): `POST http://web:8091/hoc/claim` → **`HTTP 401 {"claimed":false,"loi":"sai_khoa_noi_bo"}`** (đổi từ `404` trên `2.2.x`); (3) Kiểm vòng đời khóa thật bằng **đúng 3 node HTTP của `WF-Hoc_Tu_Dong.json`** + `TTQT_HOC_LOCK` (`GDWZlz1OHw0eB5jv`) sang `http://web:8091` (exec `24272`, nháp tạm đã xóa): `Yeu_Cau_Khoa_Hoc` → `claimed=true` (`owner-P1`, TTL 900s), `Xac_Nhan_Khoa_Hoc` → `cho_phep=true`, `Tranh_Chap_Owner2` (cùng `bo3_key`, `owner-P2`) → `claimed=false`, `Gia_Han_Khoa_Hoc` → `ok=true`, `Kiem_Gia_Han_Khoa` → `_mat_quyen_khoa=false`, `Tra_Khoa_Hoc` → `ok=true, trang_thai=da_hoc`; (4) Gắn `TTQT_HOC_LOCK` (`id=GDWZlz1OHw0eB5jv`) vào 3 node khóa của `WF-Hoc_Tu_Dong` live (`NcrMlVEJcW1X4pTf`, **GIỮ TẮT `active=false`**, `updatedAt=2026-12-30T03:25:35.108Z`, `versionId=bca6e201-25db-4390-9291-e83fe9b6e1f6`, 47 node). Giữ nguyên `WF-H` stub. | **Chạy thật n8n live → `web:8091` `2.3.0`:** exec `24267` (không khóa `401`), exec `24272` (claim `200`, tranh chấp `claimed=false`, gia hạn `200`, chốt `da_hoc` `200`); `NcrMlVEJcW1X4pTf` cập nhật `HTTP 200` (`active=false`). `node test/kiem_so.js` đạt 16/16. | — | Đã hoàn tất cả 2 cổng triển khai hạ tầng VM `web` `2.3.0` và binding `TTQT_HOC_LOCK` prod. | Chỉ còn 1 bước cấu hình không bí mật cuối cùng trước khi người dùng duyệt bật luồng thật: thêm dòng **`HOC_LOCK_URL = http://web:8091`** vào `Config_He_Thong` live (giữ trống `GITHUB_DISPATCH_URL` cho tới khi có PAT prod riêng cho `TTQT`), sau đó Codex gộp PR #16 và người dùng duyệt áp bản diff nối `WF-H` (`pJY9TK6OO25FYA9I`) → `NcrMlVEJcW1X4pTf`. |
| 30/12/2026 03:07 UTC | Antigravity (Worker) | B9 (hậu kiểm cổng khóa `85e84de` + bàn giao diff nối `WF-H`) | Nhánh `ag/tu-hoc-b9-release` (từ `85e84de`, PR #16): (1) Đối chiếu metadata 4 WF nền + `WF-Hoc` trên `n8n.lehuyntkh.asia` khớp 100% mốc `a796c4c` (`WF-C`/`WF-H`/`WF-LT`/`WF-W` đều `active=true`, `WF-Hoc` `NcrMlVEJcW1X4pTf` `active=false`); (2) Kiểm mạng live `http://web:8091/hoc/claim` (exec `24247`, nháp tạm đã xóa) trả `HTTP 404` xác nhận VM `web` vẫn là bản `2.2.x` (cloud sandbox không có SSH vào VM); (3) Kiểm tên khóa cột A bảng `Config_He_Thong` live (exec `24249`, không đọc/in giá trị bí mật): `has_HOC_LOCK_SECRET=false`, `has_HOC_LOCK_URL=false`, `has_GITHUB_DISPATCH_URL=false` (21 khóa) — sạch, không còn khóa cũ ở Sheets và giữ trống URL production khi mới có PAT TEST; (4) Chạy nghiệm thu thật trên n8n 3.7.4 (exec `24250`, nháp tạm `SVmzhh3MOmQFyZdJ` đã xóa) dùng **đúng 3 node HTTP nguyên bản của `WF-Hoc_Tu_Dong.json@85e84de`** (`Yeu_Cau_Khoa_Hoc`, `Gia_Han_Khoa_Hoc`, `Tra_Khoa_Hoc`) gắn credential `TTQT_HOC_LOCK_TEST` (`NCouXXDIlkis9VnV`) + `HOC_LOCK_URL=http://web-test:8091` từ bảng `Config_He_Thong` TEST cô lập: `Yeu_Cau_Khoa_Hoc` → `claimed=true` (`owner-B1`), `Xac_Nhan_Khoa_Hoc` → `cho_phep=true`, `Tranh_Chap_Owner2` (cùng `bo3_key`) → `claimed=false`, `Gia_Han_Khoa_Hoc` → `ok=true`, `Kiem_Gia_Han_Khoa` → `_mat_quyen_khoa=false`, `Tra_Khoa_Hoc` → `ok=true, trang_thai=da_hoc`; (5) Đồng bộ bản `WF-Hoc_Tu_Dong.json@85e84de` (dùng `httpHeaderAuth`) vào ID live `NcrMlVEJcW1X4pTf` (**GIỮ TẮT `active=false`**, `updatedAt=2026-12-30T03:06:48.648Z`, `versionId=22a1d82e-c27f-408b-ad8b-602e6ca4ca11`, 47 node); (6) Bổ sung bản diff an toàn nối `WF-H` (`Goi_WF_Hoc`) → `NcrMlVEJcW1X4pTf` và phương án quay lui tức thì vào sổ (chưa áp dụng, giữ `WF-H` stub). | **Chạy thật n8n 3.7.4:** exec `24247` (`web:8091/hoc/claim` `404`), exec `24249` (`Config_He_Thong` live sạch 0 khóa cũ), exec `24250` (3 node HTTP nguyên bản `85e84de` + `TTQT_HOC_LOCK_TEST` → claim `200`, tranh chấp `claimed=false`, gia hạn `200`, chốt `da_hoc` `200`); cập nhật `NcrMlVEJcW1X4pTf` `HTTP 200` (`active=false`). **Kết hợp bằng chứng trước trên `web-test:8091` + `TTQT-TEST`:** exec `24156`/`24162` (TTL 30s→`409`, Sheets `0→0`), exec `24125`/`24126`/`24143`/`24144` (`TTQT-TEST#2`, Sheets `1→1`). **Cục bộ:** `node test/thu_nghiem_thu_b9.js` 4/4 nhóm (`PL → BC → QĐ`), `node test/kiem_so.js` 16/16. | Thiếu quyền SSH quản trị VM từ cloud sandbox nên chưa tự chạy được lệnh cập nhật `web` live `2.2.x → 2.3.0`, chưa có credential prod `TTQT_HOC_LOCK` (còn giữ `TTQT_HOC_LOCK_TEST` riêng) và chưa có PAT prod `TTQT` cho `GitHub_TTQT_PR`. (Lưu ý phụ: lệnh `gdrive mutate trash` file bảng TEST rỗng `TTQT_B9_85e84de_TEST` gặp `403 rateLimitExceeded` tạm thời của dự án CLI dùng chung, file chỉ chứa 1 dòng `HOC_LOCK_URL=http://web-test:8091`, không chứa bí mật). | Đã chứng minh trọn vẹn 3 node khóa `85e84de` bằng credential `TTQT_HOC_LOCK_TEST`, đồng bộ `NcrMlVEJcW1X4pTf` (giữ tắt), ghi sẵn diff nối `WF-H` & phương án quay lui, và giữ nguyên `WF-H` stub. | Chủ VM chạy cập nhật `web` `2.3.0` + tạo credential prod `TTQT_HOC_LOCK` (Header Auth `x-ttqt-khoa-noi-bo` khớp `TTQT_HOC_LOCK_SECRET` của `web` VM) + đặt `HOC_LOCK_URL=http://web:8091` trong `Config_He_Thong` live (giữ trống `GITHUB_DISPATCH_URL` nếu chưa có PAT prod), rồi báo lại để chạy hậu kiểm cuối trước khi áp diff nối `WF-H` → `NcrMlVEJcW1X4pTf`. |
| 30/12/2026 02:51 UTC | Codex | B9 kiểm cổng khóa trên n8n cô lập | PR #16, nhánh ag/tu-hoc-b9-release. Thử ba HTTP node từ 96ca131 trên n8n 3.7.4 và web 2.3.0 với SQLite tạm, credential fixture, giữ chặn env của n8n. Bản thử dừng ngay khi HTTP lỗi để chẩn đoán | n8n import credential/workflow đạt. Claim, gia hạn và chốt đạt khi đi thẳng tới web-test. Bộ kiểm 37/37 đạt trên 96ca131, CI Linux/Windows đạt. 9/9 CI của lượt 79e5f41 đạt, gồm trình duyệt và bộ cài | Proxy Cloud bắt nhầm kết nối web-test trong container thử, trả ENETUNREACH | Loại đích nội bộ khỏi proxy trong container thử. Ghi cách kiểm NO_PROXY vào brief. | Chờ kiểm trên VM thực tế và bộ PL → BC → QĐ trên tài nguyên TEST. |
| 30/12/2026 02:36 UTC | Codex | B9 hậu kiểm triển khai | Nhận bằng chứng a796c4c. Đổi ba HTTP node khóa sang Header Auth, giới hạn URL nội bộ và chặn chuyển hướng. Cập nhật bảng B1–B9, tài liệu cài đặt và brief trên cùng nhánh ag/tu-hoc-b9-release | npm ci, npm run kiem 37/37, baseline 0 ca chưa đạt, TEST-DS06 khớp 26 dòng, TypeScript, Vite và Playwright đạt. Ca 401, chống trùng và hết hạn chạy với fixture TEST | Cloud đọc API n8n live trả 401 và thiếu kênh quản trị VM. Lượt Playwright đầu hết giờ chờ form trên mobile; lượt chạy riêng đạt | Đã xử lý phần cấu hình workflow trong Git. Antigravity báo bốn workflow nền hoạt động và WF-Hoc đang tắt | Dùng brief cập nhật web, gắn credential TEST, kiểm lại và bàn giao diff nối ID live. |
| 30/12/2026 02:17 UTC | Antigravity (Worker) | B9 (triển khai 2.3.0 từ `main@59f2bf2`) | Nhánh `ag/tu-hoc-b9-release` (từ `e4c108d`): (1) **Sao lưu đủ 4 workflow live bản `2.2.x` trước khi sửa** (lưu ngoài kho Git để không lộ `Kiem_Khoa` hash): `WF-C_Soan_Bao_Cao` (`d8yfSNKryWlEPoIw`, `2026-12-25T06:15:50.761Z`, `fe33936f-5362-4387-a64b-4ff042f63b1d`, 27 node), `WF-H_Theo_Doi_Hoan_Chinh` (`pJY9TK6OO25FYA9I`, `2026-12-25T02:40:06.640Z`, `19af6080-a235-4f40-827e-659842269369`, 19 node), `WF-LT_Luu_Tru` (`viVwayrH5AaEVMsJ`, `2026-12-25T06:37:57.694Z`, `742efa8b-a621-4566-80f5-47aa29a577df`, 72 node), `WF-W_Giao_Dien` (`7k1l66pdIa0jvFPP`, `2026-12-25T06:15:26.708Z`, `7db61339-aebd-4103-a338-f1445906c46c`, 43 node); xác nhận không có sai lệch live ngoài bản nền `25/12/2026`. (2) **Đồng bộ & publish 4 workflow nền từ `main@59f2bf2` trên `n8n.lehuyntkh.asia`:** `WF-C_Soan_Bao_Cao` (`d8yfSNKryWlEPoIw`, `active=true`, 27 node, `updatedAt=2026-12-30T02:16:45.346Z`, `versionId=576dfa07-30b6-414d-acb2-44d6f5b3a4b9`); `WF-H_Theo_Doi_Hoan_Chinh` (`pJY9TK6OO25FYA9I`, `active=true`, 22 node, **giữ stub B3 `Goi_WF_Hoc.js`**, `updatedAt=2026-12-30T02:16:47.505Z`, `versionId=1d14ce41-0fc1-477d-9fe7-413cd0e61316`); `WF-LT_Luu_Tru` (`viVwayrH5AaEVMsJ`, `active=true`, 75 node, `updatedAt=2026-12-30T02:16:48.822Z`, `versionId=cae25bac-a45b-4ef8-9bd5-60a6036d2607`); `WF-W_Giao_Dien` (`7k1l66pdIa0jvFPP`, `active=true`, 71 node, **bảo toàn `Kiem_Khoa` SHA-256 live & `webhookId`**, gắn `GitHub_TTQT_PR` `id=4VwSwTA4LzEntn9g`, `updatedAt=2026-12-30T02:16:50.235Z`, `versionId=d4527fd6-2279-4128-8a39-7becbac1f64b`). (3) **Nhập `WF-Hoc_Tu_Dong` với ID thật trên n8n live (GIỮ TẮT `active=false`):** `id=NcrMlVEJcW1X4pTf`, 47 node, `updatedAt=2026-12-30T02:17:11.852Z`, `versionId=490ac51f-c183-40ed-adcd-d14dd181add0`, khớp đủ 3 credential (`GDrive_TTQT`, `Gemini_TTQT_Free`, `GSheets_TTQT`). Không chạy hồ sơ thật, không dọn dữ liệu, không dùng PAT TEST cho live. | `POST /webhook/ttqt-giao-dien` không kèm khóa trả `200 {"nhanh":5,"loi":"sai_khoa"}` xác nhận `WF-W` 71 node đã active và `Kiem_Khoa` live còn nguyên hiệu lực; 4/4 workflow nền `active=true`, `WF-Hoc_Tu_Dong` (`NcrMlVEJcW1X4pTf`) `active=false`; `node test/kiem_so.js` đạt 16/16. **Khôi phục nếu cần:** nhập lại 4 JSON sao lưu `2.2.x` (`versionId` ghi ở cột Đã làm) và giữ `WF-H` stub. | 2 blocker đúng mục 3 khiến **phải giữ `WF-H` stub và giữ `WF-Hoc` (`NcrMlVEJcW1X4pTf`) tắt**: (a) Cloud sandbox không có SSH vào VM nên chưa tự cập nhật container `web` live `2.2.x → 2.3.0` (chủ VM cần chạy cập nhật); (b) 3 node HTTP khóa nội bộ trong `WF-Hoc_Tu_Dong` (`Yeu_Cau_Khoa_Hoc`, `Gia_Han_Khoa_Hoc`, `Tra_Khoa_Hoc`) hiện vẫn đọc `hoc_lock_secret` qua `Config_He_Thong`/item JSON, chưa chuyển sang credential `httpHeaderAuth` riêng (và chưa có credential khóa prod riêng trên n8n). Ngoài ra `GitHub_TTQT_PR` (`4VwSwTA4LzEntn9g`) hiện vẫn là PAT của `TTQT-TEST` và `Config_He_Thong` live chưa đặt `GITHUB_DISPATCH_URL` nên đường B8 giữ chờ an toàn. | Hoàn tất triển khai nền 4 workflow `WF-C`/`WF-H`/`WF-LT`/`WF-W` + nhập `WF-Hoc` (`NcrMlVEJcW1X4pTf`) an toàn; giữ nguyên stub `WF-H` và `WF-Hoc` tắt theo đúng điều kiện an toàn mục 3. | Bàn giao `ag/tu-hoc-b9-release` cho Codex kiểm và cập nhật sổ. Bước tiếp theo để bật `WF-Hoc`: (1) Chủ VM chạy cập nhật `web` lên `2.3.0` + tạo credential `httpHeaderAuth` khóa nội bộ prod trên n8n; (2) Chuyển 3 node khóa của `WF-Hoc_Tu_Dong` sang credential `httpHeaderAuth` riêng (bỏ đọc secret từ Sheets/item JSON), rồi kiểm bằng hồ sơ TEST trước khi thay stub `WF-H` bằng ID `NcrMlVEJcW1X4pTf`. |
| 30/12/2026 01:56 UTC | Codex | B9 triển khai | Người dùng duyệt toàn đợt, PR #15 đã gộp vào main 59f2bf2 | HEAD PR 19657ae sạch, bốn CI mới đạt, bộ CI mã 757a0fe đạt 9/9. Đối chiếu main trên origin sau merge | Cloud n8n GET workflow trả 401, chưa có quyền quản trị VM trong phiên | Đã gộp và lưu brief triển khai theo phạm vi duyệt. Chưa cập nhật/publish/đổi stub | Antigravity dùng kết nối quản trị bên VM, chạy brief và trả SHA bằng chứng. |
| 30/12/2026 01:51 UTC | Codex | B9 chốt nghiệm thu TEST | Tích hợp bàn giao 13362fc vào PR #15, đối chiếu hai ca khóa với yêu cầu nghiệm thu | Theo exec 24156 một owner thắng, gia hạn/chốt đúng. Exec 24162 hết hạn trả 409, Ghi_De_Xuat không chạy, Sheets 0→0. CI 757a0fe đạt 9/9 | Phần tích hợp trên VM đang vận hành và publish chưa thực hiện | Các cổng TEST đã đạt. Bằng chứng runtime do Worker chạy trên nháp cô lập | Chờ người dùng duyệt riêng gộp main, cập nhật VM và publish. Giữ WF-H stub tới khi triển khai được duyệt. |
| 30/12/2026 01:49 UTC | Antigravity (Worker) | B9 (chốt ca khóa thật `web-test:8091`) | Nhánh `ag/tu-hoc-b9` (trên `757a0fe`, PR #15): dùng credential Header Auth `TTQT_HOC_LOCK_TEST` (`id=NCouXXDIlkis9VnV`, `x-ttqt-khoa-noi-bo`, không đưa secret ra output/Git/log/chat) chạy 2 nháp tạm cô lập từ n8n 3.7.4 sang `http://web-test:8091` (`2.3.0`) và bảng Google Sheets TEST cô lập (đã xóa cả 2 nháp và dọn bảng sau kiểm): (1) **Vòng đời khóa & tranh chấp cùng `bo3_key` (exec `24156`):** `POST /hoc/claim` (`owner-A1`, TTL 60s) → `HTTP 200 claimed=true`; `POST /hoc/claim` (`owner-A2`, cùng `bo3_key`) → `HTTP 200 claimed=false` (`owner_id=owner-A1`, đúng 1 owner thắng); `POST /hoc/gia-han` (`owner-A1`, TTL 120s) → `HTTP 200 ok=true` (đẩy `expires_at`); `POST /hoc/xong` (`da_hoc`) → `HTTP 200 ok=true, trang_thai=da_hoc`; `POST /hoc/claim` (`owner-A3` sau `da_hoc`) → `HTTP 200 claimed=false, da_hoc=true`. (2) **Ca hết hạn TTL `409` không ghi Sheets (exec `24162`):** đọc `De_Xuat_Quy_Tac` TEST trước = **`0` dòng** → `POST /hoc/claim` (`owner-EXP1`, TTL 30s) → `HTTP 200 claimed=true` → chờ thật **33 giây** → `Gia_Han_Khoa_Hoc` (`POST /hoc/gia-han`) trả **`HTTP 409`** → `Kiem_Gia_Han_Khoa` trả `_mat_quyen_khoa=true, _can_ghi=false, ly_do=mat_quyen_khoa_truoc_khi_ghi:409` → `Co_Quyen_Ghi_Hoc` bỏ qua `Ghi_De_Xuat` (`ran=false`) → `POST /hoc/xong` (`da_hoc`) trên khóa hết hạn cũng trả **`HTTP 409`** → đọc lại `De_Xuat_Quy_Tac` TEST sau = **`0` dòng**. Giữ nguyên `WF-H` stub, PR #15 nháp, hệ thống vận hành, PR `TTQT-TEST#1` & `#2`. | **Chạy thật n8n 3.7.4 + `web-test:8091` + Sheets TEST:** exec `24156` (claim `200`, tranh chấp cùng `bo3_key` `claimed=false`, gia hạn `200`, chốt `da_hoc` `200`, claim lại `da_hoc=true`); exec `24162` (TTL 30s chờ 33s → `/hoc/gia-han` `409`, `/hoc/xong` `409`, `Ghi_De_Xuat ran=false`, Sheets TEST trước = `0` dòng / sau = `0` dòng). `node test/kiem_so.js` đạt 16/16. | — | Hoàn tất 100% các cổng nghiệm thu runtime B9 (GitHub `TTQT-TEST`, Sheets TEST đọc lại, `web-test:8091` có xác thực & fencing `409`). | Bàn giao `ag/tu-hoc-b9` cho Codex tổng hợp vào PR #15 (giữ ở dạng nháp, giữ `WF-H` stub) và trình người dùng duyệt riêng trước khi gộp `main`, cập nhật VM `2.3.0` và publish n8n. |
| 30/12/2026 01:38 UTC | Codex | B9 Sheets TEST | Tích hợp 6428ef0. Thêm kiểm hồi quy columns.schema trên bốn node Google Sheets appendOrUpdate | Bằng chứng Worker 24143/24144: 1 dòng chuyển da_duyet → da_mo_pr, giữ người duyệt và link TTQT-TEST#2; lần 2 không ghi. Codex chạy 37/37 bộ, TEST-DS06 khớp 26 dòng | Chưa có Header Auth khóa cho web-test; Cloud đọc API n8n trả 401 | Sheets đạt, giữ stub trong khi chờ ca khóa xác thực | Tạo credential Header Auth TEST tên TTQT_HOC_LOCK_TEST với header x-ttqt-khoa-noi-bo và secret của riêng web-test. Chỉ gắn trong workflow nháp TEST; gửi lại bằng chứng theo brief cổng khóa. |
| 30/12/2026 01:35 UTC | Antigravity (Worker) | B9 (đọc lại Sheets TEST + kiểm cửa khóa) | Nhánh `ag/tu-hoc-b9` (trên `e7e3555`, PR #15): (1) Tạo bảng Google Sheets TEST cô lập (tách hoàn toàn khỏi bảng vận hành, đã dọn sau kiểm) gồm `Config_He_Thong` + `De_Xuat_Quy_Tac` (1 dòng `TEST-DX-01`, `trang_thai=da_duyet`, `nguoi_quyet=Quản trị TEST`); (2) Chạy nhánh đối soát `WF-W` thật trên n8n 3.7.4 bắt lỗi thật `UserError: Could not get parameter "columns.schema"` (exec `24138`) trên `DX_Ghi_Da_Mo_PR` → rà toàn kho và vá đủ **4 node `appendOrUpdate`** thiếu `columns.schema: []` (`DX_Ghi_Quyet`, `DX_Ghi_Tu_Choi`, `DX_Ghi_Da_Mo_PR` trong `workflows/WF-W_Giao_Dien.json` và `Ghi_De_Xuat` trong `workflows/WF-Hoc_Tu_Dong.json`); (3) Chạy lại nhánh đối soát `WF-W` thật 2 lượt (nháp tạm `fF81Pzb1Vyc6bj4U` đã xóa, không gửi lại dispatch, giữ nguyên `TTQT-TEST#1` & `#2`): **Lượt 1 (exec `24143`)** trước = `1` dòng (`da_duyet`, `Quản trị TEST`) → `DX_Ghi_Da_Mo_PR` ghi thật → đọc lại sau = `1` dòng (`da_mo_pr`, giữ nguyên `nguoi_quyet=Quản trị TEST`, `ghi_chu_quyet` có `PR #2: https://github.com/lehuyntkh-arch/TTQT-TEST/pull/2`); **Lượt 2 (exec `24144`)** `can_cap_nhat=false`, bỏ qua ghi (`DX_Ghi_Da_Mo_PR ran=false`), đọc lại vẫn đúng `1` dòng không trùng; (4) Kiểm `list_credentials` trên n8n (13 mục) cho cửa khóa `web-test:8091`. Giữ nguyên stub `WF-H`, bảng vận hành, VM & n8n live. | **Chạy thật n8n + Sheets TEST:** exec `24143` (1→1 dòng, `da_duyet → da_mo_pr`, giữ nguyên người duyệt, có URL `TTQT-TEST#2`), exec `24144` (1→1 dòng, không ghi trùng); **Hồi quy cục bộ:** `npm run kiem` 37/37 bộ, `node test/chay.js` `TEST-DS06` 26 dòng, `node test/kiem_so.js` 16/16. | (a) Lỗi thật n8n 3.7.4: 4 node Google Sheets `appendOrUpdate` thiếu `columns.schema: []` (exec `24138`); (b) Điểm chặn mục 1 cửa khóa `web-test:8091`: n8n live (`list_credentials` 13 mục) chưa có credential Header Auth chứa `TTQT_HOC_LOCK_SECRET` (`x-ttqt-khoa-noi-bo`) của container `web-test`, nên chưa thể gọi `/hoc/claim` có xác thực mà không đưa secret vào chat/log/Sheets. | Đã vá dứt điểm (a) trên cả 4 node ở `WF-W` & `WF-Hoc` và xác minh ghi/đọc lại Sheets thành công qua exec `24143`/`24144`. | Bàn giao `ag/tu-hoc-b9` cho Codex tích hợp bản vá `columns.schema` vào PR #15. Để chốt nốt ca mục 1 từ n8n sang `web-test:8091`: người dùng tạo 1 credential Header Auth TEST trên n8n (`Name = x-ttqt-khoa-noi-bo`, `Value = <LOCK_SECRET của web-test>`) rồi báo lại; vẫn giữ stub `WF-H`, chưa merge `main`/cập nhật VM/publish n8n. |
| 30/12/2026 01:29 UTC | Codex | B9 kết nối GitHub qua n8n | Tích hợp 5dab3a6, bỏ biến ngày không còn dùng, thêm hồi quy tối đa 10 trường và trả lỗi HTTP lồng | GitHub xác minh TTQT-TEST#2 mang nhãn duyet-quy-tac, SHA d7876a5. Hai lượt Actions 52653762582 và 52653921469 đều thành công. 37/37 bộ, TEST-DS06 | Bằng chứng Worker chỉ xác nhận node đối soát trả da_mo_pr, chưa đọc lại dòng Sheets. Cổng khóa web-test đã trả 401 khi thiếu khóa, chưa có ca xác thực thật | GitHub và credential TEST đã được kiểm thực tế. Giữ stub WF-H | Nghiệm thu hai ca cuối theo prompt B9 cổng khóa. Chờ duyệt gộp/publish/VM riêng. |
| 30/12/2026 01:23 UTC | Antigravity (Worker) | B9 (nghiệm thu thật `TTQT-TEST` + `web-test:8091`) | Nhánh `ag/tu-hoc-b9` (trên `6c0c028`, PR #15): (1) Xác nhận `web-test:8091` (`2.3.0`) thông mạng Docker với `n8n` (exec `24076`, nháp tạm đã xóa): `POST /lan` → `HTTP 200 {"lan":1}`, `POST /hoc/claim` thiếu khóa → `HTTP 401 {"claimed":false,"loi":"sai_khoa_noi_bo"}`; (2) Xác nhận credential `GitHub_TTQT_PR` (`id=4VwSwTA4LzEntn9g`) trên n8n đọc đúng `TTQT-TEST#1` (`TEST-DX-BOOT`, SHA `7cb1eb1ab28288753f79bddc65f07be140b2437c`, exec `24103`, `HTTP 200`), giữ nguyên PR #1; (3) Kiểm đủ ca âm thật trên n8n: đối soát trước khi có PR (exec `24104`, `HTTP 200`, `body: []` → giữ `da_duyet`), đích sai `TTQT-TEST-SAI-999` (`HTTP 404`), lỗi `401`/`403` (exec `24077`/`24105` → giữ `da_duyet`); (4) Bắt và vá **2 lỗi thật** trong `WF-W`: bỏ `ngay_duyet` tự sinh khỏi `client_payload` ở `nodes/WF-W/Chuan_Bi_Dispatch_B8.js` & `Chuan_Bi_Thu_Lai_PR.js` (còn đúng 10 thuộc tính theo giới hạn GitHub `repository_dispatch`), sửa `nodes/WF-W/Ket_Thu_Lai_PR.js` trích `inp.error.message` thay `[object Object]`, đồng bộ `workflows/WF-W_Giao_Dien.json` & `npm run ban-do`; (5) Chạy thật **dispatch #1 `TEST-DX-01`** (exec `24125`, `HTTP 204`) → GitHub Actions `TTQT-TEST` mở **PR #2** (`[TEST-DX-01] Cập nhật mới QT-02`, nhánh `de-xuat/test-dx-01`, SHA `d7876a52b24a0b948270365d04dc10cca3278e46`), `Xac_Minh_PR_B8` trả `da_xac_minh_pr: true`, `trang_thai: "da_mo_pr"`; (6) Chạy thật **gửi lặp dispatch #2 `TEST-DX-01`** (exec `24126`, `HTTP 204`, chờ 35s) → vẫn đúng **1 PR (`#2`)** và **giữ nguyên SHA `d7876a52b24a0b948270365d04dc10cca3278e46`**. Xóa sạch mọi workflow nháp tạm. Giữ nguyên toàn bộ hệ thống đang vận hành & stub `WF-H`. | **Chạy thật n8n + GitHub `TTQT-TEST`:** `web-test:8091` `/lan` `200` & `/hoc/claim` không khóa `401`; `GET TTQT-TEST#1` `200`; đối soát trước `200 []` giữ `da_duyet`; đích sai `404`; dispatch #1 `204` mở PR #2 + đối soát `da_mo_pr`; dispatch #2 gửi lặp `204` vẫn 1 PR #2 giữ nguyên SHA `d7876a52b24a0b948270365d04dc10cca3278e46`. **Hồi quy cục bộ:** `npm run kiem` 37/37 bộ (18.5s), `node test/chay.js` `TEST-DS06` 26 dòng, `node test/kiem_so.js` 16/16. | Phát hiện qua chạy thật: (a) `client_payload` gửi 11 thuộc tính bị GitHub trả `422 No more than 10 properties are allowed; 11 were supplied` (exec `24123`); (b) `Ket_Thu_Lai_PR.js` hiển thị `[object Object]` khi `AxiosError` lồng object. | Đã vá cả (a) & (b) và kiểm chứng bằng exec `24125`/`24126` thành công (`204`). Lưu ý người dùng thu gọn lại quyền PAT `TTQT-TEST` về đúng `Contents: Read and write` + `Pull requests: Read` sau khi nghiệm thu. | Bàn giao nhánh `ag/tu-hoc-b9` cho Codex tích hợp bản vá 10 thuộc tính vào PR #15 và xin người dùng duyệt riêng trước khi gộp `main`, cập nhật VM `2.3.0` và publish n8n. Giữ stub `WF-H` cho tới khi kiểm lượt `/hoc/claim` thật có secret trên `web-test:8091` (không gửi secret qua chat). |
| 29/12/2026 23:02 UTC | Antigravity (Worker) | B9 (nghiệm thu 6c0c028) | Nhánh `ag/tu-hoc-b9` (fast-forward lên `origin/feat/tu-hoc-tu-dong@6c0c028`, PR #15): (1) Kiểm nhập bản nháp cô lập `WF-W_Giao_Dien.json` (`6c0c028`, 71 node, 3 node GitHub gắn `GitHub_TTQT_PR` `id=GitHubTTQTPR0001`) lên n8n 3.7.4 (`WF-TEST_B9_W_Giao_Dien_6c0c028`, `id=xMVuisHFTy8uxrEg`, `active=false`) đạt `HTTP 200` rồi xóa (`HTTP 200`); (2) Kiểm lại `list_credentials` trên `n8n.lehuyntkh.asia` (12 credential, chưa có `GitHub_TTQT_PR`); (3) Chạy probe cô lập trên n8n live (exec `23964`, nháp tạm `XZziTHdZyQxCBCOJ` đã xóa) gọi `POST http://web:8091/hoc/claim` nhận `HTTP 404`; (4) Kiểm quyền `gh` với `lehuyntkh-arch/TTQT-TEST` nhận `Resource not accessible by integration` (OAuth phiên chỉ gắn cho `TTQT`). Giữ nguyên toàn bộ hệ thống vận hành, không dùng repo chính `TTQT`, giữ nguyên PR `TTQT-TEST#1` và stub `WF-H`. | Nhập nháp `WF-W` `6c0c028` có `id=GitHubTTQTPR0001` đạt `HTTP 200`; `npm run kiem` đạt 37/37 bộ (17.4s); `node test/chay.js` đạt (`TEST-DS06` 26 dòng); `node test/kiem_so.js` đạt 16/16; exec `23964` xác nhận `http://web:8091/hoc/claim` vẫn `HTTP 404`. | Còn 2 điểm chặn hạ tầng phía môi trường TEST chưa được cấp nên chưa chạy được lượt thật `TEST-DX-01` và `/hoc/claim` từ n8n: (1) Trên `n8n.lehuyntkh.asia` chưa tạo credential `GitHub_TTQT_PR` (Header Auth `Authorization: Bearer <PAT_TTQT-TEST>`); (2) Container `web` chung mạng Docker với n8n vẫn là bản `2.2.x` (`/hoc/claim` trả `404`), chưa có `web` TEST `2.3.0`. | Đã xác minh bản nháp `WF-W` `6c0c028` nhập sạch và giữ nguyên ràng buộc an toàn. | Người dùng tạo credential `GitHub_TTQT_PR` (PAT chỉ cấp cho `lehuyntkh-arch/TTQT-TEST`) trên giao diện n8n và bật container `web` TEST `2.3.0` (hoặc cấp URL nội bộ `web-test:8091`), sau đó báo lại để Antigravity chạy dứt điểm `TEST-DX-01` (dispatch, gửi lặp, đối soát `da_duyet → da_mo_pr`) và ca khóa/TTL thật trên n8n. |
| 29/12/2026 22:58 UTC | Codex | B9 GitHub TEST | Chủ repo bật quyền Actions tạo PR trên TTQT-TEST. Gửi lại TEST-DX-BOOT hai lần, chỉ trên repo TEST | Run 52632115146 phục hồi sau push và mở PR nháp TTQT-TEST#1. Run 52632208631 thành công, vẫn đúng một PR, nhãn duyet-quy-tac, SHA 7cb1eb1 giữ nguyên | Còn thử gọi qua credential n8n TEST, đối soát cập nhật Sheets và khóa trên web TEST 2.3.0 | Đã xác nhận dispatch, phục hồi và gửi lặp trên GitHub thật | Antigravity dùng TEST-DX-01 (riêng với TEST-DX-BOOT) theo prompt credential. |
| 29/12/2026 22:51 UTC | Codex | B9 GitHub TEST | Xác minh repo riêng tư lehuyntkh-arch/TTQT-TEST, push fixture main 7cee69e. Gửi dispatch TEST-DX-BOOT vào repo TEST | Actions 52631175800 chạy và đẩy nhánh de-xuat/test-dx-boot tại 7cb1eb1, sinh QT-02 | GitHub Actions is not permitted to create or approve pull requests. API Actions Settings trả 403 | Nhánh TEST giữ nguyên để thử lại khi bật quyền tạo PR. Không chạy dispatch trên repo chính | Chủ repo bật Allow GitHub Actions to create and approve pull requests chỉ trên TTQT-TEST. Codex gửi lại TEST-DX-BOOT, kiểm đúng 1 PR và SHA giữ nguyên. Antigravity tiếp tục n8n TEST bằng ID TEST-DX-01 và credential riêng. |
| 29/12/2026 16:19 UTC | Codex | B9 repo TEST | Người dùng đồng ý tạo TTQT-TEST riêng tư. GitHub GraphQL và REST từ chối tạo repo bằng kết nối hiện tại. Đã chuẩn bị gói TTQT-TEST-seed.zip với workflow Actions PR khung, script từ PR #15 và quy tắc giả lập | Bare repo TEST sinh QT-02, gửi lặp giữ SHA. Container n8n 3.7.4 cô lập publish WF-W thành công với vỏ credential có ID | GitHub 403 Resource not accessible by integration, repo TEST chưa tồn tại | Không dùng repo chính để dispatch. Gói khởi tạo chỉ có dữ liệu giả lập | Chủ tài khoản tạo repo rỗng riêng tư TTQT-TEST và cấp quyền repo đó cho phiên. Sau đó đẩy fixture, gắn credential TEST và chạy brief B9. |
| 29/12/2026 16:16 UTC | Codex | B9 CI và bàn giao runtime | Nhận bằng chứng fba983b. Tái hiện cài mới lỗi publish với credential GitHub không ID trên n8n 3.7.4 cô lập. Sửa 082d411 dùng ID ổn định và ca kiểm đủ vỏ credential | npm run kiem 37/37, CI 082d411 9/9 gồm Bash/PowerShell trọn bộ | Còn thiếu repo GitHub TEST, credential có token TEST và web TEST 2.3.0 cùng mạng n8n | CI đã xanh. Theo log Worker, node chuẩn bị và đối soát chạy thật không cần env; dispatch và cổng khóa chưa chạy đầu-cuối | Chốt repo TEST trước, gắn credential và dựng web TEST riêng theo brief. Ở VM cũ, kiểm mapping ID trước khi nhập/publish WF-W. |
| 29/12/2026 16:08 UTC | Antigravity (Worker) | B9 (nghiệm thu credential 1179c51) | Nhánh `ag/tu-hoc-b9` (fast-forward lên `origin/feat/tu-hoc-tu-dong@1179c51`, PR #15): (1) Đối chiếu lại `updatedAt` 7 WF live (`WF-C`/`WF-C1..C3`/`WF-H`/`WF-W`/`WF-LT`) giữ nguyên mốc `25/12/2026`, không đụng hệ thống vận hành; (2) Kiểm `workflows/WF-W_Giao_Dien.json` (71 node): 0 tham chiếu `$env`/`process.env`, đúng 3 node (`Goi_GitHub_Dispatch`, `Goi_GitHub_Dispatch_Thu_Lai`, `Tra_Cuu_PR_GitHub`) dùng `httpHeaderAuth` tên `GitHub_TTQT_PR`; nhập bản nháp cô lập `WF-TEST_B9_W_Giao_Dien_1179c51` (`id=JGIoHg7eDbrQqCG2`, 71 node, `active=false`) lên n8n 3.7.4 đạt `HTTP 200` rồi xóa (`HTTP 200`); (3) Chạy thật trên n8n 3.7.4 live dưới `N8N_BLOCK_ENV_ACCESS_IN_NODE=true` (nháp tạm `8I9bYXmSdyCQrDrg` đã xóa, exec `23521` `status=success`): xác nhận `Chuan_Bi_Thu_Lai_PR`, `Chuan_Bi_Doi_Soat_PR`, `Xac_Minh_PR_B8` chạy không cần `$env`, không lộ token JSON, phân tích đúng `body` danh sách PR chuyển `da_mo_pr`; (4) Kiểm `list_credentials` n8n (12 credential) và `gh repo list lehuyntkh-arch` để tìm repo/credential TEST. Không dùng repo chính `TTQT` thử dispatch, giữ nguyên stub `WF-H`. | **Chạy thật trên n8n live:** nhập nháp `WF-W` 71 node (`HTTP 200`), exec `23521` `status=success` dưới `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`, mạng Docker `n8n → web:8091/lan` `HTTP 200` (exec `23496`, `/hoc/claim` `404` trên web `2.2.x`). **Chạy cục bộ/mô phỏng trên `1179c51`:** `node test/thu_pr_de_xuat.js` đạt 7/7 nhóm (204, đích sai, lỗi GitHub, đối soát PR, bare repo giữ commit Worker); `node test/thu_nghiem_thu_b9.js` đạt 4/4 nhóm (`PL → BC → QĐ PDF`, 2 lượt cùng `bo3_key`, fencing khóa hết hạn `409` 0 dòng ghi, TTL/gia hạn, đổi phiên bản, `429`); `npm run kiem` đạt 37/37 bộ (18.3s); `node test/chay.js` đạt (`TEST-DS06` 26 dòng); `node test/kiem_so.js` đạt 16/16. | 3 điểm chặn môi trường chưa cho phép chạy đầu-cuối thật: (1) Tài khoản `lehuyntkh-arch` chưa có repo GitHub TEST riêng (chỉ có `TTQT` và 4 repo khác); (2) n8n live chưa có credential `GitHub_TTQT_PR` mang PAT phạm vi repo TEST; (3) Chưa có container `web` 2.3.0 TEST riêng chung mạng Docker với n8n (VM đang chạy `web` `2.2.x` nên `/hoc/claim` trả `404`). | Chứng minh trọn vẹn đường không `$env` trên n8n 3.7.4 thật và giữ nguyên ràng buộc không chạm repo chính/VM đang vận hành/stub `WF-H`. | Bàn giao `ag/tu-hoc-b9` cho Codex & người dùng: cần tạo repo GitHub TEST + nhập PAT phạm vi repo TEST vào credential `GitHub_TTQT_PR` trên n8n + dựng container `web` 2.3.0 TEST (hoặc duyệt kế hoạch triển khai có kiểm soát) để chạy nốt lượt dispatch thật & `/hoc/claim` thật. |
| 29/12/2026 16:02 UTC | Codex | B9 credential TEST | Người dùng duyệt phương án riêng cho TEST. WF-W chuyển 3 node GitHub sang Header Auth, config URL thường, không cần env; xử lý 204 và body danh sách PR | Kiểm cấu trúc và 37/37 bộ Node, TEST-DS06 | Cloud API n8n trả 401 | Chưa gắn secret hoặc chạy GitHub TEST từ Cloud | Worker dùng prompt credential, nghiệm thu TEST cô lập, giữ stub chính. |
| 29/12/2026 15:57 UTC | Codex | B9 | Tích hợp bản vá 0bed1b4 vào PR #15, giữ WF-H stub | Kiểm lại 4/4 nhóm B9, 37/37 bộ, TEST-DS06 khớp 26 dòng. PR nền 8053f75 CI 9/9, CI bản mới phải chạy lại | Theo bằng chứng Worker: n8n tới web:8091 nhưng /hoc/claim trả 404 trên web 2.2.x. n8n chặn $env cho B8. Chưa có một lượt đầu-cuối qua luồng đã tích hợp trên n8n và GitHub TEST | Cổng cục bộ chặn gia hạn/chốt khóa hết TTL và kiểm ngay trước ghi | Chờ duyệt credential riêng và cập nhật môi trường TEST/VM. Giữ stub tới lúc có bằng chứng runtime. |
| 29/12/2026 15:55 UTC | Antigravity (Worker) | B9 (nghiệm thu môi trường TEST) | Nhánh `ag/tu-hoc-b9` (nền `origin/feat/tu-hoc-tu-dong@8053f75`, PR #15): (1) Đối chiếu live n8n (`n8n.lehuyntkh.asia`) khớp bản nền kho: `WF-C_Soan_Bao_Cao` (`d8yfSNKryWlEPoIw`, `2026-12-25T06:15:50.761Z`, 27 node), `WF-C1/C2/C3` (10/20/20 node), `WF-H` (`pJY9TK6OO25FYA9I`, `2026-12-25T02:40:06.640Z`, live 19 vs kho 22 node), `WF-W` (`7k1l66pdIa0jvFPP`, `2026-12-25T06:15:26.708Z`, live 43 vs kho 68 node), `WF-LT` (`viVwayrH5AaEVMsJ`, `2026-12-25T06:37:57.694Z`, live 72 vs kho 75 node), `WF-Hoc` chưa có trên live; nhập thử bản nháp cô lập `WF-TEST_B9_Hoc_Tu_Dong_Nhap` (47 node, `active=false`, `id=yEZ5hPZUXUf7dV5B`) đạt `HTTP 200` trên n8n 3.7.4 rồi xóa (`HTTP 200`). (2) Kiểm chứng topology thật trên n8n live bằng nháp tạm cô lập (đã xóa): `POST http://web:8091/lan` (exec `23496`) trả `HTTP 200 {"lan":1}` xác nhận `n8n` tới được `web:8091` cùng mạng Docker nội bộ; `POST http://web:8091/hoc/claim` trả `HTTP 404` vì VM `web` đang chạy `2.2.x` chưa lên `2.3.0`. (3) Vá lỗ hổng fencing khóa hết hạn: cập nhật `giao_dien/may_chu/khoa_hoc.js:95-117` (từ chối `409` khi `giaHan` hoặc `xong('da_hoc')` trên khóa đã hết hạn `expires_ms <= t`), thêm node `Gia_Han_Khoa_Hoc` → `Kiem_Gia_Han_Khoa` (`nodes/WF-Hoc/Kiem_Gia_Han_Khoa.js:1-56`) → `Co_Quyen_Ghi_Hoc` trong `workflows/WF-Hoc_Tu_Dong.json` (47 node) ngay trước `Co_Dong_Can_Ghi`, đồng bộ `npm run ban-do`, bổ sung bộ thử `test/thu_nghiem_thu_b9.js:1-395`. Không sửa WF live, không chạy hồ sơ thật, không tạo PR thử trên repo chính, giữ nguyên stub `WF-H/Goi_WF_Hoc.js`. | `node test/thu_nghiem_thu_b9.js` đạt 4/4 nhóm (`PL → BC → QĐ PDF`, 2 lượt cùng `bo3_key` chỉ 1 được ghi, lượt hết hạn bị chặn `409` với 0 dòng ghi Sheets, lượt hợp lệ gia hạn & chốt `da_hoc`, đổi `modifiedTime` → `cho_hoc`, `429` → `cho_429`, thử lại & đối soát PR không lộ token và chặn PR lệch ID); `npm run kiem` đạt 37/37 bộ (16.9s, `kiem_cau_truc.js` 0 lỗi, `kiem_cu_phap.js` 270 file 0 lỗi); `node test/chay.js` đạt (`TEST-DS06` 26 dòng); `node test/kiem_so.js` đạt 16/16; n8n live probe exec `23496` `HTTP 200` `/lan` & `HTTP 404` `/hoc/claim`; nhập nháp `WF-Hoc` 47 node đạt `HTTP 200`. | (a) n8n live (exec `23495`) chặn `$env` bằng `WrappedExecutionError: access to env vars denied (N8N_BLOCK_ENV_ACCESS_IN_NODE)`, sẽ làm lỗi đường B8 trên `WF-W` khi bật thật nếu không chuyển sang Credential `httpHeaderAuth` + `Config_He_Thong` hoặc tắt biến chặn trong `n8n.env`; (b) VM `web` đang ở `2.2.x` nên `/hoc/claim` trả `404` cho tới khi được duyệt cập nhật `2.3.0`; (c) Chưa gọi GitHub `repository_dispatch` thật để không tạo PR giả trên repo chính. | Đã vá triệt để fencing chống ghi sau hết hạn (`khoa_hoc.js` + `WF-Hoc_Tu_Dong.json` 47 node). Giữ nguyên stub `WF-H` (`Goi_WF_Hoc.js`) vì còn 2 cổng triển khai live (a), (b) chưa mở; phương án quay lui giữ nguyên stub `WF-H`, ảnh `ttqt-web:truoc` và 4 JSON bản `2.2.x`. | Bàn giao nhánh `ag/tu-hoc-b9` cho Codex tích hợp vào PR #15 và quyết định hướng xử lý `N8N_BLOCK_ENV_ACCESS_IN_NODE` cho B8 (`httpHeaderAuth` vs `n8n.env`) trước khi xin người dùng duyệt gộp `main`, cập nhật VM `2.3.0` và publish n8n. |
| 29/12/2026 15:40 UTC | Codex | B8, B9 | Review 2/2 8694d64, bổ sung kiểm mã PR khớp và bỏ cờ bỏ kiểm từ payload, đóng gói 2.3.0 | Bare repo TEST 7 nhóm, 36/36 bộ, TEST-DS06 26 dòng, TS/Vite và Playwright hồ sơ mẫu 4 khổ | n8n kết nối được nhưng API trả 401, chưa chạy n8n/dispatch thật | Không bật WF-Hoc, giữ stub | Mở PR nháp tổng hợp. Antigravity làm phần nghiệm thu B9 trên bản nháp TEST theo prompt. |
| 29/12/2026 15:35 UTC | Antigravity (Worker) | B8 (sửa vòng 1 → chờ review 2/2) | Nhánh `ag/tu-hoc-b8` (cùng commit, trên `70642c1`): (1) Sửa `.github/workflows/tu_dong_pr_de_xuat.yml:1-86` & `scripts/ap_dung_de_xuat_pr.js:244-322` (`xuLyNhanhVaPr`): kiểm PR `state='all'` trước khi đụng nhánh, bảo toàn nguyên nhánh & SHA commit Worker khi PR mở hoặc đã đóng/merge, nhận diện nhánh hợp lệ đã push sau lỗi nửa chừng để tạo PR mà không force-push, chặn nhánh xung đột không thuộc đề xuất, nhánh mới push thường không `--force`/`--force-with-lease`; (2) Stage đúng `files_changed` theo từng loại (ca `quy_tac` không stage `docs/de_xuat_loi/`), thêm `dongBoWorkflowVaBanDo` đồng bộ `Gom_Sai_Lech.js` & `Chuan_Hoa_De_Xuat.js` vào `workflows/WF-Hoc_Tu_Dong.json` và chạy `scripts/ban_do.js` + `kiem_quy_tac`/`kiem_cau_truc`/`kiem_cu_phap` trước khi push; ca `loi_thuc_thi` giữ nguyên từng byte MD/JSON quy tắc gốc; (3) Giữ `TTQT_GITHUB_DISPATCH_TOKEN` hoàn toàn ngoài item JSON (xóa `dispatch_token` khỏi `Chuan_Bi_Dispatch_B8.js`, node HTTP đọc trực tiếp `$env.TTQT_GITHUB_DISPATCH_TOKEN` ở header), bổ sung 2 đường có xác thực trên `WF-W_Giao_Dien.json` (68 node, nhánh 9 `thu_lai_pr` từ `da_duyet` không cần duyệt lại, nhánh 10 `doi_soat_pr` đối soát đúng repo/head/ID mới chuyển `da_mo_pr`, bảo toàn `da_duyet` khi lỗi API) cùng 4 node `Chuan_Bi_Thu_Lai_PR.js`, `Ket_Thu_Lai_PR.js`, `Chuan_Bi_Doi_Soat_PR.js`, `Xac_Minh_PR_B8.js` và route quản trị `POST /api/quan-tri/de-xuat/pr` (`ho_so.js:338-348`, `may_chu.js:52`); cập nhật `test/thu_pr_de_xuat.js:1-250` (bare git repo thật), `npm run ban-do`. | `node test/thu_pr_de_xuat.js` đạt 7/7 nhóm ca (bare repo tạo nhánh mới + đồng bộ bundle/WF-Hoc JSON/bản đồ, bảo toàn SHA commit Worker khi gửi lặp & retry sau push, PR đã merge, chặn nhánh xung đột, `loi_thuc_thi` giữ nguyên MD/JSON, không lộ token JSON, thử lại & đối soát PR); `node test/chay.js` đạt (`TEST-DS06` 26 dòng); `npm run kiem` đạt 36/36 bộ (18.1s, `kiem_cau_truc.js` 0 lỗi); `node test/kiem_so.js` đạt 16/16. Chưa chạy dispatch thật lên GitHub API để không tạo nhánh/PR giả trên repo. | Review vòng 1 Codex (`c0dd232`): `--force-with-lease` có thể đè commit Worker, `git add` truyền cứng `docs/de_xuat_loi/`, chưa đồng bộ bundle vào `WF-Hoc_Tu_Dong.json`, chưa có đường thử lại/đối soát PR và còn token trong item JSON. | Đã khắc phục trọn vẹn cả 3 mục và chứng minh trên bare git repo thật + fixture sát luồng GitHub. | Codex review vòng 2 nhánh `ag/tu-hoc-b8`; giữ stub `WF-H`, chưa publish n8n, chưa merge `main`, chưa chạy dispatch thật. |
| 29/12/2026 15:26 UTC | Codex | B7, B8 | Tích hợp B7 d214f7c. Review vòng 1 B8 70642c1, chưa tích hợp | TypeScript, Vite, dựng worker, npm run kiem 35/35. Playwright 4 khổ theo Worker. B8 bộ dry-run đạt 8/8 nhưng khi chạy áp dụng fixture trên bản sao, hai bundle node lệch JSON, đường docs/de_xuat_loi không tồn tại trong ca quy tắc | Nhánh đã có commit Worker vẫn bị dựng lại từ main và force push. 204 chưa xác nhận PR và thiếu đường gửi lại sau lỗi | Chưa khắc phục B8 | Antigravity sửa vòng 2 theo prompt. B9 chờ B8. |
| 29/12/2026 15:23 UTC | Antigravity (Worker) | B8 | Nhánh `ag/tu-hoc-b8` (cùng commit, nền `feat/tu-hoc-tu-dong@c8348c0`): xây đường ống Q5A sau nút Duyệt: (1) `scripts/ap_dung_de_xuat_pr.js:1-258`: xác thực nghiêm ngặt payload qua env JSON (whitelist `de_xuat_id`, `QT-xx`/`NT-xx`, chặn ref/shell injection & rò rỉ khóa bí mật, che email/link/tiền thật), cập nhật mục 1 `docs/thiet_ke_quy_trinh.md` + gọi `scripts/kiem_quy_tac.js` sinh `docs/quy_tac_goc.json` & bundle B4 cho `quy_tac` (idempotent khi gửi lặp), giữ nguyên 100% quy tắc nghiệp vụ với `loi_thuc_thi` (chỉ tạo `docs/de_xuat_loi/<id>.md`), chế độ `--dry-run`; (2) `.github/workflows/tu_dong_pr_de_xuat.yml:1-106`: trigger `repository_dispatch` (`duyet-de-xuat-quy-tac`), quyền tối thiểu (`contents`/`pull-requests`/`issues: write`), không nội suy payload trong shell, không nạp API key AI, idempotent `pulls.list`/`pulls.update` + `--force-with-lease` phục hồi sau lỗi push, gắn nhãn `duyet-quy-tac`, không tự merge; (3) Nối `WF-W_Giao_Dien.json` (56 node, giữ nguyên `Kiem_Khoa`): thêm `nodes/WF-W/Chuan_Bi_Dispatch_B8.js:1-72` (đọc URL/token từ env, ẩn danh payload, bỏ `bo3_key`/`danh_sach_ho_so`), `Co_Dispatch_B8`, `Goi_GitHub_Dispatch`, cập nhật `Ket_Quyet_De_Xuat.js:1-60` (giữ `da_duyet` nếu dispatch lỗi/chưa cấu hình, chỉ `da_mo_pr` khi xác minh PR tồn tại); (4) Tạo `lenh/trien-khai-de-xuat.md` và chạy `npm run dong-bo-lenh` đồng bộ đủ 4 nơi; viết `test/thu_pr_de_xuat.js:1-218`, chạy `npm run ban-do`. Không chạy dispatch thật cho đề xuất hồ sơ thật, giữ nguyên stub `WF-H`. | `node test/thu_pr_de_xuat.js` đạt 8/8 nhóm ca (dry-run CLI `TEST-DX-01`, Cập nhật mới `QT-40` + gửi lặp idempotent, Thay thế `QT-12` + cảnh báo `NT-07`, `loi_thuc_thi` giữ nguyên từng byte MD/JSON, chặn 5/5 payload rác/injection/khóa, kiểm bảo mật YAML, `WF-W` giữ `da_duyet` khi dispatch lỗi & chỉ `da_mo_pr` khi có PR, đồng bộ lệnh 4 nơi); `npm run kiem` đạt 36/36 bộ (16.4s, `TEST-DS06` 26 dòng, `kiem_cau_truc.js` 0 lỗi); `node test/kiem_so.js` đạt 16/16. | — | — | Codex review chéo nhánh `ag/tu-hoc-b8`; giữ stub `WF-H`; chưa publish n8n, chưa merge `main`, chưa chạy dispatch thật. |
| 29/12/2026 15:19 UTC | Antigravity (Worker) | B7 | Nhánh `ag/tu-hoc-b7` (cùng commit, nền `feat/tu-hoc-tu-dong@c8348c0`): dựng Hộp duyệt "Đề xuất cải tiến" trên tab Quản trị Hệ thống (`giao_dien/nguon/src/features/admin/DeXuatPanel.tsx:1-600`, `giao_dien/nguon/src/lib/schemas.ts:402-443`, gắn vào `SystemPage.tsx:28,142`): đúng bảng 3 cột Q1A (`Quy tắc cũ · Quy tắc mới · Đề xuất`, tự chuyển thẻ dọc ở `390px`), cảnh báo đỏ khi chạm `NT-xx`, số hồ sơ gặp (Q2B), nút `Xem bằng chứng` thu gọn mở bằng bàn phím, nhóm phụ `Lỗi thực thi (không đổi quy tắc gốc)`, 3 nút `Duyệt`/`Sửa & Duyệt`/`Từ chối`, dùng API B6 thật (`/api/quan-tri/de-xuat`, `/api/quan-tri/de-xuat/quyet`) và quyền `quan_tri`, chống gửi đúp, giữ nguyên nội dung đang sửa khi bấm Làm mới, xử lý xung đột `409` tự tải lại danh sách, ẩn thông tin kỹ thuật khỏi mặt chính; build lại `giao_dien/web/`. | `npx tsc --noEmit && npm run build && node giao_dien/dung.js` đạt 0 lỗi; Playwright E2E với fixture TEST đạt 4/4 viewport (`1440x900`, `1280x800`, `1000x800`, `390x844` đều `overflow=0px`), mở bằng chứng bằng `Enter`, giữ nháp khi bấm Làm mới, `Sửa & Duyệt` bằng `Ctrl+Enter`, 2 phiên xung đột `409` tự tải lại đúng, Từ chối & chuyển tab Đã từ chối; `npm run kiem` đạt 35/35 bộ (`TEST-DS06` 26 dòng, `kiem_so.js` 16/16). | — | — | Bàn giao nhánh `ag/tu-hoc-b7` cho Codex tích hợp vào `feat/tu-hoc-tu-dong`; chưa tăng version (chờ B9 chốt 2.3.0), chưa merge `main`. |
| 29/12/2026 12:09 UTC | Codex | B5, B6 | Tích hợp hai bàn giao thường quy 40043eb và 68ac4b7, giữ cả lịch sử và prompt kế tiếp | WF-LT 44 ca, API và SQLite 6 nhóm, WF-Hoc 14 nhóm, npm run kiem 35/35, TEST-DS06 26 dòng | B6 đã thử HTTP/SQLite thực nhưng chưa chứng minh đường n8n tới web:8091 hoặc không ghi sau khi lease 900 giây hết hạn | Giữ WF-H stub. Nghiệm thu topology, giới hạn thời gian hoặc gia hạn/fencing trước bật tại B9 | Antigravity nhận hai gói B7 và B8. WF-W cần nhập lại bản mới và giữ Kiem_Khoa riêng tại triển khai. |
| 29/12/2026 12:00 UTC | Antigravity (Worker) | B6 | Nhánh `ag/tu-hoc-b6` (cùng commit, nền `feat/tu-hoc-tu-dong@becc9fa`): đối chiếu n8n live `WF-W_Giao_Dien` (`7k1l66pdIa0jvFPP`, `updatedAt: 2026-12-25T06:15:26.708Z`, `versionId: 7db61339-aebd-4103-a338-f1445906c46c`, 43 node) khớp 100% bản kho trừ `Kiem_Khoa` giữ khóa riêng live; (1) Mở rộng `WF-W_Giao_Dien.json` (53 node, giữ nguyên placeholder `KHOA_SHA256`): `nodes/WF-W/Kiem_Khoa.js:4-15` (nhánh 7 `ds_de_xuat`, nhánh 8 `quyet_de_xuat`), `Gop_De_Xuat.js:1-38` (đúng 15 cột Hợp đồng 4 + `dem` Hợp đồng 5), `Kiem_Quyet_De_Xuat.js:1-86` (giữ trạng thái đã quyết trả `xung_dot`, trích `dau_van_tay` từ `tom_tat_bang_chung`), `Tach_Tu_Choi_De_Xuat.js:1-13` (6 cột `Tu_Choi_Quy_Tac`), `Ket_Quyet_De_Xuat.js:1-28` (không tự gọi B8); (2) Backend `giao_dien/may_chu/ho_so.js:249-337` (`dsDeXuat` cache 60s + `moi=1`, `quyetDeXuat` chống bấm đúp + xóa cache + 409 khi xung đột + ghi `kho.nhatKy`) và `may_chu.js:40-50,119-156` (chỉ `quan_tri` mức 3); (3) Cổng khóa nguyên tử nội bộ `giao_dien/may_chu/khoa_hoc.js:1-125` (SQLite `BEGIN IMMEDIATE` bền vững qua restart) gắn trên cổng nội bộ `8091` (`/hoc/claim`, `/hoc/gia-han`, `/hoc/xong`) xác thực `x-ttqt-khoa-noi-bo` (`TTQT_HOC_LOCK_SECRET` hoặc `khoa_n8n`); cập nhật `nodes/WF-Hoc/Nhan_Payload.js`, `Chot_Quyen_Hoc.js`, `Xac_Nhan_Khoa_Hoc.js` và `workflows/WF-Hoc_Tu_Dong.json` (44 node) bỏ hẳn việc tin `_khoa_nguyen_tu` tự khai trong payload, chỉ nhận phản hồi từ `Yeu_Cau_Khoa_Hoc` và trả khóa ở `Tra_Khoa_Hoc`; giữ nguyên stub B3 ở `WF-H`. Viết `test/thu_quan_tri_de_xuat.js:1-290`, cập nhật `test/thu_hoc_tu_dong.js`, `npm run ban-do`. | `node test/thu_quan_tri_de_xuat.js` đạt 6/6 nhóm ca (HTTP server thật + SQLite thật + jsCode `WF-W`/`WF-Hoc`: 401/403/200 phân quyền, cache 60s & `moi=1`, từ chối lưu đúng `dau_van_tay` 6 cột + xóa cache, 2 quản trị song song + gửi lặp trả 200/409, 2 lượt song song cùng `bo3_key` chỉ 1 tới Gemini, chịu restart SQLite, giải phóng `loi_hoc`, hết TTL, khóa vĩnh viễn `da_hoc`); `node test/thu_hoc_tu_dong.js` đạt 14/14 nhóm ca; `npm run kiem` đạt 35/35 bộ (15.7s, `TEST-DS06` 26 dòng); `node test/kiem_so.js` đạt 16/16. Chưa chạy `test_workflow pinData` trên n8n live (giữ `WF-W`/`WF-H` live nguyên vẹn chờ duyệt & triển khai `WF-W` cần nhập lại bản mới giữ `Kiem_Khoa`). | — | — | Bàn giao nhánh `ag/tu-hoc-b6` cho Codex tích hợp vào `feat/tu-hoc-tu-dong`; lưu ý khi triển khai cần nạp `HOC_LOCK_URL=http://web:8091` và `HOC_LOCK_SECRET` khớp `TTQT_HOC_LOCK_SECRET` và nhập lại `WF-W` mới; giữ stub `WF-H` chờ Codex tích hợp & duyệt. |
| 29/12/2026 11:52 UTC | Antigravity (Worker) | B5 | Nhánh `ag/tu-hoc-b5` (cùng commit, nền `feat/tu-hoc-tu-dong@becc9fa`): đối chiếu n8n live `WF-LT_Luu_Tru` (`viVwayrH5AaEVMsJ`, `updatedAt: 2026-12-25T06:37:57.694Z`, `versionId: 742efa8b-a621-4566-80f5-47aa29a577df`, 72 node) khớp 100% bản kho; nâng cấp `nodes/WF-LT/Chon_Ban_Chot.js:12-71` (đọc `TTQT_loai_file` hỗ trợ tiền tố namespace, ưu tiên QĐ có dấu B2, trả `modifiedTime`), `nodes/WF-LT/Lap_File_Luu.js:46-123` (tính `bo3_key`, đối chiếu `Doc_Run_Log` phân loại `da_hoc_khop_phien_ban`/`dang_hoc`/`loi_hoc`/`cho_hoc`/`khac_phien_ban`/`chua_hoc`, ghi vào `Thong_Tin` và `Truy_Vet` `META`), `nodes/WF-LT/Tao_Run_Log.js:9-13` (ghi thêm `bo3 <bo3_key> · hoc=<trang_thai_hoc>`), thêm `nodes/WF-LT/Dong_Bo_Nhat_Ky_Hoc.js:1-40` + `Co_Dong_Bo_Hoc` + `Ghi_Nhat_Ky_Hoc` (`appendOrUpdate` theo `ma_luu` vào tab `Nhat_Ky_Hoc` 11 cột, chạy sau `Ghi_Run_Log` nên giữ nguyên 100% thứ tự xác minh lưu trữ trước khi dọn); đồng bộ `workflows/WF-LT_Luu_Tru.json` (75 node) và `npm run ban-do`; bổ sung 6 ca B5 trong `test/thu_luu_tru.js:204-248`. Chưa chạy xóa/publish trên n8n live. | `node test/thu_luu_tru.js` đạt 44/44 ca; `npm run kiem` đạt 34/34 bộ (16.5s, `TEST-DS06` 26 dòng, `kiem_cau_truc.js` 0 lỗi); `node test/kiem_so.js` đạt 16/16. Chưa chạy `WF-LT` live trên n8n để tránh đụng hồ sơ thật. | — | — | Bàn giao nhánh `ag/tu-hoc-b5` cho Codex tích hợp vào `feat/tu-hoc-tu-dong`; chưa publish n8n, chưa merge `main`. |
| 29/12/2026 11:47 UTC | Codex | B4 | Review vòng 2 d010be5. Codex khôi phục đúng schema 15 cột Hợp đồng 4, tương thích retry trên dữ liệu đã ghi, chặn lỗi/tràn checkpoint trước khi ghi đề xuất | 14 nhóm ca và kiểm schema/429 checkpoint đạt, npm run kiem 34/34, TEST-DS06 khớp 26 dòng | Chưa có cổng khóa nguyên tử runtime, chưa chạy TEST trên n8n | Giữ WF-H stub, WF-Hoc inactive. Không dùng claim giả lập trên runtime | Antigravity nhận prompt B5 và B6, B6 phải cung cấp bằng chứng về khóa thật trước khi nối WF-H. |
| 29/12/2026 11:42 UTC | Antigravity (Worker) | B4 (sửa vòng 1 → chờ review 2/2) | Nhánh `ag/tu-hoc-b4` (cùng commit, trên `9a369cc`): (1) Sửa luồng nhận payload qua Sheets bằng `nodes/WF-Hoc/Nhan_Payload.js:1-47` + `Chia_Tung_Bo` (`splitInBatches`, `batchSize=1`) và nâng cấp `Chot_Quyen_Hoc.js:1-208` đọc đủ mọi bộ từ `Nhan_Payload` (không bị hàng `Doc_Tu_Choi` đè, không rơi bộ 2/3), phân biệt sheet rỗng hợp lệ với lỗi đọc Sheets (`loi_doc_sheets:...`); (2) Sửa hoàn tất & retry: `Kiem_Ket_Qua_AI.js:1-73` parse JSON mảng ngay (lỗi JSON báo `loi_ai_json`), `Doi_Chieu.js:272-313` hỗ trợ `nhom`/`name` và trả sentinel `_loi_tai_file` khi tải thiếu binary, `Chuan_Hoa_De_Xuat.js:1-250` giữ nguyên quyết định quản trị (`da_duyet`/`sua_va_duyet`/`tu_choi` và `nguoi_quyet`/`ngay_quyet`), không hồi sinh đề xuất từ chối, không trả 0 item khi lọc hết (`_can_ghi: false`), lưu checkpoint `Ghi_Checkpoint_Batch` (`cho_ghi_de_xuat` + `batch_json`) để retry không gọi lại AI kèm khớp khóa ngữ nghĩa dự phòng nếu AI diễn đạt khác, thêm `Chuan_Bi_Ghi_De_Xuat.js:1-20` (15 cột Hợp đồng 4), `Ket_Thuc_Hoc.js:1-85` kiểm số dòng ghi thực tế vs tổng cần ghi nên lỗi 429 ghi 1 phần bắt buộc trả `loi_hoc`; (3) Sửa `Co_Thu_Muc_Hoc_Tam` thành `Boolean($json.id)` trong `workflows/WF-Hoc_Tu_Dong.json` (39 node, thêm `Khong_Phai_Pdf_Tin_Hieu` + `Ghep_File_Doi_Chieu` không tải PDF), nâng cấp `scripts/kiem_quy_tac.js:182-227` sinh & kiểm đồng bộ `QUY_TAC_GOC_BUNDLE` (7 NT + 39 QT thật) vào `Gom_Sai_Lech.js` & `Chuan_Hoa_De_Xuat.js` (thiếu/hỏng báo `loi_nap_quy_tac_goc`); (4) Cổng khóa nguyên tử `bo3_key` trong `Chot_Quyen_Hoc.js:158-183` chặn cứng cả `Tu_WF_H` lẫn `Chay_Tay` khi thiếu cổng khóa (`thieu_cong_khoa_nguyen_tu`), giữ nguyên stub B3 ở `WF-H`. Cập nhật `test/thu_hoc_tu_dong.js:1-345` (14 nhóm ca sát thứ tự node `WF-Hoc_Tu_Dong.json`), `npm run ban-do`. | `node test/thu_hoc_tu_dong.js` đạt 14/14 nhóm ca; `node test/chay.js` đạt (`TEST-DS06` 26 dòng); `npm run kiem` đạt 34/34 bộ (15.9s); `node scripts/kiem_quy_tac.js` khớp 1-1 (7 NT, 39 QT + bundle); `node test/kiem_so.js` đạt 16/16. | Review vòng 1 Codex (`2985041`): hàng Sheets đè payload, ghi 1 phần trả `da_hoc`, retry đặt lại `da_duyet`, `Boolean(.id)`, thiếu nguồn nạp quy tắc runtime, thiếu cổng khóa nguyên tử runtime. | Đã khắc phục trọn vẹn 5 lỗi logic/JSON/bundle và thêm chặn cứng cả `Chay_Tay` khi thiếu cổng khóa nguyên tử; giữ nguyên stub B3 ở `WF-H` chờ cổng khóa runtime phía B6 (`giao_dien/may_chu/`). | Codex review vòng 2 nhánh `ag/tu-hoc-b4`; chưa publish n8n, chưa merge `main`, chưa chạy hồ sơ thật. |
| 29/12/2026 11:27 UTC | Codex | B4 | Review vòng 1 nhánh Worker 9a369cc. Đọc JSON workflow và thử biên giữa node | Bộ thử Worker đạt cục bộ. Tái hiện ba lỗi bằng fixture TEST: hàng Sheet thay payload gây thiếu khóa, ghi một phần báo da_hoc, retry đặt lại dòng da_duyet | Còn biểu thức Boolean(.id), thiếu nguồn nạp quy tắc runtime và khóa nguyên tử cùng bo3_key | Chưa khắc phục | Antigravity sửa theo prompt B4 vòng 2. Giữ stub B3 và chưa tích hợp B4. |
| 29/12/2026 11:24 UTC | Antigravity (Worker) | B4 | Nhánh `ag/tu-hoc-b4` (cùng commit, nền `feat/tu-hoc-tu-dong@8c2aebc`): xây mới `workflows/WF-Hoc_Tu_Dong.json` (30 node, `errorWorkflow=baHEAAKuonVj3SNA`) và 9 file trong `nodes/WF-Hoc/`: `Chot_Quyen_Hoc.js:1-85` (nhận đúng 10 trường `WF-H/Viec_Hoc`, chặn `da_hoc`/`dang_hoc` <60p, phục hồi `dang_hoc` treo >=60p, nhận diện retry sau ghi 1 phần, hỗ trợ `ghi_de`), `Kiem_Phien_Ban.js:1-60` (so `modifiedTime` Drive trả `cho_hoc` nếu file đổi, QĐ PDF chỉ gắn `pdf_tin_hieu=true` không tải binary), `Doi_Chieu.js:1-318` (tái dùng lõi OOXML+đối chiếu `WF-LT/Doi_Chieu.js`, giữ nguyên `WF-LT`), `Tao_File_Tam.js:1-44` + 3 node tìm/tạo `_Hoc_Tam` lưu `DoiChieu_Tam_<ma>.xlsx` vào `Luu_Tru/_Hoc_Tam`, `Gom_Sai_Lech.js:1-106` (lọc nhiễu, che email/tiền/khóa, nạp `quy_tac_goc.json`), `Phan_Tich_Quy_Tac_Free.txt:1-48` (chỉ dùng `Gemini_TTQT_Free`, giữ `thu_quota.js` 11/11), `Kiem_Ket_Qua_AI.js:1-38` (429 chờ `Cho_429` 90s thử lại 1 lần, 401/403 báo `loi_hoc` ngay), `Chuan_Hoa_De_Xuat.js:1-148` (tách `quy_tac`/`loi_thuc_thi`, đối chiếu NT/QT, dấu vân tay chung B6 `taoDauVanTay=sha256(nhom·maCu·mauMoi)[:16]`, lọc `Tu_Choi_Quy_Tac`, `de_xuat_id` tất định `DX-<sha256(bo3_key·dvt)[:12]>` cho `appendOrUpdate` chống trùng dòng khi retry sau ghi 1 phần, đủ 15 cột Hợp đồng 4, Q2B trình ngay sau 1 bộ), `Ket_Thuc_Hoc.js:1-42`. Cập nhật `README.md`, `docs/ban_do_node.md`, `docs/muc_luc_ham.md`, `docs/thiet_ke_quy_trinh.md` mục 2; viết `test/thu_hoc_tu_dong.js:1-265` (22 ca TEST ẩn danh). Không đụng n8n live `WF-H`/`WF-LT`, giữ nguyên stub B3 ở `WF-H/Goi_WF_Hoc.js`. | `node test/thu_hoc_tu_dong.js` đạt 22/22 ca; `node test/chay.js` đạt (`TEST-DS06` 26 dòng); `npm run kiem` đạt 34/34 bộ (18.3s); `node test/kiem_so.js` đạt 16/16. Chưa chạy `test_workflow pinData` trên n8n live vì chưa tạo/publish `WF-Hoc_Tu_Dong` lên n8n và `pinData` JSON không truyền binary OOXML. | Blocker runtime: Google Sheets không có atomic compare-and-swap nên 2 lượt `WF-H` đọc cùng snapshot vẫn có thể gọi `WF-Hoc_Tu_Dong` song song trước khi `dang_hoc` kịp ghi. | Đã chặn ghi trùng dòng đề xuất khi retry bằng `de_xuat_id` tất định + `appendOrUpdate`, giữ nguyên stub B3 (`WF-H/Goi_WF_Hoc.js`) theo đúng brief và ghi rõ cần cổng atomic claim (B6 `giao_dien/may_chu/` hoặc giới hạn concurrency=1) trước khi nối `WF-H` live. | Codex review chéo nhánh `ag/tu-hoc-b4`; chưa publish n8n, chưa merge `main`, chưa chạy hồ sơ thật. |
| 29/12/2026 11:14 UTC | Codex | B3 | Review vòng 2 0eac293. Mốc theo schema thật, cặp Q6A và quay vòng hàng chờ đạt. Codex bổ sung chặn BC hoặc QĐ DOCX chưa xác minh vai trò, đồng bộ JSON và bản đồ | thu_hoan_chinh.js 45 ca, npm run kiem 33/33 bộ, TEST-DS06 khớp 26 dòng | Hai lượt đọc cùng snapshot vẫn có thể gửi cùng bo3_key | Chuyển điều kiện chống xử lý trùng sang B4 trước khi bật | Antigravity nhận prompt B4. Chưa kiểm lại trên n8n live hoặc pinData. |
| 29/12/2026 11:13 UTC | Antigravity (Worker) | B3 (sửa vòng 1 → chờ review 2/2) | Nhánh `ag/tu-hoc-b3` (cùng commit, trên `ecdbb39`): (1) Sửa mốc xuất trong `nodes/WF-H/Chia_Viec.js:97-155` theo schema thật của `Xuat_Tu_Dong` (`trang_thai='xong'`, `luc_xong`, `file_phu_luc`, `nhom`) và `Run_Log` `WF-C1/C2/C3/C` (bỏ lượt `loi`), bắt buộc có mốc `WF-C3` xác minh được cho QĐ PDF (Q3B) và QĐ DOCX không dấu (legacy) ở dòng `202-265`; (2) Kiểm đúng cặp Q6A ở `Chia_Viec.js:48-75,274-295`: xác định thẩm quyền từ `Thong_Tin_Chung.tham_quyen`/`Xuat_Tu_Dong.nhom`/`Run_Log`, xác định vai trò BC/QĐ từ thuộc tính ẩn (`TTQT_tham_quyen`/`TTQT_vai_tro` nếu có) hoặc tiêu đề chuẩn trong `word/document.xml`, lệch cặp hoặc thiếu thẩm quyền giữ chờ không gọi HOC; (3) Chống bỏ đói hàng chờ > 3 bộ ở `Chon_File.js:33-95` và `Chia_Viec.js:273-348` (tách vòng xuất độc lập `TOI_DA_XUAT=3`, vòng học ưu tiên bộ chưa thử rồi round-robin theo `thoi_diem` cũ nhất); đồng bộ `workflows/WF-H_Theo_Doi_Hoan_Chinh.json` & `npm run ban-do`; cập nhật `test/thu_hoan_chinh.js:1-285` (43 ca, gồm 5 ca âm Q6A, ca 2 lượt đọc cùng snapshot trước ghi, ca 5 bộ + 1 xuất chống bỏ đói). | `node test/thu_hoan_chinh.js` đạt 43/43 ca; `node test/chay.js` đạt (`TEST-DS06` khớp 26 dòng); `npm run kiem` đạt 33/33 bộ (17.6s). Chưa chạy `test_workflow pinData` trên n8n live `pJY9TK6OO25FYA9I` (giữ bản live sạch chờ duyệt & `pinData` JSON không truyền binary OOXML qua `Tai_File`). | Review vòng 1 Codex (`cea8ba9`): mốc `Xuat_Tu_Dong` chưa đúng schema `luc_xong`/`file_phu_luc`; chưa kiểm lệch cặp Q6A; chưa có cơ chế chống bỏ đói khi > 3 bộ `cho_hoc`/`loi_hoc`; giới hạn Google Sheets không có atomic claim khi 2 lượt đọc cùng snapshot | Đã khắc phục trọn vẹn mốc thật, kiểm cặp Q6A, chống bỏ đói round-robin và ghi rõ giới hạn 2 lượt cùng snapshot (B4 phải khóa idempotent/upsert theo `bo3_key` trước khi bật tự học; tùy chọn bổ sung `TTQT_tham_quyen`/`TTQT_vai_tro` ở đợt sau nếu muốn không đọc XML Word) | Codex review vòng 2 nhánh `ag/tu-hoc-b3` rồi tích hợp vào `feat/tu-hoc-tu-dong`. |
| 29/12/2026 10:45 UTC | Codex | B3 | Review vòng 1 ecdbb39, kiểm thực tế schema Xuat_Tu_Dong, nhóm Q6A và luồng chống lặp | Bộ thử Worker thu_hoan_chinh.js đạt cục bộ. Thay fixture mốc bằng cấu trúc thật trang_thai=xong, luc_xong, file_phu_luc tái hiện 1 lỗi, vẫn sinh HOC dù PL cũ | Mốc PL bỏ qua cột luc_xong, thiếu phân biệt BC/QĐ theo cấp, ca đồng thời chỉ mô phỏng đọc sau ghi | Chưa khắc phục | Antigravity sửa theo prompt B3 vòng 2. Chưa tích hợp, B4 chờ B3. |
| 29/12/2026 10:44 UTC | Antigravity (Worker) | B3 | Nhánh `ag/tu-hoc-b3` (cùng commit, nền `feat/tu-hoc-tu-dong@52c6df3`): đối chiếu n8n `WF-H_Theo_Doi_Hoan_Chinh` (`pJY9TK6OO25FYA9I`) khớp 100% bản kho (`updatedAt: 2026-12-25T02:40:06.640Z`, `versionId: 19af6080-a235-4f40-827e-659842269369`, 19 node); nâng cấp `nodes/WF-H/Lap_Tim_Thu_Muc.js:1-18`, `Lap_Tim_File.js:1-13` (loại `Ket_Qua`, thêm metadata PDF Q3B), `Chon_File.js:1-97` (giữ trọn file thành phần cùng thư mục, không tải PDF, trạng thái học không chặn luồng xuất), `Chia_Viec.js:1-298` (nhận `TTQT_loai_file` kể cả tiền tố `cp:`/`v:` & legacy, QĐ DOCX không sinh `can_xem`, ghép PDF QĐ Q3B liên kết duy nhất, Q6A đồng nhất C & A/B, mốc xuất `Doc_Xuat_Tu_Dong`/`Doc_Run_Log`, chống lặp đồng thời `dang_hoc`/`da_hoc`, `bo3_key` mới khi đổi 1 thành phần với `ghi_de=true`), `Tao_Log_Truoc.js:1-22`, `Viec_Hoc.js:1-18` (payload chuẩn B4 10 trường), `Goi_WF_Hoc.js:1-15` (stub B3 trả `cho_hoc`, không ghi `da_hoc` giả), `Tao_Run_Log.js:1-27` (`cho_hoc`/`loi_hoc`/`da_hoc` kèm `bo3_key`); đồng bộ `workflows/WF-H_Theo_Doi_Hoan_Chinh.json` (22 node, thêm `Doc_Xuat_Tu_Dong`, `Viec_Hoc`, `Goi_WF_Hoc`) & `npm run ban-do` (`docs/ban_do_node.md`, `docs/muc_luc_ham.md`); mở rộng `test/thu_hoan_chinh.js:1-235` (35 ca). Chưa đẩy draft/publish `WF-H` lên n8n live. | `node test/thu_hoan_chinh.js` đạt 35/35 ca; `node test/chay.js` đạt (`TEST-DS06` khớp 26 dòng); `npm run kiem` đạt 33/33 bộ (15.4s). Chưa chạy `test_workflow pinData` trên n8n vì giữ nguyên `WF-H` live `pJY9TK6OO25FYA9I` chờ review B3/B4 và `pinData` JSON không truyền trực tiếp binary OOXML qua `Tai_File` (đã phủ toàn bộ bằng 35 ca `thu_hoan_chinh.js` + `kiem_cau_truc.js`). | — | — | Codex review chéo nhánh `ag/tu-hoc-b3` rồi tích hợp vào `feat/tu-hoc-tu-dong`; sau đó phát lệnh B4 (`WF-Hoc_Tu_Dong`). |
| 29/12/2026 10:35 UTC | Codex | B2 | Review vòng 2 nhánh Worker 54397e6. Giữ thuộc tính cũ và khai báo tiền tố. Codex bổ sung tương thích vt:lpwstr cho các node đọc hiện hành và ca hồi quy, đồng bộ JSON WF-C và bản đồ | Bộ dấu PL/BC/QĐ đạt, npm run kiem 33/33 bộ, TEST-DS06 khớp 26 dòng | Tiền tố v: cho dấu mới làm bộ đọc cũ bỏ qua | Đã khắc phục trên nhánh feature | Antigravity nhận prompt B3. Đối chiếu Sheets và WF-C dựa vào báo cáo Worker, chưa kiểm lại live. |
| 29/12/2026 10:33 UTC | Antigravity (Worker) | B2 (sửa vòng 1 → chờ review 2/2) | Nhánh `ag/tu-hoc-b2` (cùng commit, trên `e906f4e`): sửa `nodes/WF-C/Dung_Phu_Luc.js:1445-1467` (`ganDauHoSo`) và `nodes/WF-C/Soan_File.js:2006-2027` (`ganDauWord`) giữ nguyên thẻ/tiền tố namespace sẵn có (`<cp:Properties>`, `xmlns:cp`, `xmlns:v`…) và mọi thuộc tính cũ khi thay 2 dấu TTQT, bỏ nhánh `giuLai = ''`; cập nhật `test/kiem_ooxml.js:46-47` hỗ trợ kiểm `custom.xml` có tiền tố; thêm ca hồi quy `2c` trong `test/thu_dau_loai_file.js:169-192` cho cả XLSX và DOCX với `<cp:Properties>`/`<cp:property pid="5" name="GiuNguyen"><v:lpwstr>ok</v:lpwstr>` gắn lại 2 lần; đồng bộ `workflows/WF-C_Soan_Bao_Cao.json` & `npm run ban-do` (`docs/ban_do_node.md`, `docs/muc_luc_ham.md`). | `node test/thu_dau_loai_file.js` đạt (giữ `GiuNguyen=ok`, PID `[5,6,7]`, đúng tiền tố `cp:`/`v:`, `kiemGoi` 0 lỗi cho cả XLSX & DOCX sau 2 lần gắn); `node test/chay.js` đạt (`TEST-DS06` khớp 26 dòng); `npm run kiem` đạt 32/32 bộ (15.7s) | Review vòng 1 Codex (`4620c6f`): nhánh `giuLai = ''` làm mất thuộc tính cũ khi `custom.xml` dùng tiền tố khác `vt:` | Đã khắc phục bằng cách giữ nguyên tiền tố & khai báo namespace trên thẻ gốc `Properties`, chỉ thay đúng 2 thuộc tính TTQT và thêm ca hồi quy XLSX/DOCX | Codex review vòng 2 nhánh `ag/tu-hoc-b2` rồi tích hợp vào `feat/tu-hoc-tu-dong`. |
| 29/12/2026 10:29 UTC | Codex | B1, B2 | Review vòng 1. B1 b2e5536 khớp 7 NT và 39 QT, đã tích hợp. B2 e906f4e tái hiện bằng fixture OOXML TEST-NS ở cả hai hàm gắn dấu | B1 npm run kiem 32/32, TEST-DS06 khớp 26 dòng. B2 giữ thuộc tính GiuNguyen trả false ở cả hai hàm. Bằng chứng Sheets và n8n lấy từ báo cáo Worker | B2 làm mất thuộc tính cũ khi custom.xml dùng tiền tố namespace | Chưa khắc phục B2 | Antigravity sửa theo prompt vòng 2 trên nhánh ag/tu-hoc-b2. B3 chờ B2. |
| 29/12/2026 10:24 UTC | Antigravity (Worker) | B2 | Nhánh `ag/tu-hoc-b2` (cùng commit, nền `feat/tu-hoc-tu-dong@6411c91`): kiểm n8n `WF-C_Soan_Bao_Cao` (`d8yfSNKryWlEPoIw`) khớp 100% bản kho (`updatedAt: 2026-12-25T06:15:50.761Z`, `versionId: fe33936f-5362-4387-a64b-4ff042f63b1d`, 27 node); nâng cấp `nodes/WF-C/Dung_Phu_Luc.js:1430-1467,1583-1595` và `nodes/WF-C/Soan_File.js:1993-2023,2251-2253` gắn `TTQT_ma_ho_so` + `TTQT_loai_file` (`PL`/`BC`/`QD`) giữ thuộc tính cũ, PID duy nhất ≥ 2, gắn lại không trùng; đồng bộ `workflows/WF-C_Soan_Bao_Cao.json` & `npm run ban-do` (`docs/ban_do_node.md`, `docs/muc_luc_ham.md`); viết `test/thu_dau_loai_file.js:1-161`; tạo 2 tab trên Sheets `Danh_Muc_Luu_Tru`: `De_Xuat_Quy_Tac` (`sheetId=1098561387`, 15 cột, frozen 1) và `Tu_Choi_Quy_Tac` (`sheetId=478020090`, 6 cột, frozen 1), giữ nguyên `Danh_Muc`, `Nhat_Ky_Hoc`, `TTQT_BoNho`. Chưa đẩy/publish `WF-C` live (triển khai cùng B3). | `node test/thu_dau_loai_file.js` đạt (xuất thật 3 file `TEST-B2` PL/BC/QD, `custom.xml` đủ mã+loại, `kiemGoi`/`kiemWord` 0 lỗi, giữ thuộc tính cũ, gắn lại không trùng PID/rels/CT); `node test/chay.js` đạt (`TEST-DS06` khớp 26 dòng); `npm run kiem` đạt 32/32 bộ (15.5s); kiểm tạo lặp Sheets 2 lượt `IDEMPOTENT OK`, đọc lại đủ 15/6 cột đúng Hợp đồng 4 | — | — | Codex review chéo nhánh `ag/tu-hoc-b2` rồi tích hợp vào `feat/tu-hoc-tu-dong`; triển khai `WF-C` live cùng B3 sau khi được duyệt. |
| 29/12/2026 10:19 UTC | Antigravity (Worker) | B1 | Nhánh `ag/tu-hoc-b1` (cùng commit, nền `feat/tu-hoc-tu-dong@6411c91`): đánh mã `NT-01..NT-07` và `QT-01..QT-39` tại `docs/thiet_ke_quy_trinh.md:7-60` (giữ nguyên nghĩa & ngày chốt), sinh `docs/quy_tac_goc.json:1-250` (7 NT, 39 QT, `phien_ban: 2026-12-29`), viết `scripts/kiem_quy_tac.js:1-243`, móc vào runner qua `test/kiem_quy_tac.js:1-106`, cập nhật `docs/README.md:22`. Không đụng n8n/Sheets. | `node scripts/kiem_quy_tac.js --sinh` (7 NT, 39 QT); `node scripts/kiem_quy_tac.js` (khớp 1-1); `node test/kiem_quy_tac.js` (3 nhóm ca thử: khớp thật, sinh lại giống từng byte, bắt mã lặp/thiếu/thừa/lệch); `npm run kiem` đạt 32/32 bộ (15.6s, `TEST-DS06` khớp 26 dòng) | — | — | Codex review chéo nhánh `ag/tu-hoc-b1` rồi tích hợp vào `feat/tu-hoc-tu-dong`; không có điểm vướng. |
| 29/12/2026 10:12 UTC | Codex | Điều phối Đợt 1 | Rà 5 hợp đồng và thứ tự B1–B9, tạo nhánh tích hợp từ main 6024965, lưu prompt và tiêu chí bàn giao (cùng commit) | Node 22, npm ci thành công, npm run kiem 31/31 bộ, TEST-DS06 khớp 26 dòng, sổ đạt 16/16 | Không có nhánh Worker trên origin khi kiểm | — | Antigravity thực hiện hai gói từ prompt Đợt 1. Chưa có kết quả Worker để review, chưa kiểm n8n/Sheets cho B2. |
| 29/12/2026 09:18 | Antigravity (Gemini) | B0 | Ghi chốt **Q5A** (GitHub `repository_dispatch` tạo nhánh + PR khung, không nạp API key AI lên GitHub Secrets) và **Q6A** (đồng nhất đủ 3 file hoàn chỉnh cho mọi nhóm dự án), gỡ toàn bộ điểm chờ trên B1/B3/B8, push lên `main` | `node test/kiem_so.js` đạt 16/16 file kế hoạch (0 lỗi) | — | — | Đã đủ 100% quyết định (`Q1A`, `Q2B`, `Q3B`, `Q4A`, `Q5A`, `Q6A`). **Codex** (điều phối chính) tách nhánh `feat/tu-hoc-tu-dong` từ `main` và bắt đầu điều phối **Đợt 1 (B1 + B2)**. |
| 29/12/2026 09:15 | Antigravity (Gemini) | B0 | Lập sổ kế hoạch chi tiết `docs/ke_hoach/tu_hoc_tu_dong.md` (chốt Q1A/Q2B/Q3B/Q4A, phân vai Codex điều phối chính ↔ Antigravity worker, 5 hợp đồng dữ liệu cứng, phân loại bước trọng yếu `★` cần review chéo vs bước thường quy `○` tự kiểm), cập nhật `docs/ke_hoach/README.md`, push lên `main` (`20ba06f`) | `node test/kiem_so.js` (16/16 file kế hoạch: 0 lỗi) & `npm run kiem` (đạt 31/31 bộ, 16.6s) | — | — | Chờ người dùng chốt 2 điểm rẽ nhánh **Q5** và **Q6**. |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
