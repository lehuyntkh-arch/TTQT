// Thử phần đọc phụ lục hoàn chỉnh của WF-C (che_do bao_cao, WF-C2, luồng xuất 3 bước): docPhuLucHC, apPhuLucHC, doiChieuHC, themGhiChuHC
// trong nodes/WF-C/Soan_File.js. Dữ liệu tự dựng (không lấy số của hồ sơ nào): file .xlsx viết tay, có chữ dạng &#NNNN;,
// công thức không lưu kết quả (file sửa bằng công cụ không tính lại), sheet QĐ-… cùng loại đứng trước sheet BC-….
const fs = require('fs'), path = require('path'), PizZip = require('pizzip');
const src = fs.readFileSync(path.join(__dirname, '..', 'nodes', 'WF-C', 'Soan_File.js'), 'utf8');
const H = new Function(src.slice(0, src.indexOf('// ---- Chạy ----')) + '\nreturn { docPhuLucHC: docPhuLucHC, apPhuLucHC: apPhuLucHC, doiChieuHC: doiChieuHC, themGhiChuHC: themGhiChuHC, fmt: fmt };')();
let loi = 0;
const kiem = function (ten, dk) { if (!dk) { loi++; console.log('  SAI: ' + ten); } };
const ncr = function (s) { return String(s).replace(/[^\x00-\x7F]/g, function (c) { return '&#' + c.codePointAt(0) + ';'; }); };
const ss = [];
const o = function (ref, v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return '<c r="' + ref + '"><v>' + v + '</v></c>';
  if (typeof v === 'object') return '<c r="' + ref + '"><f>' + v.f + '</f>' + (v.v !== undefined ? '<v>' + v.v + '</v>' : '<v></v>') + '</c>';
  ss.push(v); return '<c r="' + ref + '" t="s"><v>' + (ss.length - 1) + '</v></c>';
};
const sheet = function (rows) {
  return '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rows.map(function (r, i) {
    return '<row r="' + (i + 1) + '">' + r.map(function (v, j) { return o(String.fromCharCode(65 + j) + (i + 1), v); }).join('') + '</row>';
  }).join('') + '</sheetData></worksheet>';
};
function dung(opt) {
  ss.length = 0;
  const S = {
    'QĐ-Công nợ': [['STT', 'Tên đơn vị', 'Nội dung', 'Giá trị', 'Đã thanh toán', 'Nợ phải trả', 'Nợ phải thu'], ['', 'Tổng cộng', '', 0, 0, 999, 999]],
    'BC-Thẩm tra chi tiết': [['Phụ lục 02'], [], ['STT', 'Nội dung chi phí', 'Tổng mức đầu tư', 'Giá đấu thầu, chỉ định thầu', 'Gtrị QTCĐT', 'Gtrị sau Ttra', 'CLTT/QT', 'Thanh toán'],
      ['I', 'Chi phí xây dựng', 1000, 900, 800, opt.xd || 800, { f: 'F4-E4' }, 700],
      ['II', 'Chi phí khác', { f: 'SUM(C6:C7)' }, 0, { f: 'SUM(E6:E7)' }, { f: 'SUM(F6:F7)' }, { f: 'F5-E5' }, { f: 'SUM(H6:H7)' }],
      [1, 'Bảo hiểm', 30, 20, 20, 20, 0, 20],
      [2, 'Phí thẩm tra, phê duyệt quyết toán', 30, 0, 15, { f: 'ROUND(15.4,0)' }, 0, 0],
      ['', 'Tổng cộng', { f: 'C4+C5' }, { f: 'D4+D5' }, { f: 'E4+E5' }, { f: 'F4+F5' }, { f: 'F8-E8' }, { f: 'H4+H5' }]],
    'BC-Công nợ': [['STT', 'Tên đơn vị, cá nhân', 'Nội dung', 'Nợ phải trả', 'Nợ phải thu'], ['', 'Tổng cộng', '', { f: 'SUM(D3:D4)', v: opt.noCache ? undefined : 115 }, { f: 'SUM(E3:E4)' }], [1, 'A', 'x', 100, 0], [2, 'B', 'y', opt.no2 === undefined ? 15 : opt.no2, 0]],
    'BC-Phân bổ TS': [['STT', 'Tên tài sản', 'ĐVT', 'Số lượng', 'Tổng giá trị tài sản'], ['', 'TỔNG CỘNG', '', '', opt.tsTong || 835], ['B', 'Tài sản hình thành qua đầu tư', '', '', opt.tsTong || 835]],
    Thong_Tin_Chung: [['THÔNG TIN CHUNG'], ['STT', 'Khóa', 'Nội dung', 'Hệ thống ghi', 'Dùng cho báo cáo'], [1, 'ma_ho_so', 'Mã', opt.ma || 'TEST-X', opt.ma || 'TEST-X'], [2, 'ten_du_an', 'Tên', 'Dự án cũ', 'Dự án mới'],
      [], ['STT', 'Khóa', 'Đoạn trong mẫu', 'Hệ thống ghi', 'Dùng cho báo cáo'], [1, 'Giá trị quyết toán sau thẩm tra: […#1', 'm', 'cũ', 'Giá trị quyết toán sau thẩm tra: 835 đồng.'], [2, '- Đoạn bỏ#1', 'm', 'cũ', null], [3, '- Đoạn thừa#1', 'm', 'x', 'Đoạn chuyên viên thêm']]
  };
  const ten = Object.keys(S), z = new PizZip();
  ten.forEach(function (t, i) { z.file('xl/worksheets/sheet' + (i + 1) + '.xml', sheet(S[t])); });
  z.file('xl/workbook.xml', '<workbook xmlns:r="r"><sheets>' + ten.map(function (t, i) { return '<sheet name="' + t.replace(/&/g, '&amp;') + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>');
  z.file('xl/_rels/workbook.xml.rels', '<Relationships>' + ten.map(function (t, i) { return '<Relationship Id="rId' + (i + 1) + '" Target="' + (i % 2 ? '/xl/' : '') + 'worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '</Relationships>');
  z.file('xl/sharedStrings.xml', '<sst>' + ss.map(function (s) { return '<si><t xml:space="preserve">' + ncr(String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')) + '</t></si>'; }).join('') + '</sst>');
  if (opt.dau !== false) z.file('docProps/custom.xml', '<Properties><property name="TTQT_ma_ho_so"><vt:lpwstr>' + (opt.dau || 'TEST-X') + '</vt:lpwstr></property></Properties>');
  return z.generate({ type: 'nodebuffer', compression: 'STORE' });
}
// 1. đọc đúng
let k = H.docPhuLucHC(dung({}));
kiem('dấu hồ sơ', k.dau === 'TEST-X' && k.ma === 'TEST-X');
kiem('phần A cột E', k.A.ten_du_an === 'Dự án mới');
kiem('phần B: ô trống = chuỗi rỗng, giữ thứ tự', k.B['- Đoạn bỏ#1'] === '' && k.thuTuB.length === 3 && /835/.test(k.B['Giá trị quyết toán sau thẩm tra: […#1']));
kiem('khoản mục XD', k.khoan.XD && k.khoan.XD.TT === 800 && k.khoan.XD.CDT === 800 && k.khoan.XD.GT === 900);
kiem('khoản mục khác: SUM không lưu kết quả, ROUND', k.khoan.KHAC && k.khoan.KHAC.TT === 35 && k.khoan.KHAC.CDT === 35 && k.chiTiet.KHAC.length === 2);
kiem('dòng tổng tính lại', k.tong && k.tong.TT === 835 && k.tong.CDT === 835 && k.tong.TTOAN === 720);
kiem('công nợ lấy sheet BC- (bỏ QĐ-)', k.no && k.no.tra === 115 && k.no.thu === 0);
k = H.docPhuLucHC(dung({ noCache: true, no2: 25 }));
kiem('công nợ: công thức không lưu kết quả thì tính lại', k.no.tra === 125);
kiem('tài sản', k.ts === 835 && k.tsTong === 835);
kiem('không có custom.xml: dấu lấy ở Thong_Tin_Chung', H.docPhuLucHC(dung({ dau: false })).dau === '' && H.docPhuLucHC(dung({ dau: false })).ma === 'TEST-X');
// 2. áp số và đối chiếu
const mk = function () {
  const r1 = { name: 'Chi phí xây dựng', cdt_settlement_vnd: 800, verified_settlement_vnd: 800 }, r2 = { name: 'Bảo hiểm', cdt_settlement_vnd: 20, verified_settlement_vnd: 20 }, r3 = { name: 'Phí thẩm tra, phê duyệt quyết toán', cdt_settlement_vnd: 15, verified_settlement_vnd: 14 };
  return { K: { XD: { rows: [r1], cdt_settlement_vnd: 800, verified_settlement_vnd: 800 }, KHAC: { rows: [r2, r3], cdt_settlement_vnd: 35, verified_settlement_vnd: 34 } }, tTT: 834, tCDT: 835, tPaid: 720, tGT: 900, tTMDT: 1060, no_tra: 114, no_thu: 0, ts: null, gtKhoan: function () { return 1; } };
};
let S = mk(); k = H.docPhuLucHC(dung({ tsTong: 835 }));
let cu = H.apPhuLucHC(S, k);
kiem('áp tổng', S.tTT === 835 && cu.tTT === 834 && S.no_tra === 115);
kiem('áp dòng chi tiết theo tên', S.K.KHAC.rows[1].verified_settlement_vnd === 15 && S.K.KHAC.verified_settlement_vnd === 35);
kiem('giá trúng thầu khoản mục theo phụ lục', S.gtKhoan('XD') === 900 && S.gtKhoan('TB') === 1);
S._thayThieu = ['- Đoạn mới#1']; S._thayDung = { 'Giá trị quyết toán sau thẩm tra: […#1': 1 };
const xml = '<w:document><w:body><w:p><w:r><w:t>Giá trị quyết toán sau thẩm tra: 835 đồng. Nợ phải trả 114 đồng.</w:t></w:r></w:p><w:sectPr/></w:body></w:document>';
let g = H.doiChieuHC(xml, S, cu, k);
kiem('còn số hệ thống cũ (nợ phải trả)', g.some(function (x) { return /Nợ phải trả: báo cáo còn số 114/.test(x); }));
kiem('không báo nhầm số còn đúng', !g.some(function (x) { return /sau thẩm tra theo phụ lục/.test(x); }));
kiem('đoạn thiếu trong phụ lục', g.some(function (x) { return /1 đoạn của mẫu báo cáo không có/.test(x); }));
kiem('đoạn thừa trong phụ lục (ô trống không tính)', g.some(function (x) { return /1 đoạn trong sheet Thong_Tin_Chung không còn chỗ.*Đoạn thừa/.test(x); }));
kiem('phụ lục khớp thì không ghi chú tự khớp', !g.some(function (x) { return /chưa khớp/.test(x); }));
S = mk(); k = H.docPhuLucHC(dung({ noCache: true, no2: 25 })); cu = H.apPhuLucHC(S, k); S._thayThieu = []; S._thayDung = {};
g = H.doiChieuHC(xml, S, cu, k);
kiem('phụ lục tự khớp: công nợ', g.some(function (x) { return /nợ phải trả − nợ phải thu \(125/.test(x); }));
S = mk(); k = H.docPhuLucHC(dung({ tsTong: 900 })); cu = H.apPhuLucHC(S, k); S._thayThieu = []; S._thayDung = {};
g = H.doiChieuHC('<w:p><w:r><w:t>không có số</w:t></w:r></w:p>', S, cu, k);
kiem('số sau thẩm tra của phụ lục không có trong báo cáo', g.some(function (x) { return /Giá trị quyết toán sau thẩm tra theo phụ lục hoàn chỉnh \(835/.test(x); }));
kiem('phụ lục tự khớp: tài sản', g.some(function (x) { return /phân bổ tài sản 900/.test(x); }));
const x2 = H.themGhiChuHC(xml, ['a < b']);
kiem('ghi chú cuối văn bản, trước sectPr, thoát ký tự', x2.indexOf('ĐỐI CHIẾU SỐ LIỆU') > 0 && x2.indexOf('ĐỐI CHIẾU') < x2.indexOf('<w:sectPr') && x2.indexOf('a &lt; b') > 0);
kiem('không ghi chú thì giữ nguyên', H.themGhiChuHC(xml, []) === xml);
console.log(loi ? 'thu_wfc2: ' + loi + ' ca SAI' : 'thu_wfc2: đủ ca đúng');
if (loi) process.exit(1);
