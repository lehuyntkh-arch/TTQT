# Kế hoạch: Cải tiến toàn diện UI/UX theo chuẩn "5 giây hiểu ngay"

## Thông tin chung

- Mã việc: ui_ux_than_thien
- Mục tiêu: Nâng cấp toàn diện UI/UX TTQT theo nguyên tắc "5 giây hiểu ngay" (quyết nội dung gì, vì lý do gì, nội dung đổi ra sao nếu chọn) trên cả Bàn làm việc, Tổng quan, Quản trị, Phiếu in và nguồn sinh R09/metadata (WF-B, WF-C, WF-W).
- Phạm vi: `nodes/WF-B/Chay_Quy_Tac.js`, `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js`, `nodes/WF-W/Gop_Ho_So.js`, `workflows/WF-W.json`, `docs/ban_do_node.md`, `giao_dien/may_chu/`, `giao_dien/ho_so_mau.js`, `giao_dien/nguon/src/` (`findings-logic.ts`, `sheet-diff.ts`, `api.ts`, `schemas.ts`, `index.css`, `WorkspacePage.tsx`, `SheetPreviewPane.tsx`, `ConflictModal.tsx`, `ExportStatus.tsx`, `PhieuInOverlay.tsx`, `DashboardPage.tsx`, `SystemPage.tsx`, `UsersPage.tsx`, `AppShell.tsx`, `AuthScreen.tsx`, `AccountPage.tsx`), `test/`, `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`. KHÔNG hard-code dữ liệu hồ sơ cụ thể; KHÔNG publish workflow live, KHÔNG chạy hồ sơ thật, KHÔNG merge `main` khi chưa duyệt.
- Người yêu cầu: người dùng
- Ngày mở: 25/12/2026
- Trạng thái chung: đang mở
- Nhánh chính đang phát triển: tạo nhánh `feat/ui-ux-than-thien` từ `main` khi bắt đầu bước B2 (file kế hoạch B1 lưu trên `main` để mọi công cụ/máy đọc ngay).

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 25/12/2026 | Q1 | Phương án A — sửa cả backend (`WF-B`/`WF-C` so sánh R09 theo tên khoản mục + tên nhóm cha chuẩn hóa, tránh lệch giả La Mã; `WF-W` đọc thêm `Index_Manifest` trả tên tệp/số văn bản thật) và giao diện React. | "Q1 A" |
| 25/12/2026 | Q2 | Triển khai tuần tự đủ cả 3 đợt (Đợt 1 P0 → Đợt 2 P1 → Đợt 3 P2). | "Q2 cả 3 đợt" |
| 25/12/2026 | Q3 | Giữ dropdown "Chuyển bảng" + dãy tab `#tabs` gọn có nút mũi tên trái/phải, bỏ thanh cuộn ngang thứ 2, chỉ giữ 1 thanh cuộn ngang duy nhất cho bảng số liệu. | "Q3 đồng ý" |
| 25/12/2026 | Q4 | Chủ động tự đánh giá, tự đề xuất tối ưu trong quá trình làm; chỉ dừng hỏi khi có điểm rẽ nhánh mới, vi phạm/thay đổi quy tắc đã chốt, hoặc đến cổng duyệt (publish live / chạy hồ sơ thật / merge `main`). | "tự đánh giá, tự đề xuất tối ưu, chỉ rẽ nhánh hoặc vi phạm quy tắc đã quyết mới hỏi lại ý tôi" |
| 25/12/2026 | Q5 | Chia phiên theo mức tiêu thụ token để né quota limit 5h; phiên nặng để chạy khi hạn mức đầy, không làm đứt mạch kế hoạch chung; sổ phải đủ rõ cho Claude, Codex và Antigravity tiếp quản liền mạch. | "đảm bảo rằng kể cả claude, codex hay antigravity phiên sau cũng đều có thể biết... Lưu ý quota limit 5h sắp hết, phiên nào tiêu thụ token nhiều thì để làm sau" |

## Sơ đồ chia phiên theo thứ tự & mức tiêu thụ token (Hướng dẫn tiếp quản cho phiên sau)

Các phiên được thiết kế độc lập, mỗi phiên tự nghiệm thu và commit riêng để bất kỳ công cụ nào (Claude Code, Codex, Antigravity) cũng có thể dừng/tiếp quản an toàn giữa chừng mà không mất mạch:

| Phiên | Bước | Mức token | Phụ thuộc | Điều kiện bắt đầu | Đầu ra / Commit bắt buộc |
| --- | --- | --- | --- | --- | --- |
| **S0 (đã xong)** | B1 | Nhẹ | — | Yêu cầu người dùng | File kế hoạch `docs/ke_hoach/ui_ux_than_thien.md` + dòng tổng `README.md` trên `main`, pass `kiem_so.js` |
| **S1** | B2 | Trung bình | B1 | Quota 5h còn ≥ 30%; tạo nhánh `feat/ui-ux-than-thien` từ `main` | Backend R09 so tên chuẩn hóa (`WF-B` + `WF-C` khớp 100%) + `WF-W` đọc `Index_Manifest` + fallback `may_chu`/`ho_so_mau` + test `thu_quy_tac.js` |
| **S2** | B3 | **Nặng** | B2 | **Chỉ chạy khi quota 5h mới đầy** (tránh đụng trần giữa chừng) | `findings-logic.ts` (tên tệp thật R09, 1 bảng so sánh, mô tả 3 phần đủ quy tắc, dọn thuật ngữ kỹ thuật, giải thích R12) + `sheet-diff.ts`/`WorkspacePage.tsx` (trích đoạn câu chữ đổi) |
| **S3** | B4 | **Nhẹ** | B3 | Quota 5h còn ≥ 15% | `SheetPreviewPane.tsx` + `index.css` chỉ còn 1 thanh cuộn ngang; nghiệm thu trọn Đợt 1 (`tsc`, `vite build`, `dung.js`, `npm run kiem`, `playwright_audit.py`) |
| **S4** | B5 | Nhẹ–TB | B4 | Quota 5h còn ≥ 20% | `ConflictModal.tsx` + `ExportStatus.tsx` chuẩn ngôn ngữ nghiệp vụ, hậu quả rõ ràng, nút nhảy tới mục chưa quyết đầu tiên |
| **S5** | B6 | Trung bình | B5 | Quota 5h còn ≥ 30% | `DashboardPage.tsx` (đồng nhất KPI, tách đơn vị biểu đồ, Việt hóa nhãn n8n, tách đổi hạn/trả lại) + `SystemPage.tsx` (gợi ý `dossier_id`, giải thích trần, lỗi `.loi`, link hồ sơ); nghiệm thu trọn Đợt 2 |
| **S6** | B7 (+ B8 nếu còn quota) | Trung bình | B6 | Quota 5h còn ≥ 30% | Đợt 3 (`UsersPage`, `PhieuInOverlay`, `AppShell`, `AuthScreen`, `AccountPage`, bỏ `<p className="loi">` rỗng) + đóng gói `2.2.0` (`package.json`, `lockfile`, `CHANGELOG.md`, `thiet_ke_quy_trinh.md`) |
| **S7** | B8 (nếu tách) + B9 | **Nhẹ** | B7 | Chờ người dùng duyệt merge `main` & publish n8n live | Chạy kiểm tổng hợp + CI PR `feat/ui-ux-than-thien` → `main`; sau khi duyệt mới backup/đồng bộ/publish `WF-B`, `WF-C`, `WF-W` (giữ `Kiem_Khoa` thật) và cập nhật VM `2.2.0` |

### Checklist bắt đầu phiên mới (cho Claude / Codex / Antigravity)

1. Chạy `git status` và kiểm tra nhánh hiện tại: ở `S1` nếu chưa có nhánh `feat/ui-ux-than-thien` thì tạo từ `main` (`git checkout -b feat/ui-ux-than-thien`); từ `S2` trở đi làm tiếp trên `feat/ui-ux-than-thien`.
2. Đọc bảng `## Các bước` và dòng **mới nhất** trong `## Phiên làm việc` để xác định chính xác bước kế tiếp và nội dung `Giao lại`.
3. Kiểm tra hạn mức quota 5h trước khi mở việc: nếu quota sắp cạn, **chỉ làm phiên mức `Nhẹ`** (hoặc dừng gọn), tuyệt đối không bắt đầu phiên `Nặng` (`S2 / B3`).
4. Khi kết thúc phiên (kể cả dừng giữa chừng hoặc hết quota): cập nhật trạng thái trong `## Các bước`, thêm 1 dòng đầu bảng `## Phiên làm việc` đủ 8 cột, chạy `node test/kiem_so.js`, commit và push nhánh `feat/ui-ux-than-thien` (hoặc `main` ở `S0`).

## Đặc tả kỹ thuật từng bước (đủ file, hàm, bẫy cần tránh)

### B2 (Phiên S1 · Trung bình — Đợt 1A Backend R09 & Metadata)

- `nodes/WF-B/Chay_Quy_Tac.js` và `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js`:
  - **Bẫy bắt buộc:** Khối giữa `// <chon-bang>` và `// </chon-bang>` phải **giống hệt nhau từng byte** ở cả hai file (`test/kiem_cau_truc.js` kiểm tự động). Web Worker (`giao_dien/dung.js`) cũng đóng gói khối này.
  - Đổi khóa so sánh trong `chonBangCP` sang `[tenChaChuan, chuanTen(r.name) || ma]` (chuẩn hóa bỏ tiền tố số La Mã/chữ số/gạch đầu dòng, gom khoảng trắng, viết thường; giữ xử lý dòng lặp qua mảng giá trị).
  - Tách bạch chênh lệch tiền thật vs dòng 0 đồng chỉ xuất hiện ở một nguồn (không báo mâu thuẫn giả do lệch bậc `I/II/III`).
  - Rút gọn `canhBao` súc tích, không lặp đoạn văn dài 15 dòng.
  - Giữ nguyên logic `trungKhop`, `phien`, chặn chọn nhiều bảng, và chặn R12 quyết lẻ.
  - Thêm ca kiểm thử trong `test/thu_quy_tac.js`: (a) 2 bảng lệch bậc `I/II/III` nhưng cùng khoản mục/số tiền, (b) dòng 0 đồng chỉ có ở 1 bảng, (c) lệch tiền thật giữa 2 bảng.
- `workflows/WF-W.json`, `nodes/WF-W/Gop_Ho_So.js`, `docs/ban_do_node.md`:
  - Thêm node `HS_Index_Manifest` (`googleSheets` đọc tab `Index_Manifest`, credential `GSheets_TTQT`, thử lại 3, `onError: continueRegularOutput`) nối giữa `HS_Xuat` → `HS_Index_Manifest` → `HS_Liet_Ke_Mau`.
  - Trong `nodes/WF-W/Gop_Ho_So.js`, trả thêm `index_manifest` rút gọn gồm `ref_id`, `file_id`, `file_name`, `doc_group`, `doc_no`, `doc_date` (lọc theo `dossier_id`).
  - Giữ fallback `index_manifest: []` ở `giao_dien/may_chu/` và `giao_dien/ho_so_mau.js` (bổ sung vài dòng mẫu để kiểm thử giao diện R09 hiện tên tệp thật).
  - **Bẫy bắt buộc:** KHÔNG chạm vào `Kiem_Khoa` (chứa `KHOA_SHA256` thật trên n8n live ở bước B9).

### B3 (Phiên S2 · Nặng — Đợt 1B Workspace: R09, Tác động câu chữ & Mô tả 3 phần)

- `giao_dien/nguon/src/lib/api.ts`, `giao_dien/nguon/src/lib/schemas.ts`: thêm trường optional `index_manifest`.
- `giao_dien/nguon/src/lib/findings-logic.ts`:
  - Tra `index_manifest` để đổi mã `CP-*`/`PL-*` sang tên tệp / số văn bản thật kèm loại tài liệu (fallback mã nếu thiếu dữ liệu).
  - R09 `Chọn bảng chi phí chính`: gom thành **1 bảng so sánh ngắn** ở phần *Lý do* (tên tài liệu, loại, số dòng, tổng đề nghị quyết toán, chênh lệch), **không lặp** cảnh báo 15 dòng dưới từng radio; dưới phương án đang tạm dùng đổi `"Phụ lục giữ nguyên."` thành `"Đang tạm dùng bảng này trong bản nháp (chọn để chốt chính thức)"`.
  - Bổ sung `moTaFn` chuẩn 3 phần (*Cần quyết gì / Vì lý do gì / Nếu chọn sẽ đổi gì*) cho `R02`, `R03`, `R06`, `R13`, `R14`, `R16`, `R_CHK`, `R09|thieu-mau-*`, `R09|thieu-nguon-von`, `R09|thieu-von-theo-nam`, `R09|thieu-<key>`, `R09|vat-tu-ton-dong`, `R09|chon-nhieu-bang-chi-phi`.
  - Dọn sạch thuật ngữ kỹ thuật (`Raw_Chi_Phi_CDT`, `Thong_Tin_Du_An`, `Nguon_Von`, `Von_Theo_Nam`, `WF-X`, `WF-0`, `chi_ref_id`, `mau_qtda_co`) và chuỗi tiếng Việt không dấu (`GOI KHONG CO TRONG KHLCNT`, `Thong_Tin_Du_An chua co khoa...`, v.v.).
  - Riêng `R12` (đã ẩn `yk` nhập số một phía): hiển thị 1 dòng giải thích rõ *"Gói gộp xây dựng–thiết bị phải quyết cả nhóm để bảo toàn tổng tiền"*.
- `giao_dien/nguon/src/lib/sheet-diff.ts`, `giao_dien/nguon/src/features/workspace/WorkspacePage.tsx`:
  - Khi số tiền giữ nguyên nhưng câu chữ báo cáo có đổi (`Thong_Tin_Chung` `ttc.r`), hiển thị trích đoạn thực tế 2–3 dòng chính (thêm/bỏ/đổi) ngay dưới từng phương án chọn thay vì câu chung chung `"Số tiền giữ nguyên, câu chữ báo cáo có đổi."`.

### B4 (Phiên S3 · Nhẹ — Đợt 1C SheetPreviewPane 1 thanh cuộn ngang)

- `giao_dien/nguon/src/features/workspace/SheetPreviewPane.tsx`, `giao_dien/nguon/src/index.css`:
  - Giữ dropdown `"Chuyển bảng"` + dãy tab `#tabs` có nút mũi tên trượt trái/phải, ẩn/bỏ thanh cuộn ngang trên `#tabs` để chỉ còn **1 thanh cuộn ngang duy nhất** (`.sheet-top-scroll`) cho bảng số liệu.
  - **Bẫy bắt buộc:** Giữ nguyên toàn bộ selector mà `giao_dien/thu_trinh_duyet.js` và `test/playwright_audit.py` đang dùng (`#tabs`, `#c1`, `#c2`, `#c3`, `.tien`, `#tachra`, `#hoan`, `#dau .ghi`, `#n-tt`, `#td-yk`, `#phieu`).
  - Nghiệm thu trọn Đợt 1: `tsc`, `vite build`, `node giao_dien/dung.js`, `npm run kiem`, `python3 test/playwright_audit.py`.

### B5 (Phiên S4 · Nhẹ–TB — Đợt 2A ConflictModal & ExportStatus)

- `giao_dien/nguon/src/features/workspace/ConflictModal.tsx`: thay `"Google Sheets"`, `"Findings"`, mã `finding_id` thô bằng ngôn ngữ nghiệp vụ (*"Bản đã lưu trên hệ thống"* vs *"Lựa chọn bạn vừa chỉnh"*), nêu rõ hậu quả ngay trên 2 nút hành động.
- `giao_dien/nguon/src/features/workspace/ExportStatus.tsx`: bỏ `SW-KT`, `XAC_NHAN_XUAT_LAI`, ghi chú raw; khi bị chặn xuất hiện rõ số mục chưa quyết + nút nhảy thẳng tới mục chưa quyết đầu tiên; ghi rõ hậu quả khi bấm xuất lại (tạo phiên bản mới trong thư mục kết quả).

### B6 (Phiên S5 · Trung bình — Đợt 2B DashboardPage & SystemPage)

- `giao_dien/nguon/src/features/dashboard/DashboardPage.tsx`:
  - Đồng nhất công thức KPI `"Sau thẩm tra"` và chênh lệch (không cộng/trừ lệch tập hồ sơ); hiển thị `—` cho hồ sơ chưa có `verified_total`.
  - Tách rõ đơn vị ở phụ đề biểu đồ tròn (không trộn số phát hiện với giá trị đồng).
  - Thay cụm kỹ thuật (`Biểu mẫu n8n`, `formTrigger`, `N8N_DIA_CHI`, `WF-0`, `WF-B`) bằng tên tác vụ nghiệp vụ.
  - Tách/làm rõ thao tác đổi hạn và trả hồ sơ về hàng chờ (không bắt người dùng đoán phải chọn `"Chưa giao"`).
- `giao_dien/nguon/src/features/admin/SystemPage.tsx`:
  - Ở `HanMucGemini`: thêm gợi ý/chọn `dossier_id` từ danh sách hồ sơ đang có, giải thích ý nghĩa trần `0` và hành vi khi chạm trần; dùng style `.loi` thay `<p role="status">` cho thông báo lỗi.
  - Ở `Loi_Van_Hanh`: bổ sung thời điểm gần nhất & liên kết mở thẳng hồ sơ bị lỗi.
  - Việt hóa biệt ngữ (`WF-E`, `WF-W`, `TTQT_BoNho`, `bản băm khóa`), giữ mã workflow ở phần chi tiết phụ cho quản trị viên.
  - Nghiệm thu trọn Đợt 2: `tsc`, `vite build`, `node giao_dien/dung.js`, `npm run kiem`, `python3 test/playwright_audit.py`.

### B7 (Phiên S6 · Trung bình — Đợt 3 P2 & Đóng gói `2.2.0`)

- `giao_dien/nguon/src/features/admin/UsersPage.tsx`: xác nhận ngắn (nêu rõ hậu quả) trước khi đổi vai trò hoặc khóa/mở khóa tài khoản; bỏ dòng phụ lặp với `<Badge>`.
- `giao_dien/nguon/src/features/workspace/PhieuInOverlay.tsx`: đổi `"Quyết ở bảng Findings"` sang văn phong hành chính; đưa cảnh báo *"Phiếu nháp — còn X phát hiện chưa quyết"* lên đầu phiếu; bỏ index cứng (`1`/`2`) cho dấu tăng/giảm.
- `giao_dien/nguon/src/components/AppShell.tsx`: làm rõ banner chế độ mẫu (*"Chế độ xem thử dữ liệu mẫu — thao tác không ghi vào hồ sơ thật"*); thêm nút đăng xuất gọn trên thanh đầu trang.
- `giao_dien/nguon/src/features/auth/AuthScreen.tsx`, `AccountPage.tsx` (và các màn hình khác): thêm nút hiện/ẩn mật khẩu; chỉ render `<p className="loi" role="alert">` khi có lỗi; làm rõ hướng dẫn khôi phục mật khẩu; thêm toast xác nhận khi đổi giao diện Sáng/Tối.
- Đóng gói phiên bản `2.2.0`:
  - Tăng version `giao_dien/package.json` & `giao_dien/package-lock.json` (`2.1.11` → `2.2.0`), build `giao_dien/web/` (`npm --prefix giao_dien/nguon run build && node giao_dien/dung.js`).
  - Cập nhật `CHANGELOG.md` (ghi rõ thay đổi `WF-W` cần đồng bộ/nhập lại).
  - Cập nhật `docs/thiet_ke_quy_trinh.md` (quy tắc R09 so tên khoản mục chuẩn hóa + 1 dòng Nhật ký mục 8; chuyển dòng cũ sang `docs/nhat_ky.md` nếu > 10 dòng).

### B8 (Phiên S6/S7 · Nhẹ — Kiểm thử tổng hợp & PR về `main`)

- Chạy `npm run kiem`, `node test/kiem_so.js`, `node scripts/kiem_ngu_canh.js`, `python3 test/playwright_audit.py` (4 khổ 1440/1280/1000/390).
- Mở PR `feat/ui-ux-than-thien` → `main`, chờ CI (`Kiem thu TTQT` + `Thu bo cai`) xanh 100%.
- **Cổng duyệt người dùng:** Xin duyệt trước khi merge `main`.

### B9 (Phiên S7 · Nhẹ — Đồng bộ n8n live & VM `2.2.0`, chờ người dùng)

- So `updatedAt` trên n8n live với `workflows/` trước khi sửa; sao lưu bản cũ ra thư mục tạm ngoài kho.
- Cập nhật `WF-B`, `WF-C`, `WF-W` (tuyệt đối giữ `Kiem_Khoa` có `KHOA_SHA256` thật trên `WF-W` live ID `7k1l66pdIa0jvFPP`).
- Chạy `test_workflow` với `pinData` nhỏ xác nhận không lỗi; chỉ publish và cập nhật VM lên `2.2.0` sau khi người dùng duyệt.

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Rà soát UI/UX toàn kho, chốt Q1–Q5 và lập kế hoạch chi tiết chia 7 phiên theo mức token | — | xong | Antigravity (Neon High + Helium High) | 25/12/2026 | cùng commit | `node test/kiem_so.js` | Lưu trên `main` để mọi agent đọc ngay; chưa sửa code |
| B2 | Phiên S1 [TB] — Đợt 1A: sửa `chonBangCP` so tên khoản mục chuẩn hóa (`WF-B`, `WF-C` khớp byte) + thêm `HS_Index_Manifest` ở `WF-W`/`Gop_Ho_So.js` + fallback `may_chu`/`ho_so_mau` | B1 | chưa làm | — | — | — | `npm run kiem`, `test/thu_quy_tac.js`, `kiem_cau_truc.js` | Tạo nhánh `feat/ui-ux-than-thien` từ `main` trước khi sửa |
| B3 | Phiên S2 [NẶNG] — Đợt 1B: R09 hiện tên tệp thật & 1 bảng so sánh, tác động câu chữ (`sheet-diff.ts`), mô tả 3 phần & dọn thuật ngữ kỹ thuật (`findings-logic.ts`), chú thích R12 | B2 | chưa làm | — | — | — | `tsc`, `vite build`, `node giao_dien/dung.js`, `npm run kiem` | Chỉ mở khi quota 5h mới đầy |
| B4 | Phiên S3 [NHẸ] — Đợt 1C: gỡ 2 thanh cuộn ngang chồng nhau ở `SheetPreviewPane.tsx` (dropdown + tab có mũi tên, 1 thanh cuộn bảng) & nghiệm thu Đợt 1 | B3 | chưa làm | — | — | — | `tsc`, `vite build`, `dung.js`, `npm run kiem`, `playwright_audit.py` | Giữ nguyên mọi selector test cũ |
| B5 | Phiên S4 [NHẸ–TB] — Đợt 2A: ngôn ngữ nghiệp vụ & hậu quả rõ ràng ở `ConflictModal.tsx` và `ExportStatus.tsx` | B4 | chưa làm | — | — | — | `tsc`, `vite build`, `dung.js`, `npm run kiem` | Nút nhảy tới mục chưa quyết đầu tiên |
| B6 | Phiên S5 [TB] — Đợt 2B: sửa KPI/biểu đồ/nhãn tác vụ `DashboardPage.tsx`, gợi ý `dossier_id`/giải thích trần/link hồ sơ `SystemPage.tsx` & nghiệm thu Đợt 2 | B5 | chưa làm | — | — | — | `tsc`, `vite build`, `dung.js`, `npm run kiem`, `playwright_audit.py` | — |
| B7 | Phiên S6 [TB] — Đợt 3: `UsersPage`, `PhieuInOverlay`, `AppShell`, `AuthScreen`, `AccountPage`, bỏ `<p className="loi">` rỗng; đóng gói `2.2.0` + `CHANGELOG.md` + `thiet_ke_quy_trinh.md` | B6 | chưa làm | — | — | — | `tsc`, `vite build`, `dung.js`, `npm run kiem` | Ghi rõ đổi `WF-W` cần đồng bộ/nhập lại |
| B8 | Phiên S6/S7 [NHẸ] — Kiểm thử tổng hợp 4 khổ màn hình, mở PR `feat/ui-ux-than-thien` → `main`, chờ CI xanh | B7 | chưa làm | — | — | — | `npm run kiem`, `kiem_so.js`, `kiem_ngu_canh.js`, `playwright_audit.py`, CI | Xin duyệt người dùng trước khi merge `main` |
| B9 | Phiên S7 [NHẸ] — Đồng bộ `WF-B`, `WF-C`, `WF-W` lên n8n live (giữ `Kiem_Khoa` thật) & cập nhật VM lên `2.2.0` | B8 | chờ người dùng | — | — | — | `test_workflow` pinData, đối chiếu `updatedAt`, kiểm VM | Chỉ publish & cập nhật live sau khi người dùng duyệt |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity (Neon High) | B1 (Phiên S0) | Nhánh `main`. Rà soát toàn bộ UI/UX (12 vấn đề P0–P2), người dùng chốt Q1–Q5, lập sổ kế hoạch `docs/ke_hoach/ui_ux_than_thien.md` chia 7 phiên theo mức token + cập nhật `docs/ke_hoach/README.md`. Chưa sửa code/workflow để bảo toàn quota 5h. | `node test/kiem_so.js` (xem commit) | — | — | Phiên sau bắt đầu **S1 / Bước B2**: tạo nhánh `feat/ui-ux-than-thien` từ `main`, sửa `chonBangCP` (`nodes/WF-B/Chay_Quy_Tac.js` & `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js`, giữ khớp từng byte) và thêm `HS_Index_Manifest` vào `WF-W` + `nodes/WF-W/Gop_Ho_So.js`. Không mở **S2 / B3** [NẶNG] nếu quota 5h sắp cạn. |

## Đang dở, không được làm tiếp khi chưa hỏi

- Chưa sửa code hay workflow nào (`B1` chỉ lập kế hoạch).
- Phiên sau chủ động thực hiện tuần tự `B2 → B8` trên nhánh `feat/ui-ux-than-thien` theo đúng sơ đồ phiên/quota mà không cần hỏi lại (Q4, Q5).
- Chỉ dừng hỏi lại khi: (1) có điểm rẽ nhánh mới hoặc mâu thuẫn quy tắc đã chốt trong `docs/thiet_ke_quy_trinh.md`, (2) trước khi merge `main` ở `B8`, (3) trước khi publish `WF-B`/`WF-C`/`WF-W` lên n8n live hoặc cập nhật VM ở `B9`.
