// Thử SW-KT phần code (luồng xuất 3 bước, bước 3a): Doc_File đọc .xlsx/.docx thành ô/đoạn có mã, Ap_Sua áp chỗ sửa chữ của AI2.
// Dữ liệu tự dựng (không lấy số của một hồ sơ). Cần: npm ci (pizzip, exceljs cùng phiên bản với image ttqt-n8n).
const fs = require('fs'), path = require('path');
const PizZip = require('pizzip'), ExcelJS = require('exceljs'), XLSX = require('xlsx');
const { kiemWord, kiemGoi } = require('./kiem_ooxml');
const GOC = path.join(__dirname, '..');
const AF = Object.getPrototypeOf(async function () {}).constructor;
const chay = async function (ten, items) {
  const h = { getBinaryDataBuffer: async function (i) { return items[i].binary.data.buf; }, prepareBinaryData: async function (b, n, m) { return { buf: b, fileName: n, mimeType: m }; } };
  return new AF('$', '$input', 'require', fs.readFileSync(path.join(GOC, 'nodes/SW-KT', ten + '.js'), 'utf8'))
    .call({ helpers: h }, function () { throw new Error('không dùng $()'); }, { all: function () { return items; }, first: function () { return items[0]; } }, require);
};
const bin = function (buf, ten, json) { return { json: Object.assign({ ten_file: ten }, json || {}), binary: { data: { buf: buf, fileName: ten, mimeType: 'x' } } }; };
const theoMa = function (o) { const m = {}; (o || []).forEach(function (e) { m[e.ma] = e; }); return m; };
let loi = 0;
// File thử có khung chữ (đoạn trong đoạn hợp lệ): bỏ thông báo đó của kiemWord
const kiemW = function (x) { return kiemWord(x).filter(function (l) { return !/w:p nằm trong w:p/.test(l); }); };
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };

// File Word tự dựng: đoạn nhiều run (có phần in đậm), đoạn có số, bảng, run có tab, trường tự động, khung chữ
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:v="urn:schemas-microsoft-com:vml"';
const r = function (t, dam) { return '<w:r w:rsidR="00A1">' + (dam ? '<w:rPr><w:b/><w:sz w:val="26"/><w:lang w:val="vi-VN"/></w:rPr>' : '') + '<w:t xml:space="preserve">' + t + '</w:t></w:r>'; };
const p = function (x) { return '<w:p><w:pPr><w:jc w:val="both"/></w:pPr>' + x + '</w:p>'; };
const taoDocx = function () {
  const body = p(r('BÁO CÁO THẨM TRA', true)) +
    p(r('Chủ đầu tư đã ') + r('thực hiện đầy đủ', true) + '<w:proofErr w:type="spellStart"/>' + r(' các thủ tục theo quy định.')) +
    p(r('Giá trị đề nghị quyết toán là 1.234.567 đồng.')) +
    '<w:tbl><w:tblPr/><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid><w:tr><w:tc>' + p(r('Chi phí xây dựng')) + '</w:tc><w:tc>' + p(r('1.234.567')) + '</w:tc></w:tr></w:tbl>' +
    p('<w:r><w:t>Mục</w:t><w:tab/><w:t>một</w:t></w:r>') +
    p('<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>' + r(' trang')) +
    p('<w:r><w:pict><v:shape><v:textbox><w:txbxContent>' + p(r('Chữ trong khung')) + '</w:txbxContent></v:textbox></v:shape></w:pict></w:r>') +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>';
  const z = new PizZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + W + '><w:body>' + body + '</w:body></w:document>');
  return z.generate({ type: 'nodebuffer' });
};
// File Excel tự dựng (ExcelJS, chuỗi dùng chung): ô chữ có định dạng, ô số, công thức, chữ có số, chữ trùng, sheet ẩn
const taoXlsx = async function () {
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('PL01'), an = wb.addWorksheet('An', { state: 'hidden' });
  ws.mergeCells('A1:D1'); ws.getCell('A1').value = 'PHỤ LỤC 01'; ws.getCell('A1').font = { bold: true, size: 14 };
  ws.getCell('B3').value = 'Chi phí xây dựng'; ws.getCell('B3').font = { bold: true, name: 'Times New Roman' }; ws.getCell('B3').border = { top: { style: 'thin' }, bottom: { style: 'thin' } };
  ws.getCell('C3').value = 1234567; ws.getCell('D3').value = { formula: 'C3*2', result: 2469134 };
  ws.getCell('B4').value = 'Giá trị 1.000.000 đồng theo hợp đồng'; ws.getCell('B5').value = 'Nội dung cũ'; ws.getCell('B6').value = 'Chi phí xây dựng';
  ws.getCell('B7').value = '1.234.567'; an.getCell('A1').value = 'Ẩn';
  return Buffer.from(await wb.xlsx.writeBuffer());
};

(async function () {
  // ---- Excel ----
  const x0 = await taoXlsx();
  const d0 = (await chay('Doc_File', [bin(x0, 'PL.xlsx')]))[0].json, o0 = theoMa(d0.o);
  kiem(d0.kieu === 'xlsx' && o0['PL01!B3'] && !o0['PL01!B3'].khoa && o0['PL01!A1'].chu === 'PHỤ LỤC 01', 'Doc_File đọc ô chữ Excel theo mã Sheet!Ô');
  kiem(o0['PL01!C3'].khoa && o0['PL01!D3'].khoa && o0['PL01!D3'].ly_do === 'công thức' && o0['PL01!B7'].khoa, 'Doc_File khóa ô số, ô công thức, ô chữ toàn số');
  kiem(!d0.o.some(function (e) { return /^An!/.test(e.ma); }), 'Doc_File bỏ sheet ẩn');
  const sua1 = [
    { ma: 'PL01!B3', cu: 'Chi phí xây dựng', moi: 'Chi phí xây dựng công trình', ly_do: 'theo hồ sơ mẫu' },
    { ma: 'PL01!B4', cu: 'Giá trị 1.000.000 đồng theo hợp đồng', moi: 'Giá trị 2.000.000 đồng theo hợp đồng', ly_do: 'sửa số' },
    { ma: 'PL01!C3', cu: '1234567', moi: 'một triệu', ly_do: 'x' },
    { ma: 'PL01!D3', cu: '2469134', moi: 'abc', ly_do: 'x' },
    { ma: 'PL01!B5', cu: 'Nội dung khác', moi: 'Nội dung mới', ly_do: 'x' },
    { ma: 'PL01!Z99', cu: 'a', moi: 'b', ly_do: 'x' },
    { ma: 'PL01!B3', cu: 'Chi phí xây dựng', moi: 'Khác', ly_do: 'trùng' }];
  const a1 = (await chay('Ap_Sua', [bin(x0, 'PL.xlsx', { sua: sua1, vong: 1 })]))[0];
  const tc = {}; a1.json.tu_choi.forEach(function (s) { tc[s.ma + (s.moi === 'Khác' ? '#2' : '')] = s.ly_do_tu_choi; });
  kiem(a1.json.so_da_sua === 1 && a1.json.so_tu_choi === 6 && !a1.json.loi && !a1.json.loi_cau_truc.length, 'Ap_Sua Excel: áp 1 chỗ sửa chữ, từ chối 6');
  kiem(/chữ số/.test(tc['PL01!B4']) && /ô số/.test(tc['PL01!C3']) && /công thức/.test(tc['PL01!D3']) && /không khớp/.test(tc['PL01!B5']) && /không có ô/.test(tc['PL01!Z99']) && /trùng mã/.test(tc['PL01!B3#2']), 'Ap_Sua Excel: lý do từ chối (đổi số, ô số, công thức, cũ không khớp, không có ô, trùng mã)');
  const x1 = a1.binary.data.buf, z1 = new PizZip(x1);
  kiem(kiemGoi(z1).length === 0, 'Ap_Sua Excel: gói OOXML hợp lệ (có sheet AI_Sua)');
  const d1 = (await chay('Doc_File', [bin(x1, 'PL.xlsx')]))[0].json, o1 = theoMa(d1.o);
  kiem(o1['PL01!B3'].chu === 'Chi phí xây dựng công trình' && o1['PL01!B6'].chu === 'Chi phí xây dựng' && o1['PL01!B4'].chu === 'Giá trị 1.000.000 đồng theo hợp đồng', 'Ap_Sua Excel: ô sửa đổi chữ, ô cùng chuỗi dùng chung giữ nguyên');
  kiem(!d1.o.some(function (e) { return /^AI_Sua!/.test(e.ma); }) && d1.o.length === d0.o.length, 'Doc_File bỏ sheet AI_Sua');
  const e1 = new ExcelJS.Workbook(); await e1.xlsx.load(x1);
  const b3 = e1.getWorksheet('PL01').getCell('B3'), ai = e1.getWorksheet('AI_Sua');
  kiem(b3.font && b3.font.bold && b3.font.name === 'Times New Roman' && b3.border && b3.border.top && b3.fill && b3.fill.fgColor && b3.fill.fgColor.argb === 'FFFFFF00', 'Ap_Sua Excel: ô sửa tô vàng, giữ phông, viền (ExcelJS mở được)');
  kiem(ai && ai.rowCount === 8 && ai.getCell('G2').value === 'Đã sửa' && /^Không sửa: /.test(ai.getCell('G3').value) && ai.getCell('C2').value === 'PL01!B3', 'Ap_Sua Excel: sheet AI_Sua ghi đủ chỗ đã sửa và bị từ chối');
  kiem(XLSX.read(x1, { type: 'buffer' }).SheetNames.join('|') === 'PL01|An|AI_Sua', 'Ap_Sua Excel: SheetJS đọc được, thứ tự sheet giữ nguyên');
  const sB3 = (z1.file('xl/worksheets/sheet1.xml').asText().match(/<c r="B3"[^>]*\ss="(\d+)"/) || [])[1];
  const a2 = (await chay('Ap_Sua', [bin(x1, 'PL.xlsx', { vong: 2, sua: [
    { ma: 'PL01!B3', cu: 'Chi phí xây dựng công trình', moi: 'Chi phí xây dựng công trình chính', ly_do: 'vòng 2' },
    { ma: 'PL01!B6', cu: 'Chi phí xây dựng', moi: 'Chi phí xây lắp', ly_do: 'vòng 2' }] })]))[0];
  const z2 = new PizZip(a2.binary.data.buf), e2 = new ExcelJS.Workbook(); await e2.xlsx.load(a2.binary.data.buf);
  kiem(a2.json.so_da_sua === 2 && e2.getWorksheet('AI_Sua').rowCount === 10 && e2.getWorksheet('AI_Sua').getCell('A10').value === 9 && e2.getWorksheet('AI_Sua').getCell('B10').value === 2, 'Ap_Sua Excel vòng 2: ghi tiếp sheet AI_Sua (không tạo sheet thứ hai)');
  kiem((z2.file('xl/worksheets/sheet1.xml').asText().match(/<c r="B3"[^>]*\ss="(\d+)"/) || [])[1] === sB3 && kiemGoi(z2).length === 0, 'Ap_Sua Excel vòng 2: ô đã tô vàng giữ kiểu, không sinh thêm kiểu');
  const a3 = (await chay('Ap_Sua', [bin(x0, 'PL.xlsx', { sua: [] })]))[0];
  kiem(a3.json.so_da_sua === 0 && !new PizZip(a3.binary.data.buf).file('xl/worksheets/sheet3.xml'), 'Ap_Sua Excel: không có đề xuất thì không thêm sheet AI_Sua');

  // Workbook khai báo xmlns:r trên từng thẻ sheet, không ở gốc (kiểu file Dung_Phu_Luc ghi): sheet AI_Sua phải tự khai báo
  const zr = new PizZip(x0), NS = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  zr.file('xl/workbook.xml', zr.file('xl/workbook.xml').asText().replace(' ' + NS, '').replace(/<sheet /g, '<sheet ' + NS + ' '));
  const xr = zr.generate({ type: 'nodebuffer' }), ar = (await chay('Ap_Sua', [bin(xr, 'PL.xlsx', { sua: [sua1[0]] })]))[0];
  const wbr = new PizZip(ar.binary.data.buf).file('xl/workbook.xml').asText();
  kiem(ar.json.so_da_sua === 1 && !ar.json.loi_cau_truc.length && /<sheet xmlns:r="[^"]+" name="AI_Sua"[^>]* r:id=/.test(wbr), 'Ap_Sua Excel: thêm sheet AI_Sua đúng không gian tên khi gốc workbook không khai báo r:');
  const zh = new PizZip(x0); zh.file('xl/workbook.xml', zh.file('xl/workbook.xml').asText().replace(' ' + NS, ''));
  const ah = (await chay('Ap_Sua', [bin(zh.generate({ type: 'nodebuffer' }), 'PL.xlsx', { sua: [sua1[0]] })]))[0];
  kiem(ah.json.so_da_sua === 0 && ah.json.loi_cau_truc.some(function (l) { return /tiền tố r chưa khai báo/.test(l); }) && ah.binary.data.buf.length && ah.json.tu_choi.length === 1, 'Ap_Sua: file sau khi sửa sai không gian tên thì giữ file cũ, báo lỗi cấu trúc');

  // ---- Word ----
  const w0 = taoDocx();
  const dw = (await chay('Doc_File', [bin(w0, 'BC.docx')]))[0].json, ow = theoMa(dw.o);
  kiem(dw.kieu === 'docx' && ow.P2.chu === 'Chủ đầu tư đã thực hiện đầy đủ các thủ tục theo quy định.' && !ow.P2.khoa, 'Doc_File đọc đoạn Word theo mã P (nhiều run ghép một đoạn)');
  kiem(ow.P4.bang && ow.P5.khoa && ow.P5.ly_do === 'đoạn số' && ow.P7.khoa && ow.P7.ly_do === 'trường tự động' && ow.P8.khoa && ow.P9.khoa && ow.P9.ly_do === 'khung chữ', 'Doc_File: đoạn trong bảng, đoạn số, trường tự động, khung chữ');
  const sw = [
    { ma: 'P2', cu: 'Chủ đầu tư đã thực hiện đầy đủ các thủ tục theo quy định.', moi: 'Chủ đầu tư đã thực hiện chưa đầy đủ các thủ tục theo quy định.', ly_do: 'theo Findings' },
    { ma: 'P3', cu: 'Giá trị đề nghị quyết toán là 1.234.567 đồng.', moi: 'Giá trị đề nghị quyết toán bằng 1.234.567 đồng.', ly_do: 'văn phong' },
    { ma: 'P4', cu: 'Chi phí xây dựng', moi: 'Chi phí xây dựng 2', ly_do: 'thêm số' },
    { ma: 'P6', cu: 'Mục một', moi: 'Mục hai', ly_do: 'run có tab' },
    { ma: 'P7', cu: '1 trang', moi: '1 trang giấy', ly_do: 'trường' },
    { ma: 'P1', cu: 'BÁO CÁO THẨM TRA', moi: 'BÁO CÁO\nTHẨM TRA', ly_do: 'xuống dòng' }];
  const aw = (await chay('Ap_Sua', [bin(w0, 'BC.docx', { sua: sw, vong: 1 })]))[0];
  const tw = {}; aw.json.tu_choi.forEach(function (s) { tw[s.ma] = s.ly_do_tu_choi; });
  kiem(aw.json.so_da_sua === 2 && aw.json.so_tu_choi === 4 && !aw.json.loi_cau_truc.length, 'Ap_Sua Word: áp 2 chỗ sửa chữ, từ chối 4');
  kiem(/chữ số/.test(tw.P4) && /phức tạp/.test(tw.P6) && /trường/.test(tw.P7) && /thêm đoạn/.test(tw.P1), 'Ap_Sua Word: lý do từ chối (thêm số, run có tab, trường, xuống dòng)');
  const zw = new PizZip(aw.binary.data.buf), xw = zw.file('word/document.xml').asText();
  kiem(kiemW(xw).length === 0 && kiemGoi(zw).length === 0, 'Ap_Sua Word: cấu trúc bảng, gói OOXML hợp lệ');
  const p2 = xw.slice(xw.indexOf('Chủ đầu tư'), xw.indexOf('các thủ tục'));
  kiem(/<w:b\/><w:sz w:val="26"\/><w:highlight w:val="yellow"\/><w:lang w:val="vi-VN"\/><\/w:rPr><w:t xml:space="preserve">chưa <\/w:t>/.test(p2) && /<w:b\/><w:sz w:val="26"\/><w:lang w:val="vi-VN"\/><\/w:rPr><w:t xml:space="preserve">thực hiện <\/w:t>/.test(p2) && /<w:b\/><w:sz w:val="26"\/><w:lang w:val="vi-VN"\/><\/w:rPr><w:t xml:space="preserve">đầy đủ<\/w:t>/.test(p2), 'Ap_Sua Word: chỉ phần chữ mới tô vàng, giữ in đậm, đúng thứ tự thẻ rPr');
  const dw1 = (await chay('Doc_File', [bin(aw.binary.data.buf, 'BC.docx')]))[0].json, ow1 = theoMa(dw1.o);
  kiem(dw1.o.length === dw.o.length && ow1.P3.chu === 'Giá trị đề nghị quyết toán bằng 1.234.567 đồng.' && ow1.P4.chu === 'Chi phí xây dựng', 'Doc_File đọc lại: đúng chữ mới, dừng ở danh sách chỗ AI sửa');
  kiem(xw.indexOf('TTQT_AI_SUA') > 0 && xw.indexOf('TTQT_AI_SUA') < xw.lastIndexOf('<w:sectPr') && (xw.match(/Vòng 1, P/g) || []).length === 6, 'Ap_Sua Word: danh sách chỗ sửa cuối văn bản, trước sectPr');
  const aw2 = (await chay('Ap_Sua', [bin(aw.binary.data.buf, 'BC.docx', { vong: 2, sua: [{ ma: 'P1', cu: 'BÁO CÁO THẨM TRA', moi: 'BÁO CÁO KẾT QUẢ THẨM TRA', ly_do: 'vòng 2' }] })]))[0];
  const xw2 = new PizZip(aw2.binary.data.buf).file('word/document.xml').asText();
  kiem(aw2.json.so_da_sua === 1 && (xw2.match(/TTQT_AI_SUA/g) || []).length === 1 && /Vòng 2, P1 \(Đã sửa\)/.test(xw2) && kiemW(xw2).length === 0, 'Ap_Sua Word vòng 2: ghi tiếp danh sách, một tiêu đề');
  if (process.env.LUU_SW_KT) { fs.writeFileSync(path.join(process.env.LUU_SW_KT, 'pl_vong2.xlsx'), a2.binary.data.buf); fs.writeFileSync(path.join(process.env.LUU_SW_KT, 'bc_vong2.docx'), aw2.binary.data.buf); }
  console.log('Thử SW-KT (đọc file, áp sửa): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI  ' + (e.stack || e)); process.exit(1); });
