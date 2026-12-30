// Gom_Sai_Lech (WF-Hoc_Tu_Dong B4):
// Lọc nhiễu (không đổi, dien_cho_trong, pdf_da_ky), che nhạy cảm (email, khóa, link, số tiền thật),
// nạp bộ quy tắc gốc thực tế từ bundle B1 (hoặc override Config QUY_TAC_GOC_JSON), báo lỗi rõ nếu hỏng/thiếu.
// <quy_tac_goc_bundle>
const QUY_TAC_GOC_BUNDLE = {"phien_ban":"2026-12-29","nguyen_tac_bat_bien":[{"ma":"NT-01","ten":"Code tính, Gemini đọc","tom_tat":"Code tính, Gemini đọc. Mọi phép tính tiền làm trong Code node; số tiền là số nguyên đồng. Gemini chỉ phân loại và bóc tách ra JSON."},{"ma":"NT-02","ten":"Khung pháp lý cố định","tom_tat":"Khung pháp lý cố định: NĐ 193/2026/NĐ-CP, TT 73/2026/TT-BTC (đã nạp theo Điều vào Legal_Store). Không so với NĐ 254 (ngoại lệ duy nhất: chuyên viên chọn NĐ 254/2025 hay 193/2026 cho câu thanh toán qua Kho bạc ở mục III.2"},{"ma":"NT-03","ten":"Mỗi lần chạy tính lại toàn bộ từ hồ sơ","tom_tat":"Mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè; chuyên viên sửa tay trên file xuất, không sửa các tab hệ thống. Chỉ có hai chỗ nhập vào hệ thống: status/y_kien_cv ở Findings và ô trắng ở Raw_Chi_Phi_CDT (cột I giá trún"},{"ma":"NT-04","ten":"Số lệch giữa các mẫu của CĐT","tom_tat":"Số lệch giữa các mẫu của CĐT (Mẫu 07 với 03…): không tự điều chỉnh, chỉ cảnh báo. Không có quy tắc so nguồn vốn với TMĐT."},{"ma":"NT-05","ten":"Vận hành","tom_tat":"Vận hành: chỉ dùng 4 credentials ở mục 2; model và Folder ID đọc từ Config_He_Thong; mọi dòng có dossier_id; chạy thử dùng mã TEST-… và báo lại các dòng đã ghi; không publish workflow khi chưa hỏi; không sửa WF-L nếu khô"},{"ma":"NT-06","ten":"Hồ sơ công khai","tom_tat":"Hồ sơ công khai: không thêm bước bảo mật; không xét dự án quan trọng quốc gia; dự án cấp xã ngoài phạm vi."},{"ma":"NT-07","ten":"Quy tắc chung cho mọi hồ sơ (người dùng chốt 08/12/2026)","tom_tat":"Quy tắc chung cho mọi hồ sơ (người dùng chốt 08/12/2026). Mọi yêu cầu, quyết định người dùng đưa ra khi chạy một hồ sơ là quy tắc chung cho mọi hồ sơ thẩm tra quyết toán đưa vào bot, không phải cách xử lý riêng của hồ sơ"}],"quy_tac_nghiep_vu":[{"ma":"QT-01","chu_de":"Tính lại","tom_tat":"Mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè; chuyên viên sửa trên file xuất"},{"ma":"QT-02","chu_de":"Số lệch giữa các mẫu của CĐT","tom_tat":"Không tự điều chỉnh, chỉ cảnh báo"},{"ma":"QT-03","chu_de":"Ý kiến chuyên viên","tom_tat":"y_kien_cv ở Findings (thẩm tra trên hồ sơ giấy) là kết luận cuối cùng; AI (WF-R) không tranh luận, chỉ ghi nhận và áp số chuyên viên nêu"},{"ma":"QT-04","chu_de":"Nhóm hồ sơ đầu vào","tom_tat":"10 nhóm ở mục 3; thiếu nhóm thì R09"},{"ma":"QT-05","chu_de":"Chứng từ thanh toán, hồ sơ đấu thầu nội bộ","tom_tat":"Chỉ liệt kê (ho_so_liet_ke_json), không đọc; PL 03a chỉ đọc bản quyết toán"},{"ma":"QT-06","chu_de":"Dự toán","tom_tat":"Có QĐ phê duyệt dự toán riêng đủ khoản mục thì dùng QĐ mới nhất trong số đó; không có thì QĐ phê duyệt/điều chỉnh dự án là QĐ dự toán. QĐ dự toán chỉ có một phần khoản mục (thiếu khoản mục mà bảng chi phí CĐT có số đề ng"},{"ma":"QT-07","chu_de":"Bảng chi phí của CĐT","tom_tat":"Hệ thống dùng một bảng; nhiều bảng thì chuyên viên chọn qua R09 bang-chi-phi (Chấp nhận đúng một bảng). Khi số đề nghị quyết toán lệch theo khoản mục dù tổng không đổi, WF-B báo mức Cao và liệt kê tối đa 6 khoản đầu. WF-"},{"ma":"QT-08","chu_de":"Cột Tổng dự toán được duyệt (approved_budget_vnd, cột 3 PL02, R02, R03)","tom_tat":"Theo hồ sơ: quyết định phê duyệt (điều chỉnh) dự toán mới nhất, không có thì QĐ phê duyệt dự án có dự toán; WF-0 tự ghi vào Raw_Chi_Phi_CDT, số Mẫu 04/QTDA của CĐT giữ ở cột du_toan_mau04_vnd; Mẫu 04 khác quyết định → R1"},{"ma":"QT-09","chu_de":"Cột Giá trúng thầu (PL02, bảng 3.x báo cáo)","tom_tat":"Luôn bằng giá theo QĐ phê duyệt kết quả lựa chọn nhà thầu hoặc chỉ định thầu; không có QĐ thì giá hợp đồng ĐẦU TIÊN của gói. Phụ lục tăng/giảm giá chỉ nêu trong nhận xét; giá sau phụ lục cuối ghi riêng (hdc) để R06 đối c"},{"ma":"QT-10","chu_de":"Cột xám gia_trung_thau_he_thong (Raw_Chi_Phi_CDT, cột R)","tom_tat":"WF-0 Dat_Du_Toan_Raw ghi giá trúng thầu hệ thống ghép (phan_bo_json.rows[].gt) cho từng dòng, mỗi lần chạy; chỉ để xem, đối chiếu. Cột I (winning_bid_or_contract_vnd) vẫn là ô chuyên viên nhập, hệ thống không ghi; I trốn"},{"ma":"QT-11","chu_de":"Ghép gói: giai đoạn, tên chỉ gồm từ chỉ việc","tom_tat":"\"Thiết kế cơ sở\" lập trong báo cáo nghiên cứu khả thi nên thuộc giai đoạn khả thi (không phải thiết kế bản vẽ thi công). Tên dòng chi phí hoặc tên gói chỉ gồm từ chỉ việc (\"Bảo hiểm\", \"Giám sát\") thì khi so độ giống giữ "},{"ma":"QT-12","chu_de":"Ghép dòng dự toán với dòng chi phí","tom_tat":"Mỗi dòng dự toán chỉ vào một dòng chi phí; một dòng chi phí chỉ cộng nhiều dòng dự toán cùng việc, cùng đối tượng, cùng giai đoạn (thẩm tra thiết kế + thẩm tra dự toán được; giám sát khảo sát không gộp vào giám sát thi c"},{"ma":"QT-13","chu_de":"Ghép gói thầu với dòng chi phí theo giá","tom_tat":"Khi nhiều dòng chi phí cùng tính chất công việc với gói, chọn dòng có giá trị CĐT đề nghị bằng, xét lần lượt: giá hợp đồng sau phụ lục cuối, giá hợp đồng đầu, giá theo QĐ KQLCNT/chỉ định thầu; dừng ở giá đầu tiên khớp đú"},{"ma":"QT-14","chu_de":"Gói gộp xây dựng và thiết bị","tom_tat":"R12 đề xuất: khoản mục thiết bị = phần thiết bị của giá hợp đồng (không quá tổng CĐT đề nghị của gói), khoản mục xây dựng = phần còn lại, cả khi CĐT gộp hết vào xây dựng; Chấp nhận thì số đã thanh toán của gói chia theo "},{"ma":"QT-15","chu_de":"Tổng và đơn giá ở Khoi_Luong, Nghiem_Thu","tom_tat":"Mỗi hợp đồng ở Khoi_Luong, mỗi biên bản ở Nghiem_Thu có ba dòng \"TỔNG HỆ THỐNG TÍNH\" (stt Σ, loai tong_he_thong): phần xây dựng, phần thiết bị, cộng; thiết bị theo mục lớn \"thiết bị\" như dòng trên (không có mục thì gói t"},{"ma":"QT-16","chu_de":"Ghép gói thầu với dòng chi phí","tom_tat":"Xác định tính chất công việc TRƯỚC (gói tư vấn hay thi công), rồi mới xét đối tượng, giai đoạn. Tư vấn: thẩm định giá (là thẩm định giá thiết bị); thẩm tra, lập (chủ trương, BC NC tiền khả thi, NC khả thi, KTKT, thiết kế"},{"ma":"QT-17","chu_de":"PL01 Văn bản pháp lý","tom_tat":"Phần I chỉ giữ văn bản là kết quả phê duyệt/kết luận cuối cùng cấp dự án (chủ trương đầu tư, dự án/BCKTKT, thiết kế & dự toán, KHLCNT, nghiệm thu hoàn thành đưa vào sử dụng, kết luận thanh tra/kiểm toán; giữ bản dẫn chiế"},{"ma":"QT-18","chu_de":"Danh mục văn bản (PL01): Mẫu 02 và file gốc","tom_tat":"Bản nháp PL01 chỉ mở nguồn khi tên và đuôi mã khớp duy nhất danh sách Drive của hồ sơ. Giữ các nguồn khi gộp, không thêm liên kết vào XLSX. Mẫu 02/QTDA nạp trước làm chuẩn, rồi đến file gốc (bản scan), rồi đến văn bản dẫ"},{"ma":"QT-19","chu_de":"Kiểm chuẩn đầu ra (Schema) và Kiểm tra chéo số liệu (Checksum)","tom_tat":"SW-File Phan_Tich_Json tự chuẩn hóa mã loại văn bản (`ket_qua_lua_chon_nha_thau → ket_qua_lcnt`, `dieu_chinh`…), ngày `YYYY-MM-DD`, số nguyên đồng; tự cộng kiểm tra 5 nhóm số liệu (cơ cấu TMĐT, dự toán cấp 1, cơ cấu giá "},{"ma":"QT-20","chu_de":"Biên bản nghiệm thu KLHT","tom_tat":"Tìm trong mọi file (kể cả scan lớn); mỗi hợp đồng một biên bản cuối (biên bản quyết toán trước, rồi ngày gần nhất); biên bản cuối phải kèm bảng khối lượng: cùng hợp đồng, cùng thành viên có biên bản kèm trang bảng thì bỏ"},{"ma":"QT-21","chu_de":"Tài sản PL03","tom_tat":"Lấy từ biên bản nghiệm thu KLHT (thiết bị từng dòng, xây lắp một dòng Công trình), so Mẫu 05/QTDA, khác thì R09"},{"ma":"QT-22","chu_de":"Bộ mẫu của Phòng","tom_tat":"Dùng bộ mẫu Word, Excel Phòng thống nhất ở 03_Mau_bieu (Config MAU_*). Mẫu báo cáo nội bộ của Phòng cho dự án nhóm A, B dùng chung mẫu báo cáo nhóm C (MAU_BC_PHONG). Phụ lục Excel điền số liệu vào chính file mẫu phụ lục "},{"ma":"QT-23","chu_de":"Căn cứ kết luận thanh tra, kiểm toán","tom_tat":"Mẫu không có dòng căn cứ kết luận thanh tra, kiểm toán mà hồ sơ có thì thêm dòng căn cứ đó"},{"ma":"QT-24","chu_de":"Mẫu báo cáo, quyết định 12/2026 (bộ Diên Sơn)","tom_tat":"Chỗ chờ điền trong ngoặc vuông: viết lại cả đoạn theo lối báo cáo, quyết định đã ban hành, bỏ câu hướng dẫn; mục II giữ một trong ba trường hợp (kiểm toán độc lập / có thanh tra, kiểm tra / không có); bảng ô không có số "},{"ma":"QT-25","chu_de":"Bảng 3.4 Chi phí quản lý dự án","tom_tat":"Có hợp đồng thuê tư vấn quản lý dự án thì thêm cột Giá trúng thầu như bảng 3.2; tự quản lý thì giữ 4 cột của mẫu (G2)"},{"ma":"QT-26","chu_de":"Nghị định về thanh toán qua Kho bạc (mục III.2.3)","tom_tat":"WF-B ghi một dòng R15 để chuyên viên chọn: ▼ Chấp nhận = NĐ 254/2025/NĐ-CP như mẫu; ghi 193 vào y_kien_cv = NĐ 193/2026/NĐ-CP. Chưa chọn thì giữ 254 kèm [CẦN KIỂM TRA]. Dòng R15 có y_kien_cv mà không ghi \"193\" hay \"254\" "},{"ma":"QT-27","chu_de":"Phụ lục theo mẫu 12/2026","tom_tat":"PL01 phần I một danh sách kết quả phê duyệt/kết luận cuối cùng xếp theo ngày ban hành, phần II mỗi gói thầu thực sự một mục xếp theo ngày ký hợp đồng đầu tiên (BB thương thảo, QĐ KQLCNT, hợp đồng, liên danh, phụ lục, ngh"},{"ma":"QT-28","chu_de":"Lối viết báo cáo","tom_tat":"Tên cơ quan in hoa chép từ văn bản gốc viết lại chữ thường (giữ viết tắt); phát hiện ghi bằng mã kỹ thuật không dấu chỉ vào sheet Phát hiện (nội bộ); mục 8 chỉ nêu nhận xét có căn cứ số liệu; ngày chờ điền ghi sẵn năm hi"},{"ma":"QT-29","chu_de":"Tìm mẫu","tom_tat":"WF-C lấy mẫu theo tên file trong 03_Mau_bieu (\"Nhóm C - Báo cáo/Quyết định/Phụ lục…\", \"Nhóm A,B - …\"), file mới nhất; không thấy thì dùng ID trong Config MAU_*"},{"ma":"QT-30","chu_de":"WF-R gửi AI ít token","tom_tat":"Ý kiến không kèm file gốc dùng MODEL_RE, có file gốc dùng MODEL_MANH (không tìm được file thì về MODEL_RE); danh sách khoản mục gửi AI chỉ gồm khoản mục cùng nhóm với dòng có ý kiến và khoản mục được nêu tên trong phát h"},{"ma":"QT-31","chu_de":"Bộ mẫu biểu QTDA (Điều 4 TT 73/2026), Mẫu 06, Mẫu 08","tom_tat":"R09 kiểm đủ bộ mẫu: hồ sơ không có Mẫu 08 phải có Mẫu 01–07 (khoản 1 Điều 4), hồ sơ có Mẫu 08 phải có Mẫu 03, 07, 08 (khoản 2); thiếu mẫu nào ghi một dòng thieu-mau-xx. Mẫu 08 (dự án quy hoạch, chuẩn bị đầu tư, dừng thực"},{"ma":"QT-32","chu_de":"Chủ đầu tư nộp lại tờ trình, mẫu biểu (WF-U)","tom_tat":"Chuyên viên bỏ file nộp lại vào Ho_So/Cap_Nhat rồi chạy WF-U. Khối = tờ trình đề nghị quyết toán, từng Mẫu 01–07/QTDA (Mẫu 08 tính như Mẫu 01, Mẫu 04 gồm bảng chi phí trong tờ trình hoặc file Excel), báo cáo kiểm toán độ"},{"ma":"QT-33","chu_de":"Thanh toán một hợp đồng thuộc nhiều khoản mục","tom_tat":"Gói thầu gắn nhiều dòng chi phí (gói thi công gộp xây dựng và thiết bị…) mà Mẫu 07 ghi số đã thanh toán của cả hợp đồng ở một dòng: WF-0 chia số đó cho mọi dòng của gói theo tỷ lệ giá trị CĐT đề nghị và đánh dấu gói (tt_"},{"ma":"QT-34","chu_de":"Báo cáo kiểm toán độc lập","tom_tat":"Là nguồn độc lập: báo thực tế theo báo cáo kiểm toán, không lấy theo chủ đầu tư (chủ đầu tư lập hồ sơ nộp Sở từ số kiểm toán; trùng số = thống nhất với kiểm toán). Kết quả thẩm tra khác kết quả kiểm toán thì báo cáo nêu "},{"ma":"QT-35","chu_de":"Khóa Gemini","tom_tat":"Mọi lần gọi Gemini ở mọi workflow dùng khóa miễn phí (Gemini_TTQT_Free) trước; chỉ khi khóa miễn phí lỗi, không trả nội dung hoặc hết hạn mức mới gọi lại bằng khóa trả phí (Gemini_TTQT) với cùng đầu vào. Hạn mức theo phú"},{"ma":"QT-36","chu_de":"Review_Flags không ghi lặp","tom_tat":"Chạy lại WF-0 cùng mã hồ sơ không ghi lại cờ đã có ở Review_Flags: cờ SW-NT trùng file (ref_id), loại cờ, mức độ (WF-0 Lap_Yeu_Cau_NT truyền co_cu từ Doc_Da_Co; SW-NT Ket_Thuc bỏ, Run_Log ghi số cờ bỏ) và cờ MANUAL file "},{"ma":"QT-37","chu_de":"Luồng xuất 3 bước (phụ lục → báo cáo → quyết định)","tom_tat":"Phụ lục do hệ thống tạo (WF-C1), chuyên viên tải về sửa; phụ lục ĐÃ HOÀN CHỈNH là căn cứ duy nhất để lập báo cáo (WF-C2); báo cáo đã hoàn chỉnh (cùng các sheet QĐ-… của phụ lục hoàn chỉnh) là căn cứ để lập quyết định (WF"},{"ma":"QT-38","chu_de":"AI sửa file xuất (SW-KT, luồng xuất 3 bước)","tom_tat":"AI chỉ được sửa chữ; không được làm đổi bất kỳ chữ số nào (số tiền, ngày tháng, số hiệu văn bản, số thứ tự), không thêm/bớt dòng, cột, đoạn. Đề xuất đổi số bị từ chối, ghi vào sheet AI_Sua (Excel) hoặc danh sách cuối văn"},{"ma":"QT-39","chu_de":"Publish","tom_tat":"Publish WF-B, WF-R và hai workflow con WF-R gọi (WF-C1, WF-C; n8n đòi workflow con đã publish) sau khi người dùng đồng ý; sửa workflow nào trong số này xong phải hỏi rồi publish lại. WF-0, WF-U, WF-X, WF-L chạy tay hoặc "}]};
// </quy_tac_goc_bundle>

let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

let ds = $input.all().map(function (i) { return i.json || {}; });
if (ds.length === 1 && ds[0]._loi_tai_file) {
  return [{ json: Object.assign({}, ds[0], { co_sai_lech: false }) }];
}

const napQuyTacGoc = function () {
  // Ưu tiên override từ Config_He_Thong (nếu quản trị cập nhật nóng) -> fallback bundle B1 nhúng
  let overrideStr = '';
  try {
    const cfgRows = $('Doc_Config').all().map(function (x) { return x.json || {}; });
    const row = cfgRows.find(function (r) { return String(r.key || '').trim() === 'QUY_TAC_GOC_JSON'; });
    if (row && row.value) overrideStr = String(row.value).trim();
  } catch (e) {}
  let data = null;
  if (overrideStr) {
    try { data = JSON.parse(overrideStr); } catch (e) {
      return { ok: false, ly_do: 'loi_nap_quy_tac_goc:override_json_sai' };
    }
  } else {
    data = QUY_TAC_GOC_BUNDLE;
  }
  if (!data || !Array.isArray(data.nguyen_tac_bat_bien) || !Array.isArray(data.quy_tac_nghiep_vu) ||
      data.nguyen_tac_bat_bien.length === 0 || data.quy_tac_nghiep_vu.length === 0) {
    return { ok: false, ly_do: 'loi_nap_quy_tac_goc:thieu_du_lieu' };
  }
  return { ok: true, data: data };
};

const kqQt = napQuyTacGoc();
if (!kqQt.ok) {
  return [{
    json: {
      co_sai_lech: false,
      _loi_quy_tac: true,
      trang_thai: 'loi_hoc',
      ly_do: kqQt.ly_do,
      dossier_id: ctx.dossier_id || '',
      bo3_key: ctx.bo3_key || '',
    },
  }];
}

const qtGoc = kqQt.data;
const dsNt = qtGoc.nguyen_tac_bat_bien.map(function (x) {
  return x.ma + ' (' + x.ten + '): ' + (x.tom_tat || x.noi_dung || '');
});
const dsQt = qtGoc.quy_tac_nghiep_vu.map(function (x) {
  return x.ma + ' [' + (x.chu_de || '') + ']: ' + (x.tom_tat || x.noi_dung || '');
});
const quyTacRutGon = 'Phiên bản: ' + (qtGoc.phien_ban || '') +
  '\nNGUYÊN TẮC BẤT BIẾN (' + dsNt.length + '):\n- ' + dsNt.join('\n- ') +
  '\nQUY TẮC NGHIỆP VỤ (' + dsQt.length + '):\n- ' + dsQt.join('\n- ');

const che = function (s) {
  return String(s == null ? '' : s)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}(?:[.,]\d+)?\b/g, '[SO_TIEN]')
    .replace(/\b\d{7,}\b/g, '[SO_LON]')
    .replace(/\s+/g, ' ')
    .trim();
};

const BO_KIEU = { 'không đổi': 1, 'dien_cho_trong': 1, 'pdf_da_ky': 1, 'đọc lỗi': 1 };
const sach = [];
for (let i = 0; i < ds.length; i++) {
  const r = ds[i];
  const kieu = String(r.kieu || '').trim().toLowerCase();
  if (!kieu || BO_KIEU[kieu]) continue;
  const cu = che(r.ban_he_thong).slice(0, 350);
  const moi = che(r.ban_chuyen_vien).slice(0, 350);
  if (!cu && !moi) continue;
  sach.push({
    loai: String(r.loai || ''),
    vi_tri: che(r.vi_tri).slice(0, 120),
    kieu: kieu,
    nguon_sai: String(r.nguon_sai || ''),
    ban_he_thong: cu,
    ban_chuyen_vien: moi,
  });
}

if (!sach.length) {
  return [{
    json: {
      co_sai_lech: false,
      trang_thai: 'da_hoc',
      ly_do: 'khong_co_sai_lech',
      dossier_id: ctx.dossier_id || '',
      bo3_key: ctx.bo3_key || '',
      so_dong_sach: 0,
    },
  }];
}

// Gom tối đa 40 cụm gọn để gọi Gemini tiết kiệm token
const cum = {};
sach.forEach(function (r) {
  const k = [r.loai, r.kieu, r.nguon_sai, r.vi_tri.replace(/\d+/g, '#')].join('|');
  if (!cum[k]) cum[k] = { loai: r.loai, kieu: r.kieu, nguon_sai: r.nguon_sai, so_dong: 0, mau: [] };
  cum[k].so_dong++;
  if (cum[k].mau.length < 2) {
    cum[k].mau.push({ vi_tri: r.vi_tri, ban_he_thong: r.ban_he_thong, ban_chuyen_vien: r.ban_chuyen_vien });
  }
});
const dsCum = Object.keys(cum).map(function (k) { return cum[k]; })
  .sort(function (a, b) { return b.so_dong - a.so_dong; })
  .slice(0, 40);

let dsTuChoi = [];
try {
  dsTuChoi = $('Doc_Tu_Choi').all().map(function (x) { return x.json || {}; })
    .filter(function (x) { return x.dau_van_tay; })
    .map(function (x) { return String(x.dau_van_tay).trim(); });
} catch (e) {}

return [{
  json: {
    co_sai_lech: true,
    dossier_id: ctx.dossier_id || '',
    bo3_key: ctx.bo3_key || '',
    loai_qd: ctx.loai_qd || 'docx',
    so_dong_sach: sach.length,
    so_cum: dsCum.length,
    tom_tat_sai_lech: JSON.stringify(dsCum),
    quy_tac_goc_rut_gon: quyTacRutGon,
    phien_ban_quy_tac: qtGoc.phien_ban || '',
    so_tu_choi: dsTuChoi.length,
    so_lan_429: 0,
  },
}];
