// Chon_Sheet đã chọn sheet bảng chi phí (theo phân loại sheet của Gemini) và bản đồ cột; Gemini_Nhan_Dien_Cot nay phân loại cả file
const mb = $('Chon_Sheet').first().json;
const ctx = mb.ctx;
const j = $input.first().json;
const c0 = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') { text = j.text; }
else if (c0.content && Array.isArray(c0.content.parts)) { text = c0.content.parts.map(function (p) { return p.text || ''; }).join(''); }
const u = j.usageMetadata || {};
const tokVao = u.promptTokenCount || 0;
const tokRa = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
let loi = mb.loi || null;
let map = null;
// Mẫu 04/QTDA (Thông tư 73/2026/TT-BTC): vị trí cột lấy theo dòng đánh số cột của mẫu, không phụ thuộc Gemini
if (!loi && mb.ban_do_co_dinh) { map = Object.assign({ doc_group: 'CHI_PHI', ten_mau: '04/QTDA' }, mb.ban_do_co_dinh); }
else if (!loi) {
  if (j.error) { loi = String(j.error.message || j.error); }
  else if (!text) { loi = 'Gemini khong tra ve ban do cot'; }
  else {
    try { map = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
    catch (e) { loi = 'Khong parse duoc ban do cot'; }
  }
}
if (loi || !map) {
  return [{ json: { ctx: ctx, nguon: 'excel', data: mb.mau_qtda ? { doc_group: 'KBNN_CONG_NO_TAI_SAN', ten_mau: 'QTDA', mau_qtda: mb.mau_qtda, danh_sach_mau: mb.danh_sach_mau || [], rows: [], uncertain_fields: [], risk_hint: null } : null, loi: loi || 'Khong co ban do cot', flags: [], token_vao: tokVao, token_ra: tokRa, tp_vao: tokVao, tp_ra: tokRa } }];
}
const str = function (v) { return (v === null || v === undefined) ? '' : String(v).replace(/\s+/g, ' ').trim(); };
const toVnd = function (v) {
  if (v === null || v === undefined || typeof v === 'boolean') { return null; }
  if (typeof v === 'number') { return Math.round(v); }
  let s = String(v).trim();
  if (s === '') { return null; }
  const am = (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') || s.charAt(0) === '-';
  s = s.replace(/,[0-9]{1,2}$/, '');
  const so = s.replace(/[^0-9]/g, '');
  if (so === '') { return null; }
  const n = parseInt(so, 10);
  return am ? -n : n;
};
const col = map.cot || {};
const cell = function (r, k) { const idx = col[k]; return Number.isInteger(idx) ? r[idx] : null; };
const bat = Number.isInteger(map.dong_du_lieu_dau) ? map.dong_du_lieu_dau : 0;
const mt = mb.ma_tran;
const laLaMa = function (c) { return /^[IVXL]+\.?$/i.test(c); };
const laSo = function (c) { return /^[0-9]+([.][0-9]+)*\.?$/.test(c); };
const maTiep = function (tu) {
  for (let k = tu + 1; k < mt.length; k++) {
    const c = str(cell(mt[k], 'code'));
    const n = str(cell(mt[k], 'name'));
    if (c !== '' || n !== '') { return c; }
  }
  return '';
};
// Dòng không phải khoản mục chi phí trong bảng CĐT lập: lịch sử tạm ứng/thanh toán, dòng "+" diễn giải, dòng lặp lại tên dòng trên
const dongThanhToan = /^(tạm ứng|thu hồi tạm ứng|hoàn ứng|thanh toán\b|thanh toán \(|quyết toán \(|giải ngân|đợt \d)/i;
const recs = [];
const boQua = [];
let tong = null;
let cha = '';
let tenTruoc = '';
for (let i = bat; i < mt.length; i++) {
  const r = mt[i] || [];
  const rec = {
    code: str(cell(r, 'code')).replace(/\.$/, ''),
    name: str(cell(r, 'name')),
    tmdt_vnd: toVnd(cell(r, 'tmdt_vnd')),
    approved_budget_vnd: toVnd(cell(r, 'approved_budget_vnd')),
    winning_bid_or_contract_vnd: toVnd(cell(r, 'winning_bid_or_contract_vnd')),
    cdt_settlement_vnd: toVnd(cell(r, 'cdt_settlement_vnd')),
    verified_settlement_vnd: toVnd(cell(r, 'verified_settlement_vnd')),
    paid_amount_vnd: toVnd(cell(r, 'paid_amount_vnd')),
    variance_reason: str(cell(r, 'variance_reason')) || null,
    parent_code: '',
    is_summary_group: false
  };
  if (rec.code === '' && rec.name === '' && rec.cdt_settlement_vnd === null && rec.approved_budget_vnd === null) { continue; }
  // dòng Tổng gộp ô Số TT + Nội dung: chữ "Tổng số" nằm ở cột mã
  if (rec.name === '' && /^t(ổ|o)ng/i.test(rec.code)) { rec.name = rec.code; rec.code = ''; }
  if (rec.name === '' || /ngày\s+\d*\s*tháng/i.test(rec.name)) { continue; }
  if (/^(người lập|kế toán|ghi chú|chủ đầu tư)/i.test(rec.name) || /^(người lập|ghi chú)/i.test(rec.code)) { break; }
  const ten = rec.name.toLowerCase();
  if (ten.indexOf('tổng') === 0 || ten.indexOf('tong') === 0) {
    rec.is_summary_group = true;
    if (tong === null) { tong = rec; }
    recs.push(rec);
    continue;
  }
  if (dongThanhToan.test(rec.name)) { boQua.push(rec.name); continue; }
  if (/^\+/.test(rec.name)) { boQua.push(rec.name); continue; }
  if (rec.code === '' && tenTruoc && rec.name.slice(0, 25).toLowerCase() === tenTruoc.slice(0, 25).toLowerCase()) { boQua.push(rec.name); continue; }
  tenTruoc = rec.name;
  if (laLaMa(rec.code)) {
    rec.code = rec.code.replace(/\.$/, '');
    cha = rec.code;
    // dòng con có mã dạng II.1, III.2 (06/12/2026: TEST-DS07 mục II Xây dựng / II.1 Chi phí xây dựng bị cộng hai lần)
    rec.is_summary_group = laSo(maTiep(i)) || maTiep(i) === '' || String(maTiep(i)).indexOf(rec.code + '.') === 0;
    if (rec.is_summary_group) {
      // nhóm không có dòng con có mã: dòng con không mã (vd "Chi phí quản lý dự án") vẫn là chi tiết
      let coCon = false;
      for (let k = i + 1; k < mt.length; k++) { const c = str(cell(mt[k], 'code')); const n = str(cell(mt[k], 'name')); if (laLaMa(c)) break; if (n !== '' && !dongThanhToan.test(n) && !/^\+/.test(n)) { coCon = true; break; } }
      rec.is_summary_group = coCon;
    }
  } else {
    rec.parent_code = cha;
  }
  recs.push(rec);
}
const cong = function (khoa) {
  let s = 0;
  let dem = 0;
  recs.forEach(function (r) {
    if (!r.is_summary_group && r[khoa] !== null) { s = s + r[khoa]; dem = dem + 1; }
  });
  return dem > 0 ? s : null;
};
const tongChiTiet = {
  approved_budget_vnd: cong('approved_budget_vnd'),
  cdt_settlement_vnd: cong('cdt_settlement_vnd'),
  verified_settlement_vnd: cong('verified_settlement_vnd'),
  paid_amount_vnd: cong('paid_amount_vnd')
};
const flags = [];
if (tong) {
  ['cdt_settlement_vnd', 'verified_settlement_vnd'].forEach(function (k) {
    if (tong[k] !== null && tongChiTiet[k] !== null && tong[k] !== tongChiTiet[k]) {
      flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Cot ' + k + ': tong cac dong chi tiet = ' + tongChiTiet[k] + ', dong tong cua bang = ' + tong[k] + ', lech ' + (tongChiTiet[k] - tong[k]) });
    }
  });
} else {
  flags.push({ loai: 'KHONG_CO_DONG_TONG', mo_ta: 'Khong tim thay dong tong de doi chieu' });
}
if (boQua.length) { flags.push({ loai: 'GHI_CHU', mo_ta: 'Bo qua ' + boQua.length + ' dong khong phai khoan muc chi phi (tam ung, thanh toan tung dot, dong dien giai "+", dong lap): ' + boQua.slice(0, 6).join('; ') }); }
if (recs.length === 0) { flags.push({ loai: 'MANUAL', mo_ta: 'Khong doc duoc dong du lieu nao theo ban do cot' }); }
// Đối chiếu chéo giữa các mẫu trong cùng bộ hồ sơ CĐT (Mẫu 01, 03, 04/QTDA)
const mq = mb.mau_qtda || null;
if (mq && mq.m01) {
  const t01 = mq.m01.tong_de_nghi_vnd;
  const t04 = tong ? tong.cdt_settlement_vnd : tongChiTiet.cdt_settlement_vnd;
  if (t01 !== null && t04 !== null && t01 !== t04) flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 01/QTDA de nghi quyet toan ' + t01 + ' khac bang chi tiet (' + (mb.ten_sheet || '') + ') ' + t04 + ', lech ' + (t04 - t01) });
}
if (mq && mq.m01 && mq.m03 && mq.m03.luy_ke) {
  const a = mq.m01.tong_giai_ngan_vnd, b = mq.m03.luy_ke.da_giai_ngan_vnd;
  if (a !== null && b !== null && a !== b) flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'So da giai ngan Mau 01/QTDA ' + a + ' khac Mau 03/QTDA ' + b });
}
if (mq && mq.m03) {
  const lk = mq.m03.luy_ke || {};
  if (lk.da_giai_ngan_vnd !== null && lk.da_giai_ngan_kbnn_vnd !== null && lk.da_giai_ngan_vnd !== undefined && lk.da_giai_ngan_kbnn_vnd !== undefined && lk.da_giai_ngan_vnd !== lk.da_giai_ngan_kbnn_vnd) flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 03/QTDA: so giai ngan cua CDT ' + lk.da_giai_ngan_vnd + ' khac so cua co quan thanh toan ' + lk.da_giai_ngan_kbnn_vnd });
  const sn = (mq.m03.theo_nam || []).reduce(function (s, n) { return s + (n.da_giai_ngan_vnd || 0); }, 0);
  if (lk.da_giai_ngan_vnd !== null && lk.da_giai_ngan_vnd !== undefined && (mq.m03.theo_nam || []).length && sn !== lk.da_giai_ngan_vnd) flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 03/QTDA: tong giai ngan cac nam ' + sn + ' khac luy ke ' + lk.da_giai_ngan_vnd + ' (thieu hoac thua dong nam?)' });
}
return [{ json: { ctx: ctx, nguon: 'excel', loi: null, flags: flags, token_vao: tokVao, token_ra: tokRa, tp_vao: j._nhanh === 'mien_phi' ? 0 : tokVao, tp_ra: j._nhanh === 'mien_phi' ? 0 : tokRa, data: {
  doc_group: map.doc_group || 'CHI_PHI',
  ten_mau: map.ten_mau || null,
  ghi_chu: map.ghi_chu || null,
  ten_sheet: mb.ten_sheet || null,
  so_dong_nguon: mt.length,
  rows: recs,
  tong_chi_tiet: tongChiTiet,
  dong_tong: tong,
  gia_tri_vnd: tong ? tong.cdt_settlement_vnd : tongChiTiet.cdt_settlement_vnd,
  mau_qtda: mq,
  danh_sach_mau: mb.danh_sach_mau || [],
  uncertain_fields: [],
  risk_hint: null
} } }];
