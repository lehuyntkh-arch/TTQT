---
name: ttqt-tham-tra-quyet-toan
description: Hệ thống TTQT (n8n + Gemini + Google Sheets/Drive) lập dự thảo báo cáo thẩm tra quyết toán vốn đầu tư cho Sở Tài chính Khánh Hòa. Dùng khi người dùng nhắc TTQT, thẩm tra quyết toán, workflow WF-0, WF-B, WF-C, WF-C1, WF-C2, WF-C3, WF-R, WF-U, WF-X, SW-File, SW-NT, SW-KT, SW-KM, lỗi vận hành (/xu-ly-loi), TTQT_BoNho, Findings, hoặc muốn sửa, chạy, kiểm tra các workflow này.
---

# TTQT: mọi thông tin nằm ở kho GitHub lehuyntkh-arch/ttqt

Skill này chỉ trỏ đường. Không làm việc dựa trên trí nhớ hay tài liệu cũ.

1. Kho chưa có trong phiên thì thêm kho lehuyntkh-arch/ttqt (add_repo), clone, rồi đọc `AGENTS.md` (quy tắc, sổ điều phối `docs/ke_hoach/`) và `KIEN_TRUC.md` (bản đồ). Hai file này là bản đồ và quy tắc làm việc; chỉ mở file khác theo chỉ dẫn trong đó.
2. Không có công cụ đọc kho thì báo người dùng và dừng, không đoán code hay quy tắc.
3. Không dùng Drive TTQT_Code (đã bỏ). Code, prompt, tài liệu thiết kế chỉ ở kho GitHub.

Nhắc nhanh (chi tiết ở AGENTS.md): trả lời tiếng Việt; quy tắc người dùng đưa ra là quy tắc chung cho mọi hồ sơ; đề xuất và chờ đồng ý trước khi sửa; không publish khi chưa hỏi (workflow nào đang publish: bảng workflow trong `KIEN_TRUC.md`); chạy thật chỉ với hồ sơ TEST-…
