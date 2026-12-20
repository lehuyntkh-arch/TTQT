# TTQT – Bot thẩm tra quyết toán vốn đầu tư trên n8n (Gemini + Google Sheets)

Hệ thống lập dự thảo báo cáo thẩm tra, dự thảo quyết định và phụ lục cho một hồ sơ quyết toán dự án hoàn thành
(Sở Tài chính Khánh Hòa; NĐ 193/2026/NĐ-CP, TT 73/2026/TT-BTC). Chạy trên n8n tự cài (`n8n.lehuyntkh.asia`).

- Tài liệu thiết kế (nguồn sự thật): [docs/thiet_ke_quy_trinh.md](docs/thiet_ke_quy_trinh.md)
- Hướng dẫn chạy một hồ sơ: [docs/huong_dan_van_hanh.md](docs/huong_dan_van_hanh.md)
- Hướng dẫn cho trợ lý AI (Claude, Antigravity, Codex…): [AGENTS.md](AGENTS.md), chi tiết hệ thống ở [docs/ai_skill_ttqt.md](docs/ai_skill_ttqt.md)
- Kho này là **bản sao** của các workflow đang có trên n8n. Sửa trên n8n xong thì cập nhật lại kho (xem dưới).

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `workflows/` | JSON từng workflow lấy từ n8n (chỉ chứa tên và ID credentials, không chứa khóa) |
| `nodes/<WF>/<node>.js` | Code của từng Code node, tách từ `workflows/` |
| `nodes/<WF>/<node>.txt` | Prompt Gemini của từng node |
| `test/` | Bộ thử cục bộ: chạy code node với dữ liệu hồ sơ TEST, so với kết quả mẫu |
| `docker/` | Image n8n có thêm thư viện JS cho Code node, file compose và hướng dẫn chuyển image trên máy ảo |
| `scripts/` | `dong_bo.js` lấy workflow từ n8n về `workflows/` và tách; `tach_workflow.js` tách code, prompt ra `nodes/`; `ban_do.js` sinh `docs/ban_do_node.md` và (qua `muc_luc_ham.js`) `docs/muc_luc_ham.md`; `chung.js` quy tắc tên file, prompt dùng chung |
| `.claude/` | `settings.json` (lệnh Claude được chạy không hỏi, chặn đọc `.env`), lệnh `/sua-node`, `/them-quy-tac`, `/dong-bo` |
| `docs/ke_hoach/` | Sổ điều phối: bảng tổng việc đang mở/đã đóng, mỗi việc lớn một file (kế hoạch, trạng thái bước, phiên làm việc của từng agent); mẫu `_mau.md` |
| `docs/` | `thiet_ke_quy_trinh.md` (nguồn sự thật), `nhat_ky.md` (nhật ký cũ), `ban_do_node.md` (bản đồ node tự sinh), `muc_luc_ham.md` (mục lục hàm node lớn, tự sinh), `huong_dan_van_hanh.md`, `ai_skill_ttqt.md` |

Danh sách workflow, ID, luồng dữ liệu và "sửa X mở file nào": [CLAUDE.md](CLAUDE.md). Từng node: [docs/ban_do_node.md](docs/ban_do_node.md); hàm trong node lớn: [docs/muc_luc_ham.md](docs/muc_luc_ham.md).

## Phụ thuộc image ttqt-n8n

Các Code node sau dùng thư viện ngoài, chỉ chạy trên image `ghcr.io/lehuyntkh-arch/ttqt-n8n` (xem `docker/`):
`SW-File/Doi_Xls` (xlsx: đọc .xls), `WF-C/Giai_Nen_Mau`, `WF-C/Nen_File` (pizzip). Quay về image n8n gốc thì các node này lỗi.
Phiên bản thư viện trong `package.json` (bộ thử) phải khớp `docker/Dockerfile`.

## Kiểm thử

```bash
npm ci                        # một lần: thư viện cho bộ thử (cần Node 22, xem docs/cai_dat_may_moi.md)
npm run kiem                  # chạy cả sáu bước dưới
node test/kiem_cu_phap.js     # cú pháp mọi code node, JSON workflow
node test/kiem_cau_truc.js    # $('Tên node') đúng tên, nodes/ và bản đồ node khớp workflows/, chỉ 4 credentials TTQT, không pinData,
                              # không điều kiện theo một hồ sơ (ngoài chú thích), không chuỗi giống khóa API
node test/chay.js             # chuỗi WF-0 → WF-B trên hồ sơ TEST, so với test/ket_qua_mau/
node test/thu_quy_tac.js      # quy tắc WF-B (R14…) trên dữ liệu tự dựng, đúng cho mọi hồ sơ
node test/thu_ghep_goi.js      # ghép gói thầu với dòng chi phí (WF-0), tách phần thiết bị gói gộp, trên dữ liệu tự dựng
node test/thu_chon_bien_ban.js  # SW-NT chọn biên bản nghiệm thu KLHT cuối (có bảng), cờ sau khi bóc, trên dữ liệu tự dựng
node test/thu_thu_vien.js     # Doi_Xls → Mau_Bang (.xls), Giai_Nen_Mau, Nen_File trên dữ liệu tự dựng
node test/chay.js --cap-nhat  # ghi lại kết quả mẫu khi thay đổi đã được kiểm là đúng
```

GitHub Actions (`.github/workflows/kiem_thu.yml`) tự chạy các bước này mỗi lần đẩy code; lỗi thì báo đỏ.
Thêm hồ sơ thử: đặt dữ liệu TTQT_BoNho của hồ sơ (các tab Exact_Store, Thong_Tin_Du_An, Raw_Chi_Phi_CDT, … lọc theo dossier_id)
vào `test/du_lieu/<dossier_id>.json`.

## Quy trình sửa

1. Sửa code node ở `nodes/…`, chạy `npm run kiem`.
2. Đưa lên n8n (update_workflow setNodeParameter), kèm versionName, versionDescription tiếng Việt. Không publish khi chưa được đồng ý.
   Node lớn (Soan_File, Dung_Phu_Luc, Tong_Hop_Thong_Tin): ưu tiên thêm node nhỏ trước/sau thay vì gửi lại cả node.
3. Lấy lại workflow từ n8n (get_workflow_details), chạy `npm run dong-bo -- <file kết quả>`, kiểm `git diff` chỉ đổi đúng node đã sửa, chạy `npm run kiem`.
4. Commit (ghi chú tiếng Việt), cập nhật `docs/thiet_ke_quy_trinh.md` (mục liên quan + một dòng Nhật ký).
