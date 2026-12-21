# Kế hoạch: Tối ưu khung Harness cho Google Antigravity

## Thông tin chung

- Mã việc: harness_antigravity
- Mục tiêu: Tối ưu model/token/ngữ cảnh cho Antigravity Web / Remote Agents trên repo TTQT (chiến lược "Nhẹ trước, Mạnh sau", giữ nguyên 100% ngữ cảnh khi phân tầng, tách lớp dùng chung đa repo), vẫn giữ Claude Code và CI (`npm run kiem`) chạy trơn tru.
- Phạm vi: `AGENTS.md`, `scripts/dong_bo_lenh.js`, `test/kiem_cau_truc.js` (mục 11), 3 skill nền tảng trong `.agents/skills/` (`model-routing`, `zero-token-watch`, `context-hygiene` kèm script Node 0-token), tài liệu `docs/antigravity_web.md`, cập nhật `docs/README.md`, `docs/cai_dat_may_moi.md`, `README.md`, Nhật ký `docs/thiet_ke_quy_trinh.md` và `docs/nhat_ky.md`. KHÔNG đụng n8n, KHÔNG publish workflow, KHÔNG chạy hồ sơ thật, KHÔNG tạo `.agents/rules` (giữ Q5 việc `ra_soat_kho`), KHÔNG sửa `.claude/commands/` hay `.agents/workflows/`.
- Người yêu cầu: người dùng
- Ngày mở: 21/12/2026
- Trạng thái chung: đã đóng

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 21/12/2026 | Q1 | Phương án A cho H1: tích hợp khối phân tầng model + Brief 6 mục vào `AGENTS.md` và cô đọng câu mô tả lặp ở mục `Đọc trước khi làm`, `Cách tra nhanh` (giữ nguyên 100% quy tắc nghiệp vụ) | "Đồng ý, làm đi" |
| 21/12/2026 | Q2 | Phương án A cho H2 & H3: lưu 3 skill nền tảng trong `.agents/skills/`, cập nhật `scripts/dong_bo_lenh.js` và `test/kiem_cau_truc.js` mục 11 chấp nhận `SKILL_DOC_LAP` (không sinh `.claude/commands/` hay `.agents/workflows/`) | "Đồng ý, làm đi" |
| 21/12/2026 | Q3 | Duyệt H1–H6, bỏ H7 (hook cục bộ `.agents/hooks.json`); lập file kế hoạch `docs/ke_hoach/harness_antigravity.md` | "Đồng ý, làm đi" |
| 21/12/2026 | Q4 | Phương án A cho H4: đặt script đo ngân sách ngữ cảnh tại `.agents/skills/context-hygiene/scripts/kiem_ngu_canh.js` để mang đi đa repo cùng skill | "Đồng ý, làm đi" |

## Các bước

Trạng thái: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ. Bước "xong" phải có Commit (mã commit, hoặc "cùng commit" khi ghi trong chính commit làm bước đó; "không cần" nếu bước không sửa kho). Bước "lỗi" phải ghi ở Ghi chú "đã khắc phục …" hoặc "chưa khắc phục …" (kèm mã lỗi Loi_Van_Hanh nếu có).

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | H1: Tối ưu `AGENTS.md` (cô đọng phần lặp, thêm khối phân tầng Tầng 0–3, ủy quyền `Model` cho `invoke_subagent`, Brief 6 mục, cấm vòng lặp `sleep`) | B2, B3 | xong | Antigravity | 21/12/2026 | cùng commit | `kiem_ngu_canh.js`: 11.522 B → 9.150 B (~2.614 tok); `npm run kiem` | Giữ nguyên quy tắc nghiệp vụ, không tạo `.agents/rules` |
| B2 | H2: Cập nhật `scripts/dong_bo_lenh.js` (`SKILL_DOC_LAP`) và `test/kiem_cau_truc.js` (mục 11 kiểm frontmatter `name`, `description`) | — | xong | Antigravity | 21/12/2026 | cùng commit | `npm run dong-bo-lenh`; kiểm thử âm `_thu_rac/SKILL.md` bắt lỗi PASS | Giữ nguyên 4 lệnh sinh từ `lenh/` |
| B3 | H3 & H4: Tạo 3 skill nền tảng dùng chung đa repo (`.agents/skills/model-routing`, `zero-token-watch` + `scripts/watch_cmd.js`, `context-hygiene` + `scripts/kiem_ngu_canh.js`) | B2 | xong | Antigravity | 21/12/2026 | cùng commit | `node --check`, chạy thử 2 script, `npm run kiem` | Không gắn tên/ID riêng của TTQT |
| B4 | H5: Tạo `docs/antigravity_web.md` (1 trang), cập nhật `docs/README.md`, `docs/cai_dat_may_moi.md`, `README.md`, Nhật ký `docs/thiet_ke_quy_trinh.md` và `docs/nhat_ky.md` | B1, B3 | xong | Antigravity | 21/12/2026 | cùng commit | `npm run kiem` (mục 15) | Giữ đúng 10 dòng Nhật ký trong thiết kế |
| B5 | H6: Chạy đủ 5 kịch bản nghiệm thu (KB1–KB5) an toàn/chỉ đọc trên repo TTQT và ghi kết quả | B1–B4 | xong | Antigravity | 21/12/2026 | cùng commit | KB1–KB5 đạt (xem bảng dưới) | Không đụng n8n hay hồ sơ thật |
| B6 | Chốt sổ kế hoạch, chạy `npm run kiem` lần cuối và commit cục bộ | B5 | xong | Antigravity | 21/12/2026 | cùng commit | `npm run kiem`, `git status` | Không push khi chưa được yêu cầu |

## Kết quả nghiệm thu H6

| Kịch bản | Mục tiêu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| KB1 | Hỏi đáp đơn giản ở Tầng 1 (`flash_lite`), không gọi `pro` | đạt | Subagent `research` (`Model: "flash_lite"`, Brief 6 mục) tra đúng nghĩa `can_xem` trong `docs/thuat_ngu.md:62`, không gọi `pro` |
| KB2 | Theo dõi tác vụ dài bằng script watcher 0-token, không lặp `sleep` | đạt | `watch_cmd.js --cmd "echo READY" --interval 1 --timeout 10 --done-regex "READY"` thoát `0`, 1 lần kiểm, 0s, tóm tắt 5 dòng |
| KB3 | Lọc file lớn (`workflows/WF-C_Soan_Bao_Cao.json` 430 KB) bằng script | đạt | Lệnh `node -e` tóm tắt trong 2 dòng (`nodes: 27`, loại node), không đổ JSON vào ngữ cảnh |
| KB4 | Chạy trọn bộ `npm run kiem` xác nhận 0 lỗi | đạt | `npm run kiem` (đủ cú pháp, cấu trúc mục 1–16, sổ điều phối, TEST-DS06 và các bộ `thu_*.js`) thoát `0` |
| KB5 | Subagent ngữ cảnh sạch đọc `docs/ke_hoach/README.md` đúng trạng thái | đạt | Subagent `research` (`Model: "flash_lite"`, ngữ cảnh sạch) liệt kê chính xác 3 việc đang mở (`luu_tru_du_lieu`, `chuyen_antigravity`, `harness_antigravity` trước khi đóng) và 3 việc đã đóng (`ux_ui`, `ra_soat_kho`, `xuat_3_buoc`) |

## Phiên làm việc

Mới nhất trên. Ghi cuối mỗi phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 21/12/2026 10:57 | Antigravity | B1–B6 | Triển khai H1–H6: `SKILL_DOC_LAP` (`dong_bo_lenh.js`, `kiem_cau_truc.js`), 3 skill nền tảng + 2 script Node 0-token, cô đọng `AGENTS.md` (11.522 B → 9.150 B), tạo `docs/antigravity_web.md`, cập nhật `docs/README.md`, `cai_dat_may_moi.md`, `README.md`, Nhật ký; chạy đủ 5 kịch bản KB1–KB5 và chốt sổ | `node --check`, test âm `_thu_rac`, `kiem_ngu_canh.js` (0 cảnh báo), KB1–KB5, `npm run kiem` đạt 0 lỗi | Bản nháp đầu `AGENTS.md` 12.054 B (> 12 KB 54 B) | Đã cô đọng câu chữ lặp (giữ 100% quy tắc nghiệp vụ) xuống 9.150 B | Không (việc đã đóng; người dùng có thể tự push hoặc tải 3 skill lên `Plugins > Skills` cho repo khác) |
| 21/12/2026 10:55 | Antigravity | Khảo sát & lập sổ | Khảo sát hiện trạng Giai đoạn 1, được duyệt H1–H6 (Q1–Q4), tạo kế hoạch `harness_antigravity.md` | Baseline `npm run kiem` đạt 0 lỗi | — | — | Triển khai B2 → B3 → B1 → B4 → B5 → B6 |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
