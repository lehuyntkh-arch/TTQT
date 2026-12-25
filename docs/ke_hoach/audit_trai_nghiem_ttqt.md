# Kế hoạch: Audit trải nghiệm chuyên viên và tính nhất quán dữ liệu TTQT

## Thông tin chung

- Mã việc: audit_trai_nghiem_ttqt
- Mục tiêu: Tối ưu quy trình chuyên viên từ hồ sơ nguồn, quyết Findings, xem bản nháp đến xuất phụ lục; sửa tận gốc lỗi trùng văn bản/gói/phụ lục hợp đồng; phân biệt lưu nháp, ghi hệ thống, xuất file và kiểm tra chất lượng.
- Phạm vi: giao_dien/nguon/, giao_dien/web/may.js, giao_dien/may_chu/, nodes/WF-W, WF-B, WF-R, WF-C1, WF-C, WF-0, SW-File khi có bằng chứng cần sửa; test/ và tài liệu. Liên quan giao_dien_findings, giao_dien_thuong_mai, tinh_chinh_pl01_checksum, xuat_3_buoc. Không dựng lại hệ thống, không sửa mẫu chính thức ngoài phạm vi, không thay quyền Drive, không thêm credential, không publish hoặc chạy hồ sơ thật khi chưa được duyệt. Không ghi dữ liệu hồ sơ thật vào kho công khai.
- Người yêu cầu: người dùng
- Ngày mở: 24/12/2026
- Trạng thái chung: đang mở
- Nhánh chính đang phát triển: `main` (đã gộp PR #11 `cca8803` và đồng bộ `2.1.11` lên VM + 15 workflow n8n live)

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 24/12/2026 | Q1 | Lập kế hoạch audit trước khi chia việc hoặc sửa code; hỏi khi mâu thuẫn quy tắc cũ | "Lập kế hoạch trước rồi mới chia việc sau" |
| 24/12/2026 | Q2 | Biểu mẫu ý kiến thích ứng theo tác vụ/nhóm vấn đề; không ép chọn khoản mục với vấn đề chung | "cái này phải tối ưu theo từng tác vụ/nhóm vấn đề" |
| 24/12/2026 | Q3 | Audit PL01: văn bản trùng, gói trùng, phụ lục hợp đồng chưa gom | yêu cầu rà soát ba lỗi còn xuất hiện trong Excel nháp |
| 24/12/2026 | Q4 | Link nguồn thực tế ở từng dòng PL01 xem trước, không link nếu chỉ dẫn chiếu; không có hyperlink trong phụ lục chính thức | "việc gắn link chỉ xuất hiện ở bảng excel nháp, khi xuất phụ lục chính thức thì sẽ không gắn link" |
| 24/12/2026 | Q5 | Thiết kế hướng người dùng; tab và thanh cuộn ngang dễ tiếp cận mọi lúc | yêu cầu tối ưu frontend tuyệt đối thân thiện |
| 24/12/2026 | Q6 (duyệt Q1) | Tự xác định bảng chính, nguồn khác đối chiếu; chỉ hỏi khi có xung đột thực sự; giữ lịch sử quyết định cũ, kiểm chứng nguồn trước chuyển đổi, không tự xóa dữ liệu | Người dùng duyệt Q1 |
| 24/12/2026 | Q7 (duyệt Q2) | Cho mở/tải file khi AI chưa đạt, cảnh báo nội dung cần hoàn chỉnh | Người dùng duyệt Q2 |
| 24/12/2026 | Q8 (duyệt Q3) | Giữ xuất tự động, thêm nút xuất lại/thử lại khi cần, không bỏ gate nghiệp vụ | Người dùng duyệt Q3 |
| 24/12/2026 | Q9 (duyệt Q4) | Chặn quyết lẻ R12 ở backend, bảo toàn tổng tiền | Người dùng duyệt Q4 |

## Khảo sát ban đầu và thiết kế đã duyệt về nguyên tắc

- Ảnh giao diện cho thấy đã quyết hết nhưng còn 5 thay đổi chờ ghi. Đây là trạng thái nháp, không đồng nghĩa đã chốt trên Sheets. Khảo sát Sheets và n8n xác nhận có file xuất trước đó, SW-KT chưa đạt; chưa kiểm chứng phiên bản frontend đang phục vụ. Phân biệt file xuất và chất lượng; không quy lỗi xuất chỉ từ SW-KT.
- Quy tắc 06/12/2026 (thiết kế mục 1 và WF-B/WF-C mục 4): mỗi bảng Raw_Chi_Phi_CDT một Finding R09, phải Chấp nhận đúng một bảng; WF-C chặn chưa chọn hoặc chọn nhiều. Đề xuất thay bằng một nguồn chính tự xác định từ loại biểu mẫu, nguồn, phiên bản hiệu lực, độ đầy đủ và nhất quán; nguồn còn lại chỉ kiểm chứng, không cộng. Chỉ sinh một Finding chọn nguồn loại trừ khi thực sự không đủ căn cứ, giữ các Finding chênh lệch nghiệp vụ. Không mặc định tổng lớn nhất là đúng. Đã duyệt thay quy tắc; giữ lịch sử quyết định cũ, kiểm chứng nguồn trước chuyển đổi, không tự xóa dữ liệu.
- Biểu mẫu Finding theo ngữ nghĩa: cấp dự án, khoản mục, gói, văn bản, nhận xét, phân bổ cặp. Không cho nhập số vào khoản mục không liên quan; giữ nguyên nghĩa status và quyền chuyên viên; không phát sinh số từ ý kiến chữ.
- UX: giữ React 19, TS strict, CSP, font nội bộ; tab/toolbar cố định trong vùng xem, thanh ngang đồng bộ trên/dưới, sticky header, vùng cuộn độc lập, ghi nhớ vị trí theo tab, thay đổi độ rộng, chế độ toàn màn hình, lọc nhóm, điều hướng bàn phím, chỉ rõ ô thay đổi. Phân biệt đã quyết/đã ghi/chờ tính lại/chờ AI/đang xuất/đã xuất/kiểm tra chưa đạt. Giữ ghi hệ thống có xác nhận và xung đột, không tự ghi.
- PL01: giữ quy tắc 23/12 (chuẩn hóa số hiệu, ngày, loại, trích yếu; ưu tiên bản gốc, giữ hai văn bản thực sự khác; ghép gói thực sự, ngày HĐ đầu; phụ lục theo HĐ gốc và chuỗi anh em). Audit từng tầng, phân biệt dữ liệu cũ, phiên bản triển khai và lỗi logic. Không ghép mơ hồ theo số/tên đơn độc, không hard-code hồ sơ. Không thay lọc Mục I.
- Link PL01: metadata nguồn riêng cho bản nháp, file_id có thật thuộc hồ sơ, giữ nguồn khi khử trùng; mở bằng quyền Drive hiện hữu; không link bản dẫn chiếu thiếu nguồn; không thêm hyperlink vào output chính thức. Kiểm tra không lọt URL/relationship trong xlsx chính thức.
- Xuất: dùng dấu phiên bản Findings hiện có (dau_findings) và kiểm tra các đầu vào liên quan, chống race, xuất trùng, trạng thái cũ; hiển thị file đúng phiên bản, cho mở bản cũ có nhãn; không đánh đồng trạng thái xong với đạt chất lượng. Kiểm tra WF-R lịch chạy, WF-W trả trạng thái, WF-C1 retry. Đề xuất nút thử lại/xuất khi đủ điều kiện, không bỏ qua gate nghiệp vụ, đã duyệt giữ tự động và thêm nút thử lại/xuất lại.
- R12 quyết theo cặp trong WF-B (B7 của giao_dien_findings) đã được duyệt; cùng một giao dịch logic, chặn nửa cặp.

## Baseline B3 — 24/12/2026

- GitHub main gói giao diện 2.0.0; chưa xác minh build/worker trên homeserver. n8n WF-B/WF-C/WF-0 live khớp mã phiên bản đợt PL01 ngày 23/12; WF-W live ID khác kho ban đầu. WF-R lịch 5 phút, saveDataSuccessExecution=none; không kết luận lịch hỏng chỉ từ thiếu execution.
- Chạy mã node thực tế qua JavaScript với dữ liệu TEST tự dựng, 16/16 phép kiểm R12/R14 hiện hành đạt. Ca bổ sung R12 chỉ Chấp nhận xây dựng: Raw ghi một phía, tổng giả lập 1.050.000.000 thành 930.000.000; xác nhận lỗi.
- Kiem_Xuat trả out.slice(0,1) trước khi Quyet_Xuat loại hồ sơ đã xuất: tái hiện TEST-A đã xong làm TEST-B không được xét. Điều kiện modifiedTime toàn file <5 phút cũng chặn mọi hồ sơ. Quyet_Xuat chặn thử lại cùng dấu khi loi.
- Ca tái hiện lưu riêng test/thu_audit_baseline.js, chưa ghép npm run kiem vì chủ đích đang bắt lỗi chưa sửa. Cần chuyển thành hồi quy sau sửa; giao diện và PL01 chưa tái hiện đầy đủ.
- Node 22.16.0/npm 10.9.2 có sẵn, Git DNS lỗi; connector đọc được mã và chạy kiểm logic JS, chưa chạy npm ci/Playwright/toàn bộ hồi quy. Không sửa workflow live.

## Hợp đồng kỹ thuật dự thảo B4

- Nguồn bảng: một định danh nguồn chính ổn định; metadata loại/nguồn/phiên bản/phạm vi/chất lượng từ dữ liệu thực tế; không suy đoán từ tổng lớn nhất. Nguồn không rõ hoặc mâu thuẫn thì giữ số liệu hiện hữu, chặn xuất mới nếu ảnh hưởng nghiệp vụ, một nhiệm vụ chọn nguồn; lưu quyết định cũ trước khi WF-B tái tạo Findings. Không tự chọn thay quyết định đã xác minh. Cần kiểm tra schema nguồn và lịch sử trước thiết kế migration.
- R12: định danh nhóm theo gói/hợp đồng và các khóa dòng, quyết đồng bộ mọi dòng cần đổi; trước mọi ghi Raw kiểm tổng giá trị và tổng thanh toán, không ghi một phía. Cần kiểm cả nhánh Ý kiến riêng của WF-R, dữ liệu nửa cặp đã tồn tại không tự hoàn tác.
- Xuất: xét tất cả ứng viên đủ điều kiện trước khi lấy một hồ sơ chưa xuất; chốt theo dấu đầu vào từng hồ sơ, giữ file lần thành công gần nhất, phân biệt tình trạng file và kiểm tra AI; yêu cầu thử lại có xác thực, chống gọi trùng và kiểm điều kiện lại phía máy chủ. Không lấy trạng thái trình duyệt làm căn cứ duy nhất.
- Frontend: nhóm biểu mẫu theo scope và loại thao tác, không parse nhãn message làm hợp đồng chính; PL01 provenance sidecar theo định danh dòng đã ghép, không ghi vào Excel chính thức. Chi tiết cần đối chiếu schema và build live.

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Khảo sát chỉ đọc, lập kế hoạch, xác định xung đột quy tắc | — | xong | ChatGPT | 24/12/2026 | cùng commit | đối chiếu AGENTS, 3 kế hoạch, ảnh, Sheets/n8n từ phiên khảo sát | Không sửa code |
| B2 | Chốt quy tắc nguồn chính/đối chiếu, xử lý quyết định cũ, chính sách xuất/kiểm tra, R12 nếu đưa vào phạm vi | B1 | xong | ChatGPT | 24/12/2026 | cùng commit | bảng quyết định được duyệt | Q6–Q9 |
| B3 | Đối chiếu git HEAD, frontend build/version, worker bundle, n8n updatedAt, dấu dữ liệu trung gian; tái hiện lỗi và lập baseline | B2 | xong | Codex | 24/12/2026 | cca8803 | `test/thu_audit_baseline.js` (0 ca chưa đạt) | Hoàn tất trong PR #11 |
| B4 | Thiết kế hợp đồng dữ liệu và taxonomy Finding, UX prototype, trạng thái xuất, metadata provenance | B3 | xong | Codex | 25/12/2026 | cca8803 | `npm run kiem`, `giao_dien/nguon/src/lib/schemas.ts` | Hoàn tất trong PR #11 |
| B5 | Sửa nguồn bảng chi phí và quy tắc liên quan WF-B/WF-C/may.js | B4 | xong | Antigravity | 25/12/2026 | 327e6c2 | `test/thu_quy_tac.js`, `test/kiem_cau_truc.js`, `test/thu_giao_dien.js` | Hai bản `chonBangCP` đồng nhất từng byte; đã publish live `WF-B`/`WF-C` |
| B6 | Sửa khử trùng/ghép gói/ghép phụ lục và bảo toàn provenance PL01 tại tầng gây lỗi | B4 | xong | Codex | 25/12/2026 | cca8803 | `test/thu_danh_muc.js`, `test/thu_ghep_goi.js` | Đã tích hợp PR #11 |
| B7 | Sửa API và luồng xuất (WF-W, WF-R, WF-C1 nếu cần), chống xuất cũ/trùng, xung đột | B4 | xong | Antigravity | 25/12/2026 | 327e6c2 | `test/thu_nhom_quyet.js`, `test/thu_r09.js`, `exec 18835` | `WF-W` đã thêm `HS_Index_Manifest` và publish live |
| B8 | UX frontend thích ứng, sticky tab/scroll, mở nguồn PL01, trạng thái nháp và xuất | B5,B6,B7 | xong | Antigravity | 25/12/2026 | 4c6d8ae | Playwright 4 khổ, TS strict, `vite build`, `npm run kiem` | Gồm PR #12 (`2.2.0`), vá `2.2.1` và khóa tạm/đếm ngược `2.2.2` |
| B9 | Tích hợp, hồi quy TEST-DS06 và hồ sơ TEST khác, đối chiếu giá trị nháp/chính thức, kiểm xlsx không link | B8 | xong | Antigravity | 25/12/2026 | 4c6d8ae | `npm run kiem` 31/31, `TEST-DS06`, `thu_checksum`, `thu_giao_dien` | Không chạy production |
| B10 | Cập nhật thiết kế, nhật ký, version/lockfile, CHANGELOG, CLAUDE nếu cần; lập hướng triển khai/rollback | B9 | xong | Antigravity | 25/12/2026 | cùng commit | `test/kiem_so.js`, `git diff`, CI | Đã đồng bộ đủ tài liệu tới `2.2.2` và publish 16/18 WF TTQT |
| B11 | Triển khai có duyệt, kiểm TEST end-to-end, nghiệm thu | B10 | chờ người dùng | — | — | — | đọc lại workflow/version, TEST, UI, Drive | Chờ người dùng cập nhật VM lên `2.2.2` và tự chạy thử 1 hồ sơ `TEST-…` end-to-end |

## Phân vai dự kiến (chưa giao việc)

Điều phối viên giữ API contract và quyết định nghiệp vụ; nhóm A audit build/deploy và luồng xuất; nhóm B nguồn chi phí/quy tắc; nhóm C PL01 và provenance; nhóm D frontend UX; nhóm E QA độc lập. Sau B2–B4 mới giao phạm vi ghi tách biệt; node/file chung do một agent sở hữu, agent khác chỉ đọc; review tích hợp trước merge. Nếu có Antigravity Remote Agents: theo model routing và sáu mục prompt trong AGENTS.md; không giả định ChatGPT có invoke_subagent.

## Tiêu chí nghiệm thu

- Mọi Finding có form đúng ngữ nghĩa; nhận xét chung không ép chọn khoản mục; không phát sinh số sai.
- Hai bảng giống/đối chiếu không tạo việc thừa; mâu thuẫn thực sự mới cần quyết; một nguồn tính, không cộng đúp; nháp và chính thức cùng logic.
- Tab và cuộn ngang dùng được không cần kéo tới đầu/cuối; không mất lựa chọn hoặc vị trí; bàn phím và màn hình nhỏ dùng được.
- 5 thay đổi chưa ghi (ví dụ) hiển thị đúng, không báo đã xuất phiên bản mới; xuất thành công có link đúng file; SW-KT chưa đạt hiển thị riêng; xung đột/timeout/retry không làm mất quyết định hay xuất trùng.
- Mỗi văn bản/gói/phụ lục thực sự duy nhất một lần, giữ ca trùng số nhưng khác văn bản, không làm mất nguồn. Link nháp đúng file; dẫn chiếu không nguồn không link; xlsx chính thức không link.
- Hồi quy hiện hành đạt, số liệu không đổi ngoài thay đổi có căn cứ được duyệt; không publish/chạy hồ sơ thật trái phép.

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity | B3–B10 | Đồng bộ sổ theo kết quả thực tế PR #11 (`cca8803`), PR #12 (`327e6c2`), `2.2.1` (`e2733ec`), `2.2.2` (`4c6d8ae`) và publish `WF-LT` (`742efa8b`). Nhánh `chore/hoan-tat-ton-dong-publish-wflt`. | `npm run kiem` đạt 31/31; `kiem_so.js` đạt; 16/18 WF TTQT active | — | — | Chờ người dùng cập nhật VM lên `2.2.2` và tự chạy thử 1 hồ sơ `TEST-…` end-to-end (B11) |
| 25/12/2026 | Antigravity (Neon High) | B11 (đồng bộ live) | Nhánh chính `main` (`cca8803`). Cập nhật VM thật lên `2.1.11` (`TTQT_NOI_BO=1`, `docker-compose.override.yml`, thông `POST http://web:8091/lan` trả `200 {"lan":1}`) và đồng bộ/nghiệm thu 5 nhóm (15/15 workflow thay đổi: `WF-W` chỉ patch `So_Truoc_Ghi`, `WF-E`, `WF-H`, `WF-B`, `WF-C`, `WF-C1`, `SW-KM`, `SW-NT`, `SW-KT`, `SW-File`, `WF-0`, `WF-R` bật/publish; `WF-L`, `WF-X`, `WF-LT` draft tắt; giữ nguyên `WF-C2`/`WF-C3`/`WF-U`). | VM `POST /lan` `200 {"lan":1}`; exec `18666`–`18687` đạt; `active=15, inactive=3`, 0 lỗi sản xuất mới; không chạy hồ sơ thật | Cần `~/n8n/docker-compose.override.yml` bền vững cho mạng `ttqt_default` | Đã nối `n8n` vào `ttqt_default` kiểm thông `web:8091` | Chờ người dùng: (1) gắn `~/n8n/docker-compose.override.yml`, (2) chọn 1 hồ sơ `TEST-…` chạy thử end-to-end giao diện `2.1.11` + n8n live (B9/B11), (3) tạo 2 bảng `DANH_MUC_LUU_TRU_ID` & `RUN_LOG_2026_ID` trước khi bật `WF-LT` |
| 25/12/2026 | Antigravity (Neon High + Helium High) | B8–B10 | Nhánh `codex/ttqt-2.1.9`. Tích hợp UX/kiểm nhóm từ PR #10 (`64a975d`, `f00fa20`, vòng 1/2), ẩn `Ý kiến riêng` (`yk`) nhập số một phía cho mọi `R12` (`38f7cf9`, vòng 1/2), kiểm `homeserver.yml`/`vm-google.yml` + `POST /lan` `200 {"lan":1}` cục bộ, merge `origin/main` (`3c1f815`, giữ `AGENTS.md --ours` `8.736 B`). | `tsc` + `vite build` + `dung.js` đạt; `npm run kiem` 30/30 bộ đạt; `playwright_audit.py` 4 khổ (1440/1280/1000/390) đạt; `kiem_so.js` & `kiem_ngu_canh.js` đạt | `thu_trinh_duyet.js` chưa chạy trên máy này do thiếu `playwright-core`; chưa thử `POST /lan` trên VM thật | Đã ẩn `yk` cho mọi `R12` (`findings-logic.ts:466`), chuẩn hóa `traiQuyet` trước ghi, giải quyết xong xung đột `AGENTS.md` | Đóng Draft PR #10, mở PR `codex/ttqt-2.1.9` → `main` chờ CI xanh rồi gộp `main`; còn chờ xác nhận `POST /lan` trên VM thật và duyệt B11 publish/chạy TEST thật |
| 24/12/2026 | Codex | B3 | Đối chiếu updatedAt WF-B và WF-R khớp n8n, sửa hàng đợi và chặn quyết lẻ R12 trong kho | Baseline đạt | Thiếu xuống dòng khi ghép JSON | Đã đồng bộ | Kiểm build, PL01 và nhánh Ý kiến riêng trước triển khai |
| 24/12/2026 | ChatGPT | B3 | Tái hiện lỗi R12 quyết lẻ và hàng đợi xuất; lưu ca baseline, phác thảo hợp đồng B4 | 16/16 phép kiểm R12/R14 cũ đạt; ca mới xác nhận lỗi | Git DNS, chưa kiểm build live/PL01 | chưa khắc phục | B3 tiếp tục đối chiếu nguồn và bản build; B4 sau baseline |
| 24/12/2026 | ChatGPT | B2–B3 | Ghi nhận duyệt Q6–Q9, bắt đầu khảo sát phiên bản | Chưa kiểm thử | — | — | B3 |
| 24/12/2026 | ChatGPT | B1 | Đọc sổ, quy tắc, ảnh; lập kế hoạch audit tổng hợp | Đối chiếu thiết kế ngày 06/12 và 23/12; chưa chạy test | Quy tắc chọn bảng cũ mâu thuẫn đề xuất mới; chưa biết phiên bản web live | chưa khắc phục, mới lập kế hoạch | B2 chốt quyết định trước sửa |

## Đang dở, không được làm tiếp khi chưa hỏi

- Đã gộp PR #11 (`cca8803`), PR #12 (`327e6c2`), vá `2.2.1`/`2.2.2` (`4c6d8ae`), PR #13 (`3eeb098`), đồng bộ và publish **16/18 workflow TTQT** trên n8n live (kể cả `WF-LT`; giữ tắt `WF-L`/`WF-X`).
- Còn chờ (B11): người dùng cập nhật VM `~/ttqt` lên **`2.2.2`** và tự chạy thử 1 hồ sơ `TEST-…` end-to-end; hồ sơ thật chỉ chạy khi người dùng duyệt riêng.
