# Hướng dẫn cho trợ lý AI (Claude, Antigravity/Gemini, Codex, Cursor…)

Hệ thống TTQT: lập dự thảo báo cáo thẩm tra quyết toán vốn đầu tư trên n8n + Gemini + Google Sheets/Drive.
Người dùng không viết code, đã quen n8n. Luôn trả lời bằng tiếng Việt.

## Đọc trước khi làm

1. `README.md`: cấu trúc kho, kiểm thử, quy trình sửa.
2. `docs/thiet_ke_quy_trinh.md`: **tài liệu thiết kế, nguồn sự thật** (nguyên tắc, ID, luồng, từng workflow, quy tắc WF-B, số liệu đã chốt, bẫy, nhật ký).
3. `docs/ai_skill_ttqt.md`: bản đồ hệ thống (ID workflow, thư mục Drive, credentials), quy tắc bắt buộc, bẫy đã gặp, bài học từ hồ sơ thật.
4. `docs/huong_dan_van_hanh.md`: cách chuyên viên chạy một hồ sơ (WF-0 → WF-B → WF-C → WF-X).

## Quy tắc

- Mọi phép tính số tiền làm trong Code node; Gemini chỉ phân loại, bóc tách. Model và Folder ID đọc từ Config_He_Thong.
- Khung pháp lý cố định: NĐ 193/2026/NĐ-CP và TT 73/2026/TT-BTC.
- Chỉ sửa node liên quan. Không publish workflow, không chạy hồ sơ thật (chỉ TEST-…) khi chưa được người dùng đồng ý.
- Trước khi sửa node: so `updatedAt` của workflow trên n8n với `workflows/`; khác thì đồng bộ về trước.
- Sau khi sửa node trên n8n: `python3 scripts/dong_bo.py <kết quả get_workflow_details>`, `npm run kiem`, commit.
- renameNode trên n8n không sửa `$('Tên cũ')` trong code: `test/kiem_cau_truc.js` bắt lỗi này.
- Doi_Xls, Giai_Nen_Mau, Nen_File cần image ttqt-n8n (docker/). Sửa docker/Dockerfile hoặc dung_image.yml sẽ dựng lại image: hỏi người dùng trước.
- Credentials chỉ dùng: GSheets_TTQT, GDrive_TTQT, Gemini_TTQT, Gemini_TTQT_Free. Không bao giờ ghi khóa API hay mật khẩu vào kho.
- Sau mỗi thay đổi: sửa mục liên quan trong `docs/thiet_ke_quy_trinh.md` và thêm một dòng vào Nhật ký (mục 8), commit cùng lúc với code.

## Kết nối cần có

- MCP server của n8n (đọc/sửa workflow).
- Google Sheets/Drive (TTQT_BoNho, thư mục Ho_So, Ket_Qua, Phap_Luat, TTQT_Code). ID xem `docs/ai_skill_ttqt.md`.
