// Ghép bảng khối lượng chi tiết (Gemini_Boc_KL, MODEL_MANH) vào kết quả bóc tách của file: data.kl -> Exact_Store
// WF-0 dựng tab Khoi_Luong (hợp đồng + phụ lục) và Nghiem_Thu (biên bản) từ data.kl; WF-B đối chiếu (R13)
const base = JSON.parse(JSON.stringify($('Can_Boc_KL').first().json));
const j = $input.first().json || {};
const cfg = (base.ctx && base.ctx.cfg) || {};
const c0 = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') { text = j.text; }
else if (c0.content && Array.isArray(c0.content.parts)) { text = c0.content.parts.map(function (p) { return p.text || ''; }).join(''); }
const u = j.usageMetadata || {};
base.token_vao = (base.token_vao || 0) + (u.promptTokenCount || 0);
base.token_ra = (base.token_ra || 0) + (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
// Gemini_Boc_KL_Free (khóa miễn phí, Kiem_Free_KL gắn _nhanh) hoặc Gemini_Boc_KL (khóa trả phí): chỉ đếm token trả phí khi đi nhánh trả phí
const mienPhi = j._nhanh === 'mien_phi';
if (!mienPhi) { base.tp_vao = (base.tp_vao || 0) + (u.promptTokenCount || 0); base.tp_ra = (base.tp_ra || 0) + (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0); }
const fr = c0.finishReason || j.finishReason || null;
base.flags = Array.isArray(base.flags) ? base.flags : [];
const mh = String(cfg.MODEL_MANH || '').replace('models/', '');
const loaiTxt = { hop_dong: 'hop dong', phu_luc_hop_dong: 'phu luc hop dong', nghiem_thu: 'bien ban nghiem thu' }[base._kl_loai] || base._kl_loai;
// Lấy trường đầu (trước "rows") và từng dòng rows còn nguyên vẹn: chịu được JSON bị cắt (MAX_TOKENS)
function layMang(s) {
  const out = [];
  const k = s.indexOf('"rows"'); if (k < 0) return out;
  let i = s.indexOf('[', k); if (i < 0) return out;
  i++;
  let sau = 0, bat = -1, trongChuoi = false;
  for (; i < s.length; i++) {
    const ch = s[i];
    if (trongChuoi) { if (ch === '\\') { i++; continue; } if (ch === '"') trongChuoi = false; continue; }
    if (ch === '"') { trongChuoi = true; continue; }
    if (ch === '[') { if (sau === 0) bat = i; sau++; }
    else if (ch === ']') {
      if (sau === 0) break;
      sau--;
      if (sau === 0 && bat >= 0) { try { out.push(JSON.parse(s.slice(bat, i + 1))); } catch (e) { try { out.push(JSON.parse(s.slice(bat, i + 1).replace(/[\n\r\t]/g, ' '))); } catch (e2) { /* bỏ dòng hỏng */ } } bat = -1; }
    }
  }
  return out;
}
let kq = null, loi = null, cat = fr === 'MAX_TOKENS';
if (j.error) { loi = String(j.error.message || j.error); }
else if (!text) { loi = 'khong tra ve noi dung' + (fr ? ' (' + fr + ')' : ''); }
else {
  try { kq = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
  catch (e1) {
    const dau = text.slice(text.indexOf('{'), Math.max(text.indexOf('"rows"'), 0));
    kq = {};
    try { kq = JSON.parse(dau.replace(/,\s*$/, '') + '}'); } catch (e2) { kq = {}; }
    kq.rows = layMang(text);
    cat = true;
    if (!kq.rows.length) { loi = 'JSON hong' + (fr === 'MAX_TOKENS' ? ' (het maxOutputTokens)' : ''); kq = null; }
  }
}
if (!kq) {
  base.flags.push({ loai: 'MANUAL', mo_ta: 'Chua boc duoc bang khoi luong chi tiet cua ' + loaiTxt + ' (' + mh + '): ' + loi + '. Xoa dong Exact_Store cua file nay (WF-X chi_ref_id) roi chay lai WF-0 de doc lai.' });
  delete base._kl_loai; delete base._kl_goi; delete base.can_manh; delete base.ly_do_manh;
  return [{ json: base }];
}
const tien = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  const s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  const d = s.replace(/[,.]\d{1,2}\)?$/, '').replace(/[^0-9]/g, ''); if (!d) return null;
  return am ? -Number(d) : Number(d);
};
const kl = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
  let s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/[^0-9.,]/g, '');
  if (/,/.test(s) && /\./.test(s)) { s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); }
  else if (/,/.test(s)) { s = s.replace(',', '.'); }
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) { s = s.replace(/\./g, ''); }
  const n = Number(s); if (!isFinite(n)) return null;
  return am ? -n : n;
};
const txt = function (v) { return (v === null || v === undefined || v === '') ? null : String(v).trim(); };
const LOAI = ['nhom', 'xl', 'tb', 'khac', 'tong'];
const TD = ['giu', 'tang', 'giam', 'moi', 'bo'];
const rows = (Array.isArray(kq.rows) ? kq.rows : []).filter(Array.isArray).map(function (r) {
  const lo = String(r[12] || '').toLowerCase();
  const td = String(r[11] || '').toLowerCase();
  return [txt(r[0]), txt(r[1]), txt(r[2]), txt(r[3]), kl(r[4]), tien(r[5]), tien(r[6]), kl(r[7]), kl(r[8]), kl(r[9]), tien(r[10]),
    TD.indexOf(td) >= 0 ? td : null, LOAI.indexOf(lo) >= 0 ? lo : (r[4] === null && r[6] === null ? 'nhom' : 'xl'), txt(r[13])];
}).filter(function (r) { return r[2] || r[6] !== null; });
const fl = base.flags;
if (kq.co_bang === false || !rows.length) {
  fl.push({ loai: 'GHI_CHU', mo_ta: 'Khong tim thay bang khoi luong chi tiet trong ' + loaiTxt + ' (' + mh + '); neu bang nam o file rieng thi kiem tra file do da duoc doc' });
}
if (cat) { fl.push({ loai: 'KL_CAT', mo_ta: 'Bang khoi luong cua ' + loaiTxt + ' bi cat (het maxOutputTokens hoac JSON hong), moi giu ' + rows.length + ' dong dau: tach file theo trang roi doc lai, hoac nhap bo sung vao Khoi_Luong/Nghiem_Thu' }); }
const tong = tien(kq.tong_bang_vnd);
if (rows.length && tong !== null && !cat) {
  const laNT = base._kl_loai === 'nghiem_thu';
  let s = 0, sLk = 0;
  rows.forEach(function (r) { if (r[12] === 'xl' || r[12] === 'tb' || r[12] === 'khac') { s += r[6] || 0; sLk += r[10] || 0; } });
  if (s !== tong && !(laNT && sLk === tong)) fl.push({ loai: 'SUM_MISMATCH', mo_ta: 'Bang khoi luong ' + loaiTxt + ': cong thanh tien cac dong ' + s + ' khac tong bang ghi ' + tong + ', lech ' + (s - tong) });
}
(Array.isArray(kq.uncertain) ? kq.uncertain : []).slice(0, 10).forEach(function (m) { fl.push({ loai: 'MISSING_FIELD', mo_ta: 'Bang khoi luong (' + loaiTxt + ') chua doc ro: ' + String(m).slice(0, 200) }); });
base.data = Object.assign({}, base.data, { kl: {
  loai: base._kl_loai, loai_goi: base._kl_goi,
  so_hop_dong: txt(kq.so_hop_dong), so_phu_luc: txt(kq.so_phu_luc), dot: txt(kq.dot_nghiem_thu),
  ngay: txt(kq.ngay), tu_ngay: txt(kq.tu_ngay), den_ngay: txt(kq.den_ngay), goi_thau: txt(kq.goi_thau),
  trang_bang: txt(kq.trang_bang), tong_bang_vnd: tong, tong_sau_thue_vnd: tien(kq.tong_sau_thue_vnd), cat: cat,
  cot: ['stt', 'ma_hieu', 'ten', 'don_vi', 'kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke', 'thay_doi', 'loai', 'nhom'],
  rows: rows
} });
base.mo_hinh = String(base.mo_hinh || '') + ' + khoi luong ' + mh + (mienPhi ? ' mien_phi' : ' tra_phi');
delete base._kl_loai; delete base._kl_goi; delete base.can_manh; delete base.ly_do_manh;
return [{ json: base }];
