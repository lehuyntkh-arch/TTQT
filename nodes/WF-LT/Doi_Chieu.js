// WF-LT Doi_Chieu (kế hoạch luu_tru_du_lieu B2, 20/12/2026): so bản hệ thống tạo (Ket_Qua) với bản chuyên viên chốt (hoàn chỉnh) của
// phụ lục (.xlsx), báo cáo, quyết định (.docx); mỗi chỗ khác một dòng cho tab Doi_Chieu của file lưu trữ. Không gửi AI, không tính số tiền.
// <ooxml>
// Khối hàm đọc/sửa OOXML dùng chung, GIỐNG HỆT ở SW-KT Doc_File và Ap_Sua (test/kiem_cau_truc.js so). Chỉ dùng pizzip.
// Mã ô/đoạn: Excel "Tên sheet!B5"; Word "P12" (thứ tự đoạn w:p trong word/document.xml, tính cả đoạn trong bảng, từ 1).
// Danh sách chỗ AI sửa trong Word bắt đầu bằng đoạn có chữ MOC_AI (đọc file thì dừng ở đó); Excel ở sheet SHEET_AI.
const MOC_AI = 'TTQT_AI_SUA', SHEET_AI = 'AI_Sua';
function xun(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-fA-F]+);/g, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&amp;/g, '&'); }
function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;'); }
function gon(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
// Các dãy chữ số theo thứ tự: sửa chữ không được làm đổi dãy này (số tiền, ngày, số hiệu văn bản chỉ chuyên viên sửa)
function chuSo(s) { return String(s == null ? '' : s).match(/\d+/g) || []; }
function laSo(s) { return /\d/.test(s) && /^[\s\d.,%()+\-–\/:]*$/.test(s); }
function tt(tag, k) { const m = tag.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; }
function datTT(tag, k, v) {
  const re = new RegExp('\\s' + k + '="[^"]*"');
  if (re.test(tag)) return tag.replace(re, ' ' + k + '="' + v + '"');
  return tag.replace(/\s*(\/?)>$/, ' ' + k + '="' + v + '"$1>');
}
function kieuFile(z) { return z.file('word/document.xml') ? 'docx' : z.file('xl/workbook.xml') ? 'xlsx' : ''; }
// Thẻ XML đóng mở đúng cặp, tiền tố (r:, w:…) đã khai báo xmlns ở thẻ đó hoặc thẻ cha (lỗi thì Word/Excel báo file hỏng)
function canBang(x) {
  const st = [], re = /<(\/?)([A-Za-z_][\w.\-]*(?::[\w.\-]+)?)((?:\s[^>]*?)?)(\/?)>/g; let m;
  const co = function (p) { if (p === 'xml' || p === 'xmlns') return true; for (let i = st.length - 1; i >= 0; i--) if (st[i].ns[p]) return true; return false; };
  while ((m = re.exec(x))) {
    if (m[1]) { const o = st.pop(); if (!o || o.ten !== m[2]) return 'thẻ </' + m[2] + '> đóng sai chỗ (vị trí ' + m.index + ')'; continue; }
    const ns = {}, at = m[3].match(/[\w.\-]+(?::[\w.\-]+)?(?==)/g) || [];
    at.forEach(function (a) { if (a.indexOf('xmlns:') === 0) ns[a.slice(6)] = 1; });
    st.push({ ten: m[2], ns: ns });
    const ds = [m[2]].concat(at.filter(function (a) { return a.indexOf('xmlns') !== 0; }));
    for (let i = 0; i < ds.length; i++) { const k = ds[i].indexOf(':'); if (k > 0 && !co(ds[i].slice(0, k))) return 'tiền tố ' + ds[i].slice(0, k) + ' chưa khai báo (thẻ ' + m[2] + ', vị trí ' + m.index + ')'; }
    if (m[4]) st.pop();
  }
  return st.length ? 'thẻ <' + st[st.length - 1].ten + '> chưa đóng' : '';
}
// Bảng Word: w:tr chỉ trong w:tbl, w:tc chỉ trong w:tr, w:p không chứa w:tbl, w:tc kết thúc bằng w:p (như test/kiem_ooxml.js kiemWord)
function kiemWord(xml) {
  const loi = [], st = [], re = /<(\/?)(w:(?:tbl|tr|tc|p))(?=[\s>\/])[^>]*?(\/?)>/g; let m;
  const cha = { 'w:tr': ['w:tbl'], 'w:tc': ['w:tr'] };
  while ((m = re.exec(xml)) && loi.length < 5) {
    const ten = m[2];
    if (m[1]) { const o = st.pop(); if (!o || o.ten !== ten) { loi.push('đóng ' + ten + ' sai chỗ'); break; }
      if (ten === 'w:tr' && !o.tc) loi.push('dòng bảng không có ô');
      if (ten === 'w:tc' && o.cuoi !== 'w:p') loi.push('ô bảng không kết thúc bằng đoạn');
      if (st.length) st[st.length - 1].cuoi = ten; continue; }
    const tren = st.length ? st[st.length - 1].ten : 'body';
    if (cha[ten] && cha[ten].indexOf(tren) < 0) loi.push(ten + ' nằm trong ' + tren);
    if (ten === 'w:tbl' && tren === 'w:p') loi.push('w:tbl nằm trong w:p');
    if (ten === 'w:tc' && tren === 'w:tr') st[st.length - 1].tc = true;
    if (m[3]) { if (st.length) st[st.length - 1].cuoi = ten; continue; }
    st.push({ ten: ten });
  }
  return loi;
}
// ---- Excel ----
function siChu(si) { let s = '', m; const x = si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, ''), re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; while ((m = re.exec(x))) s += xun(m[1]); return s; }
function docSS(z) { const f = z.file('xl/sharedStrings.xml'); if (!f) return null; const x = f.asText(); return { xml: x, ds: (x.match(/<si>[\s\S]*?<\/si>|<si\/>/g) || []).map(siChu), them: [] }; }
function duongDan(goc, t) { if (t.charAt(0) === '/') return t.slice(1); const a = (goc + t).split('/'), b = []; a.forEach(function (p) { if (p === '..') b.pop(); else if (p && p !== '.') b.push(p); }); return b.join('/'); }
function dsSheet(z) {
  const wb = z.file('xl/workbook.xml').asText(), rel = z.file('xl/_rels/workbook.xml.rels').asText(), map = {};
  (rel.match(/<Relationship\b[^>]*>/g) || []).forEach(function (r) { map[tt(r, 'Id')] = tt(r, 'Target') || ''; });
  return (wb.match(/<sheet\b[^>]*>/g) || []).map(function (s) {
    const rid = (s.match(/\s[\w]+:id="([^"]*)"/) || [])[1];
    return { ten: xun(tt(s, 'name') || ''), path: duongDan('xl/', map[rid] || ''), an: /\sstate="(hidden|veryHidden)"/.test(s) };
  });
}
const RE_O = /<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g;
function timO(xml, ref) { const m = xml.match(new RegExp('<c\\b(?=[^>]*\\sr="' + ref + '")[^>]*?(?:/>|>[\\s\\S]*?</c>)')); return m ? { xml: m[0], a: m.index } : null; }
// Một ô: chữ hiển thị, khóa (không cho AI sửa) và lý do khóa
function oChu(c, ss) {
  const mo = c.match(/^<c\b[^>]*?\/?>/)[0], t = tt(mo, 't') || 'n', v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
  const r = { ref: tt(mo, 'r'), s: +(tt(mo, 's') || 0), t: t, chu: '', khoa: false, ly_do: '' };
  if (/<f\b/.test(c)) { r.chu = v == null ? '' : xun(v); r.khoa = true; r.ly_do = 'công thức'; return r; }
  if (t === 's') r.chu = ss && v != null ? (ss.ds[+v] || '') : '';
  else if (t === 'inlineStr') r.chu = siChu((c.match(/<is>[\s\S]*?<\/is>/) || [''])[0]);
  else { r.chu = v == null ? '' : xun(v); r.khoa = true; r.ly_do = t === 'n' ? 'ô số' : 'ô kiểu ' + t; return r; }
  if (laSo(r.chu)) { r.khoa = true; r.ly_do = 'ô số'; }
  return r;
}
function docXlsx(z) {
  const ss = docSS(z), o = [];
  dsSheet(z).forEach(function (sh) {
    if (sh.an || sh.ten === SHEET_AI || !z.file(sh.path)) return;
    (z.file(sh.path).asText().match(RE_O) || []).forEach(function (c) {
      const r = oChu(c, ss); if (!gon(r.chu)) return;
      const e = { ma: sh.ten + '!' + r.ref, chu: r.chu }; if (r.khoa) { e.khoa = true; e.ly_do = r.ly_do; } o.push(e);
    });
  });
  return o;
}
// ---- Word ----
// Chữ của một đoạn/run: w:t, tab thành \t, ngắt dòng thành \n (bỏ định dạng đoạn w:pPr: điểm dừng tab không phải chữ)
function chuWord(x) { let s = '', k; const re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)(?=[\s>\/])[^>]*\/>/g, y = x.replace(/<w:pPr\b[\s\S]*?<\/w:pPr>/g, ''); while ((k = re.exec(y))) s += k[2] ? (k[2] === 'tab' ? '\t' : '\n') : xun(k[1]); return s; }
// Mọi đoạn w:p theo thứ tự; long = nằm trong đoạn khác (khung chữ), con = chứa đoạn khác, bang = trong ô bảng; dừng ở đoạn MOC_AI
function dsDoan(x) {
  const re = /<(\/?)(w:p|w:tc)(?=[\s>\/])[^>]*?(\/?)>/g, st = [], ds = []; let m, tc = 0;
  while ((m = re.exec(x))) {
    if (m[2] === 'w:tc') { if (!m[3]) tc += m[1] ? -1 : 1; continue; }
    const het = m.index + m[0].length;
    if (m[3]) { if (st.length) st[st.length - 1].con = true; ds.push({ a: m.index, b: het, long: st.length > 0, con: false, bang: tc > 0 }); continue; }
    if (!m[1]) { if (st.length) st[st.length - 1].con = true; st.push({ a: m.index, long: st.length > 0, con: false, bang: tc > 0 }); continue; }
    const o = st.pop(); if (!o) continue; o.b = het; ds.push(o);
  }
  ds.sort(function (p, q) { return p.a - q.a; });
  const kq = [];
  for (let i = 0; i < ds.length; i++) {
    const p = ds[i], px = x.slice(p.a, p.b), s = chuWord(px);
    if (s.replace(/^\s+/, '').indexOf(MOC_AI) === 0) break;
    p.ma = 'P' + (kq.length + 1); p.chu = s;
    if (p.long || p.con) { p.khoa = true; p.ly_do = 'khung chữ'; }
    else if (/<w:(instrText|fldSimple|fldChar)\b/.test(px)) { p.khoa = true; p.ly_do = 'trường tự động'; }
    else if (laSo(s)) { p.khoa = true; p.ly_do = 'đoạn số'; }
    kq.push(p);
  }
  return kq;
}
function docDocx(z) {
  return dsDoan(z.file('word/document.xml').asText()).filter(function (p) { return gon(p.chu); }).map(function (p) {
    const e = { ma: p.ma, chu: p.chu }; if (p.bang) e.bang = true; if (p.khoa) { e.khoa = true; e.ly_do = p.ly_do; } return e;
  });
}
// </ooxml>

// Vào: mỗi item một file, json { dossier_id, loai: PL | BC | QD, vai: he_thong | hoan_chinh, ten }, binary data.
// Ra: mỗi chỗ khác một item { dossier_id, loai, file_he_thong, file_hoan_chinh, vi_tri, ban_he_thong, ban_chuyen_vien, kieu }.
// kieu: sửa số (dãy chữ số đổi: số tiền, ngày, số hiệu), sửa chữ, thêm (chỉ có ở bản chuyên viên), bỏ (chỉ có ở bản hệ thống),
// không đổi (hai bản giống nhau), thiếu file, lỗi đọc. Word: so đoạn theo thứ tự (dãy con chung dài nhất), đoạn chuyên viên chèn/xóa không làm lệch các đoạn sau.
const PizZip = require('pizzip');
const TOI_DA_DONG = 3000, TOI_DA_CHU = 2000;
const cat = function (s) { s = String(s == null ? '' : s); return s.length > TOI_DA_CHU ? s.slice(0, TOI_DA_CHU) + '…' : s; };
const kieuSua = function (a, b) { return chuSo(a).join('|') !== chuSo(b).join('|') ? 'sửa số' : 'sửa chữ'; };
const tu = function (s) { return gon(s).toLowerCase().split(' ').filter(Boolean); };
// Độ giống theo từ (Dice): ghép đoạn bị xóa với đoạn được chèn cùng chỗ thành "sửa" khi đủ giống
const giong = function (a, b) {
  const x = tu(a), y = tu(b); if (!x.length || !y.length) return 0;
  const dem = {}; x.forEach(function (w) { dem[w] = (dem[w] || 0) + 1; });
  let c = 0; y.forEach(function (w) { if (dem[w]) { dem[w]--; c++; } });
  return 2 * c / (x.length + y.length);
};
const soXlsx = function (a, b) {
  const ma = {}, ra = [];
  a.forEach(function (e) { ma[e.ma] = e.chu; });
  const mb = {}; b.forEach(function (e) { mb[e.ma] = e.chu; });
  a.forEach(function (e) {
    if (!(e.ma in mb)) ra.push({ vi_tri: e.ma, ban_he_thong: e.chu, ban_chuyen_vien: '', kieu: 'bỏ' });
    else if (gon(e.chu) !== gon(mb[e.ma])) ra.push({ vi_tri: e.ma, ban_he_thong: e.chu, ban_chuyen_vien: mb[e.ma], kieu: kieuSua(e.chu, mb[e.ma]) });
  });
  b.forEach(function (e) { if (!(e.ma in ma)) ra.push({ vi_tri: e.ma, ban_he_thong: '', ban_chuyen_vien: e.chu, kieu: 'thêm' }); });
  return ra;
};
const soDocx = function (a, b) {
  const x = a.map(function (e) { return gon(e.chu); }), y = b.map(function (e) { return gon(e.chu); });
  const n = x.length, m = y.length, L = [];
  for (let i = 0; i <= n; i++) L.push(new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ra = []; let i = 0, j = 0, bo = [], them = [];
  const xa = function () {
    while (bo.length && them.length && giong(a[bo[0]].chu, b[them[0]].chu) >= 0.3) {
      const p = bo.shift(), q = them.shift();
      ra.push({ vi_tri: a[p].ma + ' / ' + b[q].ma, ban_he_thong: a[p].chu, ban_chuyen_vien: b[q].chu, kieu: kieuSua(a[p].chu, b[q].chu) });
    }
    bo.forEach(function (p) { ra.push({ vi_tri: a[p].ma, ban_he_thong: a[p].chu, ban_chuyen_vien: '', kieu: 'bỏ' }); });
    them.forEach(function (q) { ra.push({ vi_tri: b[q].ma, ban_he_thong: '', ban_chuyen_vien: b[q].chu, kieu: 'thêm' }); });
    bo = []; them = [];
  };
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { xa(); i++; j++; }
    else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) bo.push(i++);
    else them.push(j++);
  }
  xa();
  return ra;
};
const items = $input.all(), theo = {}, out = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i], j = it.json || {}, k = String(j.loai || '');
  const g = theo[k] = theo[k] || { dossier_id: j.dossier_id };
  const f = { ten: String(j.ten || '') };
  try {
    if (!it.binary || !it.binary.data) throw new Error('khong co file (binary data)');
    const z = new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')), kieu = kieuFile(z);
    if (!kieu) throw new Error('khong phai .xlsx/.docx');
    f.kieu = kieu; f.o = kieu === 'xlsx' ? docXlsx(z) : docDocx(z);
  } catch (e) { f.loi = String(e.message || e).slice(0, 200); }
  g[j.vai === 'hoan_chinh' ? 'hc' : 'ht'] = f;
}
['PL', 'BC', 'QD'].concat(Object.keys(theo).filter(function (k) { return ['PL', 'BC', 'QD'].indexOf(k) < 0; })).forEach(function (k) {
  const g = theo[k]; if (!g) return;
  const ht = g.ht || {}, hc = g.hc || {};
  const dong = function (r) { out.push({ json: Object.assign({ dossier_id: g.dossier_id, loai: k, file_he_thong: ht.ten || '', file_hoan_chinh: hc.ten || '' }, r, { ban_he_thong: cat(r.ban_he_thong), ban_chuyen_vien: cat(r.ban_chuyen_vien) }) }); };
  if (!g.ht || !g.hc) { dong({ vi_tri: '', ban_he_thong: '', ban_chuyen_vien: '', kieu: 'thiếu file', ghi_chu: !g.ht ? 'khong thay ban he thong tao' : 'khong thay ban hoan chinh' }); return; }
  if (ht.loi || hc.loi) { dong({ vi_tri: '', ban_he_thong: '', ban_chuyen_vien: '', kieu: 'lỗi đọc', ghi_chu: (ht.loi ? 'ban he thong: ' + ht.loi : '') + (hc.loi ? ' ban hoan chinh: ' + hc.loi : '') }); return; }
  if (ht.kieu !== hc.kieu) { dong({ vi_tri: '', ban_he_thong: '', ban_chuyen_vien: '', kieu: 'lỗi đọc', ghi_chu: 'hai ban khac loai file: ' + ht.kieu + ' / ' + hc.kieu }); return; }
  const ra = ht.kieu === 'xlsx' ? soXlsx(ht.o, hc.o) : soDocx(ht.o, hc.o);
  if (!ra.length) { dong({ vi_tri: '', ban_he_thong: '', ban_chuyen_vien: '', kieu: 'không đổi' }); return; }
  ra.slice(0, TOI_DA_DONG).forEach(dong);
  if (ra.length > TOI_DA_DONG) dong({ vi_tri: '', ban_he_thong: '', ban_chuyen_vien: '', kieu: 'cắt bớt', ghi_chu: 'con ' + (ra.length - TOI_DA_DONG) + ' cho khac khong ghi' });
});
return out;