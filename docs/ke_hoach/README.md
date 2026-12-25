# Sổ điều phối: bảng tổng các việc

Đọc file này đầu mỗi phiên, trước mọi tác vụ (quy tắc ở AGENTS.md, mục "Sổ điều phối"). Mỗi việc lớn một file theo mẫu [_mau.md](_mau.md). Việc xong chuyển xuống "Đã đóng", không xóa.

Vai trò, để không chép trùng:
- Sổ điều phối (thư mục này): kế hoạch, trạng thái từng bước, phiên làm việc của từng agent, lỗi gặp và đã khắc phục chưa.
- Nhật ký mục 8 `docs/thiet_ke_quy_trinh.md`: một dòng tóm tắt khi một đợt xong.
- `docs/thiet_ke_quy_trinh.md`: quy tắc và thiết kế đã chốt.

## Đang mở

| Mã việc | Tên | Trạng thái | Bước kế tiếp | Cần người dùng quyết | File |
| --- | --- | --- | --- | --- | --- |
| luu_tru_du_lieu | Lưu trữ kết quả hồ sơ đã xong (thư mục theo dự án trong Luu_Tru, sheet đối chiếu), dọn dữ liệu khỏi TTQT_BoNho, giới hạn Run_Log 90 ngày | đang mở | B3 (chạy thật TEST), B5 | Đồng ý chạy WF-LT thật với một hồ sơ TEST | [luu_tru_du_lieu.md](luu_tru_du_lieu.md) |
| chuyen_antigravity | Chuyển sang Antigravity (skill, n8n MCP, `npm run keo`, Windows), giữ Claude Code chạy trơn tru | đang mở | B7 | Thử kho trong Antigravity (B7) | [chuyen_antigravity.md](chuyen_antigravity.md) |
| audit_prompt | Audit lời nhắc Gemini (WF-R, SW-KT, SW-File), sổ lỗi hay gặp docs/audit_prompt.md | đang mở | B6 | Hồ sơ TEST để chạy thử (B6) | [audit_prompt.md](audit_prompt.md) |
| san_pham_hoa | Tinh chỉnh kho theo chuẩn sản phẩm (tổng quan hồ sơ, phân công, trao đổi, phiếu in, vận hành an toàn, bảo mật) | đang mở | B6 | Chọn hướng N1 đến N10 ở docs/lo_trinh.md | [san_pham_hoa.md](san_pham_hoa.md) |
| giao_dien_findings | Giao diện xử lý phát hiện kèm bản nháp phụ lục, đăng nhập riêng từng người, bộ cài một lệnh lên máy chủ riêng | đang mở | B6 | B6 đối chiếu nghiệm thu; B7 đã duyệt, thực hiện trong audit_trai_nghiem_ttqt | [giao_dien_findings.md](giao_dien_findings.md) |
| audit_trai_nghiem_ttqt | Audit trải nghiệm chuyên viên, Findings, nguồn chi phí, PL01 và luồng xuất phụ lục | đang mở | Chờ người dùng tự chạy thử 1 hồ sơ `TEST-…` end-to-end trên `2.1.11` + n8n live (B9/B11) | Tự chạy thử 1 hồ sơ `TEST-…` end-to-end; duyệt riêng trước khi chạy hồ sơ thật | [audit_trai_nghiem_ttqt.md](audit_trai_nghiem_ttqt.md) |
| audit_workflow_ttqt | Rà soát 18 workflow TTQT và lập kế hoạch sửa | đang mở | Chờ người dùng tự chạy thử 1 hồ sơ `TEST-…` end-to-end (B7–B9), rồi đo đạc B8 | Tự chạy thử 1 hồ sơ `TEST-…` end-to-end; quyết định thời điểm bật/thử `WF-LT` (đã đủ `Config_He_Thong`) | [audit_workflow_ttqt.md](audit_workflow_ttqt.md) |
| ui_ux_than_thien | Cải tiến toàn diện UI/UX theo chuẩn "5 giây hiểu ngay" (Đợt 1 P0: R09/tác động/1 thanh cuộn; Đợt 2 P1: xung đột/xuất/tổng quan/quản trị; Đợt 3 P2: an toàn thao tác/phiếu in/tài khoản) | đang mở | B9: đã merge PR #12 (`327e6c2`) và publish live `WF-B`/`WF-C`/`WF-W`; chờ cập nhật VM `2.2.0` | Chạy lệnh cập nhật VM `~/ttqt` lên `2.2.0` và kiểm trực quan giao diện để đóng việc | [ui_ux_than_thien.md](ui_ux_than_thien.md) |
| tu_hoc_ket_qua | Công cụ tự nghiên cứu kết quả cuối cùng của chuyên viên (PL/BC/QĐ) đối chiếu bản hệ thống tạo để cải tiến kho TTQT (Giai đoạn 1: vòng học chung `/hoc-ket-qua` + nâng cấp `WF-LT` 5 sheet; Giai đoạn 2: văn phong cá nhân để sau) | đang mở | Đã xong B3 (`Nhat_Ky_Hoc`); đang chờ Phiên C1 (`codex/tu-hoc-goi-1`, B1–B2) + Phiên C2 (`codex/tu-hoc-goi-2`, B4–B5) → Phiên A2 tổng hợp & rà soát (B6–B7) | Đã chốt Q1A/Q2A/Q3A/Q4B/Q5; khi 2 phiên Codex push xong báo Antigravity làm Phiên A2; duyệt riêng trước merge `main` / publish `WF-LT` (B8) | [tu_hoc_ket_qua.md](tu_hoc_ket_qua.md) |

## Đã đóng

| Mã việc | Tên | Trạng thái | Ngày đóng | File |
| --- | --- | --- | --- | --- |
| giao_dien_thuong_mai | Nâng cấp giao diện thương mại TTQT (React 19 + TS strict + Tailwind + shadcn/ui + Recharts + TanStack) và Dockerfile multi-stage | đã đóng | 24/12/2026 | [giao_dien_thuong_mai.md](giao_dien_thuong_mai.md) |
| tinh_chinh_pl01_checksum | Tinh chỉnh Phụ lục 01 (khử trùng, gom phụ lục/gói, sắp xếp ngày HĐ đầu, lọc gọn Mục I) và kiểm tra chéo số liệu (Schema + Checksum) | đã đóng | 23/12/2026 | [tinh_chinh_pl01_checksum.md](tinh_chinh_pl01_checksum.md) |
| harness_antigravity | Tối ưu khung Harness cho Antigravity Web / Remote Agents (phân tầng model, 3 skill dùng chung, kiểm ngân sách ngữ cảnh) | đã đóng | 21/12/2026 | [harness_antigravity.md](harness_antigravity.md) |
| ux_ui | Tinh chỉnh UX/UI theo docs/prompt_ux.md (tài liệu kho, form n8n, tab chuyên viên đọc; chỉ đổi phần hiển thị) | đã đóng | 21/12/2026 | [ux_ui.md](ux_ui.md) |
| ra_soat_kho | Rà soát, tối ưu kho theo docs/prompt_ra_soat.md (chuẩn dùng chung cho agent, vòng học từ lỗi) | đã đóng | 20/12/2026 | [ra_soat_kho.md](ra_soat_kho.md) |
| xuat_3_buoc | Luồng xuất 3 bước WF-C1/WF-C2/WF-C3 + SW-KT (chuyển sang mẫu sổ 20/12/2026) | đã đóng | 20/12/2026 | [xuat_3_buoc.md](xuat_3_buoc.md) |
