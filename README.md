# TTQT – Bot thẩm tra quyết toán vốn đầu tư trên n8n (Gemini + Google Sheets)

Hệ thống lập dự thảo báo cáo thẩm tra, dự thảo quyết định và phụ lục cho một hồ sơ quyết toán dự án hoàn thành
(Sở Tài chính Khánh Hòa; NĐ 193/2026/NĐ-CP, TT 73/2026/TT-BTC). Chạy trên n8n tự cài (`n8n.lehuyntkh.asia`).

Bắt đầu từ đâu:

| Bạn là | Đọc trước |
| --- | --- |
| Chuyên viên thẩm tra mới | [docs/bat_dau.md](docs/bat_dau.md) (hồ sơ đầu tiên), rồi [docs/huong_dan_van_hanh.md](docs/huong_dan_van_hanh.md); từ lạ: [docs/thuat_ngu.md](docs/thuat_ngu.md) |
| Trợ lý AI (Claude, Antigravity, Codex…) | [AGENTS.md](AGENTS.md) |
| Người muốn chạy trên máy chủ riêng | [cai_dat/HUONG_DAN.md](cai_dat/HUONG_DAN.md): một lệnh cài giao diện, hoặc cả n8n |
| Người cài đặt, sửa kỹ thuật | Trang này, rồi [docs/cai_dat_may_moi.md](docs/cai_dat_may_moi.md) |

Mọi tài liệu theo người đọc: [docs/README.md](docs/README.md). Tài liệu thiết kế (nguồn sự thật): [docs/thiet_ke_quy_trinh.md](docs/thiet_ke_quy_trinh.md).

- Kho này là **bản sao** của các workflow đang có trên n8n. Sửa trên n8n xong thì cập nhật lại kho (xem dưới).

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `workflows/` | JSON từng workflow lấy từ n8n (chỉ chứa tên và ID credentials, không chứa khóa) |
| `nodes/<WF>/<node>.js` | Code của từng Code node, tách từ `workflows/` |
| `nodes/<WF>/<node>.txt` | Prompt Gemini của từng node |
| `giao_dien/` | Trang web xử lý phát hiện kèm bản nháp phụ lục: `web/` (trang), `may_chu/` (đăng nhập, nối n8n; Node 22, không cần gói ngoài khi chạy), `mau/` (hồ sơ mẫu đã đổi tên), `dung.js` (sinh `web/sinh/` từ `nodes/`). Chạy thử tại chỗ: `npm run giao-dien`, mở http://localhost:8080 (đặt `TTQT_MA_CAI_DAT` để có mã cài đặt) |
| `cai_dat/` | Bộ cài một lệnh: `cai.sh` (Linux, macOS), `Cai_TTQT.bat` và `cai.ps1` (Windows), `docker-compose.yml`, `HUONG_DAN.md` |
| `test/` | Bộ thử cục bộ: chạy code node với dữ liệu hồ sơ TEST, so với kết quả mẫu |
| `docker/` | Image n8n có thêm thư viện JS cho Code node, file compose và hướng dẫn chuyển image trên máy ảo |
| `scripts/` | `dong_bo.js` lấy workflow từ n8n về `workflows/` và tách; `tach_workflow.js` tách code, prompt ra `nodes/`; `ban_do.js` sinh `docs/ban_do_node.md` và (qua `muc_luc_ham.js`) `docs/muc_luc_ham.md`; `chung.js` quy tắc tên file, prompt dùng chung |
| `lenh/` | Nguồn DUY NHẤT của lệnh quy trình (`/sua-node`, `/them-quy-tac`, `/dong-bo`, `/xu-ly-loi`); `npm run dong-bo-lenh` sinh ra `.claude/commands/` (Claude Code), `.agents/skills/` và `.agents/workflows/` (Antigravity) |
| `.claude/` | `settings.json` (lệnh Claude được chạy không hỏi, chặn đọc `.env`), `commands/` (tự sinh từ `lenh/`) |
| `.agents/` | Lệnh cho Antigravity tự sinh từ `lenh/` (`skills/<tên>/SKILL.md` và `workflows/`), cộng 3 skill nền tảng dùng chung đa repo (`model-routing`, `zero-token-watch`, `context-hygiene`); quy tắc đọc `AGENTS.md`; cài đặt: `docs/cai_dat_may_moi.md`, web: `docs/antigravity_web.md` |
| `docs/ke_hoach/` | Sổ điều phối: bảng tổng việc đang mở/đã đóng, mỗi việc lớn một file (kế hoạch, trạng thái bước, phiên làm việc của từng agent); mẫu `_mau.md` |
| `docs/` | `README.md` (mục lục theo người đọc), `bat_dau.md`, `thuat_ngu.md`, `thiet_ke_quy_trinh.md` (nguồn sự thật), `nhat_ky.md` (nhật ký cũ), `ban_do_node.md` (bản đồ node tự sinh), `muc_luc_ham.md` (mục lục hàm node lớn, tự sinh), `huong_dan_van_hanh.md`, `ai_skill_ttqt.md` |

Danh sách workflow, ID, luồng dữ liệu và "sửa X mở file nào": [KIEN_TRUC.md](KIEN_TRUC.md). Tra nhanh bằng `node scripts/tra.js SW-KT`. Claude, Antigravity và Codex cùng dùng [AGENTS.md](AGENTS.md). Từng node: [docs/ban_do_node.md](docs/ban_do_node.md); hàm trong node lớn: [docs/muc_luc_ham.md](docs/muc_luc_ham.md).

## Phụ thuộc image ttqt-n8n

Các Code node sau dùng thư viện ngoài (`require`), chỉ chạy trên image `ghcr.io/lehuyntkh-arch/ttqt-n8n` (xem `docker/`); `npm run kiem` báo node dùng thư viện mà chưa có trong danh sách này:
`SW-File/Doi_Xls`, `SW-File/Mau_Bang` (xlsx: đọc .xls), `WF-C/Giai_Nen_Mau`, `WF-C/Nen_File`, `WF-C/Dan_Phu_Luc_Word`, `WF-C2/Chon_Phu_Luc`, `WF-C3/Chon_Ho_So`, `WF-H/Chia_Viec`, `WF-LT/Doi_Chieu`, `WF-LT/Chon_Ban_Chot`, `WF-LT/Lap_File_Luu`, `WF-Hoc/Doi_Chieu`, `WF-Hoc/Tao_File_Tam`, `SW-KT/Doc_File`, `SW-KT/Ap_Sua`, `SW-KM/Tom_Bo_Mau` (pizzip, xlsx). Quay về image n8n gốc thì các node này lỗi.
Phiên bản thư viện trong `package.json` (bộ thử) phải khớp `docker/Dockerfile`.

## Kiểm thử

```bash
npm ci                          # một lần: thư viện cho bộ thử (cần Node 22, xem docs/cai_dat_may_moi.md)
npm run kiem                    # chạy mọi bước dưới, song song, tự nhận file kiem_*.js, thu_*.js mới (CI chạy đúng lệnh này trên Linux và Windows)
node test/kiem_cu_phap.js       # cú pháp mọi code node, JSON workflow
node test/kiem_cau_truc.js      # $('Tên node') đúng tên; nodes/, bản đồ node, mục lục hàm khớp workflows/; chỉ 4 credentials; khối chon-bang;
                                # không điều kiện theo một hồ sơ; không chuỗi giống khóa API; Sheets sau trigger lịch có thử lại;
                                # Xoa_<X>_Tinh có nhánh xóa hết; cặp khóa Gemini miễn phí; lệnh .claude/.agents đúng bản sinh từ lenh/;
                                # AGENTS.md và CLAUDE.md không chép trùng câu; node dùng thư viện có trong mục "Phụ thuộc image";
                                # mọi workflow (trừ WF-E, WF-L) đặt errorWorkflow = WF-E; node ghi Sheets (append, appendOrUpdate, update, clear) có thử lại (trừ append vào tab dữ liệu: ghi trùng dòng); node đọc Sheets có thử lại; workflow có trigger lịch không lưu lượt chạy thành công;
                                # tài liệu: liên kết tương đối không gãy, docs/README.md liệt kê đủ file docs/, form có mô tả, khóa dữ liệu ô form dạng khoa_khong_dau, hướng dẫn vận hành nhắc đủ workflow có form
node test/kiem_so.js            # sổ điều phối docs/ke_hoach/ đúng mẫu, bảng tổng khớp
node test/chay.js               # chuỗi WF-0 → WF-B trên hồ sơ TEST-DS06, so với test/ket_qua_mau/ (--cap-nhat ghi lại mẫu)
node test/thu_quy_tac.js        # quy tắc WF-B trên dữ liệu tự dựng
node test/thu_ghep_goi.js       # ghép gói thầu với dòng chi phí WF-0
node test/thu_chon_bien_ban.js  # SW-NT chọn biên bản nghiệm thu KLHT cuối
node test/thu_khoi_luong.js     # tổng, đơn giá Khoi_Luong/Nghiem_Thu WF-0
node test/thu_cap_nhat.js       # WF-U cập nhật hồ sơ nộp lại
node test/thu_khoa_free.js      # khóa Gemini miễn phí trước, trả phí khi lỗi
node test/thu_danh_muc.js       # danh mục văn bản WF-0, số hiệu SW-File Chuan_Hoa
node test/thu_thu_vien.js       # node dùng thư viện (Doi_Xls, Mau_Bang, Giai_Nen_Mau, Nen_File)
node test/thu_sw_kt.js          # SW-KT đọc file, áp sửa giữ định dạng
node test/thu_wfc2.js           # đọc phụ lục hoàn chỉnh WF-C2, báo cáo hoàn chỉnh WF-C3
node test/thu_hoan_chinh.js     # WF-H: thư mục "Hoàn chỉnh", chọn file chưa xử lý, đọc dấu hồ sơ, chia việc WF-C2/WF-C3
node test/thu_luu_tru.js        # WF-LT (đang làm): so bản hệ thống tạo với bản chuyên viên chốt (ô Excel, đoạn Word: sửa số, sửa chữ, thêm, bỏ)
node test/thu_prompt.js         # lời nhắc Gemini: rút ngữ cảnh, file gốc thiếu, chưa có khung, Mẫu 03 nhiều nguồn, quy tắc tiên quyết còn trong lời nhắc (docs/audit_prompt.md)
node test/thu_ghi_loi.js        # WF-E: dấu vân tay lỗi, đếm lại, tái phát, tóm tắt, cập nhật trạng thái
node test/thu_giao_dien.js      # giao diện: bản nháp phụ lục khớp Locked_Numbers, đăng nhập, phân quyền, chống ghi đè, WF-W
node giao_dien/thu_trinh_duyet.js   # trọn luồng trên Chrome thật (cần playwright-core, xem đầu file; CI tự chạy)
node test/thu_cai_dat.js        # bộ cài: hỏi đáp, .env, workflow nạp cho n8n mới, cai.sh và cai.ps1 cùng các bước
node test/chay_wfc.js <dữ liệu.json> <thư mục mẫu> <thư mục ra> [dossier_id]   # WF-C chạy cục bộ, kiểm cấu trúc Word
```

GitHub Actions (`.github/workflows/kiem_thu.yml`) tự chạy `npm run kiem` mỗi lần đẩy code; lỗi thì báo đỏ. `thu_cai_dat.yml` cài thật bằng Docker (giao diện, trọn bộ có n8n, PowerShell) khi `cai_dat/`, `giao_dien/`, WF-W đổi.
Thêm hồ sơ thử: đặt dữ liệu TTQT_BoNho của hồ sơ (các tab Exact_Store, Thong_Tin_Du_An, Raw_Chi_Phi_CDT, … lọc theo dossier_id)
vào `test/du_lieu/<dossier_id>.json`.

## Quy trình sửa

1. Sửa code node ở `nodes/…`, chạy `npm run kiem`.
2. Đưa lên n8n (update_workflow setNodeParameter), kèm versionName, versionDescription tiếng Việt. Không publish khi chưa được đồng ý.
   Node lớn (Soan_File, Dung_Phu_Luc, Tong_Hop_Thong_Tin): ưu tiên thêm node nhỏ trước/sau thay vì gửi lại cả node.
3. Lấy lại workflow từ n8n (get_workflow_details), chạy `npm run dong-bo -- <file kết quả>`, kiểm `git diff` chỉ đổi đúng node đã sửa, chạy `npm run kiem`.
4. Commit (ghi chú tiếng Việt), cập nhật `docs/thiet_ke_quy_trinh.md` (mục liên quan + một dòng Nhật ký).
