# Ghi chú cho Claude Code

- Hệ thống TTQT: đọc README.md và tài liệu thiết kế trước khi sửa. Trả lời người dùng bằng tiếng Việt.
- Mọi phép tính số tiền làm trong Code node; Gemini chỉ phân loại, bóc tách. Model và Folder ID đọc từ Config_He_Thong.
- Chỉ sửa node liên quan. Không publish workflow, không chạy hồ sơ thật (chỉ TEST-…) khi chưa được người dùng đồng ý.
- Sau khi sửa node trên n8n: cập nhật `workflows/` + `nodes/` (scripts/tach_workflow.py), chạy `node test/chay.js`, commit.
- Credentials chỉ dùng: GSheets_TTQT, GDrive_TTQT, Gemini_TTQT, Gemini_TTQT_Free.
