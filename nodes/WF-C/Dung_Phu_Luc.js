// Dung_Phu_Luc (WF-C, 28/11/2026; điền vào mẫu Phòng 09/12/2026): dựng file phụ lục .xlsx.
// Người dùng chốt 09/12/2026: khi Config có mẫu phụ lục Excel của Phòng (MAU_PL_STC / MAU_PL_UBND, Chon_Mau tải, Soan_File chuyển vào binary "mau"),
// điền số liệu vào chính file mẫu đó, giữ định dạng của mẫu: mỗi sheet nhận diện theo chữ tiêu đề cột (văn bản pháp lý, thẩm tra chi tiết, phân bổ tài sản,
// công nợ, tài sản ngắn hạn, chi phí không tạo tài sản); giữ các dòng đầu sheet (thay tên dự án), thay vùng dữ liệu, dời dòng "(Ghi chú" xuống cuối,
// mẫu không có sheet loại cần mà có dữ liệu thì thêm sheet; công thức tính lại khi mở (fullCalcOnLoad). Không có mẫu: dựng file theo bố cục cũ của Sở.
// Đầu vào: các file Soan_File dựng (.docx đi qua nguyên vẹn). Bảng thẩm tra chi tiết và phát hiện nội bộ đọc lại từ file .xlsx Soan_File dựng,
// danh mục văn bản, phân bổ giá, tài sản đọc từ Thong_Tin_Du_An (WF-0 tổng hợp). Mọi phép tính số tiền làm trong code; số nguyên, đồng.
// Phụ lục 01 Văn bản pháp lý: 7 nhóm phần I (mỗi nhóm xếp theo ngày); phần II theo gói thầu (hồ sơ cha, tên theo KHLCNT), gói xếp theo ngày hợp đồng, văn bản con trong gói xếp theo ngày; bản cũ: mỗi hợp đồng kèm BB thỏa thuận liên danh, BB thương thảo, phụ lục HĐ, BB nghiệm thu khối lượng hoàn thành, BB thanh lý;
//   thiếu thành phần bắt buộc thì ghi "Không có trong hồ sơ – đề nghị kiểm tra hồ sơ giấy" và đưa vào sheet phát hiện (R09); đối chiếu Mẫu số 02/QTDA (TT 73/2026/TT-BTC).
// Phụ lục 02: giữ số Soan_File tính; giá trúng thầu, thanh toán để trống khi không có nguồn; cột 8 theo kết quả kiểm toán/thanh tra từng khoản mục.
// Phụ lục công nợ: mỗi dòng chi phí thẩm tra − thanh toán ≠ 0 thành một dòng phải trả (dương) / phải thu (âm).
// Phụ lục 03, 01b, 01c theo mẫu Sở; chi phí liên quan trực tiếp xây dựng/thiết bị cộng thẳng, chi phí chung phân bổ theo tỷ lệ xây dựng : thiết bị; tài sản theo Mẫu số 05/QTDA.
// Lỗi bất kỳ: giữ file Soan_File (đã sửa cấu trúc để Excel mở được) và ghi cảnh báo.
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
function unzipStore(buf) {
  var eocd = -1;
  for (var i = buf.length - 22; i >= 0; i--) { if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) return null;
  var n = buf.readUInt16LE(eocd + 10), off = buf.readUInt32LE(eocd + 16), files = [];
  for (var k = 0; k < n; k++) {
    var method = buf.readUInt16LE(off + 10), csize = buf.readUInt32LE(off + 20);
    var nl = buf.readUInt16LE(off + 28), el = buf.readUInt16LE(off + 30), cl = buf.readUInt16LE(off + 32), lho = buf.readUInt32LE(off + 42);
    if (method !== 0) return null;
    var name = buf.slice(off + 46, off + 46 + nl).toString('utf8');
    var ds = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    files.push({ name: name, data: Buffer.from(buf.slice(ds, ds + csize)) });
    off += 46 + nl + el + cl;
  }
  return files;
}
var BAD = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;
function suaCu(files) {
  // Sửa cấu trúc file Soan_File dựng (dùng khi dựng lại phụ lục bị lỗi)
  files.forEach(function (f) {
    if (!/\.(xml|rels)$/.test(f.name)) return;
    var s = f.data.toString('utf8').replace(BAD, '');
    if (f.name === 'xl/workbook.xml') {
      var calc = (s.match(/<calcPr\b[^>]*\/>/) || [])[0] || '<calcPr fullCalcOnLoad="1"/>';
      s = s.replace(/<calcPr\b[^>]*\/>/g, '');
      if (!/calcId=/.test(calc)) calc = calc.replace('<calcPr', '<calcPr calcId="191029"');
      if (s.indexOf('<bookViews>') < 0) s = s.replace('<sheets>', '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="12300" activeTab="0"/></bookViews><sheets>');
      s = s.replace('</sheets>', '</sheets>' + calc);
    }
    if (f.name === 'xl/styles.xml' && s.indexOf('<cellStyles') < 0) s = s.replace('</cellXfs>', '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>');
    f.data = Buffer.from(s, 'utf8');
  });
  var thuTu = function (n) { return n === '[Content_Types].xml' ? 0 : n === '_rels/.rels' ? 1 : n === 'xl/workbook.xml' ? 2 : /^xl\/_rels/.test(n) ? 3 : n === 'xl/styles.xml' ? 4 : 5; };
  return files.slice().sort(function (a, b) { return thuTu(a.name) - thuTu(b.name) || a.name.localeCompare(b.name); });
}
// ---- Đọc lại sheet do Soan_File dựng ----
// File mẫu lưu bằng công cụ khác ghi chữ dạng mã số ("&#7909;" = "ụ", "&#x1EE5;"): giải mã cả hai dạng (người dùng đưa mẫu 12/2026)
function xun(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-fA-F]+);/g, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&amp;/g, '&'); }
function colIdx(ref) { var m = ref.match(/^([A-Z]+)/), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64); return n - 1; }
function docSheet(x) {
  var rows = [], rr = /<row\s[^>]*?r="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g, m;
  while ((m = rr.exec(x))) {
    var ri = +m[1] - 1, row = [], cr = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c;
    while ((c = cr.exec(m[2] || ''))) {
      var at = c[1], inn = c[2] || '', ref = (at.match(/r="([A-Z]+\d+)"/) || [])[1]; if (!ref) continue;
      var s = +((at.match(/\ss="(\d+)"/) || [])[1] || 0), t = (at.match(/t="([^"]+)"/) || [])[1];
      var f = (inn.match(/<f>([\s\S]*?)<\/f>/) || [])[1], v = (inn.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      var o = { s: s };
      if (t === 'inlineStr') o.v = xun((inn.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1] || '');
      else if (v !== undefined) o.v = Number(v); else o.v = '';
      if (f) o.f = xun(f);
      row[colIdx(ref)] = o;
    }
    rows[ri] = row;
  }
  for (var i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
  return rows;
}
function docWb(files) {
  var F = {}; files.forEach(function (f) { F[f.name] = f.data.toString('utf8'); });
  var rel = {}; (F['xl/_rels/workbook.xml.rels'] || '').replace(/Id="([^"]+)"[^>]*Target="([^"]+)"/g, function (a, id, t) { rel[id] = t; return a; });
  var out = {}; (F['xl/workbook.xml'] || '').replace(/<sheet\s[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g, function (a, n, id) { var p = 'xl/' + String(rel[id] || '').replace(/^\//, '').replace(/^xl\//, ''); if (F[p]) out[xun(n)] = docSheet(F[p]); return a; });
  return out;
}
// ---- Ghi xlsx đúng cấu trúc Excel ----
function esc(s) { return String(s == null ? '' : s).replace(BAD, '').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;'); }
function colL(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function num(v) { if (v === null || v === undefined || v === '') return 0; var n = Number(String(v).split(',').join('')); return isNaN(n) ? 0 : Math.round(n); }
function has(v) { return !(v === null || v === undefined || String(v).trim() === ''); }
function xsheet(sh) {
  var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"' + (sh.dau ? ' tabSelected="1"' : '') + '>' + (sh.freeze ? '<pane ySplit="' + sh.freeze + '" topLeftCell="A' + (sh.freeze + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>' + sh.widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>';
  sh.rows.forEach(function (r, ri) {
    if (!r) r = [];
    x += '<row r="' + (ri + 1) + '">';
    r.forEach(function (c, ci) {
      if (c === null || c === undefined) return;
      var cell = (typeof c === 'object') ? c : { v: c }, ref = colL(ci) + (ri + 1), s = cell.s || 0;
      if (cell.f) x += '<c r="' + ref + '" s="' + s + '"><f>' + esc(cell.f) + '</f></c>';
      else if (typeof cell.v === 'number' && isFinite(cell.v)) x += '<c r="' + ref + '" s="' + s + '"><v>' + cell.v + '</v></c>';
      else if (cell.v === '' || cell.v === null || cell.v === undefined) x += '<c r="' + ref + '" s="' + s + '"/>';
      else x += '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + esc(cell.v) + '</t></is></c>';
    });
    x += '</row>';
  });
  x += '</sheetData>';
  if (sh.merge && sh.merge.length) x += '<mergeCells count="' + sh.merge.length + '">' + sh.merge.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>';
  x += '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  return x;
}
// Kiểu ô: 0 thường; 1 tiêu đề cột; 2 số có viền; 3 số đậm có viền; 4 chữ có viền; 5 tiêu đề lớn; 6 chữ đậm có viền; 7 chữ nền vàng (thiếu hồ sơ); 8 chữ nghiêng; 9 chữ giữa có viền; 10 tiêu đề lớn căn giữa; 11 chữ đậm không viền
function xlsx(sheets) {
  var B = 'borderId="1" applyBorder="1"';
  var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0;[Red]\\-#,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>'
    + '<fonts count="4"><font><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font><font><i/><sz val="12"/><name val="Times New Roman"/></font></fonts>'
    + '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF99"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="2" ' + B + ' xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="164" fontId="0" fillId="0" ' + B + ' xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>'
    + '<xf numFmtId="164" fontId="1" fillId="0" ' + B + ' xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" ' + B + ' xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
    + '<xf numFmtId="0" fontId="1" fillId="0" ' + B + ' xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="3" ' + B + ' xfId="0" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" ' + B + ' xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
    + '<xf numFmtId="165" fontId="0" fillId="0" ' + B + ' xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>'
    + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0"/></styleSheet>';
  var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
  var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="12300" activeTab="0"/></bookViews><sheets>';
  var rel = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
  var ws = [];
  sheets.forEach(function (s, i) {
    var n = i + 1; s.dau = i === 0;
    ct += '<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    wb += '<sheet name="' + esc(s.name).slice(0, 31) + '" sheetId="' + n + '" r:id="rId' + n + '"/>';
    rel += '<Relationship Id="rId' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/>';
    ws.push({ name: 'xl/worksheets/sheet' + n + '.xml', data: xsheet(s) });
  });
  rel += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  ct += '</Types>'; wb += '</sheets>';
  // Lặp dòng tiêu đề cột khi in (như mẫu của Sở): Phụ lục 01, 02 dòng 5-6; Phụ lục 03 dòng 11
  var TIEU_DE = { 'Văn bản pháp lý': '$5:$6', 'Thẩm tra chi tiết': '$5:$6', 'Phân bổ TS': '$11:$11' };
  var dn = sheets.map(function (s, i) { return TIEU_DE[s.name] ? '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + esc(s.name) + '\'!' + TIEU_DE[s.name] + '</definedName>' : ''; }).join('');
  if (dn) wb += '<definedNames>' + dn + '</definedNames>';
  wb += '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
  return zipStore([{ name: '[Content_Types].xml', data: ct }, { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' }, { name: 'xl/workbook.xml', data: wb }, { name: 'xl/_rels/workbook.xml.rels', data: rel }, { name: 'xl/styles.xml', data: styles }].concat(ws));
}
// ---- Tiện ích ----
var boDau = function (s) { return String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); };
var chuanSo = function (v) { return String(v || '').normalize('NFC').toUpperCase().replace(/^\s*SỐ\s*:?/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').normalize('NFC').replace(/[\s\-–_.()]/g, '').replace(/(^|\/)0+(\d)/g, '$1$2'); };
var ngayVN = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || ''); };
var tuKhoa = function (s) { var o = {}; boDau(s).replace(/gói(\s*thầu)?(\s*số)?\s*[a-zđ]{0,4}\s*0*\d+/g, ' ').split(/[^0-9a-zà-ỹđ]+/i).forEach(function (w) { if (w.length >= 3 && !/^(chi|phí|gói|thầu|công|trình|các|và|cho|của|theo|hợp|đồng|dự|án)$/.test(w)) o[w] = 1; }); return Object.keys(o); };
var giong = function (a, b) { var A = tuKhoa(a), B = tuKhoa(b); if (!A.length || !B.length) return 0; var n = 0; A.forEach(function (w) { if (B.indexOf(w) >= 0) n++; }); return n / Math.min(A.length, B.length); };
var H = function (a) { return a.map(function (t) { return t === null ? null : { v: t, s: 1 }; }); };
var T = function (v, s) { return { v: v === null || v === undefined ? '' : v, s: s === undefined ? 4 : s }; };
// Ngày dạng YYYY-MM-DD ghi thành ngày thật của Excel, hiển thị dd/mm/yyyy (kiểu 12); không đọc được thì ghi chữ
var D = function (v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return T(ngayVN(v), 9); return { v: Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000), s: 12 }; };
var N = function (v, s) { return has(v) ? { v: num(v), s: s || 2 } : { v: '', s: s || 2 }; };
// Tên cơ quan, đơn vị viết hoa toàn bộ → chữ thường giữ chữ viết tắt; tách số và ngày ghi kèm số hiệu (cùng cách với Soan_File)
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
// Số văn bản ghi kèm ngày ("308/QĐ-UBND ngày 10/02/2025", hay gặp ở Mẫu số 02/QTDA): tách riêng số và ngày
var NAM = new Date(Date.now() + 7 * 3600000).getUTCFullYear();
function tachSo(so) { var s = String(so == null ? '' : so).trim(), m = s.match(/^(.*?)[,;]?\s+ngày\s+(\d{1,2}\/\d{1,2}\/\d{4})\.?\s*$/i); return m ? { so: m[1].trim(), ngay: m[2] } : { so: s, ngay: '' }; }

// ================= Phụ lục 01: Văn bản pháp lý =================
// Quy tắc hiện hành (người dùng chốt 10/12/2026, 12/12/2026, cập nhật 23/12/2026):
// - Khử trùng số hiệu chuẩn hóa (Đ→D, lệch dấu '/' ↔ '.' ↔ khoảng trắng, thiếu năm, chỉ có số đầu, gõ lệch 1–2 chữ ký hiệu cùng ngày, Word+scan cùng số+ngày, biên bản không số trùng nội dung, hợp đồng nháp chưa điền số).
// - Phần I: chỉ giữ kết quả phê duyệt / kết luận cuối cùng cấp dự án (chủ trương đầu tư, dự án/BCKTKT, thiết kế & dự toán, KHLCNT, nghiệm thu hoàn thành đưa vào sử dụng, kết luận thanh tra/kiểm toán; giữ cả bản dẫn chiếu sau khử trùng); bỏ QĐ giao kế hoạch vốn và mọi tài liệu trung gian/hành chính/năng lực/đấu thầu nội bộ.
// - Phần II: gom theo từng gói thầu thực sự, sắp xếp các gói theo thời điểm ký hợp đồng đầu tiên (xa nhất → gần nhất); phụ lục và hồ sơ con ghép đa tầng về đúng hợp đồng/gói.
function pl01(ctx) {
  var ten = ctx.ten, thieu = ctx.thieu, ghiPH = ctx.phVB;
  var ngayHL = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (!m) return ''; var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (dt.getUTCDate() !== +m[3] || dt.getUTCMonth() !== +m[2] - 1) return ''; return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2); };
  var ngayChu = function (t) { var p = String(t || '').split('/'); return p.length === 3 ? ngayHL(p[2] + '-' + p[1] + '-' + p[0]) : ''; };
  var ngayMs = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
  var lechNgay = function (a, b) { var x = ngayMs(a), y = ngayMs(b); return x === null || y === null ? null : Math.abs(x - y) / 86400000; };
  var laM02 = function (v) { return /Mau 02/.test(String(v.nguon || '')) && !has(v.ban_goc); };
  var coM02 = ctx.dm.some(function (v) { return /Mau 02/.test(String(v.nguon || '') + ' ' + String(v.nguon_khac || '')); });
  var NHOM_L = { chu_truong: 'ct', phe_duyet_du_an: 'da', quyet_dinh_du_an: 'da', dieu_chinh_du_an: 'da', du_toan: 'dt', ke_hoach_lcnt: 'kh', ket_qua_lcnt: 'kq', hop_dong: 'hd', phu_luc_hop_dong: 'pl', thanh_ly: 'tl', bien_ban_thuong_thao: 'tt', thoa_thuan_lien_danh: 'ld', nghiem_thu: 'nt' };
  var chuanLoai = function (loai, so, ty) {
    var l = String(loai || 'khac').trim(), t = boDau(ty || ''), s = String(so || '').trim();
    if (/^(ket_qua_lua_chon_nha_thau|chi_dinh_thau|phe_duyet_ket_qua_lcnt)$/.test(l)) l = 'ket_qua_lcnt';
    else if (/^(thiet_ke_du_toan|phe_duyet_du_toan|dieu_chinh_du_toan)$/.test(l)) l = 'du_toan';
    else if (/^(phe_duyet_chu_truong|dieu_chinh_chu_truong)$/.test(l)) l = 'chu_truong';
    else if (l === 'dieu_chinh') {
      if (/dự toán|thiết kế/.test(t)) l = 'du_toan';
      else if (/kế hoạch lựa chọn/.test(t)) l = 'ke_hoach_lcnt';
      else if (/chủ trương/.test(t)) l = 'chu_truong';
      else if (/dự án|nghiên cứu khả thi|kinh tế/.test(t)) l = 'dieu_chinh_du_an';
      else if (/hợp đồng/.test(t)) l = 'phu_luc_hop_dong';
      else l = 'khac';
    }
    if (l === 'ket_qua_lcnt') {
      if (/(báo cáo đánh giá|danh sách nhà thầu đáp ứng|xếp hạng nhà thầu|phê duyệt\s*(e-)?(hồ sơ mời thầu|hsmt|hsyc))/.test(t)) l = 'tham_dinh';
      else if (/phê duyệt.*dự toán/.test(t) && !/(kết quả|chỉ định thầu|lựa chọn nhà thầu)/.test(t)) l = 'du_toan';
    }
    if (l === 'tham_dinh' && /đính chính quyết định/.test(t)) {
      if (/kế hoạch lựa chọn/.test(t)) l = 'ke_hoach_lcnt';
      else if (/dự án|nghiên cứu khả thi|kinh tế/.test(t)) l = 'dieu_chinh_du_an';
      else if (/dự toán|thiết kế/.test(t)) l = 'du_toan';
    }
    if ((l === 'khac' || l === 'ket_qua_lcnt') && /(giao|điều chỉnh|bổ sung)\s*(chỉ tiêu\s*)?kế hoạch\s*(vốn|đầu tư công|và dự toán ngân sách)/.test(t)) l = 'ke_hoach_von';
    if (/^E\d{10,}_\d+/.test(s) && /hồ sơ mời thầu/i.test(t)) l = 'tham_dinh';
    return l;
  };
  var laSoNhapHD = function (so) {
    var s = String(so || '').trim();
    if (!s) return true;
    if (/^[\s.…_–-]*\//.test(s)) return true;
    if (/^gói\s*(thầu)?\s*(số)?\s*\d+/i.test(s) && s.indexOf('/') < 0) return true;
    return false;
  };
  var laVBQPHoacRac = function (v) {
    var s = String(v.so || ''), t = boDau(v.trich_yeu || ''), l = String(v.loai || '');
    if (l === 'nang_luc') return true;
    if (/đăng ký kinh doanh|giấy ủy quyền|văn bản ủy quyền|thay đổi địa chỉ|chứng chỉ|năng lực/.test(boDau(s) + ' ' + t)) return true;
    if (/\/Q[ĐD]-(BTC|TTG|BXD|BKHĐT|BNV|CP)\b/i.test(s) && /(chức năng|nhiệm vụ|quyền hạn|cơ cấu tổ chức|sửa đổi.*bổ sung.*quyết định số \d+\/q[đd]-btc)/.test(t)) return true;
    if (l === 'hop_dong' && !has(v.ban_goc) && laSoNhapHD(s)) return true;
    return false;
  };
  var khongGach = function (s) { return chuanSo(tachSo(s).so).replace(/\//g, ''); };
  var khongNam = function (s) { return chuanSo(tachSo(s).so).replace(/(?:^|\/)(?:19|20)\d{2}(?=\/|$)/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, ''); };
  var soDau = function (x) { var a = chuanSo(tachSo(x).so).match(/^(\d+(?:\.\d+)*[A-Z]?)(?:\/|$)/); return a ? a[1] : ''; };
  var namSo = function (x) { var a = String(tachSo(x).so).match(/(?:^|[\/.])((?:19|20)\d{2})(?=[\/.\s]|$)/); return a ? a[1] : ''; };
  var duoiChu = function (x) { return chuanSo(tachSo(x).so).replace(/^\d+(?:\.\d+)*[A-Z]?\/?/, '').replace(/(?:^|\/)(?:19|20)\d{2}(?=\/|$)/g, '').replace(/[^A-Z0-9]/g, ''); };
  var lev = function (a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
    var prev = [], i, j; for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      var cur = [i];
      for (j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], cur[j - 1]);
      prev = cur;
    }
    return prev[n];
  };
  // Chuẩn hóa bản sao nhẹ để không sửa mảng gốc của ctx
  var dmSach = [];
  ctx.dm.forEach(function (v) {
    if (!v) return;
    var o = Object.assign({}, v);
    o.loai = chuanLoai(o.loai, o.so, o.trich_yeu);
    if (laVBQPHoacRac(o)) return;
    dmSach.push(o);
  });
  // Gộp văn bản trùng số hiệu chuẩn hóa (Đ→D) và biên bản không số trùng (cùng loại, cùng ngày, cùng nội dung)
  var gocPL = function (v) { return v.loai === 'phu_luc_hop_dong' && has(v.hop_dong_so) ? khongGach(tachSo(v.hop_dong_so).so) : ''; };
  var khacGoc = function (a, b) { return a.some(x => gocPL(x) && b.some(y => gocPL(y) && gocPL(x) !== gocPL(y))); };
  var theoSo = {}, ds = [];
  dmSach.forEach(function (v) {
    var k = chuanSo(tachSo(v.so).so);
    var ng = ngayHL(v.ngay) || ngayChu(tachSo(v.so).ngay);
    if (k.length >= 2 && theoSo[k]) {
      var nhomT = theoSo[k];
      var hop = nhomT.filter(function (m) {
        if (khacGoc(m.ds, [v])) return false;
        var m0 = m.ds[0], lA = NHOM_L[m0.loai] || m0.loai, lB = NHOM_L[v.loai] || v.loai;
        if (lA !== lB && !(m0.loai === 'khac' || v.loai === 'khac')) return false;
        var mNg = m.ds.map(function (x) { return ngayHL(x.ngay) || ngayChu(tachSo(x.so).ngay); }).filter(Boolean)[0] || '';
        if (has(m0.ban_goc) && has(v.ban_goc) && m0.ref !== v.ref && !/^(hop_dong|phu_luc_hop_dong)$/.test(v.loai) && (/Trùng số với văn bản/.test(String(v.ghi_chu_so || '') + ' ' + String(m0.ghi_chu_so || '')) || (mNg && ng && mNg !== ng && giong(m0.trich_yeu, v.trich_yeu) < 0.7))) return false;
        return true;
      })[0];
      if (hop) { hop.ds.push(v); return; }
    }
    if (!k) {
      var trungBB = ds.filter(function (m) {
        if (m.k) return false;
        var m0 = m.ds[0], mNg = ngayHL(m0.ngay);
        if (m0.loai !== v.loai || !ng || mNg !== ng) return false;
        if (has(v.hop_dong_so) && has(m0.hop_dong_so) && chuanSo(v.hop_dong_so) !== chuanSo(m0.hop_dong_so)) return false;
        if (has(v.goi) && has(m0.goi) && boDau(v.goi) !== boDau(m0.goi)) return false;
        if (num(v.gia_tri_vnd) && num(m0.gia_tri_vnd) && num(v.gia_tri_vnd) !== num(m0.gia_tri_vnd)) return false;
        return boDau(m0.trich_yeu) === boDau(v.trich_yeu);
      })[0];
      if (trungBB) { trungBB.ds.push(v); return; }
    }
    var m = { ds: [v], k: k };
    if (k.length >= 2) (theoSo[k] = theoSo[k] || []).push(m);
    ds.push(m);
  });
  // Tính ngày đại diện và loại đại diện sơ bộ cho từng nhóm để gộp biến thể số hiệu
  var tinhSoBo = function (m) {
    var ban = m.ds.filter(function (v) { return has(v.ban_goc); })[0] || null, m2 = m.ds.filter(laM02)[0] || null, v0 = ban || m2 || m.ds[0];
    var lo = m.ds.map(function (v) { return v.loai; }).filter(function (l) { return l && l !== 'khac'; })[0] || v0.loai;
    var nBan = ban ? ngayHL(ban.ngay) : '', nSo = '', nM02 = '', nKhac = '';
    m.ds.forEach(function (v) { if (!nSo) nSo = ngayChu(tachSo(v.so).ngay); if (!has(v.ban_goc)) { if (laM02(v)) { if (!nM02) nM02 = ngayHL(v.ngay); } else if (!nKhac) nKhac = ngayHL(v.ngay); } });
    m._lo = lo; m._ng = nBan || nSo || nM02 || nKhac || ''; m._so = tachSo(v0.so).so; m._ban = !!ban;
  };
  ds.forEach(tinhSoBo);
  var benNhan = function (v) { var a = String(v.co_quan || '').match(/\s(?:và|với)\s+(.+)$/); return a ? boDau(chuThuong(a[1])) : ''; };
  var coBan = function (m) { return m.ds.some(function (v) { return has(v.ban_goc); }); };
  var tuKyHieu = function (s) { return chuanSo(tachSo(s).so).split('/').filter(function (w) { return w.length >= 4 && !/^\d+$/.test(w) && !/^(HD|PL|HDKT|HDTV|PLHD)$/.test(w); }); };
  // Gộp biến thể số hiệu (cùng loại + cùng ngày: lệch dấu '/' ↔ '.', chỉ có số đầu, thiếu năm, gõ lệch 1-2 chữ ký hiệu; hợp đồng lệch ký hiệu/bản nháp)
  var gopVao = function (a, b) {
    b.gop = true; a.ds = a.ds.concat(b.ds);
    var sb = b.ds.map(function (v) { return tachSo(v.so).so; }).filter(Boolean);
    if (sb.length) a.soKhac = (a.soKhac || []).concat(sb);
    tinhSoBo(a);
  };
  var uuHon = function (a, b) {
    if (coBan(a) !== coBan(b)) return coBan(a);
    if (laSoNhapHD(a._so) !== laSoNhapHD(b._so)) return !laSoNhapHD(a._so);
    var aG = a._so.indexOf('/') >= 0, bG = b._so.indexOf('/') >= 0; if (aG !== bG) return aG;
    var aN = !!namSo(a._so), bN = !!namSo(b._so); if (aN !== bN) return aN;
    return a._so.length >= b._so.length;
  };
  for (var ii = 0; ii < ds.length; ii++) {
    var a = ds[ii]; if (a.gop || !a._so) continue;
    for (var jj = ii + 1; jj < ds.length; jj++) {
      var b = ds[jj]; if (b.gop || !b._so) continue;
      var lA = NHOM_L[a._lo] || a._lo, lB = NHOM_L[b._lo] || b._lo;
      if (lA !== lB || khacGoc(a.ds, b.ds)) continue;
      var cungNg = !!(a._ng && b._ng && a._ng === b._ng);
      var laGop = false;
      // 1. Khác mỗi dấu '/' ↔ '.' ↔ khoảng trắng (vd 02/2023/KAVC-QH và 02.2023/KAVC-QH)
      if (khongGach(a._so) && khongGach(a._so) === khongGach(b._so) && (cungNg || !a._ng || !b._ng)) laGop = true;
      // 2. Cùng ngày, cùng số đầu: chỉ có số đầu (82 vs 82/QĐ-BQL), thiếu năm (75/HĐ-TVTĐ vs 75/2025/HĐ-TVTĐ), hoặc gõ lệch 1-2 chữ ký hiệu
      else if (cungNg && soDau(a._so) && soDau(a._so) === soDau(b._so)) {
        var sa = chuanSo(a._so), sb2 = chuanSo(b._so);
        if ((sa.indexOf('/') < 0 && sb2.indexOf(soDau(a._so) + '/') === 0) || (sb2.indexOf('/') < 0 && sa.indexOf(soDau(b._so) + '/') === 0)) laGop = true;
        else if (khongNam(a._so).replace(/\//g, '') === khongNam(b._so).replace(/\//g, '')) laGop = true;
        else {
          var ua = duoiChu(a._so), ub = duoiChu(b._so);
          if (ua && ub && ((ua.length >= 5 && ub.length >= 5 && lev(ua, ub) <= 2) || (ua.length === ub.length && ua.length >= 4 && ua.split('').sort().join('') === ub.split('').sort().join('')))) laGop = true;
        }
      }
      // 3. Hợp đồng lệch ký hiệu giữa bản gốc và dẫn chiếu/Mẫu 02 (vd 303/2025/HĐKT/CONINCO/T.QX4 vs 303/2025/CONINCO/T.QX4)
      if (!laGop && a._lo === 'hop_dong' && coBan(a) !== coBan(b) && soDau(a._so) && soDau(a._so) === soDau(b._so)) {
        var na = namSo(a._so), nb = namSo(b._so), namHop = !na || !nb || na === nb;
        if (namHop) {
          var giaA = a.ds.map(function (v) { return num(v.gia_tri_vnd); }).filter(Boolean), cungGia = b.ds.some(function (v) { return num(v.gia_tri_vnd) && giaA.indexOf(num(v.gia_tri_vnd)) >= 0; });
          var benA = a.ds.map(benNhan).filter(Boolean), cungBen = b.ds.some(function (v) { var x = benNhan(v); return x && benA.indexOf(x) >= 0; });
          var khA = tuKyHieu(a._so), khB = tuKyHieu(b._so), chungKH = khA.some(function (w) { return khB.indexOf(w) >= 0; });
          var ganNg = lechNgay(a._ng, b._ng);
          var ganTen = giong(a.ds[0].goi || a.ds[0].trich_yeu, b.ds[0].goi || b.ds[0].trich_yeu) >= 0.5;
          if (cungGia || cungBen || (ganNg !== null && ganNg <= 5 && (chungKH || ganTen))) laGop = true;
        }
      }
      // 4. Hợp đồng bản nháp chưa điền số (……/2023/HĐ-…, /2022/HĐTr-…) gộp vào hợp đồng chính thức cùng gói + cùng giá hoặc ngày gần nhau
      if (!laGop && a._lo === 'hop_dong' && laSoNhapHD(a._so) !== laSoNhapHD(b._so)) {
        var giaA2 = a.ds.map(function (v) { return num(v.gia_tri_vnd); }).filter(Boolean), cungGia2 = b.ds.some(function (v) { return num(v.gia_tri_vnd) && giaA2.indexOf(num(v.gia_tri_vnd)) >= 0; });
        var ganNg2 = lechNgay(a._ng, b._ng);
        var ganTen2 = giong((a.ds[0].goi || '') + ' ' + (a.ds[0].trich_yeu || ''), (b.ds[0].goi || '') + ' ' + (b.ds[0].trich_yeu || '')) >= 0.65;
        if (ganTen2 && (cungGia2 || (ganNg2 !== null && ganNg2 <= 15))) laGop = true;
      }
      if (laGop) {
        if (uuHon(a, b)) gopVao(a, b);
        else { gopVao(b, a); break; }
      }
    }
  }
  ds = ds.filter(function (m) { return !m.gop; });
  ds.forEach(function (m) {
    var dsHopLe = m.ds.filter(function (v) { return !(m._lo === 'hop_dong' && laSoNhapHD(v.so)); });
    var ban = dsHopLe.filter(function (v) { return has(v.ban_goc); })[0] || m.ds.filter(function (v) { return has(v.ban_goc); })[0] || null;
    var m2 = dsHopLe.filter(laM02)[0] || m.ds.filter(laM02)[0] || null;
    var v0 = ban || m2 || dsHopLe[0] || m.ds[0];
    m.v = v0; m.ban = ban; m.m02 = m2;
    m.loai = m.ds.map(function (v) { return v.loai; }).filter(function (l) { return l && l !== 'khac'; })[0] || v0.loai;
    m.loai_con = (m.ds.filter(function (v) { return has(v.loai_con); })[0] || v0).loai_con;
    // Chọn số hiệu đầy đủ nhất (ưu tiên bản gốc hợp lệ; nếu bản gốc chỉ có số đầu hoặc thiếu năm/thiếu Đ thì nâng cấp từ nguồn đầy đủ hơn)
    var soChon = tachSo(v0.so).so;
    m.ds.forEach(function (v) {
      var s = tachSo(v.so).so; if (!s || (m.loai === 'hop_dong' && laSoNhapHD(s))) return;
      if (!soChon || (m.loai === 'hop_dong' && laSoNhapHD(soChon))) { soChon = s; return; }
      if (soChon.indexOf('/') < 0 && s.indexOf('/') >= 0) { soChon = s; return; }
      if (!namSo(soChon) && namSo(s) && khongNam(soChon).replace(/\//g, '') === khongNam(s).replace(/\//g, '')) { soChon = s; return; }
      if (!/[Đđ]/.test(soChon) && /[Đđ]/.test(s) && chuanSo(soChon) === chuanSo(s)) soChon = s;
    });
    soChon = String(soChon || '').replace(/\s+\/\s*/g, '/').trim();
    m.so = soChon; m.k = chuanSo(soChon);
    var nBan = ban ? ngayHL(ban.ngay) : '', nSo = '', nM02 = '', nKhac = '';
    m.ds.forEach(function (v) { if (!nSo) nSo = ngayChu(tachSo(v.so).ngay); if (!has(v.ban_goc)) { if (laM02(v)) { if (!nM02) nM02 = ngayHL(v.ngay); } else if (!nKhac) nKhac = ngayHL(v.ngay); } });
    m.ngay = nBan || nSo || nM02 || nKhac || '';
    var cq2 = m.ds.map(function (v) { return String(v.co_quan || '').trim(); }).filter(function (c) { return /\s(và|với)\s/i.test(c); })[0] || '';
    m.cqBen = cq2 ? chuThuong(cq2.replace(/\s+với\s+/i, ' và ')) : '';
    m.cq = chuThuong(String((ban && ban.co_quan) || v0.co_quan || cq2 || '').trim());
    m.ty = String((ban && ban.trich_yeu) || v0.trich_yeu || (m.ds.map(function (v) { return v.trich_yeu; }).filter(Boolean)[0] || '')).replace(/\s+/g, ' ').trim();
    var g = m.ds.map(function (v) { return v.gia_tri_vnd; }).filter(function (x) { return num(x) > 0; });
    m.gia = ban && num(ban.gia_tri_vnd) > 0 ? ban.gia_tri_vnd : (g[0] || '');
    // ghi chú → sheet Phát hiện (nội bộ)
    var gc = [];
    (ban ? [ban] : m.ds).forEach(function (v) { if (v.ghi_chu_so && gc.indexOf(v.ghi_chu_so) < 0) gc.push(v.ghi_chu_so); });
    if (m.soKhac) {
      var khacS = m.soKhac.filter(function (s) { return s && s !== m.so; }).filter(function (s, i, a) { return a.indexOf(s) === i; });
      if (khacS.length) gc.push('số văn bản ghi khác nhau giữa các nguồn: ' + khacS.join(', ') + ' và ' + m.so + '; phụ lục gộp một dòng theo ' + m.so);
    }
    if (!ban) gc.push(m2 ? 'chỉ có trong Mẫu số 02/QTDA, không có bản gốc trong hồ sơ' : 'không có bản gốc trong hồ sơ (dẫn chiếu từ văn bản khác)');
    else if (coM02 && !m2 && /^(chu_truong|phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an|ke_hoach_lcnt|ket_qua_lcnt|du_toan|hop_dong|phu_luc_hop_dong)$/.test(m.loai) && !m.ds.some(function (v) { return /Mau 02/.test(String(v.nguon_khac || '')); })) gc.push('chưa kê trong Mẫu số 02/QTDA');
    var cac = [], khac = {};
    [['bản gốc', nBan], ['số hiệu ghi kèm ngày', nSo], ['Mẫu số 02/QTDA', nM02], ['văn bản dẫn chiếu', nKhac]].forEach(function (p) { if (p[1]) { cac.push(p[0] + ' ghi ngày ' + ngayVN(p[1])); khac[p[1]] = 1; } });
    if (ban && has(ban.ngay) && !nBan) { cac.unshift('bản gốc đọc ra ngày không hợp lệ (' + ban.ngay + ')'); khac['x'] = 1; }
    if (Object.keys(khac).length > 1) gc.push('ngày văn bản khác nhau giữa các nguồn: ' + cac.join('; ') + '; phụ lục ghi ngày ' + (m.ngay ? ngayVN(m.ngay) : '(trống)') + ' (ưu tiên bản gốc, rồi ngày ghi kèm số hiệu, rồi Mẫu số 02/QTDA)');
    m.gc = gc;
  });
  var tenVB = function (m) { return (m.so ? 'văn bản số ' + m.so : '"' + m.ty.slice(0, 80) + '"') + (m.ngay ? ' ngày ' + ngayVN(m.ngay) : ''); };
  var ghiChu = function (m) { if (m.gc.length) ghiPH.push(tenVB(m) + ': ' + m.gc.join('; ')); };
  var dong = function (stt, nd, m, cq, gia) { ghiChu(m); var row = [null, T(stt, 9), T(nd), T(m.so || ''), D(m.ngay), T(cq === undefined ? m.cq : cq), gia === null ? T('') : N(gia === undefined ? m.gia : gia), T('')];
    // Chỉ máy xem nháp nhận metadata. Không ghi URL hoặc relationship vào XLSX.
    if (typeof $ !== 'undefined' && typeof $.nguonPL === 'function') {
      row.tep = [...new Set(m.ds.flatMap(v => v.ban_goc && Array.isArray(v.tep_pl) ? v.tep_pl : []))];
    }
    return row;
  };
  var r = [[null, { v: 'Phụ lục 01', s: 11 }], [null, { v: 'VĂN BẢN PHÁP LÝ', s: 10 }], [null, { v: 'Dự án: ' + ten, s: 11 }], [],
    [null, { v: 'STT', s: 1 }, { v: 'Tên văn bản', s: 1 }, { v: 'Số, ngày, tháng, năm ban hành', s: 1 }, { v: '', s: 1 }, { v: 'Cơ quan ban hành', s: 1 }, { v: 'Số tiền', s: 1 }, { v: 'Ghi chú', s: 1 }],
    [null, { v: '', s: 1 }, { v: '', s: 1 }, { v: 'Số', s: 1 }, { v: 'Ngày', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }]];
  var merge = ['B1:H1', 'B2:H2', 'B3:H3', 'B5:B6', 'C5:C6', 'D5:E5', 'F5:F6', 'G5:G6', 'H5:H6'];
  var theoNgay = function (a, b) { return String(a.ngay || '9999').localeCompare(String(b.ngay || '9999')) || String(a.so || '').localeCompare(String(b.so || '')); };
  var la03 = function (m) { var t = boDau(m.ty) + ' ' + boDau(m.so); return /03\.?c\b|giá trị quyết toán hợp đồng/.test(t) ? '03c' : (/03\.?a\b|xác định giá trị khối lượng/.test(t) ? '03a' : ''); };
  var laCon = function (m) { return /^(phu_luc_hop_dong|bien_ban_thuong_thao|thoa_thuan_lien_danh|thanh_ly|ket_qua_lcnt|nghiem_thu)$/.test(m.loai) || !!la03(m); };
  // Mục I (người dùng chốt 23/12/2026): chỉ giữ kết quả phê duyệt/kết luận cuối cùng cấp dự án (chủ trương, dự án/BCKTKT, thiết kế & dự toán, KHLCNT, nghiệm thu hoàn thành đưa vào sử dụng, kết luận thanh tra/kiểm toán); bỏ QĐ kế hoạch vốn và mọi tài liệu trung gian/đấu thầu nội bộ/hành chính
  var laVBMucI = function (m) {
    var l = m.loai, t = boDau(m.ty), s = String(m.so || '').trim();
    if (/^(ke_hoach_von|tham_dinh|chung_tu_thanh_toan|to_trinh|nang_luc|khoi_cong|ban_giao)$/.test(l)) return false;
    if (/(giao|điều chỉnh|bổ sung)\s*(chỉ tiêu\s*)?kế hoạch\s*(vốn|đầu tư công|và dự toán ngân sách)/.test(t)) return false;
    if (/(báo cáo thẩm định|thông báo kết quả thẩm định|báo cáo đánh giá|hồ sơ mời thầu|e-hsmt|hsyc|tổ chuyên gia|tổ thẩm định|danh sách nhà thầu|xếp hạng nhà thầu|nộp phí|thay đổi địa chỉ|đăng ký kinh doanh|ủy quyền|báo cáo tiến độ|báo cáo hoàn thành công tác giám sát|phương án kỹ thuật khảo sát|nhiệm vụ khảo sát|quy hoạch phân khu|quy hoạch tổng mặt bằng|quy hoạch chi tiết|quy hoạch chung|đánh giá tác động môi trường|phòng cháy chữa cháy|pccc)/.test(t)) {
      if (!(l === 'du_toan' && /dự toán/.test(t) && !/phương án kỹ thuật/.test(t))) return false;
    }
    if (l === 'chu_truong') return /(^|\/)(NQ|Q[ĐD])\b/i.test(s) || /^(nghị quyết|quyết định)/.test(t) || (/chủ trương đầu tư/.test(t) && /phê duyệt|điều chỉnh/.test(t));
    if (/^(phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an)$/.test(l)) return true;
    if (l === 'du_toan') return /(^|\/)Q[ĐD]\b/i.test(s) || /quyết định|phê duyệt|điều chỉnh|đính chính/.test(t);
    if (l === 'ke_hoach_lcnt') return true;
    if (l === 'kiem_toan' || l === 'thanh_tra') return true;
    if (l === 'nghiem_thu' && /^hoan_thanh_(dua_vao_su_dung|ky_thuat)$/.test(m.loai_con || '')) return true;
    if (l === 'ket_qua_lcnt') return !/^(KQ|E)\d{10,}_\d+/i.test(s) && (/(^|\/)Q[ĐD]\b/i.test(s) || /quyết định|phê duyệt/.test(t));
    if (/chấp thuận kết quả nghiệm thu hoàn thành|kết luận (thanh tra|kiểm toán)|báo cáo kiểm toán độc lập/.test(t)) return true;
    return false;
  };
  var vbI = [], hd = [], con = [];
  ds.forEach(function (m) {
    var l = m.loai;
    if (l === 'hop_dong') { hd.push(m); return; }
    if (l === 'nghiem_thu' && /^hoan_thanh_(dua_vao_su_dung|ky_thuat)$/.test(m.loai_con || '')) { if (laVBMucI(m)) vbI.push(m); return; }
    if (laCon(m)) { con.push(m); return; }
    if (laVBMucI(m)) vbI.push(m);
  });
  // tên văn bản phần I: loại văn bản theo số hiệu + trích yếu ("Nghị quyết phê duyệt chủ trương…", "Quyết định phê duyệt…")
  var tenVBI = function (m) {
    var t = String(m.ty || '').replace(/\s+/g, ' ').trim(), so = String(m.so || '').toUpperCase(), lo = '';
    if (/\/NQ\b|NQ-/.test(so)) lo = 'Nghị quyết'; else if (/\/Q[ĐD]\b|Q[ĐD]-/.test(so)) lo = 'Quyết định'; else if (/\/TB\b|TB-/.test(so)) lo = 'Thông báo'; else if (/\/BC\b|BC-/.test(so)) lo = 'Báo cáo';
    if (!t) return lo || m.so || '';
    if (!lo || boDau(t).indexOf(boDau(lo)) === 0 || /^(văn bản|công văn|thông báo|biên bản|báo cáo|tờ trình|kết luận|đính chính)/i.test(t)) return t.charAt(0).toUpperCase() + t.slice(1);
    return lo + ' ' + t.charAt(0).toLowerCase() + t.slice(1);
  };
  // Phần II: ghép phụ lục và hồ sơ con về đúng hợp đồng / gói thầu
  var pbG = (ctx.pb && ctx.pb.goi) || [];
  var goiPB = function (m) {
    var ks = m.ds.map(function (v) { return chuanSo(tachSo(v.so).so); }).concat([m.k]).filter(Boolean);
    return pbG.filter(function (g) { return g.hop_dong && String(g.hop_dong).split(/\s*,\s*/).some(function (x) { var cx = chuanSo(tachSo(x).so); return cx && ks.indexOf(cx) >= 0; }); })[0] || null;
  };
  var tGoi = function (t) { return boDau(t).replace(/^(quyết định phê duyệt (kết quả lựa chọn nhà thầu|chỉ định thầu)|phê duyệt (kết quả lựa chọn nhà thầu|chỉ định thầu)|phụ lục hợp đồng(\s+số\s+\S+)?|phụ lục(\s+số\s+\S+)?|hợp đồng(\s+(kinh tế|tư vấn|xây dựng|thi công))?(\s+số\s+\S+)?|biên bản (thương thảo|nghiệm thu|thanh lý)( hợp đồng)?|về việc|thực hiện)\s*/g, '').trim(); };
  var so0 = function (s) { var x = String(tachSo(s).so).match(/^\s*0*(\d+(?:\.\d+)*)/); return x ? x[1] : ''; };
  var kyHieu = function (s) {
    var o = {};
    chuanSo(tachSo(s).so).replace(/^\d+(?:\.\d+)*[A-Z]?/, '').replace(/(?:^|\/)(?:19|20)\d{2}(?=\/|$)/g, '/').split(/[^A-Z0-9]+/).forEach(function (w) {
      w = w.replace(/^PL/, '').replace(/^HD/, '').replace(/^TV/, function (m, off, full) { return full.length > 4 ? m : ''; });
      if (w.length >= 2 && !/^\d+$/.test(w)) o[w] = 1;
    });
    return Object.keys(o);
  };
  var trichHDSo = function (ty) {
    var m = String(ty || '').match(/hợp\s+đồng(?:\s+(?:kinh\s+tế|tư\s+vấn|xây\s+dựng|thi\s+công))?\s+số\s*:?\s*([0-9A-Za-zĐđ\/.\-_]+(?:\/[0-9A-Za-zĐđ\/.\-_]+)*)/i);
    return m ? m[1].replace(/[.,;)]+$/, '') : '';
  };
  var dice = function (a, b) {
    var A = tuKhoa(a), B = tuKhoa(b);
    if (!A.length || !B.length) return 0;
    var n = 0; A.forEach(function (w) { if (B.indexOf(w) >= 0) n++; });
    return (2 * n) / (A.length + B.length);
  };
  var soGoiTuChuoi = function (t) {
    var s = boDau(t);
    var m0 = s.match(/^\s*(?:gói(?:\s*thầu)?(?:\s*số)?\s*:?\s*)+([a-zđ]{0,4})\s*-?\s*0*(\d{1,3})\b/);
    if (m0) return (m0[1].replace(/đ/g, 'd').toUpperCase() || 'N') + parseInt(m0[2], 10);
    var m1 = s.match(/^\s*([a-zđ]{0,4})\s*-?\s*0*(\d{1,3})\s*[:\-–]/);
    if (m1) return (m1[1].replace(/đ/g, 'd').toUpperCase() || 'N') + parseInt(m1[2], 10);
    var s2 = s.replace(/(giám sát\s+(?:thi công|xây lắp|lắp đặt|khảo sát|các)|thẩm định\s+(?:e-)?hsmt[^.;,:]*|lập\s+(?:e-)?hsmt[^.;,:]*|đánh giá\s+(?:e-)?hsdt[^.;,:]*|bảo hiểm\s+(?:công trình|xây dựng)[^.;,:]*)gói(?:\s*thầu)?(?:\s*số)?\s*:?\s*[a-zđ]{0,4}\s*0*\d+/g, ' ');
    var m2 = s2.match(/(?:^|[\s:(\-–])gói(?:\s*thầu)?(?:\s*số)?\s*:?\s*([a-zđ]{0,4})\s*-?\s*0*(\d{1,3})\b/);
    return m2 ? (m2[1].replace(/đ/g, 'd').toUpperCase() || 'N') + parseInt(m2[2], 10) : '';
  };
  var soGoiChinh = function (m) {
    for (var i = 0; i < m.ds.length; i++) { if (m.ds[i].goi) { var r1 = soGoiTuChuoi(m.ds[i].goi); if (r1) return r1; } }
    return soGoiTuChuoi(m.ty);
  };
  var laTuVan = function (t) { return /(tư vấn|giám sát|thẩm tra|thẩm định|khảo sát|lập\s*(báo cáo|hsmt|e-hsmt|quy hoạch|thiết kế|đánh giá)|đánh giá\s*(e-)?hsdt|bảo hiểm|kiểm toán|kiểm định|quản lý dự án)/.test(boDau(t)); };
  var laThiCong = function (t) { var s = boDau(t); return !laTuVan(s) && /(thi công|xây lắp|cung cấp và lắp đặt|mua sắm thiết bị|lắp đặt thiết bị|xây dựng công trình)/.test(s); };
  var hopTinhChat = function (a, b) {
    var tvA = laTuVan(a), tcA = laThiCong(a), tvB = laTuVan(b), tcB = laThiCong(b);
    if ((tvA && tcB) || (tcA && tvB)) return false;
    return true;
  };
  var vanBanText = function (m) {
    var a = [m.ty];
    m.ds.forEach(function (v) { if (v.goi) a.push(v.goi); if (v.trich_yeu) a.push(v.trich_yeu); });
    return a.join(' ');
  };
  var dsKhoa = function (m) { var o = {}; m.ds.forEach(function (v) { if (v.goi_key) o[v.goi_key] = 1; }); return Object.keys(o); };
  var demKhoa = {}; hd.forEach(function (h) { dsKhoa(h).forEach(function (k) { demKhoa[k] = (demKhoa[k] || 0) + 1; }); });
  var demGoi = {}; hd.forEach(function (h) { var o = {}; h.ds.forEach(function (v) { var t = tGoi(v.trich_yeu); if (t.length >= 10) o[t] = 1; }); Object.keys(o).forEach(function (t) { demGoi[t] = (demGoi[t] || 0) + 1; }); });
  var demSo0 = {}; hd.forEach(function (h) { var a = so0(h.so); if (a) demSo0[a] = (demSo0[a] || 0) + 1; });
  var tatCaSoHD = function (h) {
    var o = {};
    h.ds.forEach(function (v) { var s = tachSo(v.so).so; if (s) { o[chuanSo(s)] = 1; o[khongGach(s)] = 1; } });
    if (h.so) { o[chuanSo(h.so)] = 1; o[khongGach(h.so)] = 1; }
    return o;
  };
  var diem = function (c, h) {
    var d = 0, cTxt = vanBanText(c), hTxt = vanBanText(h);
    // 1. Khớp trực tiếp số hợp đồng gốc (từ trường hop_dong_so hoặc trích trong trích yếu)
    var hSoMap = tatCaSoHD(h);
    var cHdSos = [];
    c.ds.forEach(function (v) {
      if (has(v.hop_dong_so)) cHdSos.push(v.hop_dong_so);
      var tr = trichHDSo(v.trich_yeu); if (tr) cHdSos.push(tr);
    });
    if (cHdSos.some(function (s) {
      var cs = chuanSo(tachSo(s).so), kg = khongGach(s);
      if (hSoMap[cs] || hSoMap[kg]) return true;
      return soDau(s) && soDau(s) === soDau(h.so) && khongNam(s).replace(/\//g, '') === khongNam(h.so).replace(/\//g, '');
    })) return 6;
    // Khóa an toàn thời gian: phụ lục không thể ký trước hợp đồng gốc quá 5 ngày
    if (c.loai === 'phu_luc_hop_dong' && c.ngay && h.ngay && ngayMs(c.ngay) + 5 * 86400000 < ngayMs(h.ngay)) return 0;
    // 2. Phụ lục mang đúng số hợp đồng gốc
    if (c.loai === 'phu_luc_hop_dong' && c.k && hSoMap[c.k]) return 5.5;
    // Khóa an toàn số gói: nếu cả hai nêu rõ số gói chính khác nhau (và không trùng số đầu phụ lục) → không ghép
    var sgC = soGoiChinh(c), sgH = soGoiChinh(h);
    if (sgC && sgH && sgC !== sgH && !(c.loai === 'phu_luc_hop_dong' && so0(c.so) && so0(c.so) === so0(h.so))) return 0;
    var sim = giong(cTxt, hTxt), dSim = dice(cTxt, hTxt), hopTC = hopTinhChat(cTxt, hTxt);
    // 3. Phụ lục / hồ sơ con khớp số đầu hợp đồng (01A/PLHĐ ↔ 01/2022/HĐKT, 01A/2022/PLHĐKS ↔ 01/2022/HĐKS)
    if (c.loai !== 'ket_qua_lcnt') {
      var a = so0(c.so);
      if (a && a === so0(h.so)) {
        var kc = kyHieu(c.so), kh = kyHieu(h.so);
        var khopKH = kc.some(function (w) { return kh.some(function (x) { return x === w || (x.length >= 3 && w.length >= 3 && (x.indexOf(w) >= 0 || w.indexOf(x) >= 0)); }); });
        if (khopKH) d = Math.max(d, 4.5 + dSim * 0.4);
        else if (c.loai === 'phu_luc_hop_dong' && sim >= 0.45 && hopTC) d = Math.max(d, 4 + dSim * 0.4);
        else if (c.loai === 'phu_luc_hop_dong' && demSo0[a] === 1 && hopTC) d = Math.max(d, 3.8);
      }
    }
    // 4. Khớp tên gói tuyệt đối (khi duy nhất), hoặc khớp số gói chính, hoặc tương đồng trích yếu mạnh (Dice phân biệt lập vs thẩm tra)
    c.ds.forEach(function (v) { var t = tGoi(v.trich_yeu); if (t.length >= 10 && demGoi[t] === 1 && h.ds.some(function (w) { return tGoi(w.trich_yeu) === t; })) d = Math.max(d, 4); });
    if (sgC && sgH && sgC === sgH && hopTC) {
      var ganNg = lechNgay(c.ngay, h.ngay);
      if (dSim >= 0.4 || sim >= 0.5) d = Math.max(d, 3.6 + dSim * 0.35 + (ganNg !== null && ganNg <= 15 ? 0.1 : 0));
      else if (hd.filter(function (x) { return soGoiChinh(x) === sgC && hopTinhChat(cTxt, vanBanText(x)); }).length === 1) d = Math.max(d, 3.5);
      else if (ganNg !== null && ganNg <= 10) d = Math.max(d, 3.45);
    }
    if (sim >= 0.72 && hopTC) d = Math.max(d, 3 + dSim * 0.5);
    // 5. Khớp goi_key duy nhất
    var kh2 = dsKhoa(h);
    if (dsKhoa(c).some(function (k) { return demKhoa[k] === 1 && kh2.indexOf(k) >= 0; }) && (!sgC || !sgH || sgC === sgH)) d = Math.max(d, 2.5 + dSim * 0.3);
    // 6. Khớp giá trị duy nhất
    if (num(c.gia) > 0 && h.ds.some(function (v) { return num(v.gia_tri_vnd) === num(c.gia); }) && hd.filter(function (x) { return x.ds.some(function (v) { return num(v.gia_tri_vnd) === num(c.gia); }); }).length === 1) d = Math.max(d, 1.5);
    return Math.round(d * 1000) / 1000;
  };
  hd.forEach(function (h) { h.con = []; });
  var chua = [];
  con.forEach(function (c) {
    // Bỏ mã đăng tải cổng đấu thầu điện tử (KQ25...) nếu đã có QĐ KQLCNT thật cùng ngày/cùng gói
    if (c.loai === 'ket_qua_lcnt' && /^KQ\d{10,}_\d+/i.test(String(c.so || '')) && con.some(function (o) { return o !== c && o.loai === 'ket_qua_lcnt' && !/^KQ\d{10,}_\d+/i.test(String(o.so || '')) && ((c.ngay && o.ngay && lechNgay(c.ngay, o.ngay) <= 2) || (soGoiChinh(c) && soGoiChinh(c) === soGoiChinh(o))); })) return;
    var goc = c.ds.map(gocPL).find(Boolean);
    if (goc) {
      var cha = hd.filter(h => tatCaSoHD(h)[goc]);
      if (cha.length === 1) { cha[0].con.push(c); return; }
    }
    var best = 0, ai = [];
    hd.forEach(function (h) { var d = diem(c, h); if (d > best) { best = d; ai = [h]; } else if (d && d === best) ai.push(h); });
    if (best && ai.length === 1) ai[0].con.push(c);
    else if (c.loai === 'ket_qua_lcnt' && best >= 2 && ai.length > 1) ai.forEach(function (h) { h.con.push(c); });
    else if (c.loai === 'ket_qua_lcnt') { if (laVBMucI(c)) vbI.push(c); }
    else chua.push(c);
  });
  // Vòng 2 cho phụ lục chỉ có dẫn chiếu thiếu trích yếu (vd 01C/PLHĐ): kế thừa hợp đồng từ chuỗi phụ lục anh em cùng khuôn số hiệu (01A/PLHĐ, 01B/PLHĐ…)
  var khuonPL = function (s) { return chuanSo(tachSo(s).so).replace(/^(\d+)[A-Z]+(?=\/)/, '$1'); };
  if (chua.length) {
    var conLai = [];
    chua.forEach(function (c) {
      if (c.loai === 'phu_luc_hop_dong' && so0(c.so)) {
        var kf = khuonPL(c.so);
        var chu = [];
        hd.forEach(function (h) {
          if (c.ngay && h.ngay && ngayMs(c.ngay) + 5 * 86400000 < ngayMs(h.ngay)) return;
          if (h.con.some(function (x) { return x.loai === 'phu_luc_hop_dong' && khuonPL(x.so) === kf; })) chu.push(h);
        });
        if (chu.length === 1) { chu[0].con.push(c); return; }
      }
      conLai.push(c);
    });
    chua = conLai;
  }
  r.push([null, T('I', 6), T('Các văn bản pháp lý', 6), T(''), T(''), T(''), T(''), T('')]);
  vbI.sort(theoNgay).forEach(function (m, i) { r.push(dong(i + 1, tenVBI(m), m)); });
  r.push([null, T('II', 6), T('Hợp đồng, phụ lục hợp đồng (nếu có), hợp đồng bổ sung (nếu có)', 6), T(''), T(''), T(''), T(''), T('')]);
  // biên bản nghiệm thu, thanh lý WF-0 đọc được ở phân bổ gói (ket_thuc) mà danh mục chưa có
  hd.forEach(function (h) {
    var g = goiPB(h); if (!g) return;
    (g.ket_thuc || []).forEach(function (e) {
      if (!/^(nghiem_thu|thanh_ly)$/.test(e.loai)) return;
      var ks = chuanSo(e.so || '');
      if (h.con.some(function (c) { return c.loai === e.loai && ((ks && c.k === ks) || (e.ngay && c.ngay === ngayHL(e.ngay))); })) return;
      h.con.push({ ds: [], k: ks, loai: e.loai, so: e.so || '', ngay: ngayHL(e.ngay), cq: '', cqBen: '', ty: '', gia: e.gia || '', gc: [] });
    });
  });
  var NHAN = { thoa_thuan_lien_danh: 'Biên bản thỏa thuận liên danh', bien_ban_thuong_thao: 'Biên bản thương thảo hợp đồng', phu_luc_hop_dong: 'Phụ lục hợp đồng', nghiem_thu: 'Biên bản nghiệm thu khối lượng hoàn thành', thanh_ly: 'Biên bản thanh lý hợp đồng', ket_qua_lcnt: 'QĐ phê duyệt kết quả lựa chọn nhà thầu', hop_dong: 'Hợp đồng', '03a': 'Bảng xác định giá trị khối lượng công việc hoàn thành', '03c': 'Bảng tính giá trị quyết toán hợp đồng giữa chủ đầu tư và nhà thầu' };
  var THU = { bien_ban_thuong_thao: 0, ket_qua_lcnt: 1, hop_dong: 2, thoa_thuan_lien_danh: 3, phu_luc_hop_dong: 4, nghiem_thu: 5, '03a': 6, '03c': 7, thanh_ly: 8 };
  var loaiCon = function (c) { return la03(c) || c.loai; };
  var nhanCon = function (c) {
    var l = loaiCon(c), n = NHAN[l] || 'Văn bản', t = c.ty;
    if (l === 'ket_qua_lcnt' && /chỉ định thầu/i.test(t)) n = 'QĐ phê duyệt chỉ định thầu';
    if (l === 'ket_qua_lcnt' && /\/TB[-\/(]/i.test(String(c.so || ''))) n = 'Thông báo kết quả lựa chọn nhà thầu';
    if (l === 'nghiem_thu') { if (c.loai_con === 'hoan_thanh_dua_vao_su_dung') n = 'Biên bản nghiệm thu hoàn thành đưa vào sử dụng'; else if (c.loai_con === 'hoan_thanh_ky_thuat') n = 'Biên bản nghiệm thu hoàn thành kỹ thuật công trình'; else { var d = boDau(t).match(/đợt\s*\d+/); if (d) n += ' ' + d[0]; } }
    return n;
  };
  var tenGoi = function (h) {
    var t = (h.m02 && /gói thầu/i.test(h.m02.trich_yeu || '') ? String(h.m02.trich_yeu) : (h.ds.map(function (v) { return String(v.trich_yeu || ''); }).filter(function (x) { return /gói thầu/i.test(x); })[0] || h.ty)).replace(/\s+/g, ' ').trim();
    var ks = dsKhoa(h).filter(function (k) { return demKhoa[k] === 1; }), g = ks.length === 1 ? (ctx.goi || []).filter(function (x) { return x.key === ks[0]; })[0] : null, gp = goiPB(h);
    if (!/gói thầu/i.test(t) && g && g.ten) t = String(g.ten).trim();
    t = t.replace(/^hợp đồng\s*(kinh tế|thi công( xây dựng)?|tư vấn|xây dựng)?\s*(số\s*\S+\s*)?(về việc\s*)?/i, '').replace(/^(thực hiện\s*)?gói thầu\s*(số\s*)?/i, '').replace(/^[:\-–\s]+/, '');
    var ma = (gp && gp.ma) || (g && g.ma) || '';
    var mm = t.match(/^([A-ZĐ]{1,4}\s*-?\s*0*\d+[A-Z]?)\s*[:\-–.]\s*(.+)$/); if (mm) { if (!ma) ma = mm[1]; t = mm[2]; }
    if (ma && boDau(t).replace(/\s/g, '').indexOf(boDau(ma).replace(/\s/g, '')) < 0) t += ' (' + String(ma).replace(/\s+/g, '') + ')';
    return 'Gói thầu: ' + (t ? t.charAt(0).toUpperCase() + t.slice(1) : '[CẦN BỔ SUNG: tên gói thầu]');
  };
  // Gom Phần II theo từng gói thầu thực sự (chỉ gom 2 hợp đồng khác số khi cùng số gói chính và cùng tên gói) và sắp xếp theo ngày ký hợp đồng đầu tiên (xa nhất → gần nhất)
  var nhomGoi = [];
  hd.forEach(function (h) {
    var tH = tenGoi(h), sgH = soGoiChinh(h), ksH = dsKhoa(h);
    var chung = nhomGoi.filter(function (ng) {
      var h0 = ng.hds[0], ks0 = dsKhoa(h0), sg0 = soGoiChinh(h0);
      if (!ksH.some(function (k) { return ks0.indexOf(k) >= 0; })) return false;
      if (sgH && sg0 && sgH === sg0 && boDau(tH) === boDau(ng.ten)) return true;
      return false;
    })[0];
    if (chung) chung.hds.push(h);
    else nhomGoi.push({ hds: [h], ten: tH });
  });
  nhomGoi.forEach(function (ng) {
    ng.hds.sort(theoNgay);
    var ngHds = ng.hds.map(function (h) { return h.ngay; }).filter(Boolean).sort();
    var ngCons = [];
    ng.hds.forEach(function (h) { h.con.forEach(function (c) { if (c.ngay) ngCons.push(c.ngay); }); });
    ngCons.sort();
    ng.ngayDau = ngHds[0] || (ngCons[0] ? '9998-' + ngCons[0] : '9999');
    ng.soDau = ng.hds[0].so || '';
  });
  nhomGoi.sort(function (a, b) { return String(a.ngayDau).localeCompare(String(b.ngayDau)) || String(a.soDau).localeCompare(String(b.soDau)) || String(a.ten).localeCompare(String(b.ten)); });
  var BAT_BUOC = ['bien_ban_thuong_thao', 'nghiem_thu', 'thanh_ly'];
  var DAI_DIEN = 'Đại diện: Chủ đầu tư, Nhà thầu';
  nhomGoi.forEach(function (ng, i) {
    r.push([null, T(i + 1, 6), T(ng.ten, 6), T(''), T(''), T(''), T(''), T('')]);
    var cac = [], daCon = [];
    var cqByHD = {};
    ng.hds.forEach(function (h) {
      var g = goiPB(h);
      cqByHD[h.k || h.so] = h.cqBen || (h.cq + (g && g.nha_thau && boDau(h.cq).indexOf(boDau(g.nha_thau)) < 0 ? ' và ' + chuThuong(g.nha_thau) : ''));
      cac.push({ m: h, laHD: true, cqHD: cqByHD[h.k || h.so] });
      h.con.forEach(function (c) {
        if (daCon.indexOf(c) >= 0) return;
        daCon.push(c);
        cac.push({ m: c, laHD: false, cqHD: cqByHD[h.k || h.so] });
      });
    });
    cac.sort(function (a, b) { return theoNgay(a.m, b.m) || (THU[loaiCon(a.m)] - THU[loaiCon(b.m)]); }).forEach(function (it) {
      var c = it.m, l = loaiCon(c), cq = it.cqHD;
      if (it.laHD) {
        var gia = c.ban && num(c.ban.gia_tri_vnd) > 0 ? c.ban.gia_tri_vnd : c.gia;
        r.push(dong('', 'Hợp đồng', c, cq, gia));
        return;
      }
      var cqc = c.cqBen || (l === 'phu_luc_hop_dong' ? cq : '') || (l === 'ket_qua_lcnt' ? c.cq : '') || (/^(bien_ban_thuong_thao)$/.test(l) ? cq : '') || (/^(nghiem_thu|thanh_ly|03a|03c)$/.test(l) ? DAI_DIEN : '') || c.cq;
      var row = dong('', nhanCon(c), c, cqc, /^(phu_luc_hop_dong|thanh_ly|ket_qua_lcnt|03a|03c)$/.test(l) ? c.gia : null);
      if (l === '03a' || l === '03c') row[3] = T(l === '03a' ? '03.a/TT' : '03.c/QT');
      r.push(row);
    });
    var h0 = ng.hds[0];
    BAT_BUOC.forEach(function (l) { if (!daCon.some(function (c) { return c.loai === l; })) thieu.push({ muc: NHAN[l], hd: (h0.so || 'chưa có số') + ' (' + ng.ten.replace(/^Gói thầu:\s*/i, '') + ')' }); });
  });
  if (chua.length) {
    r.push([null, T(nhomGoi.length + 1, 6), T('Văn bản thuộc hợp đồng chưa xác định được gói thầu', 6), T(''), T(''), T(''), T(''), T('')]);
    ghiPH.push('Phần II có ' + chua.length + ' văn bản thuộc hợp đồng chưa xác định được gói thầu (mục ' + (nhomGoi.length + 1) + '): chuyên viên kiểm tra, xếp vào gói tương ứng');
    chua.sort(theoNgay).forEach(function (c) { r.push(dong('', nhanCon(c) + (c.ty && c.loai === 'phu_luc_hop_dong' ? ': ' + c.ty : ''), c, c.cqBen || c.cq, /^(phu_luc_hop_dong|thanh_ly|ket_qua_lcnt)$/.test(c.loai) ? c.gia : null)); });
  }
  if (!hd.length) ghiPH.push('Hồ sơ không có hợp đồng kinh tế nào (phần II Phụ lục 01 trống)');
  r.push([]); r.push([null, null, { v: 'Ghi chú: danh mục lập từ file trong hồ sơ, văn bản được dẫn chiếu và Mẫu số 02/QTDA (Thông tư số 73/2026/TT-BTC).', s: 8 }]);
  merge.push('C' + r.length + ':H' + r.length);
  return { name: 'Văn bản pháp lý', rows: r, widths: [2, 6, 60, 24, 12, 30, 18, 36], freeze: 6, merge: merge };
}

// Dựng lại bảng Phụ lục 02: cột 3 (Tổng dự toán được duyệt) giữ số Mẫu 04/QTDA của chủ đầu tư do Soan_File ghi (người dùng chốt 08/12/2026, thay cách lấy theo hồ sơ dự toán
// của 02/12/2026; Mẫu 04 khác quyết định dự toán scan thì WF-B cảnh báo R14), giữ đủ 7 khoản mục (kể cả khoản mục toàn số 0), tính lại công thức cột 7, 10, dòng nhóm và dòng tổng.
function dungBang02(out, dau, pb) {
  var CAT = ['BT', 'XD', 'TB', 'QLDA', 'TV', 'KHAC', 'DP'], L = 'ABCDEFGHIJ';
  var dtj = null; // 08/12/2026: không lấy cột 3 theo hồ sơ dự toán (pb.du_toan)
  var dsPB = Object.keys(pb.rows || {}).map(function (k) { return pb.rows[k]; });
  var timPB = function (name) { var n = boDau(name); var a = dsPB.filter(function (p) { return boDau(p.ten) === n; }); if (!a.length) a = dsPB.filter(function (p) { return n.indexOf(boDau(p.ten).slice(0, 40)) === 0; }); return a.length === 1 ? a[0] : null; };
  var tong = dau + 1, k = dau + 2, bang = [];
  while (k < out.length && out[k] && out[k][0] && /^\d+(\.\d+)?$/.test(String(out[k][0].v))) { bang.push(out[k]); k++; }
  if (!bang.length) return out;
  var duoiBang = out.slice(k);
  var G = [];
  bang.forEach(function (r) { if (/^\d+$/.test(String(r[0].v))) G.push({ r: r, con: [] }); else if (G.length) G[G.length - 1].con.push({ r: r }); });
  var mauCon = null; G.forEach(function (g) { if (!mauCon && g.con.length) mauCon = g.con[0].r; });
  var st = function (r, i, d) { return (r && r[i] && r[i].s !== undefined) ? r[i].s : d; };
  var giu = [];
  G.forEach(function (g) {
    var cat = CAT[num(g.r[0].v) - 1] || '';
    if (dtj) g.con.forEach(function (c) { var p = timPB(c.r[1] && c.r[1].v); if (p && p.dt) { var ct = (p.dt_ct || [p.dt]); c.r[2] = ct.length > 1 ? { v: p.dt, f: ct.join('+'), s: st(c.r, 2, 2) } : { v: p.dt, s: st(c.r, 2, 2) }; c.dt = true; } });
    if (dtj) {
      var tt0 = String(g.r[0].v), n0 = g.con.length;
      (dtj.them || []).filter(function (t) { return t.cat === cat; }).forEach(function (t, i) {
        var m = mauCon || g.r;
        var r = []; for (var q = 0; q < 10; q++) r.push({ v: '', s: st(m, q, 2) });
        r[0] = { v: tt0 + '.' + (n0 + i + 1), s: st(m, 0, 4) }; r[1] = { v: t.ten, s: st(m, 1, 4) }; r[2] = { v: t.gia, s: st(m, 2, 2) };
        g.con.push({ r: r, them: true, dt: true });
      });
      if (dtj.nhom && dtj.nhom[cat] !== undefined) {
        var sCon = g.con.reduce(function (a, c) { return a + (c.dt ? num(c.r[2].v) : 0); }, 0);
        g.cotC = g.con.length && g.con.every(function (c) { return c.dt; }) && sCon === dtj.nhom[cat] ? 'sum' : dtj.nhom[cat];
      }
    }
    var rong = function (i) { var c = g.r[i]; return !c || (!c.f && num(c.v) === 0); };
    // giữ đủ 7 khoản mục theo mẫu, kể cả khoản mục toàn số 0 (người dùng chốt 10/12/2026, thay cách bỏ khoản mục không có)
    giu.push(g);
  });
  // ghép lại, tính công thức
  var bang2 = [], dong = tong + 2, nhomHang = [];
  giu.forEach(function (g) {
    var hg = dong++; bang2.push(g.r); nhomHang.push(hg); g.hang = hg;
    g.con.forEach(function (c) { c.hang = dong++; bang2.push(c.r); });
  });
  var tinh = {};
  var datF = function (r, i, f, v) { r[i] = { v: v, f: f, s: st(r, i, 3) }; };
  giu.forEach(function (g) {
    var r = g.r, a = g.con.length ? g.con[0].hang : 0, b = g.con.length ? g.con[g.con.length - 1].hang : 0;
    g.con.forEach(function (c) {
      var cr = c.r;
      if (!c.them) { datF(cr, 6, 'F' + c.hang + '-E' + c.hang, num(cr[5] && cr[5].v) - num(cr[4] && cr[4].v)); datF(cr, 9, 'F' + c.hang + '-I' + c.hang, num(cr[5] && cr[5].v) - num(cr[8] && cr[8].v)); }
    });
    if (g.con.length) [3, 4, 5, 8].forEach(function (i) { datF(r, i, 'SUM(' + L[i] + a + ':' + L[i] + b + ')', g.con.reduce(function (s0, c) { return s0 + num(c.r[i] && c.r[i].v); }, 0)); });
    if (g.cotC === 'sum') datF(r, 2, 'SUM(C' + a + ':C' + b + ')', g.con.reduce(function (s0, c) { return s0 + num(c.r[2].v); }, 0));
    else if (g.cotC !== undefined) r[2] = { v: g.cotC, s: st(r, 2, 3) };
    else { var vC = num(r[2] && r[2].v), sC = g.con.reduce(function (s0, c) { return s0 + num(c.r[2] && c.r[2].v); }, 0); if (g.con.length && sC && sC === vC) datF(r, 2, 'SUM(C' + a + ':C' + b + ')', sC); else r[2] = { v: vC, s: st(r, 2, 3) }; }
    datF(r, 6, 'F' + g.hang + '-E' + g.hang, num(r[5] && r[5].v) - num(r[4] && r[4].v));
    datF(r, 9, 'F' + g.hang + '-I' + g.hang, num(r[5] && r[5].v) - num(r[8] && r[8].v));
  });
  var rt = out[tong].slice(), ht = tong + 1;
  [2, 3, 4, 5, 8].forEach(function (i) { datF(rt, i, nhomHang.map(function (h) { return L[i] + h; }).join('+'), giu.reduce(function (s0, g) { return s0 + num(g.r[i] && g.r[i].v); }, 0)); });
  datF(rt, 6, 'F' + ht + '-E' + ht, num(rt[5].v) - num(rt[4].v));
  datF(rt, 9, 'F' + ht + '-I' + ht, num(rt[5].v) - num(rt[8].v));
  return out.slice(0, tong).concat([rt]).concat(bang2).concat(duoiBang);
}

// ================= Phụ lục 02: Thẩm tra chi tiết (đọc lại từ Soan_File, chỉnh cột 4, 8, 9) =================
function pl02(rows, ctx) {
  var pb = ctx.pb, ten = ctx.ten;
  var dsPB = Object.keys(pb.rows || {}).map(function (k) { return pb.rows[k]; });
  var timPB = function (name) { var n = boDau(name); var a = dsPB.filter(function (p) { return boDau(p.ten) === n; }); if (!a.length) a = dsPB.filter(function (p) { return n.indexOf(boDau(p.ten).slice(0, 40)) === 0; }); return a.length === 1 ? a[0] : null; };
  var coTT = dsPB.some(function (p) { return p.tt !== undefined; });
  var coKT = dsPB.some(function (p) { return p.kt !== undefined; }) || !!ctx.ktK;
  var dau = -1; for (var i = 0; i < rows.length; i++) { if (rows[i][0] && rows[i][0].v === 1 && rows[i][1] && rows[i][1].v === 2) { dau = i; break; } }
  if (dau < 0) throw new Error('Khong doc duoc bang tham tra chi tiet');
  var out = rows.map(function (r) { return r.slice(); });
  out = dungBang02(out, dau, pb);
  var nhomDong = [], con = {};
  for (var j = dau + 2; j < out.length; j++) {
    var r = out[j]; if (!r[0] || !r[1]) continue;
    var tt = String(r[0].v);
    if (/^\d+$/.test(tt)) { nhomDong.push(j); con[j] = []; continue; }
    if (/^\d+\.\d+$/.test(tt)) {
      var p = timPB(r[1].v), cha = nhomDong[nhomDong.length - 1];
      if (cha !== undefined) con[cha].push(j);
      if (r[2] && r[2].v === 0) r[2] = { v: '', s: 2 };
      if (r[3] && r[3].v === 0 && !(p && p.gt !== undefined)) r[3] = { v: '', s: 2 };
      if (coTT && r[8] && !r[8].f && r[8].v === 0 && !(p && p.tt !== undefined)) r[8] = { v: '', s: 2 };
      r[7] = p && p.kt !== undefined && p.kt !== null && p.kt !== '' ? { v: num(p.kt), s: 2 } : { v: has(r[7] && r[7].v) && typeof r[7].v === 'string' ? r[7].v : '', s: has(r[7] && r[7].v) && typeof r[7].v === 'string' ? 4 : 2 };
    }
  }
  // cột 8 (người dùng chốt 16/12/2026, thay quy tắc ngày 02/12/2026): ghi đúng số của báo cáo kiểm toán, kể cả dòng khoản mục và dòng tổng
  // (Soan_File tính theo dòng nhóm của báo cáo, ctx.ktK, ctx.ktT); báo cáo không ghi số thì để trống, không lấy số chủ đầu tư; chỉ khi không có số khoản mục mới cộng dòng con
  if (coKT) {
    var CATK = ['BT', 'XD', 'TB', 'QLDA', 'TV', 'KHAC', 'DP'];
    nhomDong.forEach(function (g) {
      var a = con[g], c = CATK[num(out[g][0].v) - 1], vK = ctx.ktK && c ? ctx.ktK[c] : undefined;
      if (vK !== undefined && vK !== null) out[g][7] = { v: num(vK), s: 3 };
      else out[g][7] = a.length && a.some(function (j) { return out[j][7] && typeof out[j][7].v === 'number'; }) ? { v: 0, f: 'SUM(H' + (a[0] + 1) + ':H' + (a[a.length - 1] + 1) + ')', s: 3 } : { v: '', s: 3 };
    });
    var tong = dau + 1; if (out[tong]) out[tong][7] = has(ctx.ktT) ? { v: num(ctx.ktT), s: 3 } : { v: 0, f: nhomDong.map(function (g) { return 'H' + (g + 1); }).join('+'), s: 3 };
  }
  if (out[dau + 1] && out[dau + 1][1]) out[dau + 1][1] = { v: 'Tổng cộng (làm tròn)', s: out[dau + 1][1].s };
  // tiêu đề theo mẫu
  out[0] = [{ v: 'Phụ lục 02', s: 11 }]; out[1] = [{ v: 'BẢNG THẨM TRA CHI TIẾT', s: 10 }]; out[2] = [{ v: 'Dự án: ' + ten, s: 11 }];
  out[dau - 1] = ['TT', 'Khoản mục chi phí', 'Tổng dự toán được duyệt', 'Giá trúng thầu', 'Giá trị quyết toán của CĐT', 'Giá trị thẩm tra', 'Chênh lệch TT/TH (-) giảm; (+) tăng', 'Kết quả thực hiện theo Kết luận TT, KT, KTNN (nếu có)', 'Thanh toán', 'Còn phải thanh toán (10=6-9); phải trả (+), thu hồi (-)'].map(function (t) { return { v: t, s: 1 }; });
  var ghi = ['Nguồn số liệu: cột 3 theo Mẫu số 04/QTDA của chủ đầu tư (tổng dự toán được phê duyệt hoặc điều chỉnh lần cuối; khác quyết định phê duyệt dự toán thì xem cảnh báo R14); cột 4 theo hợp đồng, phụ lục hợp đồng cuối cùng (không có hợp đồng thì theo quyết định phê duyệt kết quả lựa chọn nhà thầu); cột 5 theo Mẫu số 04/QTDA; cột 9 theo Mẫu số 07/QTDA (đối chiếu Mẫu số 03/QTDA); cột 8 ghi đúng số của báo cáo kiểm toán/kết luận thanh tra (nếu có), không lấy theo chủ đầu tư; kết quả thẩm tra khác kết quả kiểm toán thì báo cáo thẩm tra nêu báo cáo kiểm toán chưa phù hợp. Ô trống: hồ sơ chưa có số liệu.'];
  (pb.kiem_toan || []).forEach(function (k) { ghi.push('Kiểm toán/thanh tra: ' + [k.so, k.ngay ? 'ngày ' + ngayVN(k.ngay) : '', k.don_vi].filter(Boolean).join(' ') + (k.kiem_toan_vnd ? '; giá trị kiểm toán ' + String(k.kiem_toan_vnd).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng' : '') + (k.ket_luan ? '; ' + k.ket_luan : '')); });
  out.push([]);
  var merge = ['A1:J1', 'A2:J2', 'A3:J3'];
  ghi.forEach(function (g) { out.push([{ v: g, s: 8 }]); merge.push('A' + out.length + ':J' + out.length); });
  return { sheet: { name: 'Thẩm tra chi tiết', rows: out, widths: [7, 50, 18, 18, 18, 18, 18, 22, 18, 20], freeze: dau + 1, merge: merge }, dau: dau, nhom: nhomDong, con: con, rows: out };
}

// Dòng nhóm không có dòng con (vd "Chi phí xây dựng"): tìm dòng phân bổ cấp 1 (khóa bắt đầu "|") cùng khoản mục: trùng tên trước, rồi chứa tên (duy nhất)
function timPBNhom(ten, pb) {
  var n = boDau(ten).replace(/^chi phí\s*/, ''); if (!n) return null;
  var ds = Object.keys((pb && pb.rows) || {}).filter(function (k) { return k.charAt(0) === '|'; }).map(function (k) { return Object.assign({ _k: k }, pb.rows[k]); });
  var a = ds.filter(function (p) { return boDau(p.ten) === n; });
  if (!a.length) a = ds.filter(function (p) { var t = boDau(p.ten); return t.indexOf(n) >= 0 || n.indexOf(t) >= 0; });
  return a.length === 1 ? a[0] : null;
}

// ================= Phụ lục 02 theo mẫu 12/2026 (9 cột, người dùng chốt 12/12/2026 theo bộ Diên Sơn) =================
// Cột: STT | Nội dung chi phí | Tổng mức đầu tư (dự toán khoản mục, Mẫu 04) | Giá đấu thầu, chỉ định thầu (giá theo QĐ kết quả lựa chọn nhà thầu)
//      | Giá trị quyết toán CĐT | Giá trị sau thẩm tra | 7=6-5 | Thanh toán | 9=6-8. Khoản mục không có (toàn số 0) thì bỏ, đánh lại số La Mã.
// Một hợp đồng ứng với nhiều dòng dự toán liền nhau (chủ đầu tư chỉ ghi giá trị ở một dòng) → ghi tổng ở dòng đầu, gộp ô cột 4, 5, 6, 8.
function pl02Mau(p2, ctx) {
  var rows = p2.rows, LM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  var dsPB = Object.keys(ctx.pb.rows || {}).map(function (k) { return Object.assign({ _k: k }, ctx.pb.rows[k]); });
  var timPB = function (name) { var n = boDau(name); var a = dsPB.filter(function (p) { return boDau(p.ten) === n; }); if (!a.length) a = dsPB.filter(function (p) { return n.indexOf(boDau(p.ten).slice(0, 40)) === 0; }); return a.length === 1 ? a[0] : null; };
  var goiCua = function (k) { var a = ((ctx.pb && ctx.pb.goi) || []).filter(function (g) { return (g.dong || []).indexOf(k) >= 0; }); return a.length === 1 ? a[0] : null; };
  var v = function (r, i) { return num(r[i] && r[i].v); };
  var out = [H(['STT', 'Nội dung chi phí', 'Tổng mức đầu tư', 'Giá đấu thầu, chỉ định thầu', 'Gtrị QTCĐT', 'Gtrị sau Ttra', 'CLTT/QT', 'Thanh toán', 'Còn phải thanh toán (+) phải trả (-) thu hồi']),
    H(['1', '2', '3', '4', '5', '6', '7=6-5', '8', '9=6-8'])];
  var merge = [], nhomHang = [], so = 0;
  var o = function (x, s) { return { v: x, s: s === undefined ? 2 : s }; };
  p2.nhom.forEach(function (g) {
    var con = p2.con[g] || [], tat = [g].concat(con);
    if (tat.every(function (j) { return !v(rows[j], 2) && !v(rows[j], 3) && !v(rows[j], 4) && !v(rows[j], 5) && !v(rows[j], 8); })) return;
    var hg = out.length + 1; nhomHang.push(hg);
    var tenN = String(rows[g][1] && rows[g][1].v || '').replace(/^chi phí\s*/i, 'Chi phí ');
    out.push([T(LM[so++], 6), T(tenN, 6)]);
    var a = hg + 1, ds = [];
    con.forEach(function (j, i) { var p = timPB(rows[j][1] && rows[j][1].v); ds.push({ j: j, g: p ? goiCua(p._k) : null, d: [v(rows[j], 2), v(rows[j], 3), v(rows[j], 4), v(rows[j], 5), v(rows[j], 8)] }); });
    // gộp: dòng liền nhau cùng một gói, chủ đầu tư ghi giá trị quyết toán ở không quá một dòng
    for (var i = 0; i < ds.length; i++) {
      if (!ds[i].g || ds[i].gop) continue;
      var k = i; while (k + 1 < ds.length && ds[k + 1].g === ds[i].g) k++;
      if (k === i || ds.slice(i, k + 1).filter(function (x) { return x.d[2]; }).length > 1) continue;
      [1, 2, 3, 4].forEach(function (c) { ds[i].d[c] = ds.slice(i, k + 1).reduce(function (s0, x) { return s0 + x.d[c]; }, 0); });
      for (var q = i + 1; q <= k; q++) { ds[q].gop = true; ds[q].d[1] = ds[q].d[2] = ds[q].d[3] = ds[q].d[4] = null; }
      ds[i].den = k - i;
    }
    ds.forEach(function (x, i) {
      var h = out.length + 1, ten = String(rows[x.j][1] && rows[x.j][1].v || '').trim();
      var c = function (n) { return x.d[n] === null ? T('') : o(x.d[n]); };
      out.push([T(i + 1, 9), T(ten), o(x.d[0]), c(1), c(2), c(3), { v: 0, f: 'F' + h + '-E' + h, s: 2 }, c(4), { v: 0, f: 'F' + h + '-H' + h, s: 2 }]);
      if (x.den) ['D', 'E', 'F', 'H'].forEach(function (L) { merge.push(L + h + ':' + L + (h + x.den)); });
    });
    var r = out[hg - 1], b = out.length;
    if (ds.length) ['C', 'D', 'E', 'F', 'H'].forEach(function (L, n) { r[[2, 3, 4, 5, 7][n]] = { v: 0, f: 'SUM(' + L + a + ':' + L + b + ')', s: 3 }; });
    if (ds.length && ds.reduce(function (s0, x) { return s0 + x.d[0]; }, 0) !== v(rows[g], 2)) r[2] = o(v(rows[g], 2), 3); // dự toán chỉ có ở dòng nhóm
    else [2, 3, 4, 5].forEach(function (n) { r[n] = o(v(rows[g], n), 3); }), r[7] = o(v(rows[g], 8), 3);
    r[6] = { v: 0, f: 'F' + hg + '-E' + hg, s: 3 }; r[8] = { v: 0, f: 'F' + hg + '-H' + hg, s: 3 };
  });
  var ht = out.length + 1, sum = function (L) { return nhomHang.length ? nhomHang.map(function (h) { return L + h; }).join('+') : '0'; };
  out.push([T('', 6), T('Tổng cộng (làm tròn)', 6), { v: 0, f: sum('C'), s: 3 }, { v: 0, f: sum('D'), s: 3 }, { v: 0, f: sum('E'), s: 3 }, { v: 0, f: sum('F'), s: 3 }, { v: 0, f: 'F' + ht + '-E' + ht, s: 3 }, { v: 0, f: sum('H'), s: 3 }, { v: 0, f: 'F' + ht + '-H' + ht, s: 3 }]);
  return { name: 'Thẩm tra chi tiết', rows: out, merge: merge, widths: [7, 50, 18, 18, 18, 18, 18, 18, 20] };
}

// Khối lượng nghiệm thu từng dòng (tab Nghiem_Thu do WF-0 dựng): mỗi hợp đồng, biên bản cuối có cột lũy kế thì lấy lũy kế, không thì cộng kỳ này các đợt (như R13 của WF-B)
function ntTaiSan(nt) {
  var soT = function (v) { if (v === null || v === undefined || v === '') return null; if (typeof v === 'number') return v; var s = String(v).replace(/\s/g, ''); if (s.indexOf(',') >= 0 && s.indexOf('.') < 0) s = /^\d{1,3}(,\d{3})+$/.test(s) && s.split(',').length > 2 ? s.replace(/,/g, '') : s.replace(',', '.'); else s = s.replace(/,/g, ''); var n = Number(s); return isNaN(n) ? null : n; };
  var ngayS = function (v) { return /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '9999-99-99'; };
  var khoa = function (r) { return [r.hop_dong_key, String(r.nhom || '').toLowerCase().trim(), String(r.ten || '').toLowerCase().replace(/\s+/g, ' ').trim(), String(r.don_vi || '').toLowerCase().trim()].join('|'); };
  var hd = {}, ra = { tb: [], xl: [], khac: 0 };
  (nt || []).forEach(function (r) { if (/^(xl|tb|khac)$/.test(String(r.loai || ''))) (hd[r.hop_dong_key || '?'] = hd[r.hop_dong_key || '?'] || []).push(r); });
  Object.keys(hd).forEach(function (k) {
    var bb = {}; hd[k].forEach(function (r) { (bb[r.ref_id] = bb[r.ref_id] || { ngay: r.ngay, dot: r.dot, rows: [] }).rows.push(r); });
    var ds = Object.keys(bb).map(function (x) { return bb[x]; }).sort(function (a, b) { var x = ngayS(a.ngay), y = ngayS(b.ngay); return x < y ? -1 : (x > y ? 1 : String(a.dot || '').localeCompare(String(b.dot || ''), 'vi', { numeric: true })); });
    var cuoi = ds[ds.length - 1], lk = cuoi.rows.filter(function (r) { return soT(r.kl_luy_ke) !== null; }).length >= Math.max(1, Math.ceil(cuoi.rows.length / 2));
    var gom = {}, thuTu = [];
    (lk ? [cuoi] : ds).forEach(function (b) { b.rows.forEach(function (r) {
      var q = lk ? soT(r.kl_luy_ke) : soT(r.kl_ky_nay), t = lk ? soT(r.tt_luy_ke) : soT(r.thanh_tien), dg = soT(r.don_gia);
      if (t === null && q !== null && dg !== null) t = q * dg;
      var c = khoa(r); if (!gom[c]) { gom[c] = { ten: String(r.ten || ''), nhom: String(r.nhom || ''), dvt: String(r.don_vi || ''), loai: r.loai, q: 0, t: 0 }; thuTu.push(c); }
      if (q !== null) gom[c].q += q; if (t !== null) gom[c].t += t;
    }); });
    thuTu.forEach(function (c) { var g = gom[c]; g.t = Math.round(g.t); if (!g.t && !g.q) return; if (g.loai === 'tb') ra.tb.push(g); else if (g.loai === 'xl') ra.xl.push(g); else ra.khac += g.t; });
  });
  return ra;
}

// ================= Phụ lục 03, 01b, 01c: phân bổ giá trị tài sản =================
function pl03(p2, ctx) {
  var ten = ctx.ten, ts = ctx.ts, canh = ctx.canhTS, rows = p2.rows;
  // giá trị thẩm tra từng dòng theo nhóm chi phí (thứ tự nhóm của Soan_File: BT, XD, TB, QLDA, TV, KHAC, DP)
  var CAT = ['BT', 'XD', 'TB', 'QLDA', 'TV', 'KHAC', 'DP'], G = {}, chiTiet = [];
  p2.nhom.forEach(function (g, i) {
    var c = CAT[(num(rows[g][0].v) || i + 1) - 1] || 'KHAC';
    G[c] = num(rows[g][5] && rows[g][5].v);
    p2.con[g].forEach(function (j) { chiTiet.push({ cat: c, ten: String(rows[j][1].v || ''), v: num(rows[j][5] && rows[j][5].v) }); });
    if (!p2.con[g].length && G[c]) chiTiet.push({ cat: c, ten: String(rows[g][1].v || ''), v: G[c] });
  });
  var XD = G.XD || 0, TB = G.TB || 0;
  var reXD = /(thi công|xây lắp|xây dựng(?! và thiết bị))/, reTB = /(thiết bị|mua sắm)/;
  var reLCNT = /(hsmt|hồ sơ mời thầu|e-?hsmt|hsyc|hồ sơ yêu cầu|e-?hsyc|hsdt|hsđx|hồ sơ (dự thầu|đề xuất)|đánh giá|lựa chọn nhà thầu|kqlcnt|chỉ định thầu)/;
  var gtXD = 0, gtTB = 0, chung = 0, dsXD = [], dsTB = [], dsChung = [], chungKM = { QLDA: 0, TV: 0, KHAC: 0 };
  chiTiet.forEach(function (d) {
    if (!/^(QLDA|TV|KHAC)$/.test(d.cat) || !d.v) return;
    var n = boDau(d.ten), loai = 'chung';
    if (/nhà tạm|lán trại|phòng chống mối|chống mối|mối mọt|rà phá bom|bom mìn/.test(n)) loai = 'XD';
    else if (/kiểm định|thẩm định giá|giám sát lắp đặt( thiết bị)?|chạy thử|vận hành thử|đào tạo chuyển giao/.test(n)) loai = 'TB';
    else if (reLCNT.test(n) || /giám sát thi công/.test(n)) { var x = reXD.test(n), t = reTB.test(n); if (x && !t) loai = 'XD'; else if (t && !x) loai = 'TB'; }
    if (loai === 'XD' && XD) { gtXD += d.v; dsXD.push(d.ten); } else if (loai === 'TB' && TB) { gtTB += d.v; dsTB.push(d.ten); } else { chung += d.v; chungKM[d.cat] += d.v; dsChung.push(d.ten); }
  });
  var ckt = num(ctx.ckt);
  var chungTS = Math.max(chung - ckt, 0);
  var tong = XD + TB;
  var chia = function (v) { if (!tong) return [v, 0]; var a = Math.round(v * XD / tong); return [a, v - a]; };
  var hC = chia(chungTS), hK = chia(Math.min(ckt, chung));
  if (!tong && (chung || gtXD || gtTB)) canh.push('Khong co gia tri tham tra chi phi xay dung, thiet bi: chua phan bo duoc chi phi chung, chuyen vien lap tay Phu luc 03');
  if (ckt > chung) canh.push('Chi phi khong tinh vao gia tri tai san (' + ckt + ') lon hon tong chi phi QLDA, tu van, khac (' + chung + '); kiem tra lai ckt_* trong Thong_Tin_Du_An');
  var BT = G.BT || 0;
  var r = [[null, null, null, null, null, null, null, null, null, null, { v: 'Phụ lục số 03', s: 11 }], [{ v: 'BẢNG PHÂN BỔ GIÁ TRỊ TÀI SẢN', s: 10 }], [{ v: 'Dự án: ' + ten, s: 11 }], [{ v: 'Chủ đầu tư: ' + (ctx.cdt || ''), s: 11 }], [{ v: 'Kèm theo Báo cáo số          /BC-STC ngày     tháng     năm ' + new Date().getFullYear() + ' của Sở Tài chính Khánh Hòa', s: 8 }],
    [null, null, null, { v: 'I. Tài sản hình thành qua đầu tư:', s: 11 }, null, null, null, { v: 0, f: 'H7+H8', s: 3 }, { v: 'đồng' }],
    [null, null, null, { v: 'I.1 Tài sản cố định (dài hạn):' }, null, null, null, { v: 0, f: 'K12', s: 2 }, { v: 'đồng' }],
    [null, null, null, { v: 'I.2 Tài sản ngắn hạn:' }, null, null, null, { v: 0, f: 'L12', s: 2 }, { v: 'đồng' }],
    [null, null, null, { v: 'II. Không hình thành tài sản:', s: 11 }, null, null, null, { v: 0, f: 'I13', s: 3 }, { v: 'đồng' }],
    [null, null, null, null, null, null, null, null, null, null, { v: 'Đơn vị tính: Đồng', s: 8 }],
    H(['STT', 'Danh mục tài sản', 'ĐVT', 'Số lượng', 'Chi phí xây dựng/thiết bị', 'Chi phí thiết bị (đã bao gồm chi phí lắp đặt, vận chuyển, đào tạo)', 'Chi phí phân bổ trực tiếp', 'Chi phí phân bổ chung', 'Tổng giá trị', 'Đơn giá tài sản', 'Tài sản dài hạn', 'Tài sản ngắn hạn'])];
  var merge = ['K1:L1', 'A2:L2', 'A3:L3', 'A4:L4', 'A5:L5', 'D6:G6', 'D7:G7', 'D8:G8', 'D9:G9', 'K10:L10'];
  // dòng 12 tổng; 13-15 A; 16-18 B; 19 trở đi danh mục tài sản
  r.push([T('', 6), T('Tổng cộng', 6), T(''), T(''), { v: 0, f: 'E13+E16', s: 3 }, { v: 0, f: 'F13+F16', s: 3 }, { v: 0, f: 'G13+G16', s: 3 }, { v: 0, f: 'H13+H16', s: 3 }, { v: 0, f: 'I13+I16', s: 3 }, T(''), { v: 0, f: 'SUM(K19:K' + 1000 + ')', s: 3 }, { v: 0, f: 'SUM(L19:L' + 1000 + ')', s: 3 }]);
  r.push([T('A', 6), T('Chi phí đầu tư không tính vào giá trị tài sản', 6), T(''), T(''), { v: 0, f: 'E14+E15', s: 3 }, T(''), { v: 0, f: 'G14+G15', s: 3 }, { v: 0, f: 'H14+H15', s: 3 }, { v: 0, f: 'I14+I15', s: 3 }, T(''), T(''), T('')]);
  r.push([T('I'), T('Chi phí xây dựng'), T(''), T(''), N(0), T(''), N(0), N(hK[0]), { v: 0, f: 'E14+G14+H14', s: 2 }, T(''), T(''), T('')]);
  r.push([T('II'), T('Chi phí thiết bị'), T(''), T(''), N(0), T(''), N(0), N(hK[1]), { v: 0, f: 'E15+G15+H15', s: 2 }, T(''), T(''), T('')]);
  r.push([T('B', 6), T('Tài sản hình thành qua đầu tư', 6), T(''), T(''), { v: 0, f: 'E17+E18', s: 3 }, { v: 0, f: 'F17+F18', s: 3 }, { v: 0, f: 'G17+G18', s: 3 }, { v: 0, f: 'H17+H18', s: 3 }, { v: 0, f: 'I17+I18', s: 3 }, T(''), T(''), T('')]);
  r.push([T('I'), T('Chi phí xây dựng' + (BT ? ' (gồm chi phí bồi thường, hỗ trợ, tái định cư ' + String(BT).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng)' : '')), T(''), T(''), N(XD + BT), T(''), N(gtXD), N(hC[0]), { v: 0, f: 'E17+G17+H17', s: 2 }, T(''), T(''), T('')]);
  r.push([T('II'), T('Chi phí thiết bị'), T(''), T(''), N(TB), N(TB), N(gtTB), N(hC[1]), { v: 0, f: 'F18+G18+H18', s: 2 }, T(''), T(''), T('')]);
  var tsB = XD + BT + gtXD + hC[0] + TB + gtTB + hC[1];
  var dsNH = [], dsTS = [], tsTuM05 = false; // dsTS: danh mục tài sản cho bảng theo mẫu của Phòng
  var nts = ntTaiSan(ctx.nt);
  var giongTS = function (a, b) { var A = boDau(a).split(/[^0-9a-zà-ỹđ]+/).filter(Boolean), B = boDau(b).split(/[^0-9a-zà-ỹđ]+/).filter(Boolean); if (!A.length || !B.length) return 0; var bb = B.slice(), n = 0; A.forEach(function (w) { var k = bb.indexOf(w); if (k >= 0) { n++; bb.splice(k, 1); } }); return 2 * n / (A.length + B.length); };
  if (nts.tb.length || nts.xl.length) {
    // Người dùng chốt 05/12/2026: danh mục tài sản lấy từ biên bản nghiệm thu khối lượng (tab Nghiem_Thu): thiết bị liệt kê từng dòng, nguyên giá = giá trị nghiệm thu + chi phí trực tiếp thiết bị + chi phí chung phân bổ theo tỷ lệ giá trị; xây lắp gộp một dòng Công trình. So với Mẫu số 05/QTDA, khác thì cảnh báo R09.
    r.push([T('C', 6), T('Danh mục tài sản (theo biên bản nghiệm thu khối lượng hoàn thành; thiết bị phân bổ chi phí theo tỷ lệ giá trị nghiệm thu)', 6), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T('')]);
    var m05 = ts && Array.isArray(ts.ds) ? ts.ds : [];
    var nganHan = function (tenTS) { var t = null, d = 0; m05.forEach(function (x) { var g = giongTS(tenTS, x.ten); if (g > d) { d = g; t = x; } }); return t && d >= 0.8 ? t : null; };
    var stt = 0, tsXD = XD + BT + gtXD + hC[0], tsTB = TB + gtTB + hC[1];
    if (tsXD || nts.xl.length) {
      var n0 = r.length + 1;
      r.push([T(++stt, 9), T('Công trình: ' + ten + (nts.xl.length ? ' (' + nts.xl.length + ' công việc xây lắp đã nghiệm thu, giá trị nghiệm thu ' + String(nts.xl.reduce(function (a, g) { return a + g.t; }, 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng)' : '')), T('Công trình', 9), { v: 1, s: 2 }, N(XD + BT), T(''), N(gtXD), N(hC[0]), { v: tsXD, s: 2 }, { v: 0, f: 'ROUND(I' + n0 + '/D' + n0 + ',0)', s: 2 }, { v: 0, f: 'I' + n0, s: 2 }, T('')]);
    }
    if (nts.tb.length) {
      var tNT = nts.tb.reduce(function (a, g) { return a + g.t; }, 0), conTB = tsTB, conE = TB, conG = gtTB, conH = hC[1];
      if (tNT !== TB) canh.push('Tong gia tri nghiem thu thiet bi ' + tNT + ' khac gia tri tham tra chi phi thiet bi ' + TB + '; nguyen gia tung thiet bi da phan bo theo ty le gia tri nghiem thu, chuyen vien kiem tra');
      nts.tb.forEach(function (g, i) {
        var cuoiTB = i === nts.tb.length - 1, w = tNT ? g.t / tNT : 1 / nts.tb.length;
        var e = cuoiTB ? conE : Math.round(TB * w), gg = cuoiTB ? conG : Math.round(gtTB * w), h = cuoiTB ? conH : Math.round(hC[1] * w), v = e + gg + h;
        conE -= e; conG -= gg; conH -= h; conTB -= v;
        var n = r.length + 1, m = nganHan(g.ten), nh = !!(m && m.ngan_han);
        dsTS.push({ ten: g.ten + (g.nhom ? ' (' + g.nhom + ')' : ''), dvt: g.dvt, q: g.q, gt: e + gg, chung: h, tong: v, dvtn: m && m.don_vi_tiep_nhan });
        r.push([T(++stt, 9), T(g.ten + (g.nhom ? ' (' + g.nhom + ')' : '')), T(g.dvt, 9), g.q ? { v: g.q, s: 2 } : T(''), N(e), N(e), N(gg), N(h), { v: v, s: 2 }, g.q ? { v: 0, f: 'ROUND(I' + n + '/D' + n + ',0)', s: 2 } : T(''), nh ? T('') : { v: 0, f: 'I' + n, s: 2 }, nh ? { v: 0, f: 'I' + n, s: 2 } : T('')]);
        if (nh) dsNH.push({ t: { ten: g.ten, dvt: g.dvt, so_luong: g.q, nguyen_gia_vnd: g.t, ngay_su_dung: m.ngay_su_dung, don_vi_tiep_nhan: m.don_vi_tiep_nhan }, v: v });
      });
    } else if (tsTB) {
      var n1 = r.length + 1;
      r.push([T(++stt, 9), T('Thiết bị [CẦN BỔ SUNG: chưa có bảng khối lượng nghiệm thu thiết bị, lập danh mục theo Mẫu số 05/QTDA]'), T(''), T(''), N(TB), N(TB), N(gtTB), N(hC[1]), { v: tsTB, s: 2 }, T(''), { v: 0, f: 'I' + n1, s: 2 }, T('')]);
      canh.push('Chua co bien ban nghiem thu khoi luong thiet bi (tab Nghiem_Thu): Phu luc 03 ghi mot dong thiet bi, chuyen vien lap danh muc theo Mau 05/QTDA');
    }
    if (nts.khac) canh.push('Bien ban nghiem thu co ' + String(nts.khac) + ' dong chi phi khac (khong phai xay lap, thiet bi): khong dua vao danh muc tai san');
    // Đối chiếu Mẫu số 05/QTDA
    if (m05.length) {
      var tongM05b = m05.reduce(function (a, t) { return a + num(t.nguyen_gia_vnd); }, 0);
      if (tongM05b && tongM05b !== tsB) canh.push('Tong nguyen gia Mau 05/QTDA ' + tongM05b + ' khac tong gia tri tai san sau tham tra ' + tsB + ' (Phu luc 03 lay theo bien ban nghiem thu)');
      var thieuNT = m05.filter(function (x) { return !/công trình|nhà|đường|cầu|kè|hạ tầng|san nền/i.test(String(x.ten || '')) && !nts.tb.some(function (g) { return giongTS(g.ten, x.ten) >= 0.6; }); });
      if (thieuNT.length && nts.tb.length) canh.push('Tai san Mau 05/QTDA khong thay trong bien ban nghiem thu thiet bi: ' + thieuNT.slice(0, 15).map(function (x) { return x.ten; }).join('; ') + (thieuNT.length > 15 ? '; ...' : ''));
      var thuaNT = nts.tb.filter(function (g) { return !m05.some(function (x) { return giongTS(g.ten, x.ten) >= 0.6; }); });
      if (thuaNT.length) canh.push('Thiet bi da nghiem thu khong co trong Mau 05/QTDA: ' + thuaNT.slice(0, 15).map(function (g) { return g.ten; }).join('; ') + (thuaNT.length > 15 ? '; ...' : ''));
    } else canh.push('Khong co Mau 05/QTDA de doi chieu danh muc tai san lap tu bien ban nghiem thu');
  } else if (ts && Array.isArray(ts.ds) && ts.ds.length) {
    r.push([T('C', 6), T('Danh mục tài sản (theo Mẫu số 05/QTDA, giá trị phân bổ theo tỷ lệ nguyên giá)', 6), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T('')]);
    var tongM05 = ts.ds.reduce(function (a, t) { return a + num(t.nguyen_gia_vnd); }, 0), con = tsB, dau = r.length;
    if (tongM05 && tongM05 !== tsB) canh.push('Tong nguyen gia Mau 05/QTDA ' + tongM05 + ' khac tong gia tri tai san sau tham tra ' + tsB + '; gia tri tung tai san da phan bo lai theo ty le nguyen gia, chuyen vien kiem tra');
    ts.ds.forEach(function (t, i) {
      var v = i === ts.ds.length - 1 ? con : (tongM05 ? Math.round(tsB * num(t.nguyen_gia_vnd) / tongM05) : 0); con -= v;
      var n = r.length + 1, sl = num(t.so_luong);
      dsTS.push({ ten: t.ten + (t.nhom ? ' (' + t.nhom + ')' : ''), dvt: t.dvt || '', q: sl, gt: '', chung: '', tong: v, ngay: t.ngay_su_dung, dvtn: t.don_vi_tiep_nhan }); tsTuM05 = true;
      r.push([T(i + 1, 9), T(t.ten + (t.nhom ? ' (' + t.nhom + ')' : '')), T(t.dvt || '', 9), sl ? { v: sl, s: 2 } : T(''), N(t.nguyen_gia_vnd), T(''), T(''), T(''), { v: v, s: 2 }, sl ? { v: 0, f: 'ROUND(I' + n + '/D' + n + ',0)', s: 2 } : T(''), t.ngan_han ? T('') : { v: 0, f: 'I' + n, s: 2 }, t.ngan_han ? { v: 0, f: 'I' + n, s: 2 } : T('')]);
      if (t.ngan_han) dsNH.push({ t: t, v: v });
    });
  } else {
    r.push([T('C', 6), T('Danh mục tài sản', 6), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T(''), T('')]);
    r.push([T(1, 9), T('Tài sản hình thành từ chi phí xây dựng [CẦN BỔ SUNG theo Mẫu số 05/QTDA]'), T(''), T(''), T(''), T(''), T(''), T(''), { v: 0, f: 'I17', s: 2 }, T(''), { v: 0, f: 'I17', s: 2 }, T('')]);
    r.push([T(2, 9), T('Tài sản hình thành từ chi phí thiết bị [CẦN BỔ SUNG theo Mẫu số 05/QTDA]'), T(''), T(''), T(''), T(''), T(''), T(''), { v: 0, f: 'I18', s: 2 }, T(''), { v: 0, f: 'I18', s: 2 }, T('')]);
    canh.push('Khong co Mau 05/QTDA: Phu luc 03 chua co danh muc tai san, chuyen vien bo sung');
  }
  // tổng K, L: từ dòng 19 tới dòng cuối danh mục
  r[11][10] = { v: 0, f: 'SUM(K19:K' + r.length + ')', s: 3 }; r[11][11] = { v: 0, f: 'SUM(L19:L' + r.length + ')', s: 3 };
  r.push([]);
  var gc = ['Ghi chú: Chi phí phân bổ trực tiếp vào chi phí xây dựng: ' + (dsXD.join('; ') || 'không có') + '. Chi phí phân bổ trực tiếp vào chi phí thiết bị: ' + (dsTB.join('; ') || 'không có') + '. Chi phí phân bổ chung (theo tỷ lệ chi phí xây dựng : thiết bị): ' + (dsChung.join('; ') || 'không có') + (ckt ? '; trong đó ' + String(ckt).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng không tính vào giá trị tài sản' : '') + '.'];
  gc.forEach(function (g) { r.push([{ v: g, s: 8 }]); merge.push('A' + r.length + ':L' + r.length); });
  var s3 = { name: 'Phân bổ TS', rows: r, widths: [6, 46, 8, 10, 18, 20, 18, 18, 18, 16, 18, 18], merge: merge };
  // 01b: tài sản ngắn hạn
  var nv = ctx.nguonVon || '';
  var rb = [[null, null, null, null, null, null, null, null, { v: 'Phụ lục 01b', s: 11 }], [{ v: 'TÀI SẢN NGẮN HẠN TĂNG MỚI', s: 10 }], [{ v: 'Dự án: ' + ten, s: 11 }], [null, null, null, null, null, null, null, null, { v: 'Đơn vị tính: Đồng', s: 8 }],
    H(['STT', 'Tên tài sản', 'ĐVT', 'Số lượng', 'Nguyên giá', null, 'Ngày đưa vào sử dụng', 'Nguồn vốn đầu tư', 'Đơn vị tiếp nhận sử dụng']), H(['', '', '', '', 'Thực tế', 'Quy đổi', '', '', ''])];
  rb[4][5] = { v: '', s: 1 };
  rb.push([T('TỔNG CỘNG', 6), T('', 6), T('', 6), T('', 6), { v: 0, f: 'SUM(E8:E' + (8 + Math.max(dsNH.length, 1) - 1) + ')', s: 3 }, { v: 0, f: 'SUM(F8:F' + (8 + Math.max(dsNH.length, 1) - 1) + ')', s: 3 }, T(''), T(''), T('')]);
  if (dsNH.length) dsNH.forEach(function (o, i) { rb.push([T(i + 1, 9), T(o.t.ten), T(o.t.dvt || '', 9), has(o.t.so_luong) ? { v: num(o.t.so_luong), s: 2 } : T(''), N(o.t.nguyen_gia_vnd), { v: o.v, s: 2 }, D(o.t.ngay_su_dung), T(nv), T(o.t.don_vi_tiep_nhan || ctx.dvtn || '')]); });
  else rb.push([T(''), T('Không có tài sản ngắn hạn theo Mẫu số 05/QTDA', 8), T(''), T(''), T(''), T(''), T(''), T(''), T('')]);
  var sb = { name: 'Tài sản ngắn hạn', rows: rb, widths: [6, 40, 8, 10, 18, 18, 14, 26, 30], merge: ['A2:I2', 'A3:I3', 'A5:A6', 'B5:B6', 'C5:C6', 'D5:D6', 'E5:F5', 'G5:G6', 'H5:H6', 'I5:I6', 'A7:D7'] };
  // 01c: chi phí cải tạo, sửa chữa, bảo dưỡng
  var rc = [[{ v: 'Phụ lục 01c', s: 11 }], [{ v: 'CHI PHÍ CẢI TẠO, SỬA CHỮA, BẢO DƯỠNG', s: 10 }], [{ v: 'Dự án: ' + ten, s: 11 }], [],
    H(['STT', 'Tên tài sản', 'ĐVT', 'Số lượng', 'Giá đơn vị', 'Ngày đưa vào sử dụng', 'Nguồn vốn đầu tư']), H(['', '', '', '', '', '', '']),
    [T('TỔNG CỘNG', 6), T('', 6), T('', 6), T('', 6), { v: 0, f: 'SUM(E8:E8)', s: 3 }, T(''), T('')],
    [T(''), T(/cải tạo|sửa chữa|bảo dưỡng/i.test(String(ctx.htdt || '') + ' ' + ten) ? '[ĐIỀN TAY: tài sản hiện có được cải tạo, sửa chữa]' : 'Không có', 8), T(''), T(''), T(''), T(''), T('')]];
  var sc = { name: 'CPCT', rows: rc, widths: [6, 44, 8, 10, 18, 14, 26], merge: ['A1:G1', 'A2:G2', 'A3:G3', 'A5:A6', 'B5:B6', 'C5:C6', 'D5:D6', 'E5:E6', 'F5:F6', 'G5:G6', 'A7:D7'] };
  sb.trong = !dsNH.length;
  sc.trong = !/cải tạo|sửa chữa|bảo dưỡng/i.test(String(ctx.htdt || '') + ' ' + ten);
  // Bảng theo mẫu phụ lục của Phòng: Giá trị = chi phí xây dựng/thiết bị + chi phí phân bổ trực tiếp; cột chi phí phân bổ chung; tổng giá trị; ngày đưa vào sử dụng; đơn vị tiếp nhận
  // Bảng theo mẫu 12/2026 (người dùng chốt 12/12/2026 theo bộ Diên Sơn): STT | Tên tài sản | ĐVT | Số lượng | Chi phí xây dựng | Chi phí thiết bị
  // | Chi phí chung | Tổng giá trị tài sản | Ngày đưa vào sử dụng | Đơn vị tiếp nhận. Chi phí chung = toàn bộ chi phí QLDA, tư vấn, khác sau thẩm tra
  // (không phân bổ trực tiếp), chia cho xây dựng và thiết bị theo tỷ lệ chi phí xây dựng : thiết bị; phần không tính vào tài sản ở mục A.
  var ht = ctx.ht, dv = ctx.dvtn || '';
  var chM = { QLDA: G.QLDA || 0, TV: G.TV || 0, KHAC: G.KHAC || 0 }, chungM = chM.QLDA + chM.TV + chM.KHAC;
  var kM = chia(Math.min(ckt, chungM)), cM = chia(Math.max(chungM - ckt, 0));
  if (!tong && chungM) cM = [chungM - Math.min(ckt, chungM), 0];
  var ngayM = has(ht) ? D(ht) : T('[CẦN BỔ SUNG: ngày đưa vào sử dụng]', 9), dvM = T(dv || '[CẦN BỔ SUNG: đơn vị tiếp nhận sử dụng]');
  var o = function (v, s) { return { v: v, s: s }; }, F = function (f, s) { return { v: 0, f: f, s: s || 3 }; };
  var rm = [H(['STT', 'Tên tài sản', 'ĐVT', 'Số lượng', 'Chi phí xây dựng', 'Chi phí thiết bị', 'Chi phí chung', 'Tổng giá trị tài sản', 'Ngày đưa vào sử dụng', 'Đơn vị tiếp nhận sử dụng'])];
  rm.push([T('', 6), T('TỔNG CỘNG', 6), T(''), T(''), F('E3+E6'), F('F3+F6'), F('G3+G6'), F('H3+H6'), T(''), T('')]);
  rm.push([T('A', 6), T('Chi phí đầu tư không hình thành tài sản', 6), T(''), T(''), F('E4+E5'), F('F4+F5'), F('G4+G5'), F('H4+H5'), T(''), T('')]);
  rm.push([T(1, 9), T('Xây dựng'), T(''), T(''), o(0, 2), o(0, 2), o(kM[0], 2), F('E4+F4+G4', 2), T(''), T('')]);
  rm.push([T(2, 9), T('Thiết bị'), T(''), T(''), o(0, 2), o(0, 2), o(kM[1], 2), F('E5+F5+G5', 2), T(''), T('')]);
  rm.push([T('B', 6), T('Tài sản hình thành qua đầu tư', 6), T(''), T(''), F('E7+E8'), F('F7+F8'), F('G7+G8'), F('H7+H8'), ngayM, dvM]);
  var coXD = !!(XD + BT), coTB = !!TB;
  rm.push([T('I', 9), T('Xây dựng' + (BT ? ' (gồm chi phí bồi thường, hỗ trợ, tái định cư ' + String(BT).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng)' : '')), T(coXD ? 'CT' : '', 9), coXD ? o(1, 2) : T(''), o(XD + BT, 2), o(0, 2), o(cM[0], 2), F('E7+F7+G7', 2), coXD ? ngayM : T(''), coXD ? dvM : T('')]);
  rm.push([T('II', 9), T('Thiết bị'), T(coTB ? 'Gói' : '', 9), coTB ? o(1, 2) : T(''), o(0, 2), o(TB, 2), o(cM[1], 2), F('E8+F8+G8', 2), coTB ? ngayM : T(''), coTB ? dvM : T('')]);
  var tien = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng'; };
  var gcM = 'Ghi chú: Chi phí chung gồm chi phí quản lý dự án ' + tien(chM.QLDA) + ', chi phí tư vấn đầu tư xây dựng ' + tien(chM.TV) + ', chi phí khác ' + tien(chM.KHAC) + '.' + (ckt ? ' Trong đó ' + tien(Math.min(ckt, chungM)) + ' không hình thành tài sản (mục A).' : '');
  if (!tong && chungM) canh.push('Phu luc 03 (mau): khong co chi phi xay dung, thiet bi sau tham tra, chi phi chung ghi vao dong Xay dung, chuyen vien kiem tra');
  if (nts.tb.length > 1 || (ts && Array.isArray(ts.ds) && ts.ds.length > 2)) canh.push('Phu luc 03 (mau) chi ghi hai dong Xay dung, Thiet bi; danh muc tai san chi tiet o sheet noi bo khi khong dung mau');
  var s3m = { name: 'Phân bổ TS (mẫu)', rows: rm, ghiChu: gcM, widths: [6, 46, 8, 9, 18, 18, 18, 18, 14, 26] };
  return [s3, sb, sc, s3m];
}

// ================= Phụ lục Công nợ (cột 10 Phụ lục 02 từng dòng: phải trả (+), phải thu (-)) =================
// Đơn vị (người dùng chốt 10/12/2026, cùng cách với mục 6.1 báo cáo ở Soan_File): nhà thầu của gói có dòng chi phí (bên B hợp đồng trong danh mục,
// không có thì tên nhà thầu ở phân bổ gói) → hợp đồng có tên gói giống tên dòng (≥ 0,8, duy nhất) → đơn vị WF-0 ghi ở dòng → dòng phí thẩm tra, phê duyệt
// quyết toán: Sở Tài chính tỉnh Khánh Hòa. Nội dung ghi "Chi phí …" (dòng phí thẩm tra ghi "Chi phí thẩm tra, phê duyệt quyết toán").
function congNo(p2, ctx) {
  var rows = p2.rows, dsPB = Object.keys(ctx.pb.rows || {}).map(function (k) { return Object.assign({ _k: k }, ctx.pb.rows[k]); });
  var timPB = function (name) { var n = boDau(name); var a = dsPB.filter(function (p) { return boDau(p.ten) === n; }); if (!a.length) a = dsPB.filter(function (p) { return n.indexOf(boDau(p.ten).slice(0, 40)) === 0; }); return a.length === 1 ? a[0] : null; };
  var coTT = dsPB.some(function (p) { return p.tt !== undefined; });
  var benB = function (cq) { var m = String(cq || '').match(/\s(?:và|với)\s+(.+)$/); return m ? chuThuong(m[1].trim()) : ''; };
  var tuTen = function (t) { return String(t || '').toLowerCase().replace(/chi phí|gói thầu|tư vấn|dự án|công trình/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w.length > 1; }); };
  var giongTen = function (a, b) { var A = tuTen(a), B = tuTen(b); if (!A.length || !B.length) return 0; return A.filter(function (w) { return B.indexOf(w) >= 0; }).length / Math.min(A.length, B.length); };
  var hdDM = (ctx.dm || []).filter(function (v) { return /^hop_dong/.test(String(v.loai)) && benB(v.co_quan); });
  var benCuaHD = function (so) { var k = chuanSo(tachSo(so).so); var v = hdDM.filter(function (x) { return chuanSo(tachSo(x.so).so) === k; })[0]; return v ? benB(v.co_quan) : ''; };
  var LA_PHI = /thẩm tra,? (và )?phê duyệt quyết toán|thẩm tra phê duyệt quyết toán|phí thẩm tra quyết toán/i;
  var donVi = function (ten, p) {
    var gs = p ? ((ctx.pb && ctx.pb.goi) || []).filter(function (g) { return (g.dong || []).indexOf(p._k) >= 0; }) : [];
    if (gs.length === 1) { var b = gs[0].hop_dong ? benCuaHD(gs[0].hop_dong) : ''; if (b) return b; if (gs[0].nha_thau) return chuThuong(gs[0].nha_thau); }
    var best = null, diem = 0, trung = false;
    // dòng phí, lệ phí (nộp cơ quan nhà nước) không ghép với hợp đồng tư vấn theo tên
    if (!/^(chi\s+)?(lệ\s+)?phí\s/i.test(String(ten).trim()) || LA_PHI.test(ten)) hdDM.forEach(function (v) { var d = giongTen(ten, v.goi || v.trich_yeu); if (d > diem) { diem = d; best = v; trung = false; } else if (d === diem && best && benB(best.co_quan) !== benB(v.co_quan)) trung = true; });
    if (best && diem >= 0.8 && !trung) return benB(best.co_quan);
    if (p && p.don_vi) return chuThuong(p.don_vi);
    return LA_PHI.test(ten) ? 'Sở Tài chính Khánh Hòa' : '';
  };
  var ds = [];
  p2.nhom.forEach(function (g) { (p2.con[g].length ? p2.con[g] : [g]).forEach(function (j) {
    var r = rows[j], ten = String(r[1] && r[1].v || '').trim(), c = num(r[5] && r[5].v) - num(r[8] && r[8].v);
    if (!ten || !c) return;
    var p = timPB(ten), t = ten.replace(/^(chi )?phí\s*/i, '');
    ds.push({ dv: donVi(ten, p), nd: LA_PHI.test(ten) ? 'Chi phí thẩm tra, phê duyệt quyết toán' : 'Chi phí ' + (/^\p{Lu}\p{Ll}/u.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t), c: c });
  }); });
  var thu = ds.reduce(function (a, d) { return a + Math.max(-d.c, 0); }, 0), tra = ds.reduce(function (a, d) { return a + Math.max(d.c, 0); }, 0);
  var r = [H(['STT', 'Đơn vị, cá nhân', 'Nội dung', 'Số phải thu', 'Số phải trả', 'Ghi chú'])];
  r.push([T('', 6), T('', 6), T('TỔNG CỘNG', 6), { v: thu, s: 3 }, { v: tra, s: 3 }, T('')]);
  if (!coTT) r.push([T(''), T('[ĐIỀN TAY: chi tiết theo Mẫu số 07/QTDA]', 8), T(''), T(''), T(''), T('')]);
  else if (!ds.length) r.push([T(''), T('Không có', 8), T(''), T(''), T(''), T('')]);
  ds.forEach(function (d, i) { r.push([T(i + 1, 9), T(d.dv || '[CẦN BỔ SUNG: đơn vị]'), T(d.nd), d.c < 0 ? { v: -d.c, s: 2 } : T(''), d.c > 0 ? { v: d.c, s: 2 } : T(''), T('')]); });
  var kq = { name: 'Công nợ', rows: r, widths: [6, 36, 40, 18, 18, 20] };
  // Mẫu 12/2026 (người dùng chốt 12/12/2026 theo bộ Diên Sơn): mỗi hợp đồng (gói thầu) một dòng, dòng xây dựng và thiết bị của cùng gói gộp một dòng;
  // liệt kê mọi đơn vị có giá trị thẩm tra hoặc đã thanh toán (kể cả công nợ bằng 0); Sở Tài chính (phí thẩm tra, phê duyệt quyết toán) ở dòng cuối.
  // Kèm báo cáo: STT | đơn vị | nội dung | nợ phải trả | nợ phải thu. Kèm quyết định: thêm giá trị quyết toán được phê duyệt, đã thanh toán; F, G = MAX(0, …).
  var nhom = [], theoKhoa = {}, phi = null;
  var tenGoiCN = function (g) { var t = String(g.ten || '').replace(/^\s*(hợp đồng|gói thầu)\s*(số)?\s*[:.]?\s*/i, '').replace(/^[A-ZĐ]{1,4}\s*-?\s*0*\d+\s*[:.\-–]\s*/, '').replace(/^\s*(số\s*)?\d+\s*[:.\-–]\s*/i, '').trim(); var q = boDau(t).indexOf(boDau(ctx.ten)); if (ctx.ten && q > 0) t = t.slice(0, q).replace(/\s+(thuộc\s+)?(dự án|công trình)?\s*(thuộc\s+)?(dự án|công trình)?\s*$/i, '').trim(); t = t.replace(/\s+công trình\s*$/i, ''); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; };
  p2.nhom.forEach(function (g) { (p2.con[g].length ? p2.con[g] : [g]).forEach(function (j) {
    var r0 = rows[j], ten = String(r0[1] && r0[1].v || '').trim(), tt = num(r0[5] && r0[5].v), da = num(r0[8] && r0[8].v);
    if (!ten || (!tt && !da)) return;
    var p = timPB(ten) || (j === g ? timPBNhom(ten, ctx.pb) : null), gs = p ? ((ctx.pb && ctx.pb.goi) || []).filter(function (x) { return (x.dong || []).indexOf(p._k) >= 0; }) : [], goi = gs.length === 1 ? gs[0] : null;
    var t = ten.replace(/^(chi )?phí\s*/i, ''), nd = LA_PHI.test(ten) ? 'Chi phí thẩm tra, phê duyệt quyết toán' : ((goi && tenGoiCN(goi)) || (/^(lệ\s+)?phí\s/i.test(ten) ? ten : t.charAt(0).toUpperCase() + t.slice(1)));
    var dv = donVi(ten, p) || (LA_PHI.test(ten) ? 'Sở Tài chính Khánh Hòa' : '');
    if (LA_PHI.test(ten)) { phi = phi || { dv: dv || 'Sở Tài chính Khánh Hòa', nd: nd, tt: 0, da: 0 }; phi.tt += tt; phi.da += da; return; }
    var k = goi ? 'g|' + (goi.ma || goi.so || goi.ten) + '|' + (goi.hop_dong || '') : 'd|' + boDau(dv) + '|' + boDau(ten);
    if (!theoKhoa[k]) { theoKhoa[k] = { dv: dv, nd: nd, tt: 0, da: 0 }; nhom.push(theoKhoa[k]); }
    theoKhoa[k].tt += tt; theoKhoa[k].da += da;
  }); });
  if (phi) nhom.push(phi);
  var n = nhom.length, cuoi = 2 + Math.max(n, 1);
  var bc = [H(['STT', 'Tên đơn vị, cá nhân', 'Nội dung', 'Nợ phải trả', 'Nợ phải thu'])];
  bc.push([T('', 6), T('Tổng cộng', 6), T(''), { v: 0, f: 'SUM(D3:D' + cuoi + ')', s: 3 }, { v: 0, f: 'SUM(E3:E' + cuoi + ')', s: 3 }]);
  var qd = [H(['STT', 'Tên đơn vị, cá nhân', 'Nội dung', 'Giá trị quyết toán được phê duyệt', 'Đã thanh toán', 'Nợ phải trả', 'Nợ phải thu'])];
  qd.push([T('', 6), T('Tổng cộng', 6), T('')].concat(['D', 'E', 'F', 'G'].map(function (L) { return { v: 0, f: 'SUM(' + L + '3:' + L + cuoi + ')', s: 3 }; })));
  nhom.forEach(function (d, i) {
    var h = i + 3, ten = d.dv || '[CẦN BỔ SUNG: đơn vị]';
    bc.push([T(i + 1, 9), T(ten), T(d.nd), { v: Math.max(d.tt - d.da, 0), s: 2 }, { v: Math.max(d.da - d.tt, 0), s: 2 }]);
    qd.push([T(i + 1, 9), T(ten), T(d.nd), { v: d.tt, s: 2 }, { v: d.da, s: 2 }, { v: 0, f: 'MAX(0,D' + h + '-E' + h + ')', s: 2 }, { v: 0, f: 'MAX(0,E' + h + '-D' + h + ')', s: 2 }]);
  });
  if (!n) { bc.push([T(''), T('Không có', 8), T(''), T(''), T('')]); qd.push([T(''), T('Không có', 8), T(''), T(''), T(''), T(''), T('')]); }
  kq.bc = { name: 'Công nợ (mẫu BC)', rows: bc, widths: [6, 40, 40, 18, 18] };
  kq.qd = { name: 'Công nợ (mẫu QĐ)', rows: qd, widths: [6, 40, 40, 18, 18, 18, 18] };
  if (!coTT) ctx.canhTS.push('Chua co so da thanh toan tung dong (Mau 07/QTDA): cot da thanh toan/no o Phu luc cong no can kiem tra');
  return kq;
}

// ================= Điền vào file mẫu phụ lục Excel của Phòng (người dùng chốt 09/12/2026) =================
// Giữ nguyên tiêu đề, cột, định dạng, ghi chú cuối của từng sheet mẫu; thay phần dòng dữ liệu bằng số liệu đã dựng.
// Nhận sheet theo chữ ở dòng tiêu đề cột (không theo tên sheet), nên dùng được cho mọi bộ mẫu cùng cấu trúc.
function xmlTxt(s) { return xun(String(s || '').replace(/<[^>]+>/g, '')); }
function tachKhoi(x, tag) { var re = new RegExp('<' + tag + '\\b[^>]*?(?:/>|>[\\s\\S]*?</' + tag + '>)', 'g'); return x.match(re) || []; }
function thuocTinh(a, k) { var m = a.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; }
function datTT(tag, k, v) { // đặt/thay thuộc tính trong thẻ mở
  var m = tag.match(/^<[^\s>/]+/)[0];
  var rest = tag.slice(m.length).replace(new RegExp('\\s' + k + '="[^"]*"'), '');
  return v === null ? m + rest : m + ' ' + k + '="' + v + '"' + rest;
}
function colN(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n - 1; }
// ---- styles.xml: nhân bản kiểu ô theo kiểu của ô mẫu, đổi đậm/nghiêng/định dạng số/canh lề/màu nền ----
function Kieu(x) {
  var khoi = function (tag) { var m = x.match(new RegExp('<' + tag + 's\\b[^>]*?(?:/>|>([\\s\\S]*?)</' + tag + 's>)')); return m ? tachKhoi(m[1] || '', tag) : []; };
  this.x = x; this.fonts = khoi('font'); this.fills = khoi('fill');
  var mx = x.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/); this.xfs = mx ? tachKhoi(mx[1], 'xf') : ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  var mn = x.match(/<numFmts\b[^>]*>([\s\S]*?)<\/numFmts>/); this.nf = mn ? tachKhoi(mn[1], 'numFmt') : [];
  this.cache = {};
}
Kieu.prototype.them = function (ds, s) { var i = ds.indexOf(s); if (i >= 0) return i; ds.push(s); return ds.length - 1; };
Kieu.prototype.maNgay = function () {
  for (var i = 0; i < this.nf.length; i++) if (/formatCode="dd\/mm\/yyyy"/.test(this.nf[i])) return +thuocTinh(this.nf[i], 'numFmtId');
  var id = 163; this.nf.forEach(function (n) { id = Math.max(id, +thuocTinh(n, 'numFmtId')); }); id++;
  this.nf.push('<numFmt numFmtId="' + id + '" formatCode="dd/mm/yyyy"/>'); return id;
};
// m: { dam: true/false, nghieng, co, so: 'so'|'ngay'|null, canh: 'left'|'right'|'center', vang }
Kieu.prototype.bien = function (goc, m) {
  goc = this.xfs[goc] ? goc : 0;
  var k = goc + '|' + JSON.stringify(m); if (this.cache[k] !== undefined) return this.cache[k];
  var xf = this.xfs[goc], mo = xf.match(/^<xf\b[^>]*?\/?>/)[0], tuDong = /\/>$/.test(mo);
  var con = tuDong ? '' : xf.slice(mo.length, xf.length - 5);
  if (tuDong) mo = mo.replace(/\s*\/>$/, '>');
  var font = this.fonts[+thuocTinh(mo, 'fontId') || 0] || '<font/>';
  if (m.dam !== undefined || m.nghieng !== undefined || m.co) {
    var f = font === '<font/>' ? '<font></font>' : font.replace(/^<font\b[^>]*\/>$/, '<font></font>');
    if (m.dam !== undefined) f = f.replace(/<b\b[^>]*\/>/g, '');
    if (m.nghieng !== undefined) f = f.replace(/<i\b[^>]*\/>/g, '');
    if (m.co) f = f.replace(/<sz\b[^>]*\/>/, '<sz val="' + m.co + '"/>');
    var dau = (m.dam ? '<b/>' : '') + (m.nghieng ? '<i/>' : '');
    f = f.replace(/^(<font\b[^>]*>)/, '$1' + dau);
    mo = datTT(datTT(mo, 'fontId', String(this.them(this.fonts, f))), 'applyFont', '1');
  }
  if (m.vang) { mo = datTT(datTT(mo, 'fillId', String(this.them(this.fills, '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill>'))), 'applyFill', '1'); }
  if (m.so === 'so' && !(+thuocTinh(mo, 'numFmtId') > 0 && +thuocTinh(mo, 'numFmtId') !== 49)) mo = datTT(datTT(mo, 'numFmtId', '3'), 'applyNumberFormat', '1');
  if (m.so === 'ngay') mo = datTT(datTT(mo, 'numFmtId', String(this.maNgay())), 'applyNumberFormat', '1');
  if (m.so === 'chu') mo = datTT(mo, 'numFmtId', '0');
  if (m.canh) {
    var al = (con.match(/<alignment\b[^>]*\/>/) || ['<alignment/>'])[0];
    var al2 = datTT(datTT(datTT(al.replace(/\s*\/>$/, '>'), 'horizontal', m.canh), 'vertical', 'center'), 'wrapText', '1').replace(/>$/, '/>');
    con = /<alignment\b/.test(con) ? con.replace(/<alignment\b[^>]*\/>/, al2) : al2 + con;
    mo = datTT(mo, 'applyAlignment', '1');
  }
  var moi = mo + con + '</xf>';
  this.xfs.push(moi); this.cache[k] = this.xfs.length - 1; return this.xfs.length - 1;
};
Kieu.prototype.xml = function () {
  var x = this.x, self = this;
  var thay = function (x, tag, ds) {
    var re = new RegExp('<' + tag + 's\\b[^>]*?(?:/>|>[\\s\\S]*?</' + tag + 's>)');
    var moi = '<' + tag + 's count="' + ds.length + '">' + ds.join('') + '</' + tag + 's>';
    return re.test(x) ? x.replace(re, moi) : x;
  };
  x = thay(x, 'font', this.fonts); x = thay(x, 'fill', this.fills);
  x = x.replace(/<cellXfs\b[^>]*>[\s\S]*?<\/cellXfs>/, '<cellXfs count="' + this.xfs.length + '">' + this.xfs.join('') + '</cellXfs>');
  if (this.nf.length) {
    var nf = '<numFmts count="' + this.nf.length + '">' + this.nf.join('') + '</numFmts>';
    x = /<numFmts\b/.test(x) ? x.replace(/<numFmts\b[^>]*?(?:\/>|>[\s\S]*?<\/numFmts>)/, nf) : x.replace(/(<styleSheet\b[^>]*>)/, '$1' + nf);
  }
  return x;
};
// kiểu nghĩa của bảng dựng sẵn (0..12) → thay đổi trên kiểu ô mẫu
function kieuNghia(s, laSo) {
  var m = { dam: false, nghieng: false, canh: laSo ? 'right' : 'left', so: laSo ? 'so' : 'chu' };
  if (s === 3 || s === 6 || s === 11 || s === 1 || s === 5 || s === 10) m.dam = true;
  if (s === 8) m.nghieng = true;
  if (s === 9 || s === 1 || s === 10 || s === 5) m.canh = 'center';
  if (s === 7) m.vang = true;
  if (s === 12) { m.so = 'ngay'; m.canh = 'center'; }
  if (s === 5) m.co = 14;
  return m;
}
// ---- đọc sheet mẫu ----
function docMau(x, ss) {
  var mm = x.match(/<sheetData\b[^>]*?(?:\/>|>([\s\S]*?)<\/sheetData>)/);
  var rows = [];
  ((mm && mm[1]) || '').replace(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g, function (a, at, inner) {
    var r = { r: +thuocTinh(at, 'r'), at: at, cells: [] };
    (inner || '').replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (b, ca, ci) {
      var ref = thuocTinh(ca, 'r'), t = thuocTinh(ca, 't'), v = (ci || '').match(/<v>([\s\S]*?)<\/v>/), text = '';
      if (t === 's' && v) text = ss[+v[1]] || ''; else if (t === 'inlineStr') text = xmlTxt((ci.match(/<is>([\s\S]*?)<\/is>/) || ['', ''])[1]); else if (v) text = xun(v[1]);
      r.cells.push({ col: colN(ref.match(/^[A-Z]+/)[0]), s: thuocTinh(ca, 's'), xml: b, text: String(text).trim() });
    });
    rows.push(r);
  });
  var merges = (x.match(/<mergeCell ref="[^"]+"\/>/g) || []).map(function (m) { return m.match(/ref="([^"]+)"/)[1]; });
  var widths = {};
  (x.match(/<col\b[^>]*\/>/g) || []).forEach(function (c) { for (var i = +thuocTinh(c, 'min'); i <= Math.min(+thuocTinh(c, 'max'), 60); i++) widths[i - 1] = +thuocTinh(c, 'width'); });
  return { x: x, rows: rows, merges: merges, widths: widths };
}
function loaiSheet(rows) {
  var t = rows.filter(function (r) { return r.r <= 12; }).map(function (r) { return r.cells.map(function (c) { return c.text; }).join(' | '); }).join(' || ');
  // mẫu 12/2026: "Tên văn bản", "Nội dung chi phí", "Tên tài sản"; công nợ kèm quyết định có cột "Giá trị quyết toán được phê duyệt" (7 cột)
  if (/NỘI DUNG VĂN BẢN|Tên văn bản/i.test(t)) return 'VB';
  if (/Khoản mục chi phí|Nội dung chi phí/i.test(t)) return 'TT';
  if (/Đơn vị, cá nhân/i.test(t)) return /Giá trị quyết toán được phê duyệt|Đã thanh toán/i.test(t) ? 'CNQ' : 'CN';
  if (/Nguyên giá/i.test(t)) return 'NH';
  if (/Giá đơn vị/i.test(t)) return 'CP';
  if (/Danh mục tài sản|Tên tài sản/i.test(t)) return 'PB';
  return '';
}
var laSTT = function (t) { return /^(STT|TT)$/i.test(String(t == null ? '' : t).trim()); };
var laDongSo = function (ds) { var a = ds.filter(function (t) { return String(t).trim() !== ''; }); return a.length >= 3 && a.every(function (t) { return /^\d+(\s*=.*)?$/.test(String(t).trim()); }); };
// ---- tính công thức (SUM, ROUND, ABS, MAX, MIN, + - * /) để có giá trị khi dán sang Word ----
function tinhCT(luoi) {
  var dang = {}, kq = {};
  var gia = function (ref) {
    if (kq[ref] !== undefined) return kq[ref];
    var c = luoi[ref]; if (!c) return 0;
    if (!c.f) return typeof c.v === 'number' ? c.v : num(c.v);
    if (dang[ref]) return 0; dang[ref] = true;
    var v = 0; try { v = bieuThuc(c.f); } catch (e) { v = typeof c.v === 'number' ? c.v : 0; }
    kq[ref] = v; return v;
  };
  var vung = function (a, b) {
    var ma = a.replace(/\$/g, '').match(/^([A-Z]+)(\d+)$/), mb = b.replace(/\$/g, '').match(/^([A-Z]+)(\d+)$/), ds = [];
    for (var r = Math.min(+ma[2], +mb[2]); r <= Math.max(+ma[2], +mb[2]); r++) for (var c = Math.min(colN(ma[1]), colN(mb[1])); c <= Math.max(colN(ma[1]), colN(mb[1])); c++) ds.push(gia(colL(c) + r));
    return ds;
  };
  function bieuThuc(f) {
    var tk = String(f).replace(/^=/, '').match(/\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|[A-Z]+(?=\()|\d+(?:\.\d+)?|[-+*/(),]/g) || [], p = 0;
    var cong = function () { var v = nhan(); while (tk[p] === '+' || tk[p] === '-') { var o = tk[p++], w = nhan(); v = o === '+' ? v + w : v - w; } return v; };
    var nhan = function () { var v = don(); while (tk[p] === '*' || tk[p] === '/') { var o = tk[p++], w = don(); v = o === '*' ? v * w : (w ? v / w : 0); } return v; };
    var thamSo = function () { var a = []; p++; if (tk[p] === ')') { p++; return a; } while (true) { if (/:/.test(tk[p] || '')) { var q = tk[p++].split(':'); a.push(vung(q[0], q[1])); } else a.push(cong()); if (tk[p] === ',') { p++; continue; } p++; break; } return a; };
    var phang = function (a) { return a.reduce(function (s, x) { return s.concat(x); }, []); };
    var don = function () {
      var t = tk[p];
      if (t === '-') { p++; return -don(); }
      if (t === '+') { p++; return don(); }
      if (t === '(') { p++; var v = cong(); p++; return v; }
      if (/^[A-Z]+$/.test(t) && tk[p + 1] === '(') {
        p++; var a = thamSo(), ds = phang(a);
        if (t === 'SUM') return ds.reduce(function (s, x) { return s + x; }, 0);
        if (t === 'ROUND') { var k = Math.pow(10, a[1] === undefined ? 0 : a[1]); return Math.round(a[0] * k) / k; }
        if (t === 'ABS') return Math.abs(ds[0] || 0);
        if (t === 'MAX') return Math.max.apply(null, ds);
        if (t === 'MIN') return Math.min.apply(null, ds);
        return 0;
      }
      if (/^\$?[A-Z]/.test(t)) { p++; return gia(t.replace(/\$/g, '')); }
      p++; return Number(t) || 0;
    };
    return cong();
  }
  Object.keys(luoi).forEach(function (ref) { if (luoi[ref].f) luoi[ref].v = Math.round(gia(ref) * 1e6) / 1e6; });
}
// dời tham chiếu ô trong công thức: hàng theo dh (chỉ hàng >= tu), cột theo dc
function doiCT(f, dh, dc, tu) {
  return String(f).replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(])/g, function (a, d1, c, d2, r) { var rr = +r >= tu ? +r + dh : +r; return d1 + colL(colN(c) + dc) + d2 + rr; });
}
function oXml(ref, s, c) {
  if (!c || c.v === '' || c.v === null || c.v === undefined) return c && c.f ? '<c r="' + ref + '" s="' + s + '"><f>' + esc(c.f) + '</f><v>0</v></c>' : '<c r="' + ref + '" s="' + s + '"/>';
  if (c.f) return '<c r="' + ref + '" s="' + s + '"><f>' + esc(c.f) + '</f><v>' + c.v + '</v></c>';
  if (typeof c.v === 'number') return '<c r="' + ref + '" s="' + s + '"><v>' + c.v + '</v></c>';
  return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + esc(c.v) + '</t></is></c>';
}
// Ghi số liệu của một bảng đã dựng (sh: {rows, merge, ghiChu}) vào một sheet mẫu
// Chữ ở phần đầu sheet mẫu: tên dự án; ngày chờ điền "…/…/20…" ghi sẵn năm hiện hành; cột 10 Phụ lục 02 = cột 6 − cột 9
// (người dùng chốt 10/12/2026: bot tự sửa chữ của mẫu "10=9-6" thành "10=6-9")
function suaDau(t, ten) {
  if (!t) return t;
  if (/^Dự án\s*:?\s*(\[[^\]]*\])?\s*$/i.test(t) || /\[Tên dự án\]/.test(t)) return /\[Tên dự án\]/.test(t) ? t.replace(/\[Tên dự án\]/, ten) : 'Dự án: ' + ten;
  if (/^\s*10\s*=\s*9\s*-\s*6\s*$/.test(t)) return '10=6-9';
  if (/^\s*Còn phải thanh toán/i.test(t) && /phải trả|thu hồi/i.test(t) && /10\s*=/.test(t)) return 'Còn phải thanh toán (10=6-9); phải trả (+), thu hồi (-)';
  return t.replace(/…\/…\/20…+/g, '…/…/' + NAM);
}
function dienSheet(m, sh, K, ten) {
  var rows = m.rows;
  var h = -1; rows.forEach(function (r, i) { if (h < 0 && r.cells.some(function (c) { return laSTT(c.text); })) h = i; });
  if (h < 0) return null;
  var hb = rows[h].r;
  m.merges.forEach(function (g) { var a = g.split(':'); if (a.length === 2 && +a[0].match(/\d+/)[0] === rows[h].r) hb = Math.max(hb, +a[1].match(/\d+/)[0]); });
  var sau = rows.filter(function (r) { return r.r === hb + 1; })[0];
  if (sau && laDongSo(sau.cells.map(function (c) { return c.text; }))) hb++;
  var cotSTT = rows[h].cells.filter(function (c) { return laSTT(c.text); })[0].col;
  var dau = rows.filter(function (r) { return r.r <= hb; });
  var duLieu = rows.filter(function (r) { return r.r > hb; });
  var cuoi = []; var batDauCuoi = false;
  duLieu.forEach(function (r) { var t = (r.cells.filter(function (c) { return c.text; })[0] || {}).text || ''; if (/^\(?\s*Ghi chú/i.test(t)) batDauCuoi = true; if (batDauCuoi) cuoi.push(r); });
  // kiểu gốc từng cột: ô đầu tiên có kiểu trong các dòng dữ liệu mẫu, không có thì ô tiêu đề cột
  var goc = {};
  duLieu.filter(function (r) { return cuoi.indexOf(r) < 0; }).forEach(function (r) { r.cells.forEach(function (c) { if (goc[c.col] === undefined && c.s !== null) goc[c.col] = +c.s; }); });
  rows[h].cells.forEach(function (c) { if (goc[c.col] === undefined && c.s !== null) goc[c.col] = +c.s; });
  var gocCot = function (c) { return goc[c] !== undefined ? goc[c] : (goc[cotSTT + 1] !== undefined ? goc[cotSTT + 1] : 0); };
  // bảng đã dựng: dòng tiêu đề (có STT), các dòng tiêu đề phụ, rồi dữ liệu tới dòng trống đầu tiên
  var br = sh.rows, bh = -1;
  for (var i = 0; i < br.length; i++) { if ((br[i] || []).some(function (c) { return c && laSTT(c.v); })) { bh = i; break; } }
  if (bh < 0) return null;
  var bSTT = 0; br[bh].forEach(function (c, j) { if (c && laSTT(c.v)) bSTT = j; });
  var bd = bh + 1;
  while (bd < br.length && br[bd] && br[bd].length && (br[bd].every(function (c) { return !c || c.s === 1; }) || laDongSo(br[bd].map(function (c) { return c ? c.v : ''; })))) bd++;
  var bk = bd; while (bk < br.length && br[bk] && br[bk].some(function (c) { return c && c.v !== '' && c.v !== null && c.v !== undefined; })) bk++;
  var dc = cotSTT - bSTT, dh = (hb + 1) - (bd + 1);
  // lưới để tính công thức
  var luoi = {}, dong = [];
  for (var j = bd; j < bk; j++) {
    var rn = hb + 1 + (j - bd), o = [];
    (br[j] || []).forEach(function (c, k) {
      if (!c) return; var cc = { v: c.v, s: c.s, f: c.f ? doiCT(c.f, dh, dc, bd + 1) : null };
      luoi[colL(k + dc) + rn] = cc; o.push({ col: k + dc, c: cc });
    });
    dong.push({ r: rn, o: o });
  }
  tinhCT(luoi);
  var xmlDong = [];
  dau.forEach(function (r) {
    var x = r.cells.map(function (c) {
      var moi = suaDau(c.text, ten);
      if (moi !== c.text) return '<c r="' + colL(c.col) + r.r + '"' + (c.s !== null ? ' s="' + c.s + '"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + esc(moi) + '</t></is></c>';
      return c.xml;
    }).join('');
    xmlDong.push('<row' + r.at + '>' + x + '</row>');
  });
  var hang = hb, rongSo = {};
  dong.forEach(function (d) {
    hang = d.r; var cao = 1;
    var x = d.o.map(function (q) {
      var c = q.c, laSo = typeof c.v === 'number' || !!c.f;
      if (laSo && c.s !== 12 && c.s !== 9) { var dd = String(Math.round(Math.abs(num(c.v)))).replace(/\B(?=(\d{3})+(?!\d))/g, ',').length + 2; rongSo[q.col] = Math.max(rongSo[q.col] || 0, dd); }
      var md = kieuNghia(c.s, laSo); if (c.s === 9) md.so = 'chu';
      var s = K.bien(gocCot(q.col), md);
      if (!laSo && c.v) { var w = m.widths[q.col] || 9; cao = Math.max(cao, String(c.v).split(/\n/).reduce(function (a, d) { return a + Math.max(1, Math.ceil(d.length / Math.max(w * 0.8, 3))); }, 0)); }
      return oXml(colL(q.col) + d.r, s, c);
    }).join('');
    xmlDong.push('<row r="' + d.r + '"' + (cao > 1 ? ' ht="' + (cao * 16.5 + 2) + '" customHeight="1"' : '') + '>' + x + '</row>');
  });
  // ghi chú cuối của mẫu (dời xuống sau dữ liệu, cách một dòng)
  var lech = cuoi.length ? (hang + 2) - cuoi[0].r : 0, mgCuoi = [];
  cuoi.forEach(function (r, i) {
    var rn = r.r + lech;
    var x = r.cells.map(function (c) {
      var ref = colL(c.col) + rn;
      if (i === 0 && sh.ghiChu && c.text) return '<c r="' + ref + '"' + (c.s !== null ? ' s="' + c.s + '"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + esc(sh.ghiChu) + '</t></is></c>';
      return c.xml.replace(/\sr="[A-Z]+\d+"/, ' r="' + ref + '"').replace(/<f>[\s\S]*?<\/f>/, '');
    }).join('');
    xmlDong.push('<row' + datTT('<x' + r.at + '>', 'r', String(rn)).slice(2, -1) + '>' + x + '</row>');
    hang = rn;
  });
  var mg = m.merges.filter(function (g) { return +g.split(':')[0].match(/\d+/)[0] <= hb; });
  m.merges.forEach(function (g) { var a = g.split(':'), r0 = +a[0].match(/\d+/)[0]; if (cuoi.some(function (r) { return r.r === r0; })) mg.push(g.replace(/\d+/g, function (n) { return String(+n + lech); })); });
  (sh.merge || []).forEach(function (g) {
    var a = g.split(':'), r0 = +a[0].match(/\d+/)[0], r1 = +(a[1] || a[0]).match(/\d+/)[0];
    if (r0 >= bd + 1 && r1 <= bk) mg.push(g.replace(/([A-Z]+)(\d+)/g, function (x, c, n) { return colL(colN(c) + dc) + (+n + dh); }));
  });
  var maxC = 0; xmlDong.join('').replace(/<c r="([A-Z]+)\d+"/g, function (a, c) { maxC = Math.max(maxC, colN(c)); });
  var x = m.x.replace(/<sheetData\b[^>]*?(?:\/>|>[\s\S]*?<\/sheetData>)/, '<sheetData>' + xmlDong.join('') + '</sheetData>');
  // cột số hẹp hơn số dài nhất (in đậm): nới cột (chỉ cột khai báo riêng trong mẫu)
  x = x.replace(/<col\b[^>]*\/>/g, function (t) {
    var a = +thuocTinh(t, 'min') - 1, can = rongSo[a] ? rongSo[a] * 1.2 + 1 : 0;
    if (thuocTinh(t, 'min') !== thuocTinh(t, 'max') || !can || +thuocTinh(t, 'width') >= can) return t;
    return datTT(datTT(t.replace(/\s*\/>$/, '>'), 'width', String(Math.round(can * 100) / 100)), 'customWidth', '1').replace(/>$/, '/>');
  });
  x = x.replace(/<dimension ref="[^"]*"\/>/, '<dimension ref="A1:' + colL(maxC) + hang + '"/>');
  x = x.replace(/<mergeCells\b[^>]*>[\s\S]*?<\/mergeCells>/, '');
  if (mg.length) x = x.replace(/(<\/sheetData>)/, '$1<mergeCells count="' + mg.length + '">' + mg.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>');
  x = x.replace(/<conditionalFormatting\b[\s\S]*?<\/conditionalFormatting>/g, '').replace(/<autoFilter\b[^>]*?(?:\/>|>[\s\S]*?<\/autoFilter>)/g, '');
  return { x: x, cuoi: hang, cotCuoi: maxC, tep: br.slice(bd, bk).map((r, i) => [hb + 1 + i, 3 + dc, r.tep]) };
}
// sheet không có trong mẫu (Phát hiện nội bộ; 01b, 01c của bộ mẫu không có): ghi theo kiểu nghĩa trên kiểu mặc định của mẫu
// Dấu hồ sơ ẩn trong file (TTQT_ma_ho_so + TTQT_loai_file trong docProps/custom.xml), chốt 17/12/2026, mở rộng Hợp đồng 1 (29/12/2026):
// giữ thuộc tính sẵn có của file mẫu, pid duy nhất từ 2, gắn lại không tạo dấu/pid trùng, xử lý cả mẫu chưa có custom.xml.
function ganDauHoSo(files, ma, loai) {
  ma = String(ma || '').trim(); if (!ma) return files;
  loai = String(loai === undefined ? 'PL' : loai || '').trim();
  var F = {}; files.forEach(function (f) { F[f.name] = f; });
  var doc = function (n) { return F[n] ? F[n].data.toString('utf8') : ''; };
  var ghi = function (n, x) { if (F[n]) F[n].data = Buffer.from(x, 'utf8'); else { var f = { name: n, data: Buffer.from(x, 'utf8') }; files.push(f); F[n] = f; } };
  var TEN = 'TTQT_ma_ho_so', TEN_LOAI = 'TTQT_loai_file', FMT = '{D5CDD505-2E9C-101B-9397-08002B2CF9AE}';
  var NS = 'http://schemas.openxmlformats.org/officeDocument/2006/custom-properties', VT = 'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes';
  var RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties', CT = 'application/vnd.openxmlformats-officedocument.custom-properties+xml';
  var rels = doc('_rels/.rels'), dich = 'docProps/custom.xml';
  // file đã có phần thuộc tính tùy chỉnh (khai báo trong _rels/.rels): dùng đúng phần đó
  var cu = (rels.match(/<Relationship\b[^>]*\/>/g) || []).filter(function (r) { return thuocTinh(r, 'Type') === RT; })[0];
  if (cu) dich = thuocTinh(cu, 'Target').replace(/^\//, '');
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
    (trong.match(/<(?:\w+:)?property\b[\s\S]*?<\/(?:\w+:)?property>/g) || []).forEach(function (p) {
      var ten = thuocTinh(p, 'name');
      if (ten === TEN || ten === TEN_LOAI) return;
      pid = Math.max(pid, +thuocTinh(p, 'pid') || 1); giuLai += p;
    });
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
function sheetMoi(sh, K) {
  var luoi = {};
  sh.rows.forEach(function (r, i) { (r || []).forEach(function (c, j) { if (c) luoi[colL(j) + (i + 1)] = { v: c.v, s: c.s, f: c.f || null }; }); });
  tinhCT(luoi);
  var d = sh.rows.map(function (r, i) {
    return '<row r="' + (i + 1) + '">' + (r || []).map(function (c, j) {
      if (!c) return ''; var q = luoi[colL(j) + (i + 1)], laSo = typeof q.v === 'number' || !!q.f;
      var md = kieuNghia(c.s, laSo); if (c.s === 1) md.canh = 'center';
      return oXml(colL(j) + (i + 1), K.bien(0, md), q);
    }).join('') + '</row>';
  }).join('');
  var cols = (sh.widths || []).map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('');
  var mg = (sh.merge || []).length ? '<mergeCells count="' + sh.merge.length + '">' + sh.merge.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>' : '';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>' + (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + d + '</sheetData>' + mg + '<pageMargins left="0.5" right="0.3" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape"/></worksheet>';
}
// files: các phần của file mẫu (unzipStore); bang: { VB, TT, PB, CN, NH, CP } đã dựng; them: sheet thêm cuối
function vaoMau(files, bang, them, ten) {
  var F = {}; files.forEach(function (f) { F[f.name] = f; });
  var doc = function (n) { return F[n] ? F[n].data.toString('utf8') : ''; };
  var ghi = function (n, s) { if (F[n]) F[n].data = Buffer.from(s, 'utf8'); else { var f = { name: n, data: Buffer.from(s, 'utf8') }; files.push(f); F[n] = f; } };
  var ss = tachKhoi(doc('xl/sharedStrings.xml'), 'si').map(function (si) { return xmlTxt((si.match(/<t\b[^>]*>[\s\S]*?<\/t>/g) || []).join('')); });
  var K = new Kieu(doc('xl/styles.xml'));
  var wb = doc('xl/workbook.xml'), rel = doc('xl/_rels/workbook.xml.rels');
  var dich = {}; (rel.match(/<Relationship\b[^>]*\/>/g) || []).forEach(function (r) { dich[thuocTinh(r, 'Id')] = thuocTinh(r, 'Target'); });
  var sheets = (wb.match(/<sheet\b[^>]*\/>/g) || []).map(function (s) { return { tag: s, ten: xun(thuocTinh(s, 'name')), rid: thuocTinh(s, 'r:id') }; });
  var vung = {}, daDung = {};
  sheets.forEach(function (s, idx) {
    var p = 'xl/' + String(dich[s.rid] || '').replace(/^\/?xl\//, '');
    var x = doc(p); if (!x) return;
    var m = docMau(x, ss), loai = loaiSheet(m.rows), sh = bang[loai];
    if (!loai) return;
    daDung[loai] = true;
    if (!sh || sh.trong) return; // 01b, 01c không có số liệu: giữ nguyên mẫu (đang ẩn)
    var kq = dienSheet(m, sh, K, ten); if (!kq) return;
    if (loai === 'VB' && typeof $.nguonPL === 'function') $.nguonPL(s.ten, kq.tep);
    ghi(p, kq.x); vung[idx] = kq;
    if (/state="hidden"/.test(s.tag)) wb = wb.replace(s.tag, s.tag.replace(/\s*state="hidden"/, ''));
  });
  // 01b, 01c có số liệu mà bộ mẫu không có sheet: thêm vào cuối
  them = (them || []).slice();
  ['CP', 'NH'].forEach(function (k) { if (bang[k] && !bang[k].trong && !daDung[k]) them.unshift(bang[k]); });
  // vùng in theo số dòng mới; bỏ vùng lọc cũ
  wb = wb.replace(/<definedName\b[^>]*name="_xlnm\._FilterDatabase"[^>]*>[\s\S]*?<\/definedName>/g, '');
  wb = wb.replace(/(<definedName\b([^>]*)>)([^<]*)(<\/definedName>)/g, function (a, mo, at, t, dong) {
    if (thuocTinh(at, 'name') !== '_xlnm.Print_Area') return a;
    var kq = vung[+thuocTinh(at, 'localSheetId')];
    return kq ? mo + t.replace(/\$(\d+)$/, '$' + kq.cuoi) + dong : a;
  });
  wb = wb.replace(/<definedNames>\s*<\/definedNames>/, '');
  // sheet thêm (không có trong mẫu)
  var ct = doc('[Content_Types].xml'), soMax = 0, ridMax = 0, idMax = 0;
  files.forEach(function (f) { var q = f.name.match(/^xl\/worksheets\/sheet(\d+)\.xml$/); if (q) soMax = Math.max(soMax, +q[1]); });
  Object.keys(dich).forEach(function (r) { var q = r.match(/(\d+)$/); if (q) ridMax = Math.max(ridMax, +q[1]); });
  (wb.match(/sheetId="(\d+)"/g) || []).forEach(function (q) { idMax = Math.max(idMax, +q.match(/\d+/)[0]); });
  (them || []).forEach(function (sh) {
    if (!sh) return;
    var n = ++soMax, rid = 'rId' + (++ridMax), sid = ++idMax;
    ghi('xl/worksheets/sheet' + n + '.xml', sheetMoi(sh, K));
    rel = rel.replace('</Relationships>', '<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/></Relationships>');
    ct = ct.replace('</Types>', '<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    // mẫu lưu bằng công cụ khác khai báo xmlns:r trên từng thẻ sheet (không ở thẻ workbook): thẻ thêm cũng phải khai báo
    var nsR = /<workbook\b[^>]*\sxmlns:r=/.test(wb) ? '' : ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    wb = wb.replace('</sheets>', '<sheet' + nsR + ' name="' + esc(sh.name) + '" sheetId="' + sid + '" r:id="' + rid + '"/></sheets>');
  });
  // bỏ calcChain (công thức đã đổi chỗ), Excel tính lại khi mở
  rel = rel.replace(/<Relationship\b[^>]*calcChain[^>]*\/>/g, '');
  ct = ct.replace(/<Override\b[^>]*calcChain[^>]*\/>/g, '');
  var con = files.filter(function (f) { return f.name !== 'xl/calcChain.xml'; });
  wb = /<calcPr\b/.test(wb) ? wb.replace(/<calcPr\b([^>]*?)\s*\/>/, function (a, at) { return '<calcPr' + at.replace(/\sfullCalcOnLoad="[^"]*"/, '') + ' fullCalcOnLoad="1"/>'; }) : wb.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>');
  wb = wb.replace(/(<workbookView\b[^>]*?)\sactiveTab="\d+"/, '$1').replace(/(<workbookView\b[^>]*?)\sfirstSheet="\d+"/, '$1');
  ghi('xl/workbook.xml', wb); ghi('xl/_rels/workbook.xml.rels', rel); ghi('[Content_Types].xml', ct); ghi('xl/styles.xml', K.xml());
  // bỏ dấu "đang chọn" ở các sheet để Excel mở sheet đầu
  con.forEach(function (f) { if (/^xl\/worksheets\/sheet\d+\.xml$/.test(f.name)) { var s = f.data.toString('utf8'); if (/tabSelected="1"/.test(s)) f.data = Buffer.from(s.replace(/\stabSelected="1"/g, ''), 'utf8'); } });
  return { files: con.filter(function (f) { return F[f.name] === f; }), daDung: daDung };
}

// ================= Chạy =================
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const items = $input.all();
const out = [];
let did = ''; try { did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim(); } catch (e) { }
const rowsOf = function (n) { try { return $(n).all().map(function (i) { return i.json; }).filter(function (r) { return r && String(r.dossier_id || '') === did; }); } catch (e) { return []; } };
for (let i = 0; i < items.length; i++) {
  const it = items[i];
  const ten = String(it.json.ten_file || '');
  if (!/\.xlsx$/i.test(ten) || !it.binary || !it.binary.data) { out.push(it); continue; }
  const files = unzipStore(await this.helpers.getBinaryDataBuffer(i, 'data'));
  if (!files) { out.push(it); continue; }
  let buf, canh = [];
  try {
    const da = {}; rowsOf('Doc_Thong_Tin_Du_An').forEach(function (r) { if (r.key) da[String(r.key)] = r.value; });
    const J = function (k, d) { try { return da[k] ? JSON.parse(da[k]) : d; } catch (e) { canh.push('Khong doc duoc ' + k); return d; } };
    const pb = J('phan_bo_json', { rows: {} }); pb.rows = pb.rows || {};
    const dmJ = J('danh_muc_vb_json', { ds: [] }); const dm = (dmJ.ds || []).map(function (v, k) { v.__k = k; return v; });
    const ts = J('tai_san_json', null);
    const ctx = { goi: Array.isArray(dmJ.goi) ? dmJ.goi : [], ten: String(da.ten_du_an || '[CẦN BỔ SUNG]'), cdt: String(da.chu_dau_tu || ''), htdt: da.hinh_thuc_dau_tu, dvtn: da.don_vi_tiep_nhan, pb: pb, dm: dm, ts: ts, ktK: it.json.kt_khoan || null, ktT: has(it.json.kt_tong) ? it.json.kt_tong : null, thieu: [], phVB: [], canhTS: (ts && ts.canh_bao) ? ts.canh_bao.slice() : [],
      ckt: num(da.ckt_bat_kha_khang_vnd) + num(da.ckt_khong_tao_ts_vnd), ht: has(da.ngay_hoan_thanh) ? da.ngay_hoan_thanh : da.hoan_thanh, nt: rowsOf('Doc_Nghiem_Thu'), nguonVon: rowsOf('Doc_Nguon_Von').map(function (r) { return r.nguon_von; }).filter(has).join('; ') };
    const cu = docWb(files);
    const p2 = pl02(cu['Thẩm tra chi tiết'] || [], ctx);
    const p3 = pl03(p2, ctx), cn = congNo(p2, ctx);
    const sh = [pl01(ctx), p2.sheet].concat(p3.slice(0, 3));
    // Phát hiện nội bộ: giữ của Soan_File, thêm thành phần hồ sơ còn thiếu (R09) và cảnh báo tài sản
    const ph = (cu['Phát hiện (nội bộ)'] || []).map(function (r) { return r.slice(); });
    let stt = ph.filter(function (r) { return r[0] && typeof r[0].v === 'number'; }).length;
    if (!ph.length) ph.push([{ v: 'PHÁT HIỆN KHI ĐỐI CHIẾU (nội bộ, không kèm hồ sơ trình)', s: 5 }], [{ v: 'Dự án: ' + ctx.ten }], [], H(['STT', 'Quy tắc', 'Mức độ', 'Nội dung', 'Số tiền', 'Trạng thái', 'Ghi chú']));
    ctx.thieu.forEach(function (t) { ph.push([T(++stt), T('R09'), T('Trung bình'), T('THIẾU HỒ SƠ: ' + t.muc + ' của hợp đồng ' + t.hd + ' không có trong hồ sơ điện tử; đề nghị kiểm tra hồ sơ giấy, yêu cầu chủ đầu tư bổ sung'), T(''), T('Mới'), T('Phụ lục 01', 4)]); });
    ctx.phVB.forEach(function (t) { ph.push([T(++stt), T('R09'), T('Thấp'), T('PHỤ LỤC 01 – ' + t), T(''), T('Mới'), T('Phụ lục 01', 4)]); });
    ctx.canhTS.concat(pb.canh_bao ? [] : []).forEach(function (c) { ph.push([T(++stt), T('R09'), T('Thấp'), T('PHỤ LỤC 03: ' + c), T(''), T('Mới'), T('')]); });
    sh.push({ name: 'Phát hiện (nội bộ)', rows: ph, widths: [6, 10, 12, 80, 18, 14, 30] });
    // Thong_Tin_Chung của Soan_File (thông tin dự án, nội dung từng đoạn báo cáo): giữ nguyên, thêm cuối
    const ttc = cu['Thong_Tin_Chung'] ? { name: 'Thong_Tin_Chung', rows: cu['Thong_Tin_Chung'], widths: [6, 26, 50, 60, 60] } : null;
    const mau = it.binary.mau ? unzipStore(await this.helpers.getBinaryDataBuffer(i, 'mau')) : null;
    if (mau) {
      // Điền vào file mẫu phụ lục của Phòng; sheet Phát hiện (nội bộ) thêm cuối
      // mẫu 12/2026: Phụ lục 02 chín cột (pl02Mau), Phụ lục 03 phần A/B, công nợ kèm báo cáo (CN) và kèm quyết định (CNQ)
      const kq = vaoMau(mau, { VB: sh[0], TT: pl02Mau(p2, ctx), PB: p3[3], CN: cn.bc, CNQ: cn.qd, NH: p3[1], CP: p3[2] }, [ttc, sh[sh.length - 1]], ctx.ten);
      buf = zipStore(ganDauHoSo(kq.files, did, 'PL'));
      ['VB', 'TT', 'PB', 'CN'].forEach(function (k) { if (!kq.daDung[k]) canh.push('Mau phu luc khong co sheet ' + k + ': khong dien'); });
    } else {
      buf = zipStore(ganDauHoSo(unzipStore(xlsx(sh.concat([cn], ttc ? [ttc] : []))), did, 'PL'));
      if (typeof $.nguonPL === 'function') $.nguonPL(sh[0].name, sh[0].rows.map((r, i) => [i + 1, 3, r.tep]));
    }
    if (ctx.thieu.length) canh.push('Phu luc 01: thieu ' + ctx.thieu.length + ' thanh phan ho so hop dong (xem sheet Phat hien)');
  } catch (e) {
    if (typeof $.nguonPL === 'function') $.nguonPL('', []);
    buf = zipStore(ganDauHoSo(suaCu(files), did, 'PL'));
    canh.push('Dung_Phu_Luc loi (' + String(e.message || e).slice(0, 150) + '): giu phu luc cua Soan_File');
  }
  const j = Object.assign({}, it.json);
  delete j.mau;
  if (canh.length) j.canh_bao = [j.canh_bao, canh.join('; ')].filter(Boolean).join(' | ');
  out.push({ json: j, binary: { data: await this.helpers.prepareBinaryData(buf, ten, XLSX) } }); // bỏ binary "mau" 
}
return out;
