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
  kiem(!m1[0].json.loi && JSON.stringify(m1[0].json.sheets) === JSON.stringify(m2[0].json.sheets) && JSON.stringify(m1[0].json.mau_qtda) === JSON.stringify(m2[0].json.mau_qtda), 'Mau_Bang đọc .xls (qua Doi_Xls) giống .xlsx');
  kiem((m1[0].json.danh_sach_mau || []).indexOf('03') >= 0, 'Mau_Bang nhận ra Mẫu 03 trong file .xls');

  // 1b. Mau_Bang: sheet khối lượng > 30 MB chưa nén bị bỏ qua, không treo bộ chạy
  const lon = []; for (let i = 0; i < 120000; i++) lon.push([i, 'Hạng mục khối lượng ' + i, i * 1234567, i * 89, 'ghi chú ' + i, i * 4567, i * 891011, i * 3, i * 5, i * 7, i * 11, i * 13]);
  const wbL = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wbL, XLSX.utils.aoa_to_sheet(lon), 'KL');
  const bufL = XLSX.write(wbL, { type: 'buffer', bookType: 'xlsx', compression: true });
  const t0 = Date.now(), mL = await chay('nodes/SW-File/Mau_Bang.js', [bin(bufL, 'KL.xlsx')], cfg);
  const dL = await chay('nodes/SW-File/Doi_Xls.js', [bin(bufL, 'KL.xlsx')]);
  kiem(dL[0].json._sheet_lon_mb > 30 && !dL[0].binary, 'Doi_Xls: sheet > 30 MB chưa nén chuyển sang nhánh Google Sheets tạm');
  kiem(/Sheet qua lon/.test(mL[0].json.loi || '') && (console.log('   ' + (Date.now() - t0) + ' ms'), Date.now() - t0 < 5000), 'Mau_Bang bỏ qua sheet khối lượng quá lớn');

  // 1c. Phân loại sheet (Gemini giả lập) -> Chon_Sheet -> Ap_Ban_Do_Cot -> Gan_KL_Excel -> Chuan_Hoa
  // Mẫu 04 chung vào Raw; Mẫu 04 trống bỏ; sheet ẩn bỏ khi có sheet hiện cùng loại; bảng giá HĐ thành data.kl_ds
  const m04 = function (tieuDe, dong) { return XLSX.utils.aoa_to_sheet([['Mẫu số 04/QTDA'], [tieuDe], ['STT', 'Nội dung', 'TMĐT', 'Dự toán', 'Đề nghị QT', 'Nguyên nhân'], [1, 2, 3, 4, 5, 6]].concat(dong)); };
  const wbC = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wbC, m04('CHI PHÍ ĐẦU TƯ ĐỀ NGHỊ QUYẾT TOÁN', [['I', 'Chi phí xây dựng', 1000000000, 900000000, 880000000, ''], ['II', 'Chi phí QLDA', 50000000, 50000000, 40000000, ''], ['', 'Tổng số', 1050000000, 950000000, 920000000, '']]), 'M04');
  XLSX.utils.book_append_sheet(wbC, m04('CHI PHÍ GÓI THẦU SỐ 02', [['1', 'Chi phí xây dựng gói 02', 300000000, 300000000, 290000000, ''], ['', 'Tổng số', 300000000, 300000000, 290000000, '']]), 'M04 goi 02');
  XLSX.utils.book_append_sheet(wbC, m04('CHI PHÍ ĐẦU TƯ', [['I', 'Chi phí xây dựng', null, null, null, ''], ['', 'Tổng số', 0, 0, 0, '']]), 'Ms4');
  XLSX.utils.book_append_sheet(wbC, XLSX.utils.aoa_to_sheet([['PHỤ LỤC 01: BẢNG GIÁ HỢP ĐỒNG'], ['STT', 'Nội dung', 'ĐVT', 'KL', 'Đơn giá', 'Thành tiền'], ['1', 'KHỐI NHÀ A'], ['1.1', 'Bê tông móng', 'm3', 10.5, 2000000, 21000000], ['1.2', 'Cốt thép', 'tấn', 2, 25000000, 50000000], ['', 'Tổng cộng', '', '', '', 71000000], ['ĐẠI DIỆN CHỦ ĐẦU TƯ']]), 'GiaHD');
  XLSX.utils.book_append_sheet(wbC, XLSX.utils.aoa_to_sheet([['BẢNG GIÁ CŨ'], ['STT', 'Nội dung', 'ĐVT', 'KL', 'Đơn giá', 'Thành tiền'], ['1', 'Bê tông móng', 'm3', 9, 2000000, 18000000]]), 'GiaHD cu');
  wbC.Workbook = { Sheets: [{}, {}, {}, {}, { Hidden: 1 }] };
  const cfgC = { Gop_Config: [{ dossier_id: 'TEST-THU', ten_file: 'QT.xlsx', file_id: 'abcdefXYZ123' }] };
  const mC = (await chay('nodes/SW-File/Mau_Bang.js', [bin(XLSX.write(wbC, { type: 'buffer', bookType: 'xlsx' }), 'QT.xlsx')], cfgC))[0].json;
  kiem(!mC.loi && mC.sheets.length === 5 && mC.sheets[4].an === true && /=== SHEET GiaHD cu === \[AN\]/.test(mC.sample_text), 'Mau_Bang tóm tắt mọi sheet, đánh dấu sheet ẩn');
  // 1d. Ô bị che dưới vùng gộp (Mẫu 02: cột "Số, ngày" gộp C:D, ô D còn ngày cũ không hiển thị) không được đọc
  const s02 = XLSX.utils.aoa_to_sheet([['Mẫu số: 02/QTDA'], ['DANH MỤC VĂN BẢN'], ['Stt', 'Tên văn bản', 'Số, ngày, tháng, năm ban hành', '', 'Cơ quan ban hành', 'Ghi chú'], ['I', 'Các văn bản pháp lý'],
    [1, 'Quyết định phê duyệt kế hoạch lựa chọn nhà thầu', '12A/QĐ-ABC ngày 18/7/2024', '07/11/2023', 'Cơ quan A'], [2, 'Quyết định phê duyệt dự án', '30/QĐ-UBND', '10/02/2025', 'UBND tỉnh']]);
  s02['!merges'] = [{ s: { r: 2, c: 2 }, e: { r: 2, c: 3 } }, { s: { r: 4, c: 2 }, e: { r: 4, c: 3 } }];
  const wb02 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb02, s02, '02');
  const m02 = (((await chay('nodes/SW-File/Mau_Bang.js', [bin(XLSX.write(wb02, { type: 'buffer', bookType: 'xlsx' }), 'BM.xlsx')], cfg))[0].json.mau_qtda || {}).m02 || {}).phap_ly || [];
  kiem(m02.length === 2 && m02[0].so === '12A/QĐ-ABC' && m02[0].ngay === '2024-07-18' && m02[1].ngay === '2025-02-10', 'Mau_Bang bỏ ô bị che dưới vùng gộp (Mẫu 02 lấy ngày trong ô số hiệu)');
  const kl1 = { stt: 0, ten: 1, don_vi: 2, kl: 3, don_gia: 4, thanh_tien: 5 };
  const gem = { du_an: 'Dự án thử', sheets: [{ ten: 'M04', loai: 'mau04_chung' }, { ten: 'M04 goi 02', loai: 'mau04_goi', goi_thau: 'Gói 02' }, { ten: 'Ms4', loai: 'mau04_chung' }, { ten: 'GiaHD', loai: 'bang_gia_hd', so_hop_dong: '06/HĐXL', dong_du_lieu_dau: 2, cot: kl1 }, { ten: 'GiaHD cu', loai: 'bang_gia_hd', dong_du_lieu_dau: 2, cot: kl1 }] };
  const mapC = Object.assign({ Mau_Bang: [mC] }, cfgC);
  const cs = (await chay('nodes/SW-File/Chon_Sheet.js', [{ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(gem) }] } }] } }], mapC))[0].json;
  mapC.Chon_Sheet = [cs];
  const ap = (await chay('nodes/SW-File/Ap_Ban_Do_Cot.js', [{ json: cs }], mapC))[0].json;
  const gk = (await chay('nodes/SW-File/Gan_KL_Excel.js', [{ json: ap }], mapC))[0].json;
  const ch = await chay('nodes/SW-File/Chuan_Hoa.js', [{ json: gk }], mapC);
  const raw = ch.filter(function (i) { return i.json._dich === 'raw_chi_phi'; });
  kiem(cs.ten_sheet === 'M04' && raw.length === 3 && raw[2].json.cdt_settlement_vnd === 920000000, 'Chon_Sheet: Mẫu 04 chung vào Raw_Chi_Phi_CDT');
  const pls = {}; cs.phan_loai_sheet.forEach(function (x) { pls[x.ten] = x; });
  kiem(pls.Ms4.loai === 'mau_trong' && pls['M04 goi 02'].dung === false && ch.some(function (i) { return i.json.loai_co === 'MAU04_RIENG_GOI'; }), 'Chon_Sheet: Mẫu 04 trống bỏ, Mẫu 04 riêng gói chỉ gắn cờ');
  const k0 = (gk.data.kl_ds || [])[0] || { rows: [] };
  kiem((gk.data.kl_ds || []).length === 1 && k0.loai === 'hop_dong' && k0.tong_bang_vnd === 71000000 && k0.rows.filter(function (r) { return r[12] === 'xl'; }).length === 2 && pls['GiaHD cu'].dung === false, 'Chon_Sheet: bảng giá HĐ thành kl_ds, sheet ẩn cùng loại bỏ');
  // chỉ có Mẫu 04 riêng gói: doc_group CHI_PHI_GOI, không ghi Raw
  const gem2 = { sheets: [{ ten: 'M04', loai: 'rac' }, { ten: 'M04 goi 02', loai: 'mau04_goi' }, { ten: 'Ms4', loai: 'mau_trong' }, { ten: 'GiaHD', loai: 'van_ban' }, { ten: 'GiaHD cu', loai: 'rac' }] };
  const cs2 = (await chay('nodes/SW-File/Chon_Sheet.js', [{ json: { text: JSON.stringify(gem2) } }], mapC))[0].json;
  const map2 = Object.assign({}, mapC, { Chon_Sheet: [cs2] });
  const gk2 = (await chay('nodes/SW-File/Gan_KL_Excel.js', [{ json: (await chay('nodes/SW-File/Ap_Ban_Do_Cot.js', [{ json: cs2 }], map2))[0].json }], map2))[0].json;
  const ch2 = await chay('nodes/SW-File/Chuan_Hoa.js', [{ json: gk2 }], map2);
  kiem(gk2.data.doc_group === 'CHI_PHI_GOI' && gk2.data.rows_goi.length === 2 && !ch2.some(function (i) { return i.json._dich === 'raw_chi_phi'; }), 'Chon_Sheet: chỉ có Mẫu 04 riêng gói thì không ghi Raw');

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
  // Đ13: đếm chỗ trống trong chữ (kể cả bị chia qua nhiều run), cả docx và xlsx
  const z2 = new PizZip();
  z2.file('[Content_Types].xml', '<Types/>');
  z2.file('word/document.xml', '<w:p><w:r><w:t>[CẦN BỔ SUNG: a]</w:t></w:r><w:r><w:t>[ĐIỀN</w:t></w:r><w:r><w:t> TAY]</w:t></w:r><w:r><w:t>[CẦN KIỂM TRA] [CẦN BỔ SUNG: b]</w:t></w:r></w:p>');
  const z3 = new PizZip();
  z3.file('[Content_Types].xml', '<Types/>');
  z3.file('xl/sharedStrings.xml', '<sst><si><t>[ĐIỀN TAY]</t></si><si><t>x</t></si></sst>');
  const n2 = await chay('nodes/WF-C/Nen_File.js', [bin(z2.generate({ type: 'nodebuffer' }), 'b.docx'), bin(z3.generate({ type: 'nodebuffer' }), 'c.xlsx')]);
  const dc2 = n2[0].json.dem_cho || {}, dc3 = n2[1].json.dem_cho || {};
  kiem(dc2.cbs === 2 && dc2.dt === 1 && dc2.ckt === 1 && dc3.cbs === 0 && dc3.dt === 1 && dc3.ckt === 0, 'Nen_File: đếm chỗ trống CBS/DT/CKT trong docx, xlsx');
  kiem(/Nen_File: khong nen duoc hong\.docx/.test(n[1].json.canh_bao || '') && n[1].binary.data.buf.toString() === 'khong phai zip', 'Nen_File: file hỏng giữ nguyên, có cảnh báo');

  // Lọc mảnh Exact_Store trùng (khối <manh-sach>, chép ở 4 node)
  const sM = doc('nodes/WF-0/Doc_Exact_Store.js'); const manhSach = new Function(sM.slice(sM.indexOf('// <manh-sach>'), sM.indexOf('// </manh-sach>')) + ';return manhSach')();
  const ghep = function (a) { return manhSach(a).map(function (x) { return x.payload_json; }).join(''); };
  kiem(ghep([{ chunk_no: 2, checksum: 'h', payload_json: 'b' }, { chunk_no: 1, checksum: 'h', payload_json: 'a' }, { chunk_no: 2, checksum: 'h', payload_json: 'b' }]) === 'ab', 'manhSach: mảnh ghi hai lần chỉ lấy một');
  kiem(ghep([{ chunk_no: 1, checksum: 'cu', payload_json: 'x' }, { chunk_no: 2, checksum: 'cu', payload_json: 'y' }, { chunk_no: 1, checksum: 'moi', payload_json: 'z' }]) === 'z', 'manhSach: hai lượt ghi khác nhau thì lấy lượt cuối');
  kiem(ghep([{ chunk_no: 1, payload_json: 'a' }, { chunk_no: 2, payload_json: 'b' }]) === 'ab', 'manhSach: dòng cũ không có checksum vẫn ghép đủ');

  console.log('Thử node dùng thư viện: ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
