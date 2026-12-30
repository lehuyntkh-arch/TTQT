# Có gì mới

Số phiên bản nằm ở `giao_dien/package.json`. Trang Hệ thống báo khi có bản mới. Cập nhật bằng cách chạy lại lệnh cài.

## 2.3.0

- Thêm Hộp duyệt đề xuất trên tab Quản trị, API duyệt và thử lại/đối soát PR, luồng PR khung theo Q5A.
- Thêm dấu loại file PL/BC/QĐ, bộ nguyên tắc NT/QT và nhận diện bộ ba hoàn chỉnh. WF-LT đối chiếu phiên bản học.
- WF-W dùng credential HTTP Header Auth riêng cho GitHub và đọc URL đích từ Config_He_Thong.
- WF-C, WF-H, WF-LT và WF-W đã publish. Khi nhập lại WF-W, giữ `Kiem_Khoa` thật.
- WF-Hoc dùng credential HTTP Header Auth riêng cho ba thao tác khóa. Web VM đã chạy 2.3.0. WF-H đã nối WF-Hoc theo lịch 30 phút. Tạo PR tự động trên live chờ credential GitHub production. WF-Hoc trả kết quả từng bộ về WF-H và bỏ qua ghi Sheets khi mất khóa.

## 2.2.4 - 25/12/2026

- Thêm nút **Bỏ X nháp cũ không khớp** ngay trong hộp thoại **Ghi vào hệ thống** (`POST /api/ho-so/don-nhap-cu`, `ho_so.js`, `may_chu.js`, `WorkspacePage.tsx`): gỡ sạch các mục nháp cũ trỏ tới `finding_id` không còn tồn tại trên bảng `Findings` hiện tại (ví dụ sau khi chạy lại `WF-B` đổi dấu phiên bản mã), giữ nguyên dữ liệu đã lưu trên Google Sheets và các quyết định hợp lệ khác. Không đổi workflow n8n.

## 2.2.3 - 25/12/2026

- Khắc phục triệt để tình huống khóa chờ giả 5 phút khi bấm **Ghi vào hệ thống** (`ho_so.js`, `may_chu.js`, `WorkspacePage.tsx`): máy chủ **chỉ** bật khóa đếm ngược khi thực sự đã gửi lệnh ghi sang n8n và còn phát hiện chờ (`dong.length > 0 && choSau.length > 0`). Nếu toàn bộ quyết định còn chờ không khớp mã phát hiện hiện tại trên `Findings` (chưa chạy lại `WF-B` hoặc đổi phiên bản mã), máy chủ trả `409` kèm `khong_khop` và hộp thoại hiện nút **Tải lại hồ sơ** ngay tại chỗ. Không đổi workflow n8n.

## 2.2.2 - 25/12/2026

- Tạm khóa và đếm ngược nút **Ghi vào hệ thống** khi còn phát hiện hệ thống chưa tính lại xong (`ho_so.js`, `may_chu.js`, `WorkspacePage.tsx`): khóa phía máy chủ (HTTP `429`, không reset đồng hồ khi bấm lại, giữ nguyên khi tải lại trang) mặc định **5 phút**, tự động đo thời gian tính lại thực tế (`do_tinh_lai`, tối đa **10 phút**) và mở khóa sớm ngay khi các phát hiện chờ đã xuất hiện trên bảng `Findings`; giao diện hiện bộ đếm `MM:SS` trên các nút Ghi và trong hộp thoại xác nhận. Không đổi workflow n8n.

## 2.2.1 - 25/12/2026

- Vá hiển thị sau kiểm tra thực tế bản `2.2.0`: bảng so sánh nguồn R09 (`.so-sanh-nguon`) không gãy chữ số tiền, tiêu đề cột và khoảng cách gọn hơn để hiện rõ khu vực chọn phương án; thêm dấu chấm câu còn thiếu trong mô tả bảng R09; căn đáy nút **Xem hạn mức** ngang với ô nhập **Mã hồ sơ** ở trang **Hệ thống**. Không đổi workflow n8n.

## 2.2.0 - 25/12/2026

- **Đợt 1 (P0 — Bàn làm việc & R09):**
  - `WF-B` (`Chay_Quy_Tac`) và `WF-C` (`Doc_Raw_Chi_Phi_CDT`): hàm `chonBangCP` đối chiếu khoản mục theo tên nhóm cha + tên khoản mục chuẩn hóa (bỏ tiền tố số La Mã/chữ số đầu dòng, không cắt nhầm từ tiếng Việt như "Di dời") để loại bỏ báo lệch giả khi lệch bậc `I/II/III`; tách dòng 0 đồng ghi thêm khỏi mâu thuẫn tiền thật và rút gọn cảnh báo.
  - `WF-W` (`HS_Index_Manifest`, `Gop_Ho_So`): trả kèm danh mục `index_manifest` rút gọn để hiển thị đúng tên tệp / số văn bản thật cho các bảng chi phí R09 (`CP-*`/`PL-*`), kèm fallback cho hồ sơ mẫu và máy chủ cũ.
  - Bàn làm việc: gom R09 thành một bảng so sánh gọn ở phần Lý do (không lặp cảnh báo dài dưới từng lựa chọn), ghi rõ bảng đang tạm dùng, tính tổng từ các dòng có số hợp lệ; hiển thị trích đoạn thực tế câu chữ báo cáo đổi (`Thong_Tin_Chung`); bổ sung mô tả 3 phần cho các quy tắc còn thiếu, dọn thuật ngữ kỹ thuật/chuỗi không dấu, giải thích rõ lý do khóa nhập riêng một chiều ở `R12`.
  - Bảng phụ lục: thêm nút mũi tên trượt trái/phải và ẩn thanh cuộn ngang trên `#tabs` để phía trên bảng chỉ còn một thanh cuộn ngang duy nhất (giữ nguyên cuộn trackpad/chạm trong `#cuon`).
- **Đợt 2 (P1 — Xung đột, xuất, tổng quan, quản trị):**
  - Hộp thoại xung đột và trạng thái xuất (`ConflictModal`, `ExportStatus`): dùng ngôn ngữ nghiệp vụ rõ hậu quả ghi đè/tạo phiên bản mới, hiển thị số mục chưa quyết kèm nút nhảy thẳng tới mục chưa quyết đầu tiên.
  - Tổng quan và hệ thống (`DashboardPage`, `SystemPage`): đồng nhất tập hồ sơ tính KPI đề nghị/sau thẩm tra (hiển thị `—` khi thiếu số), tách đơn vị biểu đồ tròn, Việt hóa tác vụ/biệt ngữ, tách thao tác đổi hạn vs trả hồ sơ về hàng chờ; gợi ý mã hồ sơ và giải thích trần Gemini trả phí, bổ sung thời điểm gần nhất và liên kết hồ sơ ở bảng lỗi vận hành.
- **Đợt 3 (P2 — An toàn thao tác, phiếu in, đăng nhập/tài khoản):**
  - Xác nhận nêu rõ hậu quả trước khi đổi vai trò/khóa/mở khóa/cấp lại mã mời (`UsersPage`); đưa cảnh báo *"Phiếu nháp — còn X phát hiện chưa quyết"* lên đầu phiếu in, đổi lời dẫn hành chính và bỏ index cứng (`PhieuInOverlay`); làm rõ banner chế độ mẫu và thêm nút đăng xuất nhanh trên header (`AppShell`); thêm nút hiện/ẩn mật khẩu, hướng dẫn khôi phục mật khẩu rõ ràng, toast khi đổi giao diện Sáng/Tối và chỉ render khối lỗi khi thực sự có lỗi.
- **Lưu ý triển khai:** bản này thay đổi **`WF-W_Giao_Dien`** (thêm node `HS_Index_Manifest`, cập nhật `Gop_Ho_So`) cùng `WF-B` (`Chay_Quy_Tac`) và `WF-C` (`Doc_Raw_Chi_Phi_CDT`). Khi cập nhật hệ thống đang chạy cần đồng bộ/nhập lại cả 3 workflow (giữ nguyên `Kiem_Khoa` thật trên `WF-W`).

## 2.1.11 - 25/12/2026

- Giao diện xử lý phát hiện: thêm thanh công cụ bảng phụ lục (chuyển bảng, thu phóng 75%–150%, toàn màn hình phím `Esc`, lọc nhóm phát hiện), thanh cuộn ngang đồng bộ trên/dưới, nhớ vị trí cuộn theo tab và bổ sung `ExportStatus` phân biệt rõ bản nháp chưa ghi / đã xuất / đang chạy / lỗi / cảnh báo kiểm tra AI (giữ nguyên liên kết đa nguồn PL01; ẩn lựa chọn `Ý kiến riêng` nhập số một phía cho R12 trên giao diện web để bảo toàn tổng tiền).
- Máy chủ & bản nháp: kiểm tra đủ thành viên và đồng nhất trạng thái nhóm R09/R12 trước khi ghi (`kiem_nhom.js`), chặn ghi trùng hai phiên đồng thời, bắt lỗi `R12:` ở bản nháp (`may.js`) và ghi nhật ký đổi nguồn có tiêu đề rõ ràng.
- Bộ cài thử: `thu_that.js` tiếp tục chờ outbox bất đồng bộ của n8n 3.7.4 khi kiểm `wfw`, `cai.ps1` kiểm tra tồn tại `.da_nap` trước khi đọc, và bổ sung hướng dẫn kiểm tra lỗi `ENOTFOUND web:8091` (`POST /lan`) trong `cai_dat/VM_VA_HOMESERVER.md`.

## 2.1.10 (bản thử)

- Khi cài trọn bộ lần đầu, Bash và PowerShell chờ n8n khởi tạo cơ sở dữ liệu trước khi nhập thông tin kết nối. Bỏ qua khởi tạo nếu đã có cơ sở dữ liệu.
- Bộ thử Windows chờ máy chủ đóng SQLite trước khi xóa thư mục thử.

## 2.1.9 (bản thử)

- SW-KT chỉ rà lại miễn phí khi ETag đổi. Nếu Drive chỉ tăng số phiên bản, hệ thống tiếp tục lượt đang chạy. Điều kiện If-Match vẫn bảo vệ tệp khi ghi.

## 2.1.8 (bản thử)

- Sửa cách ghi có điều kiện của SW-KT theo kết quả chạy thử Drive v2. Dùng PUT và kiểm tra ID tệp trong trường data của phản hồi n8n. Bản 2.1.7 dùng PATCH bị Drive từ chối.

## 2.1.7 (bản thử)

- SW-KT kiểm tra phiên bản Drive sau khi chờ quota và trước khi ghi. Nếu tệp thay đổi, hệ thống bỏ đề xuất cũ, tải lại và chỉ dùng Gemini miễn phí để rà bản mới. Cần cập nhật SW-KT và kiểm thử quyền Drive trên tệp TEST trước khi dùng thực tế.

## 2.1.6 (bản thử)

- Mở nguồn Drive từ bản nháp PL01 khi WF-0 đã đối chiếu được tệp của hồ sơ. Các bản Word và scan đã gộp có liên kết riêng. Liên kết không ghi vào XLSX.
- WF-R chỉ xếp hàng xuất khi các lựa chọn nguồn R09 cùng phiên bản và đã chấp nhận đúng một bảng. WF-C1 ghi kết quả rà theo tệp đã xuất để tránh ghi nhầm sang lượt sau. Cần cập nhật WF-0, WF-C, WF-C1, WF-R và giao diện cùng đợt.

## 2.1.5 (bản thử)

- PL01 giữ riêng phụ lục cùng số, cùng ngày nhưng khác hợp đồng gốc và xếp theo đúng hợp đồng, không báo trùng. Cập nhật WF-0 và WF-C cùng đợt.

## 2.1.4 (bản thử)

- R09 yêu cầu xác nhận lại khi số tiền ở một trong các bảng thay đổi. Quyết định cũ chưa có dấu phiên bản cũng cần xác nhận lại nếu các bảng còn khác nhau. Các bản trùng toàn bộ nội dung nghiệp vụ chỉ tính một lần.
- Cập nhật cả WF-B, WF-C và máy tính bản nháp cùng đợt. WF-B ghi lịch sử trước khi thay các dòng quyết định.

## 2.1.3 (bản thử)

- R09 hiển thị số đề nghị quyết toán theo từng nguồn khi các khoản lệch nhau dù tổng bằng nhau. Khi có mâu thuẫn, hãy chọn đúng một bảng và chạy lại WF-B để khóa nguồn trước khi xuất.

## 2.1.2 (bản thử)

WF-LT báo số dòng sao lưu, giữ nguyên nhật ký. WF-R xét dữ liệu nguồn từng hồ sơ. Hồ sơ đã xuất theo dấu cũ cần xác nhận riêng.

## 2.1.1 (bản thử, chưa triển khai)

- Ghi bù hai tab sau lỗi 429, đối chiếu danh mục trước khi dọn và đóng hạn mức sau khi hoàn tất.
- Bổ sung nhánh sao lưu Run_Log theo năm và giới hạn quét nhật ký ở WF-E. Xem cai_dat/VM_VA_HOMESERVER.md.

## 2.1.0 (bản thử, chưa triển khai)

- Cảnh báo bản nháp lệch R12. Kiểm tra cả nhóm trước khi ghi quyết định và chặn xuất khi tổng không khớp.
- Mục Hệ thống cho phép quản trị đặt trần lượt Gemini theo hồ sơ. Khi hết quota, giữ nguyên model miễn phí nếu chưa được cấp lượt.
- Có hai cấu hình Docker Compose cho VM và homeserver. Xem cai_dat/VM_VA_HOMESERVER.md.
- Cần cập nhật đồng bộ giao diện và các workflow, gồm nhập lại WF-W với thông tin riêng của máy sau khi được duyệt. Không bật WF-L.

## 2.0.1 (24/12/2026)

WF-B chặn chấp nhận lẻ R12. WF-R bỏ qua hồ sơ đã xuất để xét hồ sơ tiếp theo. Cần cập nhật cả hai workflow khi triển khai.

## 2.0.0 (24/12/2026)

- Nâng cấp toàn diện giao diện web lên `giao_dien/nguon/` (Vite + React 19 + TypeScript strict + Tailwind CSS + shadcn/ui + Lucide + TanStack Query + TanStack Table + Zod + Recharts), biên dịch ra `giao_dien/web/` và giữ nguyên font cục bộ `Be Vietnam Pro` + `Tinos` (không CDN ngoài) cùng CSP chặn `unsafe-eval`.
- Bổ sung `GET /api/thuong-hieu` đọc `TTQT_TEN_SO`, `TTQT_TEN_PHONG`, `TTQT_MAU` và trả `n8n_url` khi đã đăng nhập (ẩn khi chưa đăng nhập) để gắn nút mở nhanh các biểu mẫu `formTrigger` của n8n.
- Dashboard điều hành mới (4 thẻ KPI, biểu đồ cột/tròn Recharts, bảng hồ sơ TanStack Table tìm không dấu/lọc/sắp xếp, phân công, xuất CSV BOM UTF-8).
- Bàn làm việc 3 cột hoàn chỉnh kèm Modal Giải quyết Xung đột khi `POST /api/ho-so/ghi` trả về `xung_dot`, giữ nguyên bản nháp phụ lục chạy qua Web Worker `may.js`/`tho.js`, phiếu in A4 `#phieu` và toàn bộ selector tương thích ngược.
- Phân hệ Quản trị (người dùng, mã mời, tình trạng hệ thống, danh sách lỗi `Loi_Van_Hanh`, tải `WF-W`, kết nối n8n, nhật ký) và `giao_dien/Dockerfile` multi-stage gọn nhẹ.
- Không đổi `WF-W_Giao_Dien`, `nodes/`, `workflows/`, `lenh/` (không cần nhập lại workflow trên n8n).

## 1.1.2 (23/12/2026)

- Phụ lục 01 (Văn bản pháp lý) trên bản nháp web và `WF-C`: khử trùng văn bản trùng số hiệu + ngày (chuẩn `Đ → D`, biến thể thiếu năm/dấu/lệch ký hiệu, bản Word + PDF scan, biên bản không số trùng, bỏ hợp đồng nháp); gom đầy đủ phụ lục hợp đồng và hồ sơ con về đúng gói thầu; gom và sắp xếp các gói thầu tăng dần theo ngày ký hợp đồng đầu tiên; lọc gọn Mục I chỉ giữ kết quả phê duyệt/kết luận cuối cùng cấp dự án (bỏ QĐ kế hoạch vốn và tài liệu trung gian/hồ sơ đấu thầu nội bộ/hành chính).
- Mở rộng kiểm tra chéo `R_CHK` (`WF-B`) thêm từng dòng nhóm khoản mục so với tổng các dòng con.
- Không đổi `WF-W_Giao_Dien` (không cần nhập lại workflow trên n8n).

## 1.1.1 (23/12/2026)

- Bản nháp phụ lục tự tạm dùng bảng chi phí `ĐANG DÙNG` (khớp `Locked_Numbers`) để xem trước ngay cả khi hồ sơ có nhiều bảng chi phí mà chuyên viên chưa quyết dòng `R09 bang-chi-phi` (trạng thái dòng vẫn giữ `Mới`, bản chính thức `WF-C` vẫn yêu cầu chọn một bảng).
- Không đổi `WF-W_Giao_Dien` (không cần nhập lại workflow trên n8n).

## 1.1.0 (22/12/2026)

- Trang Hồ sơ: tổng số tiền đề nghị, sau thẩm tra; tìm không dấu; lọc của tôi, còn phải quyết, quá hạn; tải bảng tổng hợp mở bằng Excel.
- Phân công người phụ trách và hạn xong cho từng hồ sơ.
- Trao đổi ngay dưới từng phát hiện, không vào báo cáo.
- Phiếu tổng hợp xử lý phát hiện để in hoặc lưu PDF.
- Trang Hệ thống: phiên bản, kết nối n8n, lỗi vận hành đang mở, bản lưu, ổ đĩa.
- Máy chủ tự giữ bản lưu 14 ngày. Bộ cài sao lưu trước khi cập nhật và tự quay về bản cũ nếu bản mới không chạy.
- Đổi WF-W_Giao_Dien: ai đã nhập bản 1.0 vào n8n thì tải lại ở trang Hệ thống và nhập đè.
- Dữ liệu thử trong kho đã ẩn danh.

## 1.0.0 (22/12/2026)

- Giao diện xử lý phát hiện kèm bản nháp phụ lục, đăng nhập riêng từng người, WF-W_Giao_Dien, bộ cài một lệnh.
