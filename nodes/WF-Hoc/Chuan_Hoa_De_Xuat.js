// Chuan_Hoa_De_Xuat (WF-Hoc_Tu_Dong B4):
// 1. Nạp quy_tac_goc thật từ bundle B1 (hoặc override Config QUY_TAC_GOC_JSON); báo lỗi rõ nếu hỏng/thiếu.
// 2. Hỗ trợ đọc lại batch_retry_json checkpoint khi retry sau ghi một phần (không cần gọi lại AI).
// 3. Lọc Tu_Choi_Quy_Tac bằng dấu vân tay dùng chung với B6:
//    taoDauVanTay(nhom, maCu, quyTacMoi) = sha256(gon(nhom).toLowerCase() + '|' + gon(maCu).toUpperCase() + '|' + chuanHoaMau(quyTacMoi)).slice(0, 16)
// 4. Giữ nguyên mọi quyết định quản trị đã có (da_duyet, sua_va_duyet, tu_choi hoặc đã có nguoi_quyet/ngay_quyet),
//    tuyệt đối không đặt lại thành cho_duyet và không hồi sinh đề xuất đã từ chối.
// 5. Khi retry sau ghi 1 phần mà AI phải gọi lại với diễn đạt khác: khớp thêm theo khóa ngữ nghĩa
//    (bo3_key, loai_de_xuat, nhom_quy_tac, ma_quy_tac_cu) để tái dùng de_xuat_id cũ, không tạo dòng trùng.
// 6. Không bao giờ trả 0 item (khi tất cả bị lọc hoặc giữ quyết định cũ -> trả 1 item _can_ghi: false).
// <quy_tac_goc_bundle>
const QUY_TAC_GOC_BUNDLE = {"phien_ban":"2026-12-29","nguyen_tac_bat_bien":[{"ma":"NT-01","ten":"Code tính, Gemini đọc","tom_tat":"Code tính, Gemini đọc. Mọi phép tính tiền làm trong Code node; số tiền là số nguyên đồng. Gemini chỉ phân loại và bóc tách ra JSON."},{"ma":"NT-02","ten":"Khung pháp lý cố định","tom_tat":"Khung pháp lý cố định: NĐ 193/2026/NĐ-CP, TT 73/2026/TT-BTC (đã nạp theo Điều vào Legal_Store). Không so với NĐ 254 (ngoại lệ duy nhất: chuyên viên chọn NĐ 254/2025 hay 193/2026 cho câu thanh toán qua Kho bạc ở mục III.2"},{"ma":"NT-03","ten":"Mỗi lần chạy tính lại toàn bộ từ hồ sơ","tom_tat":"Mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè; chuyên viên sửa tay trên file xuất, không sửa các tab hệ thống. Chỉ có hai chỗ nhập vào hệ thống: status/y_kien_cv ở Findings và ô trắng ở Raw_Chi_Phi_CDT (cột I giá trún"},{"ma":"NT-04","ten":"Số lệch giữa các mẫu của CĐT","tom_tat":"Số lệch giữa các mẫu của CĐT (Mẫu 07 với 03…): không tự điều chỉnh, chỉ cảnh báo. Không có quy tắc so nguồn vốn với TMĐT."},{"ma":"NT-05","ten":"Vận hành","tom_tat":"Vận hành: chỉ dùng 4 credentials ở mục 2; model và Folder ID đọc từ Config_He_Thong; mọi dòng có dossier_id; chạy thử dùng mã TEST-… và báo lại các dòng đã ghi; không publish workflow khi chưa hỏi; không sửa WF-L nếu khô"},{"ma":"NT-06","ten":"Hồ sơ công khai","tom_tat":"Hồ sơ công khai: không thêm bước bảo mật; không xét dự án quan trọng quốc gia; dự án cấp xã ngoài phạm vi."},{"ma":"NT-07","ten":"Quy tắc chung cho mọi hồ sơ (người dùng chốt 08/12/2026)","tom_tat":"Quy tắc chung cho mọi hồ sơ (người dùng chốt 08/12/2026). Mọi yêu cầu, quyết định người dùng đưa ra khi chạy một hồ sơ là quy tắc chung cho mọi hồ sơ thẩm tra quyết toán đưa vào bot, không phải cách xử lý riêng của hồ sơ"}],"quy_tac_nghiep_vu":[{"ma":"QT-01","chu_de":"Tính lại","tom_tat":"Mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè; chuyên viên sửa trên file xuất"},{"ma":"QT-02","chu_de":"Số lệch giữa các mẫu của CĐT","tom_tat":"Không tự điều chỉnh, chỉ cảnh báo"},{"ma":"QT-03","chu_de":"Ý kiến chuyên viên","tom_tat":"y_kien_cv ở Findings (thẩm tra trên hồ sơ giấy) là kết luận cuối cùng; AI (WF-R) không tranh luận, chỉ ghi nhận và áp số chuyên viên nêu"},{"ma":"QT-04","chu_de":"Nhóm hồ sơ đầu vào","tom_tat":"10 nhóm ở mục 3; thiếu nhóm thì R09"},{"ma":"QT-05","chu_de":"Chứng từ thanh toán, hồ sơ đấu thầu nội bộ","tom_tat":"Chỉ liệt kê (ho_so_liet_ke_json), không đọc; PL 03a chỉ đọc bản quyết toán"},{"ma":"QT-06","chu_de":"Dự toán","tom_tat":"Có QĐ phê duyệt dự toán riêng đủ khoản mục thì dùng QĐ mới nhất trong số đó; không có thì QĐ phê duyệt/điều chỉnh dự án là QĐ dự toán. QĐ dự toán chỉ có một phần khoản mục (thiếu khoản mục mà bảng chi phí CĐT có số đề ng"},{"ma":"QT-07","chu_de":"Bảng chi phí của CĐT","tom_tat":"Hệ thống dùng một bảng; nhiều bảng thì chuyên viên chọn qua R09 bang-chi-phi (Chấp nhận đúng một bảng). Khi số đề nghị quyết toán lệch theo khoản mục dù tổng không đổi, WF-B báo mức Cao và liệt kê tối đa 6 khoản đầu. WF-"},{"ma":"QT-08","chu_de":"Cột Tổng dự toán được duyệt (approved_budget_vnd, cột 3 PL02, R02, R03)","tom_tat":"Theo hồ sơ: quyết định phê duyệt (điều chỉnh) dự toán mới nhất, không có thì QĐ phê duyệt dự án có dự toán; WF-0 tự ghi vào Raw_Chi_Phi_CDT, số Mẫu 04/QTDA của CĐT giữ ở cột du_toan_mau04_vnd; Mẫu 04 khác quyết định → R1"},{"ma":"QT-09","chu_de":"Cột Giá trúng thầu (PL02, bảng 3.x báo cáo)","tom_tat":"Luôn bằng giá theo QĐ phê duyệt kết quả lựa chọn nhà thầu hoặc chỉ định thầu; không có QĐ thì giá hợp đồng ĐẦU TIÊN của gói. Phụ lục tăng/giảm giá chỉ nêu trong nhận xét; giá sau phụ lục cuối ghi riêng (hdc) để R06 đối c"},{"ma":"QT-10","chu_de":"Cột xám gia_trung_thau_he_thong (Raw_Chi_Phi_CDT, cột R)","tom_tat":"WF-0 Dat_Du_Toan_Raw ghi giá trúng thầu hệ thống ghép (phan_bo_json.rows[].gt) cho từng dòng, mỗi lần chạy; chỉ để xem, đối chiếu. Cột I (winning_bid_or_contract_vnd) vẫn là ô chuyên viên nhập, hệ thống không ghi; I trốn"},{"ma":"QT-11","chu_de":"Ghép gói: giai đoạn, tên chỉ gồm từ chỉ việc","tom_tat":"\"Thiết kế cơ sở\" lập trong báo cáo nghiên cứu khả thi nên thuộc giai đoạn khả thi (không phải thiết kế bản vẽ thi công). Tên dòng chi phí hoặc tên gói chỉ gồm từ chỉ việc (\"Bảo hiểm\", \"Giám sát\") thì khi so độ giống giữ "},{"ma":"QT-12","chu_de":"Ghép dòng dự toán với dòng chi phí","tom_tat":"Mỗi dòng dự toán chỉ vào một dòng chi phí; một dòng chi phí chỉ cộng nhiều dòng dự toán cùng việc, cùng đối tượng, cùng giai đoạn (thẩm tra thiết kế + thẩm tra dự toán được; giám sát khảo sát không gộp vào giám sát thi c"},{"ma":"QT-13","chu_de":"Ghép gói thầu với dòng chi phí theo giá","tom_tat":"Khi nhiều dòng chi phí cùng tính chất công việc với gói, chọn dòng có giá trị CĐT đề nghị bằng, xét lần lượt: giá hợp đồng sau phụ lục cuối, giá hợp đồng đầu, giá theo QĐ KQLCNT/chỉ định thầu; dừng ở giá đầu tiên khớp đú"},{"ma":"QT-14","chu_de":"Gói gộp xây dựng và thiết bị","tom_tat":"R12 đề xuất: khoản mục thiết bị = phần thiết bị của giá hợp đồng (không quá tổng CĐT đề nghị của gói), khoản mục xây dựng = phần còn lại, cả khi CĐT gộp hết vào xây dựng; Chấp nhận thì số đã thanh toán của gói chia theo "},{"ma":"QT-15","chu_de":"Tổng và đơn giá ở Khoi_Luong, Nghiem_Thu","tom_tat":"Mỗi hợp đồng ở Khoi_Luong, mỗi biên bản ở Nghiem_Thu có ba dòng \"TỔNG HỆ THỐNG TÍNH\" (stt Σ, loai tong_he_thong): phần xây dựng, phần thiết bị, cộng; thiết bị theo mục lớn \"thiết bị\" như dòng trên (không có mục thì gói t"},{"ma":"QT-16","chu_de":"Ghép gói thầu với dòng chi phí","tom_tat":"Xác định tính chất công việc TRƯỚC (gói tư vấn hay thi công), rồi mới xét đối tượng, giai đoạn. Tư vấn: thẩm định giá (là thẩm định giá thiết bị); thẩm tra, lập (chủ trương, BC NC tiền khả thi, NC khả thi, KTKT, thiết kế"},{"ma":"QT-17","chu_de":"PL01 Văn bản pháp lý","tom_tat":"Phần I chỉ giữ văn bản là kết quả phê duyệt/kết luận cuối cùng cấp dự án (chủ trương đầu tư, dự án/BCKTKT, thiết kế & dự toán, KHLCNT, nghiệm thu hoàn thành đưa vào sử dụng, kết luận thanh tra/kiểm toán; giữ bản dẫn chiế"},{"ma":"QT-18","chu_de":"Danh mục văn bản (PL01): Mẫu 02 và file gốc","tom_tat":"Bản nháp PL01 chỉ mở nguồn khi tên và đuôi mã khớp duy nhất danh sách Drive của hồ sơ. Giữ các nguồn khi gộp, không thêm liên kết vào XLSX. Mẫu 02/QTDA nạp trước làm chuẩn, rồi đến file gốc (bản scan), rồi đến văn bản dẫ"},{"ma":"QT-19","chu_de":"Kiểm chuẩn đầu ra (Schema) và Kiểm tra chéo số liệu (Checksum)","tom_tat":"SW-File Phan_Tich_Json tự chuẩn hóa mã loại văn bản (`ket_qua_lua_chon_nha_thau → ket_qua_lcnt`, `dieu_chinh`…), ngày `YYYY-MM-DD`, số nguyên đồng; tự cộng kiểm tra 5 nhóm số liệu (cơ cấu TMĐT, dự toán cấp 1, cơ cấu giá "},{"ma":"QT-20","chu_de":"Biên bản nghiệm thu KLHT","tom_tat":"Tìm trong mọi file (kể cả scan lớn); mỗi hợp đồng một biên bản cuối (biên bản quyết toán trước, rồi ngày gần nhất); biên bản cuối phải kèm bảng khối lượng: cùng hợp đồng, cùng thành viên có biên bản kèm trang bảng thì bỏ"},{"ma":"QT-21","chu_de":"Tài sản PL03","tom_tat":"Lấy từ biên bản nghiệm thu KLHT (thiết bị từng dòng, xây lắp một dòng Công trình), so Mẫu 05/QTDA, khác thì R09"},{"ma":"QT-22","chu_de":"Bộ mẫu của Phòng","tom_tat":"Dùng bộ mẫu Word, Excel Phòng thống nhất ở 03_Mau_bieu (Config MAU_*). Mẫu báo cáo nội bộ của Phòng cho dự án nhóm A, B dùng chung mẫu báo cáo nhóm C (MAU_BC_PHONG). Phụ lục Excel điền số liệu vào chính file mẫu phụ lục "},{"ma":"QT-23","chu_de":"Căn cứ kết luận thanh tra, kiểm toán","tom_tat":"Mẫu không có dòng căn cứ kết luận thanh tra, kiểm toán mà hồ sơ có thì thêm dòng căn cứ đó"},{"ma":"QT-24","chu_de":"Mẫu báo cáo, quyết định 12/2026 (bộ Diên Sơn)","tom_tat":"Chỗ chờ điền trong ngoặc vuông: viết lại cả đoạn theo lối báo cáo, quyết định đã ban hành, bỏ câu hướng dẫn; mục II giữ một trong ba trường hợp (kiểm toán độc lập / có thanh tra, kiểm tra / không có); bảng ô không có số "},{"ma":"QT-25","chu_de":"Bảng 3.4 Chi phí quản lý dự án","tom_tat":"Có hợp đồng thuê tư vấn quản lý dự án thì thêm cột Giá trúng thầu như bảng 3.2; tự quản lý thì giữ 4 cột của mẫu (G2)"},{"ma":"QT-26","chu_de":"Nghị định về thanh toán qua Kho bạc (mục III.2.3)","tom_tat":"WF-B ghi một dòng R15 để chuyên viên chọn: ▼ Chấp nhận = NĐ 254/2025/NĐ-CP như mẫu; ghi 193 vào y_kien_cv = NĐ 193/2026/NĐ-CP. Chưa chọn thì giữ 254 kèm [CẦN KIỂM TRA]. Dòng R15 có y_kien_cv mà không ghi \"193\" hay \"254\" "},{"ma":"QT-27","chu_de":"Phụ lục theo mẫu 12/2026","tom_tat":"PL01 phần I một danh sách kết quả phê duyệt/kết luận cuối cùng xếp theo ngày ban hành, phần II mỗi gói thầu thực sự một mục xếp theo ngày ký hợp đồng đầu tiên (BB thương thảo, QĐ KQLCNT, hợp đồng, liên danh, phụ lục, ngh"},{"ma":"QT-28","chu_de":"Lối viết báo cáo","tom_tat":"Tên cơ quan in hoa chép từ văn bản gốc viết lại chữ thường (giữ viết tắt); phát hiện ghi bằng mã kỹ thuật không dấu chỉ vào sheet Phát hiện (nội bộ); mục 8 chỉ nêu nhận xét có căn cứ số liệu; ngày chờ điền ghi sẵn năm hi"},{"ma":"QT-29","chu_de":"Tìm mẫu","tom_tat":"WF-C lấy mẫu theo tên file trong 03_Mau_bieu (\"Nhóm C - Báo cáo/Quyết định/Phụ lục…\", \"Nhóm A,B - …\"), file mới nhất; không thấy thì dùng ID trong Config MAU_*"},{"ma":"QT-30","chu_de":"WF-R gửi AI ít token","tom_tat":"Ý kiến không kèm file gốc dùng MODEL_RE, có file gốc dùng MODEL_MANH (không tìm được file thì về MODEL_RE); danh sách khoản mục gửi AI chỉ gồm khoản mục cùng nhóm với dòng có ý kiến và khoản mục được nêu tên trong phát h"},{"ma":"QT-31","chu_de":"Bộ mẫu biểu QTDA (Điều 4 TT 73/2026), Mẫu 06, Mẫu 08","tom_tat":"R09 kiểm đủ bộ mẫu: hồ sơ không có Mẫu 08 phải có Mẫu 01–07 (khoản 1 Điều 4), hồ sơ có Mẫu 08 phải có Mẫu 03, 07, 08 (khoản 2); thiếu mẫu nào ghi một dòng thieu-mau-xx. Mẫu 08 (dự án quy hoạch, chuẩn bị đầu tư, dừng thực"},{"ma":"QT-32","chu_de":"Chủ đầu tư nộp lại tờ trình, mẫu biểu (WF-U)","tom_tat":"Chuyên viên bỏ file nộp lại vào Ho_So/Cap_Nhat rồi chạy WF-U. Khối = tờ trình đề nghị quyết toán, từng Mẫu 01–07/QTDA (Mẫu 08 tính như Mẫu 01, Mẫu 04 gồm bảng chi phí trong tờ trình hoặc file Excel), báo cáo kiểm toán độ"},{"ma":"QT-33","chu_de":"Thanh toán một hợp đồng thuộc nhiều khoản mục","tom_tat":"Gói thầu gắn nhiều dòng chi phí (gói thi công gộp xây dựng và thiết bị…) mà Mẫu 07 ghi số đã thanh toán của cả hợp đồng ở một dòng: WF-0 chia số đó cho mọi dòng của gói theo tỷ lệ giá trị CĐT đề nghị và đánh dấu gói (tt_"},{"ma":"QT-34","chu_de":"Báo cáo kiểm toán độc lập","tom_tat":"Là nguồn độc lập: báo thực tế theo báo cáo kiểm toán, không lấy theo chủ đầu tư (chủ đầu tư lập hồ sơ nộp Sở từ số kiểm toán; trùng số = thống nhất với kiểm toán). Kết quả thẩm tra khác kết quả kiểm toán thì báo cáo nêu "},{"ma":"QT-35","chu_de":"Khóa Gemini","tom_tat":"Mọi lần gọi Gemini ở mọi workflow dùng khóa miễn phí (Gemini_TTQT_Free) trước; chỉ khi khóa miễn phí lỗi, không trả nội dung hoặc hết hạn mức mới gọi lại bằng khóa trả phí (Gemini_TTQT) với cùng đầu vào. Hạn mức theo phú"},{"ma":"QT-36","chu_de":"Review_Flags không ghi lặp","tom_tat":"Chạy lại WF-0 cùng mã hồ sơ không ghi lại cờ đã có ở Review_Flags: cờ SW-NT trùng file (ref_id), loại cờ, mức độ (WF-0 Lap_Yeu_Cau_NT truyền co_cu từ Doc_Da_Co; SW-NT Ket_Thuc bỏ, Run_Log ghi số cờ bỏ) và cờ MANUAL file "},{"ma":"QT-37","chu_de":"Luồng xuất 3 bước (phụ lục → báo cáo → quyết định)","tom_tat":"Phụ lục do hệ thống tạo (WF-C1), chuyên viên tải về sửa; phụ lục ĐÃ HOÀN CHỈNH là căn cứ duy nhất để lập báo cáo (WF-C2); báo cáo đã hoàn chỉnh (cùng các sheet QĐ-… của phụ lục hoàn chỉnh) là căn cứ để lập quyết định (WF"},{"ma":"QT-38","chu_de":"AI sửa file xuất (SW-KT, luồng xuất 3 bước)","tom_tat":"AI chỉ được sửa chữ; không được làm đổi bất kỳ chữ số nào (số tiền, ngày tháng, số hiệu văn bản, số thứ tự), không thêm/bớt dòng, cột, đoạn. Đề xuất đổi số bị từ chối, ghi vào sheet AI_Sua (Excel) hoặc danh sách cuối văn"},{"ma":"QT-39","chu_de":"Publish","tom_tat":"Publish WF-B, WF-R và hai workflow con WF-R gọi (WF-C1, WF-C; n8n đòi workflow con đã publish) sau khi người dùng đồng ý; sửa workflow nào trong số này xong phải hỏi rồi publish lại. WF-0, WF-U, WF-X, WF-L chạy tay hoặc "}]};
// </quy_tac_goc_bundle>

const crypto = require('crypto');

let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

const nowIso = new Date().toISOString();
const gon = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };
const che = function (s) {
  return gon(s)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}(?:[.,]\d+)?\b/g, '[SO_TIEN]')
    .replace(/\b\d{7,}\b/g, '[SO_LON]');
};
const chuanHoaMau = function (s) {
  return che(s).toLowerCase()
    .replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};
const taoDauVanTay = function (nhom, maCu, quyTacMoi) {
  const khoa = gon(nhom).toLowerCase() + '|' + gon(maCu).toUpperCase() + '|' + chuanHoaMau(quyTacMoi);
  return crypto.createHash('sha256').update(khoa).digest('hex').slice(0, 16);
};

// 1. Nạp quy_tac_goc thực tế từ override Config hoặc bundle B1
let overrideStr = '';
try {
  const cfgRows = $('Doc_Config').all().map(function (x) { return x.json || {}; });
  const row = cfgRows.find(function (r) { return String(r.key || '').trim() === 'QUY_TAC_GOC_JSON'; });
  if (row && row.value) overrideStr = String(row.value).trim();
} catch (e) {}
let qtGoc = null;
if (overrideStr) {
  try { qtGoc = JSON.parse(overrideStr); } catch (e) { qtGoc = null; }
} else {
  qtGoc = QUY_TAC_GOC_BUNDLE;
}
if (!qtGoc || !Array.isArray(qtGoc.nguyen_tac_bat_bien) || !Array.isArray(qtGoc.quy_tac_nghiep_vu) ||
    qtGoc.nguyen_tac_bat_bien.length === 0 || qtGoc.quy_tac_nghiep_vu.length === 0) {
  return [{
    json: {
      _can_ghi: false,
      _loi_quy_tac: true,
      _tong_can_ghi: 0,
      trang_thai: 'loi_hoc',
      ly_do: 'loi_nap_quy_tac_goc',
      dossier_id: ctx.dossier_id || '',
      bo3_key: ctx.bo3_key || '',
    },
  }];
}

const mapNt = {};
const mapQt = {};
qtGoc.nguyen_tac_bat_bien.forEach(function (x) { mapNt[String(x.ma).toUpperCase()] = x; });
qtGoc.quy_tac_nghiep_vu.forEach(function (x) { mapQt[String(x.ma).toUpperCase()] = x; });

// 2. Đọc bảng Tu_Choi_Quy_Tac và De_Xuat_Quy_Tac hiện có
const tapTuChoi = {};
try {
  $('Doc_Tu_Choi').all().forEach(function (x) {
    const r = x.json || {};
    if (r.dau_van_tay) tapTuChoi[gon(r.dau_van_tay).toLowerCase()] = true;
    else if (r.nhom_quy_tac || r.quy_tac_de_xuat_cu) {
      tapTuChoi[taoDauVanTay(r.nhom_quy_tac || '', r.ma_quy_tac_cu || '', r.quy_tac_de_xuat_cu || '')] = true;
    }
  });
} catch (e) {}

const dxCuTheoId = {};
const dxCuTheoBo3VaDvt = {};
const dxCuTheoBo3VaNguNghia = {};
const dxCuTheoDvt = {};
try {
  $('Doc_De_Xuat').all().forEach(function (x) {
    const raw = x.json || {};
    const r = Object.assign({}, raw);
    let evidence = {};
    try { evidence = JSON.parse(gon(r.tom_tat_bang_chung) || '{}') || {}; } catch (e) {}
    r.nhom_quy_tac = r.nhom_quy_tac || evidence.nhom_quy_tac;
    if (r.nhom_de_xuat) r.loai_de_xuat = r.nhom_de_xuat;
    const id = gon(r.de_xuat_id);
    if (!id) return;
    dxCuTheoId[id] = r;
    const dvt = evidence.dau_van_tay || taoDauVanTay(r.nhom_quy_tac || '', r.ma_quy_tac_cu || '', r.quy_tac_moi || '');
    const bo3Cu = gon(r.bo3_key);
    if (bo3Cu) {
      dxCuTheoBo3VaDvt[bo3Cu + '|' + dvt] = r;
      const maCu = gon(r.ma_quy_tac_cu).toUpperCase();
      if (maCu) {
        const khoaNn = [bo3Cu, gon(r.loai_de_xuat).toLowerCase(), gon(r.nhom_quy_tac).toLowerCase(), maCu].join('|');
        if (!dxCuTheoBo3VaNguNghia[khoaNn]) dxCuTheoBo3VaNguNghia[khoaNn] = r;
      }
    }
    if (!dxCuTheoDvt[dvt]) dxCuTheoDvt[dvt] = r;
  });
} catch (e) {}

// 3. Lấy danh sách đề xuất từ checkpoint batch_retry_json (nếu retry) hoặc từ Kiem_Ket_Qua_AI
let dsNguon = [];
let tuCheckpoint = false;
if (ctx.batch_retry_json) {
  try {
    const parsed = JSON.parse(ctx.batch_retry_json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      dsNguon = parsed;
      tuCheckpoint = true;
    }
  } catch (e) {}
}
if (!tuCheckpoint) {
  const inp = ($input.first() && $input.first().json) || {};
  if (Array.isArray(inp.ai_items)) {
    dsNguon = inp.ai_items;
  } else if (typeof inp.ai_text === 'string' && inp.ai_text.trim()) {
    try {
      const s = inp.ai_text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const p = JSON.parse(s);
      if (Array.isArray(p)) dsNguon = p;
    } catch (e) {}
  }
}

const bo3Key = gon(ctx.bo3_key);
const daCoQuyetDinh = function (r) {
  if (!r) return false;
  const st = gon(r.trang_thai).toLowerCase();
  if (st && st !== 'cho_duyet') return true;
  if (gon(r.nguoi_quyet) || gon(r.ghi_chu_quyet) || gon(r.ngay_quyet)) return true;
  return false;
};

const canGhi = [];
const daThayDvt = {};
let soBiLoc = 0;
let soGiuQuyetDinh = 0;
let soDaCoTruoc = 0;

for (let i = 0; i < dsNguon.length; i++) {
  const it = dsNguon[i] || {};
  const loaiRaw = gon(it.loai_de_xuat).toLowerCase();
  const loai = loaiRaw === 'loi_thuc_thi' ? 'loi_thuc_thi' : 'quy_tac';
  const nhom = che(it.nhom_quy_tac || 'Khác').slice(0, 80);

  let maCu = gon(it.ma_quy_tac_cu).toUpperCase();
  if (maCu && !mapQt[maCu] && !mapNt[maCu]) maCu = '';

  const quyTacCuGoc = maCu && mapQt[maCu]
    ? (maCu + ': ' + (mapQt[maCu].tom_tat || mapQt[maCu].noi_dung || ''))
    : (maCu && mapNt[maCu] ? (maCu + ': ' + (mapNt[maCu].tom_tat || mapNt[maCu].noi_dung || '')) : '');
  const quyTacCu = che(it.quy_tac_cu || quyTacCuGoc || 'Chưa có quy tắc').slice(0, 600);
  const quyTacMoi = che(it.quy_tac_moi || '').slice(0, 600);
  if (!quyTacMoi) continue;

  let deXuat = gon(it.de_xuat);
  if (loai === 'loi_thuc_thi') {
    deXuat = 'Khắc phục đúng quy tắc cũ';
  } else if (deXuat !== 'Thay thế' && deXuat !== 'Cập nhật mới') {
    deXuat = maCu ? 'Thay thế' : 'Cập nhật mới';
  }

  let chamNt = gon(it.cham_nguyen_tac).toUpperCase();
  if (chamNt && !mapNt[chamNt]) chamNt = '';
  if (!chamNt && mapNt[maCu]) chamNt = maCu;

  const dvt = taoDauVanTay(nhom, maCu, quyTacMoi);
  if (daThayDvt[dvt]) continue;
  daThayDvt[dvt] = true;

  // Lọc đề xuất đã bị từ chối trong Tu_Choi_Quy_Tac (không hồi sinh)
  if (tapTuChoi[dvt]) {
    soBiLoc++;
    continue;
  }

  // Sinh de_xuat_id tất định hoặc tái dùng từ checkpoint / dòng đã ghi của cùng bo3_key
  let dxId = tuCheckpoint && gon(it.de_xuat_id)
    ? gon(it.de_xuat_id)
    : 'DX-' + crypto.createHash('sha256').update(bo3Key + '|' + dvt).digest('hex').slice(0, 12).toUpperCase();

  let dongCu = dxCuTheoId[dxId] || dxCuTheoBo3VaDvt[bo3Key + '|' + dvt] || null;
  // Khi retry sau ghi 1 phần mà AI phải gọi lại và diễn đạt khác câu chữ:
  // đối chiếu thêm theo khóa ngữ nghĩa (bo3_key, loai_de_xuat, nhom_quy_tac, ma_quy_tac_cu)
  if (!dongCu && ctx.la_thu_lai_ghi_1_phan && maCu) {
    const khoaNn = [bo3Key, loai, nhom.toLowerCase(), maCu].join('|');
    if (dxCuTheoBo3VaNguNghia[khoaNn]) {
      dongCu = dxCuTheoBo3VaNguNghia[khoaNn];
      dxId = gon(dongCu.de_xuat_id);
    }
  }

  // Kiểm tra dòng đã có quyết định quản trị (cùng bo3_key hoặc cùng dấu vân tay ở hồ sơ khác)
  const dongQuyet = (dongCu && daCoQuyetDinh(dongCu))
    ? dongCu
    : (dxCuTheoDvt[dvt] && daCoQuyetDinh(dxCuTheoDvt[dvt]) ? dxCuTheoDvt[dvt] : null);

  if (dongQuyet) {
    const stQuyet = gon(dongQuyet.trang_thai).toLowerCase();
    if (stQuyet === 'tu_choi' || stQuyet === 'da_tu_choi') {
      soBiLoc++;
    } else {
      // Giữ nguyên quyết định da_duyet / sua_va_duyet + nguoi_quyet + ngay_quyet, KHÔNG ghi đè thành cho_duyet
      soGiuQuyetDinh++;
    }
    continue;
  }

  // Gộp một mẫu đang chờ duyệt và đếm hồ sơ duy nhất, kể cả khi retry.
  const dongCho = dongCu || dxCuTheoDvt[dvt] || null;
  if (dongCho) {
    dxId = gon(dongCho.de_xuat_id);
    soDaCoTruoc++;
  }
  const dsHoSo = new Set(String((dongCho || {}).danh_sach_ho_so || '').split(',').map(gon).filter(Boolean));
  const didCu = gon((dongCho || {}).bo3_key).split('|')[0];
  if (!dsHoSo.size && didCu) dsHoSo.add(didCu);
  if (ctx.dossier_id) dsHoSo.add(gon(ctx.dossier_id));

  const bangChung = che(it.bang_chung_an_danh || it.bang_chung || 'Đối chiếu ẩn danh bộ 3 hoàn chỉnh').slice(0, 500);
  canGhi.push({
    de_xuat_id: dxId,
    ngay_tao: (dongCu && gon(dongCu.ngay_tao)) || nowIso,
    trang_thai: 'cho_duyet',
    loai_de_xuat: loai,
    nhom_quy_tac: nhom,
    ma_quy_tac_cu: maCu,
    quy_tac_cu: quyTacCu,
    quy_tac_moi: quyTacMoi,
    de_xuat: deXuat,
    cham_nguyen_tac: chamNt,
    so_ho_so: dsHoSo.size || 1,
    danh_sach_ho_so: Array.from(dsHoSo).join(', '),
    _dau_van_tay: dvt,
    bang_chung_an_danh: bangChung,
    bo3_key: bo3Key,
    nguoi_quyet: '',
    ngay_quyet: '',
  });
}

if (!canGhi.length) {
  return [{
    json: {
      _can_ghi: false,
      _tong_can_ghi: 0,
      trang_thai: 'da_hoc',
      ly_do: 'tat_ca_da_loc_hoac_giu_nguyen',
      so_bi_loc: soBiLoc,
      so_giu_quyet_dinh: soGiuQuyetDinh,
      dossier_id: ctx.dossier_id || '',
      bo3_key: bo3Key,
    },
  }];
}

// Tạo checkpoint batch_json gọn để nếu Ghi_De_Xuat lỗi giữa chừng thì lần retry đọc lại nguyên batch không gọi lại AI
const checkpointJson = JSON.stringify(canGhi);
if (checkpointJson.length > 42000) throw new Error('Batch đề xuất vượt giới hạn lưu checkpoint.');
return canGhi.map(function (r) {
  return {
    json: Object.assign({}, r, {
      _can_ghi: true,
      _tong_can_ghi: canGhi.length,
      _so_bi_loc: soBiLoc,
      _so_giu_quyet_dinh: soGiuQuyetDinh,
      _so_da_co_truoc: soDaCoTruoc,
      _tu_checkpoint: tuCheckpoint,
      _batch_checkpoint_json: checkpointJson,
    }),
  };
});
