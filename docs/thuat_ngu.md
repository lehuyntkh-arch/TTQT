# Thuật ngữ và chú giải mã

Tra nghĩa các từ, tên tab, mã trạng thái, mã cờ và thông điệp chữ hoa không dấu mà hệ thống ghi. Các mã và thông điệp dưới đây là dữ liệu hệ thống dùng để so khớp (WF-C, WF-E đọc lại), nên giữ nguyên chữ gốc; trang này chỉ giải thích. Cách chạy hồ sơ: [Bắt đầu ở đây](bat_dau.md), [Hướng dẫn vận hành](huong_dan_van_hanh.md).

Đối chiếu với code ngày 21/12/2026. Thêm mã mới thì thêm dòng ở đây.

## Từ chung

| Từ | Nghĩa |
| --- | --- |
| Mã hồ sơ (`dossier_id`) | Mã ngắn không dấu chuyên viên đặt cho một hồ sơ, dùng chung mọi bước; `TEST-…` chỉ để chạy thử |
| TTQT_BoNho | Bảng tính Google Sheets chứa mọi dữ liệu hệ thống đọc, ghi (mỗi loại một tab) |
| Ho_So | Thư mục Drive chứa bộ hồ sơ đang làm; Ho_So/Ket_Qua chứa file xuất |
| Workflow WF-…, SW-… | Một quy trình trên n8n. WF- là quy trình chuyên viên chạy hoặc chạy tự động; SW- là quy trình con do quy trình khác gọi |
| Form | Trang nhập mã hồ sơ của một workflow. Workflow đã publish có đường link cố định |
| Publish | Bật workflow chạy thật trên n8n: form có đường link cố định, lịch tự chạy |
| Luồng xuất 3 bước | Phụ lục (WF-C1) → báo cáo theo phụ lục đã sửa (WF-C2) → dự thảo quyết định theo báo cáo đã sửa (WF-C3) |
| Phụ lục hoàn chỉnh, báo cáo hoàn chỉnh | File chuyên viên đã sửa xong, lưu ngoài thư mục xuất; là căn cứ cho bước sau |
| Dấu hồ sơ | Thuộc tính ẩn TTQT_ma_ho_so trong file xuất; hệ thống nhận file theo dấu này, không theo tên file |
| Thư mục "Hoàn chỉnh" | Thư mục chuyên viên tạo trên Drive; bỏ file hoàn chỉnh vào thì WF-H tự gọi WF-C2 hoặc WF-C3 |
| Sheet Thong_Tin_Chung | Sheet nội bộ trong phụ lục: phần A thông tin dự án, phần B từng đoạn báo cáo; chuyên viên sửa cột E |
| ĐỐI CHIẾU SỐ LIỆU | Danh sách tô vàng cuối báo cáo, dự thảo quyết định: số lệch giữa phụ lục, báo cáo, quyết định; xử lý xong thì xóa |
| Sheet AI_Sua | Danh sách chỗ AI (SW-KT) sửa chữ trong phụ lục; với Word danh sách nằm cuối văn bản |
| Khung tham chiếu | Dàn ý chuẩn AI tóm từ bộ hồ sơ mẫu (thư mục Ho_So_Mau), dùng khi AI rà file xuất |
| ref_id | Mã một file: tiền tố nhóm (PL pháp lý, HD hợp đồng, CP chi phí, KB kho bạc, KT kiểm toán, KH kế hoạch, KL khối lượng) + 6 ký tự cuối mã file Drive |
| Khóa Gemini miễn phí, trả phí | Hệ thống gọi AI bằng khóa miễn phí trước; lỗi hoặc hết hạn mức mới dùng khóa trả phí |
| Mẫu 01–08/QTDA | Mẫu biểu quyết toán theo Thông tư 73/2026/TT-BTC; Mẫu 04 là bảng chi phí đề nghị quyết toán |
| Biên bản KLHT | Biên bản nghiệm thu khối lượng hoàn thành (SW-NT bóc biên bản cuối) |

## Tab chuyên viên đọc, sửa trong TTQT_BoNho

| Tab | Chứa gì | Chuyên viên |
| --- | --- | --- |
| Thong_Tin_Du_An | Thông tin dự án hệ thống tổng hợp (tên, chủ đầu tư, nhóm, QĐ phê duyệt…) | Sửa ô trống, ô sai; ô đã sửa được giữ |
| Raw_Chi_Phi_CDT | Bảng chi phí chủ đầu tư đề nghị và số thẩm tra | Sửa ô trắng (I, J, K, L, M, O); ô xám hệ thống ghi |
| Findings | Phát hiện đối chiếu (mỗi dòng một phát hiện) | Đặt `status`, ghi `y_kien_cv` |
| Review_Flags | Cờ file, dữ liệu cần xem tay | Đọc, xử lý tay |
| Run_Log | Nhật ký mỗi lần chạy | Chỉ đọc |
| Locked_Numbers | Số tổng đã khóa sau WF-B, WF-C dùng để soạn | Chỉ đọc |
| Xuat_Tu_Dong | Trạng thái WF-R tự xuất phụ lục | Chỉ đọc |
| Loi_Van_Hanh | Lỗi WF-E gom lại cho trợ lý AI xử lý | Không sửa tay |

## Cột `status` ở Findings

| Giá trị | Nghĩa |
| --- | --- |
| Mới | Chưa ai xem. Còn dòng Mới thì WF-C dừng, WF-R chưa tự xuất phụ lục |
| Chấp nhận | Đồng ý phát hiện, đưa vào báo cáo theo hệ thống soạn |
| Bỏ qua | Bác phát hiện, không đưa vào báo cáo (WF-E đếm để xem quy tắc có báo sai nhiều không) |
| Ý kiến riêng | Tự đặt khi ghi ô `y_kien_cv`; AI (WF-R) rà, áp số, soạn đoạn báo cáo |

Mức `severity`: Cao (đọc trước), Trung bình, Thấp. Mã quy tắc R_CHK, R01–R16: bảng ở [Hướng dẫn vận hành](huong_dan_van_hanh.md), mục Bước 2.

## Cột `trang_thai` ở Run_Log

| Mã | Nghĩa | Cần làm |
| --- | --- | --- |
| xong, ok | Chạy xong | Không |
| dung | WF-0 dừng tự chạy đợt tiếp (đã chạy đủ số đợt, hoặc một đợt không đọc thêm được file nào) | Xem ghi_chu; thường chờ rồi chạy lại WF-0 |
| loi | Lỗi, bước đó không ra kết quả | Xem ghi_chu; WF-E tự gom |
| co_loi | Chạy xong nhưng một phần lỗi | Xem ghi_chu |
| can_xem | Cần người xem (ví dụ file trong thư mục Hoàn chỉnh không mang dấu hồ sơ) | Làm theo ghi_chu |
| loi_gemini và các mã loi_… khác | AI lỗi, quá tải hoặc hết hạn mức | Chờ 10–15 phút, chạy lại |
| khong_co_mau | SW-KM không thấy bộ hồ sơ mẫu cho nhóm đó | Chép bộ mẫu vào Ho_So_Mau (không bắt buộc) |

Cột `ghi_chu` có chữ "khoa tra_phi", "tra_phi vao" hoặc "khoa mien phi:" nghĩa là khóa Gemini miễn phí lỗi, hệ thống đã tự chuyển sang khóa trả phí: không cần làm gì. WF-C ghi "cho_trong: &lt;file&gt;: CBS n, DT n, CKT n" là số nhãn [CẦN BỔ SUNG], [ĐIỀN TAY], [CẦN KIỂM TRA] còn trong file. Cột `token_vao`, `token_ra`: lượng chữ gửi và nhận của AI (để tính chi phí).

## Mã cờ `loai_co` ở Review_Flags

Cột `trang_thai` của cờ: `mo` là chưa xử lý.

| Mã | Nghĩa |
| --- | --- |
| FILE_LON | File trên 40 MB, chỉ xem trang đầu. Mức Cao: cần đọc tay; mức Thấp: file không cần cho quyết toán |
| FILE_LON_TRANG_DAU | File lớn đã đọc N trang đầu (Config TRANG_DAU_FILE_LON) |
| MANUAL | Hết các vòng vẫn chưa đọc được file (mức Cao) |
| MISSING_FIELD | Một ô đọc không rõ |
| SUM_MISMATCH | Các dòng cộng lại không bằng dòng tổng |
| KHONG_CO_DONG_TONG | Không thấy dòng tổng để kiểm |
| RISK_HINT | AI lưu ý rủi ro trong văn bản |
| KHONG_PHAN_LOAI | Không xếp được văn bản vào nhóm hồ sơ |
| KHONG_DOC_DUOC | File không đọc được |
| KHONG_CO_BANG_CHI_PHI | File Excel không có bảng chi phí |
| KL_CAT | Bảng khối lượng hợp đồng, phụ lục bị cắt, đã đọc lại theo cửa sổ trang |
| NT_KHONG_THAY | Không tìm thấy biên bản nghiệm thu KLHT (mức Cao) |
| NT_KHONG_BANG | Biên bản đã chọn không kèm bảng khối lượng |
| NT_IT_DONG | Đọc được ít trang bảng hơn dự kiến |
| NT_BOC_LOI | Tìm thấy biên bản nhưng chưa bóc được bảng, hoặc bóc thiếu |
| NT_TIM_LOI | Chưa phân loại hết trang khi tìm biên bản: chạy lại WF-0 |
| GHI_CHU | Ghi chú (kể cả số lũy kế nghiệm thu lệch); WF-E không tính là lỗi |
| CAP_NHAT | Từ WF-U: dòng chi phí cũ có số nhập tay mà bảng mới không có, hoặc số chủ đầu tư đã đổi; WF-E không tính là lỗi |
| TTC | Liên quan sheet Thong_Tin_Chung; WF-E không tính là lỗi |

## Thông điệp chữ hoa không dấu

Ghi ở Run_Log, Review_Flags hoặc Findings (chủ yếu từ WF-0). Viết không dấu vì là dữ liệu so khớp; đừng sửa chữ gốc.

| Thông điệp | Nghĩa |
| --- | --- |
| CHUA BOC TACH DUOC … sau 3 vong | Còn file AI chưa đọc được sau 3 vòng: chờ, chạy lại WF-0 cùng mã |
| DUNG TU DONG sau dot … | WF-0 dừng tự chạy đợt tiếp (xem mã `dung` ở trên) |
| CHI LIET KE, KHONG DOC | Chứng từ thanh toán, hồ sơ đấu thầu… chỉ liệt kê, không gửi AI đọc (tiết kiệm lượt đọc) |
| DA TU CHUYEN DINH DANG | Hệ thống đã tự chuyển file .xls/.doc sang định dạng mới; file gốc cất ở Ho_So/_Ban_Goc_Cu |
| KHONG TU CHUYEN DUOC | Không tự chuyển được file .xls/.doc: mở và lưu lại thành .xlsx, .docx bằng tay |
| DON VI NGHIN DONG | Văn bản ghi giá gói thầu theo nghìn đồng; hệ thống đã nhân 1.000 ra đồng, chuyên viên kiểm lại |
| BAO CAO KIEM TOAN … KHONG TU KHOP | Số trong báo cáo kiểm toán độc lập tự mâu thuẫn (dòng con không khớp tổng…) |
| CHUA CO TO TRINH/BAO CAO THAM DINH nhom … | Hồ sơ thiếu tờ trình hoặc báo cáo thẩm định của nhóm đó |
| THIEU HO SO NHOM … | Không có bản gốc văn bản nào của một nhóm trong 10 nhóm hồ sơ (có thể chỉ có dẫn chiếu) |
| THIEU FILE KHLCNT | Thiếu file kế hoạch lựa chọn nhà thầu |
| KHLCNT CHUA BOC DUOC DANH SACH GOI | Có file KHLCNT nhưng chưa đọc được danh sách gói thầu |
| CHUA DOI CHIEU KHLCNT | Không có hoặc chưa đọc được QĐ phê duyệt KHLCNT; tên gói thầu ở Phụ lục 01 tạm lấy theo Mẫu 02/QTDA |
| GOI KHONG CO TRONG KHLCNT | Gói thầu có hợp đồng nhưng không có trong KHLCNT |
| GIA TRUNG THAU KHAC GIA HOP DONG DAU TIEN | Giá trúng thầu khác giá hợp đồng ký đầu tiên |
| NGAY HOAN THANH KHONG DUNG DUOC | Ngày nghiệm thu đọc được không chắc hoặc trước ngày khởi công nên không dùng làm ngày hoàn thành: kiểm Thong_Tin_Du_An |
| SO VAN BAN GHI KHAC NHAU | Hai nơi ghi số khác nhau, có thể là cùng một văn bản: kiểm số hiệu |
| TRUNG SO KHAC VAN BAN | Hai văn bản trùng số nhưng trích yếu khác; giữ cả hai, kiểm số hiệu |
| DAN CHIEU MAU THUAN | Các nơi dẫn chiếu cùng loại văn bản, cùng ngày nhưng ghi số khác nhau |
| DANH MUC VAN BAN QUA DAI | Danh mục văn bản quá dài, đã bỏ các văn bản chỉ có dẫn chiếu; bổ sung tay Phụ lục 01 nếu cần |
| VAN BAN KHAC DU AN (khong dung de tong hop) | Văn bản của dự án khác nộp nhầm; hệ thống không dùng (mức Cao): đề nghị chủ đầu tư nộp lại |

## Cột `trang_thai` ở Loi_Van_Hanh (WF-E)

| Mã | Nghĩa |
| --- | --- |
| moi | Lỗi mới gom, chưa xử lý |
| dang_phan_tich | Trợ lý AI đang phân tích (lệnh /xu-ly-loi) |
| can_nguoi_quyet | Cần người dùng quyết |
| da_sua | Đã sửa; tái phát thì mở lại |
| khong_sua | Quyết định không sửa |
| tu_xu_ly | Hệ thống tự xử lý được (ví dụ đã chuyển khóa trả phí), chỉ để đếm |

Cột `nguon` (lỗi đến từ đâu): he_thong (workflow dừng), chuyen_vien (form báo lỗi), run_log, review_flag, xuat_tu_dong, cv_bac (Findings Bỏ qua), tu_xu_ly.
