# Kế hoạch: Cải tiến toàn diện UI/UX theo chuẩn "5 giây hiểu ngay"

## Thông tin chung

- Mã việc: ui_ux_than_thien
- Mục tiêu: Nâng cấp toàn diện UI/UX TTQT theo nguyên tắc "5 giây hiểu ngay" (quyết nội dung gì, vì lý do gì, nội dung đổi ra sao nếu chọn) trên cả Bàn làm việc, Tổng quan, Quản trị, Phiếu in và nguồn sinh R09/metadata (WF-B, WF-C, WF-W).
- Phạm vi: `nodes/WF-B/Chay_Quy_Tac.js`, `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js`, `nodes/WF-W/Gop_Ho_So.js`, `workflows/WF-W.json`, `docs/ban_do_node.md`, `giao_dien/may_chu/`, `giao_dien/ho_so_mau.js`, `giao_dien/nguon/src/` (`findings-logic.ts`, `sheet-diff.ts`, `api.ts`, `schemas.ts`, `index.css`, `WorkspacePage.tsx`, `SheetPreviewPane.tsx`, `ConflictModal.tsx`, `ExportStatus.tsx`, `PhieuInOverlay.tsx`, `DashboardPage.tsx`, `SystemPage.tsx`, `UsersPage.tsx`, `AppShell.tsx`, `AuthScreen.tsx`, `AccountPage.tsx`), `test/`, `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`. KHÔNG hard-code dữ liệu hồ sơ cụ thể; KHÔNG publish workflow live, KHÔNG chạy hồ sơ thật, KHÔNG merge `main` khi chưa duyệt.
- Người yêu cầu: người dùng
- Ngày mở: 25/12/2026
- Trạng thái chung: đã đóng
- Nhánh chính đang phát triển: hỗ trợ cả **2 chế độ chạy với Codex**, kết thúc đều gộp về `feat/ui-ux-than-thien` để Antigravity tổng hợp & mở PR vào `main`:
  - **Chế độ song song (khuyến nghị khi giao 3 task Codex độc lập từ `main`):** 3 nhánh tách biệt ranh giới file mã nguồn 100%: `codex/ui-ux-dot-1` (Gói 1 · P0), `codex/ui-ux-dot-2` (Gói 2 · P1), `codex/ui-ux-dot-3` (Gói 3 · P2).
  - **Chế độ tuần tự (1 nhánh duy nhất):** làm nối tiếp Gói 1 → Gói 2 → Gói 3 trên `feat/ui-ux-than-thien`.

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 25/12/2026 | Q1 | Phương án A — sửa cả backend (`WF-B`/`WF-C` so sánh R09 theo tên khoản mục + tên nhóm cha chuẩn hóa, tránh lệch giả La Mã; `WF-W` đọc thêm `Index_Manifest` trả tên tệp/số văn bản thật) và giao diện React. | "Q1 A" |
| 25/12/2026 | Q2 | Triển khai tuần tự đủ cả 3 đợt (Đợt 1 P0 → Đợt 2 P1 → Đợt 3 P2). | "Q2 cả 3 đợt" |
| 25/12/2026 | Q3 | Giữ dropdown "Chuyển bảng" + dãy tab `#tabs` gọn có nút mũi tên trái/phải, bỏ thanh cuộn ngang thứ 2, chỉ giữ 1 thanh cuộn ngang duy nhất cho bảng số liệu. | "Q3 đồng ý" |
| 25/12/2026 | Q4 | Chủ động tự đánh giá, tự đề xuất tối ưu trong quá trình làm; chỉ dừng hỏi khi có điểm rẽ nhánh mới, vi phạm/thay đổi quy tắc đã chốt, hoặc đến cổng duyệt (publish live / chạy hồ sơ thật / merge `main`). | "tự đánh giá, tự đề xuất tối ưu, chỉ rẽ nhánh hoặc vi phạm quy tắc đã quyết mới hỏi lại ý tôi" |
| 25/12/2026 | Q5 | Đảm bảo sổ kế hoạch đủ rõ để Claude, Codex và Antigravity tiếp quản liền mạch giữa các phiên; né đụng quota 5h của Antigravity. | "đảm bảo rằng kể cả claude, codex hay antigravity phiên sau cũng đều có thể biết... Lưu ý quota limit 5h sắp hết" |
| 25/12/2026 | Q6 | Giao 3 gói chính (`B2`–`B7`) cho **Codex** thực hiện (người dùng giao tiếp với Codex ở khung chat); **Antigravity** chịu trách nhiệm cuối cùng về tổng hợp nhánh, rà soát nghiệm thu chất lượng, đóng gói `2.2.0`, tạo PR `main` và đồng bộ live (`B8`–`B9`). | "Hiện quota của Codex vẫn còn nhiều, soạn lại docs/ke_hoach/ui_ux_than_thien.md để giao các nhánh chính qua cho codex làm... Đến cuối cùng Antigravity sẽ chịu trách nhiệm tổng hợp, rà soát để đảm bảo tất cả các chỉnh sửa đạt yêu cầu." |

## Phân vai Codex ↔ Antigravity & Ranh giới file (chống xung đột 100%)

| Gói | Phụ trách | Nhánh | Bước | File ĐƯỢC PHÉP sửa (sở hữu độc quyền) | File KHÔNG ĐƯỢC chạm |
| --- | --- | --- | --- | --- | --- |
| **Gói Codex 1** | Codex | `codex/ui-ux-dot-1` *(hoặc `feat/ui-ux-than-thien`)* | B2 + B3 + B4 (Đợt 1 · P0) | `nodes/WF-B/Chay_Quy_Tac.js`, `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js`, `nodes/WF-W/Gop_Ho_So.js`, `workflows/WF-W.json`, `docs/ban_do_node.md`, `giao_dien/may_chu/*`, `giao_dien/ho_so_mau.js`, `test/thu_quy_tac.js`, `giao_dien/nguon/src/lib/api.ts`, `giao_dien/nguon/src/lib/schemas.ts`, `giao_dien/nguon/src/lib/findings-logic.ts`, `giao_dien/nguon/src/lib/sheet-diff.ts`, `giao_dien/nguon/src/features/workspace/WorkspacePage.tsx`, `giao_dien/nguon/src/features/workspace/SheetPreviewPane.tsx`, `giao_dien/nguon/src/index.css` | Không sửa file của Gói 2/Gói 3; không tăng version `package.json`/`package-lock.json`; không sửa `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/README.md` |
| **Gói Codex 2** | Codex | `codex/ui-ux-dot-2` *(hoặc `feat/ui-ux-than-thien`)* | B5 + B6 (Đợt 2 · P1) | `giao_dien/nguon/src/features/workspace/ConflictModal.tsx`, `giao_dien/nguon/src/features/workspace/ExportStatus.tsx`, `giao_dien/nguon/src/features/dashboard/DashboardPage.tsx`, `giao_dien/nguon/src/features/admin/SystemPage.tsx` | Không sửa `index.css`, file của Gói 1/Gói 3; không tăng version `package.json`/`package-lock.json`; không sửa `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/README.md` |
| **Gói Codex 3** | Codex | `codex/ui-ux-dot-3` *(hoặc `feat/ui-ux-than-thien`)* | B7 (Đợt 3 · P2) | `giao_dien/nguon/src/features/admin/UsersPage.tsx`, `giao_dien/nguon/src/features/workspace/PhieuInOverlay.tsx`, `giao_dien/nguon/src/components/AppShell.tsx`, `giao_dien/nguon/src/features/auth/AuthScreen.tsx`, `giao_dien/nguon/src/features/auth/AccountPage.tsx` | Không sửa `index.css`, file của Gói 1/Gói 2; không tăng version `package.json`/`package-lock.json`; không sửa `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/README.md` |
| **Gói Antigravity** | Antigravity | `feat/ui-ux-than-thien` → PR `main` | B8 + B9 (Tổng hợp & Live) | Gộp 3 nhánh Codex, sửa nốt thiếu sót phát hiện khi review, rebuild `giao_dien/web/` thống nhất, `giao_dien/package.json` + `package-lock.json` (`2.2.0`), `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/ui_ux_than_thien.md`, `docs/ke_hoach/README.md`, `docs/nhat_ky.md` (nếu > 10 dòng) | Không publish workflow live, không chạy hồ sơ thật, không merge `main` khi chưa duyệt |

### Quy tắc phối hợp & báo cáo cuối mỗi gói Codex

1. Mỗi gói **chỉ sửa file thuộc quyền sở hữu của gói đó** (ví dụ: dọn `<p className="loi" role="alert">` rỗng trong `WorkspacePage.tsx` làm ở Gói 1; trong `DashboardPage.tsx`/`SystemPage.tsx` làm ở Gói 2; trong `AuthScreen.tsx`/`AccountPage.tsx`/`UsersPage.tsx` làm ở Gói 3 — không chạm chéo nhau).
2. Không tự tăng version `giao_dien/package.json` / `package-lock.json`, không sửa `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`, `docs/ke_hoach/README.md` ở các nhánh song song để tránh xung đột khi gộp.
3. Trên mỗi nhánh, Codex vẫn bắt buộc chạy `npx tsc --noEmit` (trong `giao_dien/nguon/`), `npm --prefix giao_dien/nguon run build`, `node giao_dien/dung.js`, và `npm run kiem` để tự kiểm chứng trước khi push (lưu ý: nếu chạy song song từ `main`, Antigravity sẽ tự rebuild lại `giao_dien/web/` thống nhất sau khi gộp cả 3 nhánh ở `B8`).
4. **Mẫu báo cáo bắt buộc cuối mỗi gói Codex:**
   - (1) Tên nhánh & mã commit đã push.
   - (2) Danh sách file đã sửa + các cải tiến UX tự đề xuất thêm (nếu có).
   - (3) Kết quả lệnh test thực tế (`tsc`, `vite build`, `dung.js`, `npm run kiem`, `playwright_audit.py` nếu chạy được).
   - (4) Lưu ý / điểm rẽ nhánh (nếu có) cần Antigravity rà kỹ khi tổng hợp.

## Prompt giao việc mẫu cho Codex (copy-paste trực tiếp vào khung chat)

### Prompt Gói 1 — Đợt 1 (P0 · B2 + B3 + B4)

```text
Đọc AGENTS.md và docs/ke_hoach/ui_ux_than_thien.md (mục Gói Codex 1 và đặc tả B2–B4).
Tạo nhánh `codex/ui-ux-dot-1` từ `main` và thực hiện trọn Đợt 1 (P0) theo đúng ranh giới file của Gói 1:
1. Backend R09 & Metadata (B2):
   - Sửa `chonBangCP` ở CẢ HAI file `nodes/WF-B/Chay_Quy_Tac.js` và `nodes/WF-C/Doc_Raw_Chi_Phi_CDT.js` (khối `// <chon-bang>` đến `// </chon-bang>` phải giống hệt nhau từng byte): so sánh theo tên nhóm cha + tên khoản mục chuẩn hóa (bỏ tiền tố La Mã/số đầu dòng) để hết báo lệch giả khi lệch bậc I/II/III; tách dòng 0 đồng chỉ có ở 1 bảng khỏi chênh lệch tiền thật; rút gọn `canhBao`. Không hard-code hồ sơ cụ thể. Thêm ca kiểm thử mới vào `test/thu_quy_tac.js`.
   - Thêm node `HS_Index_Manifest` (googleSheets read `Index_Manifest`, credential `GSheets_TTQT`, retry 3, `onError: continueRegularOutput`) giữa `HS_Xuat` và `HS_Liet_Ke_Mau` trong `workflows/WF-W.json`; trả thêm `index_manifest` rút gọn (`ref_id`, `file_id`, `file_name`, `doc_group`, `doc_no`, `doc_date`) ở `nodes/WF-W/Gop_Ho_So.js`; cập nhật `docs/ban_do_node.md`. KHÔNG sửa `Kiem_Khoa`.
   - Thêm fallback `index_manifest: []` ở `giao_dien/may_chu/` và dữ liệu mẫu ở `giao_dien/ho_so_mau.js`.
2. Bàn làm việc Workspace (B3):
   - Cập nhật `giao_dien/nguon/src/lib/api.ts`, `schemas.ts` nhận optional `index_manifest`.
   - `giao_dien/nguon/src/lib/findings-logic.ts`: đổi mã `CP-*`/`PL-*` sang tên tệp/số văn bản thật + loại tài liệu; gom R09 chọn bảng chi phí thành 1 bảng so sánh ngắn ở phần Lý do (không lặp cảnh báo dài dưới từng radio); đổi mô tả phương án đang tạm dùng thành "Đang tạm dùng bảng này trong bản nháp (chọn để chốt chính thức)"; bổ sung mô tả 3 phần (Cần quyết gì / Vì lý do gì / Nếu chọn sẽ đổi gì) cho các quy tắc còn thiếu (`R02`, `R03`, `R06`, `R13`, `R14`, `R16`, `R_CHK`, các nhánh `R09|...`); dọn thuật ngữ kỹ thuật & tiếng Việt không dấu; thêm 1 dòng giải thích lý do ẩn ô nhập riêng một chiều ở `R12`.
   - `giao_dien/nguon/src/lib/sheet-diff.ts` và `giao_dien/nguon/src/features/workspace/WorkspacePage.tsx`: hiện trích đoạn thực tế (2–3 dòng thêm/bỏ/đổi trong `Thong_Tin_Chung`) khi câu chữ báo cáo đổi; chỉ render `<p className="loi" role="alert">` khi có lỗi trong `WorkspacePage.tsx`.
3. Một thanh cuộn ngang duy nhất (B4):
   - `giao_dien/nguon/src/features/workspace/SheetPreviewPane.tsx` và `giao_dien/nguon/src/index.css`: giữ dropdown "Chuyển bảng" + dãy tab `#tabs` có nút mũi tên trái/phải, bỏ thanh cuộn ngang trên `#tabs` để chỉ còn 1 thanh cuộn ngang `.sheet-top-scroll` cho bảng. Giữ nguyên toàn bộ selector test cũ (`#tabs`, `#c1`, `#c2`, `#c3`, `.tien`, `#tachra`, `#hoan`, `#dau .ghi`, `#n-tt`, `#td-yk`, `#phieu`).
4. Không chạm file của Gói 2/Gói 3, không sửa `package.json`/`CHANGELOG.md`/`docs/thiet_ke_quy_trinh.md`/`docs/ke_hoach/README.md`. Không publish n8n live, không chạy hồ sơ thật, không merge `main`.
5. Chạy `npx tsc --noEmit` (trong `giao_dien/nguon/`), `npm --prefix giao_dien/nguon run build`, `node giao_dien/dung.js`, `npm run kiem`, commit + push nhánh `codex/ui-ux-dot-1`, rồi báo cáo đủ 4 mục theo kế hoạch (nhánh/commit, file đã sửa & cải tiến thêm, kết quả test, lưu ý cho Antigravity).
```

### Prompt Gói 2 — Đợt 2 (P1 · B5 + B6)

```text
Đọc AGENTS.md và docs/ke_hoach/ui_ux_than_thien.md (mục Gói Codex 2 và đặc tả B5–B6).
Tạo nhánh `codex/ui-ux-dot-2` từ `main` và thực hiện trọn Đợt 2 (P1) theo đúng ranh giới file của Gói 2:
1. `giao_dien/nguon/src/features/workspace/ConflictModal.tsx`: thay "Google Sheets", "Findings", `finding_id` thô bằng ngôn ngữ nghiệp vụ ("Bản đã lưu trên hệ thống" vs "Lựa chọn bạn vừa chỉnh"), nêu rõ hậu quả mất/đè dữ liệu và ảnh hưởng phụ lục ngay trên 2 nút hành động; chỉ render `<p className="loi" role="alert">` khi có lỗi.
2. `giao_dien/nguon/src/features/workspace/ExportStatus.tsx`: bỏ `SW-KT`, `XAC_NHAN_XUAT_LAI`, ghi chú raw; khi bị chặn xuất hiện rõ số mục chưa quyết kèm nút nhảy thẳng tới mục chưa quyết đầu tiên; ghi rõ hậu quả khi bấm xuất lại (tạo phiên bản mới trong thư mục kết quả).
3. `giao_dien/nguon/src/features/dashboard/DashboardPage.tsx`: đồng nhất công thức KPI "Sau thẩm tra" và chênh lệch (hiển thị `—` cho hồ sơ chưa có `verified_total`); tách rõ đơn vị phụ đề biểu đồ tròn (không trộn số phát hiện với tiền đồng); thay cụm kỹ thuật (`Biểu mẫu n8n`, `formTrigger`, `N8N_DIA_CHI`, `WF-0`, `WF-B`) bằng tên tác vụ nghiệp vụ; tách/làm rõ thao tác đổi hạn vs trả hồ sơ về hàng chờ; chỉ render `<p className="loi" role="alert">` khi có lỗi.
4. `giao_dien/nguon/src/features/admin/SystemPage.tsx`: ở `HanMucGemini` thêm gợi ý/chọn `dossier_id` từ danh sách hồ sơ đang có, giải thích ý nghĩa trần `0` và hành vi khi chạm trần, dùng style `.loi` cho lỗi; ở `Loi_Van_Hanh` thêm thời điểm gần nhất & link mở thẳng hồ sơ bị lỗi; Việt hóa biệt ngữ (`WF-E`, `WF-W`, `TTQT_BoNho`, `bản băm khóa`), giữ mã workflow ở chi tiết phụ cho quản trị; chỉ render `<p className="loi" role="alert">` khi có lỗi.
5. Không chạm `index.css`, file của Gói 1/Gói 3, không sửa `package.json`/`CHANGELOG.md`/`docs/thiet_ke_quy_trinh.md`/`docs/ke_hoach/README.md`. Không hard-code hồ sơ cụ thể, không merge `main`.
6. Chạy `npx tsc --noEmit` (trong `giao_dien/nguon/`), `npm --prefix giao_dien/nguon run build`, `node giao_dien/dung.js`, `npm run kiem`, commit + push nhánh `codex/ui-ux-dot-2`, rồi báo cáo đủ 4 mục theo kế hoạch.
```

### Prompt Gói 3 — Đợt 3 (P2 · B7)

```text
Đọc AGENTS.md và docs/ke_hoach/ui_ux_than_thien.md (mục Gói Codex 3 và đặc tả B7).
Tạo nhánh `codex/ui-ux-dot-3` từ `main` và thực hiện trọn Đợt 3 (P2) theo đúng ranh giới file của Gói 3:
1. `giao_dien/nguon/src/features/admin/UsersPage.tsx`: thêm xác nhận ngắn (nêu rõ hậu quả: người bị khóa không đăng nhập được ngay / quyền truy cập đổi ngay) trước khi đổi vai trò hoặc khóa/mở khóa tài khoản; bỏ dòng phụ lặp với `<Badge>`; chỉ render `<p className="loi" role="alert">` khi có lỗi.
2. `giao_dien/nguon/src/features/workspace/PhieuInOverlay.tsx`: đổi "Quyết ở bảng Findings" sang văn phong hành chính; đưa cảnh báo "Phiếu nháp — còn X phát hiện chưa quyết" lên đầu phiếu; bỏ index cứng (`1`/`2`) cho dấu tăng/giảm (lấy từ trường dữ liệu).
3. `giao_dien/nguon/src/components/AppShell.tsx`: làm rõ banner chế độ mẫu ("Chế độ xem thử dữ liệu mẫu — thao tác không ghi vào hồ sơ thật"); thêm nút đăng xuất gọn trên thanh đầu trang.
4. `giao_dien/nguon/src/features/auth/AuthScreen.tsx` và `giao_dien/nguon/src/features/auth/AccountPage.tsx`: thêm nút hiện/ẩn mật khẩu; chỉ render `<p className="loi" role="alert">` khi có lỗi; làm rõ hướng dẫn khôi phục mật khẩu (bỏ "cửa sổ cài đặt" mơ hồ); thêm toast xác nhận khi đổi giao diện Sáng/Tối.
5. Không chạm `index.css`, file của Gói 1/Gói 2, không sửa `package.json`/`CHANGELOG.md`/`docs/thiet_ke_quy_trinh.md`/`docs/ke_hoach/README.md`. Giữ nguyên selector test cũ (`#phieu`, v.v.), không merge `main`.
6. Chạy `npx tsc --noEmit` (trong `giao_dien/nguon/`), `npm --prefix giao_dien/nguon run build`, `node giao_dien/dung.js`, `npm run kiem`, commit + push nhánh `codex/ui-ux-dot-3`, rồi báo cáo đủ 4 mục theo kế hoạch.
```

## Đặc tả kỹ thuật chi tiết từng bước (B2–B9)

### B2 (Gói Codex 1 — Đợt 1A Backend R09 & Metadata)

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
  - Giữ fallback `index_manifest: []` ở `giao_dien/may_chu/` và dữ liệu mẫu ở `giao_dien/ho_so_mau.js` để kiểm thử R09 hiện tên tệp thật.
  - **Bẫy bắt buộc:** KHÔNG chạm vào `Kiem_Khoa` (chứa `KHOA_SHA256` thật trên n8n live ở bước B9).

### B3 (Gói Codex 1 — Đợt 1B Workspace: R09, Tác động câu chữ & Mô tả 3 phần)

- `giao_dien/nguon/src/lib/api.ts`, `giao_dien/nguon/src/lib/schemas.ts`: thêm trường optional `index_manifest`.
- `giao_dien/nguon/src/lib/findings-logic.ts`:
  - Tra `index_manifest` để đổi mã `CP-*`/`PL-*` sang tên tệp / số văn bản thật kèm loại tài liệu (fallback mã nếu thiếu dữ liệu).
  - R09 `Chọn bảng chi phí chính`: gom thành **1 bảng so sánh ngắn** ở phần *Lý do* (tên tài liệu, loại, số dòng, tổng đề nghị quyết toán, chênh lệch), **không lặp** cảnh báo 15 dòng dưới từng radio; dưới phương án đang tạm dùng đổi `"Phụ lục giữ nguyên."` thành `"Đang tạm dùng bảng này trong bản nháp (chọn để chốt chính thức)"`.
  - Bổ sung `moTaFn` chuẩn 3 phần (*Cần quyết gì / Vì lý do gì / Nếu chọn sẽ đổi gì*) cho `R02`, `R03`, `R06`, `R13`, `R14`, `R16`, `R_CHK`, `R09|thieu-mau-*`, `R09|thieu-nguon-von`, `R09|thieu-von-theo-nam`, `R09|thieu-<key>`, `R09|vat-tu-ton-dong`, `R09|chon-nhieu-bang-chi-phi`.
  - Dọn sạch thuật ngữ kỹ thuật (`Raw_Chi_Phi_CDT`, `Thong_Tin_Du_An`, `Nguon_Von`, `Von_Theo_Nam`, `WF-X`, `WF-0`, `chi_ref_id`, `mau_qtda_co`) và chuỗi tiếng Việt không dấu (`GOI KHONG CO TRONG KHLCNT`, `Thong_Tin_Du_An chua co khoa...`, v.v.).
  - Riêng `R12` (đã ẩn `yk` nhập số một phía): hiển thị 1 dòng giải thích rõ *"Gói gộp xây dựng–thiết bị phải quyết cả nhóm để bảo toàn tổng tiền"*.
- `giao_dien/nguon/src/lib/sheet-diff.ts`, `giao_dien/nguon/src/features/workspace/WorkspacePage.tsx`:
  - Khi số tiền giữ nguyên nhưng câu chữ báo cáo có đổi (`Thong_Tin_Chung` `ttc.r`), hiển thị trích đoạn thực tế 2–3 dòng chính (thêm/bỏ/đổi) ngay dưới từng phương án chọn thay vì câu chung chung `"Số tiền giữ nguyên, câu chữ báo cáo có đổi."`.
  - Chỉ render `<p className="loi" role="alert">` khi có lỗi trong `WorkspacePage.tsx`.

### B4 (Gói Codex 1 — Đợt 1C SheetPreviewPane 1 thanh cuộn ngang)

- `giao_dien/nguon/src/features/workspace/SheetPreviewPane.tsx`, `giao_dien/nguon/src/index.css`:
  - Giữ dropdown `"Chuyển bảng"` + dãy tab `#tabs` có nút mũi tên trượt trái/phải, ẩn/bỏ thanh cuộn ngang trên `#tabs` để chỉ còn **1 thanh cuộn ngang duy nhất** (`.sheet-top-scroll`) cho bảng số liệu.
  - **Bẫy bắt buộc:** Giữ nguyên toàn bộ selector mà `giao_dien/thu_trinh_duyet.js` và `test/playwright_audit.py` đang dùng (`#tabs`, `#c1`, `#c2`, `#c3`, `.tien`, `#tachra`, `#hoan`, `#dau .ghi`, `#n-tt`, `#td-yk`, `#phieu`).

### B5 (Gói Codex 2 — Đợt 2A ConflictModal & ExportStatus)

- `giao_dien/nguon/src/features/workspace/ConflictModal.tsx`: thay `"Google Sheets"`, `"Findings"`, mã `finding_id` thô bằng ngôn ngữ nghiệp vụ (*"Bản đã lưu trên hệ thống"* vs *"Lựa chọn bạn vừa chỉnh"*), nêu rõ hậu quả ngay trên 2 nút hành động; chỉ render `<p className="loi" role="alert">` khi có lỗi.
- `giao_dien/nguon/src/features/workspace/ExportStatus.tsx`: bỏ `SW-KT`, `XAC_NHAN_XUAT_LAI`, ghi chú raw; khi bị chặn xuất hiện rõ số mục chưa quyết + nút nhảy thẳng tới mục chưa quyết đầu tiên; ghi rõ hậu quả khi bấm xuất lại (tạo phiên bản mới trong thư mục kết quả).

### B6 (Gói Codex 2 — Đợt 2B DashboardPage & SystemPage)

- `giao_dien/nguon/src/features/dashboard/DashboardPage.tsx`:
  - Đồng nhất công thức KPI `"Sau thẩm tra"` và chênh lệch (không cộng/trừ lệch tập hồ sơ); hiển thị `—` cho hồ sơ chưa có `verified_total`.
  - Tách rõ đơn vị ở phụ đề biểu đồ tròn (không trộn số phát hiện với giá trị đồng).
  - Thay cụm kỹ thuật (`Biểu mẫu n8n`, `formTrigger`, `N8N_DIA_CHI`, `WF-0`, `WF-B`) bằng tên tác vụ nghiệp vụ.
  - Tách/làm rõ thao tác đổi hạn và trả hồ sơ về hàng chờ (không bắt người dùng đoán phải chọn `"Chưa giao"`).
  - Chỉ render `<p className="loi" role="alert">` khi có lỗi.
- `giao_dien/nguon/src/features/admin/SystemPage.tsx`:
  - Ở `HanMucGemini`: thêm gợi ý/chọn `dossier_id` từ danh sách hồ sơ đang có, giải thích ý nghĩa trần `0` và hành vi khi chạm trần; dùng style `.loi` thay `<p role="status">` cho thông báo lỗi.
  - Ở `Loi_Van_Hanh`: bổ sung thời điểm gần nhất & liên kết mở thẳng hồ sơ bị lỗi.
  - Việt hóa biệt ngữ (`WF-E`, `WF-W`, `TTQT_BoNho`, `bản băm khóa`), giữ mã workflow ở phần chi tiết phụ cho quản trị viên.
  - Chỉ render `<p className="loi" role="alert">` khi có lỗi.

### B7 (Gói Codex 3 — Đợt 3 P2)

- `giao_dien/nguon/src/features/admin/UsersPage.tsx`: xác nhận ngắn (nêu rõ hậu quả) trước khi đổi vai trò hoặc khóa/mở khóa tài khoản; bỏ dòng phụ lặp với `<Badge>`; chỉ render `<p className="loi" role="alert">` khi có lỗi.
- `giao_dien/nguon/src/features/workspace/PhieuInOverlay.tsx`: đổi `"Quyết ở bảng Findings"` sang văn phong hành chính; đưa cảnh báo *"Phiếu nháp — còn X phát hiện chưa quyết"* lên đầu phiếu; bỏ index cứng (`1`/`2`) cho dấu tăng/giảm.
- `giao_dien/nguon/src/components/AppShell.tsx`: làm rõ banner chế độ mẫu (*"Chế độ xem thử dữ liệu mẫu — thao tác không ghi vào hồ sơ thật"*); thêm nút đăng xuất gọn trên thanh đầu trang.
- `giao_dien/nguon/src/features/auth/AuthScreen.tsx`, `AccountPage.tsx`: thêm nút hiện/ẩn mật khẩu; chỉ render `<p className="loi" role="alert">` khi có lỗi; làm rõ hướng dẫn khôi phục mật khẩu; thêm toast xác nhận khi đổi giao diện Sáng/Tối.

### B8 (Antigravity — Tổng hợp, Rà soát, Đóng gói `2.2.0` & PR `main`)

**Checklist rà soát tổng hợp bắt buộc của Antigravity:**
1. Đối chiếu mọi nhánh/PR của Codex với **12 vấn đề P0–P2** và chuẩn *"5 giây hiểu ngay"* (không lọt thuật ngữ kỹ thuật, không hard-code hồ sơ, không báo lệch giả La Mã, không lặp 15 dòng ở R09, thấy rõ trích đoạn câu chữ đổi, chỉ có 1 thanh cuộn ngang).
2. Gộp sạch 3 gói (`codex/ui-ux-dot-1`, `codex/ui-ux-dot-2`, `codex/ui-ux-dot-3`) vào `feat/ui-ux-than-thien`, giải quyết mọi xung đột (nếu có), tự sửa nốt mọi thiếu sót nhỏ phát hiện khi rà soát.
3. Rebuild sạch `giao_dien/web/` (`npm --prefix giao_dien/nguon run build && node giao_dien/dung.js`), tăng version `giao_dien/package.json` & `giao_dien/package-lock.json` (`2.1.11` → `2.2.0`), cập nhật `CHANGELOG.md` (ghi chú rõ thay đổi `WF-W` cần đồng bộ/nhập lại), cập nhật `docs/thiet_ke_quy_trinh.md` (quy tắc R09 so tên khoản mục chuẩn hóa + 1 dòng Nhật ký mục 8; chuyển dòng cũ sang `docs/nhat_ky.md` nếu > 10 dòng), cập nhật sổ điều phối `docs/ke_hoach/`.
4. Nghiệm thu toàn diện: `npx tsc --noEmit` (trong `giao_dien/nguon/`), `npm run kiem`, `node test/kiem_so.js`, `node scripts/kiem_ngu_canh.js`, `python3 test/playwright_audit.py` (4 khổ 1440/1280/1000/390). Mở PR `feat/ui-ux-than-thien` → `main`, chờ CI (`Kiem thu TTQT` + `Thu bo cai`) xanh 100%.
5. **Cổng duyệt người dùng:** Báo người dùng duyệt trước khi merge `main` và chuyển sang `B9`.

### B9 (Antigravity — Đồng bộ n8n live & VM `2.2.0`, chờ người dùng)

- So `updatedAt` trên n8n live với `workflows/` trước khi sửa; sao lưu bản cũ ra thư mục tạm ngoài kho.
- Cập nhật `WF-B`, `WF-C`, `WF-W` (tuyệt đối giữ `Kiem_Khoa` có `KHOA_SHA256` thật trên `WF-W` live ID `7k1l66pdIa0jvFPP`).
- Chạy `test_workflow` với `pinData` nhỏ xác nhận không lỗi; chỉ publish và cập nhật VM lên `2.2.0` sau khi người dùng duyệt.

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Rà soát UI/UX toàn kho, chốt Q1–Q6 và lập kế hoạch giao 3 gói cho Codex → Antigravity tổng hợp | — | xong | Antigravity (Neon High) | 25/12/2026 | b7fa965 | `node test/kiem_so.js` | Cập nhật phân vai Codex ở cùng commit kế tiếp |
| B2 | Gói Codex 1 (Đợt 1A): sửa `chonBangCP` so tên khoản mục chuẩn hóa (`WF-B`, `WF-C` khớp byte) + thêm `HS_Index_Manifest` ở `WF-W`/`Gop_Ho_So.js` + fallback `may_chu`/`ho_so_mau` | B1 | xong | Codex | 25/12/2026 | 1f66a5d | `npm run kiem`, `test/thu_quy_tac.js`, `kiem_cau_truc.js` | Đã gộp vào `feat/ui-ux-than-thien`; Antigravity sửa regex `chuanTen` + sync `jsCode` vào `WF-B`/`WF-C` JSON |
| B3 | Gói Codex 1 (Đợt 1B): R09 hiện tên tệp thật & 1 bảng so sánh, tác động câu chữ (`sheet-diff.ts`), mô tả 3 phần & dọn thuật ngữ kỹ thuật (`findings-logic.ts`), chú thích R12 | B2 | xong | Codex | 25/12/2026 | 1f66a5d | `tsc`, `vite build`, `node giao_dien/dung.js`, `npm run kiem` | Đã gộp; Antigravity sửa `soSanhNguon` lọc số hợp lệ |
| B4 | Gói Codex 1 (Đợt 1C): gỡ 2 thanh cuộn ngang chồng nhau ở `SheetPreviewPane.tsx` (dropdown + tab có mũi tên, 1 thanh cuộn bảng) | B3 | xong | Codex | 25/12/2026 | 1f66a5d | `tsc`, `vite build`, `dung.js`, `npm run kiem` | Đã gộp; Antigravity bỏ `overflow-x: hidden` trên `#c3 #cuon` để giữ cuộn trackpad |
| B5 | Gói Codex 2 (Đợt 2A): ngôn ngữ nghiệp vụ & hậu quả rõ ràng ở `ConflictModal.tsx` và `ExportStatus.tsx` | B1 | xong | Codex | 25/12/2026 | 73ffda4 | `tsc`, `vite build`, `dung.js`, `npm run kiem` | Đã gộp sạch vào `feat/ui-ux-than-thien` |
| B6 | Gói Codex 2 (Đợt 2B): sửa KPI/biểu đồ/nhãn tác vụ `DashboardPage.tsx`, gợi ý `dossier_id`/giải thích trần/link hồ sơ `SystemPage.tsx` | B5 | xong | Codex | 25/12/2026 | 73ffda4 | `tsc`, `vite build`, `dung.js`, `npm run kiem` | Đã gộp sạch vào `feat/ui-ux-than-thien` |
| B7 | Gói Codex 3 (Đợt 3): `UsersPage`, `PhieuInOverlay`, `AppShell`, `AuthScreen`, `AccountPage`, bỏ `<p className="loi">` rỗng | B1 | xong | Codex | 25/12/2026 | 77e0413 | `tsc`, `vite build`, `dung.js`, `npm run kiem` | Đã gộp sạch vào `feat/ui-ux-than-thien` |
| B8 | Antigravity tổng hợp 3 nhánh, rà soát 12 tiêu chí P0–P2, rebuild & đóng gói `2.2.0` (`CHANGELOG.md`, `thiet_ke_quy_trinh.md`), kiểm 4 khổ màn hình & mở PR → `main` | B4, B6, B7 | xong | Antigravity (Neon High + Helium High) | 25/12/2026 | 327e6c2 | `tsc`, `npm run kiem`, `kiem_so.js`, `kiem_ngu_canh.js`, `playwright_audit.py`, CI 9/9 pass | PR #12 đã gộp vào `main` (`327e6c2`) |
| B9 | Đồng bộ `WF-B`, `WF-C`, `WF-W` lên n8n live (giữ `Kiem_Khoa` thật) & cập nhật VM lên `2.2.4` | B8 | xong | Antigravity | 26/12/2026 | 91d3905, 00ce364 | `exec 18833`–`18835`, `18966` (`WF-B` `NDK-2026-01`), `publish_workflow` 3/3 active, VM `2.2.4` đã dọn sạch nháp cũ | Người dùng xác nhận đóng sổ 26/12/2026 |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 26/12/2026 | Antigravity | B9 (đóng sổ) | Chạy lại `WF-B` (`exec 18966`) cho `NDK-2026-01`; hoàn tất chuỗi bản vá UI/UX `2.2.1` (`e2733ec`) → `2.2.2` (`4c6d8ae`, khóa tạm + đếm ngược `MM:SS` phía máy chủ) → `2.2.3` (`fd41ca3`, không khóa giả 5 phút khi `0` dòng khớp `Findings`, thêm nút **Tải lại hồ sơ**) → `2.2.4` (`00ce364`, thêm `POST /api/ho-so/don-nhap-cu` + nút **Bỏ X nháp cũ không khớp**). Người dùng xác nhận đóng sổ `ui_ux_than_thien`. | VM `2.2.4` dọn sạch 5 nháp cũ (`Đã quyết hết` / `Đã ghi hết`); `node test/kiem_so.js` đạt | `WF-W` `exec 20119` gặp HTTP `429` giới hạn đọc Sheets 60 lượt/phút ngay sau khi dọn nháp cũ + tự reload trùng | Chờ 30–60 giây bấm **Thử lại** vào bình thường (có thể bỏ cờ `moi=1` trùng ở đợt tối ưu sau nếu cần) | — (đã đóng) |
| 25/12/2026 | Antigravity | B9 (đồng bộ sổ) | Ghi nhận `main` đã có thêm bản vá `2.2.1` (`e2733ec`) và khóa tạm/đếm ngược `2.2.2` (`4c6d8ae`); không đổi thêm workflow n8n (`WF-B`/`WF-C`/`WF-W` đã publish). Nhánh `chore/hoan-tat-ton-dong-publish-wflt`. | `npm run kiem` đạt 31/31; CI `main` xanh | — | — | Người dùng kéo `main` cập nhật VM `~/ttqt` lên `2.2.2` rồi kiểm trực quan giao diện để đóng việc |
| 25/12/2026 | Antigravity | B9 (n8n live) | PR #12 đã merge về `main` (`327e6c2`, 9/9 CI pass). Sao lưu 3 WF live ra thư mục tạm ngoài kho. Đẩy `WF-B` (`Chay_Quy_Tac` → `24473210-0ba9-412f-acbe-785464ba16c2`), `WF-C` (`Doc_Raw_Chi_Phi_CDT` → `fe33936f-5362-4387-a64b-4ff042f63b1d`) qua `day-node`, và cập nhật `WF-W` (`7k1l66pdIa0jvFPP` → `7db61339-aebd-4103-a338-f1445906c46c`, thêm `HS_Index_Manifest` giữa `HS_Xuat` và `HS_Liet_Ke_Mau`, cập nhật `Gop_Ho_So`, giữ nguyên `Kiem_Khoa` SHA `e6a60d0c3734c08b`). Publish cả 3 WF (all triggers activated). Đồng bộ `updatedAt`/`versionId` cho `WF-B`/`WF-C` (không kéo `WF-W` về kho để giữ bí mật `KHOA_SHA256`). | `exec 18833` (`WF-B` success: 0 lệch giả La Mã, chỉ ghi chú 0 đồng), `18834` (`WF-C` `Doc_Raw_Chi_Phi_CDT` success), `18835` (`WF-W` success: `Gop_Ho_So` trả `index_manifest`); `kiem_cau_truc`, `kiem_so`, `thu_quy_tac`, `thu_r09` đạt | `day-node` ban đầu 401 do dùng `$N8N_API_KEY` (Bearer) thay vì `$N8N_API_KEY_RAW` (`X-N8N-API-KEY`) | Chạy với `N8N_API_KEY="$N8N_API_KEY_RAW"` thành công 100% | Người dùng chạy lệnh cập nhật VM `~/ttqt` lên `2.2.0` (`git pull` + build lại container `web`), sau đó mở hồ sơ kiểm tra trực quan R09/tác động câu chữ/1 thanh cuộn rồi đóng việc `ui_ux_than_thien`. |
| 25/12/2026 | Antigravity (Neon High + Helium High) | B8 | Nhánh `feat/ui-ux-than-thien` tạo từ `main` (`34be545`). Gộp sạch 3 nhánh Codex (`1f66a5d`, `73ffda4`, `77e0413`, 0 xung đột). Rà soát và sửa 4 điểm kỹ thuật: (1) regex `chuanTen` ở `WF-B`/`WF-C` không cắt nhầm từ tiếng Việt như "Di dời" + thêm ca `thu_quy_tac.js`, (2) đồng bộ `jsCode` vào `workflows/WF-B_Quy_Tac_Doi_Chieu.json` và `WF-C_Soan_Bao_Cao.json`, (3) `soSanhNguon` lọc số hợp lệ, (4) chỉ ẩn scrollbar trên `#tabs` để giữ cuộn ngang trackpad trong `#c3 #cuon`. Đóng gói `2.2.0` (`package.json`, `lockfile`, `CHANGELOG.md`, `docs/thiet_ke_quy_trinh.md`, `docs/nhat_ky.md`), rebuild `giao_dien/web/`, mở PR #12 về `main`. | `tsc`, `vite build`, `dung.js`, `npm run kiem`, `kiem_so.js`, `kiem_ngu_canh.js`, `playwright_audit.py` (4 khổ), CI 9/9 đạt | (1) Regex `chuanTen` cũ có thể cắt nhầm "Di dời"/"Xi măng"; (2) `jsCode` chưa đồng bộ vào JSON workflow; (3) `soSanhNguon` trả `null` khi có 1 dòng gốc trống; (4) `#c3 #cuon` mất cuộn ngang trackpad | Đã khắc phục cả 4 lỗi ngay trong B8 | (đã merge `327e6c2` & deploy live ở dòng trên) |
| 25/12/2026 | Antigravity (Neon High) | B1 (cập nhật phân vai Codex) | Nhánh `main`. Chốt Q6: soạn lại `docs/ke_hoach/ui_ux_than_thien.md` chia 3 gói Codex tách biệt file 100% (`codex/ui-ux-dot-1`, `codex/ui-ux-dot-2`, `codex/ui-ux-dot-3`) kèm prompt copy-paste sẵn và checklist rà soát tổng hợp `B8`–`B9` cho Antigravity; cập nhật `docs/ke_hoach/README.md`. | `node test/kiem_so.js` đạt (xem commit) | — | — | Người dùng giao **3 gói Codex (`B2`–`B7`)** qua khung chat Codex. Khi Codex push xong, gọi **Antigravity** thực hiện **B8** (gộp nhánh, rà soát, đóng gói `2.2.0`, chạy test 4 khổ & CI PR). |
| 25/12/2026 | Antigravity (Neon High) | B1 (Phiên S0) | Nhánh `main`. Rà soát toàn bộ UI/UX (12 vấn đề P0–P2), người dùng chốt Q1–Q5, lập sổ kế hoạch `docs/ke_hoach/ui_ux_than_thien.md` (`b7fa965`) + cập nhật `docs/ke_hoach/README.md`. Chưa sửa code/workflow. | `node test/kiem_so.js` đạt (`b7fa965`) | — | — | (đã cập nhật lại phân vai Codex ở dòng trên) |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
