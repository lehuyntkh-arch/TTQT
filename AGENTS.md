# Hướng dẫn cho trợ lý AI (Claude, Antigravity/Gemini, Codex, Cursor…)

Hệ thống TTQT: lập dự thảo báo cáo thẩm tra quyết toán vốn đầu tư trên n8n + Gemini + Google Sheets/Drive.
Người dùng không viết code, đã quen n8n. Luôn trả lời bằng tiếng Việt.

## Đọc trước khi làm

0. **Sổ điều phối `docs/ke_hoach/README.md`** (bảng tổng việc đang mở) và file kế hoạch của việc liên quan: đọc trước mọi tác vụ. Quy tắc ở mục "Sổ điều phối" dưới đây.
1. `CLAUDE.md`: bản đồ kiến trúc gọn (workflow, ID, luồng dữ liệu, "sửa X mở file Y", hàm chép ở nhiều node). Đọc trước tiên, thay cho việc mở `workflows/*.json`; node nào nối với gì xem `docs/ban_do_node.md` (tự sinh).
2. `README.md`: cấu trúc kho, kiểm thử, quy trình sửa. Máy mới: `docs/cai_dat_may_moi.md` (chỉ cần Git, Node 22). Quy trình có sẵn dạng lệnh: `/sua-node`, `/them-quy-tac`, `/dong-bo`.
3. `docs/thiet_ke_quy_trinh.md`: **tài liệu thiết kế, nguồn sự thật** (nguyên tắc, ID, luồng, từng workflow, quy tắc WF-B, số liệu đã chốt, bẫy, nhật ký).
4. `docs/ai_skill_ttqt.md`: bài học từ hồ sơ đã thẩm tra (lối viết báo cáo, phụ lục, lỗi CĐT hay gặp), hướng phát triển.
5. `docs/huong_dan_van_hanh.md`: cách chuyên viên chạy một hồ sơ (WF-0 → WF-B → WF-C → WF-X).

## Nguyên tắc số 1: quy tắc người dùng đưa ra là quy tắc CHUNG cho mọi hồ sơ (người dùng chốt 08/12/2026)

Bot TTQT phải chạy đúng với BẤT KỲ hồ sơ thẩm tra quyết toán nào được đưa vào, không phải chỉ với hồ sơ đang chạy thử.

1. Mọi yêu cầu, quyết định, chỉnh sửa người dùng đưa ra trong lúc chạy một hồ sơ (TEST-…) là quy tắc chung, áp dụng cho mọi hồ sơ sau này. Hồ sơ đang chạy chỉ là nơi phát hiện vấn đề.
2. Quy tắc mới thì thêm vào `docs/thiet_ke_quy_trinh.md` (mục 1 "Quy tắc nghiệp vụ người dùng đã chốt", và mục 5 nếu là quy tắc đối chiếu WF-B, mục 6 nếu là cách lấy số). Quy tắc cũ mà người dùng sửa hoặc giải thích lại thì sửa chính câu quy tắc cũ cho rõ, ghi "thay quy tắc ngày …"; không để hai quy tắc mâu thuẫn ở tài liệu, code, chú thích trong file xuất.
3. Viết quy tắc (trong tài liệu và trong code) theo dạng tổng quát: gặp trường hợp nào thì xử lý thế nào. Không gắn với tên dự án, mã hồ sơ, số văn bản, tên nhà thầu, ký hiệu hay số tiền của một hồ sơ. Tên hồ sơ TEST-… chỉ được nêu làm ví dụ (trong ngoặc, ở Nhật ký hoặc chú thích).
4. Trong code không viết điều kiện theo một hồ sơ cụ thể (so dossier_id, regex tên dự án/nhà thầu/số quyết định, số tiền cứng). Từ khóa, ngưỡng, cách ghép dòng phải đúng cho mọi hồ sơ cùng loại.
5. Không tự ý sửa, thu hẹp, nới hay bỏ quy tắc người dùng đã đưa ra để hồ sơ đang chạy ra kết quả "khớp". Thấy quy tắc cho kết quả sai ở một hồ sơ: báo người dùng, đề xuất cách sửa ở dạng tổng quát, chờ đồng ý rồi mới sửa.
6. Yêu cầu mới mâu thuẫn với quy tắc đã chốt thì hỏi lại người dùng; khi đã chốt thì quy tắc mới nhất thay quy tắc cũ ở mọi nơi.
7. Sửa xong chạy lại bộ thử hồi quy (`node test/chay.js`, hồ sơ TEST-DS06) và, khi có dữ liệu, thử thêm hồ sơ khác hồ sơ đang chạy, để chắc thay đổi không chỉ đúng với một hồ sơ.

## Sổ điều phối (người dùng chốt 20/12/2026; mọi agent: Claude Code, Antigravity, Codex…)

Để agent nào vào sau cũng biết agent trước đã làm gì, kết quả ra sao, lỗi nào đã khắc phục, việc gì còn dở.

1. Đầu phiên: đọc `docs/ke_hoach/README.md` và file kế hoạch của việc liên quan. Việc đang dở hoặc lỗi chưa khắc phục chạm tới phần sắp làm: báo người dùng trước, không làm đè; mục "Đang dở, không được làm tiếp khi chưa hỏi" phải hỏi.
2. Việc mới nhiều bước (nhiều node, nhiều phiên, workflow mới): chép `docs/ke_hoach/_mau.md` thành `docs/ke_hoach/<ma_viec>.md`, ghi bước và quyết định, thêm dòng vào bảng tổng, chờ người dùng duyệt rồi mới sửa code hay n8n. Việc nhỏ một lần (sửa một câu, một node) không cần file kế hoạch, chỉ Nhật ký.
3. Đổi trạng thái bước khi bắt đầu (đang làm) và khi xong (xong + commit; lỗi + đã/chưa khắc phục).
4. Cuối phiên, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức: ghi một dòng "Phiên làm việc" (agent, bước, đã làm, kết quả kiểm, lỗi gặp, đã khắc phục chưa, giao lại), cập nhật bảng tổng, commit cùng code.
5. Việc xong: Trạng thái chung "đã đóng", chuyển dòng bảng tổng xuống "Đã đóng" (không xóa). `npm run kiem` (test/kiem_so.js) kiểm đúng mẫu.
6. Phân vai: sổ = kế hoạch và trạng thái; Nhật ký mục 8 thiết kế = một dòng khi một đợt xong; `docs/thiet_ke_quy_trinh.md` = quy tắc, thiết kế đã chốt. Không chép trùng.

## Quy tắc

- Mọi phép tính số tiền làm trong Code node; Gemini chỉ phân loại, bóc tách. Model và Folder ID đọc từ Config_He_Thong.
- Khung pháp lý cố định: NĐ 193/2026/NĐ-CP và TT 73/2026/TT-BTC.
- Chỉ sửa node liên quan. Không publish workflow, không chạy hồ sơ thật (chỉ TEST-…) khi chưa được người dùng đồng ý.
- Trước khi sửa node: so `updatedAt` của workflow trên n8n với `workflows/`; khác thì đồng bộ về trước.
- Sau khi sửa node trên n8n: `npm run dong-bo -- <kết quả get_workflow_details>`, `npm run kiem` (cú pháp, cấu trúc, hồi quy TEST-DS06, thử quy tắc WF-B và ghép gói WF-0 trên dữ liệu tự dựng, thư viện), commit. Thêm quy tắc mới vào WF-B thì thêm ca thử vào `test/thu_quy_tac.js`; quy tắc ghép gói thầu, dòng chi phí của WF-0 thì vào `test/thu_ghep_goi.js` (dữ liệu tự dựng, không lấy số của một hồ sơ).
- renameNode trên n8n không sửa `$('Tên cũ')` trong code: `test/kiem_cau_truc.js` bắt lỗi này.
- Doi_Xls, Giai_Nen_Mau, Nen_File cần image ttqt-n8n (docker/). Sửa docker/Dockerfile hoặc dung_image.yml sẽ dựng lại image: hỏi người dùng trước.
- Credentials chỉ dùng: GSheets_TTQT, GDrive_TTQT, Gemini_TTQT, Gemini_TTQT_Free. Không bao giờ ghi khóa API hay mật khẩu vào kho.
- Khóa Gemini (người dùng chốt 16/12/2026): mọi lần gọi Gemini dùng khóa miễn phí Gemini_TTQT_Free trước; chỉ khi lỗi, trả rỗng hoặc hết hạn mức mới gọi lại khóa trả phí Gemini_TTQT. Thêm node Gemini mới thì thêm cặp X_Free → Kiem → X (mẫu ở SW-File); `npm run kiem` báo lỗi nếu thiếu.
- Sau mỗi thay đổi: sửa mục liên quan trong `docs/thiet_ke_quy_trinh.md` và thêm một dòng vào Nhật ký (mục 8, giữ 10 dòng gần nhất, dòng cũ chuyển sang `docs/nhat_ky.md`), commit cùng lúc với code. Thêm, bỏ, đổi vai trò workflow hoặc node quan trọng thì sửa `CLAUDE.md`.

## Kết nối cần có

- MCP server của n8n (đọc/sửa workflow).
- Google Sheets/Drive (TTQT_BoNho, thư mục Ho_So, Ket_Qua, Phap_Luat). ID xem mục 2 `docs/thiet_ke_quy_trinh.md`. Code lưu ở kho GitHub này (thư mục Drive TTQT_Code đã bỏ; tài liệu bản 2 ở `docs/luu_tru/`).
