# Ghi chú cho Claude Code

- Hệ thống TTQT: đọc README.md và tài liệu thiết kế trước khi sửa. Trả lời người dùng bằng tiếng Việt.
- Mọi phép tính số tiền làm trong Code node; Gemini chỉ phân loại, bóc tách. Model và Folder ID đọc từ Config_He_Thong.
- Chỉ sửa node liên quan. Không publish workflow, không chạy hồ sơ thật (chỉ TEST-…) khi chưa được người dùng đồng ý.
- Trước khi sửa node: so `updatedAt` của workflow trên n8n (get_workflow_details detailLevel execution) với `workflows/`; khác thì đồng bộ về trước.
- Sau khi sửa node trên n8n: `python3 scripts/dong_bo.py <kết quả get_workflow_details>`, `npm run kiem`, commit.
- renameNode trên n8n không sửa `$('Tên cũ')` trong code: `test/kiem_cau_truc.js` bắt lỗi này.
- Doi_Xls, Giai_Nen_Mau, Nen_File cần image ttqt-n8n (docker/). Sửa docker/Dockerfile hoặc dung_image.yml sẽ dựng lại image: hỏi người dùng trước.
- Credentials chỉ dùng: GSheets_TTQT, GDrive_TTQT, Gemini_TTQT, Gemini_TTQT_Free.
