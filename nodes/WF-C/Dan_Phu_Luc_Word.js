// Dan_Phu_Luc_Word (WF-C, 09/12/2026): dán các sheet phụ lục vào báo cáo, dự thảo quyết định.
// Người dùng chốt 09/12/2026: bot tự lấy chính các sheet của file phụ lục Excel (đã điền theo mẫu của Phòng) dán vào Word,
// tại đoạn "[COPY …]" của mẫu Word: văn bản có đoạn ghi "QĐ-" nhận mọi sheet tên bắt đầu "QĐ-", các văn bản khác nhận mọi sheet "BC-",
// theo thứ tự sheet trong file (bỏ sheet ẩn). Mỗi sheet: các dòng tiêu đề thành đoạn văn, bảng từ dòng tiêu đề cột (STT/TT),
// ghi chú cuối sheet thành đoạn văn; sheet sau sang trang mới; phần phụ lục đặt trong mục trang nằm ngang.
// Số hiển thị như Excel theo kiểu Việt Nam (1.234.567, số 0 có định dạng số ghi "-", ngày dd/mm/yyyy). File .xlsx vẫn xuất riêng.
// Không có đoạn "[COPY" (mẫu cũ) hoặc không có file phụ lục theo mẫu: giữ nguyên văn bản, ghi cảnh báo khi cần.
// WF-C2, WF-C3 (che_do bao_cao, quyet_dinh): văn bản mang binary "pl_hc" (phụ lục chuyên viên đã hoàn chỉnh) thì dán sheet của chính file đó
// (báo cáo: sheet BC-…; quyết định: sheet QĐ-…); bỏ binary này khỏi đầu ra.
const PizZip = require('pizzip');
function xun(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (a, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;'); }
function tt(a, k) { var m = a.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; }
function colN(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n - 1; }
function txt(x) { return xun((String(x || '').match(/<(?:w:)?t\b[^>]*>[\s\S]*?<\/(?:w:)?t>/g) || []).map(function (t) { return t.replace(/<[^>]+>/g, ''); }).join('')); }
var nhom3 = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
// ---- đọc file phụ lục Excel ----
function docXlsx(buf) {
  var z = new PizZip(buf), doc = function (n) { var f = z.file(n); return f ? f.asText() : ''; };
  var ss = (doc('xl/sharedStrings.xml').match(/<si\b[\s\S]*?<\/si>/g) || []).map(txt);
  var st = doc('xl/styles.xml');
  var fonts = ((st.match(/<fonts\b[\s\S]*?<\/fonts>/) || [''])[0].match(/<font\b[^>]*?(?:\/>|>[\s\S]*?<\/font>)/g) || []);
  var nf = {}; (st.match(/<numFmt\b[^>]*\/>/g) || []).forEach(function (n) { nf[tt(n, 'numFmtId')] = xun(tt(n, 'formatCode') || ''); });
  var xfs = ((st.match(/<cellXfs\b[\s\S]*?<\/cellXfs>/) || [''])[0].match(/<xf\b[^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g) || []).map(function (x) {
    var f = fonts[+tt(x, 'fontId') || 0] || '', id = tt(x, 'numFmtId') || '0', code = nf[id] || '', al = (x.match(/<alignment\b[^>]*\/>/) || [''])[0];
    var loai = (/^(1[4-9]|2[0-2]|4[5-7])$/.test(id) || /[dy]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]/g, ''))) ? 'ngay' : (id !== '0' && id !== '49' ? 'so' : '');
    return { dam: /<b\/>|<b val="(1|true)"\/>/.test(f), nghieng: /<i\/>|<i val="(1|true)"\/>/.test(f), canh: tt(al, 'horizontal') || '', so: loai };
  });
  var wb = doc('xl/workbook.xml'), rel = doc('xl/_rels/workbook.xml.rels'), dich = {};
  (rel.match(/<Relationship\b[^>]*\/>/g) || []).forEach(function (r) { dich[tt(r, 'Id')] = tt(r, 'Target'); });
  return (wb.match(/<sheet\b[^>]*\/>/g) || []).map(function (s) {
    var x = doc('xl/' + String(dich[tt(s, 'r:id')] || '').replace(/^\/?xl\//, ''));
    var rows = [], cols = {}, an = {};
    (x.match(/<col\b[^>]*\/>/g) || []).forEach(function (c) { for (var i = +tt(c, 'min'); i <= Math.min(+tt(c, 'max'), 80); i++) { cols[i - 1] = +tt(c, 'width'); if (tt(c, 'hidden') === '1') an[i - 1] = true; } });
    ((x.match(/<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/) || ['', ''])[1]).replace(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g, function (a, at, inner) {
      var r = { r: +tt(at, 'r'), an: tt(at, 'hidden') === '1', c: {} };
      (inner || '').replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (b, ca, ci) {
        var t = tt(ca, 't'), v = (ci || '').match(/<v>([\s\S]*?)<\/v>/), k = xfs[+tt(ca, 's') || 0] || {}, val = '';
        if (t === 's' && v) val = ss[+v[1]] || ''; else if (t === 'inlineStr') val = txt((ci.match(/<is>([\s\S]*?)<\/is>/) || ['', ''])[1]); else if (t === 'str' && v) val = xun(v[1]); else if (v) val = Number(v[1]);
        r.c[colN(tt(ca, 'r').match(/^[A-Z]+/)[0])] = { v: val, k: k };
      });
      rows.push(r);
    });
    var merges = (x.match(/<mergeCell ref="[^"]+"\/>/g) || []).map(function (m) {
      var p = m.match(/ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/); return p ? { c0: colN(p[1]), r0: +p[2], c1: colN(p[3]), r1: +p[4] } : null;
    }).filter(Boolean);
    return { ten: xun(tt(s, 'name')), an: tt(s, 'state') === 'hidden' || tt(s, 'state') === 'veryHidden', rows: rows, cols: cols, anCot: an, merges: merges };
  });
}
// giá trị ô → chữ hiển thị
function hienThi(o) {
  if (!o || o.v === '' || o.v === null || o.v === undefined) return '';
  if (typeof o.v !== 'number') return String(o.v);
  var v = o.v;
  if (o.k.so === 'ngay') { var d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000); return ('0' + d.getUTCDate()).slice(-2) + '/' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '/' + d.getUTCFullYear(); }
  if (o.k.so === 'so') { if (Math.round(v) === 0) return '-'; return (v < 0 ? '-' : '') + nhom3(Math.round(Math.abs(v))); }
  return Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
}
// ---- dựng phần Word cho một sheet ----
var FONT = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
function run(t, o) {
  var rp = FONT + (o.dam ? '<w:b/>' : '') + (o.nghieng ? '<w:i/>' : '') + '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>';
  return String(t).split('\n').map(function (d, i) { return (i ? '<w:r><w:rPr>' + rp + '</w:rPr><w:br/></w:r>' : '') + '<w:r><w:rPr>' + rp + '</w:rPr><w:t xml:space="preserve">' + esc(d) + '</w:t></w:r>'; }).join('');
}
function doan(t, o) {
  var jc = { center: 'center', right: 'right', centerContinuous: 'center', justify: 'both' }[o.canh] || 'left';
  return '<w:p><w:pPr><w:spacing w:before="0" w:after="' + (o.sau || 0) + '" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="' + jc + '"/></w:pPr>' + (t === '' ? '' : run(t, o)) + '</w:p>';
}
function sheetWord(sh, rongTrang) {
  var laSTT = function (v) { return /^(STT|TT)$/i.test(String(v).trim()); };
  var rows = sh.rows.filter(function (r) { return !r.an && Object.keys(r.c).some(function (k) { return hienThi(r.c[k]) !== '' && !sh.anCot[k]; }); });
  var h = -1; rows.forEach(function (r, i) { if (h < 0 && Object.keys(r.c).some(function (k) { return laSTT(r.c[k].v); })) h = i; });
  if (h < 0) return '';
  var cuoi = rows.length; rows.forEach(function (r, i) { if (i > h && cuoi === rows.length) { var t = Object.keys(r.c).map(function (k) { return hienThi(r.c[k]); }).filter(Boolean)[0] || ''; if (/^\(?\s*Ghi chú/i.test(t)) cuoi = i; } });
  // cột dùng: từ cột STT tới cột có dữ liệu xa nhất của bảng, bỏ cột ẩn
  var c0 = Math.min.apply(null, Object.keys(rows[h].c).filter(function (k) { return hienThi(rows[h].c[k]) !== ''; }).map(Number));
  var c1 = c0; rows.slice(h, cuoi).forEach(function (r) { Object.keys(r.c).forEach(function (k) { if (hienThi(r.c[k]) !== '' && +k > c1) c1 = +k; }); });
  sh.merges.forEach(function (m) { if (m.r0 === rows[h].r && m.c1 > c1) c1 = m.c1; });
  var ds = []; for (var c = c0; c <= c1; c++) if (!sh.anCot[c]) ds.push(c);
  // độ rộng: theo tỷ lệ cột của mẫu, nhưng mỗi cột tối thiểu đủ chứa từ dài nhất (số tiền, số hiệu) để không ngắt giữa số
  var w = ds.map(function (c) { return sh.cols[c] || 9; }), tong = w.reduce(function (a, b) { return a + b; }, 0);
  var toiThieu = ds.map(function (c) {
    var n = 2; rows.slice(h, cuoi).forEach(function (r) {
      var g = sh.merges.filter(function (m) { return m.r0 <= r.r && r.r <= m.r1 && m.c0 <= c && c <= m.c1 && m.c1 > m.c0; })[0];
      if (g || !r.c[c]) return;
      String(hienThi(r.c[c])).split(/[\s\n]+/).forEach(function (t) { if (t.length > n) n = t.length; });
    });
    return Math.min(2800, n * 105 + 140);
  });
  var tm = toiThieu.reduce(function (a, b) { return a + b; }, 0);
  if (tm > rongTrang) toiThieu = toiThieu.map(function (x) { return Math.floor(x * rongTrang / tm); });
  var tw = w.map(function (x) { return rongTrang * x / tong; }), co = tw.map(function () { return false; });
  for (var vong = 0; vong < ds.length; vong++) {
    var thieu = 0, du = 0;
    tw.forEach(function (x, i) { if (!co[i] && x < toiThieu[i]) { thieu += toiThieu[i] - x; tw[i] = toiThieu[i]; co[i] = true; } });
    if (!thieu) break;
    tw.forEach(function (x, i) { if (!co[i]) du += x; });
    if (du <= 0) break;
    tw = tw.map(function (x, i) { return co[i] ? x : x - thieu * x / du; });
  }
  tw = tw.map(function (x) { return Math.max(300, Math.floor(x)); });
  var twTong = tw.reduce(function (a, b) { return a + b; }, 0);
  var out = [];
  // tiêu đề trên bảng
  rows.slice(0, h).forEach(function (r) {
    var ks = Object.keys(r.c).filter(function (k) { return hienThi(r.c[k]) !== '' && !sh.anCot[k]; });
    if (!ks.length) return;
    var o = r.c[ks[0]], t = ks.map(function (k) { return hienThi(r.c[k]); }).join('   ');
    out.push(doan(t, { dam: o.k.dam, nghieng: o.k.nghieng, canh: o.k.canh || (+ks[0] > c0 + 1 ? 'right' : 'left'), sz: 26 }));
  });
  // bảng
  var gop = {}; // 'r|c' → {span, vm: 'restart'|'continue', bo}
  sh.merges.forEach(function (m) {
    for (var r = m.r0; r <= m.r1; r++) for (var c = m.c0; c <= m.c1; c++) gop[r + '|' + c] = { m: m };
  });
  var hdrCuoi = rows[h].r; sh.merges.forEach(function (m) { if (m.r0 === rows[h].r) hdrCuoi = Math.max(hdrCuoi, m.r1); });
  var bang = rows.slice(h, cuoi);
  if (bang[1] && bang[1].r === hdrCuoi + 1) { var so = Object.keys(bang[1].c).map(function (k) { return String(hienThi(bang[1].c[k])); }).filter(Boolean); if (so.length >= 3 && so.every(function (t) { return /^\d+(\s*=.*)?$/.test(t); })) hdrCuoi++; }
  var tr = bang.map(function (r) {
    var o = '', laDau = r.r <= hdrCuoi;
    for (var i = 0; i < ds.length; i++) {
      var c = ds[i], g = gop[r.r + '|' + c], span = 1, vm = '';
      if (g) {
        var m = g.m;
        if (c !== m.c0 && ds.indexOf(m.c0) >= 0) continue; // ô bị gộp ngang
        for (var j = i + 1; j < ds.length && ds[j] <= m.c1; j++) span++;
        if (m.r1 > m.r0) vm = r.r === m.r0 ? 'restart' : 'continue';
      }
      var wc = 0; for (var q = i; q < i + span; q++) wc += tw[q];
      var cell = vm === 'continue' ? null : (g ? r.c[g.m.c0] || r.c[c] : r.c[c]), t = hienThi(cell), k = cell ? cell.k : {};
      var canh = k.canh || (cell && typeof cell.v === 'number' && k.so !== 'ngay' && !laDau ? 'right' : (laDau ? 'center' : 'left'));
      o += '<w:tc><w:tcPr><w:tcW w:w="' + wc + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : '') + (vm ? '<w:vMerge' + (vm === 'restart' ? ' w:val="restart"' : '') + '/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + doan(t, { dam: k.dam || laDau, nghieng: k.nghieng, canh: canh, sz: 22 }) + '</w:tc>';
      i += span - 1;
    }
    return '<w:tr><w:trPr><w:cantSplit/>' + (laDau ? '<w:tblHeader/>' : '') + '</w:trPr>' + o + '</w:tr>';
  });
  var vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (b) { return '<w:' + b + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join('');
  out.push('<w:tbl><w:tblPr><w:tblW w:w="' + twTong + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="57" w:type="dxa"/><w:right w:w="57" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + tw.map(function (x) { return '<w:gridCol w:w="' + x + '"/>'; }).join('') + '</w:tblGrid>' + tr.join('') + '</w:tbl>');
  // ghi chú cuối sheet
  rows.slice(cuoi).forEach(function (r) {
    var ks = Object.keys(r.c).filter(function (k) { return hienThi(r.c[k]) !== '' && !sh.anCot[k]; });
    if (ks.length) out.push(doan(ks.map(function (k) { return hienThi(r.c[k]); }).join('   '), { nghieng: r.c[ks[0]].k.nghieng, canh: 'left', sz: 24 }));
  });
  return out.join('');
}
// ---- chèn vào văn bản ----
function danVao(docBuf, sheets) {
  var z = new PizZip(docBuf), x = z.file('word/document.xml').asText();
  var ps = x.match(/<w:p\b(?:(?!<w:p\b)[\s\S])*?<\/w:p>/g) || [];
  var p = ps.filter(function (q) { return /^\s*\[COPY\b/i.test(txt(q)); })[0];
  if (!p) return null;
  var laQD = /QĐ-/.test(txt(p));
  var chon = sheets.filter(function (s) { return !s.an && (laQD ? /^QĐ-/.test(s.ten) : /^BC-/.test(s.ten)); });
  if (!chon.length) return { buf: null, so: 0 };
  var sect = (x.match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>(?=\s*<\/w:body>)/) || [''])[0];
  if (!sect) return { buf: null, so: 0 };
  var pw = +((sect.match(/<w:pgSz\b[^>]*w:w="(\d+)"/) || [0, 11906])[1]), ph = +((sect.match(/<w:pgSz\b[^>]*w:h="(\d+)"/) || [0, 16838])[1]);
  var ml = +((sect.match(/<w:pgMar\b[^>]*w:left="(\d+)"/) || [0, 1134])[1]), mr = +((sect.match(/<w:pgMar\b[^>]*w:right="(\d+)"/) || [0, 1134])[1]);
  var ngang = sect.replace(/<w:pgSz\b[^>]*\/>/, '<w:pgSz w:w="' + Math.max(pw, ph) + '" w:h="' + Math.min(pw, ph) + '" w:orient="landscape"/>');
  var rong = Math.max(pw, ph) - ml - mr;
  // đoạn ngắt mục: các trang trước giữ khổ dọc như mẫu; phụ lục khổ ngang
  var ngat = '<w:p><w:pPr>' + sect.replace(/<w:type\b[^>]*\/>/, '') + '</w:pPr></w:p>';
  var noi = chon.map(function (s, i) { return (i ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '') + sheetWord(s, rong); }).join('');
  var sectNgang = ngang.replace(/<w:type\b[^>]*\/>/, '<w:type w:val="nextPage"/>');
  // thay sectPr cuối thân văn bản trước (bản sao trong đoạn ngắt trùng chữ với nó)
  x = x.replace(/<w:sectPr\b[\s\S]*?<\/w:sectPr>(?=\s*<\/w:body>)/, function () { return sectNgang; }).replace(p, function () { return ngat + noi; });
  z.file('word/document.xml', x);
  return { buf: z.generate({ type: 'nodebuffer', compression: 'STORE' }), so: chon.length };
}
// ---- Chạy ----
const items = $input.all(), out = [];
let sheets = null, loiPL = '';
for (let i = 0; i < items.length; i++) {
  const it = items[i];
  if (/\.xlsx$/i.test(String(it.json.ten_file || '')) && it.binary && it.binary.data) {
    try { sheets = docXlsx(await this.helpers.getBinaryDataBuffer(i, 'data')); } catch (e) { loiPL = String(e.message || e).slice(0, 120); }
  }
}
for (let i = 0; i < items.length; i++) {
  let it = items[i];
  if (!/\.docx$/i.test(String(it.json.ten_file || '')) || !it.binary || !it.binary.data) { out.push(it); continue; }
  const j = Object.assign({}, it.json);
  let shDung = sheets, loiDung = loiPL;
  if (it.binary.pl_hc) {
    try { shDung = docXlsx(await this.helpers.getBinaryDataBuffer(i, 'pl_hc')); loiDung = ''; } catch (e) { shDung = null; loiDung = 'phu luc hoan chinh: ' + String(e.message || e).slice(0, 120); }
    it = { json: it.json, binary: { data: it.binary.data } };
  }
  try {
    const kq = danVao(await this.helpers.getBinaryDataBuffer(i, 'data'), shDung || []);
    if (kq === null) { out.push(it); continue; }
    if (!kq.buf) { j.canh_bao = [j.canh_bao, 'Dan_Phu_Luc_Word: khong co sheet phu luc theo mau de dan vao ' + j.ten_file + (loiDung ? ' (' + loiDung + ')' : '')].filter(Boolean).join(' | '); out.push({ json: j, binary: it.binary }); continue; }
    out.push({ json: j, binary: { data: await this.helpers.prepareBinaryData(kq.buf, it.binary.data.fileName || j.ten_file, it.binary.data.mimeType) } });
  } catch (e) {
    j.canh_bao = [j.canh_bao, 'Dan_Phu_Luc_Word loi (' + String(e.message || e).slice(0, 150) + '): giu van ban, dan phu luc bang tay'].filter(Boolean).join(' | ');
    out.push({ json: j, binary: it.binary });
  }
}
return out;
