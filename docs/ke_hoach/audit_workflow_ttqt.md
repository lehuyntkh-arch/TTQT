# Kế hoạch rà soát và sửa hệ thống TTQT

## Thông tin chung

- Mã việc: audit_workflow_ttqt
- Mục tiêu: Giữ đúng số liệu và quyết định của chuyên viên từ lúc nhận hồ sơ đến khi xuất, lưu và dọn. Chỉ tối ưu sau khi có bằng chứng đúng.
- Phạm vi: 18 workflow TTQT tại ccf99e5, đối chiếu n8n và các điểm nối với giao diện. Phiên này chỉ kiểm tra và lập kế hoạch. Không thay thế các kế hoạch đang mở.
- Người yêu cầu: người dùng
- Ngày mở: 24/12/2026
- Trạng thái chung: đang mở
- Nhánh chính đang phát triển: `main` (đã gộp PR #11 tại `cca8803`; đã đồng bộ & nghiệm thu 5 nhóm / 15 workflow `2.1.11` lên n8n live)

## Quyết định đã chốt

| Ngày | Mã | Nội dung | Lời người dùng |
| --- | --- | --- | --- |
| 24/12/2026 | Q1 | Trình kế hoạch trước khi chỉnh sửa. Mọi điều chưa rõ, sai quy tắc cũ hoặc rẽ nhánh phải dừng phần liên quan và xin quyết định. | “phải có tôi quyết trước khi làm” |
| 24/12/2026 | Q2 | D1A, D2A, D3A, D4B, D5B. Chỉ ghi nhóm hợp lệ, giữ nháp và chặn xuất khi lệch R12. | “Cơ bản thống nhất trừ D6” |
| 24/12/2026 | Q3 | D5.1B và D5.2B. Mặc định miễn phí, chỉ trả phí khi được phép theo hồ sơ hoặc tác vụ, chỉ thay model đã duyệt, chấp nhận chờ. Q5 quy định cụ thể phạm vi cấp phép. D6.1C và D6.2B. Tách lần xử lý khi làm lại, giữ nguyên lần khi bổ sung, danh mục riêng, Run_Log 90 ngày và lưu kết quả theo Q1–Q5 kế hoạch lưu trữ. | “Đồng ý, làm đi” |
| 24/12/2026 | Q4 | VM Google Cloud hiện tại và homeserver sau này. Giữ cùng model khi chờ, báo lỗi cấu hình. R12 tính phần còn lại để chuyên viên duyệt trước khi ghi. | “Đề xuất số còn lại để chuyên viên duyệt trước khi ghi” |
| 24/12/2026 | Q5 | WF-L dùng khóa miễn phí, vẫn tắt trên n8n. Trần trả phí do quản trị nhập riêng từng hồ sơ. | “Duyệt theo hồ sơ có giới hạn số lượt do tôi nhập” |
| 24/12/2026 | Q6 | Danh mục Sheets riêng, tự đóng lần sau dọn toàn bộ hoặc lưu xong, chỉ bù phần thiếu sau 429 tối đa 3 lần, chờ ít nhất 60 giây. | “Duyệt cả ba đề xuất” |
| 24/12/2026 | Q7 | 1A chỉ sao lưu, báo số dòng và chờ duyệt trước khi xóa. 2A giữ hồ sơ mang dấu cũ chờ xác nhận riêng. | “ok” theo hai đề xuất |
| 24/12/2026 | Q8 | Tổng bằng nhau nhưng lệch khoản mục là mâu thuẫn. Chuyên viên xác nhận một nguồn trước khi xuất. | A |
| 24/12/2026 | Q9 | Số tiền thay đổi cùng mã bảng và các nguồn còn mâu thuẫn thì yêu cầu xác nhận lại, giữ lịch sử cũ. | Người dùng chọn xác nhận lại |
| 24/12/2026 | Q10 | Phụ lục cùng số cùng ngày khác hợp đồng gốc phải xếp riêng đúng gói, không cảnh báo trùng. | Thay quyết định gộp trước đó |
| 24/12/2026 | Q11 | Drive đổi phiên bản trong lúc rà thì tự tải lại, chỉ dùng quota miễn phí cho bản mới. | Người dùng chọn tự rà lại |
| 25/12/2026 | Q12 | Chỉ rà lại khi ETag thay đổi. Giữ If-Match, không rà lại nếu chỉ tăng số phiên bản Drive. | Đồng ý |

Giữ Q1–Q9 trong [kế hoạch trải nghiệm](audit_trai_nghiem_ttqt.md). Tự chọn nguồn chính có đối chiếu, chỉ hỏi khi xung đột thực sự, giữ lịch sử. Bảo toàn tổng R12 ở máy chủ. Giữ xuất tự động và điều kiện nghiệp vụ, cho thử lại. Tệp đã tạo được mở có cảnh báo nếu AI chưa đạt. PL01 chỉ có liên kết ở bản nháp khi xác định được tệp nguồn. Ý kiến tùy nhóm, tab và thanh cuộn phải dễ tiếp cận. Tiền do mã tính. Không đổi thứ tự Gemini miễn phí trước, trả phí sau. Không thay căn cứ pháp lý hay công thức trong đợt này.

## Kết luận và bằng chứng

**Chưa nên triển khai đồng loạt.** Phạm vi đã kiểm gồm cấu trúc, so phiên bản, lịch sử thực thi còn lưu, các đường ghi và ca thử cục bộ. Chưa nghiệm thu toàn tuyến trên máy chủ, chưa xác minh dữ liệu thật, chưa kiểm từng điều khoản pháp lý hoặc từng mẫu biểu. Không suy diễn lỗi trên hồ sơ thật từ ca giả lập.

| Ưu tiên | Bằng chứng và tác động | Điều kiện nghiệm thu đề xuất |
| --- | --- | --- |
| P0 · Tiền AI | A01–A02 đã tái hiện ở lần audit trước. WF-R/Doc_Tra_Loi.js dòng 15–29 biến null thành 0 và 1.5 thành 15. Dùng cho cả Raw lẫn thông tin dự án. | Thử riêng số 0, thiếu, null, âm, số lẻ, chuỗi phân cách và vượt giới hạn số nguyên an toàn. Giá trị không hợp lệ không sinh lệnh ghi hay thông báo đã ghi. |
| P0 · R12 | A03–A04. WF-B/Chay_Quy_Tac.js dòng 96–100 bỏ kiểm khi không có dòng chấp nhận. Ca cũ còn 930 triệu thay vì 1,05 tỷ. WF-R/Doc_Tra_Loi và Tach_Raw cho lệnh ghi một phía. | Thử đủ, thiếu, bỏ qua, Ý kiến riêng, dữ liệu cũ và gián đoạn giữa hai lần ghi. So tổng thẩm tra và tổng đã trả riêng từng gói trước và sau khi đọc lại. Không tự sửa lịch sử. |
| P0 · Xung đột | Tái hiện cục bộ tại WF-W/So_Truoc_Ghi.js. Gửi chấp nhận I và II, trong lúc đó II đã bị bỏ qua. Kết quả co_ghi=true, I nằm trong ghi, II nằm trong xung_dot. Đây là đầu ra node, chưa ghi Sheets. | Nếu một thành viên bị đổi, cả nhóm không ghi. Thử cả hai phiên vượt kiểm tra cùng lúc và lỗi giữa lần ghi. Đọc lại xác nhận trước khi báo thành công. |
| P0 · Thiếu dữ liệu | 21/12 UTC có 11 lỗi 429 tại SW-File, 4 Doc_Config, 4 Ghi_Index_Manifest, 3 Ghi_Exact_Store. WF-E cũng lỗi 429 tại Doc_Loi 3 lần. Ví dụ 15262, 15254, 15261, 15263. Chưa biết hồ sơ nào đã được bù đủ. | Đối chiếu danh sách file với Index, Exact, Raw và cờ lỗi. Mô phỏng 429 trước ghi, sau ghi mất phản hồi và cả lúc ghi lỗi. Chỉ thử lại sau kiểm tra trùng. Không tự chạy bù. |
| P1 · Nguồn | WF-B và WF-C dùng chonBangCP, so tổng lớn nhất giữa nhiều loại tiền, khi gần nhau trong 1% ưu tiên số dòng. Đây là cách xếp hạng, chưa chứng minh bảng đúng thẩm quyền. | Hai nguồn khác thời điểm và hai bảng có TMĐT lớn nhưng đề nghị khác nhau. So ref_id, lý do chọn và số giữa nháp, B và C. Giữ quyết định cũ theo Q6. |
| P1 · Nhóm | A05. WF-B dòng 166 gán CHUNG. findings-logic.ts dòng 311–319 gom R12 theo package_id. Khóa dòng dùng mã và 30 ký tự đầu của tên. Có nguy cơ gộp nhầm. | Hai gói cùng tên, mã trùng khác cha, phụ lục cùng hợp đồng. Quyết một nhóm không đổi nhóm khác. Không chuyển quyết định nếu thiếu bằng chứng liên kết. |
| P1 · Xuất | A06. WF-R/Kiem_Xuat dòng 28 chỉ lấy trường Findings. Đọc lịch sử rồi ghi trạng thái là các bước riêng. Chưa chứng minh đã xuất trùng hoặc cũ. | Thay Raw, số khóa, mẫu, quyết định hoặc nguồn riêng lẻ. Hai lượt đồng thời chỉ tạo một kết quả hợp lệ. Lượt cũ hoàn thành muộn không ghi đè lượt mới. |
| P1 · Vòng đời | WF-X/Kiem_Xac_Nhan dòng 15 giữ Xuat_Tu_Dong khi dọn cả hồ sơ. WF-LT/Lap_Tab_Xoa dòng 4 có dọn. Khác mục đích nên cần quyết định trước khi đổi. | Dùng lại mã hồ sơ không nhận trạng thái xuất cũ. Dọn theo ref không xóa lịch sử hồ sơ. Kiểm khôi phục từ bản sao. |
| P2 · Cần xác minh | PL01 trùng, nguồn liên kết, mẫu Điều 18, PL03, nhánh Excel không có số La Mã và lỗi đọc số văn bản C3 còn trong mục 8 của thiết kế. | Thu mẫu TEST ẩn danh và so từng tầng. Chỉ sửa nơi đầu tiên tạo sai lệch. Nội dung chưa có mẫu phải ghi chưa nghiệm thu. |

## Đối chiếu với n8n

18/18 sơ đồ kết nối khớp theo tên node. 13 workflow khớp cả node và thiết lập. 15 bật, 3 tắt. Không dùng riêng updatedAt hoặc versionId để kết luận mã giống nhau.

- WF-B và WF-R cùng mã phiên bản với kho nhưng khác Chay_Quy_Tac, Kiem_Xuat, Quyet_Xuat và executeOnce của Doc_Xuat_Tu_Dong. Bản sửa ccf99e5 chưa được xác nhận triển khai. Kiểm lại trước khi áp bất cứ thay đổi nào.
- WF-E khác executeOnce tại Gom_Loi, Tom_Tat_Loi, Cap_Nhat_Loi. Chưa có bằng chứng đây là nguyên nhân 429. WF-U khác tham số Lap_Ke_Hoach, nội dung JS trùng sau bỏ khoảng trắng hai đầu.
- WF-W khác ID workflow, ID node, cấu hình, vị trí và tham số. Trong mã JS chỉ Kiem_Khoa khác một dòng. Phải giữ cấu hình riêng của máy cài, xác minh phiên bản giao diện và worker, không chép khóa vào kho hoặc nhập đè.
- WF-X có một lượt chờ 15009 tại Trang_Ket_Qua. Chưa kết luận bị treo. Không tiếp tục, hủy hoặc chạy lại lượt này.

### Ma trận kiểm thử theo từng workflow

641 node. Đ/G là số node Google Sheets đọc và thao tác khác đọc (84/73), không phải số yêu cầu thực. Cột Tiếp là 119 node có cấu hình tiếp tục khi lỗi, cần phân biệt bước tùy chọn và bước bắt buộc. Gọi chỉ đếm đích gọi trực tiếp qua Execute Workflow. Cột n8n ghi trạng thái và số node khác kể cả thông tin cài đặt. Lịch sử là số lượt thành công/lỗi/chờ còn lưu trong 7 ngày kết thúc 13:42:50 UTC ngày 24/12/2026, tối đa 100 mỗi workflow. Không dùng để tính tỷ lệ thành công vì n8n có thể không lưu lượt thành công.

| Luồng | Node | Đ/G | Tiếp | Gọi | n8n | Lịch sử | Ca nghiệm thu cần chạy sau duyệt |
| --- | ---: | --- | ---: | --- | --- | --- | --- |
| SW-File | 70 | 1/7 | 15 | — | Bật · khớp | 0/11/0 | Đọc lại cùng file và file lỗi giữa chừng. Đối chiếu Index, Exact, Raw, cờ lỗi và số dòng trước khi thử lại. |
| SW-KM | 25 | 2/2 | 7 | — | Bật · khớp | 8/0/0 | Không có mẫu đúng nhóm, mẫu cũ và mẫu trùng. Kiểm dấu phiên bản và nguồn khung. |
| SW-KT | 31 | 2/1 | 9 | SW-KM | Bật · khớp | 4/0/0 | AI lỗi hoặc đề xuất đổi tiền. So sánh trước và sau, giữ số khóa và quyền mở tệp có cảnh báo. |
| SW-NT | 23 | 2/3 | 3 | — | Bật · khớp | 6/0/0 | Biên bản trùng và thiếu trang. So khối lượng nghiệm thu theo hợp đồng, kiểm nhánh dự phòng. |
| WF-0 | 113 | 11/20 | 17 | SW-File, SW-NT, WF-0, WF-B | Bật · khớp | 6/0/0 | Đứt giữa hai đợt, gọi lại lần cuối. Kiểm đủ file, ghép phụ lục đúng gói, không nhân dòng hoặc gọi B hai lần. |
| WF-B | 33 | 7/8 | 8 | — | Bật · 1 | 9/0/0 | Hai bảng chi phí, quyết lẻ, dữ liệu lệch cũ, làm tròn. So tổng gói, thanh toán, số khóa và lịch sử. |
| WF-C1 | 10 | 0/2 | 2 | SW-KT, WF-C | Bật · khớp | 5/0/0 | Thử xuất lại khi cùng dấu và khi nguồn đổi. Kiểm file_id đúng, tách trạng thái tạo tệp và rà AI. |
| WF-C2 | 20 | 1/1 | 6 | SW-KT, WF-C | Bật · khớp | 1/0/0 | Hai phụ lục khác hồ sơ cùng tên. Chọn đúng dấu hồ sơ, kiểm số từ bản hoàn chỉnh. |
| WF-C3 | 20 | 1/1 | 6 | SW-KT, WF-C | Bật · khớp | 0/0/0 | Báo cáo lệch mẫu, thiếu số và khác phụ lục. Truy nguyên từng số, thử cách xử lý đã duyệt. |
| WF-C | 27 | 10/1 | 11 | — | Bật · khớp | 0/0/0 | So bản nháp với Excel và Word. Kiểm PL01, PL02, PL03, nguồn, thẩm quyền và không gắn link bản chính. |
| WF-E | 24 | 7/2 | 0 | — | Bật · 3 | 10/3/0 | Tạo hai lỗi cùng lúc trên dữ liệu giả. So số bản ghi, chống ghi lặp, kiểm lỗi của chính bộ ghi lỗi. |
| WF-H | 19 | 2/2 | 4 | WF-C2, WF-C3 | Bật · khớp | 3/0/0 | Đưa cùng lúc DOCX và XLSX, thiếu dấu và hơn ba hồ sơ. Kiểm ưu tiên C3, lượt sau và nhật ký. |
| WF-LT | 52 | 8/4 | 9 | — | Tắt · khớp | 1/0/0 | Mô phỏng lỗi lưu, thiếu tệp và khôi phục. Không cho dọn khi bản lưu chưa kiểm chứng. |
| WF-L | 7 | 0/1 | 0 | — | Tắt · khớp | 0/0/0 | Nạp lại cùng văn bản và bản thay thế trong bản sao. Đối chiếu hiệu lực, trích dẫn và số bản ghi. |
| WF-R | 49 | 7/7 | 14 | WF-B, WF-C1 | Bật · 3 | 4/0/0 | Ý kiến riêng, hai hồ sơ, hai lượt chạy đồng thời, hết thời gian chờ. Kiểm một lần xuất hợp lệ. |
| WF-U | 56 | 5/6 | 5 | SW-File, WF-0 | Bật · 1 | 0/0/0 | Thay một mẫu trong tệp nhiều mẫu. Giữ phần không thay, truy vết bản cũ, kiểm phục hồi khi ngắt. |
| WF-W | 42 | 16/2 | 2 | WF-B | Bật · 42 | 66/0/0 | Hai người cùng sửa một cặp R12. Kiểm từ chối cả nhóm và trả đúng kết quả ghi thực tế. |
| WF-X | 20 | 2/3 | 1 | — | Tắt · khớp | 2/0/1 | Mô phỏng dọn theo ref và toàn hồ sơ. So danh sách tab với LT, không đụng hồ sơ khác. |

## Đang dở, không được làm tiếp khi chưa hỏi

Bảng dưới ghi các phương án ban đầu. Áp dụng Q2–Q3, D6C thay cả hai lựa chọn D6 bên dưới. Nếu phát sinh nhánh mới, trình lại quy tắc cũ, bằng chứng, tác động và các lựa chọn trước khi làm.

| Mã | Quyết định cần có | A | B |
| --- | --- | --- | --- |
| D1 | Bản nền khi kho khác n8n | Đối chiếu từng node, giữ cấu hình máy, trình bản khác biệt trước khi ghép | Lấy bản n8n làm nền riêng rồi trình lại từng thay đổi của kho |
| D2 | AI trả tiền thiếu, sai hoặc mơ hồ | Chặn cả nhóm liên quan và yêu cầu xác nhận lại | Chặn toàn bộ lần cập nhật của hồ sơ để rà lại |
| D3 | Hồ sơ cũ lệch R12 | Cho xem nháp có cảnh báo, chặn xuất mới đến khi xác minh | Tạm khóa cả chỉnh sửa thông thường và xuất, xử lý trong quy trình đối soát riêng |
| D4 | Nguồn xung đột hoặc C3 không đọc được số | Dừng riêng bước phụ thuộc và yêu cầu chuyên viên xác nhận | Giữ cách C3 lấy số phụ lục có ghi chú khi chỉ thiếu số, vẫn hỏi nếu nguồn mâu thuẫn |
| D5 | Hồ sơ gặp 429 sau số lần thử cho phép | Giữ phần đã xác nhận, chờ người dùng cho chạy bù phần thiếu | Tự thử lại phần thiếu có giới hạn sau đối soát, báo nếu hết lượt |
| D6 | Dùng lại mã sau dọn toàn hồ sơ | Giữ lịch sử xuất, tách theo lần mở hồ sơ | Lưu trữ lịch sử đã kiểm chứng rồi bỏ trạng thái cũ khỏi bảng hoạt động |

Dù chọn phương án nào cũng không tự thay số, không bỏ kiểm tra nghiệp vụ, không tự xóa dữ liệu. Cần duyệt riêng nếu thay cơ chế lưu trữ, phát sinh phí, đổi công thức, đổi ngưỡng, dùng hồ sơ thật hoặc triển khai. Các nhánh chưa chốt ở [kế hoạch lưu trữ](luu_tru_du_lieu.md), [lời nhắc](audit_prompt.md) và [giao diện](giao_dien_findings.md) vẫn giữ nguyên.

## Các bước

| Mã | Việc | Phụ thuộc | Trạng thái | Agent | Ngày | Commit | Cách kiểm | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Đối chiếu kho, n8n, lịch sử và ca giả lập | — | xong | Codex | 24/12/2026 | cùng commit | Ma trận 18 luồng | Chỉ đọc hệ thống |
| B2 | Người dùng duyệt phạm vi, thứ tự và D1–D6 | B1 | xong | Codex | 24/12/2026 | cùng commit | Q2–Q3 | Không tự triển khai |
| B3 | Chốt bản nền và bộ TEST ẩn danh, mô tả dữ liệu từng bước, bổ sung ca lỗi trước sửa | B2 | xong | Codex | 24/12/2026 | cca8803 | `test/thu_audit_baseline.js` (0 ca chưa đạt) | Hoàn tất trong PR #11 |
| B4 | Bảo vệ đường ghi tiền, nhóm R12, xung đột và tính đủ dữ liệu khi gặp 429 | B3 | xong | Codex | 25/12/2026 | cca8803 | `test/thu_bao_ve_tien.js`, `test/thu_nhom_quyet.js`, `test/thu_han_muc.js` | Đã tích hợp & publish ở `2.1.11` |
| B5 | Đối chiếu nguồn, cập nhật, ghép gói và PL01 từ tệp tới nháp và bản chính | B4 | xong | Antigravity | 25/12/2026 | 327e6c2 | `test/thu_r09.js`, `test/thu_quy_tac.js`, `test/thu_danh_muc.js` | Gồm sửa `chonBangCP` và `HS_Index_Manifest` ở PR #12 |
| B6 | Sửa luồng xuất, theo dõi hoàn chỉnh, lịch sử, lưu trữ và cảnh báo | B5 | xong | Antigravity | 25/12/2026 | 3eeb098 | `test/thu_luu_tru.js`, `test/thu_doi_soat.js`, `test/thu_hoan_chinh.js`, `test/thu_ghi_loi.js` | Đã nâng cấp & publish `WF-LT` (`742efa8b`), archive `WF-TEST_Kiem_Phien_Drive` |
| B7 | Nghiệm thu tích hợp giao diện và 18 luồng trước tối ưu | B6 | chờ người dùng | Antigravity | 25/12/2026 | — | `npm run kiem` 31/31; 16/18 WF TTQT active | Chờ người dùng cập nhật VM `2.2.2` và tự chạy thử 1 hồ sơ `TEST-…` end-to-end |
| B8 | Trình phương án tối ưu sau khi có số đo | B7 | chưa làm | — | — | — | So thời gian trung vị và p95, yêu cầu Sheets, 429, token, chi phí và số tệp trên cùng bộ TEST | Chờ duyệt trước tinh chỉnh |
| B9 | Trình triển khai và phương án quay lại | B8 | chờ người dùng | Antigravity | 25/12/2026 | — | 16/18 WF TTQT active (`WF-L`/`WF-X` giữ tắt) | Đã triển khai 16/18 WF live (kể cả `WF-LT`); nghiệm thu chốt sau B7–B8 |

Mỗi đợt ghi nhận mã phiên bản, đầu vào TEST, đầu ra kỳ vọng và thực tế, số dòng, file_id và cách phục hồi. Nếu lệch tiền, mất quyết định, sai hồ sơ hoặc trùng tệp thì dừng đợt, giữ bằng chứng, không ghi bù. Khi được duyệt quay lại, khôi phục đúng phiên bản workflow và giao diện đã lưu, đối soát các dòng phát sinh riêng trước khi mở lại. Quay lại mã không tự phục hồi dữ liệu.

## Phần thử cục bộ sau phê duyệt

- D1 giữ cấu hình máy. WF-W khác ID, node So_Truoc_Ghi khớp trước sửa. WF-LT chênh updatedAt 64 ms, đối chiếu trước đó khớp nội dung. Không nhập đè bản đang chạy.
- D2–D3 thử số tiền nguyên an toàn và nhóm R12, xác minh nguồn trước khi xuất. D4 giữ nguyên quy tắc khi báo cáo chỉ thiếu số.
- D5 và D6 xem [hướng dẫn hai môi trường](../../cai_dat/VM_VA_HOMESERVER.md). Dùng Wait của n8n để giữ tác vụ, SQLite lưu trần trên ổ dữ liệu của web. Chưa nghiệm thu khả năng khởi động lại giữa lượt trên máy thật. Chưa thay đổi workflow đang chạy.
- Cần nghiệm thu ghi Sheets khi có nhiều người, lịch sử và dữ liệu cũ, tải PDF sau chờ, kiểm tra quota bằng tài khoản TEST và vận hành chuyển máy. Chưa đủ điều kiện mở lịch hoặc triển khai.

## Phiên làm việc

| Ngày giờ | Agent | Bước | Đã làm | Kết quả kiểm | Lỗi gặp | Đã khắc phục | Giao lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Antigravity | B3–B9 | Publish `WF-LT_Luu_Tru` (`742efa8b`, 3/3 trigger active), archive `WF-TEST_Kiem_Phien_Drive` (`YCngea8487hGfdnD`), giữ tắt `WF-L`/`WF-X` (16/18 WF TTQT active). Đồng bộ B3–B6 sang `xong` theo PR #11 (`cca8803`), PR #12 (`327e6c2`), PR #13 (`3eeb098`). Nhánh `chore/hoan-tat-ton-dong-publish-wflt`. | `npm run kiem` đạt 31/31; `kiem_so.js` đạt; 16/18 WF TTQT active | — | — | Chờ người dùng cập nhật VM lên `2.2.2`, chạy thử 1 hồ sơ `TEST-…` end-to-end (B7) để lấy số đo B8 |
| 25/12/2026 | Antigravity (Neon High) | B7 / B11 | Nhánh chính `main` (`cca8803`). Trên VM thật: cập nhật `~/ttqt` lên `2.1.11` (`TTQT_NOI_BO=1`, `docker-compose.override.yml`), nối `n8n` vào `ttqt_default`, `POST http://web:8091/lan` trả `200 {"lan":1}`; người dùng đã gắn xong `~/n8n/docker-compose.override.yml` bền vững và tạo sẵn thư mục `Luu_Tru` (`11zghKz9F7lGA98wOniy3-f-hRM_B3IHG`), `DANH_MUC_LUU_TRU_ID` (`1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU`, tab `Danh_Muc`), `RUN_LOG_2026_ID` (`1xzPsmEpLq_p1sdMzS8h4ksEyLTb09GBaT6Sv3M2IzDc`, tab `Run_Log`), `RUN_LOG_GIU_NGAY=90` trong `Config_He_Thong`. Đồng bộ & nghiệm thu tuần tự 5/5 nhóm (15/15 workflow thay đổi, giữ nguyên `WF-C2`/`WF-C3`/`WF-U`, đã sao lưu tại scratch): Nhóm 1 BẬT+publish `WF-W` (`7k1l66pdIa0jvFPP`, `04bcbc3c→85997d09`, chỉ patch `So_Truoc_Ghi`, exec `18666`), `WF-E` (`baHEAAKuonVj3SNA`, `4b0a504f→520244b0`, exec `18667`), `WF-H` (`pJY9TK6OO25FYA9I`, `de5bb187→19af6080`, exec `18668`); Nhóm 2 BẬT+publish `WF-B` (`XzhYzZdTaZnYRyQ9`, `6cebc4ad→60589d4c`, exec `18669`), `WF-C` (`d8yfSNKryWlEPoIw`, `66789a9e→8d9f58ee`, exec `18670`), `WF-C1` (`WJJqyR3XwZ0XecLn`, `790476e8→630954f3`, exec `18672`); Nhóm 3 BẬT+publish `SW-KM` (`QUpYzgeCZwQWl7tO`, `eaf1abb6→48faff56`, exec `18673`), `SW-NT` (`v0aVNWHKMoSeA5jW`, `9f298d24→9378425c`, exec `18674`), `SW-KT` (`8HdFigeBNN0FQNM6`, `29d341be→f69f4a86`, exec `18680`), `SW-File` (`viain8livEBq0Q6N`, `3b80986e→6038d76b`, exec `18676`); Nhóm 4 BẬT+publish `WF-0` (`czqPrXmPS1j2QtWM`, `014e9598→66e9a60f`, exec `18681`), `WF-R` (`jTKQftoUX2oBAd50`, `260ef4c7→e5fe79d6`, exec `18683`/`18684`); Nhóm 5 GIỮ TẮT `WF-L` (`Z0IdUlqh5fdnUrg8`, `4c3865f9→ad6205dc`, exec `18685`), `WF-X` (`qKd1ghqkFR5ufohC`, `9cf2d059→62aa8077`, exec `18686`), `WF-LT` (`viVwayrH5AaEVMsJ`, `15c48ec2→dafbf4d8`, exec `18687`). Đồng bộ ngược `versionId`/`updatedAt` 14 workflow (trừ `WF-W`) về `workflows/*.json`. | VM `POST /lan` đạt `200 {"lan":1}`; test n8n live exec `18666`–`18687` đạt; hậu kiểm `active=15, inactive=3`, 0 lỗi sản xuất mới; không chạy hồ sơ thật | Không | Đã gắn bền vững `~/n8n/docker-compose.override.yml` và cấu hình đủ `Luu_Tru` + 2 bảng trong `Config_He_Thong` | Để lại: (1) người dùng tự chạy thử 1 hồ sơ `TEST-…` end-to-end `2.1.11` + n8n live sau (B7–B9/B11), (2) bật/thử `WF-LT` khi người dùng muốn (đã sẵn sàng), (3) B8 tối ưu sau đo đạc |
| 25/12/2026 | Antigravity (Neon High + Helium High) | B7 | Nhánh `codex/ttqt-2.1.9`. Thực thi & kiểm duyệt: `3f142b2` (Harness 6 chặng/2 loop, 1/2), `85a065b` (`thu_that.js`/`cai.ps1`, 1/2), `64a975d` (kiểm nhóm R09/R12 `1/2` + `VM_VA_HOMESERVER.md` `POST /lan` `2/2`), `f00fa20` (UX `2.1.11`, 1/2), `38f7cf9` (ẩn `yk` cho mọi `R12` + rebuild `giao_dien/web/`, 1/2). Kiểm tương thích `8091` (`homeserver.yml`/`vm-google.yml` `docker compose config --quiet`, smoke test `may_chu.js` `TTQT_NOI_BO=1` trả `200 {"lan":1}`). Merge `origin/main` (`3c1f815`, giữ `AGENTS.md --ours` `8.736 B`). Đối chiếu n8n live: 16/18 khớp, `WF-LT` 64ms, `WF-W` khác ID. | `thu_cai_dat.js` đạt; `npm run kiem` 30/30 bộ đạt; `tsc` + `vite build` + `dung.js` đạt; `playwright_audit.py` 4 khổ (1440/1280/1000/390) đạt; `kiem_so.js` & `kiem_ngu_canh.js` đạt | Vòng 1/2 `VM_VA_HOMESERVER.md` dùng GET `/lan`; máy chưa có `playwright-core` cho `thu_trinh_duyet.js`; trên VM thật chưa thử `web:8091` | Đã sửa `POST /lan` (`64a975d`), ẩn `yk` R12 (`38f7cf9`), giải quyết xong xung đột `AGENTS.md` | Đóng Draft PR #10, mở PR `codex/ttqt-2.1.9` → `main` chờ CI xanh rồi gộp `main`; chỉ còn chờ kiểm `POST /lan` trên VM thật & duyệt đồng bộ/publish n8n live B7–B9 |
| 24/12/2026 | Codex | B6 | Dấu v2 và báo cáo sao lưu, chưa xóa | Kiểm thử giả lập nguồn và lịch sử | Chưa chạy n8n | Chưa triển khai | Xử lý R09 ở B5 |
| 24/12/2026 | Codex | B5 | R09 đối chiếu từng khoản, kiểm tra nguồn khi xuất | TEST-R09 | Chưa chạy n8n | Chưa triển khai | Xử lý khi số thay đổi cùng mã nguồn |
| 24/12/2026 | Codex | B5 | R09 gắn phiên bản vào lựa chọn, lưu lịch sử trước khi thay Findings | TEST-R09, bản nháp | Chưa chạy n8n | Chưa triển khai | PL01 cùng số ngày nhưng khác hợp đồng gốc |
| 24/12/2026 | Codex | B5 | PL01 tách theo hợp đồng gốc ở WF-0 và WF-C | thu_danh_muc.js hai thứ tự | Chưa chạy n8n | Chưa triển khai | Kiểm tra nguồn bản nháp |
| 24/12/2026 | Codex | B5–B6 | Nguồn Drive cho nháp PL01, kiểm tra R09 trước xếp hàng | TEST nguồn, XLSX, Chromium Worker, hàng đợi | Chưa chạy n8n | Chưa triển khai | Chốt khi file Drive đổi trong lúc AI chờ |
| 24/12/2026 | Codex | B6 | SW-KT kiểm tra ETag và version, ghi có điều kiện, bỏ qua xin lượt trả phí khi rà lại | TEST mô phỏng Drive và Gemini | Chưa chạy n8n | Chưa triển khai | Thử tích hợp Drive trên bản TEST |
| 24/12/2026 | Codex | B7 | WF-TEST_Kiem_Phien_Drive, tệp TEST-TTQT-Kiem-Phien-Drive.txt | 18548 và 18550 ghi đúng 200, ghi cũ 412, đọc lại còn TEST-human, ghi mới 200 | 18547 PATCH lỗi 404, n8n trả data | Đã sửa PUT và data trong kho | 18550 kiểm mã Kiem_Ghi_Drive. Chưa chạy toàn bộ SW-KT. Version 15 lên 16 cùng ETag |
| 25/12/2026 | Codex | B6–B7 | SW-KT dùng ETag sau chờ, trước ghi và khi xử lý 412 | 28 bộ đạt, thử lại dữ liệu 18550 phiên 15 và 16 | Chưa chạy SW-KT trên n8n | Chưa triển khai | Kiểm tra tích hợp |
| 25/12/2026 | Codex | B7 | So 18 luồng với nền Git. Tách bản đồ kiến trúc, dùng chung scripts/tra.js | TEST đọc /lan, không gọi AI hoặc Sheets | ENOTFOUND web. PR #10 xung đột với 2.1.9 | Chưa triển khai, đã lưu trữ workflow kiểm tra hạn mức | Xác minh mạng VM, xử lý hai nhánh trước phát hành |
| 25/12/2026 | Codex | B7 | Chờ đóng SQLite trên Windows và khởi động n8n cách ly trước import ở máy mới | GitHub Actions | EBUSY và No active encryption key found | Ubuntu, Windows và Chrome đạt. Cài mới đã nhập xong, còn lỗi publish WF-W vì WF-B chưa bật | Chờ quyết định kích hoạt WF-B trên máy mới |
| 24/12/2026 | Codex | B4 | Q6, ghi bù, danh mục, đóng hạn mức, nhật ký | 26 bộ cục bộ đạt | Chưa thử VM | Chưa triển khai | Kiểm tra hai nhánh mở |
| 24/12/2026 | Codex | B2–B4 | Ghi quyết định và xây bản thử cục bộ | 25 bộ đạt, Chromium kiểm trần 2 lượt, Compose kiểm 2 cấu hình | Chờ thử tích hợp | Chưa triển khai | Chốt nhánh còn mở |
| 24/12/2026 | Codex | B1 | Đối chiếu 18 workflow, lịch sử và mô phỏng xung đột | Node.js 22.24.0 đạt 22/22 bộ, TEST-DS06 khớp 26 dòng | P0 và P1 | Chưa sửa theo yêu cầu | B2 |

### Chưa triển khai và cần theo dõi

- 25/12/2026 (nhánh `main`, đã triển khai `2.1.11` lên VM & 15 workflow n8n live):
  - VM thật đã lên `2.1.11` (`TTQT_NOI_BO=1`, `docker-compose.override.yml`), `POST http://web:8091/lan` từ container `n8n` trả `200 {"lan":1}`, và người dùng đã gắn xong `~/n8n/docker-compose.override.yml` để nối `ttqt_default` bền vững.
  - Đã đồng bộ & nghiệm thu tuần tự 5 nhóm (15/15 workflow thay đổi, exec `18666`–`18687`; `WF-C2`/`WF-C3`/`WF-U` giữ nguyên; `WF-L`/`WF-X`/`WF-LT` giữ tắt `active=false`), hậu kiểm `active=15, inactive=3`, 0 lỗi sản xuất mới. `WF-W` giữ ID live `7k1l66pdIa0jvFPP` và `Kiem_Khoa` thật (chỉ patch `So_Truoc_Ghi`).
  - Người dùng đã tự tạo thư mục `Luu_Tru` (`11zghKz9F7lGA98wOniy3-f-hRM_B3IHG` trong `1mSb2XN_yZgkYMH6pITgRE9znblOSLk8S`) và 2 bảng `DANH_MUC_LUU_TRU_ID` = `1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU` (`Danh_Muc_Luu_Tru`, tab `Danh_Muc`), `RUN_LOG_2026_ID` = `1xzPsmEpLq_p1sdMzS8h4ksEyLTb09GBaT6Sv3M2IzDc` (`Run_Log_2026`, tab `Run_Log`), `RUN_LOG_GIU_NGAY` = `90` vào `Config_He_Thong` của `TTQT_BoNho`; `WF-LT` giữ tắt sẵn sàng khi muốn bật/chạy thử.
  - Còn mở: (1) chạy thử 1 hồ sơ `TEST-…` end-to-end trên giao diện `2.1.11` + n8n live (để người dùng tự chạy sau, B7–B9 / B11), (2) B8 tối ưu sau đo đạc.


- Bản thử 2.1.1 đã nối danh mục, đóng hạn mức và ghi bù. WF-LT sao lưu nhật ký cũ theo năm. WF-E giới hạn thời gian quét Run_Log. Chưa chạy trên dữ liệu thật.
- Q7 đã áp dụng trong kho. Chưa duyệt xóa Run_Log. Q8 đã áp dụng cho R09. Q9 đã áp dụng. Q10 đã áp dụng cho PL01.
- Không dùng bản thử để ghi hồ sơ thật. Cần kiểm soát lâu dài việc chạy trùng khi chờ quota, phân phối theo RPM/TPM/RPD, kiểm tra sau ghi Sheets và đồng bộ các máy. Chưa đo hiệu năng hoặc tối ưu chi phí thực tế.
- Không tự ghép mọi khác biệt hạ tầng, không chạy bù 14 lượt cũ. B5–B9 và thử tích hợp n8n vẫn còn mở.
