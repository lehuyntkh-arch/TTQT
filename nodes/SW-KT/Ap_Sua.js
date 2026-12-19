// SW-KT Ap_Sua (luồng xuất 3 bước, bước 3a 19/12/2026): áp chỗ sửa chữ AI2 đề xuất, giữ bố cục, định dạng; đánh dấu, kiểm cấu trúc.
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

// Áp các chỗ AI2 đề xuất sửa (json.sua = [{ma, cu, moi, ly_do}], json.vong) vào file, giữ nguyên bố cục, định dạng (luồng xuất 3 bước, chốt 17/12/2026):
// - Chỉ sửa chữ: từ chối ô số, ô công thức, đoạn số, trường tự động, khung chữ; từ chối khi dãy chữ số đổi (số tiền, ngày, số hiệu
//   văn bản chỉ chuyên viên sửa), khi nội dung cũ không khớp file, khi xóa trắng, khi thêm đoạn (xuống dòng trong Word).
// - Chặn AI nhầm ô (người dùng đồng ý 19/12/2026): từ chối khi đoạn chữ AI1 nêu là sai (s.sai) không có trong ô/đoạn, hoặc nội dung
//   mới giữ lại chưa đến một nửa nội dung cũ (TOI_THIEU_GIU); chỗ bị từ chối vẫn ghi ở sheet AI_Sua / danh sách cuối Word cho chuyên viên xem.
// - Không thêm/bớt dòng, cột, đoạn. Excel: ô sửa tô vàng (giữ phông, viền, căn lề), sheet AI_Sua ghi cũ → mới, lý do, kết quả (cả chỗ
//   bị từ chối, để chuyên viên xem). Word: chỉ phần chữ đổi tô vàng (giữ định dạng phần còn lại), danh sách cuối văn bản sau đoạn TTQT_AI_SUA.
// - Kiểm cấu trúc sau khi sửa (thẻ đóng mở, bảng Word, số đoạn, đọc lại đúng chữ mới); hỏng thì giữ file cũ, mọi chỗ ghi bị từ chối.
const PizZip = require('pizzip');
const VANG = '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill>';
const CT_SHEET = 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
const TD = ['STT', 'Vòng', 'Ô/đoạn', 'Nội dung cũ', 'Nội dung mới (AI đề xuất)', 'Lý do', 'Kết quả'];
const cat = function (s) { return String(s == null ? '' : s).slice(0, 30000); };

// Tỷ lệ nội dung cũ còn giữ trong nội dung mới: chuỗi con chung dài nhất theo ký tự (chữ thường) / độ dài cũ; chuỗi dài thì theo từ
const TOI_THIEU_GIU = 0.5;
function tyLeGiu(cu, moi) {
  const a = gon(cu).toLowerCase(), b = gon(moi).toLowerCase();
  if (!a.length) return 1;
  if (a.length * b.length > 4000000) {
    const dem = {}; b.split(/[\s.,;:()"«»\-–]+/).forEach(function (w) { if (w) dem[w] = (dem[w] || 0) + 1; });
    const ws = a.split(/[\s.,;:()"«»\-–]+/).filter(Boolean); let g = 0;
    ws.forEach(function (w) { if (dem[w]) { dem[w]--; g++; } });
    return ws.length ? g / ws.length : 1;
  }
  let truoc = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const nay = new Array(b.length + 1).fill(0);
    for (let k = 1; k <= b.length; k++) nay[k] = a[i - 1] === b[k - 1] ? truoc[k - 1] + 1 : Math.max(truoc[k], nay[k - 1]);
    truoc = nay;
  }
  return truoc[b.length] / a.length;
}
// Kiểm chung một đề xuất so với ô/đoạn hiện có; trả lý do từ chối hoặc ''
function kiemDeXuat(s, o, word) {
  if (!o) return 'không có ô/đoạn ' + s.ma;
  if (o.khoa) return 'không sửa ' + (o.ly_do || 'ô khóa');
  const moi = String(s.moi == null ? '' : s.moi);
  if (gon(o.chu) !== gon(s.cu)) return 'nội dung cũ không khớp file';
  if (!gon(moi)) return 'không xóa trắng';
  if (word && (moi.match(/[\r\n]/g) || []).length > (o.chu.match(/\n/g) || []).length) return 'không thêm đoạn';
  if (moi === o.chu) return 'không đổi gì';
  if (chuSo(o.chu).join('|') !== chuSo(moi).join('|')) return 'đổi chữ số (số tiền, ngày, số hiệu chỉ chuyên viên sửa)';
  if (s.sai && gon(o.chu).toLowerCase().indexOf(gon(s.sai).toLowerCase()) < 0) return 'chữ AI nêu là sai «' + gon(s.sai).slice(0, 80) + '» không có trong ô/đoạn này (AI có thể nhầm ô), chuyên viên xem';
  const giu = tyLeGiu(o.chu, moi);
  if (giu < TOI_THIEU_GIU) return 'thay quá nửa nội dung (chỉ giữ ' + Math.round(giu * 100) + '%), AI có thể nhầm ô, chuyên viên xem';
  return '';
}
function loc(sua) { // bỏ đề xuất trùng mã (giữ cái đầu)
  const da = {}, kq = [], trung = [];
  (Array.isArray(sua) ? sua : []).forEach(function (s) { if (!s || !s.ma) return; s = { ma: String(s.ma).trim(), cu: s.cu, moi: s.moi, ly_do: s.ly_do || '', sai: s.sai ? String(s.sai) : '' }; if (da[s.ma]) trung.push(s); else { da[s.ma] = 1; kq.push(s); } });
  return { ds: kq, trung: trung };
}

// ---- Excel ----
function toVang(st, sCu) {
  if (!st) return sCu;
  if (!st.fill) {
    const fs = st.xml.match(/<fills\b[^>]*>([\s\S]*?)<\/fills>/);
    if (!fs) return sCu;
    const ds = fs[1].match(/<fill>[\s\S]*?<\/fill>|<fill\/>/g) || [];
    let k = ds.indexOf(VANG);
    if (k < 0) { k = ds.length; const mo = fs[0].match(/^<fills\b[^>]*>/)[0]; st.xml = st.xml.replace(fs[0], datTT(mo, 'count', ds.length + 1) + fs[1] + VANG + '</fills>'); }
    st.fill = String(k);
  }
  const cx = st.xml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/); if (!cx) return sCu;
  const xfs = cx[1].match(/<xf\b[^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g) || [], goc = xfs[sCu] || xfs[0];
  if (!goc) return sCu;
  if (tt(goc.match(/^<xf\b[^>]*>/)[0], 'fillId') === st.fill) return sCu;
  const mo = goc.match(/^<xf\b[^>]*>/)[0], moi = goc.replace(mo, datTT(datTT(mo, 'fillId', st.fill), 'applyFill', '1'));
  let k = xfs.indexOf(moi);
  if (k < 0) { k = xfs.length; const m2 = cx[0].match(/^<cellXfs\b[^>]*>/)[0]; st.xml = st.xml.replace(cx[0], datTT(m2, 'count', xfs.length + 1) + cx[1] + moi + '</cellXfs>'); }
  return k;
}
function oIS(ref, v, so) { return so ? '<c r="' + ref + '"><v>' + v + '</v></c>' : '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(cat(v)) + '</t></is></c>'; }
function dongAI(r, d) { const c = 'ABCDEFG'; return '<row r="' + r + '">' + [d.stt, d.vong, d.ma, d.cu, d.moi, d.ly_do, d.ket_qua].map(function (v, i) { return oIS(c[i] + r, v, i < 2); }).join('') + '</row>'; }
function ghiSheetAI(z, ds) {
  const sh = dsSheet(z).filter(function (s) { return s.ten === SHEET_AI; })[0];
  if (sh && z.file(sh.path)) {
    let x = z.file(sh.path).asText(), r = 0, m; const re = /<row\b[^>]*\sr="(\d+)"/g; while ((m = re.exec(x))) r = Math.max(r, +m[1]);
    const stt = Math.max(0, r - 1), them = ds.map(function (d, i) { return dongAI(r + 1 + i, Object.assign({ stt: stt + i + 1 }, d)); }).join('');
    x = /<sheetData\/>/.test(x) ? x.replace('<sheetData/>', '<sheetData>' + them + '</sheetData>') : x.replace('</sheetData>', them + '</sheetData>');
    z.file(sh.path, x); return sh.path;
  }
  let n = 1; while (z.file('xl/worksheets/sheet' + n + '.xml')) n++;
  const p = 'xl/worksheets/sheet' + n + '.xml';
  const hang = '<row r="1">' + TD.map(function (v, i) { return oIS('ABCDEFG'[i] + 1, v); }).join('') + '</row>' + ds.map(function (d, i) { return dongAI(i + 2, Object.assign({ stt: i + 1 }, d)); }).join('');
  z.file(p, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="2" width="6" customWidth="1"/><col min="3" max="3" width="16" customWidth="1"/><col min="4" max="5" width="60" customWidth="1"/><col min="6" max="7" width="40" customWidth="1"/></cols>' +
    '<sheetData>' + hang + '</sheetData><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>');
  let wb = z.file('xl/workbook.xml').asText(), rel = z.file('xl/_rels/workbook.xml.rels').asText(), ct = z.file('[Content_Types].xml').asText();
  let rid = 1; while (rel.indexOf('Id="rIdAI' + rid + '"') >= 0) rid++;
  rel = rel.replace('</Relationships>', '<Relationship Id="rIdAI' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/></Relationships>');
  let id = 0, m; const re = /<sheet\b[^>]*\ssheetId="(\d+)"/g; while ((m = re.exec(wb))) id = Math.max(id, +m[1]);
  wb = wb.replace('</sheets>', '<sheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" name="' + SHEET_AI + '" sheetId="' + (id + 1) + '" r:id="rIdAI' + rid + '"/></sheets>');
  if (ct.indexOf('PartName="/' + p + '"') < 0) ct = ct.replace('</Types>', '<Override PartName="/' + p + '" ContentType="' + CT_SHEET + '"/></Types>');
  z.file('xl/workbook.xml', wb); z.file('xl/_rels/workbook.xml.rels', rel); z.file('[Content_Types].xml', ct);
  return p;
}
function suaXlsx(z, ds, vong) {
  const ss = docSS(z), sh = dsSheet(z), xml = {}, da = [], tu = [], sua = [];
  const st = z.file('xl/styles.xml') ? { xml: z.file('xl/styles.xml').asText() } : null;
  ds.forEach(function (s) {
    const k = s.ma.lastIndexOf('!'), ten = s.ma.slice(0, k), ref = s.ma.slice(k + 1).toUpperCase();
    const t = sh.filter(function (x) { return x.ten === ten && !x.an && x.ten !== SHEET_AI; })[0];
    let o = null, c = null;
    if (k > 0 && t && /^[A-Z]{1,3}\d+$/.test(ref) && z.file(t.path)) {
      if (xml[t.path] == null) xml[t.path] = z.file(t.path).asText();
      c = timO(xml[t.path], ref); if (c) o = oChu(c.xml, ss);
    }
    const ld = kiemDeXuat(s, o, false);
    if (ld) { tu.push(Object.assign({}, s, { ly_do_tu_choi: ld })); return; }
    let mo = c.xml.match(/^<c\b[^>]*?>/)[0], than;
    mo = datTT(mo, 's', toVang(st, o.s));
    if (ss) { ss.them.push('<si><t xml:space="preserve">' + esc(s.moi) + '</t></si>'); than = '<v>' + (ss.ds.length + ss.them.length - 1) + '</v>'; mo = datTT(mo, 't', 's'); }
    else { than = '<is><t xml:space="preserve">' + esc(s.moi) + '</t></is>'; mo = datTT(mo, 't', 'inlineStr'); }
    xml[t.path] = xml[t.path].slice(0, c.a) + mo + than + '</c>' + xml[t.path].slice(c.a + c.xml.length);
    da.push(s); sua.push({ path: t.path, ref: ref, moi: s.moi });
  });
  Object.keys(xml).forEach(function (p) { z.file(p, xml[p]); });
  if (st) z.file('xl/styles.xml', st.xml);
  if (ss && ss.them.length) {
    let x = ss.xml, mo = x.match(/<sst\b[^>]*>/);
    if (mo) { const m0 = mo[0]; let m1 = datTT(m0, 'uniqueCount', ss.ds.length + ss.them.length); if (tt(m0, 'count') != null) m1 = datTT(m1, 'count', +tt(m0, 'count') + ss.them.length); x = x.replace(m0, m1); }
    x = /<sst\b[^>]*\/>/.test(x) ? x.replace(/<sst\b([^>]*)\/>/, '<sst$1>' + ss.them.join('') + '</sst>') : x.replace('</sst>', ss.them.join('') + '</sst>');
    z.file('xl/sharedStrings.xml', x);
  }
  return { da: da, tu: tu, kiem: function () { // kiểm sau khi ghi sheet AI_Sua
    const loi = [], ss2 = docSS(z);
    ['xl/styles.xml', 'xl/sharedStrings.xml', 'xl/workbook.xml'].concat(Object.keys(xml)).forEach(function (p) { if (z.file(p)) { const e = canBang(z.file(p).asText()); if (e) loi.push(p + ': ' + e); } });
    sua.forEach(function (u) { const c = timO(z.file(u.path).asText(), u.ref); if (!c || oChu(c.xml, ss2).chu !== u.moi) loi.push('đọc lại ô ' + u.ref + ' không đúng chữ mới'); });
    return loi;
  } };
}

// ---- Word ----
function themVang(rPr) {
  if (!rPr || /^<w:rPr\b[^>]*\/>$/.test(rPr)) return '<w:rPr><w:highlight w:val="yellow"/></w:rPr>';
  rPr = rPr.replace(/<w:highlight\b[^>]*\/>/g, '');
  const m = rPr.match(/<w:(u|effect|bdr|shd|fitText|vertAlign|rtl|cs|em|lang|eastAsianLayout|specVanish|oMath|rPrChange)(?=[\s>\/])/);
  const i = m ? m.index : rPr.lastIndexOf('</w:rPr>');
  return rPr.slice(0, i) + '<w:highlight w:val="yellow"/>' + rPr.slice(i);
}
// Sửa một đoạn: chỉ thay phần chữ khác nhau (giữ tiền tố, hậu tố), tách run để phần mới tô vàng mà phần còn lại giữ định dạng
function suaDoan(px, cu, moi) {
  const runs = [], re = /<w:r(?=[\s>\/])[^>]*?(?:\/>|>[\s\S]*?<\/w:r>)/g; let m, pos = 0;
  while ((m = re.exec(px))) {
    const s = chuWord(m[0]);
    runs.push({ a: m.index, b: m.index + m[0].length, xml: m[0], txt: s, s: pos, e: pos + s.length }); pos += s.length;
  }
  if (pos !== cu.length) throw new Error('chữ trong đoạn không nằm hết trong run');
  let p = 0; while (p < cu.length && p < moi.length && cu[p] === moi[p]) p++;
  let q = 0; while (q < cu.length - p && q < moi.length - p && cu[cu.length - 1 - q] === moi[moi.length - 1 - q]) q++;
  const a = p, b = cu.length - q, giua = moi.slice(p, moi.length - q);
  let cham = runs.filter(function (r) { return r.txt.length && r.s < b && r.e > a; });
  if (!cham.length) { const r = runs.filter(function (r) { return r.txt.length && r.s < a && r.e >= a; })[0] || runs.filter(function (r) { return r.txt.length; })[0]; if (r) cham = [r]; }
  if (!cham.length) throw new Error('đoạn không có run chữ');
  cham.forEach(function (r) { const t = r.xml.replace(/^<w:r\b[^>]*>/, '').replace(/<\/w:r>$/, '').replace(/<w:rPr\b[^>]*\/>|<w:rPr\b[^>]*>[\s\S]*?<\/w:rPr>/, ''); if (!/^\s*<w:t(?:\s[^>]*)?>[^<]*<\/w:t>\s*$/.test(t)) throw new Error('run có định dạng phức tạp (tab, ngắt dòng, ảnh)'); });
  const dau = cham[0], cuoi = cham[cham.length - 1];
  let giuaXml = px.slice(dau.a, cuoi.b); cham.forEach(function (r) { giuaXml = giuaXml.replace(r.xml, ''); });
  if (giuaXml.replace(/<w:proofErr\b[^>]*\/>/g, '').trim()) throw new Error('đoạn có thẻ xen giữa (sửa theo dõi, liên kết, đánh dấu)');
  const mk = function (r, s, vang) {
    if (!s) return '';
    const mo = r.xml.match(/^<w:r\b[^>]*>/)[0]; let rPr = (r.xml.match(/<w:rPr\b[^>]*\/>|<w:rPr\b[^>]*>[\s\S]*?<\/w:rPr>/) || [''])[0];
    if (vang) rPr = themVang(rPr);
    return mo + rPr + '<w:t xml:space="preserve">' + esc(s) + '</w:t></w:r>';
  };
  const truoc = dau.txt.slice(0, Math.max(0, a - dau.s)), sau = cuoi.txt.slice(Math.max(0, b - cuoi.s));
  return px.slice(0, dau.a) + mk(dau, truoc) + mk(dau, giua, true) + mk(cuoi, sau) + px.slice(cuoi.b);
}
function dV(s, dam) { return '<w:p><w:r><w:rPr>' + (dam ? '<w:b/>' : '') + '<w:highlight w:val="yellow"/></w:rPr><w:t xml:space="preserve">' + esc(s) + '</w:t></w:r></w:p>'; }
function suaDocx(z, ds, vong) {
  let x = z.file('word/document.xml').asText();
  const P = dsDoan(x), theoMa = {}, da = [], tu = [], thay = [];
  P.forEach(function (p) { theoMa[p.ma] = p; });
  ds.forEach(function (s) {
    const p = theoMa[s.ma.toUpperCase()], ld = kiemDeXuat(s, p, true);
    if (ld) { tu.push(Object.assign({}, s, { ly_do_tu_choi: ld })); return; }
    try { thay.push({ a: p.a, b: p.b, xml: suaDoan(x.slice(p.a, p.b), p.chu, String(s.moi)), s: s }); }
    catch (e) { tu.push(Object.assign({}, s, { ly_do_tu_choi: String(e.message || e) })); }
  });
  thay.sort(function (u, v) { return v.a - u.a; }).forEach(function (u) { x = x.slice(0, u.a) + u.xml + x.slice(u.b); da.unshift(u.s); });
  return { da: da, tu: tu, P: P, ghi: function (dsAI) {
    const coMoc = x.indexOf(MOC_AI) >= 0, iB = x.lastIndexOf('</w:body>');
    let i = x.lastIndexOf('<w:sectPr'); const j = x.indexOf('</w:sectPr>', i);
    if (i < 0 || j < 0 || x.slice(j + 11, iB).trim()) i = iB;
    let them = coMoc ? '' : '<w:p><w:r><w:br w:type="page"/></w:r><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">' + MOC_AI + ': CÁC CHỖ AI ĐỀ XUẤT SỬA (xóa phần này trước khi phát hành)</w:t></w:r></w:p>';
    them += dsAI.map(function (d) { return dV('Vòng ' + d.vong + ', ' + d.ma + ' (' + d.ket_qua + '): «' + cat(d.cu) + '»' + (d.gc ? '. Nội dung: ' : ' → «' + cat(d.moi) + '». Lý do: ') + d.ly_do); }).join('');
    x = x.slice(0, i) + them + x.slice(i);
    z.file('word/document.xml', x);
  }, kiem: function () {
    const loi = [], e = canBang(x); if (e) loi.push('document.xml: ' + e);
    kiemWord(x).forEach(function (l) { loi.push('bảng Word: ' + l); });
    const P2 = dsDoan(x);
    if (P2.length !== P.length) loi.push('số đoạn đổi ' + P.length + ' → ' + P2.length);
    const m2 = {}; P2.forEach(function (p) { m2[p.ma] = p; });
    da.forEach(function (s) { const p = m2[s.ma.toUpperCase()]; if (!p || p.chu !== String(s.moi)) loi.push('đọc lại ' + s.ma + ' không đúng chữ mới'); });
    return loi;
  } };
}

const items = $input.all(), out = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i], j = Object.assign({}, it.json), vong = +(j.vong || 1);
  j.da_sua = []; j.tu_choi = []; j.loi_cau_truc = []; j.so_da_sua = 0; j.so_tu_choi = 0;
  // json.ghi_chu = [{ma, cu, noi_dung, loai}]: vấn đề AI1 chỉ nêu (số, ngoài Findings, AI2 chưa sửa được) → ghi cùng sheet AI_Sua / danh sách cuối Word
  const gcAI = (Array.isArray(j.ghi_chu) ? j.ghi_chu : []).filter(function (g) { return g && g.noi_dung; });
  j.so_ghi_chu = 0; j.da_ghi = false;
  if (!(Array.isArray(j.sua) && j.sua.length) && !gcAI.length) { out.push({ json: j, binary: it.binary, pairedItem: { item: i } }); continue; } // không có gì: giữ nguyên file
  try {
    if (!it.binary || !it.binary.data) throw new Error('khong co file (binary data)');
    const goc = await this.helpers.getBinaryDataBuffer(i, 'data'), z = new PizZip(goc), kieu = kieuFile(z);
    if (!kieu) throw new Error('khong phai .xlsx/.docx');
    const L = loc(j.sua), kq = kieu === 'xlsx' ? suaXlsx(z, L.ds, vong) : suaDocx(z, L.ds, vong);
    kq.tu = kq.tu.concat(L.trung.map(function (s) { return Object.assign({}, s, { ly_do_tu_choi: 'trùng mã, chỉ áp đề xuất đầu tiên' }); }));
    const dsAI = kq.da.map(function (s) { return { vong: vong, ma: s.ma, cu: s.cu, moi: s.moi, ly_do: s.ly_do, ket_qua: 'Đã sửa' }; })
      .concat(kq.tu.map(function (s) { return { vong: vong, ma: s.ma, cu: s.cu, moi: s.moi, ly_do: s.ly_do, ket_qua: 'Không sửa: ' + s.ly_do_tu_choi }; }))
      .concat(gcAI.map(function (g) { return { vong: vong, ma: String(g.ma || ''), cu: String(g.cu || ''), moi: '', ly_do: String(g.noi_dung), ket_qua: 'Ghi chú' + (g.loai === 'so' ? ' về số' : '') + ', chuyên viên xem', gc: true }; }));
    if (dsAI.length) { if (kieu === 'xlsx') ghiSheetAI(z, dsAI); else kq.ghi(dsAI); }
    const loi = kq.kiem();
    ['[Content_Types].xml', 'xl/_rels/workbook.xml.rels'].forEach(function (p) { if (z.file(p)) { const e = canBang(z.file(p).asText()); if (e) loi.push(p + ': ' + e); } });
    if (loi.length) {
      j.loi_cau_truc = loi; j.tu_choi = kq.da.concat(kq.tu).map(function (s) { return Object.assign({}, s, { ly_do_tu_choi: s.ly_do_tu_choi || 'lỗi cấu trúc sau khi sửa, giữ file cũ' }); });
      out.push({ json: Object.assign(j, { so_da_sua: 0, so_tu_choi: j.tu_choi.length }), binary: it.binary, pairedItem: { item: i } }); continue;
    }
    j.da_sua = kq.da; j.tu_choi = kq.tu; j.so_da_sua = kq.da.length; j.so_tu_choi = kq.tu.length; j.so_ghi_chu = gcAI.length; j.da_ghi = dsAI.length > 0;
    const buf = z.generate({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    const b = await this.helpers.prepareBinaryData(buf, it.binary.data.fileName || String(j.ten_file || ''), it.binary.data.mimeType);
    out.push({ json: j, binary: { data: b }, pairedItem: { item: i } });
  } catch (e) {
    j.loi = 'Ap_Sua: ' + String(e.message || e).slice(0, 200);
    out.push({ json: j, binary: it.binary, pairedItem: { item: i } });
  }
}
return out;
