# Mục lục tài liệu

Tìm tài liệu theo người đọc. Mọi file trong `docs/` đều có tên ở trang này (`npm run kiem` báo khi thiếu).

## Chuyên viên thẩm tra

| Tài liệu | Đọc khi |
| --- | --- |
| [bat_dau.md](bat_dau.md) | Lần đầu dùng hệ thống: 7 bước cho hồ sơ đầu tiên, thấy gì làm gì |
| [huong_dan_van_hanh.md](huong_dan_van_hanh.md) | Chạy từng bước, đường link form, sửa và chạy lại, dọn hồ sơ, sự cố thường gặp |
| [giao_dien.md](giao_dien.md) | Quyết phát hiện trên trang web thay cho bảng Findings: ba phần màn hình, ghi vào hệ thống, làm việc nhiều người |
| [thuat_ngu.md](thuat_ngu.md) | Gặp từ lạ: tên tab, mã trạng thái Run_Log, mã cờ Review_Flags, thông điệp chữ hoa không dấu |

## Trợ lý AI (Claude Code, Antigravity, Codex…)

Bắt đầu ở [../AGENTS.md](../AGENTS.md) (quy tắc chung, thứ tự đọc), rồi [../KIEN_TRUC.md](../KIEN_TRUC.md) (bản đồ kiến trúc).

| Tài liệu | Đọc khi |
| --- | --- |
| [ke_hoach/README.md](ke_hoach/README.md) | Đầu mọi phiên: sổ điều phối, việc đang mở |
| [thiet_ke_quy_trinh.md](thiet_ke_quy_trinh.md) | Nguồn sự thật: quy tắc đã chốt, ID, từng workflow, quy tắc đối chiếu, nhật ký (chỉ đọc đúng mục) |
| [quy_tac_goc.json](quy_tac_goc.json) | Bộ nguyên tắc gốc đánh mã (`NT-01..NT-07`, `QT-01..QT-xx`) sinh 1-1 từ mục 1 `thiet_ke_quy_trinh.md` (không sửa tay; chạy `node scripts/kiem_quy_tac.js --sinh`) |
| [luong_du_lieu.md](luong_du_lieu.md) | Luồng từng workflow: node nối nhau, tab đọc, ghi |
| [ban_do_node.md](ban_do_node.md) | Một node đứng đâu, nối với gì (tự sinh, không sửa tay) |
| [muc_luc_ham.md](muc_luc_ham.md) | Hàm trong node lớn, khoảng dòng (tự sinh, không sửa tay) |
| [ai_skill_ttqt.md](ai_skill_ttqt.md) | Bài học từ hồ sơ đã thẩm tra: lối viết báo cáo, phụ lục, lỗi chủ đầu tư hay gặp |
| [audit_prompt.md](audit_prompt.md) | Rà hoặc sửa lời nhắc Gemini: yêu cầu không được làm yếu, lỗi hay gặp, đề xuất đã loại |
| [nhat_ky.md](nhat_ky.md) | Nhật ký cũ (10 dòng gần nhất ở mục 8 tài liệu thiết kế) |

## Kỹ thuật, cài đặt

| Tài liệu | Đọc khi |
| --- | --- |
| [lo_trinh.md](lo_trinh.md) | Đã có gì so với một sản phẩm bán được, các hướng chờ chủ kho quyết (N1 đến N10) |
| [../CHANGELOG.md](../CHANGELOG.md) | Mỗi phiên bản giao diện có gì mới |
| [../SECURITY.md](../SECURITY.md) | Báo lỗ hổng, hệ thống bảo vệ gì, còn hạn chế gì |
| [../cai_dat/HUONG_DAN.md](../cai_dat/HUONG_DAN.md) | Cài giao diện hoặc trọn bộ lên máy chủ riêng, cập nhật, sao lưu, chuyển n8n |
| [../README.md](../README.md) | Cấu trúc kho, kiểm thử, quy trình sửa |
| [cai_dat_may_moi.md](cai_dat_may_moi.md) | Cài máy mới (Git, Node 22), Antigravity, khóa API n8n |
| [antigravity_web.md](antigravity_web.md) | Hướng dẫn 1 trang dùng Antigravity Web: chọn model, `/btw`, `/compact`, `/automation`, tải 3 skill dùng chung |

## Prompt dùng lại

| Tài liệu | Dùng khi |
| --- | --- |
| [prompt_ra_soat.md](prompt_ra_soat.md) | Rà soát định kỳ toàn kho (3 giai đoạn) |
| [prompt_ux.md](prompt_ux.md) | Tinh chỉnh UX/UI: tài liệu, form, tab chuyên viên đọc (3 giai đoạn) |

## Lưu trữ

| Tài liệu | Nội dung |
| --- | --- |
| [luu_tru/thiet_ke_ban2_20261129.md](luu_tru/thiet_ke_ban2_20261129.md) | Tài liệu thiết kế bản 2 (29/11/2026), chỉ để tra lại |
