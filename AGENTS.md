# Hướng dẫn cho trợ lý AI (Claude, Antigravity/Gemini, Codex, Cursor…)

Hệ thống TTQT: lập dự thảo báo cáo thẩm tra quyết toán vốn đầu tư trên n8n + Gemini + Google Sheets/Drive.
Người dùng không viết code, đã quen n8n. Luôn trả lời bằng tiếng Việt.

## Đọc trước khi làm

0. **Sổ điều phối `docs/ke_hoach/README.md`** và file kế hoạch của việc liên quan (đọc đầu mỗi phiên).
1. `CLAUDE.md`: bản đồ kiến trúc gọn (workflow, ID, luồng, "sửa X mở file Y", hàm chép ở nhiều node).
2. `README.md` (cấu trúc, kiểm thử); máy mới: `docs/cai_dat_may_moi.md`. Lệnh từ `lenh/`: `/sua-node`, `/them-quy-tac`, `/dong-bo`, `/xu-ly-loi`.
3. `docs/thiet_ke_quy_trinh.md`: **nguồn sự thật** (chỉ đọc đúng mục cần).
4. Tài liệu khác theo người đọc (`ai_skill_ttqt.md`, `huong_dan_van_hanh.md`, `bat_dau.md`, `thuat_ngu.md`): tra `docs/README.md` (thêm file vào `docs/` phải thêm dòng ở đây).

## Cách tra nhanh (tiết kiệm token, 24/11/2026)

- KHÔNG đọc `workflows/*.json` (100–300 KB). Code node: `nodes/<WF>/<Node>.js`, prompt: `.txt`. Vị trí/kết nối/tab: tìm trong `docs/ban_do_node.md`.
- Node > 40 KB (Soan_File, Dung_Phu_Luc, Tong_Hop_Thong_Tin, Chay_Quy_Tac): tra `docs/muc_luc_ham.md` trước, chỉ đọc đúng khoảng dòng.
- `docs/thiet_ke_quy_trinh.md`: chỉ đọc đúng mục (1 quy tắc · 2 ID/Config · 3 luồng/10 nhóm · 4 workflow/TTDA · 5 quy tắc WF-B · 6 cách lấy số · 7 sửa/bẫy · 8 việc mở/10 dòng nhật ký). Nhật ký cũ: `docs/nhat_ky.md`.
- Chỉ đọc/sửa node liên quan; không dọn dẹp node khác (ghi vào Việc mở mục 8); không dựng lại workflow.
- Node lớn: gom chỉnh sửa vào 1 lượt; chỉ đổi đầu ra thì thêm node Code nhỏ sau.
- Sửa mẫu code chép ở nhiều node (`CLAUDE.md`): sửa đủ mọi bản trong 1 lượt (`npm run kiem` kiểm một phần).
- Kiểm bằng `test_workflow` pinData nhỏ, `get_workflow_execution` chỉ node đã sửa.



## Quy ước bất di bất dịch

- Không đổi tên node tùy tiện: `renameNode` không sửa `$('Tên')` trong code (Sheets thô `*_Tho`, node ghép giữ tên cũ); `kiem_cau_truc.js` bắt lỗi này.
- Tên workflow dạng `WF-…`/`SW-…` kèm mô tả ngắn; workflow tạm chạy 1 lần rồi archive.
- Số Điều 20 (định mức phí), Điều 21 (thời hạn) lấy từ Legal_Store (`ND-193-2026`); không tự sửa.
- Chỗ thiếu dữ kiện ghi `[CẦN BỔ SUNG: khóa]` hoặc `[ĐIỀN TAY]`; nhận xét định tính ghi `[CẦN KIỂM TRA]`.
- Khóa Sheets: TTDA, Locked_Numbers `khoa` = `dossier_id|key`; Findings `finding_id` = `dossier_id|rule|khóa`; Raw/Khoi_Luong/Nghiem_Thu update theo `row_number`. Mọi dòng có `dossier_id`; ô ≤ 50.000 ký tự (`key__2…`, Exact_Store ≤ 45.000).
- `ref_id` = tiền tố nhóm (PL, HD, CP, KB, KT, KH, KL) + 6 ký tự cuối `file_id`.

## Nguyên tắc số 1: quy tắc người dùng đưa ra là quy tắc CHUNG cho mọi hồ sơ (08/12/2026)

1. Mọi yêu cầu, chỉnh sửa từ hồ sơ `TEST-…` là quy tắc chung cho mọi hồ sơ sau này.
2. Quy tắc mới ghi vào `docs/thiet_ke_quy_trinh.md` (mục 1, thêm mục 5 nếu WF-B, mục 6 nếu cách lấy số). Sửa quy tắc cũ thì sửa thẳng câu cũ, ghi "thay quy tắc ngày …"; không để mâu thuẫn.
3. Viết tổng quát (gặp trường hợp nào xử lý thế nào); không gắn tên dự án, mã hồ sơ, số văn bản, nhà thầu hay số tiền cụ thể (`TEST-…` chỉ làm ví dụ).
4. Trong code không viết điều kiện theo 1 hồ sơ (`dossier_id`, regex tên/số QĐ, số tiền cứng).
5. Không tự sửa, thu hẹp, nới hay bỏ quy tắc để hồ sơ đang chạy "khớp"; thấy sai thì báo và chờ duyệt.
6. Mâu thuẫn với quy tắc cũ thì hỏi lại; đã chốt thì quy tắc mới thay quy tắc cũ ở mọi nơi.
7. Sửa xong chạy hồi quy (`node test/chay.js`, TEST-DS06) và thử thêm hồ sơ khác khi có dữ liệu.

## Sổ điều phối (25/12/2026; mọi agent: Claude Code, Antigravity, Codex…)

1. Đầu phiên: đọc `docs/ke_hoach/README.md` và file kế hoạch liên quan. Việc dở/lỗi chạm phần sắp làm phải báo trước; mục "Đang dở…" phải hỏi.
2. Quy trình 6 chặng: **Lên plan → Chia việc → Thực thi → Kiểm tra → Tổng hợp → Xuất kết quả**. Chủ động làm tuần tự; **chỉ dừng báo người dùng khi có điểm rẽ nhánh hoặc xung đột** (vẫn phải duyệt trước khi publish workflow live / chạy hồ sơ thật / merge `main` / đóng PR).
3. Việc nhiều bước: chép `_mau.md` → `docs/ke_hoach/<ma_viec>.md`, thêm dòng bảng tổng, chờ duyệt rồi mới sửa. Việc nhỏ 1 lần chỉ ghi Nhật ký.
4. Đổi trạng thái bước khi bắt đầu (`đang làm`) và khi xong (`xong` + commit; `lỗi` + đã/chưa khắc phục). Luôn ghi rõ **nhánh chính đang phát triển** để agent sau không mở nhánh song song gây xung đột.
5. Cuối phiên (kể cả dừng/lỗi/hết hạn mức): ghi dòng `Phiên làm việc` đủ cột để mọi agent tiếp quản ngay: `Ngày giờ | Agent/Model | Bước | Đã làm (kèm nhánh/commit & số vòng kiểm duyệt: 1/2, 2/2, hoặc Coordinator xử lý sau 2 vòng) | Kết quả kiểm thực tế | Lỗi gặp | Đã khắc phục | Giao lại (file:dòng, lệnh chạy tiếp, điểm rẽ nhánh nếu có)`. Cập nhật bảng tổng, commit cùng code.
6. Việc xong: `đã đóng`, chuyển dòng xuống "Đã đóng" (`node test/kiem_so.js` kiểm). Phân vai: sổ = kế hoạch/trạng thái; Nhật ký mục 8 = 1 dòng/đợt; `thiet_ke_quy_trinh.md` = quy tắc đã chốt.

## Quy tắc

- Mọi phép tính số tiền làm trong Code node; Gemini chỉ phân loại, bóc tách. Model, Folder ID đọc từ `Config_He_Thong`.
- Khung pháp lý cố định: NĐ 193/2026/NĐ-CP và TT 73/2026/TT-BTC.
- Chỉ sửa node liên quan. Không publish workflow, không chạy hồ sơ thật (chỉ `TEST-…`) khi chưa được đồng ý.
- Trước khi sửa node: so `updatedAt` trên n8n với `workflows/`; khác thì đồng bộ về trước.
- Sau khi sửa trên n8n: `npm run dong-bo -- <kết quả get_workflow_details>`, `npm run kiem`, commit. Thêm quy tắc WF-B → thêm ca `test/thu_quy_tac.js`; ghép gói WF-0 → `test/thu_ghep_goi.js` (dữ liệu tự dựng).
- Giao diện `giao_dien/`: thêm quy tắc WF-B thì thêm dòng ở mảng `LOAI` (`web/ban.js`) để chuyên viên thấy tên dễ hiểu; không chép tay công thức vào trang, bản nháp phải chạy mã trong `nodes/`. Mật khẩu, khóa chỉ nằm trên máy cài. Đổi hành vi người dùng thấy được thì tăng version ở `giao_dien/package.json` (và package-lock.json) và ghi `CHANGELOG.md`; đổi WF-W thì ghi rõ phải nhập lại.
- Node dùng thư viện ngoài (`README.md`, mục "Phụ thuộc image ttqt-n8n") cần image `ttqt-n8n` (`docker/`). Hỏi trước khi sửa `docker/Dockerfile` hoặc `dung_image.yml`.
- Credentials chỉ dùng: `GSheets_TTQT`, `GDrive_TTQT`, `Gemini_TTQT`, `Gemini_TTQT_Free`. Không ghi khóa/mật khẩu vào kho.
- Khóa Gemini (16/12/2026): luôn gọi `Gemini_TTQT_Free` trước; lỗi/rỗng/hết hạn mức mới gọi `Gemini_TTQT` (cặp `X_Free → Kiem → X`; `npm run kiem` bắt sót).
- Sau mỗi thay đổi: sửa mục liên quan trong `docs/thiet_ke_quy_trinh.md`, thêm 1 dòng Nhật ký mục 8 (giữ 10 dòng, dòng cũ sang `docs/nhat_ky.md`), commit cùng code. Đổi vai trò workflow/node quan trọng thì sửa `CLAUDE.md`.

## Kết nối cần có

- n8n MCP (đọc/sửa workflow); Google Sheets/Drive (`TTQT_BoNho`, `Ho_So`, `Ket_Qua`, `Phap_Luat` — ID xem mục 2 `docs/thiet_ke_quy_trinh.md`).

## Tối ưu Model, Token và Ngữ cảnh (Antigravity Remote Agents)

### 1. Phân vai Reviewer–Worker & phân tầng model (mặc định; cập nhật 25/12/2026)
Người dùng **ủy quyền và yêu cầu rõ** chọn `Model` khi gọi `invoke_subagent` theo đúng tác vụ (không mặc định giữ `inherit`; công cụ chỉ nhận `flash_lite`/`flash`/`pro`/`inherit`, còn tên model + thinking level chọn ở giao diện hoặc `Orchestrator`):
- **Tầng 0 (0 token):** Chờ tiến trình dài, poll trạng thái, lọc/đếm log hoặc JSON > 80 dòng / > 8 KB → gom vào **1 script** (Node/Python/Bash), chỉ in tóm tắt ≤ 40 dòng. **Cấm vòng lặp `sleep` trên LLM.**
- **Coordinator / Reviewer (`Gemini Neon (High)` — phiên chính):** Lên plan, chia việc, kiểm duyệt độc lập (diff, test, tiêu chí), tổng hợp và xuất kết quả.
- **Worker (`Gemini Helium (High)` | `invoke_subagent` `Model: "flash"`, hoặc `"flash_lite"` cho tra cứu/đọc 1 bước):** Thực thi gói việc đúng phạm vi đã chốt (đọc/sửa file, chạy kiểm thử).
- **Vòng kiểm duyệt tối đa 2 loop:** Sau mỗi lượt `Helium High` trả bài, `Neon High` bắt buộc kiểm tra. Không đạt → `send_message` bắt làm lại (tối đa **2 vòng**). **Quá 2 vòng vẫn không đạt → `Neon High` trực tiếp xử lý** (tự sửa ở phiên chính hoặc gọi `pro`).
- **Tác vụ chuyên sâu khác:** Lập kế hoạch/khảo sát kiến trúc đặc biệt nặng dùng `Claude Opus 5.5 (High)` / `Gemini Carbon (High)`; refactor/sửa lỗi rất khó dùng `Gemini Neon (Extra)` hoặc subagent `pro`.
- **An toàn 2 chiều:** Không gọi `pro` hoặc dùng model nặng cho việc đọc/kiểm/hỏi đáp đơn giản; không dùng `flash_lite`/`flash` tự ý sửa ngoài phạm vi đã chốt hoặc bỏ qua vòng kiểm duyệt của `Neon High`.

### 2. Hợp đồng giữ ngữ cảnh & vệ sinh phiên
- Remote Agents: luôn gọi subagent với `Workspace: "inherit"`; chạy song song thì tách rõ quyền đọc/ghi và phạm vi file.
- Mọi lệnh `invoke_subagent` truyền đủ **6 mục** trong `Prompt`: (1) Mục tiêu & điều kiện xong; (2) Quyết định đã chốt; (3) Đường dẫn/khoảng dòng; (4) Ràng buộc cứng; (5) Quyền đọc/ghi; (6) Đầu ra gọn có `file:dòng` và mục *"Chưa chắc chắn"*.
- Việc nối tiếp cùng mạch: dùng `send_message` tới subagent `idle` hiện có thay vì tạo mới.
- Dữ liệu/log lớn lưu tạm `scratch/`, chỉ giữ tóm tắt. Chi tiết quy trình ở `.agents/skills/`: `model-routing`, `zero-token-watch`, `context-hygiene`.
- Chờ > 90s: chạy script watcher 0-token hoặc gợi ý `/automation` (tier `Flash Lite`/`Flash`). Câu hỏi phụ: gợi ý `/btw`. Xong chặng khảo sát: gợi ý `/compact <trọng tâm>`.

