# Mục lục hàm các node lớn (TỰ SINH: `npm run ban-do`, không sửa tay)

Node code > 40 KB. Tìm hàm ở đây rồi đọc đúng khoảng dòng (Read offset/limit), không đọc cả file. Số dòng là của `nodes/<WF>/<Node>.js`; hàm con chỉ liệt kê cho hàm dài > 80 dòng. Chú thích lấy từ dòng `//` ngay trên hàm: viết chú thích một câu khi thêm hàm.

## WF-0/Tong_Hop_Thong_Tin.js (1292 dòng)

- 5 `docRows`
- 6 `has`
- 16 `xaCua`: Văn bản ghi địa danh (xã/phường) khác với dự án (CĐT nộp nhầm văn bản của dự án khác): không dùng để tổng hợp, cảnh báo chuyên viên
- 49 `ngay`
- 50 `theoNgay`
- 51 `loaiVB`
- 53 `laLCNT`: QĐ chỉ định thầu, kết quả/kế hoạch lựa chọn nhà thầu không phải QĐ phê duyệt dự án
- 54 `laDC`
- 56 `laQD`: QĐ phê duyệt/điều chỉnh dự án: phải là quyết định (số có QĐ), không tính báo cáo NCKT, báo cáo thẩm định, QĐ duyệt nhiệm vụ khảo sát/chuẩn …
- 71 `vb`
- 76 `dat`
- 127 `ngayDu`: Hoàn thành: biên bản nghiệm thu hoàn thành đưa vào sử dụng; không có thì nghiệm thu hoàn thành kỹ thuật/hạng mục (cần kiểm tra)
- 128 `ntLoai`
- 129 `ntDs`
- 146–149 `htHopLe`

**192 Giá trúng thầu và số đã thanh toán theo từng dòng chi phí (Phụ lục 02 cột 4 và cột 9)**

- 195 `boDau`: Giá trúng thầu (cột 4, quy tắc ngày 12/12/2026 thay quy tắc ngày 02/12/2026): giá theo QĐ KQLCNT/chỉ định thầu (không có QĐ thì giá hợp đồn…
- 199–207 `tuGoc`
- 211 `tu`: Chỉ bỏ khi tên lặp lại tên dự án (từ 4 từ trùng trở lên): "Thi công xây dựng" (Mẫu 07) giữ chữ "xây dựng" để ghép với "Xây dựng và thiết bị…
- 212 `lapTenDA`
- 214 `tu2`: So hai tên: chỉ bỏ từ của tên dự án ở CẢ HAI bên khi một bên lặp lại tên dự án; không thì giữ nguyên cả hai
- 217 `viec`
- 227–236 `giaiDoan`
- 237 `doiTuong`
- 238–255 `tinhChat`
- 257 `cungGD`: hai giai đoạn được coi là một: thiết kế bản vẽ thi công và dự toán; khảo sát phục vụ chủ trương hoặc tiền khả thi; khảo sát phục vụ KTKT ho…
- 258–269 `hopTC`
- 270–279 `giong`
- 281 `giongDX`: Giống theo hai chiều (Dice): dùng để chọn dòng/gói giống nhất
- 283 `soGoi`: Số gói chỉ tính khi tên BẮT ĐẦU bằng "Gói (thầu) số N" (tránh "... đánh giá HSDT gói thầu số 01")
- 284–292 `catOf`
- 293 `khoaDong`
- 297–859 khối `if (cpDoc)`
  - 299 `laTong`
  - 304 `chia`
  - 313 `chiaGoi`: Gói thi công gộp xây dựng và thiết bị (hai khoản mục riêng của TMĐT): chia theo cơ cấu giá hợp đồng nếu hợp đồng/phụ lụ…
  - 320 `soNhac`: Số gói được nhắc trong tên ("... gói thầu số 5, ... gói thầu số 9", "gói thầu số 8")
  - 321 `timDong`
  - 364 `maGoi`: Mã gói giữ cả chữ và số (XL01, TV05, PTV1) để không gộp nhầm các gói cùng số; gói chỉ có số thì mã N<số>
  - 371 `soCuaMa`
  - 373 `tenSach`: Tên gói bỏ tiền tố "Gói thầu XX:", phần trong ngoặc kép và phần nhắc gói khác ("Giám sát gói thầu XL01 ...")
  - 374 `khoanPhuHop`
  - 377 `khacViec`: Cùng mã gói nhưng tên khác hẳn thì là gói khác (KHLCNT có thể đánh số gói dịch vụ trùng số gói chính); gói chưa có tên …
  - 378 `timGoi`
  - 384 `soNhacG`
  - 402 `coCau`
  - 403 `chuanSo`
  - 407 `khoaSo`: Gói thi công gộp mà hợp đồng không ghi tách cơ cấu giá (người dùng chốt 08/12/2026): phần thiết bị = tổng các dòng thuộ…
  - 408 `cungSo`
  - 409 `boDauKD`
  - 410 `khoaTen`
  - 411 `laMucLon`
  - 412 `ccBang`
  - 469 `ccGoi`
  - 472 `laFileHD`: Cùng một hợp đồng có thể nằm ở nhiều file (bản hợp đồng, thông báo tiến độ, bản sao): gộp theo số hợp đồng, không cộng …
  - 630 `ngKT`

**860 Danh mục văn bản của dự án (cho Phụ lục 01 và kiểm tra thiếu hồ sơ)**

- 864 `chuanSoVB`: Nguồn theo thứ tự ưu tiên: file gốc trong hồ sơ > văn bản được dẫn chiếu trong văn bản khác > Mẫu 02/QTDA do CĐT kê khai. Người ký, chức vụ…
- 866–871 `khopSo`: Hai số là một khi giống hệt, hoặc cùng độ dài và chỉ khác ở chỗ một bên có ký tự lạ ('?') đứng thay một chữ cái (5138ˆ/QĐ-CAT-PH10 = 5138A/…
- 872 `coKyLa`
- 874–881 `tachNgaySo`: Ô số hiệu ghi kèm ngày ("5138A/QĐ-CAT-PH10 ngày 18/7/2024"): tách ngày ra để so cả số lẫn ngày (ngày ghi trong ô số hiệu là ngày người lập …
- 886–894 `tuongDongTY`
- 896–899 `cungVB`: Hai FILE GỐC khác nhau cùng số: cùng loại mà trích yếu không tương đồng trên 80% (so theo chữ) là hai văn bản (vd hai QĐ chỉ định thầu hai …
- 901 `laVBQP`: Văn bản quy phạm (luật, nghị định, thông tư, quyết định quy phạm của UBND) không đưa vào danh mục văn bản của dự án
- 902 `loaiTheoTen`
- 905 `khongVaoDM`: Hồ sơ năng lực, chứng chỉ, quyết định phân công/bổ nhiệm nhân sự của nhà thầu không thuộc danh mục văn bản pháp lý, hợp đồng (Phụ lục 01)
- 906–965 `themVB`

**1010 Hồ sơ cha (gói thầu) cho mục II Phụ lục 01 (người dùng chốt 01/12/2026)**

- 1017–1026 `maTrong`
- 1027–1033 `maGoiDM`
- 1035 `tenSachG`: bỏ tiền tố "Gói thầu XX:", dấu ngoặc kép và phần nhắc gói khác ("Giám sát gói thầu XL01 'Thi công ...'" -> "Giám sát")
- 1036 `soGiong`
- 1037–1047 `timGoiDM`
- 1048–1057 `themGoi`
- 1058 `ngayVB`
- 1064 `tenKH`
- 1083 `laCon`
- 1085 `so0`
- 1086 `duoi`
- 1087 `gan`
- 1089 `theoTen`

**1132 Cột Số tiền của Phụ lục 01 (người dùng chốt 01/12/2026)**

- 1137–1221 khối `(function ()`: QĐ/NQ phê duyệt chủ trương (báo cáo đề xuất chủ trương, báo cáo NCTKT), QĐ phê duyệt/điều chỉnh dự án (BCKTKT, BCNCKT): tổng mức đầu tư đượ…
  - 1139 `so`
  - 1140 `ghi`
  - 1141 `laQDNQ`
  - 1142 `loaiGia`
  - 1154 `tmdtCua`
  - 1158 `giaHD`
  - 1199 `hdCua`: Phụ lục hợp đồng: theo thứ tự thời gian trong từng hợp đồng, phụ lục không ghi giá sau điều chỉnh thì giữ giá liền trước
- 1239 `fmtVB`: Chủ trương, QĐ phê duyệt dự án khi hồ sơ không có file gốc: lấy theo dẫn chiếu (ghi rõ nguồn)
- 1240 `vbLoai`
- 1250 `nguonBo`: Khóa cũ ghi từ văn bản khác dự án, hoặc ngày hoàn thành từ biên bản nay bị loại: ghi đè/xóa

## WF-B/Chay_Quy_Tac.js (516 dòng)

- 2–5 `rows`
- 6 `num`
- 7 `z`
- 8 `sumK0`
- 9 `fmt`
- 18–46 `chonBangCP`: Raw_Chi_Phi_CDT có thể có nhiều bảng chi phí (Mẫu 04 Excel lập chung, Mẫu 04 trong PDF tờ trình, bảng chi phí gói/giai đoạn đọc nhầm): chỉ …
- 53 `isTong`
- 54 `isSum`
- 59 `khoaDong`
- 71 `goiCua`
- 76 `khoaKM`
- 83 `chiaTL`
- 119–125 `tyLePhi`
- 126 `laDongPhi`
- 133 `loaiTen`: Loại chi phí theo tên: nhóm "xây dựng và thiết bị", "xây lắp" là xây dựng, chỉ dòng có tên thiết bị mới tính là thiết bị (điểm d)
- 134 `loaiCP`
- 148–152 `add`
- 159 `sumK`
- 162 `vf`: Dòng chuyên viên chưa nhập số thẩm tra = chấp nhận số chủ đầu tư đề nghị (giống WF-C)
- 167–172 `sumHieuLuc`
- 201 `kDong`
- 344–348 `thang`
- 418–427 `laKyThuat`: Ghi chú kỹ thuật (không cần chuyên viên quyết): lệch ngày/giá trị giữa bản gốc và dẫn chiếu, ghi chú ghép giá gói thầu, thanh toán, tổng nh…
- 434–459 `hoi`
- 465 `datStatus`
- 495 `lk`

**Mã quy tắc → dòng gọi add()**

| Mã | Dòng |
| --- | --- |
| R01 | 184 |
| R02 | 185, 329 |
| R03 | 199 |
| R04 | 208, 209, 210, 212 |
| R05 | 187, 192, 332, 337, 338 |
| R06 | 228, 237 |
| R09 | 155, 156, 158, 163, 222, 253, 290, 292, 294, 300, 305, 309, 316, 318, 331, 333, 342 |
| R11 | 353, 359 |
| R12 | 244 |
| R14 | 288 |
| R15 | 415 |
| R16 | 376, 380, 381, 391, 399, 407, 410 |
| R_CHK | 178, 180 |

## WF-C/Dung_Phu_Luc.js (1254 dòng)

- 16 `crc32`
- 17–37 `zipStore`
- 38–53 `unzipStore`
- 55–72 `suaCu`

**73 Đọc lại sheet do Soan_File dựng**

- 75 `xun`: File mẫu lưu bằng công cụ khác ghi chữ dạng mã số ("&#7909;" = "ụ", "&#x1EE5;"): giải mã cả hai dạng (người dùng đưa mẫu 12/2026)
- 76 `colIdx`
- 77–95 `docSheet`
- 96–101 `docWb`

**102 Ghi xlsx đúng cấu trúc Excel**

- 103 `esc`
- 104 `colL`
- 105 `num`
- 106 `has`
- 107–126 `xsheet`
- 128–168 `xlsx`: Kiểu ô: 0 thường; 1 tiêu đề cột; 2 số có viền; 3 số đậm có viền; 4 chữ có viền; 5 tiêu đề lớn; 6 chữ đậm có viền; 7 chữ nền vàng (thiếu hồ …

**169 Tiện ích**

- 170 `boDau`
- 171 `chuanSo`
- 172 `ngayVN`
- 173 `tuKhoa`
- 174 `giong`
- 175 `H`
- 176 `T`
- 178 `D`: Ngày dạng YYYY-MM-DD ghi thành ngày thật của Excel, hiển thị dd/mm/yyyy (kiểu 12); không đọc được thì ghi chữ
- 179 `N`
- 184–206 `chuThuong`
- 208–213 `dauMoi`: Bỏ dấu kiểu cũ ở vần cuối từ (Hoà → Hòa, Thuỷ → Thủy) để tên cơ quan ghi một kiểu, gộp được trùng
- 216 `tachSo`
- 228–400 `pl01`: ================= Phụ lục 01: Văn bản pháp lý ================= Người dùng chốt 10/12/2026 (thay quy tắc ngày 28/11/2026 và 01/12/2026 về p…
  - 230 `ngayHL`
  - 231 `ngayChu`
  - 232 `laM02`
  - 243 `soDau`: Hợp đồng ghi số hơi khác nhau giữa Mẫu số 02/QTDA và bản gốc ("09/2024/HĐ-TTrBCNCKT" / "09/2024/HĐTV-TTrBCNCKT"): cùng …
  - 244 `namSo`
  - 245 `benNhan`
  - 246 `coBan`
  - 283 `tenVB`
  - 284 `ghiChu`
  - 285 `dong`
  - 290 `theoNgay`
  - 295 `la03`: Mẫu 12/2026 (người dùng chốt 12/12/2026 theo bộ Diên Sơn): phần I một danh sách đánh số 1, 2, 3… xếp theo ngày ban hành…
  - 296 `laCon`
  - 306 `tenVBI`: tên văn bản phần I: loại văn bản theo số hiệu + trích yếu ("Nghị quyết phê duyệt chủ trương…", "Quyết định phê duyệt…")
  - 315 `goiPB`
  - 316 `tGoi`
  - 317 `so0`
  - 318 `kyHieu`
  - 319 `dsKhoa`
  - 322 `diem`
  - 356 `loaiCon`
  - 357 `nhanCon`
  - 364 `tenGoi`
- 404–464 `dungBang02`: Dựng lại bảng Phụ lục 02: cột 3 (Tổng dự toán được duyệt) giữ số Mẫu 04/QTDA của chủ đầu tư do Soan_File ghi (người dùng chốt 08/12/2026, t…
- 467–512 `pl02`: ================= Phụ lục 02: Thẩm tra chi tiết (đọc lại từ Soan_File, chỉnh cột 4, 8, 9) =================
- 515–521 `timPBNhom`: Dòng nhóm không có dòng con (vd "Chi phí xây dựng"): tìm dòng phân bổ cấp 1 (khóa bắt đầu "\|") cùng khoản mục: trùng tên trước, rồi chứa t…
- 527–569 `pl02Mau`: ================= Phụ lục 02 theo mẫu 12/2026 (9 cột, người dùng chốt 12/12/2026 theo bộ Diên Sơn) ================= Cột: STT \| Nội dung c…
- 572–592 `ntTaiSan`: Khối lượng nghiệm thu từng dòng (tab Nghiem_Thu do WF-0 dựng): mỗi hợp đồng, biên bản cuối có cột lũy kế thì lấy lũy kế, không thì cộng kỳ …
- 595–747 `pl03`: ================= Phụ lục 03, 01b, 01c: phân bổ giá trị tài sản =================
  - 620 `chia`
  - 644 `giongTS`
  - 731 `o`
  - 741 `tien`
- 753–819 `congNo`: ================= Phụ lục Công nợ (cột 10 Phụ lục 02 từng dòng: phải trả (+), phải thu (-)) ================= Đơn vị (người dùng chốt 10/12…
- 824 `xmlTxt`: ================= Điền vào file mẫu phụ lục Excel của Phòng (người dùng chốt 09/12/2026) ================= Giữ nguyên tiêu đề, cột, định dạ…
- 825 `tachKhoi`
- 826 `thuocTinh`
- 827–831 `datTT`
- 832 `colN`

**833 styles.xml: nhân bản kiểu ô theo kiểu của ô mẫu, đổi đậm/nghiêng/định dạng số/canh lề/màu nền**

- 834–840 `Kieu`
- 893–902 `kieuNghia`: kiểu nghĩa của bảng dựng sẵn (0..12) → thay đổi trên kiểu ô mẫu

**903 đọc sheet mẫu**

- 904–920 `docMau`
- 921–931 `loaiSheet`
- 932 `laSTT`
- 933 `laDongSo`

**934 tính công thức (SUM, ROUND, ABS, MAX, MIN, + - * /) để có giá trị khi dán sang Word**

- 935–976 `tinhCT`
- 978–980 `doiCT`: dời tham chiếu ô trong công thức: hàng theo dh (chỉ hàng >= tu), cột theo dc
- 981–986 `oXml`
- 990–996 `suaDau`: Ghi số liệu của một bảng đã dựng (sh: {rows, merge, ghiChu}) vào một sheet mẫu Chữ ở phần đầu sheet mẫu: tên dự án; ngày chờ điền "…/…/20…"…
- 997–1088 `dienSheet`
  - 1014 `gocCot`
- 1093–1124 `ganDauHoSo`: sheet không có trong mẫu (Phát hiện nội bộ; 01b, 01c của bộ mẫu không có): ghi theo kiểu nghĩa trên kiểu mặc định của mẫu Dấu hồ sơ ẩn tron…
- 1125–1139 `sheetMoi`
- 1141–1198 `vaoMau`: files: các phần của file mẫu (unzipStore); bang: { VB, TT, PB, CN, NH, CP } đã dựng; them: sheet thêm cuối
- 1205 `rowsOf`

## WF-C/Soan_File.js (2105 dòng)


**1 Giải nén ZIP thuần JS (inflate theo RFC1951) và đóng gói lại kiểu store**

- 2–71 `inflateRaw`
- 72–87 `unzip`
- 90 `crc32`
- 91–111 `zipStore`

**112 Thao tác document.xml: tách khối cấp cao, đọc/ghi đoạn, ô bảng**

- 113 `xesc`
- 114 `xunesc`
- 115–124 `findClose`
- 125–136 `splitBlocks`
- 137 `pText`
- 138 `pPr`
- 139 `runs`
- 140 `rPrOf`
- 141–145 `mkRun`
- 146 `pOpen`
- 147–156 `setPText`
- 157–162 `appendPText`
- 163 `tblRows`
- 164 `rowCells`
- 165 `cellText`
- 166–178 `setCell`
- 179 `batTat`
- 181–187 `nhanDam`: Dòng có nhãn in đậm (không nghiêng) như "Tổng số", "1 Vốn đầu tư công": số tiền cũng in đậm
- 189–194 `haiDong`: Tên dự án dài ở phần tiêu đề: tách 2 dòng cân đối tại khoảng trắng gần giữa
- 195 `lienTu`
- 196–201 `setPTwo`
- 202 `ngayVN`
- 203 `cham`
- 209–231 `chuThuong`
- 233–238 `dauMoi`: Bỏ dấu kiểu cũ ở vần cuối từ (Hoà → Hòa, Thuỷ → Thủy) để tên cơ quan ghi một kiểu, gộp được trùng
- 244–249 `thuongHoaTen`
- 251 `tenKhoanNo`: Tên khoản nợ ở mục 6.1: "Thanh toán chi phí <tên viết thường> …"
- 253 `tachSo`: Số văn bản ghi kèm ngày ("308/QĐ-UBND ngày 10/02/2025", hay gặp ở Mẫu số 02/QTDA): tách riêng số và ngày
- 255–259 `diaDiemNay`: Địa điểm còn ghi đơn vị hành chính cấp huyện (huyện, thị xã, thành phố thuộc tỉnh): thêm "(nay là …)" để chuyên viên ghi tên sau sắp xếp
- 261 `thuTruong`
- 262 `joinBlocks`
- 263 `esc`
- 264 `colL`
- 265 `xsheet`
- 281 `xlsx`
- 310 `num`
- 311 `has`
- 312 `fmt`
- 313 `fmtDate`
- 315–322 `ba3`
- 323–331 `bangChu`

**332 Phân 7 khoản chi phí theo mẫu Sở**

- 335–348 `catOf`
- 349–374 `tinhKhoan`

**375 Mẫu Word thống nhất của Phòng (12/2026): chỗ chờ điền ghi [..], ………, (hoặc ...), hướng dẫn trong ngoặc vuông.**

- 377 `thayTrongRun`: Đưa về dạng mẫu cũ (nhãn trống, "Cán bộ thẩm tra tự nhận xét.", "Ví dụ:") để phần điền phía sau dùng chung; mẫu cũ (có "VD:", "Ví dụ:") giữ…
- 378–459 `chuanHoaMau`
  - 384 `boNgoac`
  - 386 `laCho`: phần sau nhãn chỉ là chỗ chờ điền (không có dữ liệu thật): có […]/[..] hoặc "(hoặc ...)", bỏ đi thì không còn chữ
  - 393 `thay`
  - 402 `push`

**460 Điền một văn bản mẫu**

- 461–653 `dienMau`
  - 468 `giaTri`
  - 503 `gtTien`

**654 Mẫu Word 12/2026 của Phòng (chỗ chờ điền trong ngoặc vuông, chữ đỏ; ba trường hợp mục II): điền từng đoạn theo lối báo cáo,**

- 657 `la1212`: quyết định đã ban hành (người dùng chốt 12/12/2026, E1–E6): tìm đoạn theo phần đầu đoạn, viết lại cả đoạn, bỏ ngoặc vuông và câu hướng dẫn;…
- 658–1011 `dien1212`
  - 663 `bo`
  - 668 `gt`
  - 669 `ngay`
  - 670 `hoa`
  - 671 `thuong`
  - 680 `tm`: số tiền theo nhãn đứng trước chỗ chờ điền; mục I theo cơ cấu tổng mức đầu tư (cột TMĐT Mẫu 04/QTDA, thiếu thì dự toán)
  - 690 `giaTri`
  - 691 `dienTien`
  - 702 `thayChung`
  - 712 `ghi`: ghi lại cả đoạn; nhãn đầu đoạn in đậm (vd "* Nhận xét:", "Điều 4.") giữ đậm, phần sau chữ thường
  - 720 `luuDoan`
  - 722 `theoPL`: WF-C2 (che_do bao_cao): đoạn lấy theo cột E sheet Thong_Tin_Chung của phụ lục hoàn chỉnh (S._thay); ô trống = bỏ đoạn; …
  - 727 `P`
  - 728 `PN`
  - 741 `vbT`
  - 742 `cqT`
  - 769 `nx23`
  - 790 `nx3`
  - 797 `tenCP`
  - 823 `dsNo`: công nợ từng khoản (E5): "* Thanh toán chi phí … cho … với số tiền: …", Sở Tài chính cuối
  - 833 `soCot`
  - 834 `hauBang`
  - 851 `kyTen`
- 1012–1023 `gridCells`
- 1024–1034 `cotNghia`
- 1035–1039 `xoaCho`
- 1042–1069 `bangKT`: Bảng tổng hợp kết quả kiểm toán (mục II mẫu 12/2026, người dùng chốt 16/12/2026): cột tổng mức đầu tư, báo cáo quyết toán của chủ đầu tư (h…
- 1070–1198 `dienBang`
  - 1085 `giaTriDong`
  - 1089 `ghiDong`
  - 1101 `rebuild`
  - 1102 `stripRow`
  - 1105 `dongMau`: dòng mẫu: không phải dòng tổng, mọi ô số liệu trống hoặc chờ điền
- 1199–1202 `setLabel`

**1203 Dữ liệu chung cho các văn bản**

- 1204–1684 `chuanBi`
  - 1208 `L`
  - 1209 `sumD`
  - 1230 `S.ckt`
  - 1237 `S.vatTuChu`: Vật tư, thiết bị tồn đọng (người dùng chốt 14/12/2026): Mẫu 06/QTDA ghi "không có" hoặc 0 → "Không có"; có giá trị → số…
  - 1253 `S.loaiVon`
  - 1261 `S.G`
  - 1265 `khoaR`
  - 1266 `soChuan`
  - 1267 `ngaySo`
  - 1269 `S.ngayVB`: ngày văn bản: bản gốc trong hồ sơ, rồi ngày ghi kèm số (Mẫu số 02/QTDA), rồi cột ngày
  - 1270 `S.timVB`
  - 1271 `soNgay`
  - 1273 `benB`: bên nhận thầu: cột cơ quan của hợp đồng ghi "A và/với B" (Mẫu số 02/QTDA) thì lấy B
  - 1276 `hdCua`
  - 1277 `S.nhaThau`
  - 1282 `S.hdNgay`
  - 1283 `S.hdMo`
  - 1284 `S.tenGoiThuong`
  - 1286 `so0`: phụ lục của hợp đồng: theo phan_bo_json (có giá trước, sau) và danh mục văn bản (số gốc, đuôi ký hiệu giống hợp đồng)
  - 1287 `duoi`
  - 1288 `S.phuLucHD`
  - 1302 `S.moTaPL`: "Phụ lục hợp đồng số …, ngày … (không điều chỉnh giá / điều chỉnh giá thành …)"
  - 1314 `tuTen`: đơn vị nhận tiền của một dòng chi phí: theo hợp đồng của gói, hợp đồng cùng tên trong danh mục, rồi Mẫu số 07/QTDA
  - 1315 `giongTen`
  - 1316 `S.goiCuaDong`
  - 1317 `S.donViDong`
  - 1327 `tachQD`: Quyết định phê duyệt dự án: trích yếu đầy đủ, tự chọn "Dự án đầu tư xây dựng công trình" hay "Báo cáo kinh tế - kỹ thuậ…
  - 1336 `veViec`
  - 1343 `ganSo`
  - 1345 `S.noiDungKhac`: 10. Nội dung khác: hình thức quản lý dự án, các tổ chức tư vấn chính (theo hợp đồng)
  - 1359 `theoMa`
  - 1361 `tenKM`: Viết lại phát hiện của WF-B theo lối văn bản hành chính (bỏ tên khóa, tên tab, chữ không dấu)
  - 1362 `laKhacDA`
  - 1364 `S.vietLai`
  - 1394 `dongFl`
  - 1430 `laMaKyThuat`: Phát hiện ghi bằng mã kỹ thuật không dấu (GOI KHONG CO TRONG KHLCNT, THIEU HO SO NHOM …): chỉ đưa vào sheet Phát hiện (…
  - 1434 `anCo`
  - 1436 `dsLoai`
  - 1437 `tenLoai`
  - 1438 `ganCQ`
  - 1441 `S.nx12`: 1.2: các gạch đầu dòng của mẫu, nêu cụ thể số, ngày văn bản (lối báo cáo đã ban hành)
  - 1481 `tmC`: khoản mục vượt cơ cấu tổng mức đầu tư (cột TMĐT, thiếu thì dự toán)
  - 1483 `S.vuotCoCau`: khoản mục quyết toán cao hơn cơ cấu tổng mức đầu tư (gộp thiết bị vào xây dựng khi chủ đầu tư quyết toán chung)
  - 1489 `S.sinhNhanXet`
  - 1515 `S.tinhPhi`
  - 1521 `tlText`
  - 1523 `soVoiDT`
  - 1524 `tenThuong`
  - 1527 `dongGoi`
  - 1528 `laXDTB`
  - 1529 `tong`
  - 1530 `ccCua`
  - 1532 `doanGoi`: một gói thầu: giá hợp đồng, phụ lục, giá trị đề nghị, căn cứ nghiệm thu/thanh lý, kết quả thẩm tra
  - 1542 `lechGoi`: một dòng gói trong khoản mục nhiều gói: chỉ nêu khi giá trị đề nghị khác giá hợp đồng
  - 1549 `S.nhanXetKhoan`
  - 1625 `S.nhanXet8`
  - 1644 `S.trachNhiem`: "- Về trách nhiệm của từng cấp …": ba dòng "+" (cấp quyết định đầu tư, chủ đầu tư, tư vấn và nhà thầu); kiến nghị chủ đ…
  - 1658 `S.gtKhoan`: Giá trúng thầu từng khoản mục (bảng 3.x): gói thi công xây dựng và lắp đặt thiết bị tách phần thiết bị theo cơ cấu giá …
  - 1672 `S.ndThanhToan`: Câu "thanh toán qua Kho bạc Nhà nước theo quy định tại …" ở nhận xét mục 2.3: chuyên viên chọn ở phát hiện R15 (ghi 254…

**1685 Phụ lục 01 từ danh mục văn bản của WF-0 (danh_muc_vb_json): I văn bản pháp lý theo thời gian, II hợp đồng theo gói thầu**

- 1686–1760 `pl01DanhMuc`

**1761 Phụ lục Excel theo bố cục mẫu Sở**

- 1762–1813 `phuLuc`

**1814 Phụ lục hoàn chỉnh (WF-C2, che_do 'bao_cao', luồng xuất 3 bước, người dùng chốt 17/12/2026)**

- 1818–1921 `docPhuLucHC`: Báo cáo lập CHỈ theo phụ lục chuyên viên đã hoàn chỉnh: từng đoạn lấy ở cột E "Dùng cho báo cáo" sheet Thong_Tin_Chung (ô trống = bỏ đoạn; …
  - 1820 `dx`: giải mã thực thể XML, kể cả dạng số &#7909; / &#x1EE5; (Excel, thư viện ghi chữ có dấu theo kiểu này)
  - 1822 `at`
  - 1823 `chu`
  - 1826 `cot`
  - 1843 `tenCot`: công thức chưa có kết quả lưu sẵn (file sửa bằng công cụ không tính lại): tính các dạng thường gặp (ô, vùng, + - * /, S…
  - 1844 `tinh`
  - 1863 `giaTri`
  - 1864 `dong`
  - 1869 `ten`
- 1923–1949 `apPhuLucHC`: Áp số phụ lục hoàn chỉnh vào dữ liệu chung (sau chuanBi): khoản mục, từng dòng chi phí (khớp tên), tổng, công nợ, tài sản. Trả lại số hệ th…
- 1951–1970 `doiChieuHC`: Đối chiếu số báo cáo với phụ lục hoàn chỉnh (code, không AI): số tổng của phụ lục phải có trong báo cáo; số hệ thống cũ (khác phụ lục) khôn…
- 1972–1978 `themGhiChuHC`: danh sách đối chiếu ở cuối văn bản (tô vàng, chuyên viên xóa trước khi trình)

**1979 Sheet Thong_Tin_Chung (nội bộ, luồng xuất 3 bước, người dùng chốt 17/12/2026)**

- 1987–2008 `thongTinChung`

**2009 Chạy**

- 2011–2014 `rows`
- 2023 `khoaDong`
- 2024 `laTongCP`
