// Thử SW-KT phần code (luồng xuất 3 bước, bước 3a): Doc_File đọc .xlsx/.docx thành ô/đoạn có mã, Ap_Sua áp chỗ sửa chữ của AI2.
// Bước 3c: Ap_Sua ghi chú (vấn đề AI1 chỉ nêu), không có gì thì giữ nguyên file; chuỗi Doc_AI1 → Doc_AI2 → Sau_Sua → Ket_Thuc với Gemini giả.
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
// Chạy node có $('Tên') theo từng lần chạy (vòng lặp): R[tên] = [kết quả lần 0, lần 1…]; first/all/last(0, r) chọn lần r
const chayVong = async function (ten, items, R) {
  const h = { getBinaryDataBuffer: async function (i) { return items[i].binary.data.buf; }, prepareBinaryData: async function (b, n, m) { return { buf: b, fileName: n, mimeType: m }; } };
  const $ = function (t) {
    const ds = R[t] || [], lay = function (r) { const a = ds[r == null ? ds.length - 1 : r]; if (!a) throw new Error('chưa chạy ' + t + ' lần ' + r); return a; };
    return { isExecuted: ds.length > 0, first: function (b, r) { return lay(r)[0]; }, last: function (b, r) { const a = lay(r); return a[a.length - 1]; }, all: function (b, r) { return lay(r); } };
  };
  const ri = (R[ten] || []).length;
  const out = await new AF('$', '$input', '$runIndex', 'require', fs.readFileSync(path.join(GOC, 'nodes/SW-KT', ten + '.js'), 'utf8'))
    .call({ helpers: h }, $, { all: function () { return items; }, first: function () { return items[0]; } }, ri, require);
  (R[ten] = R[ten] || []).push(out); return out;
};
const gemGia = function (obj, nhanh, vao, ra) { return [{ json: { candidates: [{ content: { parts: [{ text: '```json\n' + JSON.stringify(obj) + '\n```' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: vao, candidatesTokenCount: ra, thoughtsTokenCount: 10 }, _nhanh: nhanh } }]; };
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

  // ---- Ghi chú, không có gì (bước 3c) ----
  const gc = [{ ma: 'PL01!C3', cu: '1234567', noi_dung: 'Số lệch với Mẫu 04', loai: 'so' }, { ma: 'chung', cu: '', noi_dung: 'Thiếu dòng tổng cộng', loai: 'ghi_chu' }];
  const ag = (await chay('Ap_Sua', [bin(x0, 'PL.xlsx', { vong: 1, sua: [], ghi_chu: gc })]))[0], eg = new ExcelJS.Workbook(); await eg.xlsx.load(ag.binary.data.buf);
  const sg = eg.getWorksheet('AI_Sua');
  kiem(ag.json.so_ghi_chu === 2 && ag.json.da_ghi && ag.json.so_da_sua === 0 && sg && sg.rowCount === 3 && sg.getCell('G2').value === 'Ghi chú về số, chuyên viên xem' && sg.getCell('F3').value === 'Thiếu dòng tổng cộng' && kiemGoi(new PizZip(ag.binary.data.buf)).length === 0, 'Ap_Sua Excel: chỉ có ghi chú thì vẫn ghi sheet AI_Sua (Ghi chú…, chuyên viên xem)');
  const agw = (await chay('Ap_Sua', [bin(w0, 'BC.docx', { vong: 1, ghi_chu: gc })]))[0], xgw = new PizZip(agw.binary.data.buf).file('word/document.xml').asText();
  kiem(agw.json.da_ghi && /Vòng 1, chung \(Ghi chú, chuyên viên xem\): «»\. Nội dung: Thiếu dòng tổng cộng/.test(xgw) && kiemW(xgw).length === 0, 'Ap_Sua Word: ghi chú vào danh sách cuối văn bản (Nội dung: …)');
  const it0 = bin(x0, 'PL.xlsx', { vong: 1 }), a0 = (await chay('Ap_Sua', [it0]))[0];
  kiem(a0.binary === it0.binary && a0.json.da_ghi === false && a0.json.so_ghi_chu === 0, 'Ap_Sua: không có đề xuất, không có ghi chú thì giữ nguyên file (da_ghi false)');
  // Chặn AI nhầm ô (19/12/2026): đoạn sai không có trong ô; thay quá nửa nội dung; sửa chính tả ngắn vẫn được
  const an = (await chay('Ap_Sua', [bin(x0, 'PL.xlsx', { vong: 1, sua: [
    { ma: 'PL01!B3', cu: 'Chi phí xây dựng', moi: 'Chi phí xây dựng công trình', sai: 'Sở Nông nghiệp', ly_do: 'nhầm ô' },
    { ma: 'PL01!B5', cu: 'Nội dung cũ', moi: 'Sở Tài nguyên và Môi trường', ly_do: 'thay hết' },
    { ma: 'PL01!B6', cu: 'Chi phí xây dựng', moi: 'Chi phí xây lắp', sai: 'dựng', ly_do: 'thuật ngữ' }] })]))[0];
  const tn = {}; an.json.tu_choi.forEach(function (s) { tn[s.ma] = s.ly_do_tu_choi; });
  kiem(an.json.so_da_sua === 1 && an.json.da_sua[0].ma === 'PL01!B6' && /không có trong ô\/đoạn này \(AI có thể nhầm ô\)/.test(tn['PL01!B3']) && /^thay quá nửa nội dung \(chỉ giữ \d+%\)/.test(tn['PL01!B5']), 'Ap_Sua: từ chối khi đoạn sai không có trong ô, khi thay quá nửa nội dung; sửa một phần vẫn áp');

  // ---- Chuỗi AI (Gemini giả): Doc_AI1 → Doc_AI2 → Ap_Sua → Sau_Sua → Ket_Thuc ----
  const R = { Chuan_Bi: [[{ json: { dossier_id: 'TEST-X', file_id: 'f1', loai: 'PL', model: 'models/m', khung_trang_thai: 'co_san' } }]] };
  const vao1 = [bin(x0, 'PL.xlsx', { vong: 1 })];
  const df1 = await chayVong('Doc_File', vao1, R);
  R.Lap_AI1 = [[{ json: { vong: 1, loai: 'PL', kieu: 'xlsx', model: 'models/m' } }]]; R.Kiem_Free_AI1 = [[{ json: { _free_loi: '' } }]];
  const v1 = (await chayVong('Doc_AI1', gemGia({ dat: false, nhan_xet: 'x', van_de: [
    { ma: 'PL01!B3', loai: 'chu', sai: 'xây dựng', mo_ta: 'Thiếu chữ công trình', de_xuat: 'thêm' }, { ma: 'PL01!B5', loai: 'chu', sai: 'CŨ', mo_ta: 'Văn phong' },
    { ma: 'PL01!C3', loai: 'chu', mo_ta: 'Ô số' }, { ma: 'PL01!Z99', loai: 'chu', mo_ta: 'Không có ô' }, { ma: '', loai: 'ghi_chu', mo_ta: 'Thiếu dòng tổng' },
    { ma: 'PL01!B6', loai: 'chu', sai: 'Sở Nông nghiệp', mo_ta: 'Tên cơ quan' }, { ma: 'PL01!B6', loai: 'chu', mo_ta: 'Không chép đoạn sai' }] }, 'mien_phi', 1000, 200), R))[0].json;
  kiem(v1.van_de_chu.map(function (x) { return x.ma; }).join() === 'PL01!B3,PL01!B5' && v1.van_de_chu[0].cu === 'Chi phí xây dựng' && v1.ghi_chu.map(function (g) { return g.loai + ':' + g.ma; }).join() === 'so:PL01!C3,ghi_chu:PL01!Z99 (không có trong file),ghi_chu:chung,ghi_chu:PL01!B6,ghi_chu:PL01!B6' && v1.can_sua && !v1.dat && v1.tk.vao === 1000 && v1.tk.ra === 210 && v1.tk.khoa === 'mien_phi', 'Doc_AI1: vấn đề chữ trên ô khóa thành ghi chú số, mã lạ thành ghi chú, token');
  kiem(/^AI có thể nhầm ô \(không thấy «Sở Nông nghiệp» trong ô này\): Tên cơ quan/.test(v1.ghi_chu[3].noi_dung) && /^AI có thể nhầm ô: Không chép/.test(v1.ghi_chu[4].noi_dung), 'Doc_AI1: vấn đề chữ thiếu đoạn sai hoặc đoạn sai không có trong ô thành ghi chú "AI có thể nhầm ô"');
  R.Kiem_Free_AI2 = [[{ json: { _free_loi: 'het han muc' } }]];
  const v2 = (await chayVong('Doc_AI2', gemGia({ sua: [{ ma: 'PL01!B3', cu: 'Chi phí xây dựng', moi: 'Chi phí xây dựng công trình', ly_do: 'thêm' }] }, 'tra_phi', 500, 100), R))[0];
  kiem(v2.json.sua.length === 1 && v2.json.ghi_chu.length === 6 && /^AI chưa sửa được: Văn phong/.test(v2.json.ghi_chu[5].noi_dung) && v2.json.sua[0].sai === 'xây dựng' && v2.binary === df1[0].binary && v2.json.tk2.khoa === 'tra_phi' && v2.json.tk2.free_loi === 'het han muc', 'Doc_AI2: đề xuất sửa, vấn đề chữ không có đề xuất thành ghi chú, giữ file của vòng');
  const ap1 = await chayVong('Ap_Sua', [v2], R), ss1 = (await chayVong('Sau_Sua', ap1, R))[0];
  kiem(ap1[0].json.so_da_sua === 1 && ap1[0].json.so_ghi_chu === 6 && ss1.json.con_vong === true, 'Sau_Sua: vòng 1 có sửa, chưa đạt thì chạy vòng 2');
  const df2 = await chayVong('Doc_File', [ss1], R);
  R.Lap_AI1.push([{ json: { vong: 2, loai: 'PL', kieu: 'xlsx', model: 'models/m' } }]);
  const w2 = (await chayVong('Doc_AI1', gemGia({ dat: true, van_de: [{ ma: '', loai: 'ghi_chu', mo_ta: 'Thiếu dòng tổng' }, { ma: 'PL01!C3', loai: 'so', mo_ta: 'Ô số mới' }] }, 'mien_phi', 1200, 50), R))[0];
  kiem(w2.json.dat && !w2.json.can_sua && w2.json.ghi_chu.length === 1 && w2.json.ghi_chu[0].ma === 'PL01!C3' && df2[0].json.o.find(function (e) { return e.ma === 'PL01!B3'; }).chu === 'Chi phí xây dựng công trình', 'Doc_AI1 vòng 2: đọc file đã sửa, bỏ ghi chú trùng vòng trước');
  const ap2 = await chayVong('Ap_Sua', [w2], R), ss2 = await chayVong('Sau_Sua', ap2, R);
  const kt = (await chayVong('Ket_Thuc', ss2, R))[0];
  kiem(ss2[0].json.con_vong === false && kt.json.so_vong === 2 && kt.json.dat && kt.json.so_da_sua === 1 && kt.json.so_ghi_chu === 7 && kt.json.token_vao === 2700 && kt.json.token_ra === 380 && kt.json.co_doi && kt.binary === ap2[0].binary && kt.json.log.length === 4 && kt.json.log[2].node === 'Gemini_AI2' && /khoa mien phi: het han muc/.test(kt.json.log[2].ghi_chu), 'Ket_Thuc: gom 2 vòng (token, sửa, ghi chú), mỗi lần gọi Gemini một dòng Run_Log, file vòng cuối');
  const eA = new ExcelJS.Workbook(); await eA.xlsx.load(kt.binary.data.buf);
  kiem(eA.getWorksheet('AI_Sua').rowCount === 9 && eA.getWorksheet('AI_Sua').getCell('B9').value === 2 && kiemGoi(new PizZip(kt.binary.data.buf)).length === 0, 'Chuỗi AI: sheet AI_Sua ghi đủ 2 vòng, gói hợp lệ');
  const kq = (await chayVong('Ket_Qua', [kt], R))[0].json;
  kiem(kq.trang_thai === 'xong' && !kq.log && /2 vòng, đạt/.test(kq.tom_tat), 'Ket_Qua: trả tóm tắt, bỏ dòng Run_Log');
  if (process.env.LUU_SW_KT) { fs.writeFileSync(path.join(process.env.LUU_SW_KT, 'pl_vong2.xlsx'), a2.binary.data.buf); fs.writeFileSync(path.join(process.env.LUU_SW_KT, 'bc_vong2.docx'), aw2.binary.data.buf); }
  console.log('Thử SW-KT (đọc file, áp sửa): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI  ' + (e.stack || e)); process.exit(1); });
