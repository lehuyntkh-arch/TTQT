# Kế hoạch: Audit lời nhắc Gemini

## Thông tin chung

- Mã việc: audit_prompt
- Mục tiêu: sửa lỗi ở lời nhắc và code dựng, đọc lời nhắc; lập sổ lỗi hay gặp để agent sau audit tiếp.
- Phạm vi: WF-R Gom_Ngu_Canh, Chon_File; SW-KT Lap_AI1; SW-File Gemini_Boc_Mau, Gop_Bo_Mau, Gemini_Boc_KL, Gemini_Boc_KL_Free; test/thu_prompt.js; docs. KHÔNG đổi kết nối node, credential, tab, cột, model, quy tắc đã chốt; KHÔNG publish.
- Người yêu cầu: người dùng
- Ngày mở: 22/12/2026
- Trạng thái chung: đang mở

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 22/12/2026 | Q1 | Sửa theo đề xuất audit, lập file .md lỗi hay gặp, giữ nguyên yêu cầu tiên quyết | "Tự đánh giá và tinh chỉnh lại theo đề xuất, lập thêm 1 file .md ghi các lỗi hay gặp để AI agent tinh chỉnh repo sau có thể tiếp tục audit… Việc audit phải giữ nguyên các yêu cầu tiên quyết tôi đã lập ra cho repo này." |
| 22/12/2026 | Q2 | Publish WF-R, SW-KT, SW-File | "Đồng ý" |

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Tự đánh giá đề xuất theo quy tắc đã chốt | — | xong | Claude Code | 22/12/2026 | không cần | Đọc mục 1, 4, 7 thiết kế | Rút lại 2 đề xuất (docs/audit_prompt.md mục 4) |
| B2 | Sửa 7 node, viết test/thu_prompt.js | B1 | xong | Claude Code | 22/12/2026 | cùng commit | Bản cũ 10 LỖI, bản mới đạt | |
| B3 | Đưa lên n8n bản nháp, đồng bộ về kho | B2 | xong | Claude Code | 22/12/2026 | cùng commit | So từng ký tự 7 node; các node khác, kết nối, settings không đổi | |
| B4 | docs/audit_prompt.md, trỏ từ CLAUDE.md, docs/README.md, prompt_ra_soat.md | B2 | xong | Claude Code | 22/12/2026 | cùng commit | npm run kiem | |
| B5 | Publish WF-R, SW-KT, SW-File | B3 | xong | Claude Code | 22/12/2026 | cùng commit | Đọc lại n8n: bản publish = bản nháp (WF-R 260ef4c7, SW-KT 29d341be, SW-File d78dd2e3) | Bản trước để quay lại: WF-R cde2b98c, SW-KT d8d40c19, SW-File d92cbc16 |
| B6 | Chạy thử một hồ sơ TEST | B5 | chờ người dùng | — | — | — | Mục 5 docs/audit_prompt.md | |

## Phiên làm việc

Mới nhất trên.

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 22/12/2026 16:10 | Claude Code | B5 | Publish ba workflow | Bản publish = bản nháp; npm run kiem đạt | — | — | Chạy một hồ sơ TEST (B6) |
| 22/12/2026 15:55 | Claude Code | B1–B4 | Sửa 7 node (nháp n8n), bộ thử, sổ lỗi | npm run kiem đạt; chưa gọi Gemini thật | — | — | Hỏi publish (B5), chạy TEST (B6) |

## Đang dở, không được làm tiếp khi chưa hỏi

- (không có)
