// Gom ngữ cảnh cho từng dòng Findings có ý kiến chuyên viên mới (y_kien_cv khác ai_da_ra): chỉ dữ liệu liên quan đến đúng phát hiện đó,
// kèm danh sách khoản mục và khóa thông tin dự án để AI chỉ ra cập nhật. Không tính toán số tiền. Mỗi lần chạy tối đa 10 dòng.
const did = String($('Form_Nhap_Ma').first().json.dossier_id || '').trim();
const rows = function (n) { try { return $(n).all().map(function (i) { return i.json; }).filter(function (r) { return r && String(r.dossier_id || '') === did; }); } catch (e) { return []; } };
const cfg = {}; $('Doc_Config').all().forEach(function (i) { if (i.json.key) { cfg[String(i.json.key)] = i.json.value; } });
const hopLe = function (v) { return typeof v === 'string' && v.indexOf('models/') === 0; };
// Model (người dùng chốt 13/12/2026): có file gốc đính kèm thì MODEL_MANH, chỉ có dữ liệu đã bóc thì MODEL_RE (rẻ)
const modelRe = hopLe(cfg.MODEL_RE) ? cfg.MODEL_RE : 'models/gemini-3.5-flash-lite';
const modelManh = hopLe(cfg.MODEL_MANH) ? cfg.MODEL_MANH : modelRe;
// Thong_Tin_Du_An: ghép các mảnh key__2..N
const tt = {}, manh = {};
rows('Doc_TTDA').forEach(function (r) { const k = String(r.key || ''); const m = k.match(/^(.*)__(\d+)$/); const v = r.value === null || r.value === undefined ? '' : String(r.value); if (m) { (manh[m[1]] = manh[m[1]] || []).push([Number(m[2]), v]); } else if (k) { tt[k] = v; } });
Object.keys(manh).forEach(function (k) { tt[k] = (tt[k] || '') + manh[k].sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }).join(''); });
let pb = { rows: {}, goi: [], cc: [] }; try { pb = Object.assign(pb, JSON.parse(tt.phan_bo_json || '{}')); } catch (e) { }
const ttGon = {}; Object.keys(tt).forEach(function (k) { if (!/_json$/.test(k) && tt[k] !== '') { ttGon[k] = String(tt[k]).slice(0, 300); } });
// <manh-sach>
// Mảnh Exact_Store của một file: lần ghi thử lại (WF-U Ghi_Exact_Store) có thể ghi một mảnh hai lần; chỉ giữ lượt ghi cuối (checksum của dòng cuối), mỗi chunk_no một dòng, xếp theo chunk_no (20/12/2026)
const manhSach = function (a) {
  const ck = String(a[a.length - 1].checksum === undefined ? '' : a[a.length - 1].checksum), giu = {};
  a.forEach(function (x) { if (String(x.checksum === undefined ? '' : x.checksum) === ck) giu[Number(x.chunk_no)] = x; });
  return Object.keys(giu).map(function (k) { return giu[k]; }).sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); });
};
// </manh-sach>
// Exact_Store: ghép mảnh theo ref_id
const nhom = {}; rows('Doc_Exact').forEach(function (r) { if (r.ref_id) { (nhom[r.ref_id] = nhom[r.ref_id] || []).push(r); } });
const docs = {};
Object.keys(nhom).forEach(function (ref) { const a = manhSach(nhom[ref]); try { docs[ref] = { ref: ref, src: String(a[0].source_file || ''), d: JSON.parse(a.map(function (x) { return String(x.payload_json || ''); }).join('')) }; } catch (e) { } });
const dsDoc = Object.keys(docs).map(function (k) { return docs[k]; });
const cp = rows('Doc_Raw');
const khoaKM = function (r) { return String(r.code || '') + '-' + String(r.name || '').slice(0, 30); };
const khoaDong = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
const chuan = function (s) { return String(s || '').toUpperCase().replace(/\s+/g, ''); };
const thuong = function (s) { return String(s || '').normalize('NFC').toLowerCase(); };
const gon = function (d) { const o = Object.assign({}, d); delete o.rows; delete o.mau_qtda; delete o.danh_sach_mau; delete o.tong_chi_tiet; let s = JSON.stringify(o); return s.length > 6000 ? s.slice(0, 6000) + '...(cắt)' : s; };
const cpDoc = dsDoc.filter(function (x) { return x.d.mau_qtda; })[0] || null;
const tongRow = cp.filter(function (r) { return /^t(ổ|o)ng/i.test(String(r.name || '').trim()); })[0] || null;
// Rút ngữ cảnh về tối đa gh ký tự mà JSON vẫn đọc được: giữ phát hiện, ý kiến, dòng chi phí, id khoản mục; lần lượt rút nội dung từng văn bản căn cứ,
// số liệu của danh sách khoản mục, thông tin dự án, bảng mẫu QTDA; cuối cùng mới bỏ bớt văn bản xếp sau. Phần bị rút ghi ở da_rut_gon để AI không coi là hồ sơ không có.
const rutGon = function (ctx, gh) {
  const c = Object.assign({}, ctx), da = {}, dai = function () { return JSON.stringify(c).length; };
  const ghi = function (k) { da[k] = 1; c.da_rut_gon = Object.keys(da); };
  const catVB = function (n) { c.van_ban_lien_quan = c.van_ban_lien_quan.map(function (v) { return v.du_lieu_da_boc.length > n ? Object.assign({}, v, { du_lieu_da_boc: v.du_lieu_da_boc.slice(0, n) + '...(cắt)' }) : v; }); };
  [4000, 2500, 1500].forEach(function (n) { if (dai() > gh) { catVB(n); ghi('van_ban_lien_quan'); } });
  if (dai() > gh) { c.danh_sach_khoan_muc = c.danh_sach_khoan_muc.map(function (x) { return { id: x.id, nhom: x.nhom, ten: x.ten }; }); ghi('danh_sach_khoan_muc'); }
  if (dai() > gh) { const t = {}; Object.keys(c.thong_tin_du_an).forEach(function (k) { t[k] = String(c.thong_tin_du_an[k]).slice(0, 80); }); c.thong_tin_du_an = t; ghi('thong_tin_du_an'); }
  ['mau_01_qtda', 'mau_06_qtda', 'mau_03_qtda', 'mau_07_qtda'].forEach(function (k) { if (dai() > gh && c[k]) { const t = JSON.stringify(c[k]); if (t.length > 2500) { c[k] = t.slice(0, 2500) + '...(cắt)'; ghi(k); } } });
  if (dai() > gh) { catVB(700); }
  while (dai() > gh && c.van_ban_lien_quan.length > 1) { c.van_ban_lien_quan = c.van_ban_lien_quan.slice(0, -1); ghi('van_ban_lien_quan'); }
  const s = JSON.stringify(c); return s.length > gh ? s.slice(0, gh) + '...(cắt)' : s;
};
const HD = 'Bạn hỗ trợ chuyên viên thẩm tra quyết toán vốn đầu tư dự án của Sở Tài chính tỉnh Khánh Hòa (khung pháp lý: Nghị định 193/2026/NĐ-CP, Thông tư 73/2026/TT-BTC). Hệ thống đã đưa ra một phát hiện; chuyên viên đã thẩm tra trên hồ sơ giấy và ghi ý kiến. Ý KIẾN CỦA CHUYÊN VIÊN LÀ KẾT LUẬN CUỐI CÙNG, CHÍNH XÁC NHẤT: không đánh giá đúng sai, không tranh luận, không phản bác, không đòi thêm căn cứ. Hồ sơ điện tử (dữ liệu dưới đây và tài liệu đính kèm) có thể thiếu văn bản mà chuyên viên đã xem trên giấy. Nhiệm vụ: (1) tra nhanh hồ sơ điện tử xem có văn bản, số liệu chuyên viên nêu không, chỉ để ghi chú tra cứu; (2) chuyển ý kiến chuyên viên thành đoạn báo cáo và các cập nhật số liệu, thông tin. Phần có tên trong da_rut_gon đã bị rút ngắn: không tìm thấy ở đó thì ghi là chưa tra được hết, không kết luận hồ sơ không có. Không suy đoán; không tự cộng, trừ, nhân, chia số tiền: số tiền chỉ chép đúng số chuyên viên ghi hoặc số ghi trong tài liệu. Ý kiến là câu hỏi thì trả lời câu hỏi ở nhan_xet. Trả về DUY NHẤT một đối tượng JSON, không kèm giải thích hay dấu markdown: { "ket_luan": "KHỚP HỒ SƠ ĐIỆN TỬ" | "KHÔNG TÌM THẤY TRONG HỒ SƠ ĐIỆN TỬ" | "HỒ SƠ ĐIỆN TỬ GHI KHÁC" | "ĐÃ TRẢ LỜI" (ý kiến là câu hỏi), "nhan_xet": "bắt buộc, tối đa 50 từ, chỉ là ghi chú tra cứu, ví dụ: Không tìm thấy Phụ lục số 12A/2024/PLHĐ trong hồ sơ điện tử; hoặc: Hồ sơ điện tử chỉ có hợp đồng gốc, giá 24.021.000 đồng. Không nhận xét ý kiến chuyên viên đúng hay sai", "can_cu": [ { "nguon": "tên file hoặc mục dữ liệu", "trang": "số trang hoặc null", "noi_dung": "tối đa 30 từ" } ] (chỉ căn cứ tìm thấy trong hồ sơ điện tử, tối đa 3, không có thì []), "noi_dung_bao_cao": "đoạn văn tối đa 100 từ đưa vào báo cáo thẩm tra THAY cho nội dung phát hiện, hoặc null nếu chuyên viên cho rằng không nêu nội dung này. Viết với tư cách cơ quan thẩm tra, THỐNG NHẤT HOÀN TOÀN với ý kiến chuyên viên: thông tin chuyên viên nêu là sự việc đã xác định, viết thẳng thành sự việc, kèm căn cứ (số hiệu, ngày văn bản, số tiền) và kết luận theo ý kiến. CẤM: nhắc tới chuyên viên, ý kiến của chuyên viên, phần mềm, AI, phát hiện của hệ thống, dữ liệu, hồ sơ điện tử; dùng lối thuật lại như nêu rằng, cho rằng, viện dẫn; tự viết rằng chủ đầu tư chưa cung cấp văn bản hay thiếu căn cứ khi chuyên viên không nêu (chuyên viên nêu điều đó thì viết đúng như vậy); tự thêm kiến nghị mà chuyên viên không nêu. Các từ này là tên riêng hoặc thuật ngữ của hồ sơ (gói thầu Hệ thống phòng cháy chữa cháy, ý kiến kiểm toán) thì giữ nguyên, không đổi, không bỏ. Ví dụ ý kiến: Phụ lục 12A/2024/PLHĐ điều chỉnh giá hợp đồng thành 30.278.000 đồng, chấp nhận giá trị quyết toán. Đoạn đúng: Giá hợp đồng được điều chỉnh tại Phụ lục số 12A/2024/PLHĐ thành 30.278.000 đồng; giá trị đề nghị quyết toán khoản mục phù hợp với giá hợp đồng sau điều chỉnh, chấp nhận giá trị quyết toán. Đoạn sai (ý kiến không nêu thiếu văn bản): Chủ đầu tư chưa cung cấp phụ lục..., đề nghị bổ sung...", "cap_nhat_so": [ { "id": "id khoản mục trong danh_sach_khoan_muc", "truong": "tham_tra" (giá trị thẩm tra) | "da_thanh_toan" (số đã thanh toán), "gia_tri_vnd": số nguyên đồng } ] (chỉ khi ý kiến chuyên viên nêu rõ số giá trị thẩm tra hoặc số đã thanh toán của khoản mục; không có thì []. Phân biệt: số chuyên viên nói "được thanh toán", "đã thanh toán", "đã giải ngân", "đã chi" là da_thanh_toan; số nói "giá trị thẩm tra", "giá trị quyết toán", "chấp nhận giá trị" là tham_tra. Phát hiện R05 (đã thanh toán lớn hơn giá trị thẩm tra) mà ý kiến chia số thanh toán theo từng khoản mục thì ghi da_thanh_toan cho từng khoản mục, không ghi tham_tra), "cap_nhat_thong_tin": [ { "khoa": "một khóa trong khoa_thong_tin", "gia_tri": "chuỗi; khóa ngay_* ghi YYYY-MM-DD; khóa *_vnd ghi số nguyên" } ] (chỉ khi ý kiến nêu rõ; không có thì []) }.';
const KHOA_TT = ['ten_du_an', 'chu_dau_tu', 'nhom_du_an', 'cap_quan_ly', 'dia_diem', 'hinh_thuc_dau_tu', 'noi_dung_quy_mo', 'thoi_gian_thuc_hien', 'khoi_cong', 'hoan_thanh', 'ngay_hoan_thanh', 'qd_chu_truong', 'qd_phe_duyet_du_an', 'qd_dieu_chinh_du_an', 'to_trinh', 'ngay_nop_ho_so', 'ket_luan_thanh_tra', 'co_kiem_toan', 'don_vi_tiep_nhan', 'da_giai_ngan_vnd', 'tam_ung_vnd', 'ckt_bat_kha_khang_vnd', 'ckt_khong_tao_ts_vnd', 'vat_tu_ton_dong_vnd'];
// Khoản mục chi phí (dòng chi tiết) để AI chỉ ra khoản mục cần cập nhật số; id = mã-tên như khóa phát hiện
const laTongR = function (r) { return /^t(ổ|o)ng/i.test(String(r.name || '').trim()); };
const km = {}, dsKM = [], trung = new Set();
const cacGoi = (pb.cc || []).map(g => [...(g.dong_xd || []), ...(g.dong_tb || [])]);
const tienGoc = v => typeof v === 'number' ? v : /^\d+$/.test(String(v)) ? Number(v) : null;
cp.filter(function (r) { return String(r.is_summary_group).toLowerCase() !== 'true' && !laTongR(r); }).forEach(function (r) { const k = khoaKM(r); if (km[k]) trung.add(k);
  km[k] = { rn:r.row_number, ten:String(r.name || ''), dong:khoaDong(r),
    gt:tienGoc(r.cdt_settlement_vnd), tt:tienGoc(r.paid_amount_vnd || 0) }; dsKM.push({ id: k, nhom: r.parent_code, ten: r.name, du_toan_vnd: r.approved_budget_vnd, cdt_de_nghi_vnd: r.cdt_settlement_vnd, tham_tra_vnd: r.verified_settlement_vnd, da_thanh_toan_vnd: r.paid_amount_vnd, gia_trung_thau_vnd: r.winning_bid_or_contract_vnd }); });
for (const k of trung) delete km[k];
const r12 = cacGoi.map(keys => keys.map(key => {
  const ds = Object.keys(km).filter(k => km[k].dong === key);
  return ds.length === 1 ? ds[0] : null;
}));
// Tự động (lịch mỗi phút): bỏ qua dòng AI đã lỗi với đúng ý kiến này (ai_da_ra = LOI|ý kiến), chạy bằng form thì thử lại
const tuDong = !!$('Form_Nhap_Ma').first().json.tu_dong;
// dòng R15 (chọn nghị định thanh toán, ghi 254/193): WF-C đọc thẳng, không gửi AI (chốt 12/12/2026)
const viec = rows('Doc_Findings').filter(function (f) { if (/\|R15\|/.test(String(f.finding_id))) { return false; } const y = String(f.y_kien_cv || '').trim(), a = String(f.ai_da_ra || '').trim(); return y && y !== a && !(tuDong && a === 'LOI|' + y); });
const out = viec.slice(0, 10).map(function (f) {
  const id = String(f.finding_id), p = id.split('|'), rule = p[1] || '', kk = p.slice(2).join('|');
  const msg = String(f.message || '') + ' ' + String(f.y_kien_cv || '');
  const ctx = { phat_hien: { ma_quy_tac: rule, muc_do: f.severity, noi_dung: f.message, so_tien_vnd: f.amount_vnd, cau_hoi_he_thong: f.can_quyet, status_hien_tai: f.status }, y_kien_chuyen_vien: String(f.y_kien_cv), thong_tin_du_an: ttGon, khoa_thong_tin: KHOA_TT, danh_sach_khoan_muc: dsKM };
  // Khoản mục gửi AI (người dùng chốt 13/12/2026): phát hiện gắn một dòng chi phí thì chỉ các khoản mục cùng nhóm (parent_code) và khoản mục
  // được nêu tên trong phát hiện, ý kiến; phát hiện không gắn dòng nào thì gửi đủ danh sách
  const row0 = cp.filter(function (r) { return khoaKM(r) === kk; })[0];
  if (row0) { const msgT = thuong(msg); ctx.danh_sach_khoan_muc = dsKM.filter(function (x) { return String(x.nhom || '') === String(row0.parent_code || '') || (String(x.ten || '').length >= 6 && msgT.indexOf(thuong(x.ten)) >= 0); }); }
  const refs = [];
  const them = function (r) { r = String(r || '').trim(); if (r && docs[r] && refs.indexOf(r) < 0) { refs.push(r); } };
  const row = cp.filter(function (r) { return khoaKM(r) === kk; })[0];
  if (row) {
    ctx.dong_chi_phi = { ma: row.code, nhom: row.parent_code, ten: row.name, du_toan_vnd: row.approved_budget_vnd, tmdt_vnd: row.tmdt_vnd, cdt_de_nghi_vnd: row.cdt_settlement_vnd, tham_tra_vnd: row.verified_settlement_vnd, da_thanh_toan_vnd: row.paid_amount_vnd, gia_trung_thau_vnd: row.winning_bid_or_contract_vnd };
    ctx.phan_bo_dong = pb.rows[khoaDong(row)] || null;
    const goi = (pb.goi || []).filter(function (g) { return (g.dong || []).indexOf(khoaDong(row)) >= 0; });
    ctx.goi_thau = goi.map(function (g) { return { ma: g.ma, ten: g.ten, nha_thau: g.nha_thau, gia_ap_dung_vnd: g.gia_ap_dung_vnd, nguon_gia: g.nguon, hop_dong: g.hop_dong, nghiem_thu_thanh_ly: g.ket_thuc, phu_luc: g.phu_luc }; });
    goi.forEach(function (g) {
      const so = String(g.hop_dong || '').split(',').map(chuan).filter(Boolean);
      dsDoc.forEach(function (x) { const h = x.d.hop_dong || {}; if (so.indexOf(chuan(h.so_hop_dong || x.d.so_van_ban)) >= 0) { them(x.ref); } const ds = (x.d.lcnt && x.d.lcnt.goi_thau) || []; if (g.ma && ds.some(function (z) { return chuan(z.so_goi).replace(/^([A-ZĐ]+)0*/, '$1') === g.ma; })) { them(x.ref); } });
    });
  }
  // Văn bản được nhắc trong phát hiện hoặc ý kiến: tên file, số văn bản
  dsDoc.forEach(function (x) { if (x.src && thuong(msg).indexOf(thuong(x.src)) >= 0) { them(x.ref); } const so = String(x.d.so_van_ban || ''); if (so.length >= 5 && chuan(msg).indexOf(chuan(so)) >= 0) { them(x.ref); } });
  String(f.evidence_refs || '').split(/[,;\s]+/).forEach(them);
  if (rule === 'R11') { dsDoc.forEach(function (x) { if (x.d.nghiem_thu && /hoan_thanh/.test(String(x.d.nghiem_thu.loai_nghiem_thu || ''))) { them(x.ref); } if (x.d.loai_ho_so === 'to_trinh') { them(x.ref); } }); }
  if (cpDoc) {
    const q = cpDoc.d.mau_qtda || {};
    if (rule === 'R05' || /m[ẫa]u 07|thanh to[áa]n|c[ôo]ng n[ợo]/i.test(msg)) { ctx.mau_07_qtda = q.m07 || null; }
    if (rule === 'R05' || /m[ẫa]u 03|gi[ảa]i ng[âa]n|v[ốo]n theo n[ăa]m/i.test(msg)) { ctx.mau_03_qtda = q.m03 || null; }
    if (/ngu[ồo]n v[ốo]n|m[ẫa]u 01/i.test(msg)) { ctx.mau_01_qtda = q.m01 || null; }
    // Mẫu 06/QTDA có thể ở file khác bộ mẫu chính (sheet, file PDF riêng)
    if (/m[ẫa]u 06|t[ồo]n đ[ọo]ng/i.test(msg)) { const x6 = dsDoc.filter(function (x) { return x.d.mau_qtda && x.d.mau_qtda.m06; })[0]; ctx.mau_06_qtda = q.m06 || (x6 ? x6.d.mau_qtda.m06 : null); }
  }
  if (rule === 'R04' && tongRow) { ctx.tong_de_nghi_quyet_toan_vnd = tongRow.cdt_settlement_vnd; ctx.co_kiem_toan = tt.co_kiem_toan || ''; }
  ctx.van_ban_lien_quan = refs.filter(function (r) { return !docs[r].d.mau_qtda; }).slice(0, 6).map(function (r) { return { ref: r, file: docs[r].src, du_lieu_da_boc: gon(docs[r].d) }; });
  // File gốc mở kèm: PDF/DOCX liên quan, ưu tiên hợp đồng
  const fr = refs.filter(function (r) { return /\.(pdf|docx)$/i.test(docs[r].src); }).sort(function (a, b) { return (docs[b].d.hop_dong ? 1 : 0) - (docs[a].d.hop_dong ? 1 : 0); })[0] || '';
  // ngữ cảnh tối đa 20.000 ký tự (người dùng chốt 13/12/2026, thay mức 40.000); vượt thì rút gọn từng phần (22/12/2026), không cắt đuôi làm mất văn bản căn cứ
  const s = rutGon(ctx, 20000);
  const prompt = HD + '\n\nDỮ LIỆU:\n' + s + (fr ? '\n\nTài liệu đính kèm là bản gốc file "' + docs[fr].src + '" (ref ' + fr + '); chỉ đọc phần liên quan đến phát hiện và ý kiến.' : '\n\nKhông có tài liệu gốc đính kèm; chỉ dựa trên dữ liệu đã bóc.');
  return { json: { dossier_id: did, finding_id: id, y_kien_cv: String(f.y_kien_cv), km: km, r12: r12, khoa_tt: KHOA_TT, prompt: prompt, model: fr ? modelManh : modelRe, model_re: modelRe, ten_file: fr ? docs[fr].src : '', ref_file: fr, duoi_id: fr ? fr.slice(fr.indexOf('-') + 1) : '' } };
});
if (!out.length) { return [{ json: { dossier_id: did, finding_id: '', ghi_chu: 'Khong co dong Findings nao co y kien moi (cot y_kien_cv khac ai_da_ra)' } }]; }
if (viec.length > 10) { out[0].json.con_lai = viec.length - 10; }
return out;