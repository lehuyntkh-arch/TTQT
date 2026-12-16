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
// Lần 1 bằng mô hình rẻ: đọc lại bằng MODEL_MANH nếu lỗi hoặc là văn bản quan trọng (hợp đồng, phụ lục, QĐ dự án, KQ LCNT, mẫu QTDA)
// du_toan: bảng tổng hợp và bảng tính chi tiết dự toán nhiều dòng số, đọc bằng mô hình mạnh (người dùng chốt 02/12/2026)
const QT = ['hop_dong', 'phu_luc_hop_dong', 'quyet_dinh_du_an', 'ket_qua_lcnt', 'mau_01_qtda', 'mau_03_qtda', 'mau_05_qtda', 'du_toan'];
const laQT = !!(data && (QT.indexOf(String(data.loai_ho_so || '')) >= 0
  || (data.phap_ly && ['phe_duyet_du_an', 'ket_qua_lua_chon_nha_thau'].indexOf(String(data.phap_ly.loai_van_ban || '')) >= 0)
  || (data.kbnn && String(data.kbnn.loai || '') === 'tong_hop_quyet_toan')));
const canManh = !lan2 && (cfg.MODEL_BOC || cfg.MODEL_RE) !== cfg.MODEL_MANH && !!cfg.MODEL_MANH && (!!loi || laQT);
const ra = { json: { ctx: ctx, nguon: 'gemini_van_ban', data: data, loi: loi, flags: flags, token_vao: tv, token_ra: tr, tp_vao: tpv, tp_ra: tpr, mo_hinh: moHinh, can_manh: canManh, ly_do_manh: canManh ? (loi ? 'loi' : 'van_ban_quan_trong') : null } };
if (canManh) { ra.binary = ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first().binary; }
return [ra];
