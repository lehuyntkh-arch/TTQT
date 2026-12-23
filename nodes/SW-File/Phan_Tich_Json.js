const ctx = $('Gop_Config').first().json;
const cfg = ctx.cfg || {};
// Lần 2: kết quả đọc lại bằng MODEL_MANH (sau Can_Doc_Manh) quay về đây
let lan2 = false;
try { lan2 = $('Can_Doc_Manh').isExecuted === true; } catch (e) { lan2 = false; }
const j = $input.first().json;
// Nhánh gọi: Gemini_Boc_Tach_Free (khóa miễn phí, Kiem_Free gắn _nhanh; lỗi hạn mức phút thì Cho_Free_Tach chờ rồi gọi lại) hoặc Gemini_Boc_Tach (khóa trả phí)
const nhanh = j._nhanh === 'mien_phi' ? 'mien_phi' : 'tra_phi';
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') { text = j.text; }
else if (c.content && Array.isArray(c.content.parts)) { text = c.content.parts.map(function (p) { return p.text || ''; }).join(''); }
const u = j.usageMetadata || {};
const tokVao = u.promptTokenCount || Math.max((u.totalTokenCount || 0) - (u.candidatesTokenCount || 0) - (u.thoughtsTokenCount || 0), 0);
const tokRa = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
const fr = c.finishReason || j.finishReason || null;
// Sua cac loi JSON hay gap cua mo hinh: rao markdown, dau phay thua, xuong dong trong chuoi, dau " chua escape trong chuoi
function suaJson(s) {
  s = s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1);
  let o = '', trong = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (trong) {
      if (ch === '\\') {
        // escape hợp lệ giữ nguyên; \u thiếu chữ số hex (mô hình viết hỏng, vd \u1ecệ) hoặc escape lạ thì bỏ
        const nx = s[i + 1] || '';
        if (nx === 'u') { const h = s.slice(i + 2, i + 6); if (/^[0-9a-fA-F]{4}$/.test(h)) { o += s.slice(i, i + 6); i += 5; continue; } i += 1 + h.match(/^[0-9a-fA-F]*/)[0].length; continue; }
        if ('"\\/bfnrt'.indexOf(nx) >= 0 && nx) { o += ch + nx; i++; continue; }
        continue;
      }
      if (ch === '\n' || ch === '\r' || ch === '\t') { o += ' '; continue; }
      if (ch === '"') {
        let k = i + 1; while (k < s.length && /\s/.test(s[k])) { k++; }
        const sau = s[k];
        if (sau === ',' || sau === ':' || sau === '}' || sau === ']' || k >= s.length) { trong = false; o += ch; }
        else { o += '\\"'; }
        continue;
      }
      o += ch;
    } else {
      if (ch === '"') { trong = true; }
      o += ch;
    }
  }
  return o.replace(/,\s*([}\]])/g, '$1');
}
let data = null;
let loi = null;
const flags = [];
if (j.error) { loi = 'Loi goi Gemini: ' + String(j.error.message || j.error); }
else if (!text) { loi = 'Loi goi Gemini: khong tra ve noi dung' + (fr ? ' (finishReason ' + fr + ')' : ''); }
else {
  const tho = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  try { data = JSON.parse(tho); }
  catch (e1) {
    try { data = JSON.parse(suaJson(text)); flags.push({ loai: 'GHI_CHU', mo_ta: 'JSON tu Gemini bi loi cu phap, da tu sua; nen doi chieu lai voi file' }); }
    catch (e2) {
      loi = fr === 'MAX_TOKENS' ? 'Khong parse duoc JSON tu Gemini (het maxOutputTokens, can tang gioi han)' : 'Loi goi Gemini: tra ve JSON hong, can goi lai';
    }
  }
}
if (!loi && fr === 'MAX_TOKENS') { flags.push({ loai: 'MANUAL', mo_ta: 'Gemini dung vi het maxOutputTokens, ket qua co the thieu truong' }); }
let moHinh = (lan2 ? cfg.MODEL_MANH : (cfg.MODEL_BOC || cfg.MODEL_RE)) + ' ' + nhanh;
let tv = tokVao, tr = tokRa;
// Token của khóa trả phí (Gemini_TTQT) ghi riêng để Run_Log cho thấy chi phí thật (người dùng chốt 06/12/2026)
let tpv = nhanh === 'tra_phi' ? tokVao : 0, tpr = nhanh === 'tra_phi' ? tokRa : 0;
if (lan2) {
  // Cộng token lần đọc bằng mô hình rẻ; lần đọc mạnh hỏng mà lần rẻ đã có kết quả thì giữ kết quả rẻ
  const r1 = $('Can_Doc_Manh').first().json || {};
  tv += r1.token_vao || 0; tr += r1.token_ra || 0;
  tpv += r1.tp_vao || 0; tpr += r1.tp_ra || 0;
  if (loi && r1.data && !r1.loi) {
    data = r1.data; flags.length = 0;
    (r1.flags || []).forEach(function (f) { flags.push(f); });
    flags.push({ loai: 'GHI_CHU', mo_ta: 'Doc lai bang ' + cfg.MODEL_MANH + ' bi loi (' + loi.slice(0, 120) + '); dung ket qua ' + cfg.MODEL_RE + ', nen doi chieu voi file' });
    loi = null; moHinh = r1.mo_hinh || cfg.MODEL_RE;
  }
}
// Chuẩn hóa schema đầu ra từ Gemini (mã loại văn bản chuẩn, định dạng ngày YYYY-MM-DD, số nguyên đồng) (23/12/2026)
function soNguyen(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  const s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  const d = s.replace(/[^0-9]/g, ''); if (!d) return null;
  const n = Number(d); return am ? -n : n;
}
function chuanNgay(v) {
  if (!v) return v;
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : s;
}
function chuanMaLoai(l, ty) {
  let k = String(l || '').trim();
  const t = String(ty || '').toLowerCase();
  if (/^(ket_qua_lua_chon_nha_thau|chi_dinh_thau|phe_duyet_ket_qua_lcnt)$/.test(k)) k = 'ket_qua_lcnt';
  else if (/^(thiet_ke_du_toan|phe_duyet_du_toan|dieu_chinh_du_toan)$/.test(k)) k = 'du_toan';
  else if (/^(phe_duyet_chu_truong|dieu_chinh_chu_truong)$/.test(k)) k = 'chu_truong';
  else if (k === 'dieu_chinh') {
    if (/dự toán|thiết kế/.test(t)) k = 'du_toan';
    else if (/kế hoạch lựa chọn/.test(t)) k = 'ke_hoach_lcnt';
    else if (/chủ trương/.test(t)) k = 'chu_truong';
    else if (/dự án|nghiên cứu khả thi|kinh tế/.test(t)) k = 'dieu_chinh_du_an';
    else if (/hợp đồng/.test(t)) k = 'phu_luc_hop_dong';
  }
  return k;
}
function chuanHoaSchema(d) {
  if (!d || typeof d !== 'object') return;
  if (d.loai_ho_so) d.loai_ho_so = chuanMaLoai(d.loai_ho_so, d.trich_yeu);
  if (d.ngay_van_ban) d.ngay_van_ban = chuanNgay(d.ngay_van_ban);
  if (typeof d.gia_tri_vnd === 'string') { const n = soNguyen(d.gia_tri_vnd); if (n !== null) d.gia_tri_vnd = n; }
  if (d.hop_dong && typeof d.hop_dong === 'object') {
    if (d.hop_dong.ngay_hop_dong) d.hop_dong.ngay_hop_dong = chuanNgay(d.hop_dong.ngay_hop_dong);
    ['gia_tri_hop_dong_vnd', 'gia_tri_sau_phu_luc_vnd'].forEach(function (k) { if (typeof d.hop_dong[k] === 'string') { const n = soNguyen(d.hop_dong[k]); if (n !== null) d.hop_dong[k] = n; } });
    if (d.hop_dong.la_phu_luc && d.loai_ho_so === 'hop_dong') d.loai_ho_so = 'phu_luc_hop_dong';
  }
  if (Array.isArray(d.van_ban_dan_chieu)) {
    d.van_ban_dan_chieu.forEach(function (v) {
      if (!v || typeof v !== 'object') return;
      if (v.loai) v.loai = chuanMaLoai(v.loai, v.trich_yeu);
      if (v.ngay) v.ngay = chuanNgay(v.ngay);
    });
  }
}
// Kiểm tra chéo cộng tổng số liệu toán học (Checksum, sai số làm tròn ≤ 1.000 đ) (người dùng chốt 23/12/2026)
function kiemTraTongSoLieu(d) {
  const lech = [];
  if (!d || typeof d !== 'object') return lech;
  const SAI_SO = 1000;
  const fmtN = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  // 1. Cơ cấu tổng mức đầu tư
  if (d.thong_tin_du_an && d.thong_tin_du_an.co_cau && typeof d.thong_tin_du_an.co_cau === 'object') {
    const tong = soNguyen(d.thong_tin_du_an.tong_muc_dau_tu_vnd);
    const cc = d.thong_tin_du_an.co_cau;
    const keys = ['boi_thuong_vnd', 'xay_dung_vnd', 'thiet_bi_vnd', 'quan_ly_du_an_vnd', 'tu_van_vnd', 'khac_vnd', 'du_phong_vnd'];
    const vals = keys.map(function (k) { return soNguyen(cc[k]); }).filter(function (v) { return v !== null; });
    if (tong && tong > 0 && vals.length >= 2) {
      const s = vals.reduce(function (a, b) { return a + b; }, 0);
      if (Math.abs(s - tong) > SAI_SO) lech.push('Co cau TMĐT cong ' + fmtN(s) + ' khac tong TMĐT ' + fmtN(tong) + ' (lech ' + fmtN(s - tong) + ')');
    }
  }
  // 2. Bảng dự toán (tổng các khoản mục cấp 1 vs tổng dự toán)
  if (d.du_toan && Array.isArray(d.du_toan.hang_muc)) {
    const tong = soNguyen(d.du_toan.tong_du_toan_vnd);
    const cap1 = d.du_toan.hang_muc.filter(function (r) { return r && !r.cha && !/^t(ổ|o)ng/i.test(String(r.ten || '').trim()) && soNguyen(r.gia_tri_vnd) !== null; });
    if (tong && tong > 0 && cap1.length >= 2) {
      const s = cap1.reduce(function (a, r) { return a + soNguyen(r.gia_tri_vnd); }, 0);
      if (Math.abs(s - tong) > SAI_SO) lech.push('Du toan: cong ' + cap1.length + ' khoan muc cap 1 = ' + fmtN(s) + ' khac tong du toan ' + fmtN(tong) + ' (lech ' + fmtN(s - tong) + ')');
    }
  }
  // 3. Cơ cấu giá hợp đồng / phụ lục
  if (d.hop_dong && d.hop_dong.co_cau_gia && typeof d.hop_dong.co_cau_gia === 'object') {
    const h = d.hop_dong, cc = h.co_cau_gia;
    const giaGoc = (h.la_phu_luc ? soNguyen(h.gia_tri_sau_phu_luc_vnd) : null) || soNguyen(h.gia_tri_hop_dong_vnd);
    const vals = ['xay_dung_vnd', 'thiet_bi_vnd', 'khac_vnd'].map(function (k) { return soNguyen(cc[k]); }).filter(function (v) { return v !== null; });
    if (giaGoc && giaGoc > 0 && vals.length >= 2) {
      const s = vals.reduce(function (a, b) { return a + b; }, 0);
      if (Math.abs(s - giaGoc) > SAI_SO) lech.push('Co cau gia hop dong cong ' + fmtN(s) + ' khac gia tri hop dong ' + fmtN(giaGoc) + ' (lech ' + fmtN(s - giaGoc) + ')');
    }
  }
  // 4. Biểu Mẫu 01 / 03 / 05 đọc trực tiếp
  if (d.mau_01 && Array.isArray(d.mau_01.chi_phi)) {
    const tong = soNguyen(d.mau_01.tong_de_nghi_vnd);
    const dong = d.mau_01.chi_phi.filter(function (r) { return r && !/^t(ổ|o)ng/i.test(String(r.ten || '').trim()) && soNguyen(r.de_nghi_vnd) !== null; });
    if (tong && tong > 0 && dong.length >= 2) {
      const s = dong.reduce(function (a, r) { return a + soNguyen(r.de_nghi_vnd); }, 0);
      if (Math.abs(s - tong) > SAI_SO) lech.push('Mau 01/QTDA: cong chi phi ' + fmtN(s) + ' khac tong de nghi ' + fmtN(tong) + ' (lech ' + fmtN(s - tong) + ')');
    }
  }
  if (d.mau_03 && d.mau_03.luy_ke && Array.isArray(d.mau_03.theo_nam)) {
    const tong = soNguyen(d.mau_03.luy_ke.da_giai_ngan_vnd);
    const nam = d.mau_03.theo_nam.filter(function (r) { return r && soNguyen(r.da_giai_ngan_vnd) !== null; });
    if (tong && tong > 0 && nam.length >= 2) {
      const s = nam.reduce(function (a, r) { return a + soNguyen(r.da_giai_ngan_vnd); }, 0);
      if (Math.abs(s - tong) > SAI_SO) lech.push('Mau 03/QTDA: cong giai ngan cac nam ' + fmtN(s) + ' khac luy ke ' + fmtN(tong) + ' (lech ' + fmtN(s - tong) + ')');
    }
  }
  if (d.mau_05 && Array.isArray(d.mau_05.tai_san)) {
    const tong = soNguyen(d.mau_05.tong_nguyen_gia_vnd);
    const ts = d.mau_05.tai_san.filter(function (r) { return r && soNguyen(r.nguyen_gia_vnd) !== null; });
    if (tong && tong > 0 && ts.length >= 2) {
      const s = ts.reduce(function (a, r) { return a + soNguyen(r.nguyen_gia_vnd); }, 0);
      if (Math.abs(s - tong) > SAI_SO) lech.push('Mau 05/QTDA: cong nguyen gia tai san ' + fmtN(s) + ' khac tong ' + fmtN(tong) + ' (lech ' + fmtN(s - tong) + ')');
    }
  }
  // 5. Báo cáo kiểm toán
  if (d.kiem_toan && typeof d.kiem_toan === 'object') {
    const kt = d.kiem_toan, dn = soNguyen(kt.gia_tri_de_nghi_vnd), gt = soNguyen(kt.gia_tri_kiem_toan_vnd), cl = soNguyen(kt.chenh_lech_vnd);
    if (dn !== null && gt !== null && cl !== null && Math.abs(Math.abs(dn - gt) - Math.abs(cl)) > SAI_SO) {
      lech.push('Kiem toan: chenh lech ' + fmtN(cl) + ' khong khop de nghi (' + fmtN(dn) + ') - kiem toan (' + fmtN(gt) + ')');
    }
    if (Array.isArray(kt.chi_tiet) && gt && gt > 0) {
      const dong = kt.chi_tiet.filter(function (r) { return r && !/^t(ổ|o)ng/i.test(String(r.khoan_muc || '').trim()) && soNguyen(r.gia_tri_kiem_toan_vnd) !== null; });
      if (dong.length >= 2) {
        const s = dong.reduce(function (a, r) { return a + soNguyen(r.gia_tri_kiem_toan_vnd); }, 0);
        if (Math.abs(s - gt) > SAI_SO) lech.push('Kiem toan: cong chi tiet ' + fmtN(s) + ' khac tong kiem toan ' + fmtN(gt) + ' (lech ' + fmtN(s - gt) + ')');
      }
    }
  }
  return lech;
}
if (data) chuanHoaSchema(data);
const lechTong = data ? kiemTraTongSoLieu(data) : [];
// Lần 1 bằng mô hình rẻ: đọc lại bằng MODEL_MANH nếu lỗi, lệch tổng số liệu (Checksum) hoặc là văn bản quan trọng (hợp đồng, phụ lục, QĐ dự án, KQ LCNT, mẫu QTDA)
// du_toan: bảng tổng hợp và bảng tính chi tiết dự toán nhiều dòng số, đọc bằng mô hình mạnh (người dùng chốt 02/12/2026)
const QT = ['hop_dong', 'phu_luc_hop_dong', 'quyet_dinh_du_an', 'ket_qua_lcnt', 'mau_01_qtda', 'mau_03_qtda', 'mau_05_qtda', 'du_toan'];
const laQT = !!(data && (QT.indexOf(String(data.loai_ho_so || '')) >= 0
  || (data.phap_ly && ['phe_duyet_du_an', 'ket_qua_lua_chon_nha_thau'].indexOf(String(data.phap_ly.loai_van_ban || '')) >= 0)
  || (data.kbnn && String(data.kbnn.loai || '') === 'tong_hop_quyet_toan')));
const coLechTong = lechTong.length > 0;
const canManh = !lan2 && (cfg.MODEL_BOC || cfg.MODEL_RE) !== cfg.MODEL_MANH && !!cfg.MODEL_MANH && (!!loi || laQT || coLechTong);
if (!canManh && coLechTong) { flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Kiem tra cheo so lieu (Checksum): ' + lechTong.join('; ') + ' (kiem tra lai so doc tu file goc)' }); }
const ra = { json: { ctx: ctx, nguon: 'gemini_van_ban', data: data, loi: loi, flags: flags, token_vao: tv, token_ra: tr, tp_vao: tpv, tp_ra: tpr, mo_hinh: moHinh, can_manh: canManh, ly_do_manh: canManh ? (loi ? 'loi' : (coLechTong ? 'lech_tong_so_lieu' : 'van_ban_quan_trong')) : null } };
if (canManh) { ra.binary = ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first().binary; }
return [ra];
