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
function xun(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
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
var chuanSo = function (v) { return String(v || '').normalize('NFC').toUpperCase().replace(/^\s*SỐ\s*:?/, '').replace(/[\s\-–_.()]/g, '').replace(/(^|\/)0+(\d)/g, '$1$2'); };
var ngayVN = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || ''); };
var tuKhoa = function (s) { var o = {}; boDau(s).replace(/gói(\s*thầu)?(\s*số)?\s*[a-zđ]{0,4}\s*0*\d+/g, ' ').split(/[^0-9a-zà-ỹđ]+/i).forEach(function (w) { if (w.length >= 3 && !/^(chi|phí|gói|thầu|công|trình|các|và|cho|của|theo|hợp|đồng|dự|án)$/.test(w)) o[w] = 1; }); return Object.keys(o); };
var giong = function (a, b) { var A = tuKhoa(a), B = tuKhoa(b); if (!A.length || !B.length) return 0; var n = 0; A.forEach(function (w) { if (B.indexOf(w) >= 0) n++; }); return n / Math.min(A.length, B.length); };
var H = function (a) { return a.map(function (t) { return t === null ? null : { v: t, s: 1 }; }); };
var T = function (v, s) { return { v: v === null || v === undefined ? '' : v, s: s === undefined ? 4 : s }; };
// Ngày dạng YYYY-MM-DD ghi thành ngày thật của Excel, hiển thị dd/mm/yyyy (kiểu 12); không đọc được thì ghi chữ
var D = function (v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return T(ngayVN(v), 9); return { v: Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000), s: 12 }; };
var N = function (v, s) { return has(v) ? { v: num(v), s: s || 2 } : { v: '', s: s || 2 }; };
var KHONG_CO = 'Không có trong hồ sơ – đề nghị kiểm tra hồ sơ giấy';

// ================= Phụ lục 01: Văn bản pháp lý =================
function pl01(ctx) {
  var dm = ctx.dm, ten = ctx.ten, thieu = ctx.thieu;
  var coM02 = dm.some(function (v) { return /Mau 02/.test(String(v.nguon || '') + ' ' + String(v.nguon_khac || '')); });
  var ghiChu = function (v) {
    var g = [];
    if (v.ghi_chu_so) g.push(v.ghi_chu_so);
    if (!has(v.ban_goc)) g.push(/Mau 02/.test(v.nguon) && !v.nguon_khac ? 'Chỉ có trong Mẫu số 02/QTDA, không có bản gốc trong hồ sơ' : (v.ghi_chu || 'Không có bản gốc trong hồ sơ'));
    else if (coM02 && /^(chu_truong|phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an|ke_hoach_lcnt|ket_qua_lcnt|du_toan|hop_dong|phu_luc_hop_dong)$/.test(v.loai) && !/Mau 02/.test(String(v.nguon_khac || ''))) g.push('Chưa kê trong Mẫu số 02/QTDA');
    return g.join('; ');
  };
  var dong = function (stt, nd, v, style) {
    var gc = ghiChu(v);
    return [null, T(stt, 9), T(nd), T(v.so || ''), D(v.ngay), T(v.co_quan || ''), N(v.gia_tri_vnd), T(gc, /Không có bản gốc|Chỉ có trong Mẫu/.test(gc) ? 7 : 4)];
  };
  var r = [[null, { v: 'Phụ lục 01', s: 11 }], [null, { v: 'VĂN BẢN PHÁP LÝ', s: 10 }], [null, { v: 'Dự án: ' + ten, s: 11 }], [],
    [null, { v: 'STT', s: 1 }, { v: 'NỘI DUNG VĂN BẢN', s: 1 }, { v: 'Văn bản', s: 1 }, { v: '', s: 1 }, { v: 'Cơ quan ban hành', s: 1 }, { v: 'Số tiền', s: 1 }, { v: 'Ghi chú', s: 1 }],
    [null, { v: '', s: 1 }, { v: '', s: 1 }, { v: 'Số', s: 1 }, { v: 'Ngày', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }]];
  var merge = ['B1:H1', 'B2:H2', 'B3:H3', 'B5:B6', 'C5:C6', 'D5:E5', 'F5:F6', 'G5:G6', 'H5:H6'];
  var theoNgay = function (a, b) { return String(a.ngay || '9999').localeCompare(String(b.ngay || '9999')); };
  var ngayDA = (dm.filter(function (v) { return /^(phe_duyet_du_an|quyet_dinh_du_an)$/.test(v.loai) && v.ngay; }).sort(theoNgay)[0] || {}).ngay || '';
  var tyc = function (v) { return boDau(v.trich_yeu); };
  var laHDNhom = function (v) { return /^(hop_dong|phu_luc_hop_dong|bien_ban_thuong_thao|thoa_thuan_lien_danh|thanh_ly)$/.test(v.loai) || (v.loai === 'nghiem_thu' && !/^hoan_thanh_(dua_vao_su_dung|ky_thuat)$/.test(v.loai_con || '')); };
  var nhom = [[], [], [], [], [], [], []], hd = [], phu = [];
  dm.forEach(function (v) {
    if (v.loai === 'to_trinh' || /báo cáo kiểm toán|kiểm toán độc lập/.test(tyc(v))) return;
    if (laHDNhom(v)) { (v.loai === 'hop_dong' ? hd : phu).push(v); return; }
    var l = v.loai, t = tyc(v);
    if (l === 'chu_truong') nhom[0].push(v);
    else if (/kế hoạch (đầu tư công|vốn)|giao (kế hoạch )?vốn|phân bổ (kế hoạch )?vốn|bố trí vốn/.test(t)) nhom[4].push(v);
    else if (l === 'nghiem_thu' || /kết quả (kiểm tra công tác )?nghiệm thu|chấp thuận kết quả nghiệm thu/.test(t)) nhom[6].push(v);
    else if (/^(ke_hoach_lcnt|ket_qua_lcnt)$/.test(l) || /lựa chọn nhà thầu|chỉ định thầu|hồ sơ mời thầu|hồ sơ yêu cầu/.test(t)) nhom[ngayDA && v.ngay && v.ngay <= ngayDA ? 2 : 5].push(v);
    else if (/^(phe_duyet_du_an|quyet_dinh_du_an)$/.test(l) || (ngayDA && v.ngay && v.ngay < ngayDA)) nhom[1].push(v);
    else nhom[3].push(v);
  });
  var TEN_NHOM = ['Nghị quyết phê duyệt chủ trương đầu tư', 'Các văn bản, quyết định giai đoạn chuẩn bị đầu tư', 'Các nội dung về lựa chọn nhà thầu giai đoạn chuẩn bị đầu tư', 'Các văn bản, quyết định giai đoạn thực hiện dự án', 'Các quyết định giao kế hoạch vốn', 'Các nội dung về lựa chọn nhà thầu giai đoạn thực hiện dự án', 'Thông báo kết quả nghiệm thu'];
  r.push([null, T('I', 6), T('Văn bản pháp lý', 6), T(''), T(''), T(''), T(''), T('')]);
  nhom.forEach(function (ds, i) {
    r.push([null, T(i + 1, 6), T(TEN_NHOM[i], 6), T(''), T(''), T(''), T(''), T(ds.length ? '' : 'Không có trong hồ sơ', ds.length ? 4 : 8)]);
    ds.sort(theoNgay).forEach(function (v) { r.push(dong('-', v.trich_yeu || v.so, v)); });
  });
  // Phần II: hợp đồng và các thành phần
  r.push([null, T('II', 6), T('Các hợp đồng kinh tế', 6), T(''), T(''), T(''), T(''), T('')]);
  var daDung = {};
  // Hồ sơ cha là gói thầu do WF-0 dựng (danh_muc_vb_json.goi: tên theo KHLCNT; thiếu KHLCNT thì Mẫu 02, QĐ KQLCNT, hợp đồng); hồ sơ con đã gắn goi_key.
  // Gói xếp theo ngày hợp đồng, văn bản trong gói xếp theo ngày ban hành (người dùng chốt 01/12/2026). Dữ liệu cũ chưa có goi thì dựng theo hợp đồng như trước.
  var goiDS = (ctx.goi || []).filter(function (g) { return !g.huy; });
  if (goiDS.length) {
    goiDS = goiDS.slice().sort(function (a, b) { return (a.hd_ngay ? 0 : 1) - (b.hd_ngay ? 0 : 1) || String(a.hd_ngay || '').localeCompare(String(b.hd_ngay || '')) || (Number(a.stt) || 999) - (Number(b.stt) || 999); });
    var tenGoiHien = function (g) { var t = String(g.ten || '').trim(); if (/^gói/i.test(t)) return t; return 'Gói thầu ' + (g.so_hien && t.toUpperCase().indexOf(String(g.so_hien).toUpperCase()) < 0 ? g.so_hien + ': ' : '') + t; };
    var BAT_BUOC = [['hop_dong', 'Hợp đồng'], ['bien_ban_thuong_thao', 'BB thương thảo hợp đồng'], ['nghiem_thu', 'BB nghiệm thu khối lượng hoàn thành'], ['thanh_ly', 'BB thanh lý hợp đồng']];
    goiDS.forEach(function (g, i) {
      r.push([null, T(i + 1, 6), T(tenGoiHien(g), 6), T(''), T('', 9), T(''), T(''), T(g.ghi_chu || '', g.ghi_chu ? 8 : 4)]);
      var ds = dm.filter(function (v) { return v.goi_key === g.key && laHDNhom(v) && !daDung[v.__k]; }).sort(theoNgay);
      var soHD = ds.filter(function (v) { return v.loai === 'hop_dong'; }).map(function (v) { return v.so; }).join(', ');
      ds.forEach(function (v) { daDung[v.__k] = 1; r.push(dong('-', String(v.trich_yeu || '').trim() || v.loai, v)); });
      BAT_BUOC.forEach(function (p) {
        if (ds.some(function (v) { return v.loai === p[0]; })) return;
        r.push([null, T(''), T(p[1]), T(''), T('', 9), T(''), T(''), T(KHONG_CO, 7)]);
        thieu.push({ muc: p[1], hd: (soHD || 'chưa có số') + ' (gói ' + tenGoiHien(g).replace(/^Gói thầu\s*/i, '') + ')' });
      });
    });
    var le2 = dm.filter(function (v) { return laHDNhom(v) && !daDung[v.__k]; });
    if (le2.length) {
      r.push([null, T(goiDS.length + 1, 6), T('Văn bản thuộc hợp đồng nhưng chưa xác định được gói thầu', 6), T(''), T(''), T(''), T(''), T('Chuyên viên kiểm tra, xếp vào gói thầu tương ứng', 7)]);
      le2.sort(theoNgay).forEach(function (v) { r.push(dong('-', (v.trich_yeu || v.loai) + (v.hop_dong_so ? ' (ghi HĐ ' + v.hop_dong_so + ')' : ''), v)); });
    }
  } else {
  var thuoc = function (v, h) {
    var hs = chuanSo(h.so), vs = chuanSo(v.hop_dong_so);
    if (vs && hs && (vs === hs || vs.indexOf(hs) >= 0 || hs.indexOf(vs) >= 0)) return 3;
    var so = chuanSo(v.so); if (so && hs && hs.length > 4 && so.indexOf(hs) === 0) return 2;
    if (has(v.goi) && has(h.goi) && giong(v.goi, h.goi) >= 0.8) return 1;
    return 0;
  };
  hd.sort(theoNgay).forEach(function (h, i) {
    r.push([null, T(i + 1, 6), T('Hợp đồng ' + (h.goi ? 'gói thầu ' + h.goi : (h.trich_yeu || '')), 6), T(h.so || '', 6), D(h.ngay), T(h.co_quan || ''), N(h.gia_tri_vnd, 3), T(ghiChu(h), has(h.ban_goc) ? 4 : 7)]);
    var cua = function (loai) {
      return phu.filter(function (v) {
        if (daDung[v.__k] || v.loai !== loai) return false;
        var s = thuoc(v, h); if (!s) return false;
        return !hd.some(function (hh) { return hh !== h && thuoc(v, hh) > s; });
      }).map(function (v) { daDung[v.__k] = 1; return v; }).sort(theoNgay);
    };
    var PHAN = [['BB thỏa thuận liên danh (nếu có)', 'thoa_thuan_lien_danh', null, false], ['BB thương thảo hợp đồng', 'bien_ban_thuong_thao', null, true], ['Phụ lục hợp đồng (nếu có)', 'phu_luc_hop_dong', null, false], ['BB nghiệm thu khối lượng hoàn thành', 'nghiem_thu', null, true], ['BB thanh lý hợp đồng', 'thanh_ly', null, true]];
    PHAN.forEach(function (p) {
      var ds = cua(p[1]);
      if (!ds.length) {
        r.push([null, T(''), T(p[0]), T(''), T('', 9), T(''), T(''), p[3] ? T(KHONG_CO, 7) : T('Không có', 8)]);
        if (p[3]) thieu.push({ muc: p[0], hd: (h.so || '') + (h.goi ? ' (gói ' + h.goi + ')' : '') });
        return;
      }
      ds.forEach(function (v, j) { r.push(dong('', p[0].replace(' (nếu có)', '') + (ds.length > 1 ? ' lần ' + (j + 1) : '') + (v.trich_yeu && boDau(v.trich_yeu) !== boDau(p[0]) ? ': ' + v.trich_yeu : ''), v)); });
    });
  });
  var le = phu.filter(function (v) { return !daDung[v.__k]; });
  if (le.length) {
    r.push([null, T(hd.length + 1, 6), T('Văn bản thuộc hợp đồng nhưng chưa xác định được hợp đồng', 6), T(''), T(''), T(''), T(''), T('Chuyên viên kiểm tra, xếp vào hợp đồng tương ứng', 7)]);
    le.sort(theoNgay).forEach(function (v) { r.push(dong('-', (v.trich_yeu || v.loai) + (v.hop_dong_so ? ' (ghi HĐ ' + v.hop_dong_so + ')' : ''), v)); });
  }
  if (!hd.length) r.push([null, T(''), T('Không có hợp đồng trong hồ sơ'), T(''), T(''), T(''), T(''), T(KHONG_CO, 7)]);
  }
  r.push([]); r.push([null, null, { v: 'Ghi chú: danh mục lập từ file trong hồ sơ, văn bản được dẫn chiếu và Mẫu số 02/QTDA (Thông tư số 73/2026/TT-BTC); dòng tô vàng là văn bản chưa có bản gốc hoặc thành phần hồ sơ còn thiếu.', s: 8 }]);
  merge.push('C' + r.length + ':H' + r.length);
  return { name: 'Văn bản pháp lý', rows: r, widths: [2, 6, 60, 24, 12, 30, 18, 36], freeze: 6, merge: merge };
}

// Dựng lại bảng Phụ lục 02: cột 3 (Tổng dự toán được duyệt) giữ số Mẫu 04/QTDA của chủ đầu tư do Soan_File ghi (người dùng chốt 08/12/2026, thay cách lấy theo hồ sơ dự toán
// của 02/12/2026; Mẫu 04 khác quyết định dự toán scan thì WF-B cảnh báo R14), bỏ khoản mục toàn số 0 (giữ số thứ tự theo mẫu), tính lại công thức cột 7, 10, dòng nhóm và dòng tổng.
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
    if (!g.con.length && [2, 3, 4, 5, 8].every(rong) && !(dtj && dtj.nhom && dtj.nhom[cat])) return; // khoản mục không có: bỏ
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
  var coKT = dsPB.some(function (p) { return p.kt !== undefined; });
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
      r[7] = p && p.kt !== undefined ? { v: num(p.kt), s: 2 } : { v: has(r[7] && r[7].v) && typeof r[7].v === 'string' ? r[7].v : '', s: has(r[7] && r[7].v) && typeof r[7].v === 'string' ? 4 : 2 };
    }
  }
  if (coKT) {
    nhomDong.forEach(function (g) { var a = con[g]; out[g][7] = a.length ? { v: 0, f: 'SUM(H' + (a[0] + 1) + ':H' + (a[a.length - 1] + 1) + ')', s: 3 } : { v: '', s: 3 }; });
    var tong = dau + 1; if (out[tong]) out[tong][7] = { v: 0, f: nhomDong.map(function (g) { return 'H' + (g + 1); }).join('+'), s: 3 };
  }
  // tiêu đề theo mẫu
  out[0] = [{ v: 'Phụ lục 02', s: 11 }]; out[1] = [{ v: 'BẢNG THẨM TRA CHI TIẾT', s: 10 }]; out[2] = [{ v: 'Dự án: ' + ten, s: 11 }];
  out[dau - 1] = ['TT', 'Khoản mục chi phí', 'Tổng dự toán được duyệt', 'Giá trúng thầu', 'Giá trị quyết toán của CĐT', 'Giá trị thẩm tra', 'Chênh lệch TT/TH (-) giảm; (+) tăng', 'Kết quả thực hiện theo Kết luận TT, KT, KTNN (nếu có)', 'Thanh toán', 'Còn phải thanh toán (10=6-9); phải trả (+), thu hồi (-)'].map(function (t) { return { v: t, s: 1 }; });
  var ghi = ['Nguồn số liệu: cột 3 theo Mẫu số 04/QTDA của chủ đầu tư (tổng dự toán được phê duyệt hoặc điều chỉnh lần cuối; khác quyết định phê duyệt dự toán thì xem cảnh báo R14); cột 4 theo hợp đồng, phụ lục hợp đồng cuối cùng (không có hợp đồng thì theo quyết định phê duyệt kết quả lựa chọn nhà thầu); cột 5 theo Mẫu số 04/QTDA; cột 9 theo Mẫu số 07/QTDA (đối chiếu Mẫu số 03/QTDA); cột 8 theo báo cáo kiểm toán/kết luận thanh tra (nếu có). Ô trống: hồ sơ chưa có số liệu.'];
  (pb.kiem_toan || []).forEach(function (k) { ghi.push('Kiểm toán/thanh tra: ' + [k.so, k.ngay ? 'ngày ' + ngayVN(k.ngay) : '', k.don_vi].filter(Boolean).join(' ') + (k.kiem_toan_vnd ? '; giá trị kiểm toán ' + String(k.kiem_toan_vnd).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng' : '') + (k.ket_luan ? '; ' + k.ket_luan : '')); });
  out.push([]);
  var merge = ['A1:J1', 'A2:J2', 'A3:J3'];
  ghi.forEach(function (g) { out.push([{ v: g, s: 8 }]); merge.push('A' + out.length + ':J' + out.length); });
  return { sheet: { name: 'Thẩm tra chi tiết', rows: out, widths: [7, 50, 18, 18, 18, 18, 18, 22, 18, 20], freeze: dau + 1, merge: merge }, dau: dau, nhom: nhomDong, con: con, rows: out };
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
  var ht = ctx.ht, dv = ctx.dvtn || '';
  var tsXD2 = XD + BT + gtXD + hC[0], tsTB2 = TB + gtTB + hC[1];
  var dongM = function (stt, tenD, s, dvt, q, gt, c, tg, ngay, dvn) { return [T(stt, s === 6 ? 6 : 9), T(tenD, s), T(dvt || '', 9), q ? { v: q, s: 2 } : T(''), gt === '' ? T('') : { v: gt, s: s === 6 ? 3 : 2 }, c === '' ? T('') : { v: c, s: s === 6 ? 3 : 2 }, tg === '' ? T('') : { v: tg, s: s === 6 ? 3 : 2 }, ngay ? D(ngay) : T(''), T(dvn || '')]; };
  var rm = [H(['STT', 'Danh mục tài sản', 'ĐVT', 'Số lượng', 'Giá trị', 'Chi phí phân bổ chung', 'Tổng giá trị', 'Ngày đưa vào sử dụng', 'Đơn vị tiếp nhận'])];
  rm.push(dongM('', 'TỔNG CỘNG', 6, '', 0, XD + BT + gtXD + TB + gtTB, hK[0] + hK[1] + hC[0] + hC[1], hK[0] + hK[1] + tsXD2 + tsTB2));
  rm.push(dongM('A', 'Chi phí đầu tư không tính vào giá trị tài sản', 6, '', 0, 0, hK[0] + hK[1], hK[0] + hK[1]));
  rm.push(dongM('I', 'Chi phí xây dựng', 4, '', 0, 0, hK[0], hK[0]));
  rm.push(dongM('II', 'Chi phí thiết bị', 4, '', 0, 0, hK[1], hK[1]));
  rm.push(dongM('B', 'Tài sản hình thành qua đầu tư', 6, '', 0, XD + BT + gtXD + TB + gtTB, hC[0] + hC[1], tsXD2 + tsTB2));
  var coCT = tsXD2 && !tsTuM05;
  rm.push(dongM('I', 'Chi phí xây dựng' + (BT ? ' (gồm chi phí bồi thường, hỗ trợ, tái định cư ' + String(BT).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng)' : ''), 4, coCT ? 'Công trình' : '', coCT ? 1 : 0, XD + BT + gtXD, hC[0], tsXD2, coCT ? ht : '', coCT ? dv : ''));
  rm.push(dongM('II', 'Chi phí thiết bị', 4, '', 0, TB + gtTB, hC[1], tsTB2));
  if (!tsTuM05) dsTS.forEach(function (t, i) { rm.push(dongM(i + 1, t.ten, 4, t.dvt, t.q, t.gt, t.chung, t.tong, ht, t.dvtn || dv)); });
  else { rm.push(dongM('C', 'Danh mục tài sản (theo Mẫu số 05/QTDA, giá trị phân bổ theo tỷ lệ nguyên giá)', 6, '', 0, '', '', '')); dsTS.forEach(function (t, i) { rm.push(dongM(i + 1, t.ten, 4, t.dvt, t.q, '', '', t.tong, t.ngay || ht, t.dvtn || dv)); }); }
  var tien = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đồng'; };
  var gcM = '(Ghi chú: Chi phí chung gồm chi phí quản lý dự án ' + tien(chungKM.QLDA) + ', chi phí tư vấn đầu tư xây dựng ' + tien(chungKM.TV) + ', chi phí khác ' + tien(chungKM.KHAC) + ' (phân bổ theo tỷ trọng chi phí xây dựng và chi phí thiết bị)' + (ckt ? '; trong đó ' + tien(Math.min(ckt, chung)) + ' không tính vào giá trị tài sản' : '') + '. Chi phí phân bổ trực tiếp vào chi phí xây dựng: ' + (dsXD.join('; ') || 'không có') + '; vào chi phí thiết bị: ' + (dsTB.join('; ') || 'không có') + '.)';
  var s3m = { name: 'Phân bổ TS (mẫu)', rows: rm, ghiChu: gcM, widths: [6, 46, 10, 9, 18, 18, 18, 14, 26] };
  return [s3, sb, sc, s3m];
}

// ================= Phụ lục Công nợ (cột 10 Phụ lục 02 từng dòng: phải trả (+), phải thu (-)) =================
function congNo(p2, ctx) {
  var rows = p2.rows, dsPB = Object.keys(ctx.pb.rows || {}).map(function (k) { return ctx.pb.rows[k]; });
  var timPB = function (name) { var n = boDau(name); var a = dsPB.filter(function (p) { return boDau(p.ten) === n; }); if (!a.length) a = dsPB.filter(function (p) { return n.indexOf(boDau(p.ten).slice(0, 40)) === 0; }); return a.length === 1 ? a[0] : null; };
  var coTT = dsPB.some(function (p) { return p.tt !== undefined; });
  var ds = [];
  p2.nhom.forEach(function (g) { (p2.con[g].length ? p2.con[g] : [g]).forEach(function (j) {
    var r = rows[j], ten = String(r[1] && r[1].v || '').trim(), c = num(r[5] && r[5].v) - num(r[8] && r[8].v);
    if (!ten || !c) return;
    var p = timPB(ten), dv = p && p.don_vi ? p.don_vi : (/thẩm tra,? (phê duyệt )?quyết toán/i.test(ten) ? 'Sở Tài chính Khánh Hòa' : '');
    ds.push({ dv: dv, nd: /^(chi )?phí(\s|,|$)/i.test(ten) ? ten.charAt(0).toUpperCase() + ten.slice(1) : 'Chi phí ' + ten.charAt(0).toLowerCase() + ten.slice(1), c: c });
  }); });
  var thu = ds.reduce(function (a, d) { return a + Math.max(-d.c, 0); }, 0), tra = ds.reduce(function (a, d) { return a + Math.max(d.c, 0); }, 0);
  var r = [H(['STT', 'Đơn vị, cá nhân', 'Nội dung', 'Số phải thu', 'Số phải trả', 'Ghi chú'])];
  r.push([T('', 6), T('', 6), T('TỔNG CỘNG', 6), { v: thu, s: 3 }, { v: tra, s: 3 }, T('')]);
  if (!coTT) r.push([T(''), T('[ĐIỀN TAY: chi tiết theo Mẫu số 07/QTDA]', 8), T(''), T(''), T(''), T('')]);
  else if (!ds.length) r.push([T(''), T('Không có', 8), T(''), T(''), T(''), T('')]);
  ds.forEach(function (d, i) { r.push([T(i + 1, 9), T(d.dv || '[CẦN BỔ SUNG: đơn vị]'), T(d.nd), d.c < 0 ? { v: -d.c, s: 2 } : T(''), d.c > 0 ? { v: d.c, s: 2 } : T(''), T('')]); });
  return { name: 'Công nợ', rows: r, widths: [6, 36, 40, 18, 18, 20] };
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
  if (/NỘI DUNG VĂN BẢN/i.test(t)) return 'VB';
  if (/Khoản mục chi phí/i.test(t)) return 'TT';
  if (/Đơn vị, cá nhân/i.test(t)) return 'CN';
  if (/Nguyên giá/i.test(t)) return 'NH';
  if (/Giá đơn vị/i.test(t)) return 'CP';
  if (/Danh mục tài sản/i.test(t)) return 'PB';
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
      if (/^Dự án\s*:?\s*(\[[^\]]*\])?\s*$/i.test(c.text) || /\[Tên dự án\]/.test(c.text)) {
        var moi = /\[Tên dự án\]/.test(c.text) ? c.text.replace(/\[Tên dự án\]/, ten) : 'Dự án: ' + ten;
        return '<c r="' + colL(c.col) + r.r + '"' + (c.s !== null ? ' s="' + c.s + '"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + esc(moi) + '</t></is></c>';
      }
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
  return { x: x, cuoi: hang, cotCuoi: maxC };
}
// sheet không có trong mẫu (Phát hiện nội bộ; 01b, 01c của bộ mẫu không có): ghi theo kiểu nghĩa trên kiểu mặc định của mẫu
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
    wb = wb.replace('</sheets>', '<sheet name="' + esc(sh.name) + '" sheetId="' + sid + '" r:id="' + rid + '"/></sheets>');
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
    const ctx = { goi: Array.isArray(dmJ.goi) ? dmJ.goi : [], ten: String(da.ten_du_an || '[CẦN BỔ SUNG]'), cdt: String(da.chu_dau_tu || ''), htdt: da.hinh_thuc_dau_tu, dvtn: da.don_vi_tiep_nhan, pb: pb, dm: dm, ts: ts, thieu: [], canhTS: (ts && ts.canh_bao) ? ts.canh_bao.slice() : [],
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
    ctx.canhTS.concat(pb.canh_bao ? [] : []).forEach(function (c) { ph.push([T(++stt), T('R09'), T('Thấp'), T('PHỤ LỤC 03: ' + c), T(''), T('Mới'), T('')]); });
    sh.push({ name: 'Phát hiện (nội bộ)', rows: ph, widths: [6, 10, 12, 80, 18, 14, 30] });
    const mau = it.binary.mau ? unzipStore(await this.helpers.getBinaryDataBuffer(i, 'mau')) : null;
    if (mau) {
      // Điền vào file mẫu phụ lục của Phòng; sheet Phát hiện (nội bộ) thêm cuối
      const kq = vaoMau(mau, { VB: sh[0], TT: sh[1], PB: p3[3], CN: cn, NH: p3[1], CP: p3[2] }, [sh[sh.length - 1]], ctx.ten);
      buf = zipStore(kq.files);
      ['VB', 'TT', 'PB', 'CN'].forEach(function (k) { if (!kq.daDung[k]) canh.push('Mau phu luc khong co sheet ' + k + ': khong dien'); });
    } else buf = xlsx(sh.concat([cn]));
    if (ctx.thieu.length) canh.push('Phu luc 01: thieu ' + ctx.thieu.length + ' thanh phan ho so hop dong (xem sheet Phat hien)');
  } catch (e) {
    buf = zipStore(suaCu(files));
    canh.push('Dung_Phu_Luc loi (' + String(e.message || e).slice(0, 150) + '): giu phu luc cua Soan_File');
  }
  const j = Object.assign({}, it.json);
  delete j.mau;
  if (canh.length) j.canh_bao = [j.canh_bao, canh.join('; ')].filter(Boolean).join(' | ');
  out.push({ json: j, binary: { data: await this.helpers.prepareBinaryData(buf, ten, XLSX) } }); // bỏ binary "mau" 
}
return out;
