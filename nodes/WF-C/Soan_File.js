// ---- Giải nén ZIP thuần JS (inflate theo RFC1951) và đóng gói lại kiểu store ----
function inflateRaw(src) {
  var out = [], pos = 0, bitbuf = 0, bitcnt = 0;
  function bits(n) { while (bitcnt < n) { if (pos >= src.length) throw new Error('inflate: het du lieu'); bitbuf |= src[pos++] << bitcnt; bitcnt += 8; } var v = bitbuf & ((1 << n) - 1); bitbuf >>>= n; bitcnt -= n; return v; }
  function build(lengths, n) {
    var count = new Array(16).fill(0), sym = new Array(n), offs = new Array(16), i;
    for (i = 0; i < n; i++) count[lengths[i]]++;
    count[0] = 0; offs[1] = 0;
    for (i = 1; i < 15; i++) offs[i + 1] = offs[i] + count[i];
    for (i = 0; i < n; i++) if (lengths[i]) sym[offs[lengths[i]]++] = i;
    return { count: count, sym: sym };
  }
  function decode(h) {
    var code = 0, first = 0, index = 0;
    for (var len = 1; len < 16; len++) {
      code |= bits(1); var c = h.count[len];
      if (code - c < first) return h.sym[index + (code - first)];
      index += c; first += c; first <<= 1; code <<= 1;
    }
    throw new Error('inflate: ma sai');
  }
  var LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  var LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  var DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  var DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  var fixL = null, fixD = null;
  function codes(lh, dh) {
    for (;;) {
      var s = decode(lh);
      if (s < 256) out.push(s);
      else if (s === 256) return;
      else {
        s -= 257; var len = LB[s] + bits(LE[s]);
        var ds = decode(dh); var dist = DB[ds] + bits(DE[ds]);
        var st = out.length - dist;
        for (var k = 0; k < len; k++) out.push(out[st + k]);
      }
    }
  }
  var last;
  do {
    last = bits(1); var type = bits(2);
    if (type === 0) {
      bitbuf = 0; bitcnt = 0;
      var len = src[pos] | (src[pos + 1] << 8); pos += 4;
      for (var j = 0; j < len; j++) out.push(src[pos++]);
    } else if (type === 1) {
      if (!fixL) {
        var l = new Array(288), i;
        for (i = 0; i < 144; i++) l[i] = 8; for (; i < 256; i++) l[i] = 9; for (; i < 280; i++) l[i] = 7; for (; i < 288; i++) l[i] = 8;
        fixL = build(l, 288); var d = new Array(30).fill(5); fixD = build(d, 30);
      }
      codes(fixL, fixD);
    } else if (type === 2) {
      var nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4;
      var ORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
      var cl = new Array(19).fill(0);
      for (var q = 0; q < ncode; q++) cl[ORD[q]] = bits(3);
      var ch = build(cl, 19), lens = [], prev;
      while (lens.length < nlen + ndist) {
        var sy = decode(ch);
        if (sy < 16) lens.push(sy);
        else if (sy === 16) { prev = lens[lens.length - 1]; var r = 3 + bits(2); while (r--) lens.push(prev); }
        else if (sy === 17) { var r2 = 3 + bits(3); while (r2--) lens.push(0); }
        else { var r3 = 11 + bits(7); while (r3--) lens.push(0); }
      }
      codes(build(lens.slice(0, nlen), nlen), build(lens.slice(nlen), ndist));
    } else throw new Error('inflate: block sai');
  } while (!last);
  return Buffer.from(out);
}
function unzip(buf) {
  var eocd = -1;
  for (var i = buf.length - 22; i >= 0; i--) { if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('Khong phai file zip');
  var n = buf.readUInt16LE(eocd + 10), off = buf.readUInt32LE(eocd + 16), files = [];
  for (var k = 0; k < n; k++) {
    var method = buf.readUInt16LE(off + 10), csize = buf.readUInt32LE(off + 20);
    var nl = buf.readUInt16LE(off + 28), el = buf.readUInt16LE(off + 30), cl = buf.readUInt16LE(off + 32), lho = buf.readUInt32LE(off + 42);
    var name = buf.slice(off + 46, off + 46 + nl).toString('utf8');
    var dataStart = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    var raw = buf.slice(dataStart, dataStart + csize);
    files.push({ name: name, data: method === 0 ? Buffer.from(raw) : inflateRaw(raw) });
    off += 46 + nl + el + cl;
  }
  return files;
}
var CT = [];
(function () { for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CT[n] = c >>> 0; } })();
function crc32(buf) { var c = 0xFFFFFFFF; for (var i = 0; i < buf.length; i++) c = CT[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files) {
  var parts = [], cen = [], off = 0;
  files.forEach(function (f) {
    var name = Buffer.from(f.name, 'utf8'), data = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data, 'utf8');
    var crc = crc32(data), h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);
    h.writeUInt16LE(0, 10); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22);
    h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
    parts.push(h, name, data);
    var c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(0x21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    cen.push(c, name);
    off += 30 + name.length + data.length;
  });
  var cenBuf = Buffer.concat(cen), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10);
  e.writeUInt32LE(cenBuf.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat([cenBuf, e]));
}
// ---- Thao tác document.xml: tách khối cấp cao, đọc/ghi đoạn, ô bảng ----
function xesc(s) { return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;'); }
function xunesc(s) { return s.split('&lt;').join('<').split('&gt;').join('>').split('&quot;').join('"').split('&apos;').join("'").split('&amp;').join('&'); }
function findClose(xml, from, tag) {
  // vị trí ngay sau thẻ đóng </tag> khớp với thẻ mở tại from (có đếm lồng nhau)
  var depth = 0, re = new RegExp('<(/?)' + tag + '(?=[\\s>/])[^>]*?(/?)>', 'g'); re.lastIndex = from;
  var m;
  while ((m = re.exec(xml))) {
    if (m[2] === '/') { if (depth === 0) return re.lastIndex; continue; }
    if (m[1] === '/') { depth--; if (depth === 0) return re.lastIndex; } else depth++;
  }
  throw new Error('Khong dong the ' + tag);
}
function splitBlocks(inner, tags) {
  // tách chuỗi thành các khối cấp cao theo danh sách thẻ (vd ['w:p','w:tbl']); phần còn lại giữ dạng 'raw'
  var out = [], i = 0, re = new RegExp('<(' + tags.join('|') + ')(?=[\\s>/])', 'g'), m;
  while ((m = re.exec(inner))) {
    if (m.index > i) out.push({ t: 'raw', x: inner.slice(i, m.index) });
    var end = findClose(inner, m.index, m[1]);
    out.push({ t: m[1], x: inner.slice(m.index, end) });
    i = end; re.lastIndex = end;
  }
  if (i < inner.length) out.push({ t: 'raw', x: inner.slice(i) });
  return out;
}
function pText(px) { var s = '', re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g, m; while ((m = re.exec(px))) s += m[1] !== undefined ? xunesc(m[1]) : '\t'; return s; }
function pPr(px) { var m = px.match(/<w:pPr>[\s\S]*?<\/w:pPr>/); return m ? m[0] : ''; }
function runs(px) { return splitBlocks(px, ['w:r']).filter(function (b) { return b.t === 'w:r'; }).map(function (b) { return b.x; }); }
function rPrOf(rx) { var m = rx && rx.match(/<w:rPr>[\s\S]*?<\/w:rPr>/); return m ? m[0] : ''; }
function mkRun(rpr, text) {
  return String(text).split('\n').map(function (ln, k) {
    return '<w:r>' + rpr + (k > 0 ? '<w:br/>' : '') + ln.split('\t').map(function (seg, j) { return (j > 0 ? '<w:tab/>' : '') + '<w:t xml:space="preserve">' + xesc(seg) + '</w:t>'; }).join('') + '</w:r>';
  }).join('');
}
function pOpen(px) { return px.match(/^<w:p(?:\s[^>]*)?>/)[0]; }
function setPText(px, text, opt) {
  // ghi lại toàn bộ đoạn bằng một run, giữ pPr và định dạng run đầu (hoặc run có chữ đầu tiên)
  opt = opt || {};
  var rs = runs(px), r0 = rs.filter(function (r) { return /<w:t[\s>]/.test(r); })[0] || rs[0] || '';
  var rpr = rPrOf(r0);
  if (!rpr) { var pp = pPr(px).match(/<w:rPr>[\s\S]*?<\/w:rPr>/); if (pp) rpr = pp[0].replace(/<w:(ins|del|rPrChange)\b[^>]*\/>/g, ''); }
  if (opt.noBold) rpr = rpr.replace(/<w:b\/>|<w:b w:val="[^"]*"\/>|<w:bCs\/>/g, '');
  if (opt.bold && rpr.indexOf('<w:b/>') < 0) rpr = rpr ? rpr.replace('<w:rPr>', '<w:rPr><w:b/>') : '<w:rPr><w:b/></w:rPr>';
  return pOpen(px) + pPr(px) + mkRun(rpr, text) + '</w:p>';
}
function appendPText(px, text) {
  // thêm chữ vào cuối đoạn, dùng định dạng run cuối nhưng bỏ đậm
  var rs = runs(px).filter(function (r) { return /<w:t[\s>]/.test(r); });
  var rpr = rPrOf(rs[rs.length - 1]).replace(/<w:b\/>|<w:b w:val="[^"]*"\/>|<w:bCs\/>/g, '');
  return px.replace(/<\/w:p>$/, mkRun(rpr, text) + '</w:p>');
}
function tblRows(tx) { return splitBlocks(tx, ['w:tr']); }
function rowCells(rx) { return splitBlocks(rx, ['w:tc']); }
function cellText(cx) { return splitBlocks(cx, ['w:p']).filter(function (b) { return b.t === 'w:p'; }).map(function (b) { return pText(b.x); }).join('\n'); }
function setCell(cx, text, opt) {
  var bl = splitBlocks(cx, ['w:p']), first = true;
  return bl.map(function (b) {
    if (b.t !== 'w:p') return b.x;
    if (!first) return '';
    first = false;
    var p = setPText(b.x, text, opt);
    if (opt && opt.right) { p = p.replace(/<w:jc w:val="[^"]*"\/>/, ''); var coInd = /<w:ind\b/.test(pPr(p)), them = '<w:jc w:val="right"/>' + (coInd ? '' : '<w:ind w:right="135"/>');
      if (coInd && !/<w:ind\b[^>]*w:right=/.test(pPr(p))) p = p.replace(/<w:ind\b/, '<w:ind w:right="135"');
      p = /<w:pPr>/.test(p) ? p.replace('<w:pPr>', '<w:pPr>' + them) : p.replace(/^(<w:p(?:\s[^>]*)?>)/, '$1<w:pPr>' + them + '</w:pPr>'); }
    return p;
  }).join('');
}
function batTat(rpr, tag) { var m = rpr.match(new RegExp('<w:' + tag + '(?: w:val="([^"]*)")?\\/>')); return !!m && !/^(0|false|none)$/.test(m[1] || ''); }
// Dòng có nhãn in đậm (không nghiêng) như "Tổng số", "1 Vốn đầu tư công": số tiền cũng in đậm
function nhanDam(rx) {
  var ps = splitBlocks(rx, ['w:p']).filter(function (b) { return b.t === 'w:p' && /[A-Za-zÀ-ỹĐđ]/.test(pText(b.x)); });
  if (!ps.length) return false;
  var r0 = runs(ps[0].x).filter(function (r) { return /<w:t[\s>]/.test(r); })[0] || '';
  var rp = rPrOf(r0) || ((pPr(ps[0].x).match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0]);
  return batTat(rp, 'b') && !batTat(rp, 'i');
}
// Tên dự án dài ở phần tiêu đề: tách 2 dòng cân đối tại khoảng trắng gần giữa
function haiDong(s, max) {
  s = String(s).trim(); if (s.length <= (max || 50)) return [s];
  var g = s.length / 2, best = -1;
  for (var i = 0; i < s.length; i++) if (s.charAt(i) === ' ' && (best < 0 || Math.abs(i - g) < Math.abs(best - g))) best = i;
  return best < 0 ? [s] : [s.slice(0, best), s.slice(best + 1)];
}
function lienTu(dv) { return /Sở Tài chính/i.test(String(dv || '')) ? ' cho ' : ' của '; }
function setPTwo(px, dau, sau) {
  // đoạn gồm phần đầu giữ định dạng run đầu (vd "Điều 4." đậm) và phần sau không đậm, không nghiêng
  var rs = runs(px).filter(function (r) { return /<w:t[\s>]/.test(r); });
  var r0 = rPrOf(rs[0]), r1 = rPrOf(rs[0]).replace(/<w:b\/>|<w:b w:val="[^"]*"\/>|<w:bCs\/>|<w:bCs w:val="[^"]*"\/>|<w:i\/>|<w:i w:val="[^"]*"\/>|<w:iCs\/>|<w:iCs w:val="[^"]*"\/>/g, '');
  return pOpen(px) + pPr(px) + mkRun(r0, dau) + mkRun(r1, sau) + '</w:p>';
}
function ngayVN(s) { return String(s == null ? '' : s).replace(/^(\d{1,2})\/0?(\d{1,2})\/(\d{4})/, function (m, d, mo, y) { return (d.length < 2 ? '0' + d : d) + '/' + (+mo) + '/' + y; }); }
function cham(v) { v = String(v); return /[.;:!?]$/.test(v) ? v : v + '.'; }
function thuTruong(cdt) { cdt = String(cdt || '').trim(); if (!cdt) return 'Thủ trưởng chủ đầu tư'; if (/^(UBND|Ủy ban nhân dân|Uỷ ban nhân dân)/i.test(cdt)) return 'Chủ tịch ' + cdt; if (/^Trường/i.test(cdt)) return 'Hiệu trưởng ' + cdt; return 'Giám đốc ' + cdt; }
function joinBlocks(bl) { return bl.map(function (b) { return b.x; }).join(''); }
function esc(s) { return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;'); }
function colL(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function xsheet(rows, widths, freeze) {
var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">' + (freeze ? '<pane ySplit="' + freeze + '" topLeftCell="A' + (freeze + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>';
rows.forEach(function (r, ri) {
x += '<row r="' + (ri + 1) + '">';
r.forEach(function (c, ci) {
if (c === null || c === undefined) return;
var cell = (typeof c === 'object') ? c : { v: c };
var ref = colL(ci) + (ri + 1), s = cell.s || 0;
if (cell.f) x += '<c r="' + ref + '" s="' + s + '"><f>' + esc(cell.f) + '</f><v>' + num(cell.v) + '</v></c>';
else if (typeof cell.v === 'number') x += '<c r="' + ref + '" s="' + s + '"><v>' + cell.v + '</v></c>';
else x += '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + esc(cell.v) + '</t></is></c>';
});
x += '</row>';
});
return x + '</sheetData></worksheet>';
}
function xlsx(sheets) {
var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">'
+ '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
+ '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
+ '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>'
+ '<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>'
+ '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
+ '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
+ '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
+ '</cellXfs></styleSheet>';
var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><calcPr fullCalcOnLoad="1"/><sheets>';
var rel = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
var files = [];
sheets.forEach(function (s, i) {
var n = i + 1;
ct += '<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
wb += '<sheet name="' + esc(s.name) + '" sheetId="' + n + '" r:id="rId' + n + '"/>';
rel += '<Relationship Id="rId' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/>';
files.push({ name: 'xl/worksheets/sheet' + n + '.xml', data: xsheet(s.rows, s.widths, s.freeze) });
});
var k = sheets.length + 1;
rel += '<Relationship Id="rId' + k + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
ct += '</Types>'; wb += '</sheets></workbook>';
files.push({ name: '[Content_Types].xml', data: ct }, { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' }, { name: 'xl/workbook.xml', data: wb }, { name: 'xl/_rels/workbook.xml.rels', data: rel }, { name: 'xl/styles.xml', data: styles });
return zipStore(files);
}
// ================= WF-C v3: điền vào file mẫu Word của Sở =================
var LF = String.fromCharCode(10);
function num(v) { if (v === null || v === undefined || v === '') return 0; var n = Number(String(v).split(',').join('')); return isNaN(n) ? 0 : Math.round(n); }
function has(v) { return !(v === null || v === undefined || v === ''); }
function fmt(v) { var n = Math.round(num(v)); var neg = n < 0; var s = String(Math.abs(n)); var o = ''; while (s.length > 3) { o = '.' + s.slice(-3) + o; s = s.slice(0, -3); } return (neg ? '-' : '') + s + o; }
function fmtDate(s) { if (!s) return ''; var t = String(s); var m = t.split('-'); if (m.length === 3 && m[0].length === 4) return m[2].slice(0, 2) + '/' + m[1] + '/' + m[0]; return t; }
var CH = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function ba3(n, full) {
  var tr = Math.floor(n / 100), ch = Math.floor((n % 100) / 10), dv = n % 10, r = [];
  if (tr > 0 || full) r.push(CH[tr] + ' trăm');
  if (ch > 1) { r.push(CH[ch] + ' mươi'); if (dv === 1) r.push('mốt'); else if (dv === 5) r.push('lăm'); else if (dv > 0) r.push(CH[dv]); }
  else if (ch === 1) { r.push('mười'); if (dv === 5) r.push('lăm'); else if (dv > 0) r.push(CH[dv]); }
  else if (dv > 0) { if (tr > 0 || full) r.push('lẻ'); r.push(CH[dv]); }
  return r.join(' ');
}
function bangChu(v) {
  var n = Math.round(Math.abs(num(v))); if (n === 0) return 'Không đồng';
  var U = ['', ' nghìn', ' triệu', ' tỷ'], g = [], i, out = [];
  while (n > 0) { g.push(n % 1000); n = Math.floor(n / 1000); }
  for (i = g.length - 1; i >= 0; i--) { if (g[i] === 0) continue; out.push(ba3(g[i], i < g.length - 1 && out.length > 0) + (i === 3 ? ' tỷ' : (i === 4 ? ' nghìn tỷ' : U[i % 4]))); }
  var s = out.join(' ').split('  ').join(' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
}
// ---- Phân 7 khoản chi phí theo mẫu Sở ----
var CATS = ['BT', 'XD', 'TB', 'QLDA', 'TV', 'KHAC', 'DP'];
var CAT_TEN = { BT: 'Chi phí bồi thường, hỗ trợ, tái định cư', XD: 'Chi phí xây dựng', TB: 'Chi phí thiết bị', QLDA: 'Chi phí quản lý dự án', TV: 'Chi phí tư vấn đầu tư xây dựng', KHAC: 'Chi phí khác', DP: 'Chi phí dự phòng' };
function catOf(name) {
  var n = String(name || '').toLowerCase();
  if (!n) return null;
  if (/dự phòng/.test(n)) return 'DP';
  if (/quản lý dự án|qlda/.test(n)) return 'QLDA';
  if (/tư vấn/.test(n)) return 'TV';
  if (/bồi thường|tái định cư|giải phóng mặt bằng|gpmb|bt, ?ht/.test(n)) return 'BT';
  // "Xây dựng và thiết bị" (Mẫu 04 hay ghi) là chi phí xây dựng; chỉ tên bắt đầu bằng thiết bị mới là chi phí thiết bị
  if (/^(chi phí\s+)?(mua sắm\s+)?thiết bị/.test(n)) return 'TB';
  if (/xây dựng|xây lắp/.test(n)) return 'XD';
  if (/thiết bị/.test(n)) return 'TB';
  if (/khác/.test(n)) return 'KHAC';
  return null;
}
function tinhKhoan(cp) {
  var isTong = function (r) { var t = String(r.name || '').toLowerCase(); return r.code === 'TONG' || t.indexOf('tổng') === 0 || t.indexOf('tong') === 0; };
  var isSum = function (r) { return String(r.is_summary_group).toLowerCase() === 'true'; };
  var nhom = {};
  cp.forEach(function (r) { if (isSum(r) && !isTong(r)) nhom[String(r.code)] = r; });
  var detail = cp.filter(function (r) { return !isSum(r) && !isTong(r); });
  var F = ['approved_budget_vnd', 'winning_bid_or_contract_vnd', 'cdt_settlement_vnd', 'verified_settlement_vnd', 'paid_amount_vnd', 'tmdt_vnd'];
  var K = {}; CATS.forEach(function (c) { K[c] = { rows: [], co: false }; F.forEach(function (f) { K[c][f] = 0; }); });
  detail.forEach(function (r) {
    var g = nhom[String(r.parent_code)];
    var c = (g && catOf(g.name)) || catOf(r.name) || 'KHAC';
    r._cat = c; K[c].rows.push(r); if (F.some(function (f) { return num(r[f]) !== 0; })) K[c].co = true;
    F.forEach(function (f) { K[c][f] += num(r[f]); });
  });
  // Dự toán thường chỉ ghi ở dòng nhóm: nếu chi tiết không có thì lấy ở nhóm
  Object.keys(nhom).forEach(function (code) {
    var g = nhom[code], c = catOf(g.name); if (!c) return;
    var con = detail.filter(function (r) { return String(r.parent_code) === code; });
    ['approved_budget_vnd', 'winning_bid_or_contract_vnd', 'tmdt_vnd'].forEach(function (f) {
      var sc = con.reduce(function (a, r) { return a + num(r[f]); }, 0);
      // Dòng nhóm của CĐT là số chính thức của khoản mục (dòng con hay thiếu, vd 5.6 chỉ có ở dòng diễn giải)
      if (num(g[f]) !== 0 && sc !== num(g[f])) { K[c][f] += num(g[f]) - sc; K[c].co = true; }
    });
  });
  return { K: K, detail: detail, nhom: nhom };
}
// ---- Mẫu Word thống nhất của Phòng (12/2026): chỗ chờ điền ghi [..], ………, (hoặc ...), hướng dẫn trong ngoặc vuông.
// Đưa về dạng mẫu cũ (nhãn trống, "Cán bộ thẩm tra tự nhận xét.", "Ví dụ:") để phần điền phía sau dùng chung; mẫu cũ (có "VD:", "Ví dụ:") giữ nguyên.
function thayTrongRun(px, fn) { return px.replace(/(<w:t(?:\s[^>]*)?>)([^<]*)(<\/w:t>)/g, function (m, a, s, c) { return a + xesc(fn(xunesc(s))) + c; }); }
function chuanHoaMau(bl, S) {
  // mẫu mới nhận theo dòng "[COPY sheet …]" (chỗ dán phụ lục) hoặc chỗ chờ "[Tên dự án]", "[Tên chủ đầu tư]"
  S.kieuMoi = bl.some(function (b) { return b.t === 'w:p' && /^\s*\[COPY\s|\[Tên dự án|\[Tên [Cc]hủ đầu tư\]/.test(pText(b.x)); });
  S.cauKhongKT = ''; S.mau23 = [];
  if (!S.kieuMoi) return bl;
  var CHU = /[A-Za-zÀ-ỹĐđ]{3,}/;
  var boNgoac = function (s) { return String(s).replace(/\[[^\]\)]*[\]\)]/g, '').replace(/\([^)]*\)/g, ''); };
  // phần sau nhãn chỉ là chỗ chờ điền (không có dữ liệu thật): có […]/[..] hoặc "(hoặc ...)", bỏ đi thì không còn chữ
  var laCho = function (r) {
    if (/[\d….]\s*đồng/.test(r)) return false; // chỗ chờ số tiền "… đồng": để phần điền số tiền xử lý
    if (/\(hoặc\s/.test(r)) return true;
    if (!/[…\[]/.test(r)) return false;
    return !CHU.test(boNgoac(r).replace(/khởi công|hoàn thành|ngày|tháng|năm/gi, ''));
  };
  var dvTN = has(S.da.don_vi_tiep_nhan) ? String(S.da.don_vi_tiep_nhan).trim() : '';
  var thay = function (s) {
    return s.replace(/\[Tên dự án[^\]]*\]/g, S.G('ten_du_an')).replace(/\[Tên [Cc]hủ đầu tư\]/g, S.G('chu_dau_tu'))
      .replace(/\[đơn vị tiếp nhận( tài sản)?\]/g, dvTN || '[CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]')
      .replace(/\s*\(Bằng chữ:[\s….]*\)/g, '').replace(/\s*\(hoặc:?\s[^)]*\)/g, '');
  };
  var CHO_THAY = /\[Tên dự án|\[Tên [Cc]hủ đầu tư\]|\[đơn vị tiếp nhận|\(Bằng chữ:[\s….]*\)|\(hoặc:?\s/;
  var MUC8 = /chấp hành quy định về quản lý đầu tư công|quản lý chi phí đầu tư|quản lý tài sản đầu tư|trách nhiệm của từng cấp|Kết quả thực hiện của dự án/;
  var coKL = bl.some(function (b) { return b.t === 'w:p' && /^Căn cứ Kết lu[ậa][tn]/i.test(pText(b.x).trim()); });
  var out = [], cur = '', viDu = null, nx12 = false;
  var push = function (b, text) { out.push(text === undefined ? b : { t: 'w:p', x: setPText(b.x, text) }); };
  for (var i = 0; i < bl.length; i++) {
    var b = bl[i];
    if (b.t !== 'w:p') { out.push(b); continue; }
    var t = pText(b.x), tt = t.trim(), m;
    var hm = tt.match(/^(\d+(?:\.\d+)*)\.?\s/) || tt.match(/^([IVX]+)\.\s/);
    if (hm || /^Bảng tổng hợp/.test(tt)) {
      // hết mục 1.2, 2.3: chèn "Ví dụ:" để phần sau sinh nhận xét tự động (danh mục, công nợ Mẫu 03…)
      if (((cur === '1.2' && nx12) || cur === '2.3') && viDu) { out.push({ t: 'w:p', x: setPText(viDu.x, 'Ví dụ:') }); }
      viDu = null; cur = hm ? hm[1] : 'TH'; nx12 = cur === '1.2' && /Nhận xét/.test(tt);
    }
    if (/^\(áp dụng khi thẩm tra[^)]*\)\.?$/.test(tt)) continue;
    // đoạn hướng dẫn cả đoạn trong ngoặc vuông ("[Trường hợp …]", "[nêu …]"): bỏ
    if (/^\[(Trường hợp|[Nn]êu|[Gg]hi)[^\]]*\]\.?$/.test(tt)) continue;
    if ((m = tt.match(/^Trường hợp dự án không kiểm toán, thanh tra thì nêu:\s*(.+)$/))) { S.cauKhongKT = m[1].trim(); continue; }
    if (/^Nhận xét cụ thể các nội dung sau:?$/.test(tt)) continue;
    if (cur === '1.2' && /^- /.test(tt)) viDu = b;
    if (cur === '2.3' && /^- /.test(tt)) { viDu = b; S.mau23.push(tt); continue; }
    if (cur === '2.3' && /^\* Nhận xét:?$/.test(tt)) viDu = b;
    // "* Nhận xét:" của mục 3.x: các đoạn hướng dẫn phía sau (đến tiêu đề, bảng, ĐVT) thay bằng nhận xét tự động
    if (/^3\./.test(cur) && /^\* Nhận xét:?$/.test(tt)) {
      var j = i + 1;
      while (j < bl.length && bl[j].t === 'w:p') { var u = pText(bl[j].x).trim(); if (/^(\d+(\.\d+)*\.?\s|[IVX]+\.\s|Bảng tổng hợp|ĐVT|Đơn vị tính|\(Chi tiết)/.test(u)) break; j++; }
      push(b, '* Nhận xét: Cán bộ thẩm tra tự nhận xét.'); i = j - 1; continue;
    }
    if (/^Căn cứ Nghị quyết số\s*…/.test(tt) && /chủ trương đầu tư/.test(tt)) { if (has(S.da.qd_chu_truong)) { push(b, 'Căn cứ Nghị quyết (Quyết định) phê duyệt chủ trương đầu tư;'); continue; } }
    if (/^Căn cứ Quyết định số\s*…/.test(tt) && /phê duyệt Dự án/i.test(tt)) {
      if (/thông tin chính của dự án/.test(tt)) { if (S.qdDA) { push(b, 'Căn cứ Quyết định số ... ngày ... của ... về việc phê duyệt, điều chỉnh dự án; thông tin chính của dự án như sau:'); continue; } }
      else {
        if (has(S.da.qd_phe_duyet_du_an)) push(b, 'Căn cứ các Quyết định phê duyệt, điều chỉnh dự án;'); else push(b, thay(t));
        // mẫu không có dòng căn cứ kết luận thanh tra, kiểm toán: hồ sơ có kết luận thì thêm (người dùng chốt 09/12/2026)
        if (!coKL && has(S.da.ket_luan_thanh_tra)) push(b, 'Căn cứ ' + String(S.da.ket_luan_thanh_tra).trim().replace(/;?$/, ';'));
        continue;
      }
    }
    if (/^- Nhóm dự án:\s*Nhóm\s*\[/.test(tt)) { push(b, '- Nhóm dự án: Nhóm ...'); continue; }
    // dòng chi tiết công nợ (mục 6.1 báo cáo): liệt kê từng khoản theo cột 10 Phụ lục 02
    if (/^\(+\s*chi tiết:/i.test(tt) && /phụ lục\s*\d+/i.test(tt)) {
      var soPL = tt.match(/phụ lục\s*(\d+)/i)[1];
      var ds = S.congNo.map(function (c) { return (c.so > 0 ? 'thanh toán chi phí ' : 'thu hồi chi phí ') + c.ten.replace(/^(chi )?phí\s+/i, '') + (c.don_vi ? (c.so > 0 ? lienTu(c.don_vi) : ' của ') + c.don_vi : '') + ': ' + fmt(Math.abs(c.so)) + ' đồng'; });
      if (ds.length) push(b, '(Chi tiết: ' + ds.join('; ') + ') theo Phụ lục ' + soPL + ' đính kèm.');
      else if (S.no_tra || S.no_thu) push(b, '(Chi tiết theo Phụ lục ' + soPL + ' đính kèm.) [ĐIỀN TAY: từng khoản nợ phải trả, phải thu theo Mẫu số 07/QTDA]');
      continue;
    }
    if ((m = tt.match(/^([^:\[…]{2,160}?):\s*(.*)$/)) && laCho(m[2])) {
      var nh = m[1] + ':';
      if (/tồn đọng|quy đổi/.test(m[1])) nh += ' … đồng.';
      else if (MUC8.test(m[1])) nh += ' VD:';
      push(b, nh); continue;
    }
    if (CHO_THAY.test(t)) {
      var x2 = thayTrongRun(b.x, thay);
      if (CHO_THAY.test(pText(x2))) { var dau = (tt.match(/^Điều \d+\.\s*/) || [''])[0]; x2 = dau ? setPTwo(b.x, dau, thay(tt.slice(dau.length))) : setPText(b.x, thay(t)); }
      out.push({ t: 'w:p', x: x2 }); continue;
    }
    out.push(b);
  }
  return out;
}
// ---- Điền một văn bản mẫu ----
function dienMau(xml, S) {
  var bs = xml.indexOf('<w:body>') + 8, be = xml.lastIndexOf('</w:body>');
  var bl = chuanHoaMau(splitBlocks(xml.slice(bs, be), ['w:p', 'w:tbl', 'w:sectPr']), S);
  var sec = '', bo = false, out = [];
  var giaTri = function (lab) {
    var l = lab.toLowerCase();
    // Mục I (tóm tắt dự án): cơ cấu theo tổng mức đầu tư được duyệt (cột TMĐT Mẫu 04/QTDA); thiếu thì lấy dự toán
    var tm = function (c) { return num(S.K[c].tmdt_vnd) ? S.K[c].tmdt_vnd : S.K[c].approved_budget_vnd; };
    var map = [
      [/không tính vào giá trị tài sản/, S.ckt], [/bất khả kháng/, S.ckt_bkk], [/không tạo nên tài sản/, S.ckt_ktts],
      [/giá trị quy đổi/, null], [/tài sản hình thành|giá trị thực tế/, S.ts], [/tồn đọng/, S.vat_tu],
      [/tất toán/, S.tTT], [/nợ phải trả/, S.no_tra], [/nợ phải thu/, S.no_thu], [/các khoản công nợ|công nợ còn phải thanh toán/, Math.abs(S.cn)],
      [/giá trị quyết toán sau thẩm tra/, S.tTT], [/đã thanh toán, tạm ứng/, S.tPaid], [/đề nghị phê duyệt/, S.tTT],
      [/bồi thường/, tm('BT')], [/chi phí xây dựng/, tm('XD')], [/chi phí thiết bị/, tm('TB')],
      [/quản lý dự án/, tm('QLDA')], [/tư vấn/, tm('TV')], [/chi phí khác/, tm('KHAC')],
      [/dự phòng/, tm('DP')], [/tổng mức đầu tư/, S.tmdtI]
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(l)) return map[i][1];
    return undefined;
  };
  var nhan = [
    [/^\s*1\. Tên dự án:\s*$|^- Tên dự án:\s*$/, cham(S.G('ten_du_an'))],
    [/^\s*2\. Hình thức đầu tư:\s*$/, cham(S.G('hinh_thuc_dau_tu'))],
    [/^\s*3\. Địa điểm:\s*$|^- Địa điểm xây dựng:\s*$/, cham(S.G('dia_diem'))],
    [/^\s*5\. Nội dung và quy mô đầu tư:\s*$/, cham(S.G('noi_dung_quy_mo'))],
    [/^\s*6\. Chủ đầu tư:\s*$|^- Chủ đầu tư:\s*$/, cham(S.G('chu_dau_tu'))],
    [/^\s*7\. Nguồn vốn đầu tư:\s*$/, cham(S.nguonVonText)],
    [/^\s*8\. Nhóm dự án:\s*$/, cham(S.G('nhom_du_an'))],
    [/^\s*9\. Thời hạn thực hiện dự án:\s*$/, cham(S.G('thoi_gian_thuc_hien'))],
    [/^- Khởi công:\s*$/, cham(ngayVN(S.G('khoi_cong')))],
    [/^- Hoàn thành đưa vào sử dụng:\s*$/, cham(ngayVN(S.G('hoan_thanh')))],
    [/^- Thời gian khởi công – hoàn thành:\s*$/, ngayVN(has(S.da.khoi_cong) ? fmtDate(S.da.khoi_cong) : '[CẦN BỔ SUNG: khoi_cong]') + ' – ' + ngayVN(has(S.da.ngay_hoan_thanh) ? fmtDate(S.da.ngay_hoan_thanh) : has(S.da.hoan_thanh) ? fmtDate(S.da.hoan_thanh) : '[CẦN BỔ SUNG: ngày hoàn thành đưa vào sử dụng]') + '.'],
    [/^- Tổng mức đầu tư:\s*$/, fmt(S.tmdtI) + ' đồng'],
  ];
  var catSec = { '3.1': 'BT', '3.2': 'XD', '3.3': 'TB', '3.4': 'QLDA', '3.5': 'TV', '3.6': 'KHAC' };
  var phan = '', boII = false, bo7 = false, bo3 = false, n3 = 0, boQD = null;
  // mẫu mới: giữ đúng câu kết, mục 8 theo mẫu (không chèn 8.1/8.2)
  var mauSTC = !S.kieuMoi && bl.some(function (b) { return b.t === 'w:p' && /kính trình Lãnh đạo Sở Tài chính/i.test(pText(b.x)); });
  var gtTien = function (v) { return fmt(v) + ' đồng'; };
  bl.forEach(function (b) {
    if (b.t === 'w:tbl') { bo = false; if (boII || bo3) return; out.push({ t: b.t, x: dienBang(b.x, S, catSec[sec]) }); return; }
    if (b.t !== 'w:p') { out.push(b); return; }
    var x = b.x, t = pText(x), tt = t.trim();
    // đoạn mẫu cần bỏ vì đã được thay bằng đoạn mới (Điều 3 dự thảo QĐ)
    if (boQD && boQD.test(tt)) return;
    boQD = null;
    // Mục I: câu căn cứ quyết định phê duyệt dự án theo lối báo cáo đã ban hành
    if (/^Căn cứ Quyết định số[\s.…]+ngày[\s.…]+của[\s.…]+.*thông tin chính của dự án/.test(tt) && S.qdDA) { out.push({ t: 'w:p', x: setPText(x, 'Căn cứ ' + S.qdDA + ', bao gồm các nội dung chủ yếu sau:') }); return; }
    // Mục 6 báo cáo: không có nợ phải thu thì ghi gọn "Công nợ còn phải thanh toán: X đồng, bao gồm:"
    // Mục 6.1 báo cáo: giữ đủ "+ Tổng nợ phải trả", "* ...", "+ Tổng nợ phải thu" (chuyên viên chốt 01/12/2026)
    // Dự thảo QĐ Điều 2 mục 4: giá trị tài sản (thực tế, quy đổi)
    if (/^4\. Giá trị tài sản hình thành:.*phụ lục/.test(tt)) { var ts4 = S.ts === null ? S.tTT : S.ts; out.push({ t: 'w:p', x: setPTwo(x, '4. Giá trị tài sản hình thành là kết quả của quá trình thực hiện dự án: ', gtTien(ts4) + '.') }, { t: 'w:p', x: setPText(x, '4.1. Giá trị thực tế: ' + gtTien(ts4) + '.', { noBold: true }) }, { t: 'w:p', x: setPText(x, '4.2. Giá trị quy đổi (nếu có): Không có.', { noBold: true }) }); return; }
    // Dự thảo QĐ Điều 3 mục 1.2: công nợ liệt kê từng khoản như báo cáo thẩm tra
    if (!S.kieuMoi && /^1\.2\. Các khoản công nợ tính đến ngày/.test(tt)) {
      var dsN = S.congNo.filter(function (c) { return c.so > 0; }), dsT = S.congNo.filter(function (c) { return c.so < 0; });
      out.push({ t: 'w:p', x: setPText(x, '1.2. Tổng các khoản công nợ còn phải thanh toán: ' + gtTien(Math.abs(S.cn)) + ', bao gồm:', { noBold: true }) });
      out.push({ t: 'w:p', x: setPText(x, '+ Tổng nợ phải trả: ' + gtTien(S.no_tra) + (dsN.length ? ';' : '.'), { noBold: true }) });
      dsN.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thanh toán chi phí ' + c.ten.replace(/^(chi )?phí\s+/i, '') + (c.don_vi ? lienTu(c.don_vi) + c.don_vi : '') + ' với số tiền: ' + gtTien(c.so) + '.', { noBold: true }) }); });
      out.push({ t: 'w:p', x: setPText(x, '+ Tổng nợ phải thu: ' + gtTien(S.no_thu) + (dsT.length ? ';' : '.'), { noBold: true }) });
      dsT.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thu hồi chi phí ' + c.ten.replace(/^(chi )?phí\s+/i, '') + (c.don_vi ? ' của ' + c.don_vi : '') + ' với số tiền: ' + gtTien(-c.so) + '.', { noBold: true }) }); });
      boQD = /^(- Tổng nợ phải (thu|trả):|Các khoản phải thu, phải trả của từng đơn vị)/; return;
    }
    if (!S.kieuMoi && /^2\. Trách nhiệm của đơn vị tiếp nhận tài sản:\s*$/.test(tt)) { out.push({ t: 'w:p', x: appendPText(x, (/\s$/.test(t) ? '' : ' ') + 'được phép ghi tăng tài sản ' + gtTien(S.ts === null ? S.tTT : S.ts) + ' và mở sổ sách theo dõi quản lý theo quy định hiện hành.') }); boQD = /^Có trách nhiệm phối hợp với chủ đầu tư nhận bàn giao/; return; }
    if (!S.kieuMoi && /^3\. Trách nhiệm của các cơ quan, đơn vị có liên quan:\s*$/.test(tt)) { out.push({ t: 'w:p', x: setPTwo(x, '3. Trách nhiệm của Kho bạc Nhà nước Khu vực XIV: ', 'tiếp tục thanh toán các khoản nợ phải trả khi có kế hoạch vốn đầu tư công.') }); boQD = /^- (Sở Tài chính|Kho bạc Nhà nước Khu vực XIV|Các cơ quan, đơn vị khác):/; return; }
    // Mẫu QĐ UBND (nhóm A, B): bỏ căn cứ dự án dừng thực hiện; Điều 3 mục 1.3, 2 ghi đơn vị tiếp nhận; Điều 4 điền đủ thành phần
    if (/^Căn cứ văn bản của cấp có thẩm quyền về việc cho phép quyết toán dự án dừng thực hiện/.test(tt)) return;
    var dvTN = has(S.da.don_vi_tiep_nhan) ? String(S.da.don_vi_tiep_nhan).trim() : '';
    if (/^1\.3\. .*cho đơn vị tiếp nhận tài sản/.test(tt) && dvTN) { out.push({ t: 'w:p', x: setPText(x, tt.replace('cho đơn vị tiếp nhận tài sản', 'cho ' + dvTN)) }); return; }
    if (/^2\. Trách nhiệm của đơn vị tiếp nhận tài sản: đơn vị tiếp nhận tài sản có trách nhiệm/.test(tt)) { out.push({ t: 'w:p', x: setPTwo(x, '2. Trách nhiệm của đơn vị tiếp nhận tài sản: ', (dvTN || '[CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]') + ' có trách nhiệm' + cham(tt.replace(/^.*?đơn vị tiếp nhận tài sản có trách nhiệm/, '')) + ' Được phép ghi tăng tài sản ' + gtTien(S.ts === null ? S.tTT : S.ts) + ' và mở sổ sách theo dõi quản lý theo quy định hiện hành.') }); return; }
    if (/^Điều 4\. Chánh Văn phòng Ủy ban nhân dân tỉnh/.test(tt)) { out.push({ t: 'w:p', x: setPTwo(x, 'Điều 4. ', 'Chánh Văn phòng Ủy ban nhân dân tỉnh; Giám đốc các Sở: Tài chính, Xây dựng, Nông nghiệp và Môi trường; Giám đốc Kho bạc Nhà nước Khu vực XIV; ' + thuTruong(S.da.chu_dau_tu) + ' và Thủ trưởng các đơn vị có liên quan thực hiện Quyết định này kể từ ngày ký./.') }); return; }
    if (/^Điều 4\. Giám đốc các Sở Tài chính/.test(tt)) { out.push({ t: 'w:p', x: setPTwo(x, 'Điều 4. ', 'Giám đốc các Sở: Xây dựng, Nông nghiệp và Môi trường; Giám đốc Kho bạc Nhà nước Khu vực XIV; ' + thuTruong(S.da.chu_dau_tu) + '; Trưởng phòng Quản lý Đầu tư công Sở Tài chính và Thủ trưởng các đơn vị có liên quan thực hiện Quyết định này kể từ ngày ký./.') }); return; }
    var hm = tt.match(/^(\d+(?:\.\d+)*)\.?\s/) || tt.match(/^([IVX]+)\.\s/);
    var laMa = tt.match(/^([IVX]+)\.\s/);
    if (laMa) { phan = laMa[1]; boII = false; bo7 = false; bo3 = false; }
    if (boII) return;
    if (hm || /^Bảng tổng hợp/.test(tt)) { sec = hm ? hm[1] : 'TH'; bo = false; bo7 = false; bo3 = false; }
    if (bo) { if (tt === '' || !(hm || /^\* /.test(tt))) return; bo = false; }
    // Mục II: dự án không kiểm toán, thanh tra -> ghi "Không có" như các báo cáo đã ban hành
    if (laMa && phan === 'II' && !S.coKT && S.cauKhongKT) { boII = true; out.push({ t: 'w:p', x: setPText(x, tt.replace(/\s*\(áp dụng[^)]*\)\s*$/, '').replace(/[:.]?\s*$/, ':')) }); out.push({ t: 'w:p', x: setPText(x, S.cauKhongKT, { noBold: true }) }); return; }
    if (laMa && phan === 'II' && !S.coKT) { boII = true; out.push({ t: 'w:p', x: setPTwo(x, tt.replace(/\s*\(áp dụng[^)]*\)\s*$/, '').replace(/[:.]?\s*$/, '') + ': ', 'Không có.') }); return; }
    // Mục 3.x: bỏ khoản mục không có dự toán và không phát sinh, đánh lại số thứ tự
    var m3 = tt.match(/^3\.(\d+)\.?\s/);
    if (m3 && phan === 'III' && catSec['3.' + m3[1]]) {
      var kc = S.K[catSec['3.' + m3[1]]];
      // khoản mục không có dự toán và không phát sinh: bỏ cả mục (tiêu đề, bảng, nhận xét), đánh lại số
      if (kc && !kc.co && !num(kc.approved_budget_vnd)) { bo3 = true; return; }
      n3++; if (String(n3) !== m3[1]) { out.push({ t: 'w:p', x: setPText(x, t.replace(/3\.\d+/, '3.' + n3)) }); return; }
    }
    if (bo3) return;
    // Mục 7: không có kết luận thanh tra, kiểm toán -> "Không có."
    if (phan === 'III' && sec === '7' && /^7\.\s/.test(tt) && !has(S.da.ket_luan_thanh_tra)) { bo7 = true; out.push({ t: 'w:p', x: setPTwo(x, t.replace(/Kết luật|kết luật/g, function (m) { return m.charAt(0) === 'K' ? 'Kết luận' : 'kết luận'; }).replace(/\s*$/, ' '), 'Không có.') }); return; }
    if (bo7) return;
    // Mục 2.3: bỏ 4 dòng hướng dẫn, thay bằng nhận xét chuẩn
    if (phan === 'III' && sec === '2.3' && /^- (So sánh cơ cấu vốn|Đối chiếu số liệu vốn giải ngân|Kiểm tra việc thực hiện điều chỉnh tăng, giảm vốn|Nhận xét, đánh giá việc chấp hành)/.test(tt)) return;
    // Mục 1.2: điền câu nhận xét chuẩn sau từng gạch đầu dòng hướng dẫn
    if (phan === 'III' && sec === '1.2' && /^- /.test(tt) && S.nx12(tt)) { out.push({ t: 'w:p', x: setPText(x, tt.replace(/[.:;]\s*$/, '') + ': ' + S.nx12(tt)) }); return; }
    // Mục 6.1: dòng mẫu chi tiết nợ phải trả, phải thu
    // Mục 6.1: chi tiết công nợ theo từng dòng của Phụ lục 02 (cột 10 = giá trị thẩm tra - thanh toán)
    if (/^\* Thanh toán chi phí …/.test(tt)) {
      if (S.no_tra <= 0) return;
      var dsTra = S.congNo.filter(function (c) { return c.so > 0; });
      if (!dsTra.length) { out.push({ t: 'w:p', x: setPText(x, '* [ĐIỀN TAY: chi tiết từng khoản nợ phải trả theo Mẫu số 07/QTDA (Thông tư 73/2026/TT-BTC)]', { noBold: true }) }); return; }
      dsTra.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thanh toán chi phí ' + c.ten.replace(/^(chi )?phí\s+/i, '') + (c.don_vi ? lienTu(c.don_vi) + c.don_vi : '') + ' với số tiền: ' + fmt(c.so) + ' đồng.', { noBold: true }) }); });
      return;
    }
    if (/^\* Thu hồi chi phí …/.test(tt)) {
      if (S.no_thu <= 0) return;
      var dsThu = S.congNo.filter(function (c) { return c.so < 0; });
      if (!dsThu.length) { out.push({ t: 'w:p', x: setPText(x, '* [ĐIỀN TAY: đơn vị, nội dung, số tiền thu hồi theo Mẫu số 07/QTDA (Thông tư 73/2026/TT-BTC)]', { noBold: true }) }); return; }
      dsThu.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thu hồi chi phí ' + c.ten.replace(/^(chi )?phí\s+/i, '') + (c.don_vi ? ' của ' + c.don_vi : '') + ' với số tiền: ' + fmt(-c.so) + ' đồng.', { noBold: true }) }); });
      return;
    }
    if (phan === 'III' && /^8/.test(sec) && mauSTC && /^- Việc chấp hành quy định về quản lý đầu tư công/.test(tt) && !S._co81) { S._co81 = true; out.push({ t: 'w:p', x: setPText(x, '8.1. Nhận xét', { bold: true }) }); }
    if (phan === 'III' && /^8/.test(sec) && /^- Giá trị quyết toán[^:]*đề nghị phê duyệt/.test(tt)) {
      if (mauSTC) {
        out.push({ t: 'w:p', x: setPText(x, '8.2. Kiến nghị', { bold: true }) });
        out.push({ t: 'w:p', x: setPText(x, '- Chủ đầu tư: Có trách nhiệm trong việc quản lý bàn giao dự án cho ' + (has(S.da.don_vi_tiep_nhan) ? String(S.da.don_vi_tiep_nhan).trim() : '[CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]') + ', tuân thủ đúng các cam kết hợp đồng và quy định về quản lý tài chính; chịu trách nhiệm hoàn toàn về tính chính xác của khối lượng và giá trị đề nghị quyết toán.', { noBold: true }) });
      }
      if (S.kienNghi.length) {
        out.push({ t: 'w:p', x: setPText(x, '- Đề nghị chủ đầu tư:', { noBold: mauSTC }) });
        S.kienNghi.forEach(function (k) { out.push({ t: 'w:p', x: setPText(x, '+ ' + k + ' [CẦN KIỂM TRA]', { noBold: true }) }); });
      }
      if (mauSTC) return;
    }
    if (mauSTC && /kính trình Lãnh đạo Sở Tài chính/i.test(tt)) { out.push({ t: 'w:p', x: setPText(x, 'Kính trình lãnh đạo Sở Tài chính ' + (S.capUB ? 'xem xét, trình UBND tỉnh phê duyệt' : 'phê duyệt') + ' quyết toán công trình ' + S.G('ten_du_an') + ', với giá trị quyết toán là ' + gtTien(S.tTT) + './.') }); return; }
    if (/^Dự án:[\s….]*$/.test(tt)) { haiDong('Dự án: ' + S.G('ten_du_an'), 50).forEach(function (dong) { out.push({ t: 'w:p', x: setPText(x, dong, { bold: true }) }); }); return; }
    if (tt === 'Ví dụ:') { bo = true; S.sinhNhanXet(sec).forEach(function (dong) { out.push({ t: 'w:p', x: setPText(x, dong, { noBold: true }) }); }); return; }
    // Nhãn cần nối thêm giá trị
    for (var i = 0; i < nhan.length; i++) if (nhan[i][0].test(t)) { out.push({ t: 'w:p', x: appendPText(x, (/\s$/.test(t) ? '' : ' ') + nhan[i][1]) }); return; }
    var moi = t;
    if (/^- Nhóm dự án: Nhóm \.\.\.\s*$/.test(tt)) moi = '- Nhóm dự án: ' + S.G('nhom_du_an');
    if (/^Dự án:[\s….]+$/.test(tt)) moi = 'Dự án: ' + S.G('ten_du_an');
    var sau = function (m, o, str) { return /\S/.test(str.charAt(o + m.length)) && !/[;,.:]/.test(str.charAt(o + m.length)) ? ' ' : ''; };
    moi = moi.replace(/dự án\s*[….]{2,}\s*của\s*[….]{2,}/, function (m, o, str) { return 'dự án ' + S.G('ten_du_an') + ' của ' + S.G('chu_dau_tu') + sau(m, o, str); });
    moi = moi.replace(/dự án\s*[….]{2,}/, function (m, o, str) { return 'dự án ' + S.G('ten_du_an') + sau(m, o, str); });
    if (has(S.da.qd_phe_duyet_du_an)) moi = moi.replace(/Căn cứ Quyết định số \.{3,}\s*ngày\s*\.{3,}\s*của\s*\.{3,}\s*/, 'Căn cứ Quyết định số ' + String(S.da.qd_phe_duyet_du_an).replace(/^(Quyết định\s*)?(số\s*)?/i, '') + ' ');
    if (/^Căn cứ Nghị quyết \(Quyết định\) phê duyệt chủ trương đầu tư;?$/.test(tt)) { if (!has(S.da.qd_chu_truong)) { out.push({ t: 'w:p', x: setPText(x, tt.replace(/;?$/, ' [CẦN BỔ SUNG: qd_chu_truong];')) }); return; } moi = 'Căn cứ ' + S.da.qd_chu_truong + ';'; }
    if (/^Căn cứ các Quyết định (về việc )?phê duyệt, điều chỉnh dự án;?$/.test(tt)) { if (!has(S.da.qd_phe_duyet_du_an)) { out.push({ t: 'w:p', x: setPText(x, tt.replace(/;?$/, ' [CẦN BỔ SUNG: qd_phe_duyet_du_an];')) }); return; } moi = 'Căn cứ ' + S.qdDA + ';'; }
    if (/^Căn cứ Kết lu[ậa][tn] Thanh tra/i.test(tt)) { if (!has(S.da.ket_luan_thanh_tra)) return; moi = 'Căn cứ ' + S.da.ket_luan_thanh_tra + ';'; }
    if (!has(S.da.to_trinh)) moi = moi.replace(/(Tờ trình số\s*[…\/]+\.?\s*ngày\s*[…\/\d]+\.?\s*của\s*(?:…+\.?|[^;…]+(?=;)))/, '$1 [CẦN BỔ SUNG: to_trinh]');
    if (has(S.da.to_trinh)) moi = moi.replace(/Tờ trình số\s*[…\/]+\.?\s*ngày\s*[…\/\d]+\.?\s*của\s*(?:…+\.?|[^;…]+(?=;))/, 'Tờ trình số ' + String(S.da.to_trinh).replace(/^\s*(Tờ trình\s*)?(số\s*)?/i, ''));
    if (/VD:/.test(moi)) {
      moi = moi.replace(/\s*\(VD:[\s\S]*?\)\.?|\s*VD:[\s\S]*$/, ' ' + S.nhanXet8(tt));
    }
    if (/^\* Nhận xét: Cán bộ thẩm tra tự nhận xét\.?$/.test(tt)) { out.push({ t: 'w:p', x: setPText(x, '* Nhận xét:') }); S.nhanXetKhoan(catSec[sec]).forEach(function (dong) { out.push({ t: 'w:p', x: setPText(x, (/^\+ /.test(dong) ? '' : '- ') + dong, { noBold: true }) }); }); return; }
    // Chỗ trống tiền: "…… đồng" / "........ đồng"
    var mm = moi.match(/^([\s\S]*?)((?:…|\.{2,})[….]*)\s*đồng/);
    if (mm && !/^\s*\* (Thanh toán|Thu hồi)/.test(moi)) {
      var v = giaTri(mm[1]);
      if (v === null && /quy đổi|tồn đọng/.test(mm[1])) { moi = moi.replace(/\s*(?:…|\.{2,})[….]*\s*đồng[.;]?/, ' Không có.'); }
      else if (v !== undefined && v !== null) {
        var them = fmt(v) + ' đồng';
        if (/đề nghị phê duyệt/.test(mm[1])) them += ' (Bằng chữ: ' + bangChu(v) + ')';
        moi = moi.replace(/(:?)(?:…|\.{2,})[….]*\s*đồng/, function (m0, c0) { return (c0 ? c0 + ' ' : '') + them; });
        moi = moi.replace(/:\s*\t[\s\t]*/, ': ').replace(/:[ \u00a0]{2,}/, ': ');
        if (/^\+ Tổng nợ phải (trả|thu):/.test(moi.trim()) && v === 0) moi = moi.replace(/;\s*$/, '.');
      }
    } else if (/^\s*1\.1\.\s+Được phép tất toán[^:]*:\s*$/.test(t)) {
      moi = t.replace(/\s*$/, ' ') + fmt(S.tTT) + ' đồng, chi tiết:';
    }
    moi = moi.replace(/Kết luật/g, 'Kết luận').replace(/kết luật/g, 'kết luận');
    // tiêu đề mục điền thêm "Không có.": phần tiêu đề giữ đậm, "Không có." chữ thường
    if (moi !== t && phan === 'III' && /\sKhông có\.$/.test(moi) && !/Không có\.\s*$/.test(t)) { out.push({ t: 'w:p', x: setPTwo(x, moi.slice(0, -'Không có.'.length), 'Không có.') }); return; }
    if (moi !== t) out.push({ t: 'w:p', x: setPText(x, moi) }); else out.push(b);
  });
  return xml.slice(0, bs) + joinBlocks(out) + xml.slice(be);
}
function gridCells(rx) {
  var col = 0;
  return rowCells(rx).map(function (c) {
    if (c.t !== 'w:tc') return { b: c };
    var gs = c.x.match(/<w:gridSpan w:val="(\d+)"\/>/), span = gs ? +gs[1] : 1;
    var o = { b: c, c0: col, c1: col + span - 1, text: cellText(c.x).trim() }; col += span;
    // ô chờ điền của mẫu ("…", "...") coi như ô trống; ô không điền được xóa ở bước cuối
    if (/[…]|\.{2,}/.test(o.text) && /^[\s….]*$/.test(o.text)) { o.text = ''; o.ph = true; }
    return o;
  });
}
function cotNghia(h) {
  var s = h.toLowerCase();
  if (/chênh lệch/.test(s)) return 'CL';
  if (/tổng mức|dự toán/.test(s)) return 'DT';
  if (/trúng thầu/.test(s)) return 'GT';
  if (/cđt|chủ đầu tư|đã thực hiện/.test(s)) return 'CDT';
  if (/thẩm tra/.test(s)) return 'TT';
  if (/được phê duyệt|số tiền/.test(s)) return 'TT';
  if (/kế hoạch/.test(s)) return 'KH';
  return null;
}
function xoaCho(rx) {
  if (!/<w:tr[\s>]/.test(rx)) return rx;
  var open = rx.match(/^<w:tr(?:\s[^>]*)?>/)[0];
  return open + gridCells(rx.slice(open.length, rx.length - 7)).map(function (c) { return c.ph ? setCell(c.b.x, '') : c.b.x; }).join('') + '</w:tr>';
}
function dienBang(tx, S, catMacDinh) {
  var rows = tblRows(tx);
  var trs = rows.filter(function (r) { return r.t === 'w:tr'; });
  if (trs.length < 2) return tx;
  var hdr = gridCells(trs[0].x).filter(function (c) { return c.c0 !== undefined; });
  var nghia = hdr.map(function (h) { return { c0: h.c0, c1: h.c1, k: cotNghia(h.text) }; });
  var soCot = nghia.filter(function (n) { return n.k; }).length;
  var hdrText0 = hdr.map(function (h) { return h.text; }).join('|');
  if (soCot < 2 && !(soCot === 1 && /Số tiền/.test(hdrText0))) return tx;
  var hdrText = hdr.map(function (h) { return h.text; }).join('|');
  var laNam = /^Năm/.test(hdr[0].text);
  var laNguon = /^Nguồn vốn/.test(hdr[0].text);
  var laVon = trs.some(function (r) { return /Vốn đầu tư công|Ngân sách nhà nước/.test(gridCells(r.x).map(function (c) { return c.text || ''; }).join(' ')); });
  var giaTriDong = function (cat) {
    var k = cat === 'TONG' ? { approved_budget_vnd: S.tTMDT, winning_bid_or_contract_vnd: S.tGT, cdt_settlement_vnd: S.tCDT, verified_settlement_vnd: S.tTT } : S.K[cat];
    return { DT: k.approved_budget_vnd, GT: k.winning_bid_or_contract_vnd || null, CDT: k.cdt_settlement_vnd, TT: k.verified_settlement_vnd, CL: k.verified_settlement_vnd - k.cdt_settlement_vnd };
  };
  var ghiDong = function (rx, vals, nhanMoi) {
    var cells = gridCells(rx);
    var daNhan = false, oSo = { right: true, bold: nhanDam(rx) };
    return cells.map(function (c) {
      if (c.c0 === undefined) return c.b.x;
      var n = nghia.filter(function (h) { return c.c0 >= h.c0 && c.c0 <= h.c1; })[0];
      if (n && n.k === 'CL' && vals && vals.CL !== undefined && vals.CL !== null && c.text === '') return num(vals.CL) === 0 ? c.b.x : setCell(c.b.x, (num(vals.CL) > 0 ? '+' : '') + fmt(vals.CL), oSo);
      if (n && n.k && vals && vals[n.k] !== undefined && vals[n.k] !== null && c.text === '') return setCell(c.b.x, fmt(vals[n.k]), oSo);
      if (nhanMoi !== undefined && !daNhan && (!n || !n.k)) { daNhan = true; return setCell(c.b.x, nhanMoi); }
      return c.b.x;
    }).join('');
  };
  var rebuild = function (rx, inner) { var open = rx.match(/^<w:tr(?:\s[^>]*)?>/)[0]; return open + inner + '</w:tr>'; };
  var stripRow = function (rx) { return rx.slice(rx.match(/^<w:tr(?:\s[^>]*)?>/)[0].length, rx.length - 7); };
  var outRows = [], daMoRong = false;
  // dòng mẫu: không phải dòng tổng, mọi ô số liệu trống hoặc chờ điền
  var dongMau = function (rx) {
    var cs = gridCells(rx).filter(function (c) { return c.c0 !== undefined; });
    return cs.every(function (c) { var n = nghia.filter(function (h) { return c.c0 >= h.c0 && c.c0 <= h.c1; })[0]; return !(n && n.k) || c.text === ''; });
  };
  rows.forEach(function (r, idx) {
    if (r.t !== 'w:tr' || r === trs[0]) { outRows.push(r.x); return; }
    var lab = gridCells(r.x).map(function (c) { return c.text || ''; }).join(' ').trim();
    if (laNam) {
      if (/^Tổng cộng/.test(lab)) { var tN = S.vn.reduce(function (a, v) { return a + num(v.von_thanh_toan_vnd); }, 0); outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), { KH: S.vn.reduce(function (a, v) { return a + num(v.von_bo_tri_vnd); }, 0), CDT: tN, TT: tN, CL: 0 }))); return; }
      // dòng tên nguồn vốn trong bảng 2.3: báo cáo đã ban hành không có
      if (/^Nguồn vốn/.test(lab)) { return; }
      if (/^…|^\.\.\./.test(lab) || lab === '' || /^Năm\s*(20)?\s*[….]+$/.test(lab)) {
        if (daMoRong) return;
        daMoRong = true;
        if (S.vn.length === 0) { outRows.push(r.x); return; }
        S.vn.forEach(function (v) { outRows.push(rebuild(r.x, ghiDong(setLabel(stripRow(r.x), String(v.nam)), { KH: num(v.von_bo_tri_vnd), CDT: num(v.von_thanh_toan_vnd), TT: num(v.von_thanh_toan_vnd), CL: 0 }))); });
        return;
      }
      outRows.push(r.x); return;
    }
    if (laNguon) {
      if (/^Tổng cộng/.test(lab)) { outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), giaTriDong('TONG')))); return; }
      if (lab === '' || (!/^Tổng/.test(lab) && dongMau(r.x))) {
        if (daMoRong) return;
        daMoRong = true;
        if (S.nv.length === 1) { outRows.push(rebuild(r.x, ghiDong(setLabel(stripRow(r.x), S.nv[0].nguon_von), giaTriDong('TONG')))); return; }
        if (S.nv.length === 0) { outRows.push(r.x); return; }
        S.nv.forEach(function (v) { outRows.push(rebuild(r.x, setLabel(stripRow(r.x), v.nguon_von + ' (vốn cấp ' + fmt(v.amount_vnd) + ' đồng) [ĐIỀN TAY số liệu theo nguồn]'))); });
        return;
      }
      outRows.push(r.x); return;
    }
    if (laVon) {
      if (/^Tổng số/.test(lab)) { outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), { DT: S.tTMDT, TT: S.tTT }))); return; }
      // Bảng nguồn vốn theo cơ cấu Mẫu số 01/QTDA: điền theo Nguon_Von (loai_von nstw/nsdp/khac)
      var mot = S.nv.length === 1;
      var giaTriNguon = function (v) { return mot ? { DT: S.tTMDT, TT: S.tTT } : { DT: has(v.amount_vnd) ? num(v.amount_vnd) : null }; };
      var tongLoai = function (ds) { if (!ds.length) return null; if (mot) return { DT: S.tTMDT, TT: S.tTT }; return { DT: ds.reduce(function (a, v) { return a + num(v.amount_vnd); }, 0) }; };
      var NS = S.nv.filter(function (v) { return S.loaiVon(v) !== 'khac'; });
      var oNhan = function (rx, text) {
        var cs = gridCells(rx), xong = false;
        return cs.map(function (c) { if (c.c0 === undefined || xong) return c.b.x; if (c.text && !/^[\d.]+$/.test(c.text)) { xong = true; return setCell(c.b.x, text); } return c.b.x; }).join('');
      };
      if (/^-?\s*Vốn\s*\.{3,}/.test(lab) || /^-\s*Vốn\.+$/.test(lab)) { return; }
      if (/Vốn ngân sách trung ương/.test(lab) && /địa phương/.test(lab)) {
        if (!S.nv.length) { outRows.push(r.x); return; }
        [['nstw', '- Vốn ngân sách trung ương'], ['nsdp', '- Vốn ngân sách địa phương']].forEach(function (g) {
          var ds = S.nv.filter(function (v) { return S.loaiVon(v) === g[0]; });
          if (!ds.length) return;
          outRows.push(rebuild(r.x, ghiDong(oNhan(stripRow(r.x), g[1]), tongLoai(ds))));
          ds.forEach(function (v) { outRows.push(rebuild(r.x, ghiDong(oNhan(stripRow(r.x), '+ ' + v.nguon_von + (mot ? '' : ' [ĐIỀN TAY giá trị quyết toán theo nguồn]')), giaTriNguon(v)))); });
        });
        return;
      }
      // mẫu tách riêng dòng "- Vốn ngân sách trung ương", "- Vốn ngân sách địa phương (…)": điền theo loại vốn, nhiều nguồn cùng loại thì thêm dòng "+ tên nguồn"
      var mLoai = lab.match(/^-\s*Vốn ngân sách (trung ương|địa phương)/);
      if (mLoai) {
        var dsL = S.nv.filter(function (v) { return S.loaiVon(v) === (mLoai[1] === 'trung ương' ? 'nstw' : 'nsdp'); });
        if (!dsL.length) { outRows.push(r.x); return; }
        outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), tongLoai(dsL))));
        if (dsL.length > 1) dsL.forEach(function (v) { outRows.push(rebuild(r.x, ghiDong(oNhan(stripRow(r.x), '+ ' + v.nguon_von + (mot ? '' : ' [ĐIỀN TAY giá trị quyết toán theo nguồn]')), giaTriNguon(v)))); });
        return;
      }
      if (/^(1\s+)?Vốn đầu tư công$|^(1\.1\s+)?Vốn Ngân sách nhà nước$/i.test(lab)) { var t1 = tongLoai(NS); outRows.push(t1 ? rebuild(r.x, ghiDong(stripRow(r.x), t1)) : r.x); return; }
      if (/^(4\s+)?Vốn khác/i.test(lab)) {
        var dk = S.nv.filter(function (v) { return S.loaiVon(v) === 'khac'; });
        if (!dk.length) { outRows.push(r.x); return; }
        outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), tongLoai(dk))));
        dk.forEach(function (v) { outRows.push(rebuild(r.x, ghiDong(oNhan(stripRow(r.x), '- ' + v.nguon_von), giaTriNguon(v)))); });
        return;
      }
      outRows.push(r.x); return;
    }
    var cat = /^Tổng s|^Tổng c/.test(lab) ? 'TONG' : (lab.replace(/^[\d.\s]+/, '') === '' ? (trs.length === 2 ? catMacDinh : null) : catOf(lab));
    if (!cat) { outRows.push(r.x); return; }
    outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), giaTriDong(cat))));
  });
  return outRows.map(xoaCho).join('');
}
function setLabel(inner, text) {
  var cells = rowCells(inner), done = false;
  return cells.map(function (c) { if (c.t !== 'w:tc' || done) return c.x; done = true; return setCell(c.x, text); }).join('');
}
// ---- Dữ liệu chung cho các văn bản ----
function chuanBi(d) {
  var da = d.da, cp = d.cp, lock = d.lock, nv = d.nv, vn = d.vn;
  var fl = (d.fl || []).filter(function (f) { return f.status !== 'Hết hiệu lực' && f.status !== 'Bỏ qua'; });
  var kh = tinhKhoan(cp);
  var L = function (k, f) { return has(lock[k]) ? num(lock[k]) : f(); };
  var sumD = function (f) { return kh.detail.reduce(function (a, r) { return a + num(r[f]); }, 0); };
  var S = { da: da, nv: nv, vn: vn, fl: fl, K: kh.K, detail: kh.detail, nhom: kh.nhom };
  // Danh mục văn bản do WF-0 tổng hợp (đã gộp trùng, loại văn bản khác dự án)
  S.dm = []; try { if (has(da.danh_muc_vb_json)) S.dm = JSON.parse(da.danh_muc_vb_json).ds || []; } catch (e) { S.dm = []; }
  var veViec = function (qd) {
    var so = String(qd || '').replace(/^(Quyết định\s*)?(số\s*)?/i, ''), so0 = so.split(/\s+ngày/)[0].trim();
    var v = S.dm.filter(function (x) { return so0 && String(x.so || '').trim() === so0 && has(x.trich_yeu); })[0];
    var ty = v ? String(v.trich_yeu).trim().replace(/[.;]\s*$/, '') : '';
    return 'Quyết định số ' + so + (ty && !/về việc/.test(so) ? ' về việc ' + ty.charAt(0).toLowerCase() + ty.slice(1) : '');
  };
  S.qdDA = has(da.qd_phe_duyet_du_an) ? veViec(da.qd_phe_duyet_du_an) + (has(da.qd_dieu_chinh_du_an) ? '; ' + veViec(da.qd_dieu_chinh_du_an) : '') : '';
  S.tTMDT = L('tmdt_total', function () { return sumD('approved_budget_vnd'); });
  S.tCDT = L('cdt_total', function () { return sumD('cdt_settlement_vnd'); });
  S.tTT = L('verified_total', function () { return sumD('verified_settlement_vnd'); });
  S.tPaid = L('paid_total', function () { return sumD('paid_amount_vnd'); });
  S.tGT = sumD('winning_bid_or_contract_vnd');
  S.cn = S.tTT - S.tPaid; S.no_tra = Math.max(S.cn, 0); S.no_thu = Math.max(-S.cn, 0);
  // Công nợ theo từng dòng (cột 10 Phụ lục 02) khi WF-0 đã tách được số thanh toán theo Mẫu 07/QTDA
  S.congNo = [];
  if (d.coTTDong) {
    kh.detail.forEach(function (r) { var c = num(r.verified_settlement_vnd) - num(r.paid_amount_vnd); if (c === 0) return; var ten = String(r.name || '').replace(/^\s*[-+]\s*/, ''); S.congNo.push({ ten: ten, don_vi: r._don_vi || (/thẩm tra,? (phê duyệt )?quyết toán/i.test(ten) ? 'Sở Tài chính Khánh Hòa' : ''), so: c }); });
  // phí thẩm tra, phê duyệt quyết toán nộp cơ quan thẩm tra (Sở Tài chính) khi Mẫu 07 không ghi đơn vị
    S.no_tra = has(lock.no_phai_tra_total) ? num(lock.no_phai_tra_total) : S.congNo.reduce(function (a, c) { return a + Math.max(c.so, 0); }, 0);
    S.no_thu = has(lock.no_phai_thu_total) ? num(lock.no_phai_thu_total) : S.congNo.reduce(function (a, c) { return a + Math.max(-c.so, 0); }, 0);
  }
  // Mẫu 01/QTDA không ghi chi phí bất khả kháng, không tạo nên tài sản thì coi là 0 đồng (như các báo cáo đã ban hành)
  S.ckt_bkk = has(da.ckt_bat_kha_khang_vnd) ? num(da.ckt_bat_kha_khang_vnd) : 0;
  S.ckt_ktts = has(da.ckt_khong_tao_ts_vnd) ? num(da.ckt_khong_tao_ts_vnd) : 0;
  S.ckt = (S.ckt_bkk === null && S.ckt_ktts === null) ? null : (S.ckt_bkk || 0) + (S.ckt_ktts || 0);
  S.ts = S.ckt === null ? null : S.tTT - S.ckt;
  S.vat_tu = has(da.vat_tu_ton_dong_vnd) ? num(da.vat_tu_ton_dong_vnd) : null;
  S.loaiVon = function (v) {
    var l = String(v.loai_von || '').toLowerCase();
    if (l === 'nstw' || l === 'nsdp' || l === 'khac') return l;
    var t = String(v.nguon_von || '').toLowerCase();
    if (/trung ương/.test(t)) return 'nstw';
    if (/ngân sách|ns tỉnh|nsđp|địa phương/.test(t)) return 'nsdp';
    return 'khac';
  };
  S.G = function (k) { var v = da[k]; return has(v) ? String(v) : '[CẦN BỔ SUNG: ' + k + ']'; };
  S.nguonVonText = nv.length ? nv.map(function (r) { return r.nguon_von; }).join('; ') : '[CẦN BỔ SUNG: Nguon_Von]';
  var theoMa = function (re) { return fl.filter(function (f) { return re.test(String(f.rule_id)); }); };
  // Viết lại phát hiện của WF-B theo lối văn bản hành chính (bỏ tên khóa, tên tab, chữ không dấu)
  var tenKM = function (f) { var m = String(f.message || '').match(/Khoản mục "([^"]+)"/); return m ? m[1] : String(f.finding_id || '').split('|').slice(2).join('|').replace(/^[\w.]+-/, ''); };
  var laKhacDA = function (f) { return /VAN BAN KHAC DU AN/.test(String(f.message || '')); };
  var TEN_KHOA = { ten_du_an: 'tên dự án', chu_dau_tu: 'chủ đầu tư', nhom_du_an: 'nhóm dự án', qd_phe_duyet_du_an: 'quyết định phê duyệt dự án', dia_diem: 'địa điểm xây dựng', thoi_gian_thuc_hien: 'thời gian thực hiện dự án', hinh_thuc_dau_tu: 'hình thức đầu tư', ngay_nop_ho_so: 'ngày nộp hồ sơ quyết toán', to_trinh: 'tờ trình đề nghị quyết toán' };
  S.vietLai = function (f) {
    var m = String(f.message || ''), g, id = String(f.finding_id || '');
    if (f.rule_id === 'R04') {
      var de = (m.match(/chủ đầu tư đề nghị ([\d.]+) đồng/) || [])[1], co = (m.match(/Giá trị đề nghị quyết toán ([\d.]+) đồng/) || [])[1], tl = (m.match(/tỷ lệ ([\d.,]+)%/) || [])[1], kq = (m.match(/= ([\d.]+) đồng/) || [])[1];
      if (de && co && tl && kq) return 'Chi phí thẩm tra, phê duyệt quyết toán: chủ đầu tư đề nghị ' + de + ' đồng; tính lại theo điểm c khoản 1 Điều 20 Nghị định số 193/2026/NĐ-CP trên giá trị đề nghị quyết toán ' + co + ' đồng, tỷ lệ ' + tl.replace('.', ',') + '%, làm tròn xuống đến nghìn đồng là ' + kq + ' đồng. Giá trị thẩm tra lấy theo số tính lại; phần chưa thanh toán là nợ phải trả Sở Tài chính.';
      return m;
    }
    if (f.rule_id === 'R06' && (g = m.match(/giá trị đề nghị quyết toán ([\d.]+) khác giá trúng thầu \(giá hợp đồng đầu tiên\) ([\d.]+), (cao|thấp) hơn ([\d.]+)(.*)\. Chuyên viên/))) return 'Khoản mục ' + tenKM(f) + ': giá trị quyết toán ' + g[1] + ' đồng, ' + g[3] + ' hơn giá trúng thầu (giá hợp đồng ký lần đầu) ' + g[2] + ' đồng là ' + g[4] + ' đồng' + g[5].replace(/^; giá hợp đồng sau phụ lục cuối cùng/, '; giá hợp đồng sau phụ lục cuối cùng').replace(/, cũng khác giá trị đề nghị ([\d.]+)/, ', chênh lệch so với giá trị quyết toán $1 đồng').replace(/ là ([\d.]+)(,|$)/, ' là $1 đồng$2') + '; đề nghị chủ đầu tư giải trình nguyên nhân chênh lệch.';
    if (f.rule_id === 'R06' && (g = m.match(/giá trị thẩm tra ([\d.]+) lớn hơn giá trúng thầu\/giá hợp đồng ([\d.]+) là ([\d.]+)/))) return 'Khoản mục ' + tenKM(f) + ': giá trị quyết toán ' + g[1] + ' đồng, cao hơn giá trúng thầu/giá hợp đồng ' + g[2] + ' đồng là ' + g[3] + ' đồng; đề nghị chủ đầu tư giải trình phần phát sinh ngoài hợp đồng và cung cấp phụ lục hợp đồng điều chỉnh giá (nếu có).';
    if (f.rule_id === 'R01' && (g = m.match(/chủ đầu tư đề nghị ([\d.]+), thẩm tra ([\d.]+), (tăng|giảm) ([\d.]+)/))) return 'Khoản mục ' + tenKM(f) + ': chủ đầu tư đề nghị ' + g[1] + ' đồng, giá trị thẩm tra ' + g[2] + ' đồng, ' + g[3] + ' ' + g[4] + ' đồng.';
    if (f.rule_id === 'R11' && /thiếu ngày hoàn thành|ngay_hoan_thanh/.test(m)) return 'Hồ sơ chưa có biên bản nghiệm thu hoàn thành công trình đưa vào sử dụng nên chưa xác định được thời hạn lập hồ sơ quyết toán theo Điều 21 Nghị định số 193/2026/NĐ-CP.';
    if (laKhacDA(f)) { g = m.match(/VAN BAN KHAC DU AN:\s*(.+?)\.(?:pdf|docx?|xlsx?)?\s+ghi dia danh\s+([^(]+?)\s*\(/i); return 'Hồ sơ có văn bản không thuộc dự án' + (g ? ' (tệp ' + g[1] + ', ghi địa danh ' + g[2].replace(/(^|\s)(\S)/g, function (x, p, c) { return p + c.toUpperCase(); }) + ')' : '') + ', không sử dụng để thẩm tra.'; }
    if (f.rule_id === 'R09' && (g = m.match(/^Thiếu thông tin dự án: ([a-z_]+)/))) return 'Hồ sơ chưa thể hiện ' + (TEN_KHOA[g[1]] || g[1].replace(/_/g, ' ')) + '; đề nghị chủ đầu tư bổ sung.';
    if (/DAN CHIEU MAU THUAN: /.test(m)) { g = m.match(/DAN CHIEU MAU THUAN: (.+) cung loai, cung ngay ([\d\/]+)/); return g ? 'Các văn bản trong hồ sơ dẫn chiếu khác số cho cùng một văn bản ban hành ngày ' + g[2] + ': ' + g[1].replace(/\(dan chieu trong ([^)]+)\)/g, '(theo văn bản số $1)').replace(/\(file ([^)]+)\)/g, '(bản gốc $1)').replace(/ va /g, ' và ') + '; đề nghị chủ đầu tư kiểm tra, xác định số văn bản đúng.' : m; }
    if (f.rule_id === 'R09' && /nghi văn bản ghi đơn vị nghìn đồng/.test(m)) return m.replace(/chuyên viên kiểm tra lại giá trúng thầu\./, 'cần đối chiếu lại quyết định phê duyệt kết quả lựa chọn nhà thầu.');
    if (/Mau 07: dong (\d+) ghi ten don vi \(([^)]+)\)/.test(m)) { g = m.match(/Mau 07: dong (\d+) ghi ten don vi \(([^)]+)\)/); return 'Mẫu số 07/QTDA dòng ' + g[1] + ' ghi tên đơn vị (' + g[2] + ') vào cột nội dung công việc; số thanh toán dòng này tạm ghép với khoản mục chưa có số thanh toán.'; }
    return m.replace(/\s*\((?:tab )?[A-Z][A-Za-z_]+\)/g, '').replace(/\s*\b[a-z]+(?:_[a-z]+)+\b:?/g, '').replace(/ hoặc chuyên viên nhập vào [A-Za-z_]+/, '').replace(/\(\s+/g, '(');
  };
  // Kiến nghị chủ đầu tư bổ sung, giải trình (mục 8)
  S.kienNghi = [];
  var r06 = fl.filter(function (f) { return f.rule_id === 'R06'; });
  if (fl.some(function (f) { return f.rule_id === 'R11' && /thiếu ngày hoàn thành|ngay_hoan_thanh/.test(String(f.message)); })) S.kienNghi.push('Bổ sung biên bản nghiệm thu hoàn thành công trình đưa vào sử dụng để xác định thời hạn lập hồ sơ quyết toán theo Điều 21 Nghị định số 193/2026/NĐ-CP.');
  fl.filter(laKhacDA).forEach(function (f) { S.kienNghi.push('Kiểm tra, nộp lại đúng văn bản của dự án thay cho văn bản không thuộc dự án' + S.vietLai(f).replace(/^Hồ sơ có văn bản không thuộc dự án/, '').replace(/, không sử dụng để thẩm tra\.$/, '') + '.'); });
  if (r06.length) S.kienNghi.push('Giải trình chênh lệch giữa giá trị quyết toán và giá trúng thầu/giá hợp đồng của các khoản mục: ' + r06.map(function (f) { return tenKM(f) + ' (' + fmt(num(f.amount_vnd)) + ' đồng)'; }).join(', ') + '; cung cấp phụ lục hợp đồng điều chỉnh giá (nếu có).');
  fl.filter(function (f) { return /DAN CHIEU MAU THUAN/.test(String(f.message)); }).forEach(function (f) { S.kienNghi.push('Kiểm tra, ghi thống nhất số hiệu văn bản: ' + S.vietLai(f).replace(/^Các văn bản trong hồ sơ dẫn chiếu khác số cho cùng một văn bản ban hành ngày [\d\/]+: /, '').replace(/; đề nghị chủ đầu tư kiểm tra, xác định số văn bản đúng\.$/, '') + '.'); });
  fl.filter(function (f) { return /Mau 07: dong \d+ ghi ten don vi/.test(String(f.message)); }).forEach(function (f) { var g = String(f.message).match(/dong (\d+)/); S.kienNghi.push('Lập lại Mẫu số 07/QTDA, ghi đúng nội dung công việc tại dòng ' + g[1] + '.'); });
  var dongFl = function (arr) { return arr.map(function (f) { return '- ' + S.vietLai(f) + (f.status === 'Chấp nhận' ? '' : ' [CẦN KIỂM TRA]'); }); };
  var KT = ' [CẦN KIỂM TRA]';
  S.sumDT = CATS.reduce(function (a, c) { return a + num(kh.K[c].approved_budget_vnd); }, 0);
  S.tmdtI = CATS.reduce(function (a, c) { return a + (num(kh.K[c].tmdt_vnd) ? num(kh.K[c].tmdt_vnd) : num(kh.K[c].approved_budget_vnd)); }, 0);
  S.vuotTMDT = S.sumDT - S.tmdtI;
  // co_kiem_toan do WF-0 tổng hợp (đã loại văn bản khác dự án) được ưu tiên; chỉ khi trống mới xét Raw_Phap_Ly
  S.coKT = has(da.co_kiem_toan) ? (String(da.co_kiem_toan).toLowerCase() === 'co' || da.co_kiem_toan === true) : (d.pl || []).some(function (r) { return r.category_tag === 'kiem_toan'; });
  // Câu nhận xét chuẩn rút từ các báo cáo thẩm tra đã ban hành (Nhà khách Tỉnh ủy, Đình Trường Đông, Đài PTTH, Đường Nguyễn Tất Thành)
  var hinhThuc = [];
  (d.hd || []).forEach(function (r) { var h = String(r.selection_method || '').trim(); if (!h || /hợp đồng|trọn gói|đơn giá|theo thời gian|chi phí cộng phí/i.test(h) || !/thầu|chào hàng|mua sắm|tự thực hiện|cộng đồng|đặt hàng|đàm phán|lựa chọn/i.test(h)) return; h = h.charAt(0).toUpperCase() + h.slice(1).toLowerCase(); if (hinhThuc.indexOf(h) < 0) hinhThuc.push(h); });
  S.nx12 = function (tt) {
    var a = theoMa(/^R(08|09|11)$/).length;
    if (/Trình tự lập và duyệt văn bản/.test(tt)) return 'Hồ sơ pháp lý của dự án được lập, thẩm định và phê duyệt đầy đủ theo các bước quy định. Các văn bản pháp lý được ban hành bởi các cấp có thẩm quyền đúng theo quy định của pháp luật về đầu tư công và xây dựng.' + '';
    if (/trình tự đầu tư công/.test(tt) && S.vuotTMDT > 0) return 'Tổng dự toán các khoản mục (' + fmt(S.sumDT) + ' đồng) lớn hơn tổng mức đầu tư được duyệt (' + fmt(S.tmdtI) + ' đồng), chênh lệch ' + fmt(S.vuotTMDT) + ' đồng: kiểm tra việc chủ đầu tư phê duyệt dự toán phát sinh, sử dụng chi phí dự phòng làm thay đổi cơ cấu tổng mức đầu tư hoặc tăng quy mô mà chưa được người quyết định đầu tư điều chỉnh dự án theo quy định. [CẦN KIỂM TRA]';
    if (/trình tự đầu tư công/.test(tt)) return 'Công tác lập, thẩm định, phê duyệt chủ trương đầu tư, phê duyệt dự án cơ bản thực hiện theo quy định của Luật Đầu tư công, các văn bản hướng dẫn thi hành và các quy định có liên quan' + (a ? ', trừ các nội dung nêu dưới đây' : '') + '; dự án tuân thủ trình tự đầu tư xây dựng từ khâu chuẩn bị đầu tư, thực hiện đầu tư đến khi kết thúc đầu tư (bàn giao đưa vào sử dụng), có đầy đủ biên bản nghiệm thu tương ứng với từng giai đoạn.' + '';
    if (/trình tự đấu thầu/.test(tt)) return 'Công tác lựa chọn nhà thầu cho các gói thầu, kể cả giai đoạn chuẩn bị đầu tư, được thực hiện đúng trình tự, thủ tục theo quy định của Luật Đấu thầu. Kế hoạch lựa chọn nhà thầu được phê duyệt đúng thẩm quyền. Hình thức lựa chọn nhà thầu' + (hinhThuc.length ? ' (' + hinhThuc.join(', ') + ')' : '') + ' phù hợp với hạn mức và tính chất gói thầu; giá trúng thầu không vượt giá gói thầu được duyệt.' + '';
    if (/về hợp đồng/.test(tt)) return 'Hợp đồng ký kết giữa chủ đầu tư và các nhà thầu cơ bản đảm bảo các nội dung chủ yếu theo quy định của pháp luật về hợp đồng xây dựng. Hình thức hợp đồng phù hợp với kế hoạch lựa chọn nhà thầu và quyết định phê duyệt kết quả lựa chọn nhà thầu.' + '';
    return null;
  };
  S.sinhNhanXet = function (sec) {
    if (sec === '1.2') { return dongFl(theoMa(/^R(08|09|11)$/).filter(function (f) { var id = String(f.finding_id); if (/\|danh-muc-\d+$/.test(id)) return /DAN CHIEU MAU THUAN/.test(String(f.message)); if (f.rule_id === 'R11' && /\|thieu-ngay$/.test(id)) return false; return laKhacDA(f) || !/\|(chua-co-cot-tham-tra|phan-bo-\d+|don-vi-.*)$/.test(id); })); }
    if (sec === '2.3') {
      var tn = vn.reduce(function (a, v) { return a + num(v.von_thanh_toan_vnd); }, 0);
      var giaiNgan = has(da.da_giai_ngan_vnd) ? num(da.da_giai_ngan_vnd) : (vn.length ? tn : null);
      var tamUng = has(da.tam_ung_vnd) ? fmt(num(da.tam_ung_vnd)) + ' đồng' : '[CẦN BỔ SUNG: tam_ung_vnd]';
      var soGN = giaiNgan === null ? '[CẦN BỔ SUNG: Mẫu 03/QTDA]' : fmt(giaiNgan) + ' đồng';
      // mẫu mới: dùng chính các câu nhận xét của mẫu, điền số và đổi ý theo số liệu
      var r = (S.mau23 || []).map(function (t) {
        if (/không vượt tổng mức đầu tư/.test(t) && S.tTT > S.tTMDT) return t.replace(/giá trị quyết toán sau thẩm tra không vượt tổng mức đầu tư được duyệt\.?/, 'giá trị quyết toán sau thẩm tra (' + fmt(S.tTT) + ' đồng) vượt tổng mức đầu tư được duyệt (' + fmt(S.tTMDT) + ' đồng).' + KT);
        if (/Mẫu số 03/.test(t)) return t.replace(/(?:…|\.{2,})[….\s]*đồng/, soGN).replace(/;?\s*\[[^\]]*tạm ứng[^\]]*\]\.?/, '; trong đó tạm ứng là ' + tamUng + '.');
        return /^-\s*\[[^\]]*\]\.?$/.test(t) ? null : t; // gạch đầu dòng chỉ có hướng dẫn: bỏ
      }).filter(Boolean);
      if (!r.length) r = ['- Việc quản lý và sử dụng vốn đầu tư công của dự án đảm bảo đúng mục đích, đúng đối tượng và trong phạm vi kế hoạch vốn được giao. Công tác thanh toán vốn đầu tư được thực hiện thông qua cơ quan kiểm soát thanh toán theo đúng trình tự, hồ sơ quy định tại Nghị định số 193/2026/NĐ-CP. Số liệu thanh toán tại các kỳ niên độ và số liệu lũy kế từ khởi công đến khi hoàn thành đã được đối chiếu, xác nhận khớp đúng với cơ quan kiểm soát thanh toán.',
        '- Theo Mẫu số 03/QTDA (Thông tư số 73/2026/TT-BTC), chủ đầu tư đối chiếu số liệu với Kho bạc Nhà nước, số vốn đã giải ngân là ' + (giaiNgan === null ? '[CẦN BỔ SUNG: Mẫu 03/QTDA]' : fmt(giaiNgan) + ' đồng') + ', trong đó tạm ứng là ' + tamUng + '.'];
      if (giaiNgan !== null && giaiNgan !== S.tPaid) r.push('- Số đã thanh toán theo bảng chi phí (' + fmt(S.tPaid) + ' đồng) khác số giải ngân theo Mẫu số 03/QTDA (' + fmt(giaiNgan) + ' đồng), chênh lệch ' + fmt(S.tPaid - giaiNgan) + ' đồng.' + KT);
      return r.concat(dongFl(theoMa(/^R05$/)));
    }
    if (sec === '7') return has(da.ket_luan_thanh_tra) ? [String(da.ket_luan_thanh_tra) + KT] : [];
    return ['[CẦN KIỂM TRA: chuyên viên nhận xét]'];
  };
  // Nhận xét từng khoản mục theo lối viết của các báo cáo đã ban hành; trả về mảng dòng (mỗi dòng một gạch đầu dòng)
  S.nhanXetKhoan = function (cat) {
    if (!cat) return ['[CẦN KIỂM TRA: cán bộ thẩm tra nhận xét]'];
    var k = S.K[cat];
    if (!k.co) return ['Không phát sinh chi phí này trong hồ sơ.' + KT];
    var ma = {}; k.rows.forEach(function (r) { ma[String(r.code || '') + '-' + String(r.name || '').slice(0, 30)] = true; });
    var a = fl.filter(function (f) { var p = String(f.finding_id).split('|'), kk = p.slice(2).join('|'); return (/^R0[1-6]$/.test(f.rule_id) && ma[kk]) || (f.rule_id === 'R09' && /^don-vi-/.test(kk) && ma[kk.replace(/^don-vi-/, '')]); });
    a = a.filter(function (f) { return !(f.rule_id === 'R01' && a.some(function (g) { return g.rule_id === 'R04' && String(g.finding_id).split('|').slice(2).join('|') === String(f.finding_id).split('|').slice(2).join('|'); })); });
    var lyDo = []; k.rows.forEach(function (r) { var v = String(r.variance_reason || '').trim(); if (v && lyDo.indexOf(v) < 0) lyDo.push(v); });
    var qt = k.cdt_settlement_vnd, tt = k.verified_settlement_vnd, gt = k.winning_bid_or_contract_vnd, dt = k.approved_budget_vnd;
    // so với giá trúng thầu chỉ trên các dòng có giá trúng thầu (gói thầu)
    var coGT = k.rows.filter(function (r) { return num(r.winning_bid_or_contract_vnd) > 0; });
    var qtGT = coGT.reduce(function (a, r) { return a + num(r.cdt_settlement_vnd); }, 0);
    var out = [];
    if (!gt && /^(XD|TB|TV)$/.test(cat)) out.push('Giá trúng thầu: [CẦN BỔ SUNG theo quyết định phê duyệt kết quả lựa chọn nhà thầu, hợp đồng và phụ lục hợp đồng].');
    // Gói thi công gồm cả lắp đặt thiết bị (giá trúng thầu ghi hết vào chi phí xây dựng): so với dự toán xây dựng + thiết bị
    var kTB = S.K.TB;
    var goiXDTB = false; try { goiXDTB = (pb.goi || []).some(function (g) { return /thiết bị/i.test(String(g.ten)) && /thi công|xây dựng|xây lắp/i.test(String(g.ten)); }); } catch (e) { }
    if (cat === 'XD' && goiXDTB && gt > dt && kTB && !num(kTB.winning_bid_or_contract_vnd) && num(kTB.approved_budget_vnd) > 0 && gt <= dt + num(kTB.approved_budget_vnd)) { out.push('Giá trúng thầu gói thầu thi công xây dựng và lắp đặt thiết bị (' + fmt(gt) + ' đồng) gồm cả chi phí thiết bị, không vượt dự toán chi phí xây dựng và chi phí thiết bị được duyệt (' + fmt(dt + num(kTB.approved_budget_vnd)) + ' đồng).' + KT); dt = gt; }
    // Gói thầu của khoản mục (WF-0 phan_bo_json.goi): giá áp dụng, ngày hợp đồng, phụ lục, thanh lý/nghiệm thu có giá trị
    var khoaK = {}; k.rows.forEach(function (r) { khoaK[String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40)] = r; });
    var goiK = []; try { goiK = (pb.goi || []).filter(function (g) { return (g.dong || []).some(function (kk) { return khoaK[kk]; }); }); } catch (e) { goiK = []; }
    var demDong = {}; goiK.forEach(function (g) { (g.dong || []).forEach(function (kk) { demDong[kk] = (demDong[kk] || 0) + 1; }); });
    var tenGoi = function (g) { var t = String(g.ten || '').replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').trim(); return /^gói/i.test(t) ? t : 'Gói thầu ' + (g.ma && !/^N\d+$/.test(g.ma) ? String(g.ma).replace(/^([A-Z]+)(\d)$/, '$10$2') + ' ' : '') + t; };
    var qdDA = pb && pb.qd_du_an ? pb.qd_du_an : null;
    // 11: giá trúng thầu cao hơn dự toán: nêu các gói ký hợp đồng trước khi phê duyệt dự án (giai đoạn chuẩn bị đầu tư) nếu hồ sơ thể hiện
    if (gt > 0 && dt > 0 && gt > dt) {
      var cbdt = qdDA && qdDA.ngay ? goiK.filter(function (g) { return g.hd_ngay && g.hd_ngay < qdDA.ngay; }) : [];
      out.push('Giá trúng thầu (' + fmt(gt) + ' đồng) cao hơn dự toán được duyệt (' + fmt(dt) + ' đồng), chênh lệch ' + fmt(gt - dt) + ' đồng' + (cbdt.length ? ', do các gói thầu giai đoạn chuẩn bị đầu tư (' + cbdt.map(tenGoi).join('; ') + ') ký hợp đồng trước khi phê duyệt dự án (Quyết định số ' + qdDA.so + ' ngày ' + ngayVN(fmtDate(qdDA.ngay)) + '), dự toán các chi phí này được xác định lại tại bước phê duyệt dự án.' : '; lý do: [CẦN BỔ SUNG: hồ sơ chưa thể hiện lý do].') + KT);
    }
    // 10: quyết toán khác giá trúng thầu: nêu từng gói theo hồ sơ (thanh lý, nghiệm thu, phụ lục hợp đồng); chuyên viên đã ghi lý do vào Raw thì dùng lý do đó
    if (gt > 0 && qtGT !== gt) {
      var chiTiet = [];
      if (!lyDo.length) goiK.forEach(function (g) {
        var ks = (g.dong || []).filter(function (kk) { return khoaK[kk]; });
        if (ks.some(function (kk) { return demDong[kk] > 1; })) return;
        var qtG = ks.reduce(function (a2, kk) { return a2 + num(khoaK[kk].cdt_settlement_vnd); }, 0), giaG = num(g.gia_ap_dung_vnd);
        if (!giaG || qtG === giaG) return;
        var kt = (g.ket_thuc || []).filter(function (e) { return num(e.gia) === qtG; })[0];
        var pl = (g.phu_luc || []).filter(function (e) { return num(e.gia_sau) === qtG; })[0];
        // quy tắc 02/12/2026: giá trúng thầu là giá hợp đồng đầu tiên; quyết toán bằng giá hợp đồng sau phụ lục cuối cùng thì chênh lệch do điều chỉnh tại các phụ lục
        var giaCuoi = num(g.gia_cuoi_vnd), dsPL = (g.phu_luc_ds || []).filter(Boolean);
        if (!kt && giaCuoi && giaCuoi !== giaG && qtG === giaCuoi) { chiTiet.push('+ ' + tenGoi(g) + ': giá trúng thầu ' + fmt(giaG) + ' đồng ' + (giaG < qtG ? 'thấp' : 'cao') + ' hơn giá trị quyết toán ' + fmt(qtG) + ' đồng (' + (giaG < qtG ? 'tăng ' : 'giảm ') + fmt(Math.abs(qtG - giaG)) + ' đồng) là do giá trúng thầu đã được điều chỉnh tại ' + (dsPL.length > 1 ? 'các phụ lục hợp đồng số ' : 'phụ lục hợp đồng số ') + (dsPL.length ? dsPL.join(', ') : (pl ? pl.nguon : '[CẦN BỔ SUNG]')) + '.'); return; }
        var ng = kt ? 'quyết toán theo giá trị ' + (kt.loai === 'thanh_ly' ? 'thanh lý hợp đồng' : 'nghiệm thu hoàn thành') + (kt.so ? ' (văn bản số ' + kt.so + (kt.ngay ? ' ngày ' + ngayVN(fmtDate(kt.ngay)) : '') + ')' : '') : pl ? 'giá hợp đồng điều chỉnh theo phụ lục hợp đồng ' + pl.nguon : '[CẦN BỔ SUNG: đối chiếu biên bản nghiệm thu, thanh lý hợp đồng]';
        chiTiet.push('+ ' + tenGoi(g) + ': giá ' + (/^Q/.test(String(g.nguon)) ? 'trúng thầu ' : 'hợp đồng ') + fmt(giaG) + ' đồng, quyết toán ' + fmt(qtG) + ' đồng, ' + (qtG < giaG ? 'giảm ' : 'tăng ') + fmt(Math.abs(giaG - qtG)) + ' đồng; nguyên nhân: ' + ng + '.');
      });
      if (chiTiet.length) { out.push('Giá trị quyết toán ' + (coGT.length < k.rows.length ? 'các gói thầu ' : '') + (qtGT < gt ? 'thấp' : 'cao') + ' hơn giá trúng thầu/giá hợp đồng ' + fmt(Math.abs(gt - qtGT)) + ' đồng, cụ thể:' + KT); chiTiet.forEach(function (c) { out.push(c); }); }
      else out.push('Giá trị quyết toán ' + (coGT.length < k.rows.length ? 'các gói thầu ' : '') + (qtGT < gt ? 'thấp' : 'cao') + ' hơn giá trúng thầu/giá hợp đồng (' + fmt(qtGT) + ' đồng so với ' + fmt(gt) + ' đồng), nguyên nhân: ' + (lyDo.length ? lyDo.join('; ') : '[CẦN BỔ SUNG: đối chiếu biên bản nghiệm thu, thanh lý hợp đồng]') + '.' + KT);
    }
    // 12: chi phí thẩm tra, phê duyệt quyết toán tính lại (số liệu của WF-B), trình bày như báo cáo đã ban hành
    var r04 = a.length === 1 && a[0].rule_id === 'R04' ? String(a[0].message || '') : '';
    var p04 = r04 ? { de: (r04.match(/chủ đầu tư đề nghị ([\d.]+) đồng/) || [])[1], co: (r04.match(/Giá trị đề nghị quyết toán ([\d.]+) đồng/) || [])[1], tl: (r04.match(/tỷ lệ ([\d.,]+)%/) || [])[1], goc: (r04.match(/tính được ([\d.]+) đồng/) || [])[1], kq: (r04.match(/= ([\d.]+) đồng/) || [])[1] } : null;
    if (tt === qt) out.push('Giá trị sau thẩm tra bằng giá trị quyết toán của chủ đầu tư.');
    else if (p04 && p04.de && p04.co && p04.tl && p04.goc && p04.kq) {
      var heSo = []; if (/điểm đ/.test(r04)) heSo.push('phần bồi thường, hỗ trợ, tái định cư tính 50% (điểm đ)'); if (/điểm d\)/.test(r04)) heSo.push('chi phí thiết bị chiếm từ 50% trở lên tính 70% (điểm d)'); if (/điểm e/.test(r04)) heSo.push('dự án đã được kiểm toán tính 50% (điểm e)');
      var cl = num(p04.kq.replace(/\./g, '')) - num(p04.de.replace(/\./g, ''));
      out.push('Giá trị sau thẩm tra ' + (tt > qt ? 'cao' : 'thấp') + ' hơn giá trị quyết toán của chủ đầu tư, lý do: Sở Tài chính đã tính lại chi phí thẩm tra, phê duyệt quyết toán căn cứ điểm c khoản 1 Điều 20 Nghị định số 193/2026/NĐ-CP, kết quả tính lại như sau: ' + p04.co + ' đồng × ' + p04.tl.replace('.', ',') + '% = ' + p04.goc + ' đồng' + (heSo.length ? '; ' + heSo.join('; ') : '') + '; làm tròn xuống đến nghìn đồng là ' + p04.kq + ' đồng.' + KT);
      out.push('Chênh lệch: ' + p04.kq + ' đồng – ' + p04.de + ' đồng = (' + (cl >= 0 ? '+' : '-') + ') ' + fmt(Math.abs(cl)) + ' đồng.');
      a = [];
    }
    else out.push('Giá trị sau thẩm tra ' + (tt > qt ? 'cao' : 'thấp') + ' hơn giá trị quyết toán của chủ đầu tư ' + fmt(Math.abs(tt - qt)) + ' đồng, lý do: ' + (a.length === 1 ? S.vietLai(a[0]).replace(/^[^:]+:\s*/, '') : a.length ? 'chi tiết như sau' : '[CẦN BỔ SUNG]') + KT);
    if (a.length > 1 || (tt === qt && a.length)) a.forEach(function (f) { out.push(S.vietLai(f) + KT); });
    return out;
  };
  S.nhanXet8 = function (tt) {
    var cao = fl.filter(function (f) { return f.severity === 'Cao' && f.status !== 'Chấp nhận'; }).length;
    var vePL = theoMa(/^R(08|09|11)$/).length;
    if (/chấp hành quy định về quản lý đầu tư công/.test(tt)) return 'Dự án tuân thủ trình tự, thủ tục theo quy định của Luật Đầu tư công, Luật Xây dựng và Luật Đấu thầu' + (vePL ? ', trừ các nội dung nêu tại mục 1.2 phần III báo cáo này' : '') + '. Công tác lựa chọn nhà thầu (kể cả các gói thầu chuẩn bị đầu tư) thực hiện theo đúng kế hoạch lựa chọn nhà thầu được duyệt, đúng thẩm quyền theo quy định.' + '';
    if (/quản lý chi phí/.test(tt)) return 'Dự án áp dụng đơn giá, định mức và lập dự toán các hạng mục đảm bảo đúng quy định tại thời điểm thực hiện. Các chi phí phát sinh được thẩm định và phê duyệt đúng quy định, không làm vượt tổng mức đầu tư.' + (cao ? ' [CẦN KIỂM TRA: còn ' + cao + ' phát hiện mức Cao chưa xử lý, xem sheet Phát hiện (nội bộ) của Phụ lục]' : '');
    if (/quản lý tài sản/.test(tt)) return 'Chủ đầu tư đã thực hiện công tác quản lý tài sản hình thành sau đầu tư. Việc phân loại tài sản cố định và công cụ dụng cụ được thực hiện theo quy định hiện hành.' + (has(da.don_vi_tiep_nhan) ? ' Tài sản hình thành sau đầu tư bàn giao cho ' + String(da.don_vi_tiep_nhan).trim().replace(/[.;]\s*$/, '') + ' quản lý, sử dụng.' : '');
    // mẫu gộp một dòng "trách nhiệm của từng cấp (cấp quyết định đầu tư; chủ đầu tư; các đơn vị tư vấn, nhà thầu)"
    if (/trách nhiệm của từng cấp/.test(tt)) return 'Cấp quyết định đầu tư đã thực hiện đúng thẩm quyền phê duyệt. Chủ đầu tư có trách nhiệm trong việc quản lý trực tiếp dự án, tuân thủ đúng các cam kết hợp đồng và quy định về quản lý tài chính; chịu trách nhiệm hoàn toàn về tính chính xác của khối lượng và giá trị đề nghị quyết toán. Các đơn vị tư vấn, nhà thầu đã thực hiện đúng nghĩa vụ theo hợp đồng ký kết, chịu trách nhiệm về chất lượng công trình và tính xác thực của hồ sơ hoàn công, nghiệm thu.';
    if (/Cấp Quyết định đầu tư/.test(tt)) return 'Đã thực hiện đúng thẩm quyền phê duyệt.' + '';
    if (/Chủ đầu tư/.test(tt)) return 'Có trách nhiệm trong việc quản lý trực tiếp dự án, tuân thủ đúng các cam kết hợp đồng và quy định về quản lý tài chính; chịu trách nhiệm hoàn toàn về tính chính xác của khối lượng và giá trị đề nghị quyết toán.' + '';
    if (/tư vấn, nhà thầu/.test(tt)) return 'Đã thực hiện đúng nghĩa vụ theo hợp đồng ký kết, chịu trách nhiệm về chất lượng công trình và tính xác thực của hồ sơ hoàn công, nghiệm thu.' + '';
    if (/Kết quả thực hiện/.test(tt)) { var ht = has(da.ngay_hoan_thanh) ? da.ngay_hoan_thanh : da.hoan_thanh; return (has(ht) ? 'Dự án đã hoàn thành, đưa vào sử dụng từ ngày ' + fmtDate(ht) + '; ' : '') + 'Dự án đạt yêu cầu so với mục tiêu đề ra.'; }
    return '[CẦN KIỂM TRA: chuyên viên nhận xét]';
  };
  return S;
}
// ---- Phụ lục 01 từ danh mục văn bản của WF-0 (danh_muc_vb_json): I văn bản pháp lý theo thời gian, II hợp đồng theo gói thầu ----
function pl01DanhMuc(S, dvi) {
  var H = function (a) { return a.map(function (t) { return { v: t, s: 1 }; }); };
  var r = [[{ v: 'Phụ lục 01', s: 6 }], [{ v: 'VĂN BẢN PHÁP LÝ', s: 5 }], [{ v: 'Dự án: ' + dvi }], [], H(['STT', 'NỘI DUNG VĂN BẢN', 'Số', 'Ngày', 'Cơ quan ban hành', 'Người ký', 'Số tiền', 'Ghi chú'])];
  var trong = function () { return [{ v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }]; };
  var nguon = function (v) {
    var k = String(v.nguon_khac || v.nguon || '').trim().replace(/^file\s+/i, ''), g = k.match(/^dan chieu trong\s+(.+)$/i);
    var tu = /^Mau 0?(\d+)\/QTDA$/i.test(k) ? 'Mẫu số ' + k.match(/(\d+)/)[1].padStart(2, '0') + '/QTDA' : g ? 'văn bản số ' + g[1] : k ? k : 'hồ sơ chủ đầu tư';
    return 'Không có bản gốc – dẫn chiếu từ ' + tu;
  };
  var dong = function (stt, v) {
    var ghi = [];
    if (!v.ban_goc) ghi.push(nguon(v));
    if (has(v.ghi_chu_so)) ghi.push(String(v.ghi_chu_so));
    if (has(v.ghi_chu) && v.ban_goc) ghi.push(String(v.ghi_chu));
    var ky = v.ban_goc && has(v.nguoi_ky) ? String(v.nguoi_ky) + (has(v.chuc_vu) ? ' – ' + v.chuc_vu : '') : '';
    return [{ v: stt, s: 4 }, { v: String(v.trich_yeu || '').trim(), s: 4 }, { v: String(v.so || '').replace(/^\//, '…/'), s: 4 }, { v: fmtDate(v.ngay), s: 4 }, { v: String(v.co_quan || ''), s: 4 }, { v: ky, s: 4 }, num(v.gia_tri_vnd) ? { v: num(v.gia_tri_vnd), s: 2 } : { v: '', s: 4 }, { v: ghi.join('; '), s: 4 }];
  };
  var theoNgay = function (a, b) { return String(a.ngay || '9999').localeCompare(String(b.ngay || '9999')); };
  var LOAI_II = /^(hop_dong|phu_luc_hop_dong|nghiem_thu|thanh_ly|khoi_cong|ban_giao)/;
  var ds = S.dm.filter(function (v) { return v && (has(v.so) || has(v.trich_yeu)); });
  var I = ds.filter(function (v) { return !LOAI_II.test(String(v.loai)); }).sort(theoNgay);
  var II = ds.filter(function (v) { return LOAI_II.test(String(v.loai)); });
  // Mỗi hợp đồng là một nhóm; phụ lục, biên bản gắn vào hợp đồng theo số gốc, đuôi ký hiệu, mã gói và tên gói
  var hds = II.filter(function (v) { return /^hop_dong/.test(v.loai); }).sort(theoNgay);
  var so0 = function (so) { var m = String(so || '').match(/^([\d.]+)[A-Za-z]?\//); return m ? m[1] : ''; };
  var duoi = function (so) { var p = String(so || '').split('/'), t = p[p.length - 1] || ''; return t.indexOf('-') >= 0 ? t.slice(t.lastIndexOf('-') + 1).toUpperCase() : ''; };
  var maGoi = function (t) { return (String(t || '').toUpperCase().match(/\b(XL|TV|PTV|TB|KS)\s?\d{1,3}\b/g) || []).map(function (x) { return x.replace(/\s/g, '').replace(/^([A-Z]+)0*(\d)/, '$1$2'); }); };
  var tu = function (t) { return String(t || '').toLowerCase().replace(/hợp đồng|phụ lục|gói thầu|công trình|dự án|xây dựng mới|trụ sở làm việc/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w.length > 1; }); };
  var giong = function (a, b) { var A = tu(a), B = tu(b); if (!A.length || !B.length) return 0; var c = A.filter(function (w) { return B.indexOf(w) >= 0; }).length; return c / Math.min(A.length, B.length); };
  // mã gói của hợp đồng: từ chính hợp đồng và từ QĐ kết quả LCNT dẫn chiếu trong hợp đồng đó
  var boGS = function (t) { return String(t || '').replace(/(giám sát|kiểm tra|bảo hiểm)[^,;]*?gói thầu\s*\S+/gi, ' '); };
  var maHD = hds.map(function (h) {
    var m = maGoi(boGS(h.goi + ' ' + h.trich_yeu) + ' ' + h.so);
    ds.forEach(function (v) { var g = String((v.nguon_khac || '') + ' ' + (v.nguon || '')).match(/dan chieu trong\s+(.+)$/i); if (g && g[1].trim() === String(h.so).trim()) m = m.concat(maGoi(boGS(v.goi + ' ' + v.trich_yeu))); });
    // mã gói WF-0 đã ghép với hợp đồng (phan_bo_json.goi: QĐ kết quả lựa chọn nhà thầu ↔ hợp đồng)
    try { (pb.goi || []).forEach(function (g) { if (g.ma && String(g.hop_dong || '').split(/,\s*/).indexOf(String(h.so).trim()) >= 0) m = m.concat(maGoi(g.ma)); }); } catch (e) { }
    return m;
  });
  var LA_TV = /tư vấn|giám sát|thẩm tra|khảo sát|quản lý dự án|bảo hiểm|kiểm tra công tác|kiểm định/i;
  var nhom = hds.map(function (h) { return { hd: h, con: [] }; }), le = [];
  var lon = hds.reduce(function (a, h, i) { return num(h.gia_tri_vnd) > num((hds[a] || {}).gia_tri_vnd) ? i : a; }, 0);
  II.filter(function (v) { return !/^hop_dong/.test(v.loai); }).forEach(function (v) {
    var mg = maGoi(v.goi + ' ' + v.trich_yeu + ' ' + v.so), best = -1, diem = 0;
    hds.forEach(function (h, i) {
      var d = 0;
      if (so0(v.so) && so0(v.so) === so0(h.so)) d += 2;
      if (so0(v.so) && so0(v.so) === so0(h.so) && duoi(v.so) === duoi(h.so)) d += duoi(v.so) ? 2 : 1;
      if (has(h.so) && String(v.ghi_chu_so || '').indexOf(String(h.so)) >= 0) d += 5;
      if (mg.some(function (x) { return maHD[i].indexOf(x) >= 0; })) d += 3;
      // biên bản (nghiệm thu, bàn giao, thanh lý) chỉ ghép theo số, mã gói; không theo độ giống tên
      if (!/^(nghiem_thu|khoi_cong|ban_giao|thanh_ly)/.test(v.loai)) d += 2 * Math.max(giong(v.goi, h.goi || h.trich_yeu), giong(v.trich_yeu, h.goi || h.trich_yeu));
      // phụ lục "hợp đồng thi công" không ghép vào hợp đồng tư vấn giám sát thi công (và ngược lại)
      if (!/^(nghiem_thu|khoi_cong|ban_giao|thanh_ly)/.test(v.loai) && LA_TV.test(v.goi + ' ' + v.trich_yeu) !== LA_TV.test(h.goi + ' ' + h.trich_yeu)) d -= 1.5;
      if (d > diem) { diem = d; best = i; }
    });
    if (diem < 2) best = -1;
    if (best < 0 && hds.length && /^(nghiem_thu|khoi_cong|ban_giao|thanh_ly)/.test(v.loai) && /thi công|công trình|hạng mục|mặt bằng/i.test(String(v.trich_yeu))) best = lon;
    if (best >= 0) nhom[best].con.push(v); else le.push(v);
  });
  r.push([{ v: 'I', s: 6 }, { v: 'Văn bản pháp lý', s: 6 }].concat(trong()));
  I.forEach(function (v, i) { r.push(dong(i + 1, v)); });
  r.push([{ v: 'II', s: 6 }, { v: 'Các hợp đồng kinh tế', s: 6 }].concat(trong()));
  var thuTu = { hop_dong: 0, phu_luc_hop_dong: 1, khoi_cong: 2, ban_giao: 2, nghiem_thu: 3, thanh_ly: 4 };
  var tt = function (v) { var k = Object.keys(thuTu).filter(function (x) { return String(v.loai).indexOf(x) === 0; })[0]; return k === undefined ? 5 : thuTu[k]; };
  nhom.forEach(function (n, gi) {
    var ten = String(n.hd.goi || '').trim() || String(n.hd.trich_yeu || '').replace(/^Hợp đồng\s*/i, '').trim();
    r.push([{ v: gi + 1, s: 6 }, { v: 'Gói thầu: ' + ten, s: 6 }].concat(trong()));
    [n.hd].concat(n.con.sort(function (a, b) { return tt(a) - tt(b) || theoNgay(a, b); })).forEach(function (v, j) { r.push(dong((gi + 1) + '.' + (j + 1), v)); });
  });
  if (le.length) {
    r.push([{ v: nhom.length + 1, s: 6 }, { v: 'Văn bản chưa xác định được gói thầu', s: 6 }].concat(trong()));
    le.sort(theoNgay).forEach(function (v, j) { r.push(dong((nhom.length + 1) + '.' + (j + 1), v)); });
  }
  return r;
}
// ---- Phụ lục Excel theo bố cục mẫu Sở ----
function phuLuc(S, d) {
  var dvi = S.G('ten_du_an');
  var H = function (a) { return a.map(function (t) { return { v: t, s: 1 }; }); };
  var sheets = [];
  var r1;
  if (S.dm.length) { r1 = pl01DanhMuc(S, dvi); }
  else {
  r1 = [[{ v: 'Phụ lục 01', s: 6 }], [{ v: 'VĂN BẢN PHÁP LÝ', s: 5 }], [{ v: 'Dự án: ' + dvi }], [], H(['STT', 'NỘI DUNG VĂN BẢN', 'Số', 'Ngày', 'Cơ quan ban hành', 'Số tiền', 'Ghi chú'])];
  var pl = d.pl.slice().sort(function (a, b) { return String(a.doc_date || '').localeCompare(String(b.doc_date || '')); });
  r1.push([{ v: 'I', s: 6 }, { v: 'Văn bản pháp lý', s: 6 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }]);
  pl.forEach(function (r, i) { r1.push([{ v: i + 1, s: 4 }, { v: r.doc_content || '', s: 4 }, { v: r.doc_number || '', s: 4 }, { v: fmtDate(r.doc_date), s: 4 }, { v: r.issuing_authority || '', s: 4 }, has(r.amount_vnd) ? { v: num(r.amount_vnd), s: 2 } : { v: '', s: 4 }, { v: r.ref_id || '', s: 4 }]); });
  r1.push([{ v: 'II', s: 6 }, { v: 'Các hợp đồng kinh tế', s: 6 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }]);
  d.hd.forEach(function (r, i) {
    r1.push([{ v: i + 1, s: 4 }, { v: 'Hợp đồng: ' + (r.package_name || '') + (r.contractor_name ? ' – ' + r.contractor_name : ''), s: 4 }, { v: r.contract_number || '', s: 4 }, { v: fmtDate(r.contract_date), s: 4 }, { v: r.selection_method || '', s: 4 }, has(r.contract_value_vnd) ? { v: num(r.contract_value_vnd), s: 2 } : { v: '', s: 4 }, { v: r.ref_id || '', s: 4 }]);
    if (r.addendums) r1.push([{ v: '', s: 4 }, { v: r.addendums, s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }]);
    if (has(r.acceptance_date) || has(r.acceptance_value_vnd)) r1.push([{ v: '', s: 4 }, { v: 'BB nghiệm thu khối lượng hoàn thành', s: 4 }, { v: '', s: 4 }, { v: fmtDate(r.acceptance_date), s: 4 }, { v: '', s: 4 }, { v: num(r.acceptance_value_vnd), s: 2 }, { v: '', s: 4 }]);
    if (has(r.liquidation_date) || has(r.liquidation_value_vnd)) r1.push([{ v: '', s: 4 }, { v: 'BB thanh lý hợp đồng', s: 4 }, { v: '', s: 4 }, { v: fmtDate(r.liquidation_date), s: 4 }, { v: '', s: 4 }, { v: num(r.liquidation_value_vnd), s: 2 }, { v: '', s: 4 }]);
  });
  }
  sheets.push({ name: 'Văn bản pháp lý', rows: r1, widths: S.dm.length ? [6, 62, 22, 12, 30, 28, 18, 34] : [6, 60, 22, 12, 30, 18, 16] });
  var r2 = [[{ v: 'Phụ lục 02', s: 6 }], [{ v: 'BẢNG THẨM TRA CHI TIẾT', s: 5 }], [{ v: 'Dự án: ' + dvi }], [null, null, null, null, null, null, null, null, { v: 'Đơn vị tính: Đồng' }],
    H(['TT', 'Khoản mục chi phí', 'Tổng dự toán được duyệt', 'Giá trúng thầu', 'Giá trị quyết toán của CĐT', 'Giá trị thẩm tra', 'Chênh lệch TT/TH (-) giảm; (+) tăng', 'Kết quả thực hiện theo Kết luận TT, KT, KTNN (nếu có)', 'Thanh toán', 'Còn phải thanh toán; phải trả (+), thu hồi (-)']),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return { v: n, s: 1 }; })];
  var dongTong = r2.length; r2.push(null);
  var dongCat = [];
  CATS.forEach(function (c, ci) {
    var k = S.K[c], rn = r2.length + 1; dongCat.push(rn);
    var con = k.rows.length > 1 || (k.rows.length === 1 && catOf(k.rows[0].name) !== c);
    var first = rn + 1, last = rn + k.rows.length;
    var sumOr = function (col, f) { var v = k[f], cs = k.rows.reduce(function (a, r) { return a + num(r[f]); }, 0); return (con && cs === v) ? { v: v, f: 'SUM(' + col + first + ':' + col + last + ')', s: 3 } : { v: v, s: 3 }; };
    r2.push([{ v: ci + 1, s: 6 }, { v: CAT_TEN[c], s: 6 }, sumOr('C', 'approved_budget_vnd'), sumOr('D', 'winning_bid_or_contract_vnd'), sumOr('E', 'cdt_settlement_vnd'), sumOr('F', 'verified_settlement_vnd'), { v: k.verified_settlement_vnd - k.cdt_settlement_vnd, f: 'F' + rn + '-E' + rn, s: 3 }, { v: '', s: 4 }, sumOr('I', 'paid_amount_vnd'), { v: k.verified_settlement_vnd - k.paid_amount_vnd, f: 'F' + rn + '-I' + rn, s: 3 }]);
    if (con) k.rows.forEach(function (r, j) {
      var n = r2.length + 1;
      r2.push([{ v: (ci + 1) + '.' + (j + 1), s: 4 }, { v: r.name || '', s: 4 }, { v: num(r.approved_budget_vnd), s: 2 }, { v: num(r.winning_bid_or_contract_vnd), s: 2 }, { v: num(r.cdt_settlement_vnd), s: 2 }, { v: num(r.verified_settlement_vnd), s: 2 }, { v: num(r.verified_settlement_vnd) - num(r.cdt_settlement_vnd), f: 'F' + n + '-E' + n, s: 2 }, { v: r.variance_reason || '', s: 4 }, { v: num(r.paid_amount_vnd), s: 2 }, { v: num(r.verified_settlement_vnd) - num(r.paid_amount_vnd), f: 'F' + n + '-I' + n, s: 2 }]);
    });
  });
  var tongC = function (col, v) { return { v: v, f: dongCat.map(function (n) { return col + n; }).join('+'), s: 3 }; };
  var T = { a: 0, g: 0, c: 0, t: 0, p: 0 }; CATS.forEach(function (c) { var k = S.K[c]; T.a += k.approved_budget_vnd; T.g += k.winning_bid_or_contract_vnd; T.c += k.cdt_settlement_vnd; T.t += k.verified_settlement_vnd; T.p += k.paid_amount_vnd; });
  var tr = dongTong + 1;
  r2[dongTong] = [{ v: '', s: 6 }, { v: 'Tổng cộng', s: 6 }, tongC('C', T.a), tongC('D', T.g), tongC('E', T.c), tongC('F', T.t), { v: T.t - T.c, f: 'F' + tr + '-E' + tr, s: 3 }, { v: '', s: 4 }, tongC('I', T.p), { v: T.t - T.p, f: 'F' + tr + '-I' + tr, s: 3 }];
  sheets.push({ name: 'Thẩm tra chi tiết', rows: r2, widths: [7, 50, 18, 18, 18, 18, 18, 22, 18, 20], freeze: 6 });
  var r3 = [[{ v: 'Phụ lục 03', s: 6 }], [{ v: 'BẢNG PHÂN BỔ GIÁ TRỊ TÀI SẢN', s: 5 }], [{ v: 'Dự án: ' + dvi }], [{ v: 'Chủ đầu tư: ' + S.G('chu_dau_tu') }], [],
    [{ v: 'I. Tài sản hình thành qua đầu tư:', s: 6 }, S.ts === null ? { v: '[CẦN BỔ SUNG: ckt_* trong Thong_Tin_Du_An]' } : { v: S.ts, s: 2 }],
    [{ v: 'II. Không hình thành tài sản:', s: 6 }, S.ckt === null ? { v: '[CẦN BỔ SUNG]' } : { v: S.ckt, s: 2 }], [],
    [{ v: 'Chi tiết danh mục tài sản, chi phí phân bổ trực tiếp và phân bổ chung: chuyên viên lập theo mẫu Phụ lục 03 của Sở (file Các biểu mẫu đính kèm.xlsx). [ĐIỀN TAY]' }]];
  sheets.push({ name: 'Phân bổ TS', rows: r3, widths: [45, 22] });
  var r5 = [[{ v: 'PHÁT HIỆN KHI ĐỐI CHIẾU (nội bộ, không kèm hồ sơ trình)', s: 5 }], [{ v: 'Dự án: ' + dvi }], [], H(['STT', 'Quy tắc', 'Mức độ', 'Nội dung', 'Số tiền', 'Trạng thái', 'Ghi chú'])];
  (d.fl || []).filter(function (f) { return f.status !== 'Hết hiệu lực'; }).forEach(function (f, i) { r5.push([{ v: i + 1, s: 4 }, { v: f.rule_id, s: 4 }, { v: f.severity, s: 4 }, { v: f.message, s: 4 }, has(f.amount_vnd) ? { v: num(f.amount_vnd), s: 2 } : { v: '', s: 4 }, { v: f.status, s: 4 }, { v: f.reviewer_note || '', s: 4 }]); });
  sheets.push({ name: 'Phát hiện (nội bộ)', rows: r5, widths: [6, 10, 12, 80, 18, 14, 30] });
  return xlsx(sheets);
}
// ---- Chạy ----
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const rows = function (n) {
  try { return $(n).all().map(function (i) { return i.json; }).filter(function (r) { return r && r.dossier_id !== undefined && String(r.dossier_id) === did; }); }
  catch (e) { return []; }
};
const da = {};
rows('Doc_Thong_Tin_Du_An').forEach(function (r) { if (r.key) { da[String(r.key)] = r.value; } });
const lock = {};
rows('Doc_Locked_Numbers').forEach(function (r) { if (r.key) { lock[String(r.key)] = r.value_vnd; } });
// Giá trúng thầu, đã thanh toán từng dòng do WF-0 phân bổ; chi phí thẩm tra, phê duyệt quyết toán tính lại ở WF-B (Locked_Numbers.phi_tham_tra_vnd)
let pb = { rows: {} };
try { if (da.phan_bo_json) { pb = JSON.parse(da.phan_bo_json); pb.rows = pb.rows || {}; } } catch (e) { }
const coTTDong = Object.keys(pb.rows).some(function (k) { return pb.rows[k].tt !== undefined; });
const khoaDong = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
const laTongCP = function (r) { const t = String(r.name || '').toLowerCase(); return t.indexOf('tổng') === 0 || t.indexOf('tong') === 0; };
let daGanPhi = false;
const cp = rows('Doc_Raw_Chi_Phi_CDT').map(function (r) {
  const o = Object.assign({}, r);
  const laChiTiet = String(o.is_summary_group).toLowerCase() !== 'true' && !laTongCP(o);
  if (laChiTiet) {
    const p = pb.rows[khoaDong(o)];
    if (p && !has(o.winning_bid_or_contract_vnd) && p.gt !== undefined) { o.winning_bid_or_contract_vnd = p.gt; }
    if (coTTDong && !has(o.paid_amount_vnd)) { o.paid_amount_vnd = p && p.tt !== undefined ? p.tt : 0; }
    if (p && p.don_vi) { o._don_vi = p.don_vi; }
    if (!daGanPhi && !has(o.verified_settlement_vnd) && has(lock.phi_tham_tra_vnd) && /thẩm tra,? (và )?phê duyệt quyết toán|thẩm tra phê duyệt quyết toán|phí thẩm tra quyết toán/i.test(String(o.name || ''))) { o.verified_settlement_vnd = num(lock.phi_tham_tra_vnd); daGanPhi = true; }
  }
  if (!has(o.verified_settlement_vnd)) { o.verified_settlement_vnd = o.cdt_settlement_vnd; }
  return o;
});
if (cp.length === 0) { throw new Error('Khong co dong nao trong Raw_Chi_Phi_CDT cho dossier_id ' + did + '. Hay chay WF-0 / SW-File cho bang chi phi truoc.'); }
if (Object.keys(lock).length === 0) { throw new Error('Chua co Locked_Numbers cho dossier_id ' + did + '. Hay chay WF-B_Quy_Tac_Doi_Chieu truoc.'); }
const d = { coTTDong: coTTDong, da: da, cp: cp, hd: rows('Doc_Raw_Hop_Dong'), pl: rows('Doc_Raw_Phap_Ly'), nv: rows('Doc_Nguon_Von'), vn: rows('Doc_Von_Theo_Nam'), fl: rows('Doc_Findings'), lock: lock };
const S = chuanBi(d);
const mau = {};
$('Chon_Mau').all().forEach(function (i) { mau[i.json.file_id] = i.json; });
const tq = $('Chon_Mau').first().json;
S.capUB = tq.cap_phe_duyet === 'UBND';
const tg = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
const out = [];
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const items = $input.all();
let mauPL = null;
for (let i = 0; i < items.length; i++) {
  const meta = mau[items[i].json.id] || mau[items[i].json.file_id];
  if (!meta) { throw new Error('Khong xac dinh duoc vai tro cua file mau ' + (items[i].json.name || items[i].json.id)); }
  const buf = await this.helpers.getBinaryDataBuffer(i, 'data');
  // mẫu phụ lục Excel: không điền ở đây, chuyền sang Dung_Phu_Luc (binary "mau" của file PhuLuc)
  if (meta.vai_tro === 'PL') { mauPL = buf; continue; }
  const files = unzip(buf);
  files.forEach(function (f) { if (f.name === 'word/document.xml') { f.data = Buffer.from(dienMau(f.data.toString('utf8'), S), 'utf8'); } });
  const ten = meta.ten_xuat + '_' + did + '_' + tg + '.docx';
  out.push({ json: { ten_file: ten, vai_tro: meta.vai_tro, dossier_id: did, folder_id: tq.xuat_folder_id, cap_phe_duyet: tq.cap_phe_duyet, canh_bao: tq.canh_bao, gia_tri_tham_tra: S.tTT }, binary: { data: await this.helpers.prepareBinaryData(zipStore(files), ten, DOCX) } });
}
const tenPL = 'PhuLuc_' + did + '_' + tg + '.xlsx';
const binPL = { data: await this.helpers.prepareBinaryData(phuLuc(S, d), tenPL, XLSX) };
if (mauPL) binPL.mau = await this.helpers.prepareBinaryData(mauPL, 'MauPhuLuc.xlsx', XLSX);
out.push({ json: { ten_file: tenPL, vai_tro: 'PL', dossier_id: did, folder_id: tq.xuat_folder_id, cap_phe_duyet: tq.cap_phe_duyet, canh_bao: tq.canh_bao, gia_tri_tham_tra: S.tTT }, binary: binPL });
return out;
