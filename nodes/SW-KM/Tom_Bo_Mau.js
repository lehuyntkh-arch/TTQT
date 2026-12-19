// SW-KM Tom_Bo_Mau (luồng xuất 3 bước, bước 3b 19/12/2026): đọc bộ hồ sơ mẫu thành dàn ý, dựng lời nhắc tóm khung tham chiếu.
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

// Đọc bộ hồ sơ mẫu (Ho_So_Mau/Nhom_B hoặc Nhom_C, mỗi file một item có binary data) thành dàn ý chữ, dựng lời nhắc để Gemini tóm thành
// khung tham chiếu cho AI1 rà phụ lục (PL), báo cáo (BC), quyết định (QĐ) cùng nhóm (luồng xuất 3 bước, chốt 17/12/2026).
// Vai trò file nhận theo nội dung: .xlsx là phụ lục; .docx có đoạn "QUYẾT ĐỊNH" là quyết định, đoạn đầu "BÁO CÁO" là báo cáo; còn lại bỏ.
// Số tiền (nhóm 3 chữ số hoặc từ 4 chữ số) thay bằng <số>: khung chỉ giữ bố cục, cách ghi, không giữ số liệu của một dự án.
const PizZip = require('pizzip');
const yc = $('Kiem_Khung').first().json;
const SO = /\d{1,3}(?:[.,]\d{3})+(?:,\d+)?|\d{4,}/g, TOI_DA_DONG = 80, TOI_DA_KT = 400, TOI_DA_FILE = 60000;
// Mỗi file tối đa 60.000 ký tự dàn ý (bộ mẫu 3 file ≈ 45.000 ký tự ≈ 15.000 token), tránh vượt hạn mức token/phút của khóa miễn phí.
const cat = function (s) { return s.length > TOI_DA_FILE ? s.slice(0, TOI_DA_FILE) + '\n… (cắt bớt phần sau)' : s; };
const anSo = function (s) { return gon(s).replace(SO, '<số>').slice(0, TOI_DA_KT); };
const items = $input.all(), phan = { PL: [], BC: [], QD: [] }, nguon = [], bo = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i], ten = String(it.json.name || it.json.ten_file || ('file ' + (i + 1)));
  try {
    const z = new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')), kieu = kieuFile(z);
    if (kieu === 'xlsx') {
      const theoSheet = {};
      docXlsx(z).forEach(function (e) {
        const k = e.ma.lastIndexOf('!'), sh = e.ma.slice(0, k), ref = e.ma.slice(k + 1), dong = +ref.replace(/^[A-Z]+/, '');
        const s = theoSheet[sh] = theoSheet[sh] || {}; (s[dong] = s[dong] || []).push(ref.replace(/\d+$/, '') + ': ' + anSo(e.chu));
      });
      const ra = Object.keys(theoSheet).map(function (sh) {
        const d = Object.keys(theoSheet[sh]).map(Number).sort(function (a, b) { return a - b; });
        return '### Sheet "' + sh + '" (' + d.length + ' dòng có chữ)\n' + d.slice(0, TOI_DA_DONG).map(function (r) { return 'Dòng ' + r + ' | ' + theoSheet[sh][r].join(' | '); }).join('\n') + (d.length > TOI_DA_DONG ? '\n… (còn ' + (d.length - TOI_DA_DONG) + ' dòng cùng dạng)' : '');
      });
      phan.PL.push(cat('## File phụ lục mẫu: ' + ten + '\n' + ra.join('\n\n'))); nguon.push('PL: ' + ten);
    } else if (kieu === 'docx') {
      const P = docDocx(z), dau = P.slice(0, 40).map(function (p) { return gon(p.chu).toUpperCase(); });
      const loai = dau.indexOf('QUYẾT ĐỊNH') >= 0 ? 'QD' : dau.some(function (t) { return t.indexOf('BÁO CÁO') === 0; }) ? 'BC' : '';
      if (!loai) { bo.push(ten + ' (không nhận ra báo cáo/quyết định)'); continue; }
      phan[loai].push(cat('## File ' + (loai === 'BC' ? 'báo cáo' : 'quyết định') + ' mẫu: ' + ten + '\n' + P.map(function (p) { return (p.bang ? '[bảng] ' : '') + anSo(p.chu); }).join('\n')));
      nguon.push(loai + ': ' + ten);
    } else bo.push(ten + ' (không phải .xlsx/.docx)');
  } catch (e) { bo.push(ten + ' (lỗi đọc: ' + String(e.message || e).slice(0, 100) + ')'); }
}
const co = Object.keys(phan).filter(function (k) { return phan[k].length; });
const prompt = [
  'Bạn là chuyên viên Phòng Quản lý Đầu tư công, Sở Tài chính, thẩm tra quyết toán vốn đầu tư dự án hoàn thành theo Nghị định 193/2026/NĐ-CP và Thông tư 73/2026/TT-BTC.',
  'Dưới đây là dàn ý chữ của một bộ hồ sơ thẩm tra quyết toán MẪU ' + yc.nhom_mau.replace('Nhom_', 'nhóm ') + ' đã được lãnh đạo duyệt (số tiền đã thay bằng <số>).',
  'Hãy tóm thành KHUNG THAM CHIẾU để một AI khác dùng khi rà soát file cùng loại của dự án KHÁC. Với mỗi loại file có trong bộ mẫu (' + co.join(', ') + '), viết:',
  '1. Bố cục: danh sách sheet (phụ lục) hoặc mục, tiểu mục (báo cáo, quyết định) theo đúng thứ tự, tiêu đề, các cột của từng bảng, dòng tổng, chú thích, phần ký.',
  '2. Cách ghi: văn phong, cụm từ cố định, cách trích dẫn văn bản (số, ngày, cơ quan ban hành, trích yếu), cách ghi số tiền và đơn vị, cách ghi tên chủ đầu tư, nhà thầu, cách kết luận, kiến nghị.',
  '3. Điểm cần kiểm khi rà một file cùng loại: những gì hay sai hoặc hay thiếu so với bộ mẫu.',
  'QUY TẮC: chỉ mô tả chung, KHÔNG chép tên dự án, chủ đầu tư, nhà thầu, địa danh, số tiền, số hoặc ngày văn bản của bộ mẫu (thay bằng mô tả như "tên dự án", "số, ngày quyết định phê duyệt"). Không bịa nội dung không có trong dàn ý. Viết tiếng Việt, gạch đầu dòng, mỗi loại không quá 1.500 từ.',
  'Trả về DUY NHẤT một đối tượng JSON, không có chữ nào khác: {' + co.map(function (k) { return '"' + k + '": "khung ' + (k === 'PL' ? 'phụ lục' : k === 'BC' ? 'báo cáo' : 'quyết định') + '"'; }).join(', ') + '}',
  '', co.map(function (k) { return phan[k].join('\n\n'); }).join('\n\n')
].join('\n');
return [{ json: { nhom_mau: yc.nhom_mau, dau_bo_mau: yc.dau_bo_mau, model: yc.model, nguon: nguon.join('; '), bo_qua: bo.join('; '), loai_co: co, prompt: prompt, so_ky_tu: prompt.length } }];
