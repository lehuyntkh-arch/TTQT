# Sổ điều phối: bảng tổng các việc

Đọc file này đầu mỗi phiên, trước mọi tác vụ (quy tắc ở AGENTS.md, mục "Sổ điều phối"). Mỗi việc lớn một file theo mẫu [_mau.md](_mau.md). Việc xong chuyển xuống "Đã đóng", không xóa.

Vai trò, để không chép trùng:
- Sổ điều phối (thư mục này): kế hoạch, trạng thái từng bước, phiên làm việc của từng agent, lỗi gặp và đã khắc phục chưa.
- Nhật ký mục 8 `docs/thiet_ke_quy_trinh.md`: một dòng tóm tắt khi một đợt xong.
- `docs/thiet_ke_quy_trinh.md`: quy tắc và thiết kế đã chốt.

## Đang mở

| Mã việc | Tên | Trạng thái | Bước kế tiếp | Cần người dùng quyết | File |
| --- | --- | --- | --- | --- | --- |
| tu_hoc_tu_dong | Tự động hóa vòng tự học bộ 3 file hoàn chỉnh (PL+BC+QĐ), đối chiếu Bộ nguyên tắc gốc và Hộp duyệt quy tắc 3 cột trên tab Quản trị web (Codex điều phối, Antigravity worker) | đang mở | B1 + B2 (Antigravity nhận prompt Đợt 1 trong sổ; tích hợp vào `feat/tu-hoc-tu-dong`) | Đã chốt đủ Q1A/Q2B/Q3B/Q4A/Q5A/Q6A; chỉ cần duyệt khi gộp PR & publish n8n ở B9 | [tu_hoc_tu_dong.md](tu_hoc_tu_dong.md) |
| luu_tru_du_lieu | Lưu trữ kết quả hồ sơ đã xong (thư mục theo dự án trong Luu_Tru, sheet đối chiếu), dọn dữ liệu khỏi TTQT_BoNho, giới hạn Run_Log 90 ngày | đang mở | Chỉ còn B3 (chạy thật `TEST-…` qua form `WF-LT` đã publish) | Chọn 1 hồ sơ `TEST-…` chạy thử qua form `WF-LT` để đóng việc | [luu_tru_du_lieu.md](luu_tru_du_lieu.md) |
| audit_prompt | Audit lời nhắc Gemini (WF-R, SW-KT, SW-File), sổ lỗi hay gặp docs/audit_prompt.md | đang mở | B6 | Hồ sơ `TEST-…` để chạy thử (B6) | [audit_prompt.md](audit_prompt.md) |
| san_pham_hoa | Tinh chỉnh kho theo chuẩn sản phẩm (tổng quan hồ sơ, phân công, trao đổi, phiếu in, vận hành an toàn, bảo mật) | đang mở | B6 | Chọn hướng N1 đến N9 ở docs/lo_trinh.md (N10 đã xong ở 2.1.11) | [san_pham_hoa.md](san_pham_hoa.md) |
| giao_dien_findings | Giao diện xử lý phát hiện kèm bản nháp phụ lục, đăng nhập riêng từng người, bộ cài một lệnh lên máy chủ riêng | đang mở | B6 (`WF-W` đã publish, B7 đã xong ở `2.1.11`) | Cập nhật VM lên `2.2.2` và đối chiếu 1 hồ sơ `TEST-…` (B6) | [giao_dien_findings.md](giao_dien_findings.md) |
| audit_trai_nghiem_ttqt | Audit trải nghiệm chuyên viên, Findings, nguồn chi phí, PL01 và luồng xuất phụ lục | đang mở | B11 (B3–B10 đã xong qua PR #11/#12 và `2.2.2`) | Cập nhật VM lên `2.2.2` và tự chạy thử 1 hồ sơ `TEST-…` end-to-end | [audit_trai_nghiem_ttqt.md](audit_trai_nghiem_ttqt.md) |
| audit_workflow_ttqt | Rà soát 18 workflow TTQT và lập kế hoạch sửa | đang mở | B7 (B3–B6 đã xong, 16/18 WF TTQT active kể cả `WF-LT`), rồi đo đạc B8 | Tự chạy thử 1 hồ sơ `TEST-…` end-to-end trên `2.2.4` + 16 WF live | [audit_workflow_ttqt.md](audit_workflow_ttqt.md) |

## Đã đóng

| Mã việc | Tên | Trạng thái | Ngày đóng | File |
| --- | --- | --- | --- | --- |
| ui_ux_than_thien | Cải tiến toàn diện UI/UX theo chuẩn "5 giây hiểu ngay" (Đợt 1–3, PR #12 `2.2.0` → `2.2.4`, publish live `WF-B`/`WF-C`/`WF-W`) | đã đóng | 26/12/2026 | [ui_ux_than_thien.md](ui_ux_than_thien.md) |
| tu_hoc_ket_qua | Công cụ tự nghiên cứu kết quả cuối cùng của chuyên viên (PL/BC/QĐ) đối chiếu bản hệ thống tạo để cải tiến kho TTQT (Giai đoạn 1: `/hoc-ket-qua` + nâng cấp `WF-LT` 5 sheet đã publish) | đã đóng | 25/12/2026 | [tu_hoc_ket_qua.md](tu_hoc_ket_qua.md) |
| chuyen_antigravity | Chuyển sang Antigravity (skill, n8n MCP, `npm run keo`, Windows), giữ Claude Code chạy trơn tru | đã đóng | 25/12/2026 | [chuyen_antigravity.md](chuyen_antigravity.md) |
| giao_dien_thuong_mai | Nâng cấp giao diện thương mại TTQT (React 19 + TS strict + Tailwind + shadcn/ui + Recharts + TanStack) và Dockerfile multi-stage | đã đóng | 24/12/2026 | [giao_dien_thuong_mai.md](giao_dien_thuong_mai.md) |
| tinh_chinh_pl01_checksum | Tinh chỉnh Phụ lục 01 (khử trùng, gom phụ lục/gói, sắp xếp ngày HĐ đầu, lọc gọn Mục I) và kiểm tra chéo số liệu (Schema + Checksum) | đã đóng | 23/12/2026 | [tinh_chinh_pl01_checksum.md](tinh_chinh_pl01_checksum.md) |
| harness_antigravity | Tối ưu khung Harness cho Antigravity Web / Remote Agents (phân tầng model, 3 skill dùng chung, kiểm ngân sách ngữ cảnh) | đã đóng | 21/12/2026 | [harness_antigravity.md](harness_antigravity.md) |
| ux_ui | Tinh chỉnh UX/UI theo docs/prompt_ux.md (tài liệu kho, form n8n, tab chuyên viên đọc; chỉ đổi phần hiển thị) | đã đóng | 21/12/2026 | [ux_ui.md](ux_ui.md) |
| ra_soat_kho | Rà soát, tối ưu kho theo docs/prompt_ra_soat.md (chuẩn dùng chung cho agent, vòng học từ lỗi) | đã đóng | 20/12/2026 | [ra_soat_kho.md](ra_soat_kho.md) |
| xuat_3_buoc | Luồng xuất 3 bước WF-C1/WF-C2/WF-C3 + SW-KT (chuyển sang mẫu sổ 20/12/2026) | đã đóng | 20/12/2026 | [xuat_3_buoc.md](xuat_3_buoc.md) |
