# Kế hoạch: Giao diện thương mại TTQT (Chặng 1 → Chặng 3)

## Thông tin chung

- Mã việc: giao_dien_thuong_mai
- Mục tiêu: Nâng cấp toàn diện giao diện web TTQT lên kiến trúc hiện đại `giao_dien/nguon/` (Vite + React 19 + TypeScript strict + Tailwind CSS + shadcn/ui + Lucide + TanStack Query + TanStack Table + Zod + Recharts), giữ nguyên font cục bộ, CSP, `web/may.js`, `web/sinh/`, `nodes/`, `workflows/`, `lenh/`.
- Phạm vi: `giao_dien/nguon/`, `giao_dien/web/` (build output), `giao_dien/may_chu/may_chu.js` (chỉ thêm `GET /api/thuong-hieu`), `giao_dien/Dockerfile`, `giao_dien/Dockerfile.dockerignore`, `cai_dat/docker-compose.yml`, `test/thu_giao_dien.js`, `CHANGELOG.md`, `CLAUDE.md`.
- Người yêu cầu: người dùng
- Ngày mở: 24/12/2026
- Trạng thái chung: đã đóng

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 24/12/2026 | Q1 | Giữ font cục bộ `Be Vietnam Pro` + `Tinos`, không CDN ngoài | Chốt trong prompt triển khai |
| 24/12/2026 | Q2 | Giữ nguyên `nodes/`, `workflows/`, `lenh/`; chỉ gắn nút mở nhanh form n8n `formTrigger` | Chốt trong prompt triển khai |
| 24/12/2026 | Q3 | Chỉ bổ sung duy nhất `GET /api/thuong-hieu` vào `giao_dien/may_chu/may_chu.js` | Chốt trong prompt triển khai |
| 24/12/2026 | Q4 | Bảo toàn selector tương thích ngược (`#n-tt`, `#td-yk`, `#phieu`, `may.js`) | Chốt trong prompt triển khai |

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | Thêm `GET /api/thuong-hieu`, biến `docker-compose.yml`, ca thử `thu_giao_dien.js`; dựng `giao_dien/nguon/` và luồng xác thực | — | xong | Antigravity | 24/12/2026 | cùng commit | `tsc --noEmit`, `vite build`, `thu_giao_dien.js` | Không CDN ngoài, không `any` |
| C2 | Dashboard (KPI, Recharts, TanStack Table, CSV BOM UTF-8) và Bàn làm việc 3 cột (`may.js` Web Worker, `#phieu`, Modal Xung đột) | C1 | xong | Antigravity | 24/12/2026 | cùng commit | `tsc --noEmit`, `vite build`, `npm run kiem` | Bảo toàn selector cũ |
| C3 | Phân hệ Quản trị (`Loi_Van_Hanh`, người dùng, mã mời, kết nối n8n, tải `WF-W`), Dockerfile multi-stage, smoke test container | C2 | xong | Antigravity | 24/12/2026 | cùng commit | `npm run kiem`, `docker build` | Không đổi `WF-W_Giao_Dien` |

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 24/12/2026 | Antigravity | C1, C2, C3 | Dựng `giao_dien/nguon/` React 19 + TS strict, thêm `GET /api/thuong-hieu`, Dashboard, Bàn làm việc 3 cột, Modal xung đột, Quản trị, Dockerfile multi-stage, tăng version 2.0.0 | Build Vite & TS strict đạt 0 lỗi; `npm run kiem` & `docker build` chạy ở bước xác minh | Zod input/output type mismatch với `.default()` | Đã khắc phục (`z.ZodType<T, z.ZodTypeDef, unknown>`) | Không |

## Đang dở, không được làm tiếp khi chưa hỏi

- Không có. Lưu ý `docs/ke_hoach/FRONTEND_THUONG_MAI_SPEC.md` chưa có trên nhánh `main` của kho; đã triển khai theo toàn bộ chốt quyết định trong yêu cầu người dùng.
