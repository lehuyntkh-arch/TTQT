// Thử phần đọc phụ lục hoàn chỉnh của WF-C (che_do bao_cao, WF-C2, luồng xuất 3 bước): docPhuLucHC, apPhuLucHC, doiChieuHC, themGhiChuHC;
// và phần quyết định theo báo cáo hoàn chỉnh (che_do quyet_dinh, WF-C3): docBaoCaoHC, apBaoCaoHC, doiChieuQD, ganDauWord
// trong nodes/WF-C/Soan_File.js. Dữ liệu tự dựng (không lấy số của hồ sơ nào): file .xlsx viết tay, có chữ dạng &#NNNN;,
// công thức không lưu kết quả (file sửa bằng công cụ không tính lại), sheet QĐ-… cùng loại đứng trước sheet BC-….
const fs = require('fs'), path = require('path'), PizZip = require('pizzip');
const src = fs.readFileSync(path.join(__dirname, '..', 'nodes', 'WF-C', 'Soan_File.js'), 'utf8');
const H = new Function(src.slice(0, src.indexOf('// ---- Chạy ----')) + '\nreturn { docPhuLucHC: docPhuLucHC, apPhuLucHC: apPhuLucHC, doiChieuHC: doiChieuHC, themGhiChuHC: themGhiChuHC, fmt: fmt, ganDauWord: ganDauWord, docBaoCaoHC: docBaoCaoHC, apBaoCaoHC: apBaoCaoHC, doiChieuQD: doiChieuQD };')();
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
kiem('sheet QĐ- công nợ đọc riêng (cho WF-C3)', k.qd && k.qd.no && k.qd.no.tra === 999 && k.qd.no.sheet === 'QĐ-Công nợ' && k.qd.tsSheet === undefined);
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
// 3. WF-C3 (che_do quyet_dinh): đọc báo cáo hoàn chỉnh, áp số (báo cáo thắng phụ lục), đối chiếu với sheet QĐ-…, dấu Word
const P = function (t) { return '<w:p><w:r><w:t xml:space="preserve">' + t + '</w:t></w:r></w:p>'; };
const PR = function (a) { return '<w:p><w:r><w:t>' + a[0] + '</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">' + a[1] + '</w:t></w:r></w:p>'; };
const TB = function (rows) { return '<w:tbl><w:tblPr/>' + rows.map(function (r) { return '<w:tr>' + r.map(function (c) { return '<w:tc><w:tcPr/>' + P(c) + '</w:tc>'; }).join('') + '</w:tr>'; }).join('') + '</w:tbl>'; };
function bcDocx(opt) {
  opt = opt || {};
  const z = new PizZip();
  const body = TB([['SỞ TÀI CHÍNH', 'CỘNG HÒA'], [opt.so === false ? 'Số:      /BC-STC' : 'Số: 12/BC-STC', 'Khánh Hòa, ngày 5 tháng 3 năm 2026']]) +
    P('Báo cáo kết quả thẩm tra quyết toán dự án hoàn thành') +
    TB([['Nguồn vốn', 'Được duyệt', 'Sau thẩm tra'], ['Ngân sách tỉnh', '2.000.000', '1.835.000'], ['Tổng cộng', '2.000.000', '1.835.000']]) +
    TB([['Nội dung', 'Báo cáo kiểm toán', 'Chênh lệch'], ['Chi phí xây dựng', '9.999.999', '0']]) +
    TB([['STT', 'Khoản mục chi phí', 'Tổng mức đầu tư', 'Giá trị sau thẩm tra'], ['1', 'Chi phí xây dựng', '3.000.000', '1.700.000']]) +
    TB([['STT', 'Khoản mục chi phí', 'Dự toán', 'Giá trị quyết toán của CĐT', 'Giá trị thẩm tra', 'Chênh lệch'], ['1', 'Chi phí xây dựng', '2.000.000', '1.800.000', '1.800.000', '-'], ['2', 'Chi phí khác', '100.000', '40.000', '35.000', '(5.000)'], ['', 'Tổng cộng', '2.100.000', '1.840.000', '1.835.000', '(5.000)']]) +
    P('- Chi phí đầu tư không tính vào giá trị tài sản: 0 đồng') + PR(['4. Giá trị tài sản hình thành qua đầu tư: ', '1.835.000 đồng']) +
    P('+ Tổng nợ phải trả: ' + (opt.noTra || '120.000') + ' đồng') + P('+ Tổng nợ phải thu: Không') +
    P('- Vật tư, thiết bị tồn đọng: Không có.') + P('Tài sản bàn giao cho Đơn vị A quản lý, sử dụng.') +
    P('Kính trình lãnh đạo Sở phê duyệt quyết toán dự án với giá trị quyết toán là ' + (opt.kinhTrinh || '1.835.000') + ' đồng.');
  z.file('word/document.xml', '<w:document xmlns:w="w"><w:body>' + body + '<w:sectPr/></w:body></w:document>');
  if (opt.dau !== false) z.file('docProps/custom.xml', '<Properties xmlns:vt="vt"><property fmtid="{x}" pid="2" name="TTQT_ma_ho_so"><vt:lpwstr>' + (opt.dau || 'TEST-Y') + '</vt:lpwstr></property></Properties>');
  return z.generate({ type: 'nodebuffer', compression: 'STORE' });
}
let b = H.docBaoCaoHC(bcDocx());
kiem('BC: dấu, số, ngày', b.dau === 'TEST-Y' && b.so === '12/BC-STC' && b.ngay === '05/03/2026');
kiem('BC: lời văn (đoạn nhiều run)', b.tien.ckt === 0 && b.tien.ts === 1835000 && b.tien.no_tra === 120000 && b.tien.no_thu === 0 && b.tien.kinh_trinh === 1835000);
kiem('BC: vật tư, đơn vị tiếp nhận', b.vatTu === 'Không có' && b.dv === 'Đơn vị A');
kiem('BC: bảng nguồn vốn', b.nv.length === 2 && b.nv[0].nhan === 'Ngân sách tỉnh' && b.nv[0].TT === 1835000 && b.tien.tong_nv === 1835000);
kiem('BC: bỏ bảng kiểm toán, bảng theo dự toán thắng bảng theo tổng mức', b.khoan.XD.TT === 1800000 && b.khoan.XD.DT === 2000000 && b.khoan.XD.coDT);
kiem('BC: khoản mục khác, tổng dự toán', b.khoan.KHAC.TT === 35000 && b.tien.tong_cp === 1835000 && b.tien.tong_dt === 2100000);
kiem('BC: số chưa điền thì để trống', H.docBaoCaoHC(bcDocx({ so: false, dau: false })).so === '' && H.docBaoCaoHC(bcDocx({ dau: false })).dau === '');
const mkQ = function () {
  return { K: { XD: { rows: [], verified_settlement_vnd: 1800000, approved_budget_vnd: 1 }, KHAC: { rows: [], verified_settlement_vnd: 40000 } }, tTT: 1840000, tTMDT: 2100000, ckt: 0, ts: null, no_tra: 120000, no_thu: 0, da: {}, vatTuChu: function () { return 'x'; } };
};
S = mkQ(); let ap = H.apBaoCaoHC(S, b);
kiem('áp BC: tổng, khoản mục, dự toán', S.tTT === 1835000 && S.K.KHAC.verified_settlement_vnd === 35000 && S.K.XD.approved_budget_vnd === 2000000);
kiem('áp BC: ghi chỗ lệch phụ lục', ap.lech.some(function (x) { return /sau thẩm tra: báo cáo hoàn chỉnh 1\.835\.000 đồng, phụ lục hoàn chỉnh 1\.840\.000/.test(x); }) && ap.lech.some(function (x) { return /Chi phí khác: báo cáo hoàn chỉnh 35\.000/.test(x); }) && !ap.lech.some(function (x) { return /Chi phí xây dựng/.test(x); }));
kiem('áp BC: lời văn, số/ngày báo cáo', S.ts === 1835000 && S.vatTuChu() === 'Không có' && S.da.don_vi_tiep_nhan === 'Đơn vị A' && S._bcHC.so === '12/BC-STC' && ap.thieu.length === 0);
b = H.docBaoCaoHC(bcDocx({ kinhTrinh: '1.836.000' })); S = mkQ(); ap = H.apBaoCaoHC(S, b);
kiem('áp BC: kính trình khác tổng', ap.lech.some(function (x) { return /tự lệch: giá trị kính trình phê duyệt 1\.836\.000/.test(x); }));
b = H.docBaoCaoHC(bcDocx()); b.tien.no_tra = undefined; S = mkQ(); ap = H.apBaoCaoHC(S, b);
kiem('áp BC: không đọc được thì giữ số phụ lục, ghi thiếu', S.no_tra === 120000 && ap.thieu.indexOf('Nợ phải trả') >= 0);
b = H.docBaoCaoHC(bcDocx()); S = mkQ(); ap = H.apBaoCaoHC(S, b);
const qx = '<w:document><w:body>' + P('Giá trị quyết toán được phê duyệt: 1.835.000 đồng; tài sản 1.835.000 đồng; nợ phải trả 120.000 đồng.') + '<w:sectPr/></w:body></w:document>';
g = H.doiChieuQD(qx, S, b, { qd: { no: { tra: 125000, thu: 0, sheet: 'QĐ-Công nợ' }, tsTong: 1835000, tsSheet: 'QĐ-Tài sản' } }, ap);
kiem('đối chiếu QĐ: sheet QĐ- công nợ lệch báo cáo', g.some(function (x) { return /Sheet QĐ-Công nợ \(kèm quyết định\) ghi nợ phải trả 125\.000 đồng, báo cáo hoàn chỉnh 120\.000/.test(x); }));
kiem('đối chiếu QĐ: nguồn vốn đã có trong QĐ thì không ghi', g.some(function (x) { return /Nguồn vốn "Ngân sách tỉnh"/.test(x); }) === false);
kiem('đối chiếu QĐ: không báo nhầm tài sản, tổng', !g.some(function (x) { return /tài sản 1\.835\.000|được phê duyệt theo/.test(x); }));
g = H.doiChieuQD('<w:p><w:r><w:t>không có số</w:t></w:r></w:p>', S, b, {}, ap);
kiem('đối chiếu QĐ: số then chốt thiếu trong QĐ, thiếu sheet QĐ-', g.some(function (x) { return /Nợ phải trả theo báo cáo hoàn chỉnh \(120\.000/.test(x); }) && g.some(function (x) { return /không có sheet QĐ-… công nợ/.test(x); }) && g.some(function (x) { return /không có sheet QĐ-… phân bổ tài sản/.test(x); }));
kiem('đối chiếu QĐ: nguồn vốn không có trong QĐ', g.some(function (x) { return /Nguồn vốn "Ngân sách tỉnh": báo cáo hoàn chỉnh 1\.835\.000/.test(x); }));
// dấu Word: thêm mới (rels, Content_Types) và thay dấu cũ, giữ thuộc tính khác
const fx = function (n, x) { return { name: n, data: Buffer.from(x, 'utf8') }; };
let fs1 = [fx('[Content_Types].xml', '<Types></Types>'), fx('_rels/.rels', '<Relationships><Relationship Id="rId3" Type="t" Target="word/document.xml"/></Relationships>'), fx('word/document.xml', '<w:document/>')];
H.ganDauWord(fs1, 'TEST-Z');
const lay = function (fs, n) { return fs.filter(function (f) { return f.name === n; })[0].data.toString('utf8'); };
kiem('dấu Word: custom.xml, rels rId4, Content_Types', /name="TTQT_ma_ho_so"><vt:lpwstr>TEST-Z</.test(lay(fs1, 'docProps/custom.xml')) && /Id="rId4"[^>]*custom-properties"[^>]*Target="docProps\/custom.xml"/.test(lay(fs1, '_rels/.rels')) && /PartName="\/docProps\/custom.xml"/.test(lay(fs1, '[Content_Types].xml')));
H.ganDauWord(fs1, 'TEST-W');
kiem('dấu Word: gắn lại không nhân đôi', (lay(fs1, '_rels/.rels').match(/custom-properties/g) || []).length === 1 && (lay(fs1, '[Content_Types].xml').match(/custom.xml/g) || []).length === 1 && (lay(fs1, 'docProps/custom.xml').match(/TTQT_ma_ho_so/g) || []).length === 1 && /TEST-W/.test(lay(fs1, 'docProps/custom.xml')));
fs1 = [fx('[Content_Types].xml', '<Types><Override PartName="/docProps/custom.xml" ContentType="c"/></Types>'), fx('_rels/.rels', '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>'),
  fx('docProps/custom.xml', '<Properties xmlns="p" xmlns:vt="vt"><property fmtid="{f}" pid="5" name="Khac"><vt:lpwstr>giu</vt:lpwstr></property></Properties>')];
H.ganDauWord(fs1, 'TEST-Z');
kiem('dấu Word: giữ thuộc tính khác, pid tiếp theo', /name="Khac"><vt:lpwstr>giu/.test(lay(fs1, 'docProps/custom.xml')) && /pid="6" name="TTQT_ma_ho_so"/.test(lay(fs1, 'docProps/custom.xml')) && fs1.length === 3);
const zz = new PizZip(bcDocx({ dau: false })), arr = Object.keys(zz.files).map(function (n) { return fx(n, zz.file(n).asText()); }).concat([fx('_rels/.rels', '<Relationships></Relationships>'), fx('[Content_Types].xml', '<Types></Types>')]);
H.ganDauWord(arr, 'TEST-V'); const z2 = new PizZip(); arr.forEach(function (f) { z2.file(f.name, f.data); });
kiem('dấu Word đọc lại được bằng docBaoCaoHC', H.docBaoCaoHC(z2.generate({ type: 'nodebuffer', compression: 'STORE' })).dau === 'TEST-V');
console.log(loi ? 'thu_wfc2: ' + loi + ' ca SAI' : 'thu_wfc2: đủ ca đúng');
if (loi) process.exit(1);
