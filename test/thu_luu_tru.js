// Thử WF-LT phần code (kế hoạch luu_tru_du_lieu): Doi_Chieu so bản hệ thống tạo với bản chuyên viên chốt (.xlsx theo ô, .docx theo đoạn).
// Dữ liệu tự dựng (không lấy số của một hồ sơ). Cần: npm ci (pizzip, exceljs cùng phiên bản với image ttqt-n8n).
const fs = require('fs'), path = require('path');
const PizZip = require('pizzip'), ExcelJS = require('exceljs');
const GOC = path.join(__dirname, '..');
const AF = Object.getPrototypeOf(async function () {}).constructor;
const chay = async function (ten, items) {
  const h = { getBinaryDataBuffer: async function (i) { return items[i].binary.data.buf; } };
  return new AF('$', '$input', 'require', fs.readFileSync(path.join(GOC, 'nodes/WF-LT', ten + '.js'), 'utf8'))
    .call({ helpers: h }, function () { throw new Error('không dùng $()'); }, { all: function () { return items; } }, require);
};
const tep = function (buf, loai, vai, ten) { const o = { json: { dossier_id: 'TEST-LT', loai: loai, vai: vai, ten: ten } }; if (buf) o.binary = { data: { buf: buf } }; return o; };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const docx = function (doan) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  z.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document ' + W + '><w:body>' + doan.map(function (t) { return '<w:p><w:r><w:t xml:space="preserve">' + t + '</w:t></w:r></w:p>'; }).join('') + '<w:p><w:r><w:t>TTQT_AI_SUA</w:t></w:r></w:p><w:p><w:r><w:t>danh sách AI sửa</w:t></w:r></w:p></w:body></w:document>');
  return z.generate({ type: 'nodebuffer' });
};
const xlsx = async function (o) {
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('PL01');
  Object.keys(o).forEach(function (k) { ws.getCell(k).value = o[k]; });
  wb.addWorksheet('AI_Sua').getCell('A1').value = 'không so';
  return Buffer.from(await wb.xlsx.writeBuffer());
};
const tim = function (ra, loai, kieu) { return ra.map(function (x) { return x.json; }).filter(function (x) { return x.loai === loai && x.kieu === kieu; }); };

(async function () {
  // Excel: đổi số, sửa chữ, thêm ô, bỏ ô; sheet AI_Sua không so
  const pl0 = await xlsx({ A1: 'PHỤ LỤC 01', B3: 'Chi phí xây dựng', C3: 1234567, B4: 'Nội dung cũ', B5: 'Dòng bỏ' });
  const pl1 = await xlsx({ A1: 'PHỤ LỤC 01', B3: 'Chi phí xây dựng công trình', C3: 1234000, B4: 'Nội dung cũ', B6: 'Dòng thêm' });
  // Word: sửa số, sửa chữ, chèn một đoạn giữa (không làm lệch các đoạn sau), xóa một đoạn; danh sách sau TTQT_AI_SUA không so
  const bc0 = docx(['BÁO CÁO THẨM TRA', 'Giá trị đề nghị quyết toán là 1.234.567 đồng.', 'Chủ đầu tư đã thực hiện các thủ tục.', 'Đoạn giữ nguyên một.', 'Đoạn sẽ bị xóa hẳn khỏi báo cáo.', 'Đoạn giữ nguyên hai.']);
  const bc1 = docx(['BÁO CÁO THẨM TRA', 'Giá trị đề nghị quyết toán là 1.234.000 đồng.', 'Chủ đầu tư đã thực hiện đầy đủ các thủ tục.', 'Kiến nghị mới hoàn toàn về công nợ phải thu.', 'Đoạn giữ nguyên một.', 'Đoạn giữ nguyên hai.']);
  const qd = docx(['QUYẾT ĐỊNH', 'Phê duyệt quyết toán.']);
  const ra = await chay('Doi_Chieu', [tep(pl0, 'PL', 'he_thong', 'PL_he_thong.xlsx'), tep(pl1, 'PL', 'hoan_chinh', 'PL_hoan_chinh.xlsx'),
    tep(bc1, 'BC', 'hoan_chinh', 'BC_hc.docx'), tep(bc0, 'BC', 'he_thong', 'BC_ht.docx'), tep(qd, 'QD', 'he_thong', 'QD_ht.docx'), tep(qd, 'QD', 'hoan_chinh', 'QD_hc.docx')]);
  const so = tim(ra, 'PL', 'sửa số'), chu = tim(ra, 'PL', 'sửa chữ');
  kiem(so.length === 1 && so[0].vi_tri === 'PL01!C3' && so[0].ban_he_thong === '1234567' && so[0].ban_chuyen_vien === '1234000', 'Excel: ô đổi số là "sửa số", đúng mã ô');
  kiem(chu.length === 1 && chu[0].vi_tri === 'PL01!B3', 'Excel: ô sửa chữ là "sửa chữ"');
  kiem(tim(ra, 'PL', 'bỏ').length === 1 && tim(ra, 'PL', 'bỏ')[0].vi_tri === 'PL01!B5' && tim(ra, 'PL', 'thêm')[0].vi_tri === 'PL01!B6', 'Excel: ô chỉ ở bản hệ thống là "bỏ", chỉ ở bản chuyên viên là "thêm"');
  kiem(!ra.some(function (x) { return /AI_Sua!/.test(x.json.vi_tri); }) && ra.every(function (x) { return x.json.dossier_id === 'TEST-LT'; }), 'Excel: không so sheet AI_Sua; dòng nào cũng có dossier_id');
  const bso = tim(ra, 'BC', 'sửa số'), bchu = tim(ra, 'BC', 'sửa chữ');
  kiem(bso.length === 1 && /1\.234\.000/.test(bso[0].ban_chuyen_vien) && bso[0].vi_tri === 'P2 / P2', 'Word: đoạn đổi số là "sửa số", ghép đúng đoạn');
  kiem(bchu.length === 1 && /đầy đủ/.test(bchu[0].ban_chuyen_vien), 'Word: đoạn sửa chữ là "sửa chữ"');
  kiem(tim(ra, 'BC', 'thêm').length === 1 && /Kiến nghị mới/.test(tim(ra, 'BC', 'thêm')[0].ban_chuyen_vien) && tim(ra, 'BC', 'bỏ').length === 1 && /bị xóa/.test(tim(ra, 'BC', 'bỏ')[0].ban_he_thong), 'Word: đoạn chèn là "thêm", đoạn xóa là "bỏ" (không ghép nhầm thành sửa)');
  kiem(ra.filter(function (x) { return x.json.loai === 'BC'; }).length === 4, 'Word: chèn đoạn giữa không làm lệch các đoạn sau; danh sách sau TTQT_AI_SUA không so');
  kiem(tim(ra, 'QD', 'không đổi').length === 1 && ra.filter(function (x) { return x.json.loai === 'QD'; }).length === 1, 'Hai bản giống nhau: một dòng "không đổi"');
  kiem(ra[0].json.loai === 'PL' && ra[ra.length - 1].json.loai === 'QD', 'Thứ tự dòng: PL, BC, QD');
  // Thiếu bản hoàn chỉnh, file hỏng
  const r2 = await chay('Doi_Chieu', [tep(pl0, 'PL', 'he_thong', 'a.xlsx'), tep(bc0, 'BC', 'he_thong', 'b.docx'), tep(Buffer.from('khong phai zip'), 'BC', 'hoan_chinh', 'c.docx')]);
  kiem(r2.length === 2 && r2[0].json.kieu === 'thiếu file' && /hoan chinh/.test(r2[0].json.ghi_chu) && r2[1].json.kieu === 'lỗi đọc', 'Thiếu bản hoàn chỉnh: "thiếu file"; file hỏng: "lỗi đọc"');

  console.log('Thử WF-LT (đối chiếu lưu trữ): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
