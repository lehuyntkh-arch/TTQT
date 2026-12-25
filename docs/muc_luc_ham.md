# Mục lục hàm các node lớn (TỰ SINH: `npm run ban-do`, không sửa tay)

Node code > 40 KB. Tìm hàm ở đây rồi đọc đúng khoảng dòng (Read offset/limit), không đọc cả file. Số dòng là của `nodes/<WF>/<Node>.js`; hàm con chỉ liệt kê cho hàm dài > 80 dòng. Chú thích lấy từ dòng `//` ngay trên hàm: viết chú thích một câu khi thêm hàm.

## WF-0/Tong_Hop_Thong_Tin.js (1502 dòng)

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
- 297–903 khối `if (cpDoc)`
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
  - 403 `coCau`
  - 404 `chuanSo`
  - 408 `khoaSo`: Gói thi công gộp mà hợp đồng không ghi tách cơ cấu giá (người dùng chốt 08/12/2026): phần thiết bị = tổng các dòng thuộ…
  - 409 `cungSo`
  - 410 `boDauKD`
  - 411 `khoaTen`
  - 412 `laMucLon`
  - 413 `ccBang`
  - 470 `ccGoi`
  - 473 `laFileHD`: Cùng một hợp đồng có thể nằm ở nhiều file (bản hợp đồng, thông báo tiến độ, bản sao): gộp theo số hợp đồng, không cộng …
  - 639 `ngKT`

**904 Danh mục văn bản của dự án (cho Phụ lục 01 và kiểm tra thiếu hồ sơ)**

- 908 `chuanSoVB`: Nguồn theo thứ tự ưu tiên: file gốc trong hồ sơ > văn bản được dẫn chiếu trong văn bản khác > Mẫu 02/QTDA do CĐT kê khai. Người ký, chức vụ…
- 910–915 `khopSo`: Hai số là một khi giống hệt, hoặc cùng độ dài và chỉ khác ở chỗ một bên có ký tự lạ ('?') đứng thay một chữ cái (5138ˆ/QĐ-CAT-PH10 = 5138A/…
- 916 `coKyLa`
- 918 `khongGachVB`: Biến thể số hiệu (lệch dấu '/' ↔ '.' ↔ khoảng trắng, thiếu năm, chỉ có số đầu, gõ lệch 1–2 chữ ký hiệu) khi cùng ngày và cùng nhóm loại (23…
- 919 `khongNamVB`
- 920 `soDauVB`
- 921 `duoiChuVB`
- 922–933 `levVB`
- 934–952 `khopBienTheVB`
- 954–980 `chuanLoaiVB`: Chuẩn hóa tên loại văn bản về mã chuẩn khi AI sinh lệch hoặc xếp nhầm nhóm (23/12/2026)
- 982–988 `laSoNhapHD`: Số hợp đồng nháp chưa điền số (……/2023/HĐ-…, /2022/HĐTr-…) hoặc dẫn chiếu ghi nhầm tên gói ("Gói thầu số 05")
- 990–997 `tachNgaySo`: Ô số hiệu ghi kèm ngày ("5138A/QĐ-CAT-PH10 ngày 18/7/2024"): tách ngày ra để so cả số lẫn ngày (ngày ghi trong ô số hiệu là ngày người lập …
- 1002–1010 `tuongDongTY`
- 1013–1020 `cungVB`: Hai FILE GỐC khác nhau cùng số: cùng loại mà trích yếu không tương đồng trên 80% (so theo chữ) là hai văn bản (vd hai QĐ chỉ định thầu hai …
- 1022–1027 `laVBQP`: Văn bản quy phạm (luật, nghị định, thông tư, QĐ quy phạm, QĐ quy định chức năng nhiệm vụ cơ quan nhà nước) không đưa vào danh mục văn bản c…
- 1028 `loaiTheoTen`
- 1039–1042 `nguonPL`
- 1045 `khongVaoDM`: Hồ sơ năng lực, chứng chỉ, quyết định phân công/bổ nhiệm nhân sự, giấy ĐKKD, ủy quyền, thông báo đổi địa chỉ không thuộc danh mục văn bản p…
- 1046–1049 `khongVaoDMDanChieu`
- 1050–1052 `khacHDGoc`
- 1053–1127 `themVB`
- 1133–1136 `trichHDSo`

**1196 Hồ sơ cha (gói thầu) cho mục II Phụ lục 01 (người dùng chốt 01/12/2026)**

- 1203–1212 `maTrong`
- 1213–1219 `maGoiDM`
- 1221 `tenSachG`: bỏ tiền tố "Gói thầu XX:", dấu ngoặc kép và phần nhắc gói khác ("Giám sát gói thầu XL01 'Thi công ...'" -> "Giám sát")
- 1222 `soGiong`
- 1223–1233 `timGoiDM`
- 1234–1243 `themGoi`
- 1244 `ngayVB`
- 1250 `tenKH`
- 1269 `laCon`
- 1271 `so0`
- 1272 `soDau0`
- 1273 `duoi`
- 1274 `gan`
- 1276 `theoTen`

**1340 Cột Số tiền của Phụ lục 01 (người dùng chốt 01/12/2026)**

- 1345–1429 khối `(function ()`: QĐ/NQ phê duyệt chủ trương (báo cáo đề xuất chủ trương, báo cáo NCTKT), QĐ phê duyệt/điều chỉnh dự án (BCKTKT, BCNCKT): tổng mức đầu tư đượ…
  - 1347 `so`
  - 1348 `ghi`
  - 1349 `laQDNQ`
  - 1350 `loaiGia`
  - 1362 `tmdtCua`
  - 1366 `giaHD`
  - 1407 `hdCua`: Phụ lục hợp đồng: theo thứ tự thời gian trong từng hợp đồng, phụ lục không ghi giá sau điều chỉnh thì giữ giá liền trước
- 1449 `fmtVB`: Chủ trương, QĐ phê duyệt dự án khi hồ sơ không có file gốc: lấy theo dẫn chiếu (ghi rõ nguồn)
- 1450 `vbLoai`
- 1460 `nguonBo`: Khóa cũ ghi từ văn bản khác dự án, hoặc ngày hoàn thành từ biên bản nay bị loại: ghi đè/xóa

## WF-B/Chay_Quy_Tac.js (637 dòng)

- 2–5 `rows`
- 6 `num`
- 7 `z`
- 8 `sumK0`
- 9 `fmt`
- 18–113 `chonBangCP`: Raw_Chi_Phi_CDT có thể có nhiều bảng chi phí (Mẫu 04 Excel lập chung, Mẫu 04 trong PDF tờ trình, bảng chi phí gói/giai đoạn đọc nhầm): chỉ …
  - 19 `nSo`
  - 20 `laTong`
  - 37 `chuanTen`: Đối chiếu cả dòng con và các mã lặp, không bù trừ giữa các khoản.
- 125 `isTong`
- 126 `isSum`
- 131 `khoaDong`
- 143 `goiCua`
- 148 `khoaKM`
- 155 `chiaTL`
- 213–219 `tyLePhi`
- 220 `laDongPhi`
- 227 `loaiTen`: Loại chi phí theo tên: nhóm "xây dựng và thiết bị", "xây lắp" là xây dựng, chỉ dòng có tên thiết bị mới tính là thiết bị (điểm d)
- 228 `loaiCP`
- 242–246 `add`
- 253 `sumK`
- 256 `vf`: Dòng chuyên viên chưa nhập số thẩm tra = chấp nhận số chủ đầu tư đề nghị (giống WF-C)
- 261–266 `sumHieuLuc`
- 310 `kDong`
- 453–457 `thang`
- 527–536 `laKyThuat`: Ghi chú kỹ thuật (không cần chuyên viên quyết): lệch ngày/giá trị giữa bản gốc và dẫn chiếu, ghi chú ghép giá gói thầu, thanh toán, tổng nh…
- 543–568 `hoi`
- 574 `datStatus`
- 616 `lk`

**Mã quy tắc → dòng gọi add()**

| Mã | Dòng |
| --- | --- |
| R01 | 293 |
| R02 | 294, 438 |
| R03 | 308 |
| R04 | 317, 318, 319, 321 |
| R05 | 296, 301, 441, 446, 447 |
| R06 | 337, 346 |
| R09 | 249, 250, 252, 257, 331, 362, 399, 401, 403, 409, 414, 418, 425, 427, 440, 442, 451 |
| R11 | 462, 468 |
| R12 | 353 |
| R14 | 397 |
| R15 | 524 |
| R16 | 485, 489, 490, 500, 508, 516, 519 |
| R_CHK | 272, 274, 282, 287 |

## WF-C/Dung_Phu_Luc.js (1599 dòng)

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
- 223–740 `pl01`: ================= Phụ lục 01: Văn bản pháp lý ================= Quy tắc hiện hành (người dùng chốt 10/12/2026, 12/12/2026, cập nhật 23/12/2…
  - 225 `ngayHL`
  - 226 `ngayChu`
  - 227 `ngayMs`
  - 228 `lechNgay`
  - 229 `laM02`
  - 232 `chuanLoai`
  - 258 `laSoNhapHD`
  - 265 `laVBQPHoacRac`
  - 273 `khongGach`
  - 274 `khongNam`
  - 275 `soDau`
  - 276 `namSo`
  - 277 `duoiChu`
  - 278 `lev`
  - 299 `gocPL`: Gộp văn bản trùng số hiệu chuẩn hóa (Đ→D) và biên bản không số trùng (cùng loại, cùng ngày, cùng nội dung)
  - 300 `khacGoc`
  - 334 `tinhSoBo`: Tính ngày đại diện và loại đại diện sơ bộ cho từng nhóm để gộp biến thể số hiệu
  - 342 `benNhan`
  - 343 `coBan`
  - 344 `tuKyHieu`
  - 346 `gopVao`: Gộp biến thể số hiệu (cùng loại + cùng ngày: lệch dấu '/' ↔ '.', chỉ có số đầu, thiếu năm, gõ lệch 1-2 chữ ký hiệu; hợp…
  - 352 `uuHon`
  - 448 `tenVB`
  - 449 `ghiChu`
  - 450 `dong`
  - 461 `theoNgay`
  - 462 `la03`
  - 463 `laCon`
  - 465 `laVBMucI`: Mục I (người dùng chốt 23/12/2026): chỉ giữ kết quả phê duyệt/kết luận cuối cùng cấp dự án (chủ trương, dự án/BCKTKT, t…
  - 491 `tenVBI`: tên văn bản phần I: loại văn bản theo số hiệu + trích yếu ("Nghị quyết phê duyệt chủ trương…", "Quyết định phê duyệt…")
  - 500 `goiPB`
  - 504 `tGoi`
  - 505 `so0`
  - 506 `kyHieu`
  - 514 `trichHDSo`
  - 518 `dice`
  - 524 `soGoiTuChuoi`
  - 534 `soGoiChinh`
  - 538 `laTuVan`
  - 539 `laThiCong`
  - 540 `hopTinhChat`
  - 545 `vanBanText`
  - 550 `dsKhoa`
  - 554 `tatCaSoHD`
  - 560 `diem`
  - 627 `khuonPL`: Vòng 2 cho phụ lục chỉ có dẫn chiếu thiếu trích yếu (vd 01C/PLHĐ): kế thừa hợp đồng từ chuỗi phụ lục anh em cùng khuôn …
  - 659 `loaiCon`
  - 660 `nhanCon`
  - 667 `tenGoi`
- 744–804 `dungBang02`: Dựng lại bảng Phụ lục 02: cột 3 (Tổng dự toán được duyệt) giữ số Mẫu 04/QTDA của chủ đầu tư do Soan_File ghi (người dùng chốt 08/12/2026, t…
- 807–852 `pl02`: ================= Phụ lục 02: Thẩm tra chi tiết (đọc lại từ Soan_File, chỉnh cột 4, 8, 9) =================
- 855–861 `timPBNhom`: Dòng nhóm không có dòng con (vd "Chi phí xây dựng"): tìm dòng phân bổ cấp 1 (khóa bắt đầu "\|") cùng khoản mục: trùng tên trước, rồi chứa t…
- 867–909 `pl02Mau`: ================= Phụ lục 02 theo mẫu 12/2026 (9 cột, người dùng chốt 12/12/2026 theo bộ Diên Sơn) ================= Cột: STT \| Nội dung c…
- 912–932 `ntTaiSan`: Khối lượng nghiệm thu từng dòng (tab Nghiem_Thu do WF-0 dựng): mỗi hợp đồng, biên bản cuối có cột lũy kế thì lấy lũy kế, không thì cộng kỳ …
- 935–1087 `pl03`: ================= Phụ lục 03, 01b, 01c: phân bổ giá trị tài sản =================
  - 960 `chia`
  - 984 `giongTS`
  - 1071 `o`
  - 1081 `tien`
- 1093–1159 `congNo`: ================= Phụ lục Công nợ (cột 10 Phụ lục 02 từng dòng: phải trả (+), phải thu (-)) ================= Đơn vị (người dùng chốt 10/12…
- 1164 `xmlTxt`: ================= Điền vào file mẫu phụ lục Excel của Phòng (người dùng chốt 09/12/2026) ================= Giữ nguyên tiêu đề, cột, định dạ…
- 1165 `tachKhoi`
- 1166 `thuocTinh`
- 1167–1171 `datTT`
- 1172 `colN`

**1173 styles.xml: nhân bản kiểu ô theo kiểu của ô mẫu, đổi đậm/nghiêng/định dạng số/canh lề/màu nền**

- 1174–1180 `Kieu`
- 1233–1242 `kieuNghia`: kiểu nghĩa của bảng dựng sẵn (0..12) → thay đổi trên kiểu ô mẫu

**1243 đọc sheet mẫu**

- 1244–1260 `docMau`
- 1261–1271 `loaiSheet`
- 1272 `laSTT`
- 1273 `laDongSo`

**1274 tính công thức (SUM, ROUND, ABS, MAX, MIN, + - * /) để có giá trị khi dán sang Word**

- 1275–1316 `tinhCT`
- 1318–1320 `doiCT`: dời tham chiếu ô trong công thức: hàng theo dh (chỉ hàng >= tu), cột theo dc
- 1321–1326 `oXml`
- 1330–1336 `suaDau`: Ghi số liệu của một bảng đã dựng (sh: {rows, merge, ghiChu}) vào một sheet mẫu Chữ ở phần đầu sheet mẫu: tên dự án; ngày chờ điền "…/…/20…"…
- 1337–1428 `dienSheet`
  - 1354 `gocCot`
- 1433–1464 `ganDauHoSo`: sheet không có trong mẫu (Phát hiện nội bộ; 01b, 01c của bộ mẫu không có): ghi theo kiểu nghĩa trên kiểu mặc định của mẫu Dấu hồ sơ ẩn tron…
- 1465–1479 `sheetMoi`
- 1481–1539 `vaoMau`: files: các phần của file mẫu (unzipStore); bang: { VB, TT, PB, CN, NH, CP } đã dựng; them: sheet thêm cuối
- 1546 `rowsOf`

## WF-C/Soan_File.js (2265 dòng)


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
- 658–1015 `dien1212`
  - 663 `bo`
  - 668 `gt`
  - 669 `ngay`
  - 670 `hoa`
  - 671 `thuong`
  - 680 `tm`: số tiền theo nhãn đứng trước chỗ chờ điền; mục I theo cơ cấu tổng mức đầu tư (cột TMĐT Mẫu 04/QTDA, thiếu thì dự toán)
  - 690 `giaTri`
  - 691 `dienTien`
  - 702 `thayChung`
  - 716 `ghi`: ghi lại cả đoạn; nhãn đầu đoạn in đậm (vd "* Nhận xét:", "Điều 4.") giữ đậm, phần sau chữ thường
  - 724 `luuDoan`
  - 726 `theoPL`: WF-C2 (che_do bao_cao): đoạn lấy theo cột E sheet Thong_Tin_Chung của phụ lục hoàn chỉnh (S._thay); ô trống = bỏ đoạn; …
  - 731 `P`
  - 732 `PN`
  - 745 `vbT`
  - 746 `cqT`
  - 773 `nx23`
  - 794 `nx3`
  - 801 `tenCP`
  - 827 `dsNo`: công nợ từng khoản (E5): "* Thanh toán chi phí … cho … với số tiền: …", Sở Tài chính cuối
  - 837 `soCot`
  - 838 `hauBang`
  - 855 `kyTen`
- 1016–1027 `gridCells`
- 1028–1038 `cotNghia`
- 1039–1043 `xoaCho`
- 1046–1073 `bangKT`: Bảng tổng hợp kết quả kiểm toán (mục II mẫu 12/2026, người dùng chốt 16/12/2026): cột tổng mức đầu tư, báo cáo quyết toán của chủ đầu tư (h…
- 1074–1202 `dienBang`
  - 1089 `giaTriDong`
  - 1093 `ghiDong`
  - 1105 `rebuild`
  - 1106 `stripRow`
  - 1109 `dongMau`: dòng mẫu: không phải dòng tổng, mọi ô số liệu trống hoặc chờ điền
- 1203–1206 `setLabel`

**1207 Dữ liệu chung cho các văn bản**

- 1208–1688 `chuanBi`
  - 1212 `L`
  - 1213 `sumD`
  - 1234 `S.ckt`
  - 1241 `S.vatTuChu`: Vật tư, thiết bị tồn đọng (người dùng chốt 14/12/2026): Mẫu 06/QTDA ghi "không có" hoặc 0 → "Không có"; có giá trị → số…
  - 1257 `S.loaiVon`
  - 1265 `S.G`
  - 1269 `khoaR`
  - 1270 `soChuan`
  - 1271 `ngaySo`
  - 1273 `S.ngayVB`: ngày văn bản: bản gốc trong hồ sơ, rồi ngày ghi kèm số (Mẫu số 02/QTDA), rồi cột ngày
  - 1274 `S.timVB`
  - 1275 `soNgay`
  - 1277 `benB`: bên nhận thầu: cột cơ quan của hợp đồng ghi "A và/với B" (Mẫu số 02/QTDA) thì lấy B
  - 1280 `hdCua`
  - 1281 `S.nhaThau`
  - 1286 `S.hdNgay`
  - 1287 `S.hdMo`
  - 1288 `S.tenGoiThuong`
  - 1290 `so0`: phụ lục của hợp đồng: theo phan_bo_json (có giá trước, sau) và danh mục văn bản (số gốc, đuôi ký hiệu giống hợp đồng)
  - 1291 `duoi`
  - 1292 `S.phuLucHD`
  - 1306 `S.moTaPL`: "Phụ lục hợp đồng số …, ngày … (không điều chỉnh giá / điều chỉnh giá thành …)"
  - 1318 `tuTen`: đơn vị nhận tiền của một dòng chi phí: theo hợp đồng của gói, hợp đồng cùng tên trong danh mục, rồi Mẫu số 07/QTDA
  - 1319 `giongTen`
  - 1320 `S.goiCuaDong`
  - 1321 `S.donViDong`
  - 1331 `tachQD`: Quyết định phê duyệt dự án: trích yếu đầy đủ, tự chọn "Dự án đầu tư xây dựng công trình" hay "Báo cáo kinh tế - kỹ thuậ…
  - 1340 `veViec`
  - 1347 `ganSo`
  - 1349 `S.noiDungKhac`: 10. Nội dung khác: hình thức quản lý dự án, các tổ chức tư vấn chính (theo hợp đồng)
  - 1363 `theoMa`
  - 1365 `tenKM`: Viết lại phát hiện của WF-B theo lối văn bản hành chính (bỏ tên khóa, tên tab, chữ không dấu)
  - 1366 `laKhacDA`
  - 1368 `S.vietLai`
  - 1398 `dongFl`
  - 1434 `laMaKyThuat`: Phát hiện ghi bằng mã kỹ thuật không dấu (GOI KHONG CO TRONG KHLCNT, THIEU HO SO NHOM …): chỉ đưa vào sheet Phát hiện (…
  - 1438 `anCo`
  - 1440 `dsLoai`
  - 1441 `tenLoai`
  - 1442 `ganCQ`
  - 1445 `S.nx12`: 1.2: các gạch đầu dòng của mẫu, nêu cụ thể số, ngày văn bản (lối báo cáo đã ban hành)
  - 1485 `tmC`: khoản mục vượt cơ cấu tổng mức đầu tư (cột TMĐT, thiếu thì dự toán)
  - 1487 `S.vuotCoCau`: khoản mục quyết toán cao hơn cơ cấu tổng mức đầu tư (gộp thiết bị vào xây dựng khi chủ đầu tư quyết toán chung)
  - 1493 `S.sinhNhanXet`
  - 1519 `S.tinhPhi`
  - 1525 `tlText`
  - 1527 `soVoiDT`
  - 1528 `tenThuong`
  - 1531 `dongGoi`
  - 1532 `laXDTB`
  - 1533 `tong`
  - 1534 `ccCua`
  - 1536 `doanGoi`: một gói thầu: giá hợp đồng, phụ lục, giá trị đề nghị, căn cứ nghiệm thu/thanh lý, kết quả thẩm tra
  - 1546 `lechGoi`: một dòng gói trong khoản mục nhiều gói: chỉ nêu khi giá trị đề nghị khác giá hợp đồng
  - 1553 `S.nhanXetKhoan`
  - 1629 `S.nhanXet8`
  - 1648 `S.trachNhiem`: "- Về trách nhiệm của từng cấp …": ba dòng "+" (cấp quyết định đầu tư, chủ đầu tư, tư vấn và nhà thầu); kiến nghị chủ đ…
  - 1662 `S.gtKhoan`: Giá trúng thầu từng khoản mục (bảng 3.x): gói thi công xây dựng và lắp đặt thiết bị tách phần thiết bị theo cơ cấu giá …
  - 1676 `S.ndThanhToan`: Câu "thanh toán qua Kho bạc Nhà nước theo quy định tại …" ở nhận xét mục 2.3: chuyên viên chọn ở phát hiện R15 (ghi 254…

**1689 Phụ lục 01 từ danh mục văn bản của WF-0 (danh_muc_vb_json): I văn bản pháp lý theo thời gian, II hợp đồng theo gói thầu**

- 1690–1764 `pl01DanhMuc`

**1765 Phụ lục Excel theo bố cục mẫu Sở**

- 1766–1817 `phuLuc`

**1818 Phụ lục hoàn chỉnh (WF-C2, che_do 'bao_cao', luồng xuất 3 bước, người dùng chốt 17/12/2026)**

- 1822–1933 `docPhuLucHC`: Báo cáo lập CHỈ theo phụ lục chuyên viên đã hoàn chỉnh: từng đoạn lấy ở cột E "Dùng cho báo cáo" sheet Thong_Tin_Chung (ô trống = bỏ đoạn; …
  - 1824 `dx`: giải mã thực thể XML, kể cả dạng số &#7909; / &#x1EE5; (Excel, thư viện ghi chữ có dấu theo kiểu này)
  - 1826 `at`
  - 1827 `chu`
  - 1830 `cot`
  - 1847 `tenCot`: công thức chưa có kết quả lưu sẵn (file sửa bằng công cụ không tính lại): tính các dạng thường gặp (ô, vùng, + - * /, S…
  - 1848 `tinh`
  - 1867 `giaTri`
  - 1868 `dong`
  - 1873 `ten`
- 1935–1961 `apPhuLucHC`: Áp số phụ lục hoàn chỉnh vào dữ liệu chung (sau chuanBi): khoản mục, từng dòng chi phí (khớp tên), tổng, công nợ, tài sản. Trả lại số hệ th…
- 1963–1982 `doiChieuHC`: Đối chiếu số báo cáo với phụ lục hoàn chỉnh (code, không AI): số tổng của phụ lục phải có trong báo cáo; số hệ thống cũ (khác phụ lục) khôn…
- 1984–1990 `themGhiChuHC`: danh sách đối chiếu ở cuối văn bản (tô vàng, chuyên viên xóa trước khi trình)

**1991 WF-C3 (che_do quyet_dinh, luồng xuất 3 bước): báo cáo hoàn chỉnh là nguồn số liệu cho quyết định**

- 1993–2020 `ganDauWord`: Dấu hồ sơ ẩn trong file Word (docProps/custom.xml, như phụ lục): báo cáo WF-C2 xuất mang dấu để WF-C3 nhận ra khi chuyên viên đổi tên file
- 2023–2073 `docBaoCaoHC`: Đọc báo cáo hoàn chỉnh (.docx chuyên viên đã sửa): số, ngày báo cáo; bảng nguồn vốn, bảng cơ cấu chi phí (theo tiêu đề cột); lời văn: chi p…
- 2075–2101 `apBaoCaoHC`: Áp số báo cáo hoàn chỉnh vào dữ liệu chung (sau apPhuLucHC): báo cáo thắng phụ lục; ghi chỗ báo cáo khác phụ lục, chỗ không đọc được
- 2103–2123 `doiChieuQD`: Đối chiếu dự thảo quyết định với báo cáo hoàn chỉnh và sheet QĐ-… của phụ lục hoàn chỉnh (dán kèm quyết định)

**2124 Sheet Thong_Tin_Chung (nội bộ, luồng xuất 3 bước, người dùng chốt 17/12/2026)**

- 2132–2153 `thongTinChung`

**2154 Chạy**

- 2156–2159 `rows`
- 2168 `khoaDong`
- 2169 `laTongCP`
