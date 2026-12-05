// Thử các Code node dùng thư viện ngoài (image ttqt-n8n, docker/Dockerfile) trên dữ liệu tự dựng:
// SW-File Doi_Xls → Mau_Bang: file .xls cho cùng kết quả như .xlsx; WF-C Giai_Nen_Mau, Nen_File: nội dung giữ nguyên từng byte.
// Cần: npm ci (thư viện cùng phiên bản với image).
const fs = require('fs'), path = require('path');
const XLSX = require('xlsx'), PizZip = require('pizzip');
const GOC = path.join(__dirname, '..');
const doc = function (p) { return fs.readFileSync(path.join(GOC, p), 'utf8'); };
const AF = Object.getPrototypeOf(async function () {}).constructor;
const helpers = { getBinaryDataBuffer: async function (i) { return this._items[i].binary.data.buf; }, prepareBinaryData: async function (b, n, m) { return { buf: b, fileName: n, mimeType: m }; } };
const chay = async function (file, items, map) {
  const h = Object.assign({}, helpers, { _items: items });
  h.getBinaryDataBuffer = helpers.getBinaryDataBuffer.bind(h);
  const $ = function (n) { const a = ((map || {})[n] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; } }; };
  return new AF('$', '$input', 'require', doc(file)).call({ helpers: h }, $, { all: function () { return items; }, first: function () { return items[0]; } }, require);
};
const ham = function (file, cut, ret) { const s = doc(file); return new Function('require', s.slice(0, s.indexOf(cut)) + ';return ' + ret)(require); };
const bin = function (buf, ten) { return { json: { ten_file: ten }, binary: { data: { buf: buf, fileName: ten, mimeType: 'x' } } }; };
const giong = function (a, b) { return a.length === b.length && a.every(function (f, i) { return f.name === b[i].name && Buffer.compare(f.data, b[i].data) === 0; }); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };

(async function () {
  // 1. Doi_Xls → Mau_Bang: workbook kiểu Mẫu số 03/QTDA, lưu .xlsx và .xls
  const ws = XLSX.utils.aoa_to_sheet([
    ['Mẫu số 03/QTDA'], ['VỐN ĐẦU TƯ ĐÃ THANH TOÁN'], [],
    ['STT', 'Nguồn vốn', 'Kế hoạch vốn', 'Đã thanh toán'], [1, 2, 3, 4],
    ['I', 'Ngân sách tỉnh', 15000000000, 13478699594], ['', 'Tổng cộng', 15000000000, 13478699594]]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Bìa hồ sơ']]), 'Bia'); XLSX.utils.book_append_sheet(wb, ws, 'M03');
  const xlsx = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }), xls = XLSX.write(wb, { type: 'buffer', bookType: 'biff8' });
  const cfg = { Gop_Config: [{ dossier_id: 'TEST-THU', ten_file: 'Mau 03.xls' }] };
  const d1 = await chay('nodes/SW-File/Doi_Xls.js', [bin(xls, 'Mau 03.xls')]);
  kiem(d1[0].json._doi_tu_xls === true && /\.xlsx$/.test(d1[0].binary.data.fileName), 'Doi_Xls chuyển .xls sang .xlsx');
  const d2 = await chay('nodes/SW-File/Doi_Xls.js', [bin(xlsx, 'Mau 03.xlsx')]);
  kiem(d2[0].binary.data.buf === xlsx, 'Doi_Xls để nguyên file .xlsx');
  const m1 = await chay('nodes/SW-File/Mau_Bang.js', d1, cfg), m2 = await chay('nodes/SW-File/Mau_Bang.js', d2, cfg);
  kiem(!m1[0].json.loi && JSON.stringify(m1[0].json.ma_tran) === JSON.stringify(m2[0].json.ma_tran) && JSON.stringify(m1[0].json.mau_qtda) === JSON.stringify(m2[0].json.mau_qtda), 'Mau_Bang đọc .xls (qua Doi_Xls) giống .xlsx');
  kiem((m1[0].json.danh_sach_mau || []).indexOf('03') >= 0, 'Mau_Bang nhận ra Mẫu 03 trong file .xls');

  // 1b. Mau_Bang: sheet khối lượng > 30 MB chưa nén bị bỏ qua, không treo bộ chạy
  const lon = []; for (let i = 0; i < 120000; i++) lon.push([i, 'Hạng mục khối lượng ' + i, i * 1234567, i * 89, 'ghi chú ' + i, i * 4567, i * 891011, i * 3, i * 5, i * 7, i * 11, i * 13]);
  const wbL = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wbL, XLSX.utils.aoa_to_sheet(lon), 'KL');
  const t0 = Date.now(), mL = await chay('nodes/SW-File/Mau_Bang.js', [bin(XLSX.write(wbL, { type: 'buffer', bookType: 'xlsx', compression: true }), 'KL.xlsx')], cfg);
  kiem(/Sheet qua lon/.test(mL[0].json.loi || '') && Date.now() - t0 < 5000, 'Mau_Bang bỏ qua sheet khối lượng quá lớn');

  // 2. Giai_Nen_Mau → Soan_File đọc được; Nen_File giữ nội dung, nhỏ hơn, báo lỗi file hỏng
  const S = ham('nodes/WF-C/Soan_File.js', '\nfunction num(', '{unzip:unzip,zipStore:zipStore}');
  const z = new PizZip();
  z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  z.file('word/document.xml', '<w:document><w:body>' + '<w:p><w:r><w:t>Báo cáo thẩm tra quyết toán</w:t></w:r></w:p>'.repeat(300) + '</w:body></w:document>');
  const mau = z.generate({ type: 'nodebuffer', compression: 'DEFLATE' });
  const g = await chay('nodes/WF-C/Giai_Nen_Mau.js', [bin(mau, 'mau.docx')]);
  const sau = S.unzip(g[0].binary.data.buf);
  kiem(giong(sau, S.unzip(mau)) && g[0].binary.data.buf.length > mau.length, 'Giai_Nen_Mau: nội dung giữ nguyên, đóng gói không nén');
  const vao = S.zipStore(sau);
  const n = await chay('nodes/WF-C/Nen_File.js', [bin(vao, 'a.docx'), bin(Buffer.from('khong phai zip'), 'hong.docx')]);
  kiem(giong(S.unzip(n[0].binary.data.buf), sau) && n[0].binary.data.buf.length < vao.length / 3, 'Nen_File: nội dung giữ nguyên, file nhỏ hơn');
  kiem(/Nen_File: khong nen duoc hong\.docx/.test(n[1].json.canh_bao || '') && n[1].binary.data.buf.toString() === 'khong phai zip', 'Nen_File: file hỏng giữ nguyên, có cảnh báo');

  console.log('Thử node dùng thư viện: ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
