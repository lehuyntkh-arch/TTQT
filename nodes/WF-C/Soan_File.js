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
// Tên cơ quan, đơn vị in hoa (chép từ văn bản gốc) viết lại như văn bản hành chính (người dùng chốt 10/12/2026):
// "HỘI ĐỒNG NHÂN DÂN TỈNH KHÁNH HÒA" → "HĐND tỉnh Khánh Hòa", "CÔNG TY TNHH TƯ VẤN …" → "Công ty TNHH Tư vấn …". Chỉ đổi đoạn có từ 2 từ in hoa liền nhau.
var VIET_TAT = { TNHH: 1, MTV: 1, CP: 1, TM: 1, DV: 1, 'TM&DV': 1, XD: 1, QLDA: 1, 'HĐND': 1, UBND: 1, KBNN: 1, BQL: 1, PCCC: 1, CNTT: 1, XNK: 1, 'ĐTXD': 1, VN: 1, II: 1, III: 1, IV: 1, VI: 1 };
var TU_GHEP = ['tư vấn', 'thiết kế', 'xây dựng', 'đầu tư', 'thương mại', 'dịch vụ', 'kiểm toán', 'định giá', 'quản lý', 'bảo hiểm', 'cổ phần', 'công ty', 'công an', 'dự án', 'kỹ thuật', 'phát triển', 'môi trường', 'giao thông', 'sản xuất', 'xuất nhập', 'nhập khẩu', 'tài chính', 'kế hoạch', 'cảnh sát', 'cơ động', 'nông nghiệp', 'hạ tầng', 'đô thị', 'điện lực', 'viễn thông', 'công nghệ', 'thẩm định', 'địa chất', 'địa hình', 'khảo sát', 'kiến trúc', 'tổng hợp', 'nhân dân', 'thành phố', 'thị xã', 'thị trấn'];
var TU_THUONG = { 'tỉnh': 1, 'huyện': 1, 'xã': 1, 'phường': 1, 'và': 1, 'của': 1, 'với': 1 };
function chuThuong(s) {
  s = String(s == null ? '' : s).replace(/HỘI ĐỒNG NHÂN DÂN/g, 'HĐND').replace(/(ỦY|UỶ) BAN NHÂN DÂN/g, 'UBND');
  var tk = s.split(/(\s+)/), laHoa = function (w) { return /\p{L}/u.test(w) && !/\d/.test(w) && w === w.toUpperCase(); };
  // chữ viết tắt: có trong danh sách hoặc không có nguyên âm (TNHH, HSMT, KBNN…); tiếng Việt từ nào cũng có nguyên âm
  var vietTat = function (w) { var c = w.replace(/[^\p{L}&]/gu, ''); return !!VIET_TAT[c] || !/[AEIOUY]/.test(c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D')); };
  var i = 0;
  while (i < tk.length) {
    if (!laHoa(tk[i])) { i++; continue; }
    var j = i, dem = 0, tong = 0; while (j < tk.length && (laHoa(tk[j]) || /^\s+$/.test(tk[j]))) { if (laHoa(tk[j])) { tong++; if (!vietTat(tk[j])) dem++; } j++; }
    if (dem >= 1 && tong >= 2) {
      var tu = [], k;
      for (k = i; k < j; k++) if (laHoa(tk[k])) tu.push(k);
      tu.forEach(function (p, n) {
        var w = tk[p]; if (vietTat(w)) return;
        var lw = w.toLowerCase(), truoc = n > 0 ? tk[tu[n - 1]].toLowerCase() : '';
        if (n > 0 && (TU_THUONG[lw] || TU_GHEP.indexOf(truoc + ' ' + lw) >= 0)) tk[p] = lw;
        else tk[p] = lw.charAt(0).toUpperCase() + lw.slice(1);
      });
    }
    i = j;
  }
  return dauMoi(tk.join(''));
}
// Bỏ dấu kiểu cũ ở vần cuối từ (Hoà → Hòa, Thuỷ → Thủy) để tên cơ quan ghi một kiểu, gộp được trùng
function dauMoi(s) {
  var M = { 'à': 'ò', 'á': 'ó', 'ả': 'ỏ', 'ã': 'õ', 'ạ': 'ọ', 'À': 'Ò', 'Á': 'Ó', 'Ả': 'Ỏ', 'Ã': 'Õ', 'Ạ': 'Ọ' }, U = { 'ỳ': 'ù', 'ý': 'ú', 'ỷ': 'ủ', 'ỹ': 'ũ', 'ỵ': 'ụ' };
  return String(s == null ? '' : s).normalize('NFC')
    .replace(/([oO])([àáảãạÀÁẢÃẠ])(?!\p{L})/gu, function (m, o, a) { return (o === 'o' ? M[a] : M[a].toUpperCase()) + (a === a.toLowerCase() ? 'a' : 'A'); })
    .replace(/([uU])([ỳýỷỹỵ])(?!\p{L})/gu, function (m, u, y) { return (u === 'u' ? U[y] : U[y].toUpperCase()) + 'y'; });
}
// Tên gói thầu, tên chi phí ghi lẫn chữ hoa giữa câu ("Thi Công xây dựng", "Tư vấn Khảo sát Địa Hình"): viết thường các từ chung; giữ chữ viết tắt và tên riêng truyền vào (tên dự án)
var TU_CHUNG = {};
('thi công xây dựng lắp đặt thiết bị kế khảo sát địa chất hình thẩm tra định giám tư vấn lập hồ sơ báo cáo nghiên cứu khả giá dự toán bản vẽ quản lý án '
  + 'trình bảo hiểm đánh kiểm độc chi phí hạng mục giai đoạn điện nước cấp thoát phòng cháy chữa cháy mời yêu cầu đề xuất kinh tế kỹ thuật hoàn mua sắm cung '
  + 'phê duyệt quyết toán nghiệm thu bàn giao rà phá bom mìn vật nổ san nền hạ tầng sân đường cổng tường rào nhà kho tổng hợp').split(' ').forEach(function (w) { TU_CHUNG[w] = 1; });
function thuongHoaTen(t, giu) {
  t = String(t == null ? '' : t); var kho = [];
  (giu || []).forEach(function (g) { g = String(g || '').trim(); if (g.length < 6) return; var i = t.toLowerCase().indexOf(g.toLowerCase()); if (i >= 0) { kho.push(t.substr(i, g.length)); t = t.slice(0, i) + '\u0001' + (kho.length - 1) + '\u0002' + t.slice(i + g.length); } });
  t = t.replace(/\p{Lu}\p{Ll}+/gu, function (w) { var l = w.toLowerCase(); return TU_CHUNG[l] ? l : w; });
  return t.replace(/\u0001(\d+)\u0002/g, function (m, n) { return kho[+n]; });
}
// Tên khoản nợ ở mục 6.1: "Thanh toán chi phí <tên viết thường> …"
function tenKhoanNo(t) { t = thuongHoaTen(String(t || '').replace(/^\s*[-+*]\s*/, '').replace(/^(chi )?phí\s+/i, '').trim()); return /^\p{Lu}\p{Ll}/u.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
// Số văn bản ghi kèm ngày ("308/QĐ-UBND ngày 10/02/2025", hay gặp ở Mẫu số 02/QTDA): tách riêng số và ngày
function tachSo(so) { var s = String(so == null ? '' : so).trim(), m = s.match(/^(.*?)[,;]?\s+ngày\s+(\d{1,2}\/\d{1,2}\/\d{4})\.?\s*$/i); return m ? { so: m[1].trim(), ngay: m[2] } : { so: s, ngay: '' }; }
// Địa điểm còn ghi đơn vị hành chính cấp huyện (huyện, thị xã, thành phố thuộc tỉnh): thêm "(nay là …)" để chuyên viên ghi tên sau sắp xếp
function diaDiemNay(s) {
  s = String(s == null ? '' : s).trim(); if (!s || /\(nay là/i.test(s)) return s;
  var m = s.match(/(?:^|,\s*)(huyện|thị xã|thành phố)\s+[^,]+,\s*(tỉnh\s+[^,.;()]+)/i);
  return m ? s.replace(/[.;]\s*$/, '') + ' (nay là [CẦN BỔ SUNG: xã, phường sau sắp xếp đơn vị hành chính], ' + m[2].trim() + ')' : s;
}
var NAM = new Date(Date.now() + 7 * 3600000).getUTCFullYear();
function thuTruong(cdt) { cdt = String(cdt || '').trim(); if (!cdt) return 'Thủ trưởng chủ đầu tư'; if (/^(UBND|Ủy ban nhân dân|Uỷ ban nhân dân)/i.test(cdt)) return 'Chủ tịch ' + cdt; if (/^Trường/i.test(cdt)) return 'Hiệu trưởng ' + cdt; if (/^(Công an (xã|phường|thị trấn|huyện|thị xã|thành phố)|Phòng|Đội|Trạm|Đồn)\b/i.test(cdt)) return 'Trưởng ' + cdt; return 'Giám đốc ' + cdt; }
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
  if (ch > 1) { r.push(CH[ch] + ' mươi'); if (dv === 1) r.push('mốt'); else if (dv === 4) r.push('tư'); else if (dv === 5) r.push('lăm'); else if (dv > 0) r.push(CH[dv]); }
  else if (ch === 1) { r.push('mười'); if (dv === 5) r.push('lăm'); else if (dv > 0) r.push(CH[dv]); }
  else if (dv > 0) { if (tr > 0 || full) r.push('lẻ'); r.push(CH[dv]); }
  return r.join(' ');
}
function bangChu(v) {
  var n = Math.round(Math.abs(num(v))); if (n === 0) return 'Không đồng';
  var U = ['', ' nghìn', ' triệu', ' tỷ'], g = [], i, out = [];
  while (n > 0) { g.push(n % 1000); n = Math.floor(n / 1000); }
  for (i = g.length - 1; i >= 0; i--) { if (g[i] === 0) continue; out.push(ba3(g[i], i < g.length - 1 && out.length > 0) + (i === 3 ? ' tỷ' : (i === 4 ? ' nghìn tỷ' : U[i % 4]))); }
  // các nhóm hàng tỷ, triệu, nghìn ngăn bằng dấu phẩy như văn bản đã ban hành ("Năm tỷ, bảy trăm chín mươi tư triệu, …")
  var s = out.join(', ').split('  ').join(' ').trim();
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
      // từng khoản công nợ đã liệt kê dưới "+ Tổng nợ phải trả/thu" (lối báo cáo đã ban hành, chốt 10/12/2026)
      var soPL = tt.match(/phụ lục\s*(\d+)/i)[1];
      push(b, '(Chi tiết theo Phụ lục ' + soPL + ' đính kèm)');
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
  var bl0 = splitBlocks(xml.slice(bs, be), ['w:p', 'w:tbl', 'w:sectPr']);
  // mẫu 12/2026 (ngoặc vuông, ba trường hợp mục II): điền riêng (dien1212)
  if (la1212(bl0)) return dien1212(xml, S);
  var bl = chuanHoaMau(bl0, S);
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
    [/^\s*3\. Địa điểm:\s*$|^- Địa điểm xây dựng:\s*$/, cham(diaDiemNay(S.G('dia_diem')))],
    [/^\s*10\. Nội dung khác( \(nếu có\))?:\s*$/, S.noiDungKhac()],
    [/^\s*5\. Nội dung và quy mô đầu tư:\s*$/, cham(S.G('noi_dung_quy_mo'))],
    [/^\s*6\. Chủ đầu tư:\s*$|^- Chủ đầu tư:\s*$/, cham(S.G('chu_dau_tu'))],
    [/^\s*7\. Nguồn vốn đầu tư:\s*$/, cham(S.nguonVonText)],
    [/^\s*8\. Nhóm dự án:\s*$/, cham(S.G('nhom_du_an'))],
    [/^\s*9\. Thời hạn thực hiện dự án:\s*$/, cham(S.G('thoi_gian_thuc_hien'))],
    [/^- Khởi công:\s*$/, cham(ngayVN(S.G('khoi_cong')))],
    [/^- Hoàn thành đưa vào sử dụng:\s*$/, cham(ngayVN(S.G('hoan_thanh')))],
    [/^- Thời gian khởi công – hoàn thành:\s*$/, 'khởi công ngày ' + ngayVN(has(S.da.khoi_cong) ? fmtDate(S.da.khoi_cong) : '[CẦN BỔ SUNG: khoi_cong]') + ', hoàn thành ngày ' + ngayVN(has(S.da.ngay_hoan_thanh) ? fmtDate(S.da.ngay_hoan_thanh) : has(S.da.hoan_thanh) ? fmtDate(S.da.hoan_thanh) : '[CẦN BỔ SUNG: ngày hoàn thành đưa vào sử dụng]') + '.'],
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
    var mCT = tt.match(/^(.+?) đã thẩm tra báo cáo/); if (mCT && !S.chuThe) S.chuThe = mCT[1];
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
      dsN.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thanh toán chi phí ' + tenKhoanNo(c.ten) + (c.don_vi ? lienTu(c.don_vi) + c.don_vi : '') + ' với số tiền: ' + gtTien(c.so) + '.', { noBold: true }) }); });
      out.push({ t: 'w:p', x: setPText(x, '+ Tổng nợ phải thu: ' + gtTien(S.no_thu) + (dsT.length ? ';' : '.'), { noBold: true }) });
      dsT.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thu hồi chi phí ' + tenKhoanNo(c.ten) + (c.don_vi ? ' của ' + c.don_vi : '') + ' với số tiền: ' + gtTien(-c.so) + '.', { noBold: true }) }); });
      boQD = /^(- Tổng nợ phải (thu|trả):|Các khoản phải thu, phải trả của từng đơn vị)/; return;
    }
    if (S.kieuMoi && /^1\.2\. Các khoản công nợ tính đến ngày/.test(tt)) { out.push({ t: 'w:p', x: setPText(x, '1.2. Tổng các khoản công nợ còn phải thanh toán: ' + gtTien(Math.abs(S.cn)) + ', bao gồm:') }); return; }
    if (S.kieuMoi && /^- Tổng nợ phải (thu|trả):/.test(tt) && !/^III/.test(phan)) { out.push({ t: 'w:p', x: setPText(x, '+ Tổng nợ phải ' + (/phải thu/.test(tt) ? 'thu: ' + gtTien(S.no_thu) : 'trả: ' + gtTien(S.no_tra)) + ';') }); return; }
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
    if (phan === 'III' && sec === '7' && /^7\.\s/.test(tt) && !has(S.da.ket_luan_thanh_tra)) { bo7 = true; out.push({ t: 'w:p', x: setPTwo(x, t.replace(/Kết luật|kết luật/g, function (m) { return m.charAt(0) === 'K' ? 'Kết luận' : 'kết luận'; }).replace(/\s*$/, ' '), S.kieuMoi ? (S.coKT ? 'Dự án không có thanh tra, kiểm tra, Kiểm toán nhà nước.' : 'Dự án không có thanh tra, kiểm tra, kiểm toán.') : 'Không có.') }); return; }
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
      dsTra.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thanh toán chi phí ' + tenKhoanNo(c.ten) + (c.don_vi ? lienTu(c.don_vi) + c.don_vi : '') + ' với số tiền: ' + fmt(c.so) + ' đồng.', { noBold: true }) }); });
      return;
    }
    if (/^\* Thu hồi chi phí …/.test(tt)) {
      if (S.no_thu <= 0) return;
      var dsThu = S.congNo.filter(function (c) { return c.so < 0; });
      if (!dsThu.length) { out.push({ t: 'w:p', x: setPText(x, '* [ĐIỀN TAY: đơn vị, nội dung, số tiền thu hồi theo Mẫu số 07/QTDA (Thông tư 73/2026/TT-BTC)]', { noBold: true }) }); return; }
      dsThu.forEach(function (c) { out.push({ t: 'w:p', x: setPText(x, '* Thu hồi chi phí ' + tenKhoanNo(c.ten) + (c.don_vi ? ' của ' + c.don_vi : '') + ' với số tiền: ' + fmt(-c.so) + ' đồng.', { noBold: true }) }); });
      return;
    }
    // Mục 6.1 mẫu mới: "+ Tổng nợ phải trả: X đồng;" rồi từng khoản "* Thanh toán chi phí … của/cho [đơn vị] với số tiền: … đồng.", sau đó "+ Tổng nợ phải thu" (lối báo cáo đã ban hành, chốt 10/12/2026)
    if (S.kieuMoi && phan === 'III' && sec === '6.1' && /^\+ Tổng nợ phải (trả|thu):/.test(tt)) {
      var traN = /phải trả/.test(tt), ds6 = S.congNo.filter(function (c) { return traN ? c.so > 0 : c.so < 0; }), v6 = traN ? S.no_tra : S.no_thu;
      out.push({ t: 'w:p', x: setPText(x, (traN ? '+ Tổng nợ phải trả: ' : '+ Tổng nợ phải thu: ') + gtTien(v6) + (traN || ds6.length ? ';' : '.')) });
      ds6.forEach(function (c, i6) { out.push({ t: 'w:p', x: setPText(x, (traN ? '* Thanh toán chi phí ' : '* Thu hồi chi phí ') + tenKhoanNo(c.ten) + (c.don_vi ? (traN ? lienTu(c.don_vi) : ' của ') + c.don_vi : ' [CẦN BỔ SUNG: đơn vị]') + ' với số tiền: ' + gtTien(Math.abs(c.so)) + '.', { noBold: true }) }); });
      if (v6 > 0 && !ds6.length) out.push({ t: 'w:p', x: setPText(x, '* [ĐIỀN TAY: chi tiết từng khoản nợ phải ' + (traN ? 'trả' : 'thu') + ' theo Mẫu số 07/QTDA (Thông tư 73/2026/TT-BTC)]', { noBold: true }) });
      return;
    }
    // Mục 8 mẫu mới: câu mở đầu; trách nhiệm từng cấp tách ba dòng "+"
    if (S.kieuMoi && phan === 'III' && /^8\.\s/.test(tt)) { out.push(b); out.push({ t: 'w:p', x: setPText(x, 'Trên cơ sở hồ sơ Báo cáo quyết toán vốn đầu tư dự án ' + S.G('ten_du_an') + ' của ' + S.G('chu_dau_tu') + '; kết quả thẩm tra quyết toán vốn đầu tư dự án nêu trên; ' + (S.chuThe || 'Phòng Quản lý Đầu tư công') + ' có ý kiến nhận xét, kiến nghị như sau:', { noBold: true }) }); return; }
    if (S.kieuMoi && phan === 'III' && /^8/.test(sec) && /^- Về trách nhiệm của từng cấp/.test(tt)) { out.push({ t: 'w:p', x: setPText(x, '- Về trách nhiệm của từng cấp đối với công tác quản lý vốn đầu tư:') }); S.trachNhiem().forEach(function (dong) { out.push({ t: 'w:p', x: setPText(x, dong, { noBold: true }) }); }); return; }
    if (phan === 'III' && /^8/.test(sec) && mauSTC && /^- Việc chấp hành quy định về quản lý đầu tư công/.test(tt) && !S._co81) { S._co81 = true; out.push({ t: 'w:p', x: setPText(x, '8.1. Nhận xét', { bold: true }) }); }
    if (phan === 'III' && /^8/.test(sec) && /^- Giá trị quyết toán[^:]*đề nghị phê duyệt/.test(tt)) {
      if (mauSTC) {
        out.push({ t: 'w:p', x: setPText(x, '8.2. Kiến nghị', { bold: true }) });
        out.push({ t: 'w:p', x: setPText(x, '- Chủ đầu tư: Có trách nhiệm trong việc quản lý bàn giao dự án cho ' + (has(S.da.don_vi_tiep_nhan) ? String(S.da.don_vi_tiep_nhan).trim() : '[CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]') + ', tuân thủ đúng các cam kết hợp đồng và quy định về quản lý tài chính; chịu trách nhiệm hoàn toàn về tính chính xác của khối lượng và giá trị đề nghị quyết toán.', { noBold: true }) });
      }
      if (S.kienNghi.length && !S.kieuMoi) {
        out.push({ t: 'w:p', x: setPText(x, '- Đề nghị chủ đầu tư:', { noBold: mauSTC }) });
        S.kienNghi.forEach(function (k) { out.push({ t: 'w:p', x: setPText(x, '+ ' + k + ' [CẦN KIỂM TRA]', { noBold: true }) }); });
      }
      if (mauSTC) return;
    }
    if (mauSTC && /kính trình Lãnh đạo Sở Tài chính/i.test(tt)) { out.push({ t: 'w:p', x: setPText(x, 'Kính trình lãnh đạo Sở Tài chính ' + (S.capUB ? 'xem xét, trình UBND tỉnh phê duyệt' : 'phê duyệt') + ' quyết toán công trình ' + S.G('ten_du_an') + ', với giá trị quyết toán là ' + gtTien(S.tTT) + './.') }); return; }
    if (S.kieuMoi && /kính trình/.test(tt) && /quyết toán vốn đầu tư dự án( hoàn thành)?\s*\.\/\.\s*$/.test(tt)) { out.push({ t: 'w:p', x: setPText(x, tt.replace(/\s*\.\/\.\s*$/, ' ' + S.G('ten_du_an') + './.')) }); return; }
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
    if (/^Căn cứ Nghị quyết \(Quyết định\) phê duyệt chủ trương đầu tư;?$/.test(tt)) { if (!has(S.da.qd_chu_truong)) { out.push({ t: 'w:p', x: setPText(x, tt.replace(/;?$/, ' [CẦN BỔ SUNG: qd_chu_truong];')) }); return; } moi = 'Căn cứ ' + S.chuTruong + ';'; }
    if (/^Căn cứ các Quyết định (về việc )?phê duyệt, điều chỉnh dự án;?$/.test(tt)) { if (!has(S.da.qd_phe_duyet_du_an)) { out.push({ t: 'w:p', x: setPText(x, tt.replace(/;?$/, ' [CẦN BỔ SUNG: qd_phe_duyet_du_an];')) }); return; } moi = 'Căn cứ ' + S.qdDA + ';'; }
    if (/^Căn cứ Kết lu[ậa][tn] Thanh tra/i.test(tt)) { if (!has(S.da.ket_luan_thanh_tra)) return; moi = 'Căn cứ ' + S.da.ket_luan_thanh_tra + ';'; }
    if (!has(S.da.to_trinh)) moi = moi.replace(/(Tờ trình số\s*[…\/]+\.?\s*ngày\s*[…\/\d]+\.?\s*của\s*(?:…+\.?|[^;…]+(?=;)))/, '$1 [CẦN BỔ SUNG: to_trinh]');
    if (has(S.da.to_trinh)) moi = moi.replace(/Tờ trình số\s*[…\/]+\.?\s*ngày\s*[…\/\d]+\.?\s*của\s*(?:…+\.?|[^;…]+(?=;))/, 'Tờ trình số ' + String(S.da.to_trinh).replace(/^\s*(Tờ trình\s*)?(số\s*)?/i, ''));
    if (S.kieuMoi && /^Căn cứ hồ sơ Báo cáo quyết toán/.test(tt) && /Tờ trình/.test(moi) && !/Sở Tài chính nhận/.test(moi)) moi = moi.replace(/;\s*$/, '') + ' (Sở Tài chính nhận tờ trình ngày ' + (has(S.da.ngay_nop_ho_so) ? ngayVN(fmtDate(S.da.ngay_nop_ho_so)) : '…/…/' + NAM) + ');';
    if (/VD:/.test(moi)) {
      moi = moi.replace(/\s*\(VD:[\s\S]*?\)\.?|\s*VD:[\s\S]*$/, ' ' + S.nhanXet8(tt));
    }
    if (/^\* Nhận xét: Cán bộ thẩm tra tự nhận xét\.?$/.test(tt)) { out.push({ t: 'w:p', x: setPText(x, '* Nhận xét:') }); S.nhanXetKhoan(catSec[sec]).forEach(function (dong) { out.push({ t: 'w:p', x: setPText(x, (/^\+ /.test(dong) ? '' : '- ') + dong, { noBold: true }) }); }); return; }
    // Chỗ trống tiền: "…… đồng" / "........ đồng"
    var mm = moi.match(/^([\s\S]*?)((?:…|\.{2,})[….]*)\s*đồng/);
    if (mm && !/^\s*\* (Thanh toán|Thu hồi)/.test(moi)) {
      var v = giaTri(mm[1]);
      if (/tồn đọng/.test(mm[1])) { var vt6 = S.vatTuChu(); moi = moi.replace(/\s*(?:…|\.{2,})[….]*\s*đồng([.;]?)/, function (m0, c1) { return ' ' + vt6 + (c1 || '.'); }); }
      else if (v === null && /quy đổi/.test(mm[1])) { moi = moi.replace(/\s*(?:…|\.{2,})[….]*\s*đồng[.;]?/, ' Không có.'); }
      else if (v !== undefined && v !== null) {
        var them = fmt(v) + ' đồng';
        if (/đề nghị phê duyệt/.test(mm[1])) them += ' (Bằng chữ: ' + bangChu(v) + ')';
        moi = moi.replace(/(:?)(?:…|\.{2,})[….]*\s*đồng/, function (m0, c0) { return (c0 ? c0 + ' ' : '') + them; });
        moi = moi.replace(/:\s*\t[\s\t]*/, ': ').replace(/:[ \u00a0]{2,}/, ': ');
        if (!S.kieuMoi && /^\+ Tổng nợ phải (trả|thu):/.test(moi.trim()) && v === 0) moi = moi.replace(/;\s*$/, '.');
      }
    } else if (/^\s*1\.1\.\s+Được phép tất toán[^:]*:\s*$/.test(t)) {
      moi = t.replace(/\s*$/, ' ') + fmt(S.tTT) + ' đồng, chi tiết:';
    }
    moi = moi.replace(/Kết luật/g, 'Kết luận').replace(/kết luật/g, 'kết luận');
    // ngày chờ điền "…/…/20…" ghi sẵn năm hiện hành (người dùng chốt 10/12/2026)
    if (/…\/…\/20…/.test(moi)) {
      if (moi === t) { var x3 = thayTrongRun(x, function (z) { return z.replace(/…\/…\/20…+/g, '…/…/' + NAM); }); if (!/…\/…\/20…/.test(pText(x3))) { out.push({ t: 'w:p', x: x3 }); return; } }
      moi = moi.replace(/…\/…\/20…+/g, '…/…/' + NAM);
    }
    // tiêu đề mục điền thêm "Không có.": phần tiêu đề giữ đậm, "Không có." chữ thường
    if (moi !== t && phan === 'III' && /\sKhông có\.$/.test(moi) && !/Không có\.\s*$/.test(t)) { out.push({ t: 'w:p', x: setPTwo(x, moi.slice(0, -'Không có.'.length), 'Không có.') }); return; }
    if (moi !== t) out.push({ t: 'w:p', x: setPText(x, moi) }); else out.push(b);
  });
  return xml.slice(0, bs) + joinBlocks(out) + xml.slice(be);
}
// ---- Mẫu Word 12/2026 của Phòng (chỗ chờ điền trong ngoặc vuông, chữ đỏ; ba trường hợp mục II): điền từng đoạn theo lối báo cáo,
// quyết định đã ban hành (người dùng chốt 12/12/2026, E1–E6): tìm đoạn theo phần đầu đoạn, viết lại cả đoạn, bỏ ngoặc vuông và câu
// hướng dẫn; bảng điền theo tiêu đề cột, ô không có số ghi "-"; thiếu dữ kiện ghi [CẦN BỔ SUNG: …]; để trống ngày, số văn bản, người ký
function la1212(bl) { return bl.some(function (b) { return b.t === 'w:p' && /^\[Trường hợp \d|^Căn cứ \[(Nghị quyết|Kết luận)|^Xét Tờ trình số \[/.test(pText(b.x).trim()); }); }
function dien1212(xml, S) {
  var bs = xml.indexOf('<w:body>') + 8, be = xml.lastIndexOf('</w:body>');
  var bl = splitBlocks(xml.slice(bs, be), ['w:p', 'w:tbl', 'w:sectPr']);
  S.kieu1212 = true;
  var H = S._h, da = S.da, KT = ' [CẦN KIỂM TRA]';
  var bo = function (s) { return String(s).trim().replace(/[.;]\s*$/, ''); };
  var ten = bo(S.G('ten_du_an')), cdt = bo(S.G('chu_dau_tu'));
  var dvTN = has(da.don_vi_tiep_nhan) ? bo(da.don_vi_tiep_nhan) : '';
  var DV = dvTN || '[CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]';
  var dvNay = (DV.match(/\(nay là ([^)]+)\)/) || [])[1] || DV;
  var gt = function (v) { return fmt(v) + ' đồng'; };
  var ngay = function (v) { return has(v) ? ngayVN(fmtDate(String(v).trim())) : ''; };
  var hoa = function (s) { s = String(s); return s.charAt(0).toUpperCase() + s.slice(1); };
  var thuong = function (s) { s = String(s); return /^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
  // tờ trình đề nghị quyết toán của chủ đầu tư: công nợ tính đến ngày tờ trình (E5)
  var tt0 = has(da.to_trinh) ? bo(String(da.to_trinh).replace(/^\s*(Tờ trình\s*)?(số\s*)?/i, '')) : '';
  var mTT = tt0.match(/ngày\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  var toTrinh = tt0 ? tt0.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, function (z) { return ngayVN(z); }) + (/\scủa\s/.test(tt0) ? '' : ' của ' + cdt) : '[CẦN BỔ SUNG: số, ngày tờ trình đề nghị quyết toán] của ' + cdt;
  var ngayNo = mTT ? (mTT[1].length < 2 ? '0' : '') + mTT[1] + ' tháng ' + (+mTT[2]) + ' năm ' + mTT[3] : '… tháng … năm ' + NAM + ' [CẦN BỔ SUNG: ngày tờ trình đề nghị quyết toán]';
  var capNS = { tinh: 'tỉnh', huyen: 'huyện', xa: 'xã' }[String(da.cap_quan_ly || '').toLowerCase()] || 'tỉnh';
  var laAB = bl.some(function (b) { return b.t === 'w:p' && /2135\/QĐ-UBND|Tổ thẩm tra quyết toán/.test(pText(b.x)); });
  // số tiền theo nhãn đứng trước chỗ chờ điền; mục I theo cơ cấu tổng mức đầu tư (cột TMĐT Mẫu 04/QTDA, thiếu thì dự toán)
  var tm = function (c) { return num(S.K[c].tmdt_vnd) ? num(S.K[c].tmdt_vnd) : num(S.K[c].approved_budget_vnd); };
  var tsV = S.ts === null ? S.tTT : S.ts;
  var MAP = [
    [/bất khả kháng/, S.ckt_bkk || 0], [/không tạo nên tài sản/, S.ckt_ktts || 0], [/không tính vào giá trị tài sản/, S.ckt || 0],
    [/quy đổi/, null], [/tồn đọng/, S.vat_tu || null], [/tài sản hình thành|giá trị thực tế/, tsV],
    [/tất toán/, S.tTT], [/nợ phải trả/, S.no_tra], [/nợ phải thu/, S.no_thu], [/công nợ còn phải thanh toán/, Math.abs(S.no_tra - S.no_thu)],
    [/giá trị quyết toán sau thẩm tra/, S.tTT], [/đã thanh toán, tạm ứng/, S.tPaid], [/đề nghị phê duyệt|tổng giá trị quyết toán/, S.tTT],
    [/bồi thường/, tm('BT')], [/chi phí xây dựng/, tm('XD')], [/chi phí thiết bị/, tm('TB')], [/quản lý dự án/, tm('QLDA')],
    [/tư vấn/, tm('TV')], [/chi phí khác/, tm('KHAC')], [/dự phòng/, tm('DP')], [/tổng mức đầu tư/, S.tmdtI]
  ];
  var giaTri = function (lab) { var l = lab.toLowerCase(); for (var i = 0; i < MAP.length; i++) if (MAP[i][0].test(l)) return MAP[i][1]; return undefined; };
  var dienTien = function (t) {
    var dau = 0;
    return t.replace(/\[[….\s]*đồng(?:\s*\(hoặc:\s*([^)]*)\))?\]/g, function (m0, hoac, off) {
      var lab = t.slice(dau, off); dau = off + m0.length;
      if (/tồn đọng/.test(lab.toLowerCase())) return S.vatTuChu();
      var v = giaTri(lab);
      if ((v === null || v === 0) && /Không có/.test(hoac || '')) return 'Không có';
      if (v === null || v === undefined) return '[CẦN BỔ SUNG: số tiền]';
      return gt(v);
    });
  };
  var thayChung = function (t) {
    t = t.replace(/Tờ trình số \[[^\]]*\] ngày \[[^\]]*\] của \[Tên Chủ đầu tư\]/g, 'Tờ trình số ' + toTrinh);
    t = t.replace(/công nợ tính đến ngày \[… tháng … năm 20…\]/g, 'công nợ tính đến ngày ' + ngayNo);
    t = t.replace(/\[Tên dự án\]/g, ten).replace(/\[Tên Chủ đầu tư\]/g, cdt).replace(/\[Đơn vị tiếp nhận (sử dụng|tài sản)\]/g, DV);
    t = dienTien(t);
    t = t.replace(/\s*\[\([^\]]*nếu có\)?\]/g, '');
    if (S._bcHC && /Báo cáo kết quả thẩm tra/.test(t)) {
      if (S._bcHC.so) t = t.replace(/\[…\/BC-TTT\]/g, S._bcHC.so);
      if (S._bcHC.ngay) t = t.replace(/(Báo cáo kết quả thẩm tra[^\[]*?ngày )\[…\/…\/20…\]/, '$1' + S._bcHC.ngay);
    }
    t = t.replace(/\[…\/BC-TTT\]/g, '…/BC-TTT').replace(/\[…\/…\/20…\]/g, '…/…/' + NAM).replace(/\[… tháng … năm 20…\]/g, '… tháng … năm ' + NAM);
    return t.replace(/\[([^\]]+)\]/g, function (m0, a) { return /^(CẦN |ĐIỀN TAY)/.test(a) ? m0 : '[CẦN BỔ SUNG: ' + a + ']'; });
  };
  // ghi lại cả đoạn; nhãn đầu đoạn in đậm (vd "* Nhận xét:", "Điều 4.") giữ đậm, phần sau chữ thường
  var ghi = function (x, text) {
    var rs = runs(x).filter(function (r) { return /<w:t[\s>]/.test(r); }), t0 = rs.length ? pText(rs[0]) : '';
    if (rs.length > 1 && t0.trim() && text.indexOf(t0) === 0 && text.length > t0.length && batTat(rPrOf(rs[0]), 'b')) return setPTwo(x, t0, text.slice(t0.length));
    return setPText(x, text);
  };
  var out = [];
  // ghi lại từng đoạn đã soạn (khóa = phần đầu đoạn mẫu + thứ tự) để đưa vào sheet Thong_Tin_Chung của phụ lục (luồng xuất 3 bước, chốt 17/12/2026)
  S._doan = []; var demNeo = {};
  var luuDoan = function (x, text) { var m = pText(x).replace(/\s+/g, ' ').trim(), n = m.slice(0, 50); demNeo[n] = (demNeo[n] || 0) + 1; S._doan.push({ khoa: n + '#' + demNeo[n], mau: m, text: text }); return n + '#' + demNeo[n]; };
  // WF-C2 (che_do bao_cao): đoạn lấy theo cột E sheet Thong_Tin_Chung của phụ lục hoàn chỉnh (S._thay); ô trống = bỏ đoạn; không có khóa = giữ chữ hệ thống, gắn [CẦN KIỂM TRA]
  var theoPL = function (k, text) {
    if (!S._thay) return text;
    if (Object.prototype.hasOwnProperty.call(S._thay, k)) { S._thayDung[k] = 1; return String(S._thay[k]); }
    S._thayThieu.push(k); return text + ' [CẦN KIỂM TRA: đoạn không có trong sheet Thong_Tin_Chung của phụ lục hoàn chỉnh]';
  };
  var P = function (x, text) { text = theoPL(luuDoan(x, text), text); if (S._thay && !String(text).trim()) return; out.push({ t: 'w:p', x: ghi(x, text) }); };
  var PN = function (x, text) { text = theoPL(luuDoan(x, text), text); if (S._thay && !String(text).trim()) return; out.push({ t: 'w:p', x: setPText(x, text, { noBold: true }) }); };
  // ---- nội dung từng đoạn ----
  var ctVB = (function () {
    if (!has(da.qd_chu_truong)) return '[CẦN BỔ SUNG: văn bản quyết định chủ trương đầu tư]';
    var c = S.chuTruong, so = (c.match(/^((?:Nghị quyết|Quyết định|Văn bản)\s+số\s+[^\s,;]+)/i) || [])[1] || '';
    if (!so) return c;
    var ng = (c.match(/ngày\s+(\d{1,2}\/\d{1,2}\/\d{4})/) || [])[1] || '', cq = (c.match(/\scủa\s+(.+?)(?=\s+(?:về|phê duyệt|quyết định|v\/v)\s|$)/i) || [])[1] || '';
    var v = S.timVB(so.replace(/^\S+(\s+\S+)?\s+số\s+/i, ''));
    if (!ng && v) ng = S.ngayVB(v);
    if (!cq && v) cq = chuThuong(String(v.co_quan || ''));
    return so + (ng ? ' ngày ' + ngayVN(ng) : '') + (cq ? ' của ' + cq.replace(/^HĐND\b/, 'Hội đồng nhân dân') : '');
  })();
  var tenDA = S.laBCKTKT ? 'Báo cáo kinh tế - kỹ thuật' : 'dự án';
  var vbT = function (v) { return H.tenLoai(v) + ' ' + H.soNgay(v); };
  var cqT = function (v) { var c = H.ganCQ(v.co_quan).replace(/^HĐND\b/, 'Hội đồng nhân dân'); return c || '[CẦN BỔ SUNG: cơ quan ban hành]'; };
  var dcDA = H.dsLoai(/^dieu_chinh_du_an$/);
  var nx12 = {
    vb: function () {
      var p = [];
      H.dsLoai(/^chu_truong$/).forEach(function (v) { p.push('chủ trương đầu tư dự án được ' + cqT(v) + ' quyết định tại ' + vbT(v)); });
      if (!p.length && has(da.qd_chu_truong)) p.push('chủ trương đầu tư dự án được quyết định tại ' + ctVB);
      var d1 = H.dsLoai(/^phe_duyet_du_an$/);
      d1.forEach(function (v) { p.push(tenDA + ' được ' + cqT(v) + ' phê duyệt tại ' + vbT(v)); });
      if (!d1.length && S.qdDAinfo) p.push(tenDA + ' được ' + (S.qdDAinfo.cq || '[CẦN BỔ SUNG: cơ quan ban hành]') + ' phê duyệt tại ' + S.qdDAngan.replace(/ của .*$/, ''));
      dcDA.forEach(function (v) { p.push('điều chỉnh ' + tenDA + ' được ' + cqT(v) + ' phê duyệt tại ' + vbT(v)); });
      H.dsLoai(/^ke_hoach_lcnt$/).forEach(function (v) { var ty = String(v.trich_yeu || ''), gd = /chuẩn bị đầu tư/i.test(ty) ? ' giai đoạn chuẩn bị đầu tư' : /thực hiện dự án/i.test(ty) ? ' giai đoạn thực hiện dự án' : ''; p.push('Kế hoạch lựa chọn nhà thầu' + gd + ' được ' + cqT(v) + ' phê duyệt tại ' + vbT(v)); });
      return (p.length ? p.join('; ') + '. ' : '[CẦN BỔ SUNG: văn bản chủ trương đầu tư, phê duyệt dự án, kế hoạch lựa chọn nhà thầu]. ') + 'Các văn bản được ban hành đúng thẩm quyền theo quy định.' + (H.anCo(/NHOM [1-4]\b|CHU TRUONG|TO TRINH|THAM DINH/) ? H.XEM_PH : '');
    },
    dtc: function () {
      if (S.vuotTMDT > 0) return S.nx12('trình tự đầu tư công');
      return 'dự án thực hiện đúng quy định theo trình tự lập, thẩm định, quyết định chủ trương đầu tư, giao nhiệm vụ chủ đầu tư, phê duyệt ' + tenDA + (dcDA.length || has(da.qd_dieu_chinh_du_an) ? ', điều chỉnh ' + tenDA : '') + ', lựa chọn nhà thầu, thi công, nghiệm thu hoàn thành đưa vào sử dụng theo quy định của Luật Đầu tư công, Luật Xây dựng.' + (has(H.hoanThanh) ? '' : ' [CẦN KIỂM TRA: hồ sơ chưa có biên bản nghiệm thu hoàn thành đưa vào sử dụng]');
    },
    dt: function () {
      var ds = []; S.goiDS.forEach(function (g) { var n = S.tenGoiThuong(g).replace(/^gói thầu\s*([A-Z]{1,4}\d+[A-Z]?:\s*)?/, ''); if (ds.indexOf(n) < 0) ds.push(n); });
      return 'Dự án có ' + (ds.length ? (ds.length < 10 ? '0' : '') + ds.length + ' gói thầu (' + ds.join('; ') + ')' : '[CẦN BỔ SUNG: các gói thầu]') + ' được lựa chọn nhà thầu phù hợp kế hoạch lựa chọn nhà thầu được duyệt' + (H.anCo(/KHLCNT/) ? ' [CẦN KIỂM TRA: có gói thầu chưa thấy trong kế hoạch lựa chọn nhà thầu, xem sheet Phát hiện (nội bộ) của phụ lục]' : '') + '. Giá trị hợp đồng sau điều chỉnh của các gói thầu không vượt giá gói thầu, dự toán được duyệt.';
    },
    hd: function () {
      var r = String(S.nx12('về hợp đồng') || '').replace(/^Các hợp đồng kinh tế[^.]*\.\s*/, '');
      return 'các hợp đồng được ký kết trên cơ sở quyết định phê duyệt kết quả lựa chọn nhà thầu, có đầy đủ nội dung chủ yếu theo quy định.' + (r ? ' ' + r : '');
    }
  };
  var nx23 = function () {
    var vn = S.vn, giao = vn.reduce(function (a, v) { return a + num(v.von_bo_tri_vnd); }, 0), tn = vn.reduce(function (a, v) { return a + num(v.von_thanh_toan_vnd); }, 0);
    var giaiNgan = has(da.da_giai_ngan_vnd) ? num(da.da_giai_ngan_vnd) : (vn.length ? tn : null);
    var theoNam = function (f) { var ds = vn.filter(function (v) { return has(v[f]); }).map(function (v) { return 'năm ' + String(v.nam).replace(/^Năm\s*/i, '') + ': ' + gt(v[f]); }); return ds.length > 1 ? ' (' + ds.join('; ') + ')' : ''; };
    var tu = has(da.tam_ung_vnd) ? num(da.tam_ung_vnd) : null;
    var nguon = S.nv.length ? S.nv.map(function (v) { return thuong(bo(v.nguon_von)); }).join(', ') : '[CẦN BỔ SUNG: nguồn vốn]';
    var qdSo = S.qdDAinfo ? 'Quyết định số ' + S.qdDAinfo.so + (S.qdDAinfo.ngay ? ' ngày ' + ngayVN(S.qdDAinfo.ngay) : '') : '[CẦN BỔ SUNG: quyết định phê duyệt dự án]';
    var vcc = S.vuotCoCau(), o = [];
    o.push('- Cơ cấu vốn đầu tư thực hiện: dự án được đầu tư bằng nguồn ' + nguon + ', phù hợp nguồn vốn được xác định tại ' + qdSo + '. Giá trị quyết toán sau thẩm tra ' + gt(S.tTT) + ', ' + (S.tTT <= S.tmdtI ? 'không vượt tổng mức đầu tư được duyệt (' + gt(S.tmdtI) + ')' : 'vượt tổng mức đầu tư được duyệt (' + gt(S.tmdtI) + ')' + KT) + (vcc.length ? '; cơ cấu vốn đầu tư thực hiện có khoản mục cao hơn cơ cấu tổng mức đầu tư được duyệt (' + vcc.join('; ') + ')' + KT : '') + '.');
    var khop = giaiNgan !== null && vn.length && tn === giaiNgan;
    o.push('- Theo Mẫu số 03/QTDA, chủ đầu tư đã đối chiếu số liệu với Kho bạc Nhà nước khu vực XIV: lũy kế số vốn được giao là ' + (vn.length ? gt(giao) + theoNam('von_bo_tri_vnd') : '[CẦN BỔ SUNG: Mẫu số 03/QTDA]') + '; số vốn đã giải ngân là ' + (giaiNgan === null ? '[CẦN BỔ SUNG: Mẫu số 03/QTDA]' : gt(giaiNgan) + theoNam('von_thanh_toan_vnd')) + ', ' + (tu === null ? 'số dư tạm ứng [CẦN BỔ SUNG]' : tu === 0 ? 'không còn số dư tạm ứng' : 'số dư tạm ứng chưa thu hồi ' + gt(tu) + KT) + '. ' + (khop ? 'Số liệu của chủ đầu tư và cơ quan thanh toán đã khớp đúng.' : vn.length && giaiNgan !== null ? 'Tổng số vốn giải ngân các năm (' + gt(tn) + ') chưa khớp số giải ngân lũy kế (' + gt(giaiNgan) + ').' + KT : 'Số liệu của chủ đầu tư và cơ quan thanh toán' + KT + '.'));
    if (has(da.qd_dieu_chinh_du_an)) o.push('- Dự án được điều chỉnh tại ' + H.veViec(H.tachQD(da.qd_dieu_chinh_du_an), true) + '.' + KT);
    else if (dcDA.length) o.push('- Dự án được điều chỉnh tại ' + dcDA.map(vbT).join('; ') + '.' + KT);
    else o.push('- Dự án không điều chỉnh tổng mức đầu tư, cơ cấu nguồn vốn và tiến độ thực hiện dự án.');
    var vuotKH = vn.filter(function (v) { return has(v.von_bo_tri_vnd) && num(v.von_thanh_toan_vnd) > num(v.von_bo_tri_vnd); });
    var c = S.tTT - S.tPaid;
    o.push('- Vốn đầu tư được sử dụng đúng mục đích trong phạm vi kế hoạch vốn được giao' + (vuotKH.length ? ' (' + vuotKH.map(function (v) { return 'năm ' + v.nam + ' thanh toán ' + gt(v.von_thanh_toan_vnd) + ', vượt vốn kế hoạch ' + gt(v.von_bo_tri_vnd); }).join('; ') + ')' + KT : '') + ', thanh toán qua Kho bạc Nhà nước theo quy định tại ' + S.ndThanhToan() + '. ' + (c > 0 ? 'Giá trị quyết toán sau thẩm tra lớn hơn số vốn đã giải ngân ' + gt(c) + '; chủ đầu tư có trách nhiệm đề xuất bố trí vốn để thanh toán số công nợ còn lại theo quy định.' : c < 0 ? 'Giá trị quyết toán sau thẩm tra nhỏ hơn số vốn đã giải ngân ' + gt(-c) + '; chủ đầu tư có trách nhiệm thu hồi số vốn đã thanh toán vượt giá trị quyết toán, nộp trả ngân sách nhà nước theo quy định.' : 'Giá trị quyết toán sau thẩm tra bằng số vốn đã giải ngân.'));
    if (giaiNgan !== null && giaiNgan !== S.tPaid) o.push('- Số đã thanh toán theo bảng chi phí (' + gt(S.tPaid) + ') khác số giải ngân theo Mẫu số 03/QTDA (' + gt(giaiNgan) + '), chênh lệch ' + gt(S.tPaid - giaiNgan) + '.' + KT);
    return o.concat(H.dongFl(H.theoMa(/^R05$/)));
  };
  var catSec = { '3.1': 'BT', '3.2': 'XD', '3.3': 'TB', '3.4': 'QLDA', '3.5': 'TV', '3.6': 'KHAC' };
  var nx3 = function (cat) {
    var k = S.K[cat];
    if (!num(k.approved_budget_vnd) && !num(k.tmdt_vnd) && !num(k.cdt_settlement_vnd) && !num(k.verified_settlement_vnd)) return ['Dự án không có ' + CAT_TEN[cat].toLowerCase() + ' trong tổng mức đầu tư được duyệt.'];
    return S.nhanXetKhoan(cat);
  };
  // chi phí khác (3.6): phí thẩm tra, phê duyệt quyết toán tính lại; các khoản chấp nhận kèm hợp đồng; các khoản không phát sinh
  var KH = S.K.KHAC, phiR = KH.rows.filter(function (r) { return H.LA_PHI.test(String(r.name || '')); })[0];
  var tenCP = function (r) { var n = H.tenThuong(r.name); return /^(lệ )?phí(\s|$)/.test(n) ? n : 'chi phí ' + n; };
  var nx36 = {
    dau: function () { var q = num(KH.cdt_settlement_vnd), v = num(KH.verified_settlement_vnd); if (!KH.co) return 'Dự án không có chi phí khác trong tổng mức đầu tư được duyệt.'; return v === q ? 'Giá trị thẩm tra bằng giá trị đề nghị quyết toán của chủ đầu tư, cụ thể:' : 'Giá trị thẩm tra ' + (v > q ? 'tăng ' : 'giảm ') + gt(Math.abs(v - q)) + ' so với giá trị đề nghị quyết toán của chủ đầu tư, cụ thể:'; },
    phi: function () {
      if (!phiR) return null;
      var p = S.tinhPhi(S.tCDT), de = num(phiR.cdt_settlement_vnd), tp = num(phiR.verified_settlement_vnd), tho = Math.floor(S.tCDT * p.tl / 100 / 1000) * 1000;
      return '- Chi phí thẩm tra, phê duyệt quyết toán: chủ đầu tư đề nghị ' + gt(de) + '. Qua thẩm tra, xác định lại theo điểm c khoản 1 Điều 20 Nghị định số 193/2026/NĐ-CP: giá trị quyết toán do chủ đầu tư đề nghị phê duyệt ' + gt(S.tCDT) + ', tỷ lệ ' + (p.noi ? 'nội suy' : 'định mức') + ' theo điểm a khoản 1 Điều 20 là ' + H.tlText(p.tl) + '%: ' + gt(S.tCDT) + ' x ' + H.tlText(p.tl) + '% = ' + gt(tho) + ' (làm tròn)' + (p.toiThieu ? ', thấp hơn mức tối thiểu nên áp dụng ' + gt(p.phi) : '') + (tp !== p.phi ? '; sau khi áp dụng hệ số điều chỉnh theo khoản 1 Điều 20 (điểm d, đ, e), giá trị thẩm tra là ' + gt(tp) + KT : '') + '. Giá trị thẩm tra ' + (tp === de ? 'bằng giá trị đề nghị.' : (tp > de ? 'tăng ' : 'giảm ') + gt(Math.abs(tp - de)) + ' so với đề nghị.');
    },
    nhan: function () {
      var v = num(KH.verified_settlement_vnd), dt = num(KH.approved_budget_vnd), o = [];
      var nhan = KH.rows.filter(function (r) { return r !== phiR && num(r.cdt_settlement_vnd) > 0 && num(r.verified_settlement_vnd) === num(r.cdt_settlement_vnd); });
      var mo = function (r) { var g = S.goiCuaDong(r)[0], hd = g ? H.hdCua(g) : ''; if (!hd) return ''; var ng = S.hdNgay(g), pl = S.phuLucHD(g); return ' (Hợp đồng số ' + hd + (ng ? ' ngày ' + ng : '') + (pl.length ? ' và ' + (pl.length > 1 ? 'các Phụ lục hợp đồng số ' : 'Phụ lục hợp đồng số ') + pl.map(function (q) { return q.so + (q.ngay ? ' ngày ' + q.ngay : ''); }).join(', ') : '') + ')'; };
      var tong = 'Tổng chi phí khác sau thẩm tra (' + gt(v) + ') ' + (dt ? (v <= dt ? 'không vượt dự toán chi phí khác (' + gt(dt) + ') và tổng mức đầu tư được duyệt' : 'vượt dự toán chi phí khác (' + gt(dt) + ') là ' + gt(v - dt) + KT) : 'không vượt tổng mức đầu tư được duyệt') + '.';
      o.push(nhan.length ? '- Các khoản chi phí khác được chấp nhận theo đề nghị của chủ đầu tư gồm: ' + nhan.map(function (r) { return tenCP(r) + ' ' + gt(r.verified_settlement_vnd) + mo(r); }).join('; ') + '. ' + tong : '- ' + tong);
      KH.rows.filter(function (r) { return r !== phiR && num(r.verified_settlement_vnd) !== num(r.cdt_settlement_vnd); }).forEach(function (r) {
        var a = num(r.verified_settlement_vnd), c = num(r.cdt_settlement_vnd), ly = String(r.variance_reason || '').trim();
        o.push('- ' + hoa(tenCP(r)) + ': chủ đầu tư đề nghị ' + gt(c) + ', giá trị thẩm tra ' + gt(a) + ', ' + (a > c ? 'tăng ' : 'giảm ') + gt(Math.abs(a - c)) + ', lý do: ' + (ly || '[CẦN BỔ SUNG]') + '.' + KT);
      });
      return o;
    },
    khong: function () {
      var ds = KH.rows.filter(function (r) { return r !== phiR && !num(r.cdt_settlement_vnd) && !num(r.verified_settlement_vnd); }).map(function (r) { return H.tenThuong(r.name); });
      return ds.length ? '- Các khoản chi phí khác còn lại trong dự toán (' + ds.join(', ') + ') không phát sinh, chủ đầu tư không đề nghị quyết toán.' : null;
    }
  };
  // công nợ từng khoản (E5): "* Thanh toán chi phí … cho … với số tiền: …", Sở Tài chính cuối
  var dsNo = function (tra) {
    var ds = S.congNo.filter(function (c) { return tra ? c.so > 0 : c.so < 0; }).map(function (c, i) { return { c: c, i: i }; });
    ds.sort(function (a, b) { return ((/Sở Tài chính/i.test(a.c.don_vi) ? 1 : 0) - (/Sở Tài chính/i.test(b.c.don_vi) ? 1 : 0)) || a.i - b.i; });
    var o = ds.map(function (e) { var c = e.c; return (tra ? '* Thanh toán chi phí ' : '* Thu hồi chi phí ') + tenKhoanNo(c.ten) + (tra ? ' cho ' : ' của ') + (c.don_vi || '[CẦN BỔ SUNG: đơn vị]') + ' với số tiền: ' + gt(Math.abs(c.so)) + '.'; });
    if ((tra ? S.no_tra : S.no_thu) > 0 && !o.length) o.push('* [ĐIỀN TAY: chi tiết từng khoản nợ phải ' + (tra ? 'trả' : 'thu') + ' theo Mẫu số 07/QTDA (Thông tư 73/2026/TT-BTC)]');
    return o;
  };
  // ---- bảng ----
  var KO_DT = /đấu thầu|HSYC|HSMT|HSĐX|HSDX|hồ sơ (yêu cầu|mời thầu)/i;
  var goiQL = S.goiDS.filter(function (g) { return /quản lý dự án/i.test(String(g.ten)) && !KO_DT.test(String(g.ten)); })[0];
  var soCot = function (tx) { var t = tblRows(tx).filter(function (r) { return r.t === 'w:tr'; })[0]; return t ? gridCells(t.x).filter(function (c) { return c.c0 !== undefined; }).length : 0; };
  var hauBang = function (tx) {
    var rows = tblRows(tx), trs = rows.filter(function (r) { return r.t === 'w:tr'; }); if (trs.length < 2) return tx;
    var hdr = gridCells(trs[0].x).filter(function (c) { return c.c0 !== undefined; });
    var nghia = hdr.map(function (h) { return { c0: h.c0, c1: h.c1, k: cotNghia(h.text) }; });
    if (nghia.filter(function (n) { return n.k; }).length < 1 || /THẨM TRA|TRƯỞNG|GIÁM ĐỐC/.test(hdr.map(function (h) { return h.text; }).join(' '))) return tx;
    return rows.map(function (r) {
      if (r.t !== 'w:tr' || r === trs[0]) return r.x;
      var open = r.x.match(/^<w:tr(?:\s[^>]*)?>/)[0], cs = gridCells(r.x.slice(open.length, r.x.length - 7));
      var laSo = function (c) { return c.c0 !== undefined && nghia.some(function (n) { return n.k && c.c0 >= n.c0 && c.c0 <= n.c1; }); };
      var so = cs.filter(laSo), lab = cs.filter(function (c) { return c.c0 !== undefined && !laSo(c); }).map(function (c) { return c.text || ''; }).join(' ').trim();
      if (!so.length || so.every(function (c) { return c.text === ''; })) return r.x;
      // dòng nguồn vốn con (NSTW, …) không có số: bỏ, giữ dòng cấp 1 (E2)
      if (/^[-+]\s/.test(lab) && so.every(function (c) { return c.text === '' || c.text === '-' || c.text === '0'; })) return '';
      var dam = nhanDam(r.x);
      return open + cs.map(function (c) { if (!laSo(c) || !(c.text === '' || c.text === '0')) return c.b.x; return setCell(c.b.x, '-', { right: true, bold: dam }); }).join('') + '</w:tr>';
    }).join('');
  };
  var kyTen = function (z) { return z.replace(/\[Họ và tên\]/g, '').replace(/\[Tên\]|\[Chuyên viên VPUB\]/g, '     '); };
  // ---- duyệt từng khối ----
  var phan = '', sec = '', truongHop = 0, chon = S.coKT ? 1 : (has(da.ket_luan_thanh_tra) ? 2 : 3), soBang = 0, bang32 = null;
  bl.forEach(function (b) {
    if (b.t === 'w:sectPr') { out.push(b); return; }
    if (b.t === 'w:tbl') {
      soBang++;
      var tx = b.x;
      if (soBang === 1) { out.push({ t: b.t, x: thayTrongRun(tx, function (z) { return z.replace(/…+\//g, '     /').replace(/^\s*…+\s*$/, '     ').replace(/^20\d?…$/, String(NAM)); }) }); return; }
      if (phan === 'II') {
        if (truongHop && truongHop !== chon) return;
        // bảng tổng hợp kết quả kiểm toán (mục II trường hợp 1): số kiểm toán theo báo cáo kiểm toán (WF-0), không lấy theo chủ đầu tư
        if (chon === 1 && S.ktKhoan && truongHop === 1) { out.push({ t: b.t, x: bangKT(tx, S) }); return; }
        out.push({ t: b.t, x: thayTrongRun(tx, function (z) { return z.replace(/\[…\]/g, '[ĐIỀN TAY]'); }) }); return;
      }
      if (sec === '2.3') {
        var nguonTen = S.nv.length ? S.nv.map(function (v) { return bo(v.nguon_von); }).join('; ') : '[CẦN BỔ SUNG: nguồn vốn]';
        tx = thayTrongRun(tx, function (z) { return z.replace(/^\[Nguồn vốn[^\]]*\]$/, nguonTen).replace(/\[20…\]/g, '20…'); });
      }
      if (sec === '3.2' && !bang32) bang32 = tx;
      // G2: có hợp đồng thuê tư vấn quản lý dự án thì bảng 3.4 thêm cột "Giá trúng thầu" như bảng 3.2
      if (sec === '3.4' && goiQL && bang32 && soCot(tx) < soCot(bang32)) tx = bang32;
      tx = hauBang(dienBang(tx, S, catSec[sec]));
      tx = thayTrongRun(tx, function (z) { return kyTen(z).replace(/ngân sách tỉnh\/huyện\/xã/g, 'ngân sách ' + capNS); });
      out.push({ t: b.t, x: tx }); return;
    }
    var x = b.x, t = pText(x), tt = t.trim(), m;
    var hm = tt.match(/^(\d+(?:\.\d+)*)\.?\s/), laMa = tt.match(/^([IVX]+)\.\s/);
    if (laMa) { phan = laMa[1]; sec = ''; truongHop = 0; }
    else if (hm && phan) sec = hm[1];
    else if (/^Bảng tổng hợp kết quả thẩm tra/.test(tt)) sec = 'TH';
    // mục II: giữ một trong ba trường hợp (E3)
    if (phan === 'II' && (m = tt.match(/^\[Trường hợp (\d)/))) { truongHop = +m[1]; return; }
    if (phan === 'II' && truongHop && truongHop !== chon) return;
    // mục II trường hợp 1, có báo cáo kiểm toán độc lập đã đọc chi tiết (người dùng chốt 16/12/2026): nêu thực tế theo báo cáo kiểm toán;
    // kết quả thẩm tra khác kết quả kiểm toán thì nêu "báo cáo kiểm toán chưa phù hợp" (Findings R16), chuyên viên nhận xét thêm
    if (phan === 'II' && chon === 1 && S.kt) {
      var K0 = S.kt, dsKT = function (a) { return (Array.isArray(a) ? a : []).map(function (s) { return bo(String(s)); }).filter(Boolean); };
      var bcKT = 'Báo cáo kiểm toán' + (has(K0.so) ? ' số ' + bo(K0.so) : '') + (has(K0.ngay) ? ' ngày ' + ngayVN(fmtDate(String(K0.ngay))) : '') + (has(K0.don_vi) ? ' của ' + thuongHoaTen(bo(K0.don_vi)) : '');
      if (/^a\) Kiểm tra tính pháp lý/.test(tt)) {
        var hdKT = K0.hop_dong_kiem_toan && has(K0.hop_dong_kiem_toan.so) ? 'Hợp đồng kiểm toán số ' + bo(K0.hop_dong_kiem_toan.so) + (has(K0.hop_dong_kiem_toan.ngay) ? ' ngày ' + ngayVN(fmtDate(String(K0.hop_dong_kiem_toan.ngay))) : '') : 'Hợp đồng kiểm toán [CẦN BỔ SUNG: số, ngày hợp đồng kiểm toán]';
        P(x, tt.replace(/\s*\[nêu cụ thể[^\]]*\]\.?\s*$/, ' ') + hdKT + ' giữa ' + cdt + ' và ' + (has(K0.don_vi) ? thuongHoaTen(bo(K0.don_vi)) : '[CẦN BỔ SUNG: đơn vị kiểm toán]') + '; ' + bcKT + '.');
        return;
      }
      if (/^b\) Đối chiếu nội dung báo cáo kiểm toán/.test(tt)) {
        out.push(b);
        var YK = { chap_nhan_toan_phan: 'chấp nhận toàn phần', ngoai_tru: 'ngoại trừ', trai_nguoc: 'trái ngược', tu_choi: 'từ chối đưa ra ý kiến' }[K0.y_kien];
        PN(x, '- Ý kiến kiểm toán' + (YK ? ' (' + YK + ')' : '') + ': ' + (has(K0.y_kien_nguyen_van) ? '"' + bo(K0.y_kien_nguyen_van) + '".' : '[CẦN BỔ SUNG: ý kiến kiểm toán].'));
        if (has(K0.nguyen_nhan_chenh)) PN(x, '- Nguyên nhân chênh lệch theo báo cáo kiểm toán: ' + thuong(bo(K0.nguyen_nhan_chenh)) + '.');
        if (has(S.ktTong)) PN(x, '- Giá trị quyết toán sau kiểm toán: ' + gt(S.ktTong) + '; giá trị chủ đầu tư đề nghị quyết toán trong hồ sơ trình Sở Tài chính: ' + gt(S.tCDT) + (S.tCDT === S.ktTong ? ' (bằng kết quả kiểm toán)' : ', chênh lệch so với kết quả kiểm toán ' + fmt(S.tCDT - S.ktTong) + ' đồng') + '; giá trị thẩm tra: ' + gt(S.tTT) + '.');
        if (S.fl16.length) { PN(x, '- Kết quả đối chiếu của cơ quan thẩm tra:'); H.dongFl(S.fl16).forEach(function (s) { PN(x, s); }); }
        else PN(x, '- Kết quả đối chiếu của cơ quan thẩm tra: kết quả thẩm tra phù hợp với kết quả kiểm toán; số liệu trong báo cáo kiểm toán khớp nhau.');
        return;
      }
      if (/^c\) Kiểm tra việc chấp hành các quy định/.test(tt)) {
        out.push(b);
        var cc = dsKT(K0.can_cu);
        PN(x, '- Căn cứ pháp lý về quản lý, thanh toán, quyết toán vốn đầu tư báo cáo kiểm toán viện dẫn: ' + (cc.length ? cc.map(function (s) { return /^\d/.test(s) ? (/NĐ-CP/.test(s) ? 'Nghị định số ' : /TT-/.test(s) ? 'Thông tư số ' : 'văn bản số ') + s : s; }).join('; ') + '.' + KT : 'báo cáo kiểm toán không nêu.' + KT));
        return;
      }
      if (/^d\) Xem xét những kiến nghị của kiểm toán/.test(tt)) {
        P(x, tt.replace(/\s*\[\(nếu có\)\]/, '').replace(/\s*\(nếu có\)/, ''));
        var kn = dsKT(K0.kien_nghi);
        if (kn.length) kn.forEach(function (s) { PN(x, '- ' + hoa(s) + '.'); });
        else PN(x, '- Báo cáo kiểm toán không nêu kiến nghị đối với chủ đầu tư.');
        return;
      }
    }
    if (/^Kết quả thẩm tra|^Về việc phê duyệt/.test(tt) && /\[Tên dự án\]/.test(t)) { out.push({ t: 'w:p', x: thayTrongRun(x, function (z) { return z.replace(/\[Tên dự án\]/g, ten); }) }); return; }
    // ---- căn cứ ----
    if (/^Căn cứ \[Nghị quyết số/.test(tt)) { P(x, 'Căn cứ ' + ctVB + ' về chủ trương đầu tư dự án ' + ten + ';'); return; }
    if (/^Căn cứ Quyết định số \[/.test(tt) && !/thông tin chính/.test(tt)) { P(x, 'Căn cứ ' + (S.qdDA || '[CẦN BỔ SUNG: quyết định phê duyệt dự án]') + ';'); return; }
    if (/^Căn cứ \[Kết luận/.test(tt)) { if (has(da.ket_luan_thanh_tra)) P(x, 'Căn cứ ' + bo(da.ket_luan_thanh_tra) + ';'); return; }
    if (/^Căn cứ hồ sơ Báo cáo quyết toán/.test(tt)) { P(x, 'Căn cứ hồ sơ Báo cáo quyết toán vốn đầu tư dự án ' + ten + ' kèm theo Tờ trình số ' + toTrinh + ';'); return; }
    // ---- mục I ----
    if (/^Căn cứ Quyết định số .*thông tin chính của dự án/.test(tt)) { P(x, 'Căn cứ ' + (S.qdDAngan || '[CẦN BỔ SUNG: quyết định phê duyệt dự án]') + ' về việc phê duyệt ' + (S.laBCKTKT ? 'Báo cáo kinh tế - kỹ thuật đầu tư xây dựng dự án' : 'dự án đầu tư xây dựng') + (has(da.qd_dieu_chinh_du_an) ? ' và ' + H.veViec(H.tachQD(da.qd_dieu_chinh_du_an), true) : '') + '; thông tin chính của dự án như sau:'); return; }
    if (/^1\. Tên dự án:/.test(tt)) { P(x, '1. Tên dự án: ' + cham(ten)); return; }
    if (/^2\. Hình thức đầu tư:/.test(tt)) { P(x, '2. Hình thức đầu tư: ' + cham(hoa(bo(S.G('hinh_thuc_dau_tu'))))); return; }
    if (/^(3\. Địa điểm|- Địa điểm xây dựng):/.test(tt)) { P(x, tt.slice(0, tt.indexOf(':') + 1) + ' ' + cham(diaDiemNay(bo(S.G('dia_diem'))))); return; }
    if (phan === 'I' && /^- \[Tóm tắt nội dung/.test(tt)) {
      var qm = has(da.noi_dung_quy_mo) ? String(da.noi_dung_quy_mo).split(/\r?\n|;\s+(?=\S)/).map(function (s) { return bo(s.replace(/^\s*[-+•*]\s*/, '')); }).filter(Boolean) : [];
      if (!qm.length) qm = ['[CẦN BỔ SUNG: nội dung và quy mô đầu tư]'];
      qm.forEach(function (s) { PN(x, '- ' + cham(hoa(s))); }); return;
    }
    if (phan === 'I' && /^- \[Các hạng mục phụ trợ/.test(tt)) return;
    if (/^7\. Nguồn vốn đầu tư:/.test(tt)) { P(x, '7. Nguồn vốn đầu tư: ' + cham(S.nguonVonText)); return; }
    if (/^(8\. |- )Nhóm dự án:/.test(tt)) { P(x, tt.slice(0, tt.indexOf(':') + 1) + ' Nhóm ' + bo(S.G('nhom_du_an')).replace(/^nhóm\s*/i, '') + '.'); return; }
    if (/^9\. Thời hạn thực hiện dự án:/.test(tt)) { P(x, '9. Thời hạn thực hiện dự án: ' + cham(bo(S.G('thoi_gian_thuc_hien')).replace(/^năm\s+/i, '').replace(/\s*[-–]\s*(năm\s+)?/i, ' - '))); return; }
    if (/^- Khởi công:/.test(tt)) { P(x, '- Khởi công: ' + cham(ngay(da.khoi_cong) || '[CẦN BỔ SUNG: ngày khởi công]')); return; }
    if (/^- Hoàn thành đưa vào sử dụng:/.test(tt)) { P(x, '- Hoàn thành đưa vào sử dụng: ' + cham(ngay(H.hoanThanh) || '[CẦN BỔ SUNG: ngày hoàn thành đưa vào sử dụng]')); return; }
    if (/^- Thời gian khởi công - hoàn thành:/.test(tt)) { P(x, '- Thời gian khởi công - hoàn thành: khởi công ngày ' + (ngay(da.khoi_cong) || '[CẦN BỔ SUNG: ngày khởi công]') + ', hoàn thành ngày ' + (ngay(H.hoanThanh) || '[CẦN BỔ SUNG: ngày hoàn thành đưa vào sử dụng]') + '.'); return; }
    if (/^10\. Nội dung khác:/.test(tt)) { P(x, '10. Nội dung khác: ' + hoa(S.noiDungKhac().replace(/^Hình thức tổ chức quản lý dự án: .*?;\s*(?=số bước thiết kế)/, ''))); return; }
    // ---- mục III.1.2 (bốn gạch đầu dòng theo lối báo cáo đã ban hành, rồi phát hiện về hồ sơ pháp lý) ----
    var nhan = tt.indexOf(':') > 0 ? tt.slice(0, tt.indexOf(':') + 1) + ' ' : '';
    if (phan === 'III' && sec === '1.2') {
      if (/^- Trình tự lập và duyệt văn bản/.test(tt)) { P(x, nhan + nx12.vb()); return; }
      if (/^- Việc chấp hành trình tự đầu tư công/.test(tt)) { P(x, nhan + nx12.dtc()); return; }
      if (/^- Việc chấp hành trình tự lựa chọn nhà thầu/.test(tt)) { P(x, nhan + nx12.dt()); return; }
      if (/^- Việc tuân thủ quy định của pháp luật về hợp đồng/.test(tt)) { P(x, nhan + nx12.hd()); H.dongFl(S.fl12).forEach(function (s) { PN(x, s); }); return; }
    }
    // ---- mục III.2.3: bốn câu nhận xét (G4: nghị định về thanh toán qua Kho bạc do chuyên viên chọn) ----
    if (phan === 'III' && sec === '2.3' && /^- /.test(tt)) {
      if (/^- Cơ cấu vốn đầu tư thực hiện/.test(tt)) nx23().forEach(function (s) { PN(x, s); });
      return;
    }
    // ---- mục III.3.x ----
    if (phan === 'III' && /^3\.[1-5]$/.test(sec) && /^\* Nhận xét:/.test(tt)) {
      var ds3 = nx3(catSec[sec]);
      P(x, '* Nhận xét: ' + ds3[0]);
      ds3.slice(1).forEach(function (s) { PN(x, /^[-+] /.test(s) ? s : '- ' + s); });
      return;
    }
    if (phan === 'III' && sec === '3.6') {
      if (/^\* Nhận xét:/.test(tt)) { P(x, '* Nhận xét: ' + nx36.dau()); return; }
      if (!KH.co && /^- /.test(tt)) return;
      if (/^- Chi phí thẩm tra, phê duyệt quyết toán/.test(tt)) { var f = nx36.phi(); if (f) PN(x, f); return; }
      if (/^- Các khoản chi phí khác được chấp nhận/.test(tt)) { nx36.nhan().forEach(function (s) { PN(x, s); }); return; }
      if (/^- Các khoản chi phí khác còn lại/.test(tt)) { var k0 = nx36.khong(); if (k0) PN(x, k0); return; }
    }
    // ---- mục III.6.1 và Điều 3 dự thảo quyết định: công nợ ----
    if (/^- Số vốn đã thanh toán, tạm ứng:/.test(tt)) { var tu = has(da.tam_ung_vnd) ? num(da.tam_ung_vnd) : null; P(x, '- Số vốn đã thanh toán, tạm ứng: ' + gt(S.tPaid) + ' (' + (tu === 0 ? 'thanh toán khối lượng hoàn thành, không có tạm ứng' : tu === null ? 'thanh toán khối lượng hoàn thành; số dư tạm ứng [CẦN BỔ SUNG]' : 'trong đó số dư tạm ứng chưa thu hồi ' + gt(tu) + KT) + ')'); return; }
    if (phan === 'III' && (m = tt.match(/^\+ Tổng nợ phải (trả|thu):/))) {
      var tra = m[1] === 'trả';
      P(x, '+ Tổng nợ phải ' + m[1] + ': ' + gt(tra ? S.no_tra : S.no_thu) + ';');
      dsNo(tra).forEach(function (s) { PN(x, s); }); return;
    }
    if (phan === 'III' && sec === '6.1' && /^\* Thanh toán/.test(tt)) return;
    // ---- mục III.7 ----
    if (phan === 'III' && sec === '7' && /^\[/.test(tt)) { PN(x, has(da.ket_luan_thanh_tra) ? bo(da.ket_luan_thanh_tra) + '.' + KT : 'Dự án không được các cơ quan thanh tra, kiểm tra, Kiểm toán nhà nước thực hiện thanh tra, kiểm tra, kiểm toán; không có kết luận, kiến nghị phải thực hiện.'); return; }
    // ---- mục III.8 ----
    if (/^- Việc chấp hành quy định về quản lý đầu tư công/.test(tt)) { var t8 = thayChung(t).trim(); if (S.fl12.length) t8 = t8.replace(/\.?\s*$/, ', trừ các nội dung nêu tại Mục III.1.2 Báo cáo này.'); P(x, t8); return; }
    if (/^- Về công tác quản lý chi phí đầu tư:/.test(tt)) {
      var t9 = thayChung(t).trim();
      if (S.tTT > S.tmdtI) t9 = t9.replace(/không vượt tổng mức đầu tư được duyệt/, 'vượt tổng mức đầu tư được duyệt (' + gt(S.tmdtI) + ')' + KT);
      if (H.theoMa(/^R02$/).length) t9 = t9.replace(/không vượt dự toán được duyệt/, 'không vượt dự toán được duyệt' + ' [CẦN KIỂM TRA: có khoản mục vượt dự toán, xem Mục III.3]');
      P(x, t9); return;
    }
    if (/^\+ Đối với Chủ đầu tư:/.test(tt)) {
      var cn = [];
      if (S.no_tra > 0) cn.push('thanh toán dứt điểm công nợ ' + gt(S.no_tra));
      if (S.no_thu > 0) cn.push('thu hồi công nợ phải thu ' + gt(S.no_thu));
      P(x, tt.replace(/thanh toán dứt điểm công nợ[\s\S]*$/, '') + (cn.length ? cn.join('; ') : 'tất toán tài khoản dự án theo quy định') + '.');
      S.kienNghi.forEach(function (k) { PN(x, '+ Đề nghị chủ đầu tư ' + thuong(k) + KT); });
      return;
    }
    if (/^[-+] (Đối với )?Sở Tài chính: Tham mưu bố trí vốn/.test(tt) && S.no_tra <= 0) return;
    if (/^- Kết quả thực hiện của dự án:/.test(tt)) { P(x, thayChung(t.replace(/\[…\/…\/20…\]/, ngay(H.hoanThanh) || '[CẦN BỔ SUNG: ngày hoàn thành đưa vào sử dụng]')).trim()); return; }
    if (/\(Bằng chữ: \[/.test(tt)) { P(x, thayChung(t.replace(/\(Bằng chữ: \[[^\]]*\]\)/, '(Bằng chữ: ' + bangChu(S.tTT) + ')')).trim()); return; }
    // ---- dự thảo quyết định ----
    if (/^2\. Trách nhiệm của đơn vị tiếp nhận tài sản \(\[/.test(tt)) { P(x, tt.replace(/\(\[[^\]]*\]\)/, '(' + DV.replace(/\s*\((nay là [^)]*)\)/, ' $1') + ')')); return; }
    if (/^Điều 4\./.test(tt) && /\[/.test(tt)) {
      var t4 = tt.replace(/Thủ trưởng đơn vị chủ đầu tư \[Tên Chủ đầu tư\]/, thuTruong(cdt)).replace(/Thủ trưởng \[Đơn vị tiếp nhận tài sản\]/, dvTN ? thuTruong(dvNay) : 'Thủ trưởng [CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]');
      out.push({ t: 'w:p', x: setPTwo(x, 'Điều 4. ', thayChung(t4.replace(/^Điều 4\.\s*/, ''))) }); return;
    }
    // ---- còn lại: thay chỗ chờ điền chung ----
    if (/\[/.test(t)) { P(x, thayChung(t).replace(/\s+$/, '')); return; }
    out.push(b);
  });
  var body = joinBlocks(out).replace(/<w:color w:val="FF0000"\/>/g, '<w:color w:val="000000"/>');
  return xml.slice(0, bs) + body + xml.slice(be);
}
function gridCells(rx) {
  var col = 0;
  return rowCells(rx).map(function (c) {
    if (c.t !== 'w:tc') return { b: c };
    var gs = c.x.match(/<w:gridSpan w:val="(\d+)"\/>/), span = gs ? +gs[1] : 1;
    var o = { b: c, c0: col, c1: col + span - 1, text: cellText(c.x).trim() }; col += span;
    // ô chờ điền của mẫu ("…", "...") coi như ô trống; ô không điền được xóa ở bước cuối
    // mẫu 12/2026 ghi "[…]" (ngoặc vuông) cho ô chờ điền
    if (/[…]|\.{2,}/.test(o.text) && /^[\s….\[\]]*$/.test(o.text)) { o.text = ''; o.ph = true; }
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
// Bảng tổng hợp kết quả kiểm toán (mục II mẫu 12/2026, người dùng chốt 16/12/2026): cột tổng mức đầu tư, báo cáo quyết toán của chủ đầu tư (hồ sơ trình Sở),
// kết quả kiểm toán (theo báo cáo kiểm toán), chênh lệch kiểm toán - chủ đầu tư. Khoản mục không có số thì bỏ dòng.
function bangKT(tx, S) {
  var rows = tblRows(tx), trs = rows.filter(function (r) { return r.t === 'w:tr'; });
  if (trs.length < 2) return tx;
  var hdr = gridCells(trs[0].x).filter(function (c) { return c.c0 !== undefined; });
  var loai = hdr.map(function (h) { var s = h.text.toLowerCase(); return { c0: h.c0, c1: h.c1, k: /chênh lệch/.test(s) ? 'CL' : /kiểm toán/.test(s) ? 'KT' : /tổng mức|dự toán/.test(s) ? 'DT' : /cđt|chủ đầu tư/.test(s) ? 'CDT' : null }; });
  var tmK = function (c) { return num(S.K[c].tmdt_vnd) ? num(S.K[c].tmdt_vnd) : num(S.K[c].approved_budget_vnd); };
  return rows.map(function (r) {
    if (r.t !== 'w:tr' || r === trs[0]) return r.x;
    // ô của dòng: bỏ thẻ mở <w:tr …> và </w:tr> trước khi tách ô (như các bảng khác), không thì dòng ghi ra bị lồng hai thẻ <w:tr>, Word báo file hỏng
    var open = r.x.match(/^<w:tr(?:\s[^>]*)?>/)[0];
    var cells = gridCells(r.x.slice(open.length, r.x.length - 7)), lab = (cells.filter(function (c) { return c.c0 !== undefined; })[0] || {}).text || '';
    var cat = /^Tổng/i.test(lab.trim()) ? 'TONG' : catOf(lab);
    if (!cat) return r.x;
    var v = cat === 'TONG' ? { DT: S.tmdtI, CDT: S.tCDT, KT: S.ktTong } : { DT: tmK(cat), CDT: num(S.K[cat].cdt_settlement_vnd), KT: S.ktKhoan[cat] };
    if (cat !== 'TONG' && !v.DT && !v.CDT && !v.KT) return '';
    v.CL = v.KT === null || v.KT === undefined ? null : v.KT - v.CDT;
    var oSo = { right: true, bold: cat === 'TONG' || nhanDam(r.x) };
    return open + cells.map(function (c) {
      if (c.c0 === undefined) return c.b.x;
      var n = loai.filter(function (h) { return c.c0 >= h.c0 && c.c0 <= h.c1; })[0];
      if (!n || !n.k || !c.ph && c.text !== '') return c.b.x;
      var val = v[n.k];
      // báo cáo kiểm toán không ghi số: khoản mục chủ đầu tư không đề nghị thì ghi "-", có đề nghị thì chuyên viên điền tay theo báo cáo
      if (val === null || val === undefined) return setCell(c.b.x, (n.k === 'KT' || n.k === 'CL') && num(v.CDT) !== 0 ? '[ĐIỀN TAY]' : '-', oSo);
      return setCell(c.b.x, num(val) === 0 ? '-' : fmt(val), oSo);
    }).join('') + '</w:tr>';
  }).join('');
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
  // bảng chi phí Điều 2 dự thảo QĐ (cột đầu "STT"): bỏ dòng khoản mục không có dự toán và quyết toán, đánh lại số thứ tự (chốt 10/12/2026)
  var laSTT = /^STT$/i.test(hdr[0].text), sttMoi = 0;
  var laNguon = /^Nguồn vốn/.test(hdr[0].text);
  var laVon = trs.some(function (r) { return /Vốn đầu tư công|Ngân sách nhà nước/.test(gridCells(r.x).map(function (c) { return c.text || ''; }).join(' ')); });
  var giaTriDong = function (cat) {
    var k = cat === 'TONG' ? { approved_budget_vnd: S.tTMDT, winning_bid_or_contract_vnd: S.tGT, cdt_settlement_vnd: S.tCDT, verified_settlement_vnd: S.tTT } : S.K[cat];
    return { DT: k.approved_budget_vnd, GT: (S.kieu1212 && cat !== 'TONG' ? S.gtKhoan(cat) : k.winning_bid_or_contract_vnd) || null, CDT: k.cdt_settlement_vnd, TT: k.verified_settlement_vnd, CL: k.verified_settlement_vnd - k.cdt_settlement_vnd };
  };
  var ghiDong = function (rx, vals, nhanMoi) {
    var cells = gridCells(rx);
    var daNhan = false, oSo = { right: true, bold: nhanDam(rx) };
    return cells.map(function (c) {
      if (c.c0 === undefined) return c.b.x;
      var n = nghia.filter(function (h) { return c.c0 >= h.c0 && c.c0 <= h.c1; })[0];
      if (n && n.k === 'CL' && vals && vals.CL !== undefined && vals.CL !== null && c.text === '') return num(vals.CL) === 0 ? setCell(c.b.x, '-', oSo) : setCell(c.b.x, (num(vals.CL) > 0 && !S.kieu1212 ? '+' : '') + fmt(vals.CL), oSo);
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
        S.vn.forEach(function (v) { outRows.push(rebuild(r.x, ghiDong(setLabel(stripRow(r.x), /^\d{4}$/.test(String(v.nam).trim()) ? 'Năm ' + String(v.nam).trim() : String(v.nam)), { KH: num(v.von_bo_tri_vnd), CDT: num(v.von_thanh_toan_vnd), TT: num(v.von_thanh_toan_vnd), CL: 0 }))); });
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
      if (/^Tổng số/.test(lab)) { outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), { DT: S.tTMDT, CDT: S.tCDT, TT: S.tTT, CL: S.tTT - S.tCDT }))); return; }
      // Bảng nguồn vốn theo cơ cấu Mẫu số 01/QTDA: điền theo Nguon_Von (loai_von nstw/nsdp/khac)
      var mot = S.nv.length === 1;
      var mot1 = { DT: S.tTMDT, CDT: S.tCDT, TT: S.tTT, CL: S.tTT - S.tCDT };
      var giaTriNguon = function (v) { return mot ? mot1 : { DT: has(v.amount_vnd) ? num(v.amount_vnd) : null }; };
      var tongLoai = function (ds) { if (!ds.length) return null; if (mot) return mot1; return { DT: ds.reduce(function (a, v) { return a + num(v.amount_vnd); }, 0) }; };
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
    var gtd = giaTriDong(cat);
    if (laSTT && cat !== 'TONG') {
      // mẫu 12/2026 giữ đủ 7 khoản mục, khoản không có ghi "-" (như quyết định đã ban hành, chốt 12/12/2026)
      if (S.kieu1212) { outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), gtd))); return; }
      if (!num(gtd.DT) && !num(gtd.TT)) return;
      sttMoi++; var cs0 = gridCells(stripRow(r.x));
      outRows.push(rebuild(r.x, ghiDong(cs0.map(function (c) { return c.c0 === 0 && /^\d+$/.test(c.text) ? setCell(c.b.x, String(sttMoi)) : c.b.x; }).join(''), gtd))); return;
    }
    outRows.push(rebuild(r.x, ghiDong(stripRow(r.x), gtd)));
  });
  if (laVon) outRows = outRows.map(function (rx) {
    if (!/^<w:tr[\s>]/.test(rx)) return rx;
    var open = rx.match(/^<w:tr(?:\s[^>]*)?>/)[0], cs = gridCells(rx.slice(open.length, rx.length - 7));
    if (cs.some(function (c) { return c.c0 !== undefined && nghia.some(function (h) { return h.k && c.c0 >= h.c0 && c.c0 <= h.c1 && /^(Tổng|Số tiền|Giá trị|Tổng mức)/.test(c.text); }); })) return rx;
    return open + cs.map(function (c) { if (c.c0 === undefined) return c.b.x; var n = nghia.filter(function (h) { return c.c0 >= h.c0 && c.c0 <= h.c1; })[0]; return n && n.k && c.text === '' ? setCell(c.b.x, '-', { right: true, bold: nhanDam(rx) }) : c.b.x; }).join('') + '</w:tr>';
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
  S.tTMDT = L('tmdt_total', function () { return sumD('approved_budget_vnd'); });
  S.tCDT = L('cdt_total', function () { return sumD('cdt_settlement_vnd'); });
  S.tTT = L('verified_total', function () { return sumD('verified_settlement_vnd'); });
  S.tPaid = L('paid_total', function () { return sumD('paid_amount_vnd'); });
  S.tGT = sumD('winning_bid_or_contract_vnd');
  S.cn = S.tTT - S.tPaid; S.no_tra = Math.max(S.cn, 0); S.no_thu = Math.max(-S.cn, 0);
  // Công nợ theo từng dòng (cột 10 Phụ lục 02) khi WF-0 đã tách được số thanh toán theo Mẫu 07/QTDA
  S.congNo = [];
  if (d.coTTDong) {
    kh.detail.forEach(function (r) { var c = num(r.verified_settlement_vnd) - num(r.paid_amount_vnd); if (c === 0) return; var ten = String(r.name || '').replace(/^\s*[-+]\s*/, ''); S.congNo.push({ ten: ten, r: r, don_vi: '', so: c }); });
    // đơn vị của từng khoản: điền ở dưới (S.donViDong), theo hợp đồng trước, Mẫu 07/QTDA sau
    S.no_tra = has(lock.no_phai_tra_total) ? num(lock.no_phai_tra_total) : S.congNo.reduce(function (a, c) { return a + Math.max(c.so, 0); }, 0);
    S.no_thu = has(lock.no_phai_thu_total) ? num(lock.no_phai_thu_total) : S.congNo.reduce(function (a, c) { return a + Math.max(-c.so, 0); }, 0);
  }
  // Mẫu 01/QTDA không ghi chi phí bất khả kháng, không tạo nên tài sản thì coi là 0 đồng (như các báo cáo đã ban hành)
  S.ckt_bkk = has(da.ckt_bat_kha_khang_vnd) ? num(da.ckt_bat_kha_khang_vnd) : 0;
  S.ckt_ktts = has(da.ckt_khong_tao_ts_vnd) ? num(da.ckt_khong_tao_ts_vnd) : 0;
  S.ckt = (S.ckt_bkk === null && S.ckt_ktts === null) ? null : (S.ckt_bkk || 0) + (S.ckt_ktts || 0);
  S.ts = S.ckt === null ? null : S.tTT - S.ckt;
  S.vat_tu = has(da.vat_tu_ton_dong_vnd) ? num(da.vat_tu_ton_dong_vnd) : null;
  // Bộ mẫu biểu có trong hồ sơ (WF-0 ghi mau_qtda_co, vd "01, 02, 03"); null = dữ liệu cũ chưa có khóa này
  S.dsMau = has(da.mau_qtda_co) ? (String(da.mau_qtda_co).trim() === 'khong' ? [] : String(da.mau_qtda_co).split(/[,;\s]+/).filter(function (k) { return /^\d{2}$/.test(k); })) : null;
  // Vật tư, thiết bị tồn đọng (người dùng chốt 14/12/2026): Mẫu 06/QTDA ghi "không có" hoặc 0 → "Không có"; có giá trị → số tiền;
  // hồ sơ không có Mẫu 06 → [CẦN BỔ SUNG: Mẫu 06/QTDA]. Số chưa được chuyên viên Chấp nhận ở dòng R09 vat-tu-ton-dong thì kèm [CẦN KIỂM TRA]
  S.vatTuChu = function () {
    var co06 = S.dsMau ? S.dsMau.indexOf('06') >= 0 : false;
    if (S.vat_tu !== null && (co06 || S.dsMau === null)) {
      if (S.vat_tu === 0) return 'Không có';
      var j6 = {}; try { j6 = JSON.parse(da.vat_tu_ton_dong_json || '{}'); } catch (e) { }
      var ct6 = num(j6.giao_tiep_nhan_vnd) && num(j6.xu_ly_vnd) ? ' (trong đó: giao đơn vị tiếp nhận ' + fmt(num(j6.giao_tiep_nhan_vnd)) + ' đồng; xử lý theo quy định ' + fmt(num(j6.xu_ly_vnd)) + ' đồng)' : '';
      var ok6 = fl.some(function (f) { return /\|R09\|vat-tu-ton-dong$/.test(String(f.finding_id)) && f.status === 'Chấp nhận'; });
      return fmt(S.vat_tu) + ' đồng' + ct6 + (ok6 ? '' : ' [CẦN KIỂM TRA]');
    }
    if (co06) return '[CẦN KIỂM TRA: hồ sơ có Mẫu số 06/QTDA nhưng chưa đọc được giá trị vật tư, thiết bị tồn đọng]';
    if (S.dsMau === null) return '[CẦN KIỂM TRA: chưa xác định hồ sơ có Mẫu số 06/QTDA, chạy lại WF-0]';
    if (S.dsMau.indexOf('08') >= 0) return 'Không có [CẦN KIỂM TRA: hồ sơ lập theo Mẫu số 08/QTDA, không có Mẫu số 06/QTDA]';
    // chuyên viên Bỏ qua dòng R09 thieu-mau-06 (hồ sơ giấy đã có Mẫu 06): điền tay theo bản giấy
    if ((d.fl || []).some(function (f) { return /\|R09\|thieu-mau-06$/.test(String(f.finding_id)) && f.status === 'Bỏ qua'; })) return '[ĐIỀN TAY: giá trị theo Mẫu số 06/QTDA trong hồ sơ giấy]';
    return '[CẦN BỔ SUNG: Mẫu 06/QTDA]';
  };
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
  // ---- Văn bản, hợp đồng, nhà thầu dùng chung cho các nhận xét (người dùng chốt 10/12/2026, theo lối báo cáo đã ban hành) ----
  var KT0 = ' [CẦN KIỂM TRA]';
  var khoaR = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
  var soChuan = function (so) { return tachSo(so).so.replace(/\s+/g, '').toLowerCase(); };
  var ngaySo = function (t) { var m = String(t || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? +m[3] * 10000 + +m[2] * 100 + +m[1] : 99999999; };
  // ngày văn bản: bản gốc trong hồ sơ, rồi ngày ghi kèm số (Mẫu số 02/QTDA), rồi cột ngày
  S.ngayVB = function (v) { var t = tachSo(v.so).ngay; if (v.ban_goc && has(v.ngay)) return ngayVN(fmtDate(v.ngay)); if (t) return ngayVN(t); return has(v.ngay) ? ngayVN(fmtDate(v.ngay)) : ''; };
  S.timVB = function (so, re) { var k = soChuan(so); if (!k) return null; var ds = S.dm.filter(function (v) { return soChuan(v.so) === k && (!re || re.test(String(v.loai))); }); return ds.filter(function (v) { return v.ban_goc; })[0] || ds[0] || null; };
  var soNgay = function (v) { return 'số ' + tachSo(v.so).so + (S.ngayVB(v) ? ' ngày ' + S.ngayVB(v) : ''); };
  // bên nhận thầu: cột cơ quan của hợp đồng ghi "A và/với B" (Mẫu số 02/QTDA) thì lấy B
  var benB = function (cq) { var m = String(cq || '').match(/\s(?:và|với)\s+(.+)$/); return m ? chuThuong(m[1].trim()) : ''; };
  S.goiDS = []; try { S.goiDS = (pb && pb.goi) || []; } catch (e) { S.goiDS = []; }
  S.ccDS = []; try { S.ccDS = (pb && pb.cc) || []; } catch (e) { S.ccDS = []; }
  var hdCua = function (g) { return String(g.hop_dong || '').split(/,\s*/)[0].trim(); };
  S.nhaThau = function (g) {
    var hd = hdCua(g), v = null;
    if (hd) S.dm.forEach(function (x) { if (!v && /^hop_dong/.test(String(x.loai)) && soChuan(x.so) === soChuan(hd) && benB(x.co_quan)) v = x; });
    return v ? benB(v.co_quan) : chuThuong(String(g.nha_thau || '').trim());
  };
  S.hdNgay = function (g) { var hd = hdCua(g), v = hd ? S.timVB(hd, /^hop_dong/) : null; return v && S.ngayVB(v) ? S.ngayVB(v) : (g.hd_ngay ? ngayVN(fmtDate(g.hd_ngay)) : ''); };
  S.hdMo = function (g) { var hd = hdCua(g), nt = S.nhaThau(g), ng = S.hdNgay(g); return hd ? 'Hợp đồng số ' + hd + (ng ? ' ngày ' + ng : '') + (nt ? ' với ' + nt : '') : (nt ? 'nhà thầu ' + nt : 'chưa xác định hợp đồng'); };
  S.tenGoiThuong = function (g) { var t = thuongHoaTen(String(g.ten || '').replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').trim().replace(/^gói thầu\s*/i, ''), [S.ten]); var ma = g.ma && !/^N\d+$/.test(g.ma) ? String(g.ma).replace(/^([A-Z]+)(\d)$/, '$10$2') : ''; return 'gói thầu ' + (ma && t.indexOf(ma) < 0 ? ma + ': ' : '') + t.charAt(0).toLowerCase() + t.slice(1); };
  // phụ lục của hợp đồng: theo phan_bo_json (có giá trước, sau) và danh mục văn bản (số gốc, đuôi ký hiệu giống hợp đồng)
  var so0 = function (so) { var m = tachSo(so).so.match(/^([\d.]+)[A-Za-z]?\//); return m ? m[1] : ''; };
  var duoi = function (so) { var q = tachSo(so).so.split('/'), t = q[q.length - 1] || ''; return t.indexOf('-') >= 0 ? t.slice(t.lastIndexOf('-') + 1).toUpperCase() : ''; };
  S.phuLucHD = function (g) {
    var hd = hdCua(g), ds = [], co = {};
    var them = function (so, gia) {
      var k = soChuan(so); if (!k) return;
      if (co[k]) { if (gia) co[k].gia = gia; return; }
      var v = S.timVB(so, /^phu_luc/);
      co[k] = { so: tachSo(so).so, ngay: v ? S.ngayVB(v) : '', gia: gia || null, gtVB: v && v.ban_goc && num(v.gia_tri_vnd) ? num(v.gia_tri_vnd) : 0 }; ds.push(co[k]);
    };
    (g.phu_luc || []).forEach(function (q) { them(q.nguon, { truoc: num(q.gia_truoc), sau: num(q.gia_sau) }); });
    (g.phu_luc_ds || []).forEach(function (q) { them(q); });
    if (hd && so0(hd)) S.dm.forEach(function (v) { if (/^phu_luc/.test(String(v.loai)) && so0(v.so) === so0(hd) && (duoi(v.so) === duoi(hd) || /^\d*$/.test(duoi(v.so)))) them(v.so); });
    return ds.sort(function (a, b) { return ngaySo(a.ngay) - ngaySo(b.ngay); });
  };
  // "Phụ lục hợp đồng số …, ngày … (không điều chỉnh giá / điều chỉnh giá thành …)"
  S.moTaPL = function (g) {
    var ds = S.phuLucHD(g); if (!ds.length) return '';
    var gia = num(g.gia_ap_dung_vnd), chua = [], khong = 0;
    var t = ds.map(function (q) {
      var x = 'số ' + q.so + (q.ngay ? ' ngày ' + q.ngay : ''), sau = q.gia ? q.gia.sau : q.gtVB;
      if (sau && gia && sau !== gia) { x += ' (điều chỉnh giá hợp đồng thành ' + fmt(sau) + ' đồng)'; gia = sau; }
      else if (sau) khong++; else chua.push(q.so);
      return x;
    });
    return (ds.length > 1 ? 'các Phụ lục hợp đồng ' : 'Phụ lục hợp đồng ') + t.join(', ') + (khong && !chua.length && khong === ds.length ? ' (' + (ds.length > 1 ? 'các phụ lục trên ' : '') + 'không điều chỉnh giá hợp đồng)' : '') + (chua.length ? ' [CẦN KIỂM TRA: chưa có bản gốc ' + (chua.length > 1 ? 'các phụ lục' : 'phụ lục') + ' số ' + chua.join(', ') + ', chưa xác định việc điều chỉnh giá]' : '');
  };
  // đơn vị nhận tiền của một dòng chi phí: theo hợp đồng của gói, hợp đồng cùng tên trong danh mục, rồi Mẫu số 07/QTDA
  var tuTen = function (t) { return String(t || '').toLowerCase().replace(/chi phí|gói thầu|tư vấn|dự án|công trình/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w.length > 1; }); };
  var giongTen = function (a, b) { var A = tuTen(a), B = tuTen(b); if (!A.length || !B.length) return 0; return A.filter(function (w) { return B.indexOf(w) >= 0; }).length / Math.min(A.length, B.length); };
  S.goiCuaDong = function (r) { var k = khoaR(r); return S.goiDS.filter(function (g) { return (g.dong || []).indexOf(k) >= 0; }); };
  S.donViDong = function (r) {
    var gs = S.goiCuaDong(r); if (gs.length === 1 && S.nhaThau(gs[0])) return S.nhaThau(gs[0]);
    var best = null, diem = 0, trung = false;
    S.dm.forEach(function (v) { if (!/^hop_dong/.test(String(v.loai)) || !benB(v.co_quan)) return; var d = giongTen(r.name, v.goi || v.trich_yeu); if (d > diem) { diem = d; best = v; trung = false; } else if (d === diem && best && benB(best.co_quan) !== benB(v.co_quan)) trung = true; });
    if (best && diem >= 0.8 && !trung) return benB(best.co_quan);
    if (r._don_vi) return chuThuong(r._don_vi);
    return /thẩm tra,? (và )?phê duyệt quyết toán|thẩm tra phê duyệt quyết toán|phí thẩm tra quyết toán/i.test(String(r.name || '')) ? 'Sở Tài chính Khánh Hòa' : '';
  };
  S.congNo.forEach(function (c) { c.don_vi = S.donViDong(c.r); });
  // Quyết định phê duyệt dự án: trích yếu đầy đủ, tự chọn "Dự án đầu tư xây dựng công trình" hay "Báo cáo kinh tế - kỹ thuật đầu tư xây dựng công trình"
  var tachQD = function (qd) {
    var t = String(qd || '').trim().replace(/^(Quyết định\s*)?(số\s*)?/i, '').replace(/[.;]\s*$/, '');
    var m = t.match(/^(\S+)(?:\s+ngày\s+([\d\/]+))?(?:\s+của\s+(.+?))?(?:\s+về việc\s+(.+))?$/i);
    return m ? { so: m[1], ngay: m[2] || '', cq: m[3] ? chuThuong(m[3]) : '', vv: m[4] || '' } : { so: t, ngay: '', cq: '', vv: '' };
  };
  S.qdDAinfo = has(da.qd_phe_duyet_du_an) ? tachQD(da.qd_phe_duyet_du_an) : null;
  var vbDA = S.qdDAinfo ? S.timVB(S.qdDAinfo.so) : null;
  S.laBCKTKT = /kinh tế\s*[-–]?\s*kỹ thuật|BCKTKT/i.test(String((vbDA && vbDA.trich_yeu) || '') + ' ' + String((S.qdDAinfo && S.qdDAinfo.vv) || ''));
  S.loaiDA = S.laBCKTKT ? 'Báo cáo kinh tế - kỹ thuật đầu tư xây dựng công trình' : 'Dự án đầu tư xây dựng công trình';
  var veViec = function (q, dieuChinh) {
    var v = S.timVB(q.so), ngay = q.ngay ? ngayVN(q.ngay) : (v ? S.ngayVB(v) : ''), cq = q.cq || (v && v.co_quan ? chuThuong(v.co_quan) : '');
    return 'Quyết định số ' + q.so + (ngay ? ' ngày ' + ngay : '') + (cq ? ' của ' + cq : '') + ' về việc ' + (q.vv ? q.vv.charAt(0).toLowerCase() + q.vv.slice(1) : 'phê duyệt ' + (dieuChinh ? 'điều chỉnh ' : '') + S.loaiDA + ' ' + S.G('ten_du_an') + (v ? '' : KT0));
  };
  S.qdDA = S.qdDAinfo ? veViec(S.qdDAinfo) + (has(da.qd_dieu_chinh_du_an) ? '; ' + veViec(tachQD(da.qd_dieu_chinh_du_an), true) : '') : '';
  S.qdDAngan = S.qdDAinfo ? 'Quyết định số ' + S.qdDAinfo.so + (S.qdDAinfo.ngay ? ' ngày ' + ngayVN(S.qdDAinfo.ngay) : '') + (S.qdDAinfo.cq ? ' của ' + S.qdDAinfo.cq : '') : '';
  S.chuTruong = has(da.qd_chu_truong) ? chuThuong(String(da.qd_chu_truong).trim().replace(/[.;]\s*$/, '')) : '';
  var ganSo = function (t) { var m = String(t || '').match(/^((?:Nghị quyết|Quyết định|Văn bản)\s+số\s+\S+(?:\s+ngày\s+[\d\/]+)?)/i); return m ? m[1] : ''; };
  // 10. Nội dung khác: hình thức quản lý dự án, các tổ chức tư vấn chính (theo hợp đồng)
  S.noiDungKhac = function () {
    var ds = [], lay = function (re, bo) { var o = []; S.goiDS.forEach(function (g) { var t = String(g.ten || ''); if (re.test(t) && !(bo && bo.test(t))) { var nt = S.nhaThau(g); if (nt && o.map(function (x) { return x.toLowerCase(); }).indexOf(nt.toLowerCase()) < 0) o.push(nt); } }); return o; };
    var KO_DT = /đấu thầu|HSYC|HSMT|HSĐX|HSDX|hồ sơ (yêu cầu|mời thầu)/i;
    var ql = S.goiDS.filter(function (g) { return /quản lý dự án/i.test(String(g.ten)) && !KO_DT.test(String(g.ten)); })[0];
    ds.push('Hình thức tổ chức quản lý dự án: ' + (ql ? 'thuê tư vấn quản lý dự án (' + S.hdMo(ql) + ')' : (S.K.QLDA && S.K.QLDA.co ? 'chủ đầu tư trực tiếp quản lý dự án' : '[CẦN BỔ SUNG]')));
    var tkBV = lay(/thiết kế bản vẽ|bản vẽ thi công|thiết kế bản thi công|thiết kế BVTC/i, /thẩm tra|khảo sát|đấu thầu|HSYC|HSMT|HSĐX|HSDX/i), lap = lay(/lập.*(báo cáo|BCKTKT|nghiên cứu khả thi|kinh tế)/i, /thẩm tra|thẩm định/);
    ds.push('số bước thiết kế: ' + (S.laBCKTKT ? '01 bước' : tkBV.length ? '02 bước' : '[CẦN BỔ SUNG]'));
    if (lap.length) ds.push('tổ chức tư vấn lập ' + (S.laBCKTKT ? 'Báo cáo kinh tế - kỹ thuật' : 'Báo cáo nghiên cứu khả thi') + ': ' + lap.join('; '));
    if (tkBV.length) ds.push('tổ chức tư vấn thiết kế bản vẽ thi công: ' + tkBV.join('; '));
    var ks = lay(/khảo sát/i); if (ks.length) ds.push('nhà thầu khảo sát: ' + ks.join('; '));
    var tt = lay(/thẩm tra/i, /quyết toán/i); if (tt.length) ds.push('tổ chức tư vấn thẩm tra: ' + tt.join('; '));
    var gs = lay(/giám sát/i, KO_DT); if (gs.length) ds.push('tổ chức tư vấn giám sát: ' + gs.join('; '));
    return ds.join('; ') + '.' + KT0;
  };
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
    if (f.rule_id === 'R09' && /\|thieu-mau-\d{2}$/.test(id) && (g = m.match(/^Hồ sơ chưa có (Mẫu số \d{2}\/QTDA \([^)]*\)) theo (khoản \d Điều 4 Thông tư số 73\/2026\/TT-BTC)/))) return 'Hồ sơ quyết toán chưa có ' + g[1] + ' theo quy định tại ' + g[2] + '; đề nghị chủ đầu tư bổ sung.';
    if (f.rule_id === 'R09' && /\|mau-08$/.test(id)) return 'Dự án thuộc trường hợp quy định tại khoản 2 Điều 7 Nghị định số 193/2026/NĐ-CP (hồ sơ lập theo Mẫu số 08/QTDA Thông tư số 73/2026/TT-BTC); nội dung thẩm tra theo Điều 18 Nghị định số 193/2026/NĐ-CP.';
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
  var thieuMau = fl.filter(function (f) { return /\|R09\|thieu-mau-\d{2}$/.test(String(f.finding_id)); }).map(function (f) { return 'Mẫu số ' + String(f.finding_id).slice(-2) + '/QTDA'; });
  if (thieuMau.length) S.kienNghi.push('Bổ sung ' + thieuMau.join(', ') + ' theo Điều 4 Thông tư số 73/2026/TT-BTC.');
  fl.filter(function (f) { return /Mau 07: dong \d+ ghi ten don vi/.test(String(f.message)); }).forEach(function (f) { var g = String(f.message).match(/dong (\d+)/); S.kienNghi.push('Lập lại Mẫu số 07/QTDA, ghi đúng nội dung công việc tại dòng ' + g[1] + '.'); });
  var dongFl = function (arr) { return arr.map(function (f) { return '- ' + S.vietLai(f) + (f.status === 'Chấp nhận' ? '' : ' [CẦN KIỂM TRA]'); }); };
  var KT = ' [CẦN KIỂM TRA]';
  S.sumDT = CATS.reduce(function (a, c) { return a + num(kh.K[c].approved_budget_vnd); }, 0);
  S.tmdtI = CATS.reduce(function (a, c) { return a + (num(kh.K[c].tmdt_vnd) ? num(kh.K[c].tmdt_vnd) : num(kh.K[c].approved_budget_vnd)); }, 0);
  S.vuotTMDT = S.sumDT - S.tmdtI;
  // co_kiem_toan do WF-0 tổng hợp (đã loại văn bản khác dự án) được ưu tiên; chỉ khi trống mới xét Raw_Phap_Ly
  S.coKT = has(da.co_kiem_toan) ? (String(da.co_kiem_toan).toLowerCase() === 'co' || da.co_kiem_toan === true) : (d.pl || []).some(function (r) { return r.category_tag === 'kiem_toan'; });
  // Báo cáo kiểm toán độc lập (WF-0 phan_bo_json.kt; người dùng chốt 16/12/2026): báo cáo kiểm toán là nguồn độc lập, báo thực tế theo báo cáo kiểm toán,
  // không lấy theo chủ đầu tư; kết quả thẩm tra khác kết quả kiểm toán thì nêu "báo cáo kiểm toán chưa phù hợp" (WF-B R16), chuyên viên nhận xét thêm.
  // Số kiểm toán theo khoản mục: dòng nhóm của bảng chi phí có số kiểm toán thì lấy số đó (số báo cáo ghi), không thì cộng dòng con.
  S.kt = null; S.ktKhoan = null; S.ktTong = null; S.fl16 = fl.filter(function (f) { return f.rule_id === 'R16'; });
  (function () {
    var pb0 = {}; try { pb0 = JSON.parse(da.phan_bo_json || '{}'); } catch (e) { pb0 = {}; }
    if (!S.coKT || !pb0.kt || typeof pb0.kt !== 'object') return;
    S.kt = pb0.kt;
    var rp = pb0.rows || {};
    var khoa = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
    var ktR = function (r) { var p = rp[khoa(r)]; return p && p.kt !== undefined && p.kt !== null && p.kt !== '' && !isNaN(Number(p.kt)) ? Math.round(Number(p.kt)) : null; };
    var K = {}; CATS.forEach(function (c) { K[c] = null; });
    var cong = function (c, v) { K[c] = (K[c] || 0) + v; };
    var daNhom = {};
    Object.keys(kh.nhom).forEach(function (code) {
      var g = kh.nhom[code], c = catOf(g.name); if (!c) return;
      if (ktR(g) !== null) { cong(c, ktR(g)); daNhom[code] = true; return; }
      var con = kh.detail.filter(function (r) { return String(r.parent_code) === code && ktR(r) !== null; });
      if (con.length) { con.forEach(function (r) { cong(c, ktR(r)); }); daNhom[code] = true; }
    });
    kh.detail.forEach(function (r) { if (daNhom[String(r.parent_code)]) return; var v = ktR(r); if (v !== null) cong(r._cat || 'KHAC', v); });
    S.ktKhoan = K;
    var rT = cp.filter(function (r) { var t = String(r.name || '').toLowerCase(); return r.code === 'TONG' || t.indexOf('tổng') === 0 || t.indexOf('tong') === 0; })[0];
    S.ktTong = rT && ktR(rT) !== null ? ktR(rT) : (has(pb0.kt.tong_kt) ? num(pb0.kt.tong_kt) : null);
  })();
  // Câu nhận xét chuẩn rút từ các báo cáo thẩm tra đã ban hành (Nhà khách Tỉnh ủy, Đình Trường Đông, Đài PTTH, Đường Nguyễn Tất Thành)
  var hinhThuc = [];
  (d.hd || []).forEach(function (r) { var h = String(r.selection_method || '').trim(); if (!h || /hợp đồng|trọn gói|đơn giá|theo thời gian|chi phí cộng phí/i.test(h) || !/thầu|chào hàng|mua sắm|tự thực hiện|cộng đồng|đặt hàng|đàm phán|lựa chọn/i.test(h)) return; h = h.charAt(0).toUpperCase() + h.slice(1).toLowerCase(); if (hinhThuc.indexOf(h) < 0) hinhThuc.push(h); });
  // Phát hiện ghi bằng mã kỹ thuật không dấu (GOI KHONG CO TRONG KHLCNT, THIEU HO SO NHOM …): chỉ đưa vào sheet Phát hiện (nội bộ) của phụ lục, không vào báo cáo (người dùng chốt 10/12/2026)
  var laMaKyThuat = function (t) { return /\b[A-Z]{2,}(?: [A-Z0-9]{2,}){2,}\b/.test(String(t || '')); };
  var fl12 = theoMa(/^R(08|09|11)$/).filter(function (f) { var id = String(f.finding_id); if (/\|danh-muc-\d+$/.test(id)) return /DAN CHIEU MAU THUAN/.test(String(f.message)); if (f.rule_id === 'R11' && /\|thieu-ngay$/.test(id)) return false; return laKhacDA(f) || !/\|(chua-co-cot-tham-tra|phan-bo-\d+|don-vi-.*|vat-tu-ton-dong|mau-06-chua-doc)$/.test(id); });
  S.an12 = fl12.filter(function (f) { return laMaKyThuat(S.vietLai(f)); });
  S.fl12 = fl12.filter(function (f) { return !laMaKyThuat(S.vietLai(f)); });
  var anCo = function (re) { return S.an12.some(function (f) { return re.test(String(f.message || '')); }); };
  var XEM_PH = ' [CẦN KIỂM TRA: xem sheet Phát hiện (nội bộ) của phụ lục]';
  var dsLoai = function (re) { var o = [], co = {}; S.dm.forEach(function (v) { if (!re.test(String(v.loai)) || !has(v.so)) return; var k = soChuan(v.so); if (co[k]) return; co[k] = 1; o.push(v); }); return o.sort(function (a, b) { return ngaySo(S.ngayVB(a)) - ngaySo(S.ngayVB(b)); }); };
  var tenLoai = function (v) { return /NQ-|\/NQ/i.test(String(v.so)) ? 'Nghị quyết' : /QĐ/.test(String(v.so)) ? 'Quyết định' : 'Văn bản'; };
  var ganCQ = function (cq) { return chuThuong(String(cq || '').trim()).replace(/^(HĐND|UBND) (tỉnh|huyện|xã|phường|thành phố|thị xã) .+$/, '$1 $2'); };
  var hoanThanh = has(da.ngay_hoan_thanh) ? da.ngay_hoan_thanh : da.hoan_thanh;
  // 1.2: các gạch đầu dòng của mẫu, nêu cụ thể số, ngày văn bản (lối báo cáo đã ban hành)
  S.nx12 = function (tt) {
    if (/Trình tự lập và duyệt văn bản/.test(tt)) {
      var cq = [];
      dsLoai(/^(chu_truong|phe_duyet_du_an|dieu_chinh_du_an|ke_hoach_lcnt|ket_qua_lcnt|du_toan|dieu_chinh)$/).forEach(function (v) { var c = ganCQ(v.co_quan); if (c && cq.map(function (x) { return x.toLowerCase(); }).indexOf(c.toLowerCase()) < 0) cq.push(c); });
      var hang = function (c) { return /^HĐND/.test(c) ? 0 : /^UBND/.test(c) ? 1 : 2; };
      cq.sort(function (a, b) { return hang(a) - hang(b); });
      return 'Hồ sơ pháp lý của dự án được lập, thẩm định và phê duyệt đầy đủ theo các bước quy định tại Phụ lục 01 đính kèm. Các văn bản pháp lý được ban hành bởi các cấp có thẩm quyền' + (cq.length ? ' (' + cq.join(', ') + ')' : '') + ' đúng quy định của pháp luật về đầu tư công và xây dựng.' + (anCo(/NHOM [1-4]\b|CHU TRUONG|TO TRINH|THAM DINH/) ? XEM_PH : '');
    }
    if (/trình tự đầu tư công/.test(tt) && S.vuotTMDT > 0) return 'Tổng dự toán các khoản mục (' + fmt(S.sumDT) + ' đồng) lớn hơn tổng mức đầu tư được duyệt (' + fmt(S.tmdtI) + ' đồng), chênh lệch ' + fmt(S.vuotTMDT) + ' đồng: kiểm tra việc chủ đầu tư phê duyệt dự toán phát sinh, sử dụng chi phí dự phòng làm thay đổi cơ cấu tổng mức đầu tư hoặc tăng quy mô mà chưa được người quyết định đầu tư điều chỉnh dự án theo quy định. [CẦN KIỂM TRA]';
    if (/trình tự đầu tư công/.test(tt)) {
      var ct = ganSo(S.chuTruong), dc = has(da.qd_dieu_chinh_du_an) ? tachQD(da.qd_dieu_chinh_du_an) : null;
      var pd = S.qdDAinfo ? 'Quyết định số ' + S.qdDAinfo.so + (S.qdDAinfo.ngay ? ' ngày ' + ngayVN(S.qdDAinfo.ngay) : '') : '';
      return 'Công tác lập, thẩm định, phê duyệt chủ trương đầu tư' + (ct ? ' (' + ct + ')' : '') + ', phê duyệt ' + (S.laBCKTKT ? 'Báo cáo kinh tế - kỹ thuật' : 'dự án') + (pd ? ' (' + pd + ')' : '') + (dc ? ', điều chỉnh dự án (Quyết định số ' + dc.so + (dc.ngay ? ' ngày ' + ngayVN(dc.ngay) : '') + ')' : '') + ' và tổ chức thực hiện đến khi hoàn thành đưa vào sử dụng' + (has(hoanThanh) ? ' (ngày ' + ngayVN(fmtDate(hoanThanh)) + ')' : '') + ' cơ bản thực hiện theo quy định của Luật Đầu tư công, pháp luật xây dựng và các quy định có liên quan' + (S.fl12.length ? ', trừ các nội dung nêu dưới đây' : '') + '; có các biên bản nghiệm thu, biên bản thanh lý tương ứng với từng giai đoạn (chi tiết tại Phụ lục 01).' + (anCo(/NGHIEM THU|NHOM [7-9]\b|KHOI CONG|BAN GIAO/) ? XEM_PH : '');
    }
    if (/trình tự đấu thầu/.test(tt)) {
      var kh = dsLoai(/^ke_hoach_lcnt$/).map(function (v) { return tenLoai(v) + ' ' + soNgay(v); });
      return 'Công tác lựa chọn nhà thầu cho ' + (S.goiDS.length ? S.goiDS.length + ' gói thầu' : 'các gói thầu') + ' giai đoạn chuẩn bị đầu tư và thực hiện dự án được thực hiện đúng trình tự, thủ tục theo quy định của Luật Đấu thầu. Kế hoạch lựa chọn nhà thầu' + (kh.length ? ' (' + kh.join('; ') + ')' : '') + ' được phê duyệt đúng thẩm quyền. Hình thức lựa chọn nhà thầu' + (hinhThuc.length ? ' (' + hinhThuc.join(', ').toLowerCase() + ')' : '') + ' phù hợp với hạn mức và tính chất từng gói thầu; giá trúng thầu không vượt giá gói thầu được duyệt.' + (anCo(/KHLCNT|KQLCNT|LUA CHON NHA THAU|DAU THAU|NHOM [56]\b/) ? XEM_PH : '');
    }
    if (/về hợp đồng/.test(tt)) {
      // đếm hợp đồng như Phụ lục 01 (Dung_Phu_Luc): gộp trùng số; số ghi hơi khác nhau (cùng số đầu, cùng năm, cùng giá hoặc cùng bên nhận thầu, chỉ một bên có bản gốc) là một hợp đồng
      var soHD = {}; S.dm.forEach(function (v) { if (/^hop_dong$/.test(String(v.loai)) && has(v.so)) { var k = soChuan(v.so); (soHD[k] = soHD[k] || []).push(v); } });
      var soDau = function (x) { var a = tachSo(x).so.match(/^\s*0*(\d+(?:\.\d+)*[A-Z]?)/i); return a ? a[1] : ''; }, namSo = function (x) { var a = tachSo(x).so.match(/(?:^|\/)((?:19|20)\d{2})(?=\/|$)/); return a ? a[1] : ''; };
      var coBan = function (a) { return a.some(function (v) { return has(v.ban_goc); }); }, kHD = Object.keys(soHD), boK = {};
      kHD.forEach(function (ka) { var a = soHD[ka]; if (boK[ka] || !coBan(a)) return; kHD.forEach(function (kb) { var b = soHD[kb]; if (kb === ka || boK[kb] || coBan(b) || !soDau(a[0].so) || soDau(a[0].so) !== soDau(b[0].so) || namSo(a[0].so) !== namSo(b[0].so)) return;
        var cung = b.some(function (v) { return a.some(function (w) { return (num(v.gia_tri_vnd) && num(v.gia_tri_vnd) === num(w.gia_tri_vnd)) || (benB(v.co_quan) && benB(v.co_quan).toLowerCase() === benB(w.co_quan).toLowerCase()); }); });
        if (cung) boK[kb] = 1; }); });
      var nHD = kHD.filter(function (k) { return !boK[k]; }).length, dcG = [];
      S.goiDS.forEach(function (g) {
        var pl = (g.phu_luc || []).filter(function (q) { return num(q.gia_truoc) && num(q.gia_sau) && num(q.gia_truoc) !== num(q.gia_sau); });
        if (pl.length) dcG.push('Hợp đồng số ' + hdCua(g) + ' (' + S.tenGoiThuong(g) + ') được điều chỉnh giá tại ' + pl.map(function (q) { var v = S.timVB(q.nguon, /^phu_luc/); return 'phụ lục hợp đồng số ' + tachSo(q.nguon).so + (v && S.ngayVB(v) ? ' ngày ' + S.ngayVB(v) : '') + ' từ ' + fmt(q.gia_truoc) + ' đồng thành ' + fmt(q.gia_sau) + ' đồng'; }).join('; '));
      });
      var nqd = pb && pb.qd_du_an && pb.qd_du_an.ngay ? pb.qd_du_an.ngay : '';
      // Hợp đồng khảo sát, lập, thẩm tra dự án ký trước khi duyệt dự án là đúng giai đoạn; chỉ nêu hợp đồng thực hiện dự án (thi công, thiết bị, giám sát, QLDA…) ký trước ngày duyệt
      var laCBDT = function (g) { return /khảo sát|nghiên cứu khả thi|tiền khả thi|kinh tế\s*-?\s*kỹ thuật|BCNCKT|BCKTKT|chủ trương|thẩm định giá/i.test(String(g.ten || '') + ' ' + String(hdCua(g) || '')); };
      var truoc = nqd ? S.goiDS.filter(function (g) { return g.hd_ngay && g.hd_ngay < nqd && hdCua(g) && !laCBDT(g); }) : [];
      return 'Các hợp đồng kinh tế' + (nHD ? ' (' + nHD + ' hợp đồng, chi tiết tại Phụ lục 01)' : '') + ' được ký kết theo kết quả lựa chọn nhà thầu; hình thức hợp đồng phù hợp với kế hoạch lựa chọn nhà thầu và quyết định phê duyệt kết quả lựa chọn nhà thầu.' + (dcG.length ? ' ' + dcG.join('. ') + '.' : '') + (truoc.length ? ' ' + truoc.map(function (g) { return 'Hợp đồng số ' + hdCua(g) + ' (' + S.tenGoiThuong(g) + ') ký ngày ' + ngayVN(g.hd_ngay); }).join('; ') + ' trước ngày phê duyệt dự án' + (S.qdDAinfo ? ' (Quyết định số ' + S.qdDAinfo.so + (S.qdDAinfo.ngay ? ' ngày ' + ngayVN(S.qdDAinfo.ngay) : '') + ')' : '') + '; đề nghị chủ đầu tư giải trình.' + KT : '') + (anCo(/HOP DONG|PHU LUC/) ? XEM_PH : '');
    }
    return null;
  };
  // khoản mục vượt cơ cấu tổng mức đầu tư (cột TMĐT, thiếu thì dự toán)
  var tmC = function (c) { return num(kh.K[c].tmdt_vnd) ? num(kh.K[c].tmdt_vnd) : num(kh.K[c].approved_budget_vnd); };
  // khoản mục quyết toán cao hơn cơ cấu tổng mức đầu tư (gộp thiết bị vào xây dựng khi chủ đầu tư quyết toán chung)
  S.vuotCoCau = function () {
    var vtC = function (c) { return num(kh.K[c].verified_settlement_vnd); }, gopTB = vtC('TB') === 0 && tmC('TB') > 0 && vtC('XD') > 0;
    var vuotCC = CATS.filter(function (c) { return !(gopTB && (c === 'XD' || c === 'TB')) && tmC(c) > 0 && vtC(c) > tmC(c); }).map(function (c) { return CAT_TEN[c].toLowerCase() + ' ' + fmt(vtC(c)) + ' đồng so với ' + fmt(tmC(c)) + ' đồng'; });
    if (gopTB && vtC('XD') > tmC('XD') + tmC('TB')) vuotCC.unshift('chi phí xây dựng và thiết bị ' + fmt(vtC('XD')) + ' đồng so với ' + fmt(tmC('XD') + tmC('TB')) + ' đồng');
    return vuotCC;
  };
  S.sinhNhanXet = function (sec) {
    if (sec === '1.2') return dongFl(S.fl12);
    if (sec === '2.3') {
      var tn = vn.reduce(function (a, v) { return a + num(v.von_thanh_toan_vnd); }, 0);
      var giaiNgan = has(da.da_giai_ngan_vnd) ? num(da.da_giai_ngan_vnd) : (vn.length ? tn : null);
      var r = [];
      // Chủ đầu tư quyết toán chung thiết bị trong xây dựng (khoản thiết bị không có giá trị): so chung xây dựng + thiết bị với cơ cấu TMĐT
      var vuotCC = S.vuotCoCau();
      var nguon = nv.length ? nv.map(function (x) { return String(x.nguon_von || '').trim(); }).filter(Boolean).join(', ') : '';
      r.push('- ' + (vuotCC.length ? 'Cơ cấu vốn đầu tư thực hiện có khoản mục cao hơn cơ cấu tổng mức đầu tư được duyệt (' + vuotCC.join('; ') + ')' : 'Cơ cấu vốn đầu tư thực hiện phù hợp với quyết định phê duyệt') + '; nguồn vốn sử dụng' + (nguon ? ' là ' + nguon.charAt(0).toLowerCase() + nguon.slice(1) : '') + ' đúng quy định; giá trị quyết toán sau thẩm tra là ' + fmt(S.tTT) + ' đồng, ' + (S.tTT <= S.tTMDT ? 'không vượt tổng mức đầu tư được duyệt (' + fmt(S.tTMDT) + ' đồng).' : 'vượt tổng mức đầu tư được duyệt (' + fmt(S.tTMDT) + ' đồng) là ' + fmt(S.tTT - S.tTMDT) + ' đồng.') + (vuotCC.length || S.tTT > S.tTMDT ? KT : ''));
      var nam = vn.filter(function (v) { return num(v.von_thanh_toan_vnd); }).map(function (v) { return 'năm ' + v.nam + ' giải ngân ' + fmt(v.von_thanh_toan_vnd) + ' đồng'; });
      var tu = has(da.tam_ung_vnd) ? num(da.tam_ung_vnd) : null, khop = giaiNgan !== null && vn.length && tn === giaiNgan;
      r.push('- Theo Mẫu số 03/QTDA, chủ đầu tư đã đối chiếu số liệu với Kho bạc Nhà nước khu vực XIV: số vốn đã giải ngân lũy kế từ khởi công là ' + (giaiNgan === null ? '[CẦN BỔ SUNG: Mẫu 03/QTDA]' : fmt(giaiNgan) + ' đồng') + (nam.length ? ' (trong đó ' + nam.join('; ') + ')' : '') + '; ' + (tu === null ? 'số dư tạm ứng [CẦN BỔ SUNG: tam_ung_vnd]' : tu === 0 ? 'số dư tạm ứng bằng 0 đồng' : 'số dư tạm ứng chưa thu hồi là ' + fmt(tu) + ' đồng' + KT) + (khop ? ', số liệu đối chiếu giữa chủ đầu tư và cơ quan thanh toán khớp đúng.' : (vn.length && giaiNgan !== null ? '; tổng vốn thanh toán qua các năm (' + fmt(tn) + ' đồng) khác số giải ngân lũy kế, chênh lệch ' + fmt(tn - giaiNgan) + ' đồng.' + KT : '.')));
      if (vn.length) {
        var vuotKH = vn.filter(function (v) { return has(v.von_bo_tri_vnd) && num(v.von_thanh_toan_vnd) > num(v.von_bo_tri_vnd); });
        r.push('- Việc quản lý và sử dụng vốn đầu tư công của dự án đúng mục đích, đúng đối tượng' + (vuotKH.length ? '; ' + vuotKH.map(function (v) { return 'năm ' + v.nam + ' thanh toán ' + fmt(v.von_thanh_toan_vnd) + ' đồng, vượt vốn kế hoạch ' + fmt(v.von_bo_tri_vnd) + ' đồng'; }).join('; ') + KT : ', trong phạm vi kế hoạch vốn được giao') + '; công tác thanh toán vốn thực hiện qua Kho bạc Nhà nước theo trình tự, hồ sơ quy định.');
      }
      if (has(da.qd_dieu_chinh_du_an)) r.push('- Dự án được điều chỉnh tại ' + veViec(tachQD(da.qd_dieu_chinh_du_an), true) + '.');
      if (giaiNgan !== null && giaiNgan !== S.tPaid) r.push('- Số đã thanh toán theo bảng chi phí (' + fmt(S.tPaid) + ' đồng) khác số giải ngân theo Mẫu số 03/QTDA (' + fmt(giaiNgan) + ' đồng), chênh lệch ' + fmt(S.tPaid - giaiNgan) + ' đồng.' + KT);
      return r.concat(dongFl(theoMa(/^R05$/)));
    }
    if (sec === '7') return has(da.ket_luan_thanh_tra) ? [String(da.ket_luan_thanh_tra) + KT] : [];
    return ['[CẦN KIỂM TRA: chuyên viên nhận xét]'];
  };
  // ---- 3.x: nhận xét từng khoản mục theo lối báo cáo đã ban hành (hợp đồng, phụ lục, nghiệm thu, so với dự toán); mỗi phần tử một đoạn ----
  var BANG_PHI = [[5, 0.57], [10, 0.39], [50, 0.285], [100, 0.225], [500, 0.135], [1000, 0.09], [10000, 0.048]];
  S.tinhPhi = function (x) {
    var g = x / 1e9, tl = BANG_PHI[BANG_PHI.length - 1][1], noi = false;
    if (g <= BANG_PHI[0][0]) tl = BANG_PHI[0][1];
    else for (var i = 1; i < BANG_PHI.length; i++) if (g <= BANG_PHI[i][0]) { var gb = BANG_PHI[i - 1][0], nb = BANG_PHI[i - 1][1], ga = BANG_PHI[i][0], na = BANG_PHI[i][1]; tl = nb - (nb - na) * (g - gb) / (ga - gb); noi = g < ga; break; }
    return { tl: tl, noi: noi, phi: Math.max(Math.floor(x * tl / 100 / 1000) * 1000, 500000), toiThieu: Math.floor(x * tl / 100 / 1000) * 1000 < 500000 };
  };
  var tlText = function (tl) { return String(Math.round(tl * 1e6) / 1e6).replace('.', ','); };
  var LA_PHI = /thẩm tra,? (và )?phê duyệt quyết toán|thẩm tra phê duyệt quyết toán|phí thẩm tra quyết toán/i;
  var soVoiDT = function (v, dt) { return dt > 0 ? (v <= dt ? ', không vượt dự toán được duyệt (' + fmt(dt) + ' đồng)' : ', vượt dự toán được duyệt (' + fmt(dt) + ' đồng) là ' + fmt(v - dt) + ' đồng' + KT) : ''; };
  var tenThuong = function (t) { t = thuongHoaTen(String(t || '').replace(/^\s*[-+]\s*/, '').replace(/^chi phí\s+/i, '').trim(), [S.ten]); return t.charAt(0).toLowerCase() + t.slice(1); };
  // gói gồm cả xây dựng và thiết bị: dòng của gói thuộc cả hai khoản mục
  var catDong = {}; kh.detail.forEach(function (r) { catDong[khoaR(r)] = r; });
  var dongGoi = function (g, cat) { return (g.dong || []).map(function (k) { return catDong[k]; }).filter(function (r) { return r && (!cat || r._cat === cat); }); };
  var laXDTB = function (g) { return dongGoi(g, 'XD').length > 0 && dongGoi(g, 'TB').length > 0; };
  var tong = function (rs, f) { return rs.reduce(function (a, r) { return a + num(r[f]); }, 0); };
  var ccCua = function (g) { return S.ccDS.filter(function (c) { return (c.hop_dong && hdCua(g) && String(c.hop_dong) === hdCua(g)) || (c.goi && g.ma && String(c.goi) === String(g.ma)); })[0] || null; };
  // một gói thầu: giá hợp đồng, phụ lục, giá trị đề nghị, căn cứ nghiệm thu/thanh lý, kết quả thẩm tra
  var doanGoi = function (g, tbChung) {
    var rs = dongGoi(g), qtG = tong(rs, 'cdt_settlement_vnd'), ttG = tong(rs, 'verified_settlement_vnd'), gia = num(g.gia_ap_dung_vnd), giaCuoi = num(g.gia_cuoi_vnd) || gia;
    var pl = S.moTaPL(g), kt = (g.ket_thuc || []).filter(function (e) { return num(e.gia) === qtG; })[0];
    var t = 'Giá trị của ' + S.tenGoiThuong(g) + ' (' + S.hdMo(g) + ') là ' + fmt(gia) + ' đồng' + (pl ? '; ' + pl : '') + (tbChung ? ', bao gồm cả chi phí thiết bị' : '') + '. ';
    t += 'Giá trị chủ đầu tư đề nghị quyết toán là ' + fmt(qtG) + ' đồng' + (kt ? ' căn cứ ' + (kt.loai === 'thanh_ly' ? 'biên bản thanh lý hợp đồng' : 'biên bản nghiệm thu khối lượng hoàn thành') + (kt.so ? ' số ' + kt.so : '') + (kt.ngay ? ' ngày ' + ngayVN(fmtDate(kt.ngay)) : '') : '');
    if (giaCuoi && qtG !== giaCuoi) t += ', ' + (qtG < giaCuoi ? 'thấp' : 'cao') + ' hơn giá hợp đồng' + (giaCuoi !== gia ? ' sau phụ lục' : '') + ' ' + fmt(Math.abs(giaCuoi - qtG)) + ' đồng' + (kt ? '' : ' [CẦN KIỂM TRA: đối chiếu biên bản nghiệm thu, thanh lý hợp đồng]');
    t += '. ' + (ttG === qtG ? 'Giá trị sau thẩm tra bằng với giá trị đề nghị quyết toán của chủ đầu tư.' : 'Giá trị sau thẩm tra là ' + fmt(ttG) + ' đồng, ' + (ttG > qtG ? 'tăng ' : 'giảm ') + fmt(Math.abs(ttG - qtG)) + ' đồng so với đề nghị.');
    return t;
  };
  // một dòng gói trong khoản mục nhiều gói: chỉ nêu khi giá trị đề nghị khác giá hợp đồng
  var lechGoi = function (g, khoaK) {
    var rs = (g.dong || []).filter(function (k) { return khoaK[k]; }).map(function (k) { return khoaK[k]; });
    var qtG = tong(rs, 'cdt_settlement_vnd'), gia = num(g.gia_ap_dung_vnd), giaCuoi = num(g.gia_cuoi_vnd) || gia;
    if (!gia || qtG === giaCuoi) return null;
    var kt = (g.ket_thuc || []).filter(function (e) { return num(e.gia) === qtG; })[0], pl = S.moTaPL(g);
    return '+ ' + S.tenGoiThuong(g).replace(/^g/, 'G') + ' (' + S.hdMo(g) + '): giá hợp đồng ' + fmt(gia) + ' đồng' + (pl ? '; ' + pl : '') + '; giá trị đề nghị quyết toán ' + fmt(qtG) + ' đồng, ' + (qtG < giaCuoi ? 'thấp' : 'cao') + ' hơn giá hợp đồng' + (giaCuoi !== gia ? ' sau phụ lục' : '') + ' ' + fmt(Math.abs(giaCuoi - qtG)) + ' đồng' + (kt ? ' (quyết toán theo ' + (kt.loai === 'thanh_ly' ? 'biên bản thanh lý hợp đồng' : 'biên bản nghiệm thu khối lượng hoàn thành') + (kt.so ? ' số ' + kt.so : '') + (kt.ngay ? ' ngày ' + ngayVN(fmtDate(kt.ngay)) : '') + ').' : '; nguyên nhân: [CẦN BỔ SUNG: đối chiếu biên bản nghiệm thu, thanh lý hợp đồng].' + KT);
  };
  S.nhanXetKhoan = function (cat) {
    if (!cat) return ['[CẦN KIỂM TRA: cán bộ thẩm tra nhận xét]'];
    var k = S.K[cat];
    if (!k.co) return ['Dự án không phát sinh chi phí này.'];
    var qt = num(k.cdt_settlement_vnd), tt = num(k.verified_settlement_vnd), dt = num(k.approved_budget_vnd);
    var khoaK = {}; k.rows.forEach(function (r) { khoaK[khoaR(r)] = r; });
    var goiK = S.goiDS.filter(function (g) { return (g.dong || []).some(function (kk) { return khoaK[kk]; }); });
    var a = fl.filter(function (f) { var p = String(f.finding_id).split('|'), kk = p.slice(2).join('|'); var ma = {}; k.rows.forEach(function (r) { ma[String(r.code || '') + '-' + String(r.name || '').slice(0, 30)] = true; }); return (/^R0[1-6]$/.test(f.rule_id) && ma[kk]) || (f.rule_id === 'R09' && /^don-vi-/.test(kk) && ma[kk.replace(/^don-vi-/, '')]); });
    a = a.filter(function (f) { return !(f.rule_id === 'R01' && a.some(function (g) { return g.rule_id === 'R04' && String(g.finding_id).split('|').slice(2).join('|') === String(f.finding_id).split('|').slice(2).join('|'); })); });
    var lyDo = []; k.rows.forEach(function (r) { var v = String(r.variance_reason || '').trim(); if (v && lyDo.indexOf(v) < 0) lyDo.push(v); });
    var out = [];
    // lý do khi giá trị thẩm tra khác đề nghị: phát hiện đã quyết (R01, R05, R06 có số thay thế), ghi chú của chuyên viên ở Raw
    var lyDoTT = function () { var x = a.filter(function (f) { return f.rule_id !== 'R02' && f.rule_id !== 'R04'; }); return lyDo.length ? lyDo.join('; ') : x.length === 1 ? S.vietLai(x[0]).replace(/^[^:]+:\s*/, '') : x.length ? x.map(function (f) { return S.vietLai(f); }).join(' ') : '[CẦN BỔ SUNG]'; };
    if (cat === 'KHAC') {
      var phiR = k.rows.filter(function (r) { return LA_PHI.test(String(r.name || '')); })[0];
      if (phiR) {
        var p = S.tinhPhi(S.tCDT), de = num(phiR.cdt_settlement_vnd), tp = num(phiR.verified_settlement_vnd);
        var s = 'Qua thẩm tra, xác định lại chi phí thẩm tra, phê duyệt quyết toán theo điểm c khoản 1 Điều 20 Nghị định số 193/2026/NĐ-CP: giá trị quyết toán chủ đầu tư đề nghị ' + fmt(S.tCDT) + ' đồng, tỷ lệ ' + (p.noi ? 'nội suy ' : '') + 'là ' + tlText(p.tl) + '%; chi phí thẩm tra, phê duyệt quyết toán = ' + tlText(p.tl) + '% × ' + fmt(S.tCDT) + ' đồng = ' + fmt(p.phi) + ' đồng' + (p.toiThieu ? ' (mức tối thiểu 500.000 đồng)' : '');
        if (tp !== p.phi) s += '; sau khi áp dụng hệ số điều chỉnh theo khoản 1 Điều 20 (điểm d, đ, e), giá trị thẩm tra là ' + fmt(tp) + ' đồng' + KT;
        s += ' (' + (tp === de ? 'bằng' : (tp > de ? 'tăng ' : 'giảm ') + fmt(Math.abs(tp - de)) + ' đồng so với') + ' giá trị chủ đầu tư đề nghị là ' + fmt(de) + ' đồng), không vượt mức tối đa theo quy định.';
        out.push(s);
      }
      var nhan = k.rows.filter(function (r) { return r !== phiR && num(r.cdt_settlement_vnd) > 0 && num(r.verified_settlement_vnd) === num(r.cdt_settlement_vnd); });
      var khac = k.rows.filter(function (r) { return r !== phiR && num(r.verified_settlement_vnd) !== num(r.cdt_settlement_vnd); });
      var khong = k.rows.filter(function (r) { return r !== phiR && !num(r.cdt_settlement_vnd) && !num(r.verified_settlement_vnd); });
      if (nhan.length) {
        out.push('Các khoản chi phí khác được chấp nhận theo đề nghị của chủ đầu tư gồm:');
        nhan.forEach(function (r) { var g = S.goiCuaDong(r)[0], dr = num(r.approved_budget_vnd); out.push('+ ' + tenThuong(r.name).charAt(0).toUpperCase() + tenThuong(r.name).slice(1) + ': ' + fmt(r.verified_settlement_vnd) + ' đồng' + (g && hdCua(g) ? ' (' + S.hdMo(g) + ')' : '') + (dr ? soVoiDT(num(r.verified_settlement_vnd), dr) : '') + ';'); });
        out[out.length - 1] = out[out.length - 1].replace(/;$/, '.');
      }
      khac.forEach(function (r) { var v = num(r.verified_settlement_vnd), c = num(r.cdt_settlement_vnd); out.push('Khoản ' + tenThuong(r.name) + ': giá trị thẩm tra ' + fmt(v) + ' đồng, ' + (v > c ? 'tăng ' : 'giảm ') + fmt(Math.abs(v - c)) + ' đồng so với đề nghị (' + fmt(c) + ' đồng), lý do: ' + lyDoTT() + KT); });
      if (khong.length) out.push('Các khoản chi phí khác không phát sinh/không đề nghị quyết toán: ' + khong.map(function (r) { return tenThuong(r.name); }).join(', ') + '.');
      out.push('Giá trị chi phí khác sau thẩm tra ' + fmt(tt) + ' đồng, ' + (tt === qt ? 'bằng giá trị đề nghị' : (tt > qt ? 'tăng ' : 'giảm ') + fmt(Math.abs(tt - qt)) + ' đồng so với đề nghị (' + fmt(qt) + ' đồng)') + soVoiDT(tt, dt) + '.');
      return out;
    }
    // gói thi công xây dựng và lắp đặt thiết bị: chi phí thiết bị tách theo phần thiết bị của giá hợp đồng (quy tắc R12, chốt 10/12/2026)
    var gXT = goiK.filter(laXDTB)[0] || null;
    if (gXT && (cat === 'XD' || cat === 'TB')) {
      var xdR = dongGoi(gXT, 'XD'), tbR = dongGoi(gXT, 'TB');
      var xdQT = tong(xdR, 'cdt_settlement_vnd'), xdTT = tong(xdR, 'verified_settlement_vnd'), tbQT = tong(tbR, 'cdt_settlement_vnd'), tbTT = tong(tbR, 'verified_settlement_vnd');
      var tach = tbTT > tbQT && xdTT < xdQT && xdTT + tbTT === xdQT + tbQT, cc = ccCua(gXT), canhBao = cc && cc.luu_y ? ' [CẦN KIỂM TRA: ' + String(cc.luu_y).replace(/[.;]\s*$/, '') + ']' : '';
      var tongG = xdQT + tbQT, dtTB = num(S.K.TB.approved_budget_vnd);
      if (cat === 'XD') {
        out.push(doanGoi(gXT, tbQT === 0 || tach));
        // giá trúng thầu tách theo cơ cấu giá hợp đồng: phần xây dựng = giá gói thầu - phần thiết bị (E4, chốt 12/12/2026)
        var tbP = cc && num(cc.tb) ? num(cc.tb) : tbTT, giaG = num(gXT.gtt) || num(gXT.gia_ap_dung_vnd);
        if (tach && giaG > tbP && tbP > 0) out.push('Giá trúng thầu của gói thầu là ' + fmt(giaG) + ' đồng, trong đó giá trúng thầu đối với phần xây dựng là ' + fmt(giaG - tbP) + ' đồng và đối với phần thiết bị là ' + fmt(tbP) + ' đồng.');
        if (tach) out.push('Qua thẩm tra, tách chi phí thiết bị ' + fmt(tbTT - tbQT) + ' đồng (phần thiết bị của giá hợp đồng) sang khoản mục chi phí thiết bị để phù hợp cơ cấu tổng mức đầu tư được duyệt; giá trị chi phí xây dựng sau thẩm tra ' + fmt(tt) + ' đồng, giảm ' + fmt(qt - tt) + ' đồng so với đề nghị' + soVoiDT(tt, dt) + '.' + canhBao);
        else if (tbQT === 0 && dtTB > 0) out.push('Chủ đầu tư đề nghị quyết toán chung chi phí thiết bị trong chi phí xây dựng; giá trị chi phí xây dựng sau thẩm tra ' + fmt(tt) + ' đồng (gồm cả thiết bị)' + soVoiDT(tt, dt + dtTB).replace('dự toán được duyệt', 'dự toán chi phí xây dựng và chi phí thiết bị được duyệt') + '.');
        else if (tt !== xdTT || qt !== xdQT) out.push('Giá trị chi phí xây dựng sau thẩm tra ' + fmt(tt) + ' đồng' + (tt === qt ? ', bằng giá trị đề nghị' : ', ' + (tt > qt ? 'tăng ' : 'giảm ') + fmt(Math.abs(tt - qt)) + ' đồng so với đề nghị') + soVoiDT(tt, dt) + '.');
        else out.push('Giá trị chi phí xây dựng sau thẩm tra ' + fmt(tt) + ' đồng' + soVoiDT(tt, dt).replace(/^, /, ', ') + '.');
      } else {
        if (tach) out.push('Chi phí thiết bị thuộc phạm vi ' + S.tenGoiThuong(gXT) + ', chủ đầu tư đề nghị chung trong chi phí xây dựng. Qua thẩm tra, xác định chi phí thiết bị ' + fmt(tt) + ' đồng theo phần thiết bị của giá hợp đồng, tăng ' + fmt(tt - qt) + ' đồng so với đề nghị (do phân loại lại khoản mục)' + soVoiDT(tt, dt) + '; tổng giá trị ' + S.tenGoiThuong(gXT) + ' (' + fmt(tongG) + ' đồng) không thay đổi.' + canhBao);
        else if (tbQT === 0) out.push('Chi phí thiết bị thuộc phạm vi ' + S.tenGoiThuong(gXT) + ' (' + S.hdMo(gXT) + '), chủ đầu tư đề nghị quyết toán chung trong chi phí xây dựng' + (tt ? '' : '; khoản mục chi phí thiết bị không có giá trị quyết toán') + '.');
        else out.push(doanGoi(gXT, false));
      }
      if (tt !== qt && !tach) out.push('Giá trị sau thẩm tra ' + (tt > qt ? 'cao' : 'thấp') + ' hơn giá trị quyết toán của chủ đầu tư ' + fmt(Math.abs(tt - qt)) + ' đồng, lý do: ' + lyDoTT() + KT);
      return out;
    }
    // khoản mục một gói thầu (thi công, quản lý dự án…): nêu hợp đồng, phụ lục, căn cứ quyết toán
    if (goiK.length === 1 && k.rows.length === 1) {
      out.push(doanGoi(goiK[0], false).replace(/\.$/, '') + (dt ? soVoiDT(tt, dt).replace(/^, /, '; giá trị sau thẩm tra ') : '') + '.');
    } else {
      var ds = k.rows.map(function (r) { return tenThuong(r.name) + ' ' + fmt(r.verified_settlement_vnd) + ' đồng'; });
      out.push('Giá trị thẩm tra ' + (tt === qt ? 'bằng giá trị đề nghị ' + fmt(tt) + ' đồng' : (tt > qt ? 'cao' : 'thấp') + ' hơn giá trị đề nghị (' + fmt(qt) + ' đồng) là ' + fmt(Math.abs(tt - qt)) + ' đồng') + (k.rows.length > 1 ? ' (gồm ' + (goiK.length > 1 ? goiK.length + ' gói thầu, ' : '') + k.rows.length + ' khoản: ' + ds.join('; ') + ')' : goiK.length === 1 ? ' (' + S.hdMo(goiK[0]) + ')' : '') + soVoiDT(tt, dt) + '.');
      var lech = []; goiK.forEach(function (g) { var x = lechGoi(g, khoaK); if (x) lech.push(x); });
      if (lech.length) { out.push('Các gói thầu có giá trị đề nghị quyết toán khác giá hợp đồng:'); lech.forEach(function (x) { out.push(x); }); }
      if (!goiK.length && /^(XD|TB|TV)$/.test(cat)) out.push('Giá trúng thầu: [CẦN BỔ SUNG theo quyết định phê duyệt kết quả lựa chọn nhà thầu, hợp đồng và phụ lục hợp đồng].');
    }
    if (tt !== qt) out.push('Giá trị sau thẩm tra ' + (tt > qt ? 'cao' : 'thấp') + ' hơn giá trị quyết toán của chủ đầu tư ' + fmt(Math.abs(tt - qt)) + ' đồng, lý do: ' + lyDoTT() + KT);
    // phát hiện chưa quyết hoặc không trùng với nội dung đã nêu (R02 vượt dự toán, R06 khác giá hợp đồng đã nêu ở trên thì bỏ)
    a.filter(function (f) { return f.rule_id !== 'R02' && f.rule_id !== 'R06' && f.rule_id !== 'R04' && (tt === qt); }).forEach(function (f) { out.push(S.vietLai(f) + (f.status === 'Chấp nhận' ? '' : KT)); });
    return out;
  };
  // ---- Mục 8: nhận xét, kiến nghị theo số liệu (người dùng chốt 10/12/2026: bỏ câu chung chung không có căn cứ) ----
  var coKHLCNT = anCo(/KHLCNT/);
  S.nhanXet8 = function (tt) {
    var cao = fl.filter(function (f) { return f.severity === 'Cao' && f.status !== 'Chấp nhận'; }).length;
    var vePL = S.fl12.length;
    if (/chấp hành quy định về quản lý đầu tư công/.test(tt)) return 'dự án cơ bản thực hiện đúng trình tự, thủ tục theo quy định của Luật Đầu tư công, Luật Xây dựng' + (vePL ? ', trừ các nội dung nêu tại mục 1.2 phần III báo cáo này' : '') + '; ' + (coKHLCNT ? 'có gói thầu chưa thấy trong kế hoạch lựa chọn nhà thầu được duyệt' + XEM_PH : 'các gói thầu được lựa chọn nhà thầu theo kế hoạch lựa chọn nhà thầu được duyệt') + '.';
    if (/quản lý chi phí/.test(tt)) {
      var tachTB = S.K.TB && num(S.K.TB.verified_settlement_vnd) > num(S.K.TB.cdt_settlement_vnd) && S.K.XD && num(S.K.XD.verified_settlement_vnd) < num(S.K.XD.cdt_settlement_vnd);
      var phiR = kh.detail.filter(function (r) { return LA_PHI.test(String(r.name || '')); })[0], phiLai = phiR && num(phiR.verified_settlement_vnd) !== num(phiR.cdt_settlement_vnd);
      var dp = S.K.DP && num(S.K.DP.approved_budget_vnd) > 0 && !num(S.K.DP.verified_settlement_vnd);
      return 'giá trị quyết toán các khoản chi phí phù hợp hợp đồng, biên bản nghiệm thu' + (tachTB ? '; chi phí thiết bị được phân loại lại đúng khoản mục' : '') + (phiLai ? '; chi phí thẩm tra, phê duyệt quyết toán được xác định lại theo Điều 20 Nghị định số 193/2026/NĐ-CP' : '') + '. Tổng giá trị quyết toán ' + fmt(S.tTT) + ' đồng ' + (S.tTT <= S.tTMDT ? 'không vượt tổng mức đầu tư được duyệt (' + fmt(S.tTMDT) + ' đồng, tiết kiệm ' + fmt(S.tTMDT - S.tTT) + ' đồng)' : 'vượt tổng mức đầu tư được duyệt (' + fmt(S.tTMDT) + ' đồng) là ' + fmt(S.tTT - S.tTMDT) + ' đồng' + KT) + (dp ? '; chi phí dự phòng không sử dụng' : '') + '.' + (cao ? ' [CẦN KIỂM TRA: còn ' + cao + ' phát hiện mức Cao chưa xử lý, xem sheet Phát hiện (nội bộ) của Phụ lục]' : '');
    }
    if (/quản lý tài sản/.test(tt)) return 'giá trị tài sản hình thành qua đầu tư ' + fmt(S.ts === null ? S.tTT : S.ts) + ' đồng, bàn giao cho ' + (has(da.don_vi_tiep_nhan) ? String(da.don_vi_tiep_nhan).trim().replace(/[.;]\s*$/, '') : '[CẦN BỔ SUNG: đơn vị tiếp nhận tài sản]') + ' quản lý, sử dụng. Chủ đầu tư phối hợp đơn vị tiếp nhận thực hiện bàn giao hồ sơ, phân loại, hạch toán tài sản theo quy định của pháp luật về quản lý, sử dụng tài sản công.';
    // mẫu cũ tách ba dòng trách nhiệm
    if (/Cấp Quyết định đầu tư/.test(tt)) return S.trachNhiem()[0].replace(/^\+ Cấp Quyết định đầu tư: /, '');
    if (/Chủ đầu tư/.test(tt)) return S.trachNhiem()[1].replace(/^\+ Đối với Chủ đầu tư: /, '');
    if (/tư vấn, nhà thầu/.test(tt) && !/trách nhiệm của từng cấp/.test(tt)) return S.trachNhiem()[2].replace(/^\+ Đối với các đơn vị tư vấn, nhà thầu: /, '');
    if (/Kết quả thực hiện/.test(tt)) return 'dự án hoàn thành, đưa vào sử dụng từ ngày ' + (has(hoanThanh) ? ngayVN(fmtDate(hoanThanh)) : '[CẦN BỔ SUNG: ngày hoàn thành đưa vào sử dụng]') + ', đạt mục tiêu, quy mô đầu tư theo ' + (S.qdDAngan || '[CẦN BỔ SUNG: quyết định phê duyệt dự án]') + '.';
    return '[CẦN KIỂM TRA: chuyên viên nhận xét]';
  };
  // "- Về trách nhiệm của từng cấp …": ba dòng "+" (cấp quyết định đầu tư, chủ đầu tư, tư vấn và nhà thầu); kiến nghị chủ đầu tư bổ sung, giải trình nối sau
  S.trachNhiem = function () {
    var cq = S.qdDAinfo && S.qdDAinfo.cq ? ganCQ(S.qdDAinfo.cq) : '[CẦN BỔ SUNG: cấp quyết định đầu tư]';
    var kh = dsLoai(/^ke_hoach_lcnt$/).some(function (v) { return ganCQ(v.co_quan).toLowerCase() === cq.toLowerCase(); });
    var cn = [];
    if (S.no_tra > 0) cn.push('thanh toán dứt điểm công nợ ' + fmt(S.no_tra) + ' đồng');
    if (S.no_thu > 0) cn.push('thu hồi ' + fmt(S.no_thu) + ' đồng đã thanh toán vượt giá trị quyết toán');
    var o = ['+ Cấp Quyết định đầu tư: ' + cq + ' phê duyệt ' + (S.laBCKTKT ? 'Báo cáo kinh tế - kỹ thuật' : 'dự án') + (kh ? ' và kế hoạch lựa chọn nhà thầu' : '') + ' đúng thẩm quyền.',
      '+ Đối với Chủ đầu tư: chịu trách nhiệm toàn diện về tính chính xác, trung thực của khối lượng, giá trị đề nghị quyết toán và tính pháp lý của hồ sơ; ' + (cn.length ? cn.join('; ') + ' và ' : '') + 'tất toán tài khoản dự án tại Kho bạc Nhà nước khu vực XIV sau khi quyết toán được phê duyệt.',
      '+ Đối với các đơn vị tư vấn, nhà thầu: chịu trách nhiệm về chất lượng công trình, khối lượng thực hiện và tính xác thực của hồ sơ nghiệm thu, hoàn công theo hợp đồng đã ký kết.'];
    S.kienNghi.forEach(function (k) { o.push('+ Đề nghị chủ đầu tư ' + k.charAt(0).toLowerCase() + k.slice(1) + KT); });
    return o;
  };
  // Giá trúng thầu từng khoản mục (bảng 3.x): gói thi công xây dựng và lắp đặt thiết bị tách phần thiết bị theo cơ cấu giá hợp đồng
  // (phần xây dựng = giá trúng thầu của gói - phần thiết bị), như báo cáo đã ban hành (người dùng chốt 12/12/2026, E4)
  S.gtKhoan = function (cat) {
    var k = S.K[cat]; if (!k) return null;
    var v = num(k.winning_bid_or_contract_vnd);
    if (cat === 'XD' || cat === 'TB') S.goiDS.filter(laXDTB).forEach(function (g) {
      var cc = ccCua(g), xdR = dongGoi(g, 'XD'), tbR = dongGoi(g, 'TB');
      var gx = tong(xdR, 'winning_bid_or_contract_vnd'), gtb = tong(tbR, 'winning_bid_or_contract_vnd'), gia = (gx + gtb) || num(g.gtt) || num(g.gia_ap_dung_vnd);
      var tb = cc && num(cc.tb) ? num(cc.tb) : tong(tbR, 'verified_settlement_vnd');
      if (!gia || !tb || tb >= gia) return;
      v += cat === 'XD' ? (gia - tb) - gx : tb - gtb;
    });
    return v || null;
  };
  // Câu "thanh toán qua Kho bạc Nhà nước theo quy định tại …" ở nhận xét mục 2.3: chuyên viên chọn ở phát hiện R15 (ghi 254 hoặc 193 vào y_kien_cv)
  // (người dùng chốt 12/12/2026, G4); chưa chọn thì giữ Nghị định số 254/2025/NĐ-CP như mẫu
  S.ndThanhToan = function () {
    var N254 = 'Nghị định số 254/2025/NĐ-CP ngày 26/9/2025 của Chính phủ', N193 = 'Nghị định số 193/2026/NĐ-CP ngày 01/6/2026 của Chính phủ';
    var f = (d.fl || []).filter(function (x) { return x.rule_id === 'R15' && /\|nghi-dinh-thanh-toan$/.test(String(x.finding_id)); })[0];
    if (!f) return N254;
    var y = String(f.y_kien_cv || '');
    if (/193/.test(y)) return N193;
    if (/254/.test(y)) return N254;
    return N254 + (f.status === 'Chấp nhận' || f.status === 'Bỏ qua' ? '' : KT);
  };
  // hàm dùng chung cho phần điền mẫu ngoặc vuông 12/2026 (dien1212)
  S._h = { dsLoai: dsLoai, ganCQ: ganCQ, tenLoai: tenLoai, soNgay: soNgay, tlText: tlText, LA_PHI: LA_PHI, hdCua: hdCua, veViec: veViec, tachQD: tachQD, tenThuong: tenThuong, theoMa: theoMa, dongFl: dongFl, anCo: anCo, XEM_PH: XEM_PH, soVoiDT: soVoiDT, hoanThanh: hoanThanh, laXDTB: laXDTB, dongGoi: dongGoi, ccCua: ccCua, tong: tong };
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
  sheets.push(thongTinChung(S, d));
  return xlsx(sheets);
}
// ---- Phụ lục hoàn chỉnh (WF-C2, che_do 'bao_cao', luồng xuất 3 bước, người dùng chốt 17/12/2026) ----
// Báo cáo lập CHỈ theo phụ lục chuyên viên đã hoàn chỉnh: từng đoạn lấy ở cột E "Dùng cho báo cáo" sheet Thong_Tin_Chung (ô trống = bỏ đoạn;
// đoạn mẫu không có trong sheet giữ chữ hệ thống, gắn [CẦN KIỂM TRA]); số khoản mục ở bảng Word lấy theo sheet thẩm tra chi tiết (cột theo tiêu đề);
// công nợ, tài sản theo sheet công nợ, phân bổ tài sản. Dự toán, nguồn vốn, vốn theo năm, kiểm toán (không có trong phụ lục) vẫn theo dữ liệu hệ thống.
function docPhuLucHC(buf) {
  // giải mã thực thể XML, kể cả dạng số &#7909; / &#x1EE5; (Excel, thư viện ghi chữ có dấu theo kiểu này)
  var dx = function (t) { return xunesc(String(t).replace(/&#x([0-9a-f]+);/gi, function (m0, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (m0, d) { return String.fromCodePoint(+d); })); };
  var F = {}; unzip(buf).forEach(function (f) { F[f.name] = f.data.toString('utf8'); });
  var at = function (s, k) { var m = s.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? dx(m[1]) : null; };
  var chu = function (x) { var s = '', re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, m; while ((m = re.exec(x))) s += dx(m[1]); return s; };
  var ss = (String(F['xl/sharedStrings.xml'] || '').match(/<si\b[\s\S]*?<\/si>/g) || []).map(function (si) { return chu(si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')); });
  var dich = {}; (String(F['xl/_rels/workbook.xml.rels'] || '').match(/<Relationship\b[^>]*\/>/g) || []).forEach(function (r) { dich[at(r, 'Id')] = at(r, 'Target'); });
  var cot = function (s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n; };
  var dau = ''; var cm = String(F['docProps/custom.xml'] || '').match(/name="TTQT_ma_ho_so"[^>]*>\s*<vt:lpwstr>([^<]*)</); if (cm) dau = dx(cm[1]).trim();
  var sheets = (String(F['xl/workbook.xml'] || '').match(/<sheet\b[^>]*\/>/g) || []).map(function (s) {
    var x = String(F['xl/' + String(dich[at(s, 'r:id')] || '').replace(/^\/?xl\//, '')] || ''), o = {};
    (x.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
      var ref = at(c, 'r'); if (!ref) return;
      var t = at(c, 't'), v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1], f = (c.match(/<f\b[^>]*>([\s\S]*?)<\/f>/) || [])[1], val;
      if (t === 's') val = v === undefined ? '' : ss[+v] || '';
      else if (t === 'inlineStr') val = chu(c);
      else if (t === 'str' || t === 'e') val = v === undefined ? '' : dx(v);
      else if (t === 'b') val = v === '1';
      else val = v === undefined || v === '' ? (f ? null : '') : Number(v);
      o[ref] = { v: val, f: f ? dx(f) : '' };
    });
    return { ten: at(s, 'name'), an: /hidden/i.test(at(s, 'state') || ''), o: o };
  });
  // công thức chưa có kết quả lưu sẵn (file sửa bằng công cụ không tính lại): tính các dạng thường gặp (ô, vùng, + - * /, SUM, MAX, MIN, ROUND, ABS); khác thì bỏ trống
  var tenCot = function (q) { var nm = ''; while (q > 0) { nm = String.fromCharCode(65 + (q - 1) % 26) + nm; q = Math.floor((q - 1) / 26); } return nm; };
  var tinh = function (sh, ref, sau) {
    var c = sh.o[ref]; if (!c) return 0;
    if (c.v !== null) return typeof c.v === 'number' ? c.v : (String(c.v).trim() === '' ? 0 : (isNaN(Number(c.v)) ? NaN : Number(c.v)));
    sau = sau || 0; if (sau > 50) return NaN;
    var bt = c.f.replace(/\$/g, '').replace(/\s+/g, '');
    bt = bt.replace(/\b([A-Z]{1,3})(\d+):([A-Z]{1,3})(\d+)\b/g, function (m0, c0, r0, c1, r1) {
      var ds = []; for (var cc = cot(c0); cc <= cot(c1); cc++) for (var rr = +r0; rr <= +r1; rr++) ds.push('(' + tinh(sh, tenCot(cc) + rr, sau + 1) + ')');
      return ds.join(',') || '0';
    });
    bt = bt.replace(/\b([A-Z]{1,3})(\d+)\b/g, function (m0, a, b) { return '(' + tinh(sh, a + b, sau + 1) + ')'; })
      .replace(/\b(SUM|MAX|MIN|ROUND|ABS)\(/gi, function (m0, f) { return { SUM: 'S(', MAX: 'X(', MIN: 'N(', ROUND: 'R(', ABS: 'A(' }[f.toUpperCase()]; });
    if (!/^[\dSXNRA.,+\-*\/()]*$/.test(bt)) return NaN;
    var ds = function (a) { return Array.prototype.slice.call(a); };
    var S = function () { return ds(arguments).reduce(function (t, x) { return t + x; }, 0); };
    var X = function () { return Math.max.apply(null, ds(arguments)); };
    var N = function () { return Math.min.apply(null, ds(arguments)); };
    var R = function (x, d) { var p = Math.pow(10, -(d || 0)); return Math.round(x / p) * p; };
    try { var kq = Function('S', 'X', 'N', 'R', 'A', 'return (' + bt + ');')(S, X, N, R, Math.abs); return typeof kq === 'number' && isFinite(kq) ? Math.round(kq) : NaN; } catch (e) { return NaN; }
  };
  var giaTri = function (sh, ref) { var c = sh.o[ref]; if (!c) return ''; if (c.v === null) { var n = tinh(sh, ref); return isNaN(n) ? null : n; } return c.v; };
  var dong = function (sh) {
    var r = {}; Object.keys(sh.o).forEach(function (ref) { var m = ref.match(/^([A-Z]+)(\d+)$/); if (!m) return; (r[+m[2]] = r[+m[2]] || {})[cot(m[1])] = giaTri(sh, ref); });
    return Object.keys(r).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return { r: n, c: r[n] }; });
  };
  var KQ = { dau: dau, ttc: null, ma: '', A: {}, B: {}, thuTuB: [], khoan: {}, chiTiet: {}, tong: null, no: null, ts: null, tsTong: null, qd: {}, canh: [] };
  var ten = function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); };
  // sheet "BC-…" trước (sheet "QĐ-…" cùng loại tính theo hợp đồng, không dùng cho báo cáo); mỗi loại chỉ lấy sheet đầu tiên nhận được
  var daCo = {}, qdCo = {};
  sheets.slice().sort(function (a, b) { return (/^BC-/.test(b.ten) ? 1 : 0) - (/^BC-/.test(a.ten) ? 1 : 0); }).forEach(function (sh) {
    var ds = dong(sh);
    // tìm dòng tiêu đề cột
    var hd = null, ci = {};
    for (var i = 0; i < Math.min(ds.length, 15) && !hd; i++) {
      var cs = ds[i].c, txt = Object.keys(cs).map(function (k) { return ten(cs[k]); }).join('|');
      if (/Khóa/.test(txt) && /Dùng cho báo cáo/.test(txt)) { hd = { loai: 'TTC', i: i }; }
      else if (/sau\s*T(hẩm\s*)?tra/i.test(txt) && /QTCĐT|quyết toán/i.test(txt)) hd = { loai: 'PL02', i: i };
      else if (/Nợ phải trả/i.test(txt) && /Nợ phải thu/i.test(txt)) hd = { loai: 'NO', i: i };
      else if (/Tổng giá trị tài sản/i.test(txt)) hd = { loai: 'TS', i: i };
      if (hd) Object.keys(cs).forEach(function (k) { ci[k] = ten(cs[k]); });
    }
    if (!hd) return;
    var c = function (re) { var k = Object.keys(ci).filter(function (k) { return re.test(ci[k]); })[0]; return k ? +k : 0; };
    var sau = ds.slice(hd.i + 1);
    // WF-C3: sheet "QĐ-…" công nợ, phân bổ tài sản (dán vào quyết định) đọc riêng để đối chiếu với báo cáo hoàn chỉnh
    if (/^Q[ĐD]-/i.test(sh.ten) && (hd.loai === 'NO' || hd.loai === 'TS') && !qdCo[hd.loai]) {
      qdCo[hd.loai] = sh.ten;
      var cTenQ = c(/^(Nội dung|Tên)/i);
      if (hd.loai === 'NO') { var qT = c(/Nợ phải trả/i), qH = c(/Nợ phải thu/i); sau.forEach(function (d) { if (/^Tổng/i.test(ten(d.c[cTenQ]))) KQ.qd.no = { tra: d.c[qT], thu: d.c[qH], sheet: sh.ten }; }); }
      else { var qG = c(/Tổng giá trị tài sản/i); sau.forEach(function (d) { if (/^Tổng/i.test(ten(d.c[cTenQ]))) KQ.qd.tsTong = d.c[qG]; }); KQ.qd.tsSheet = sh.ten; }
    }
    if (daCo[hd.loai]) return;
    daCo[hd.loai] = sh.ten;
    if (hd.loai === 'TTC') {
      var cK = c(/^Khóa$/), cE = c(/Dùng cho báo cáo/);
      // mỗi lần gặp lại dòng tiêu đề (phần B) thì đọc tiếp; khóa đoạn có đuôi #số
      ds.forEach(function (d) {
        var k = ten(d.c[cK]); if (!k || k === 'Khóa') return;
        var v = d.c[cE]; v = v === null || v === undefined ? '' : String(v).replace(/\r\n?/g, '\n').trim();
        if (/#\d+$/.test(k)) { if (!(k in KQ.B)) KQ.thuTuB.push(k); KQ.B[k] = v; } else KQ.A[k] = v;
      });
      KQ.ttc = sh.ten; KQ.ma = KQ.A.ma_ho_so || '';
      return;
    }
    var cTen = c(/^(Nội dung|Tên)/i), cStt = c(/^(STT|TT)$/i) || 1;
    if (hd.loai === 'PL02') {
      var m = { TMDT: c(/Tổng mức/i), GT: c(/đấu thầu|trúng thầu|chỉ định thầu/i), CDT: c(/QTCĐT|QT\s*CĐT|chủ đầu tư đề nghị|đề nghị quyết toán/i), TT: c(/sau\s*T(hẩm\s*)?tra/i), TTOAN: c(/^(Đã\s+)?thanh toán/i) };
      var cat = null;
      sau.forEach(function (d) {
        var nm = ten(d.c[cTen]), st = ten(d.c[cStt]); if (!nm) return;
        var o = {}; Object.keys(m).forEach(function (k) { if (m[k]) { var v = d.c[m[k]]; o[k] = v === null ? null : (typeof v === 'number' ? Math.round(v) : (String(v || '').trim() === '' ? 0 : null)); } });
        o.ten = nm;
        if (/^Tổng/i.test(nm)) { KQ.tong = o; return; }
        if (/^[IVX]+$/.test(st)) { cat = catOf(nm); if (cat) KQ.khoan[cat] = o; else KQ.canh.push('Phụ lục hoàn chỉnh: không nhận được khoản mục "' + nm + '"'); return; }
        if (cat) (KQ.chiTiet[cat] = KQ.chiTiet[cat] || []).push(o);
      });
      KQ.pl02 = sh.ten;
    } else if (hd.loai === 'NO') {
      var cT = c(/Nợ phải trả/i), cH = c(/Nợ phải thu/i);
      sau.forEach(function (d) { if (/^Tổng/i.test(ten(d.c[cTen]))) KQ.no = { tra: d.c[cT], thu: d.c[cH] }; });
    } else if (hd.loai === 'TS') {
      var cG = c(/Tổng giá trị tài sản/i);
      sau.forEach(function (d) { var nm = ten(d.c[cTen]); if (/^Tổng/i.test(nm)) KQ.tsTong = d.c[cG]; else if (/hình thành/i.test(nm) && !/không hình thành/i.test(nm)) KQ.ts = d.c[cG]; });
    }
  });
  return KQ;
}
// Áp số phụ lục hoàn chỉnh vào dữ liệu chung (sau chuanBi): khoản mục, từng dòng chi phí (khớp tên), tổng, công nợ, tài sản. Trả lại số hệ thống cũ để đối chiếu.
function apPhuLucHC(S, hc) {
  var cu = { tTT: S.tTT, tCDT: S.tCDT, tPaid: S.tPaid, no_tra: S.no_tra, no_thu: S.no_thu, ts: S.ts };
  var so = function (v) { return typeof v === 'number' && !isNaN(v); };
  var chuan = function (s) { return String(s || '').toLowerCase().replace(/^\s*[-+]\s*/, '').replace(/\s+/g, ' ').trim(); };
  var gan = function (r, o) {
    if (so(o.CDT)) r.cdt_settlement_vnd = o.CDT; if (so(o.TT)) r.verified_settlement_vnd = o.TT;
    if (so(o.TTOAN)) r.paid_amount_vnd = o.TTOAN; if (so(o.GT)) r.winning_bid_or_contract_vnd = o.GT;
  };
  Object.keys(hc.khoan).forEach(function (cat) {
    var k = S.K[cat]; if (!k) { hc.canh.push('Khoản mục "' + hc.khoan[cat].ten + '" có trong phụ lục hoàn chỉnh nhưng không có trong bảng chi phí hệ thống'); return; }
    var dsR = (k.rows || []).slice(), con = (hc.chiTiet[cat] || []);
    con.forEach(function (o) {
      var i = -1; dsR.forEach(function (r, j) { if (i < 0 && chuan(r.name) === chuan(o.ten)) i = j; });
      if (i >= 0) { gan(dsR[i], o); dsR.splice(i, 1); }
    });
    gan(k, hc.khoan[cat]);
  });
  var t = hc.tong || {};
  if (so(t.CDT)) S.tCDT = t.CDT; if (so(t.TT)) S.tTT = t.TT; if (so(t.TTOAN)) S.tPaid = t.TTOAN; if (so(t.GT)) S.tGT = t.GT;
  S.cn = S.tTT - S.tPaid;
  if (hc.no) { if (so(hc.no.tra)) S.no_tra = hc.no.tra; if (so(hc.no.thu)) S.no_thu = hc.no.thu; }
  else { S.no_tra = Math.max(S.cn, 0); S.no_thu = Math.max(-S.cn, 0); }
  if (so(hc.ts)) S.ts = hc.ts;
  var g0 = S.gtKhoan;
  S.gtKhoan = function (cat) { var o = hc.khoan[cat]; return o && so(o.GT) ? (o.GT || null) : g0(cat); };
  return cu;
}
// Đối chiếu số báo cáo với phụ lục hoàn chỉnh (code, không AI): số tổng của phụ lục phải có trong báo cáo; số hệ thống cũ (khác phụ lục) không còn trong báo cáo
function doiChieuHC(xml, S, cu, hc) {
  var chuVB = (xml.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>|<\/w:p>/g) || []).map(function (t) { return t === '</w:p>' ? '\n' : xunesc(t.replace(/<[^>]+>/g, '')); }).join('');
  var co = function (v) { var s = fmt(v); return new RegExp('(^|[^\\d.])' + s.replace(/\./g, '\\.') + '(?![\\d]|\\.\\d)').test(chuVB); };
  var ghi = [], hienTai = [S.tTT, S.tCDT, S.tPaid, S.no_tra, S.no_thu, S.ts, S.tGT, S.tTMDT].filter(has).map(num);
  [['Giá trị quyết toán sau thẩm tra', S.tTT, cu.tTT, true], ['Giá trị chủ đầu tư đề nghị quyết toán', S.tCDT, cu.tCDT, true], ['Số vốn đã thanh toán', S.tPaid, cu.tPaid, false],
    ['Nợ phải trả', S.no_tra, cu.no_tra, false], ['Nợ phải thu', S.no_thu, cu.no_thu, false], ['Giá trị tài sản hình thành', S.ts, cu.ts, false]].forEach(function (x) {
    if (x[1] === null || x[1] === undefined) return;
    if (has(x[2]) && num(x[2]) !== num(x[1]) && num(x[2]) !== 0 && hienTai.indexOf(num(x[2])) < 0 && co(x[2])) ghi.push(x[0] + ': báo cáo còn số ' + fmt(x[2]) + ' đồng (số hệ thống trước khi chuyên viên sửa); phụ lục hoàn chỉnh ghi ' + fmt(x[1]) + ' đồng.');
    if (x[3] && num(x[1]) > 0 && !co(x[1])) ghi.push(x[0] + ' theo phụ lục hoàn chỉnh (' + fmt(x[1]) + ' đồng) không có trong báo cáo.');
  });
  // phụ lục tự khớp: tổng phân bổ tài sản = giá trị sau thẩm tra; nợ phải trả − nợ phải thu = sau thẩm tra − đã thanh toán
  var so = function (v) { return typeof v === 'number' && !isNaN(v); }, t = hc.tong || {};
  if (so(hc.tsTong) && so(t.TT) && Math.round(hc.tsTong) !== Math.round(t.TT)) ghi.push('Phụ lục hoàn chỉnh chưa khớp: tổng cộng sheet phân bổ tài sản ' + fmt(hc.tsTong) + ' đồng khác giá trị sau thẩm tra ' + fmt(t.TT) + ' đồng (sheet thẩm tra chi tiết).');
  if (hc.no && so(hc.no.tra) && so(hc.no.thu) && so(t.TT) && so(t.TTOAN) && Math.round(hc.no.tra - hc.no.thu) !== Math.round(t.TT - t.TTOAN)) ghi.push('Phụ lục hoàn chỉnh chưa khớp: nợ phải trả − nợ phải thu (' + fmt(hc.no.tra - hc.no.thu) + ' đồng, sheet công nợ) khác giá trị sau thẩm tra − đã thanh toán (' + fmt(t.TT - t.TTOAN) + ' đồng, sheet thẩm tra chi tiết).');
  var thieu = S._thayThieu || [];
  if (thieu.length) ghi.push(thieu.length + ' đoạn của mẫu báo cáo không có trong sheet ' + (hc.ttc || 'Thong_Tin_Chung') + ' (giữ chữ hệ thống soạn, có ghi [CẦN KIỂM TRA]): ' + thieu.slice(0, 8).map(function (k) { return '«' + k + '»'; }).join('; ') + (thieu.length > 8 ? '…' : '') + '.');
  var du = hc.thuTuB.filter(function (k) { return !(S._thayDung || {})[k] && hc.B[k]; });
  if (du.length) ghi.push(du.length + ' đoạn trong sheet ' + (hc.ttc || 'Thong_Tin_Chung') + ' không còn chỗ trong mẫu báo cáo (chưa đưa vào báo cáo): ' + du.slice(0, 8).map(function (k) { return '«' + k + '»'; }).join('; ') + (du.length > 8 ? '…' : '') + '.');
  return ghi.concat(hc.canh);
}
// danh sách đối chiếu ở cuối văn bản (tô vàng, chuyên viên xóa trước khi trình)
function themGhiChuHC(xml, ghi, tieuDe) {
  if (!ghi.length) return xml;
  var p = function (t, dam) { return '<w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (dam ? '<w:b/>' : '') + '<w:sz w:val="26"/><w:highlight w:val="yellow"/></w:rPr><w:t xml:space="preserve">' + esc(t) + '</w:t></w:r></w:p>'; };
  var noi = p(tieuDe || 'ĐỐI CHIẾU SỐ LIỆU VỚI PHỤ LỤC HOÀN CHỈNH (nội bộ, xóa trước khi trình)', true) + ghi.map(function (g, i) { return p((i + 1) + '. ' + g); }).join('');
  var i = xml.lastIndexOf('<w:sectPr'); if (i < 0 || i < xml.lastIndexOf('</w:p>')) i = xml.lastIndexOf('</w:body>');
  return xml.slice(0, i) + noi + xml.slice(i);
}
// ---- WF-C3 (che_do quyet_dinh, luồng xuất 3 bước): báo cáo hoàn chỉnh là nguồn số liệu cho quyết định ----
// Dấu hồ sơ ẩn trong file Word (docProps/custom.xml, như phụ lục): báo cáo WF-C2 xuất mang dấu để WF-C3 nhận ra khi chuyên viên đổi tên file
function ganDauWord(files, ma, loai) {
  ma = String(ma || '').trim(); if (!ma) return files;
  loai = String(loai || '').trim();
  var F = {}; files.forEach(function (f) { F[f.name] = f; });
  var doc = function (n) { return F[n] ? F[n].data.toString('utf8') : ''; };
  var ghi = function (n, x) { if (F[n]) F[n].data = Buffer.from(x, 'utf8'); else { var f = { name: n, data: Buffer.from(x, 'utf8') }; files.push(f); F[n] = f; } };
  var tt = function (a, k) { var m = a.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; };
  var TEN = 'TTQT_ma_ho_so', TEN_LOAI = 'TTQT_loai_file', FMT = '{D5CDD505-2E9C-101B-9397-08002B2CF9AE}';
  var NS = 'http://schemas.openxmlformats.org/officeDocument/2006/custom-properties', VT = 'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes';
  var RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties', CT = 'application/vnd.openxmlformats-officedocument.custom-properties+xml';
  var rels = doc('_rels/.rels'), dich = 'docProps/custom.xml';
  var cu = (rels.match(/<Relationship\b[^>]*\/>/g) || []).filter(function (r) { return tt(r, 'Type') === RT; })[0];
  if (cu) dich = tt(cu, 'Target').replace(/^\//, '');
  var x = doc(dich), giuLai = '', pid = 1;
  var pPfx = '', vtPfx = 'vt:', openAttrs = ' xmlns="' + NS + '" xmlns:vt="' + VT + '"';
  if (x) {
    var mOpen = x.match(/<((?:\w+:))?Properties\b([^>]*)>/);
    if (mOpen) {
      pPfx = mOpen[1] || '';
      openAttrs = mOpen[2] || '';
      var nsKey = pPfx ? 'xmlns:' + pPfx.slice(0, -1) : 'xmlns';
      if (!new RegExp('\\b' + nsKey + '=').test(openAttrs)) openAttrs += ' ' + nsKey + '="' + NS + '"';
      var mVt = openAttrs.match(/\bxmlns:(\w+)="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/docPropsVTypes"/);
      if (mVt) vtPfx = mVt[1] + ':';
      else if (/\bxmlns:vt=/.test(openAttrs)) vtPfx = 'vt:';
      else { openAttrs += ' xmlns:vt="' + VT + '"'; vtPfx = 'vt:'; }
    }
    var trong = (x.match(/<(?:\w+:)?Properties\b[^>]*>([\s\S]*)<\/(?:\w+:)?Properties>/) || [])[1] || '';
    (trong.match(/<(?:\w+:)?property\b[\s\S]*?<\/(?:\w+:)?property>/g) || []).forEach(function (p) { var ten = tt(p, 'name'); if (ten === TEN || ten === TEN_LOAI) return; pid = Math.max(pid, +tt(p, 'pid') || 1); giuLai += p; });
  }
  var them = '<' + pPfx + 'property fmtid="' + FMT + '" pid="' + (++pid) + '" name="' + TEN + '"><' + vtPfx + 'lpwstr>' + esc(ma) + '</' + vtPfx + 'lpwstr></' + pPfx + 'property>';
  if (loai) them += '<' + pPfx + 'property fmtid="' + FMT + '" pid="' + (++pid) + '" name="' + TEN_LOAI + '"><' + vtPfx + 'lpwstr>' + esc(loai) + '</' + vtPfx + 'lpwstr></' + pPfx + 'property>';
  ghi(dich, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<' + pPfx + 'Properties' + openAttrs + '>' + giuLai + them + '</' + pPfx + 'Properties>');
  if (!cu) {
    var so = 0; (rels.match(/\sId="rId(\d+)"/g) || []).forEach(function (q) { so = Math.max(so, +q.match(/\d+/)[0]); });
    ghi('_rels/.rels', rels.replace('</Relationships>', '<Relationship Id="rId' + (so + 1) + '" Type="' + RT + '" Target="' + dich + '"/></Relationships>'));
  }
  var ct = doc('[Content_Types].xml');
  if (!new RegExp('PartName="/' + dich.replace(/[.\/]/g, '\\$&') + '"').test(ct)) ghi('[Content_Types].xml', ct.replace('</Types>', '<Override PartName="/' + dich + '" ContentType="' + CT + '"/></Types>'));
  return files;
}
// Đọc báo cáo hoàn chỉnh (.docx chuyên viên đã sửa): số, ngày báo cáo; bảng nguồn vốn, bảng cơ cấu chi phí (theo tiêu đề cột);
// lời văn: chi phí không tính vào tài sản, tài sản hình thành, công nợ, vật tư tồn đọng, đơn vị tiếp nhận, giá trị kính trình. Không tính toán, chỉ đọc.
function docBaoCaoHC(buf) {
  var dx = function (t) { return xunesc(String(t).replace(/&#x([0-9a-f]+);/gi, function (m0, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (m0, d) { return String.fromCodePoint(+d); })); };
  var F = {}; unzip(buf).forEach(function (f) { F[f.name] = f.data.toString('utf8'); });
  var KQ = { dau: '', so: '', ngay: '', tien: {}, khoan: {}, nv: [], dv: '', vatTu: '', canh: [] };
  var cm = String(F['docProps/custom.xml'] || '').match(/name="TTQT_ma_ho_so"[^>]*>\s*<vt:lpwstr>([^<]*)</); if (cm) KQ.dau = dx(cm[1]).trim();
  var xml = String(F['word/document.xml'] || ''); if (!xml) { KQ.canh.push('Báo cáo hoàn chỉnh không có word/document.xml'); return KQ; }
  var tien = function (s) { s = String(s || '').trim(); if (/^[-–]$|^Không( có)?\.?$/i.test(s)) return 0; var m = s.match(/^\(?([+-]?)\s*(\d{1,3}(?:\.\d{3})+|\d+)\)?$/); return m ? (m[1] === '-' ? -1 : 1) * Number(m[2].replace(/\./g, '')) : null; };
  var soTrong = function (s) { var m = String(s).match(/:\s*(\d{1,3}(?:\.\d{3})+|\d+)\s*đồng/); return m ? Number(m[1].replace(/\./g, '')) : (/:\s*(Không|0\s*đồng)/i.test(s) ? 0 : null); };
  // đoạn văn (cả đoạn trong bảng, vd phần đầu "Số: …")
  var doan = (xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || []).map(function (p) { return pText(p).replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  doan.forEach(function (t) {
    var m;
    if (!KQ.so && (m = t.match(/^Số:\s*(\d+[^\s,;]*\/[^\s,;]+)/))) KQ.so = m[1];
    if (!KQ.ngay && (m = t.match(/ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/)) && /^[^,]*,\s*ngày/.test(t)) KQ.ngay = ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + m[3];
    var v = soTrong(t);
    if (/bất khả kháng/i.test(t) && v !== null && KQ.tien.ckt_bkk === undefined) KQ.tien.ckt_bkk = v;
    else if (/không tạo nên tài sản/i.test(t) && v !== null && KQ.tien.ckt_ktts === undefined) KQ.tien.ckt_ktts = v;
    else if (/không tính vào giá trị tài sản/i.test(t) && v !== null && KQ.tien.ckt === undefined) KQ.tien.ckt = v;
    else if (/^\d+\.\s*(Thẩm tra )?giá trị tài sản hình thành/i.test(t) && v !== null && KQ.tien.ts === undefined) KQ.tien.ts = v;
    else if (/^[+\-*]?\s*Tổng nợ phải trả/i.test(t) && v !== null && KQ.tien.no_tra === undefined) KQ.tien.no_tra = v;
    else if (/^[+\-*]?\s*Tổng nợ phải thu/i.test(t) && v !== null && KQ.tien.no_thu === undefined) KQ.tien.no_thu = v;
    if (/[Kk]ính trình/.test(t) && /quyết toán/.test(t) && (m = t.match(/giá trị quyết toán (?:là |được duyệt là |)(\d{1,3}(?:\.\d{3})+)\s*đồng/))) KQ.tien.kinh_trinh = Number(m[1].replace(/\./g, ''));
    if (!KQ.vatTu && /vật tư[^:]*tồn đọng[^:]*:/i.test(t)) KQ.vatTu = t.replace(/^.*?tồn đọng[^:]*:\s*/i, '').replace(/[.;]\s*$/, '');
    if (!KQ.dv && (m = t.match(/bàn giao cho (.+?) quản lý/))) KQ.dv = m[1].trim();
  });
  // bảng (cấp cao nhất của thân văn bản)
  var bs = xml.indexOf('<w:body>') + 8, be = xml.lastIndexOf('</w:body>');
  splitBlocks(xml.slice(bs, be), ['w:p', 'w:tbl', 'w:sectPr']).filter(function (b) { return b.t === 'w:tbl'; }).forEach(function (b) {
    var trs = tblRows(b.x).filter(function (r) { return r.t === 'w:tr'; }); if (trs.length < 2) return;
    var o = function (r) { return gridCells(r.x).filter(function (c) { return c.c0 !== undefined; }); };
    var hd = o(trs[0]), H = hd.map(function (c) { return c.text.replace(/\s+/g, ' '); }), Hs = H.join('|');
    if (/kiểm toán/i.test(Hs) && !/thẩm tra/i.test(Hs)) return;
    var cot = function (re, bo) { for (var i = 0; i < H.length; i++) if (re.test(H[i]) && !(bo && bo.test(H[i]))) return hd[i].c0; return -1; };
    var cTT = cot(/thẩm tra|Ttra/i, /Chênh lệch/i); if (cTT < 0) return;
    var cDT = cot(/^Dự toán/i), cTM = cot(/Tổng mức/i), cCDT = cot(/quyết toán của C|QTCĐT/i);
    var laNV = /Nguồn vốn/i.test(Hs), laCP = /Khoản mục chi phí|Cơ cấu vốn đầu tư|Nội dung chi phí/i.test(Hs);
    if (!laNV && !laCP) return;
    trs.slice(1).forEach(function (r) {
      var cs = o(r), lay = function (c0) { var x = cs.filter(function (c) { return c.c0 <= c0 && c.c1 >= c0; })[0]; return x ? tien(x.text) : null; };
      var nhan = cs.map(function (c) { return c.text; }).filter(function (t) { return t && tien(t) === null && !/^[\d.]+$/.test(t); })[0] || '';
      if (!nhan) return;
      var dong = { nhan: nhan.replace(/\s+/g, ' ').replace(/:$/, ''), TT: lay(cTT), DT: cDT >= 0 ? lay(cDT) : (cTM >= 0 ? lay(cTM) : null), CDT: cCDT >= 0 ? lay(cCDT) : null };
      if (laNV) { KQ.nv.push(dong); if (/^Tổng/i.test(dong.nhan) && KQ.tien.tong_nv === undefined) KQ.tien.tong_nv = dong.TT; return; }
      if (/^Tổng/i.test(dong.nhan)) { if (KQ.tien.tong_cp === undefined) KQ.tien.tong_cp = dong.TT; if (cDT >= 0 && (KQ.tien.tong_dt === undefined || KQ.tien.tong_dt === null)) KQ.tien.tong_dt = dong.DT; return; }
      var cat = catOf(dong.nhan);
      // bảng cơ cấu theo dự toán (mục 3) ưu tiên hơn bảng theo tổng mức (mục 2.2): giữ dòng có cột dự toán
      if (cat && (!KQ.khoan[cat] || (cDT >= 0 && !KQ.khoan[cat].coDT))) KQ.khoan[cat] = { TT: dong.TT, DT: cDT >= 0 ? dong.DT : null, coDT: cDT >= 0, nhan: dong.nhan };
    });
  });
  return KQ;
}
// Áp số báo cáo hoàn chỉnh vào dữ liệu chung (sau apPhuLucHC): báo cáo thắng phụ lục; ghi chỗ báo cáo khác phụ lục, chỗ không đọc được
function apBaoCaoHC(S, bc) {
  var lech = [], thieu = [], so = function (v) { return typeof v === 'number' && !isNaN(v); };
  var dat = function (ten, cu, moi, gan) {
    if (!so(moi)) { thieu.push(ten); return; }
    if (so(cu) && Math.round(cu) !== Math.round(moi)) lech.push(ten + ': báo cáo hoàn chỉnh ' + fmt(moi) + ' đồng, phụ lục hoàn chỉnh ' + fmt(cu) + ' đồng (quyết định ghi theo báo cáo).');
    gan(moi);
  };
  var t = bc.tien, tong = so(t.tong_nv) ? t.tong_nv : (so(t.tong_cp) ? t.tong_cp : t.kinh_trinh);
  dat('Giá trị quyết toán sau thẩm tra', S.tTT, tong, function (v) { S.tTT = v; });
  if (so(t.kinh_trinh) && so(tong) && t.kinh_trinh !== tong) lech.push('Báo cáo hoàn chỉnh tự lệch: giá trị kính trình phê duyệt ' + fmt(t.kinh_trinh) + ' đồng khác tổng bảng nguồn vốn/chi phí ' + fmt(tong) + ' đồng.');
  if (so(t.tong_dt) && so(S.tTMDT) && t.tong_dt !== S.tTMDT) { lech.push('Tổng dự toán/tổng mức đầu tư: báo cáo hoàn chỉnh ' + fmt(t.tong_dt) + ' đồng, hệ thống ' + fmt(S.tTMDT) + ' đồng (quyết định ghi theo báo cáo).'); S.tTMDT = t.tong_dt; }
  Object.keys(bc.khoan).forEach(function (cat) {
    var k = S.K[cat], o = bc.khoan[cat]; if (!k) { if (so(o.TT) && o.TT) lech.push('Khoản mục "' + o.nhan + '" có trong báo cáo hoàn chỉnh nhưng không có trong bảng chi phí: điền tay vào quyết định.'); return; }
    if (so(o.TT)) { if (so(k.verified_settlement_vnd) && k.verified_settlement_vnd !== o.TT) lech.push(o.nhan + ': báo cáo hoàn chỉnh ' + fmt(o.TT) + ' đồng, phụ lục hoàn chỉnh ' + fmt(k.verified_settlement_vnd) + ' đồng (quyết định ghi theo báo cáo).'); k.verified_settlement_vnd = o.TT; }
    if (so(o.DT) && o.coDT) k.approved_budget_vnd = o.DT;
  });
  if (!Object.keys(bc.khoan).length) thieu.push('bảng cơ cấu chi phí theo khoản mục');
  dat('Chi phí đầu tư không tính vào giá trị tài sản', S.ckt, t.ckt, function (v) { S.ckt = v; });
  if (so(t.ckt_bkk)) S.ckt_bkk = t.ckt_bkk; if (so(t.ckt_ktts)) S.ckt_ktts = t.ckt_ktts;
  dat('Giá trị tài sản hình thành', S.ts === null ? S.tTT : S.ts, t.ts, function (v) { S.ts = v; });
  dat('Nợ phải trả', S.no_tra, t.no_tra, function (v) { S.no_tra = v; });
  dat('Nợ phải thu', S.no_thu, t.no_thu, function (v) { S.no_thu = v; });
  if (bc.vatTu) { var vt = bc.vatTu; S.vatTuChu = function () { return vt; }; }
  if (bc.dv) S.da.don_vi_tiep_nhan = bc.dv;
  S._bcHC = { so: bc.so, ngay: bc.ngay };
  return { lech: lech, thieu: thieu };
}
// Đối chiếu dự thảo quyết định với báo cáo hoàn chỉnh và sheet QĐ-… của phụ lục hoàn chỉnh (dán kèm quyết định)
function doiChieuQD(xml, S, bc, hc, ap) {
  var chuVB = (xml.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>|<\/w:p>/g) || []).map(function (t) { return t === '</w:p>' ? '\n' : xunesc(t.replace(/<[^>]+>/g, '')); }).join('');
  var co = function (v) { var s = fmt(v); return new RegExp('(^|[^\\d.])' + s.replace(/\./g, '\\.') + '(?![\\d]|\\.\\d)').test(chuVB); };
  var so = function (v) { return typeof v === 'number' && !isNaN(v); };
  var ghi = ap.lech.slice();
  if (ap.thieu.length) ghi.push('Không đọc được trong báo cáo hoàn chỉnh (quyết định lấy theo phụ lục hoàn chỉnh, cần kiểm tra): ' + ap.thieu.join('; ') + '.');
  [['Giá trị quyết toán được phê duyệt', S.tTT], ['Giá trị tài sản hình thành', S.ts], ['Nợ phải trả', S.no_tra], ['Nợ phải thu', S.no_thu]].forEach(function (x) {
    if (so(x[1]) && x[1] > 0 && !co(x[1])) ghi.push(x[0] + ' theo báo cáo hoàn chỉnh (' + fmt(x[1]) + ' đồng) không có trong dự thảo quyết định.');
  });
  bc.nv.forEach(function (d) { if (!/^Tổng/i.test(d.nhan) && so(d.TT) && d.TT > 0 && !co(d.TT)) ghi.push('Nguồn vốn "' + d.nhan + '": báo cáo hoàn chỉnh ' + fmt(d.TT) + ' đồng chưa có trong dự thảo quyết định (điền tay bảng vốn đầu tư, bảng tất toán).'); });
  var q = (hc && hc.qd) || {};
  if (q.no) {
    if (so(q.no.tra) && so(S.no_tra) && Math.round(q.no.tra) !== Math.round(S.no_tra)) ghi.push('Sheet ' + q.no.sheet + ' (kèm quyết định) ghi nợ phải trả ' + fmt(q.no.tra) + ' đồng, báo cáo hoàn chỉnh ' + fmt(S.no_tra) + ' đồng: sửa phụ lục rồi xuất lại.');
    if (so(q.no.thu) && so(S.no_thu) && Math.round(q.no.thu) !== Math.round(S.no_thu)) ghi.push('Sheet ' + q.no.sheet + ' (kèm quyết định) ghi nợ phải thu ' + fmt(q.no.thu) + ' đồng, báo cáo hoàn chỉnh ' + fmt(S.no_thu) + ' đồng: sửa phụ lục rồi xuất lại.');
  }
  var tsBC = S.ts === null ? S.tTT : S.ts;
  if (so(q.tsTong) && so(tsBC) && Math.round(q.tsTong) !== Math.round(tsBC)) ghi.push('Sheet ' + q.tsSheet + ' (kèm quyết định) ghi tổng giá trị tài sản ' + fmt(q.tsTong) + ' đồng, báo cáo hoàn chỉnh ' + fmt(tsBC) + ' đồng: sửa phụ lục rồi xuất lại.');
  if (!q.no) ghi.push('Phụ lục hoàn chỉnh không có sheet QĐ-… công nợ: quyết định chưa có phụ lục công nợ.');
  if (!q.tsSheet) ghi.push('Phụ lục hoàn chỉnh không có sheet QĐ-… phân bổ tài sản: quyết định chưa có phụ lục tài sản.');
  return ghi.concat(bc.canh);
}
// ---- Sheet Thong_Tin_Chung (nội bộ, luồng xuất 3 bước, người dùng chốt 17/12/2026) ----
// Phụ lục hoàn chỉnh là căn cứ duy nhất để lập báo cáo (WF-C2): sheet này giữ thông tin dự án và nội dung từng đoạn báo cáo hệ thống soạn.
// Cột: STT | Khóa (không sửa) | Nội dung / đoạn trong mẫu | Hệ thống ghi (không sửa) | Dùng cho báo cáo (chuyên viên sửa ở đây).
// Dòng "ma_ho_so" là dấu nhận phụ lục của hồ sơ khi chuyên viên đổi tên file.
var TTC_KHOA = [['ten_du_an', 'Tên dự án'], ['chu_dau_tu', 'Chủ đầu tư'], ['nhom_du_an', 'Nhóm dự án'], ['cap_quan_ly', 'Cấp quản lý'], ['dia_diem', 'Địa điểm xây dựng'],
  ['hinh_thuc_dau_tu', 'Hình thức đầu tư'], ['noi_dung_quy_mo', 'Nội dung, quy mô đầu tư'], ['thoi_gian_thuc_hien', 'Thời gian thực hiện'], ['khoi_cong', 'Ngày khởi công'], ['hoan_thanh', 'Ngày hoàn thành'],
  ['qd_chu_truong', 'Văn bản quyết định chủ trương đầu tư'], ['qd_phe_duyet_du_an', 'Quyết định phê duyệt dự án'], ['qd_dieu_chinh_du_an', 'Quyết định điều chỉnh dự án'],
  ['to_trinh', 'Tờ trình đề nghị quyết toán'], ['ngay_nop_ho_so', 'Ngày nộp hồ sơ'], ['don_vi_tiep_nhan', 'Đơn vị tiếp nhận tài sản'], ['ket_luan_thanh_tra', 'Kết luận thanh tra, kiểm tra']];
function thongTinChung(S, d) {
  var T = function (v, s) { return { v: v === null || v === undefined ? '' : v, s: s === undefined ? 4 : s }; };
  var r = [[T('THÔNG TIN CHUNG (nội bộ, không kèm hồ sơ trình)', 5)], [T('Dự án: ' + S.G('ten_du_an'), 0)],
    [T('Chuyên viên sửa ở cột E (Dùng cho báo cáo); không sửa cột B, D. Báo cáo (WF-C2) lập theo sheet này và các sheet phụ lục. Ô cột E để trống: bỏ đoạn đó.', 0)], []];
  var H = function (a) { return a.map(function (t) { return { v: t, s: 1 }; }); };
  r.push([T('A', 6), T('THÔNG TIN DỰ ÁN', 6)]);
  r.push(H(['STT', 'Khóa', 'Nội dung', 'Hệ thống ghi', 'Dùng cho báo cáo']));
  var stt = 0, dong = function (k, ten, v) { v = String(v === null || v === undefined ? '' : v); r.push([T(++stt), T(k), T(ten), T(v), T(v)]); };
  dong('ma_ho_so', 'Mã hồ sơ (dấu nhận phụ lục của hồ sơ, không sửa)', S.did || '');
  dong('tham_quyen', 'Thẩm quyền phê duyệt (STC: Giám đốc Sở Tài chính; UBND: Chủ tịch UBND tỉnh)', S.capUB ? 'UBND' : 'STC');
  TTC_KHOA.forEach(function (k) { dong(k[0], k[1], S.G(k[0])); });
  dong('nguon_von', 'Nguồn vốn đầu tư', S.nguonVonText);
  dong('nghi_dinh_thanh_toan', 'Nghị định áp dụng khi thanh toán (dòng R15 Findings)', S.ndThanhToan ? S.ndThanhToan() : '');
  dong('vat_tu_ton_dong', 'Vật tư, thiết bị tồn đọng (Mẫu 06/QTDA)', S.vatTuChu ? S.vatTuChu() : '');
  r.push([]);
  r.push([T('B', 6), T('NỘI DUNG CÁC ĐOẠN BÁO CÁO DO HỆ THỐNG SOẠN', 6)]);
  r.push(H(['STT', 'Khóa', 'Đoạn trong mẫu', 'Hệ thống ghi', 'Dùng cho báo cáo']));
  stt = 0;
  (S._doanBC || []).forEach(function (o) { r.push([T(++stt), T(o.khoa), T(o.mau), T(o.text), T(o.text)]); });
  if (!(S._doanBC || []).length) r.push([T(''), T(''), T('[Chưa có: mẫu báo cáo không theo mẫu 12/2026 hoặc chưa soạn báo cáo]'), T(''), T('')]);
  return { name: 'Thong_Tin_Chung', rows: r, widths: [6, 26, 50, 60, 60] };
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
// che_do 'bao_cao' (WF-C2, luồng xuất 3 bước): đọc phụ lục hoàn chỉnh (Chon_Mau thêm vai trò PL_HC, Tai_Mau tải), kiểm dấu hồ sơ,
// thông tin dự án theo phần A cột E sheet Thong_Tin_Chung (ô trống thì giữ dữ liệu hệ thống)
// che_do 'quyet_dinh' (WF-C3): thêm báo cáo hoàn chỉnh (vai trò BC_HC) là nguồn số liệu cho quyết định; số không đọc được thì theo phụ lục hoàn chỉnh
const cheDo0 = String($('Form_Ma_Ho_So').first().json.che_do || '').trim();
let hc = null, bufHC = null, bc = null, apBC = null;
if (cheDo0 === 'bao_cao' || cheDo0 === 'quyet_dinh') {
  const vt = {}; $('Chon_Mau').all().forEach(function (i) { vt[i.json.file_id] = i.json.vai_tro; });
  const ds0 = $input.all(), iHC = ds0.findIndex(function (it) { return (vt[it.json.id] || vt[it.json.file_id]) === 'PL_HC'; });
  if (iHC < 0) throw new Error('Che do ' + cheDo0 + ': khong co file phu luc hoan chinh (pl_file_id).');
  if (cheDo0 === 'quyet_dinh') {
    const iBC = ds0.findIndex(function (it) { return (vt[it.json.id] || vt[it.json.file_id]) === 'BC_HC'; });
    if (iBC < 0) throw new Error('Che do quyet_dinh: khong co file bao cao hoan chinh (bc_file_id).');
    bc = docBaoCaoHC(await this.helpers.getBinaryDataBuffer(iBC, 'data'));
    if (bc.dau && bc.dau !== did) throw new Error('Bao cao hoan chinh mang dau ho so "' + bc.dau + '", khong phai ' + did + '.');
  }
  bufHC = await this.helpers.getBinaryDataBuffer(iHC, 'data');
  hc = docPhuLucHC(bufHC);
  if (!hc.ttc) throw new Error('Phu luc hoan chinh khong co sheet Thong_Tin_Chung (cot Khoa, Dung cho bao cao): khong lap duoc bao cao.');
  const ma = String(hc.dau || hc.ma || '').trim();
  if (ma !== did) throw new Error('Phu luc hoan chinh mang dau ho so "' + ma + '", khong phai ' + did + '.');
  TTC_KHOA.forEach(function (k) { if (has(hc.A[k[0]])) da[k[0]] = hc.A[k[0]]; });
}
const S = chuanBi(d);
S.did = did;
let cuHC = null;
if (hc) { cuHC = apPhuLucHC(S, hc); if (cheDo0 === 'bao_cao') { S._thay = hc.B; S._thayDung = {}; S._thayThieu = []; } }
if (bc) apBC = apBaoCaoHC(S, bc);
// che_do 'phu_luc' (WF-C1, luồng xuất 3 bước): chỉ xuất phụ lục; mẫu báo cáo chính vẫn điền (không xuất) để lấy nội dung từng đoạn vào sheet Thong_Tin_Chung
const cheDo = String($('Form_Ma_Ho_So').first().json.che_do || '').trim();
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
  if (meta.vai_tro === 'PL_HC' || meta.vai_tro === 'BC_HC') continue;
  const files = unzip(buf);
  const laBCChinh = meta.vai_tro === (S.capUB ? 'BC_TO' : 'BC_PHONG'), laQD = meta.vai_tro === 'QD';
  let ghiQD = null;
  files.forEach(function (f) {
    if (f.name !== 'word/document.xml') return;
    let x = dienMau(f.data.toString('utf8'), S);
    // WF-C2: đối chiếu số báo cáo với phụ lục hoàn chỉnh, danh sách ở cuối văn bản
    if (hc && laBCChinh) { hc.ghi = doiChieuHC(x, S, cuHC, hc); x = themGhiChuHC(x, hc.ghi); }
    // WF-C3: đối chiếu dự thảo quyết định với báo cáo hoàn chỉnh và sheet QĐ-… của phụ lục hoàn chỉnh
    if (bc && laQD) { ghiQD = doiChieuQD(x, S, bc, hc, apBC); x = themGhiChuHC(x, ghiQD, 'ĐỐI CHIẾU SỐ LIỆU VỚI BÁO CÁO VÀ PHỤ LỤC HOÀN CHỈNH (nội bộ, xóa trước khi trình)'); }
    f.data = Buffer.from(x, 'utf8');
  });
  // báo cáo chính (Phòng khi STC phê duyệt, Tổ thẩm tra khi UBND phê duyệt): giữ nội dung từng đoạn cho Thong_Tin_Chung
  if (meta.vai_tro === (S.capUB ? 'BC_TO' : 'BC_PHONG')) S._doanBC = S._doan || [];
  if (cheDo === 'phu_luc' || meta.chi_doc) continue;
  const ten = meta.ten_xuat + '_' + did + '_' + tg + '.docx';
  // Hợp đồng 1 (tu_hoc_tu_dong B2): gắn TTQT_ma_ho_so + TTQT_loai_file cho cả báo cáo chính ('BC') và dự thảo quyết định ('QD')
  if (laBCChinh) ganDauWord(files, did, 'BC');
  else if (laQD) ganDauWord(files, did, 'QD');
  const bin = { data: await this.helpers.prepareBinaryData(zipStore(files), ten, DOCX) };
  const jx = { ten_file: ten, vai_tro: meta.vai_tro, dossier_id: did, folder_id: tq.xuat_folder_id, cap_phe_duyet: tq.cap_phe_duyet, canh_bao: tq.canh_bao, gia_tri_tham_tra: S.tTT };
  // WF-C2: Dan_Phu_Luc_Word dán sheet BC-… của chính phụ lục hoàn chỉnh (binary pl_hc), không dựng phụ lục mới
  if (hc && laBCChinh) { bin.pl_hc = await this.helpers.prepareBinaryData(bufHC, 'PhuLucHoanChinh.xlsx', XLSX); jx.doi_chieu = hc.ghi || []; if ((hc.ghi || []).length) jx.canh_bao = [jx.canh_bao, 'Doi chieu phu luc hoan chinh: ' + hc.ghi.length + ' ghi chu cuoi bao cao'].filter(Boolean).join(' | '); }
  // WF-C3: Dan_Phu_Luc_Word dán sheet QĐ-… của phụ lục hoàn chỉnh vào dự thảo quyết định
  if (bc && laQD) { bin.pl_hc = await this.helpers.prepareBinaryData(bufHC, 'PhuLucHoanChinh.xlsx', XLSX); jx.doi_chieu = ghiQD || []; if ((ghiQD || []).length) jx.canh_bao = [jx.canh_bao, 'Doi chieu bao cao, phu luc hoan chinh: ' + ghiQD.length + ' ghi chu cuoi quyet dinh'].filter(Boolean).join(' | '); }
  out.push({ json: jx, binary: bin });
}
if (cheDo === 'bao_cao' || cheDo === 'quyet_dinh') return out;
const tenPL = 'PhuLuc_' + did + '_' + tg + '.xlsx';
const binPL = { data: await this.helpers.prepareBinaryData(phuLuc(S, d), tenPL, XLSX) };
if (mauPL) binPL.mau = await this.helpers.prepareBinaryData(mauPL, 'MauPhuLuc.xlsx', XLSX);
out.push({ json: { ten_file: tenPL, vai_tro: 'PL', dossier_id: did, folder_id: tq.xuat_folder_id, cap_phe_duyet: tq.cap_phe_duyet, canh_bao: tq.canh_bao, gia_tri_tham_tra: S.tTT, kt_khoan: S.ktKhoan, kt_tong: S.ktTong }, binary: binPL });
return out;
