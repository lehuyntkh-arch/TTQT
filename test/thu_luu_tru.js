// Thử WF-LT phần code (kế hoạch luu_tru_du_lieu): Doi_Chieu so bản hệ thống tạo với bản chuyên viên chốt (.xlsx theo ô, .docx theo đoạn);
// tìm bản hệ thống tạo, chọn bản chốt theo dấu hồ sơ, lập file đối chiếu, chọn thư mục, kiểm đủ file, lọc file Ho_So cần xóa.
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
// Chạy node có đọc node khác: m = { 'Tên node': [json, …] } (json có _bin thì thành binary)
const chayN = async function (ten, m, items, run) {
  const bo = function (a) { return (a || []).map(function (x) { return x && x._bin ? { json: x.json || {}, binary: x._bin } : (x && x.json ? x : { json: x }); }); };
  const nut = function (n) { if (!(n in m)) throw new Error('chưa chạy ' + n); const a = bo(m[n]); return { first: function () { return a[0]; }, all: function () { return a; } }; };
  const it = bo(items || []);
  const h = { getBinaryDataBuffer: async function (i) { return it[i].binary.data.buf; }, prepareBinaryData: async function (b, ten2) { return { buf: b, fileName: ten2 }; } };
  return new AF('$', '$input', 'require', '$runIndex', fs.readFileSync(path.join(GOC, 'nodes/WF-LT', ten + '.js'), 'utf8'))
    .call({ helpers: h }, nut, { all: function () { return it; }, first: function () { return it[0]; } }, require, run || 0);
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

  // ---- Tìm bản hệ thống tạo (thư mục xuất) ----
  const K = { dossier_id: 'TEST-LT', xuat: 'XUAT', ho_so: 'HOSO', hoan_chinh: 'HC', luu_tru_cfg: '', pl_id: '', bc_id: '', qd_id: '' };
  const tc = (await chayN('Lap_Tim_Chot', { Kiem_Xac_Nhan: [K] }, [
    { id: 'p1', name: 'PhuLuc_TEST-LT_20261201-0900.xlsx', createdTime: '2026-12-01T02:00:00Z' },
    { id: 'p2', name: 'PhuLuc_TEST-LT_20261205-0900.xlsx', createdTime: '2026-12-05T02:00:00Z' },
    { id: 'p3', name: 'PhuLuc_TEST-LT-2_20261209-0900.xlsx', createdTime: '2026-12-09T02:00:00Z' },
    { id: 'b1', name: 'BaoCao_ToThamTra_TEST-LT_20261206-0900.docx', createdTime: '2026-12-06T02:00:00Z' },
    { id: 'b2', name: 'BaoCao_Phong_NoiBo_TEST-LT_20261207-0900.docx', createdTime: '2026-12-07T02:00:00Z' },
    { id: 'q1', name: 'DuThao_QD_UBND_TEST-LT_20261208-0900.docx', createdTime: '2026-12-08T02:00:00Z' }]))[0].json;
  kiem(tc.he_thong.PL.id === 'p2' && tc.he_thong.BC.id === 'b1' && tc.he_thong.QD.id === 'q1', 'Bản hệ thống tạo: bản cuối mỗi loại đúng mã hồ sơ (không lấy mã hồ sơ khác có cùng tiền tố, không lấy báo cáo nội bộ phòng)');
  kiem(tc.moc_bc === '2026-12-06T02:00:00Z' && /modifiedTime > '2026-12-06T02:00:00Z'/.test(tc.q) && /modifiedTime > '2026-12-05T02:00:00Z'/.test(tc.q), 'Mốc: bản chốt phải sửa sau lần xuất (docx theo mốc sớm hơn của báo cáo/quyết định)');
  // ---- Chọn ứng viên ----
  const uv = (await chayN('Chon_Ung_Vien', { Kiem_Xac_Nhan: [Object.assign({}, K, { qd_id: 'QDLINK' })], Lap_Tim_Chot: [tc] }, [
    { id: 'x1', name: 'a.xlsx', modifiedTime: '2026-12-10T00:00:00Z', parents: ['F1'] },
    { id: 'x0', name: 'cu.xlsx', modifiedTime: '2026-12-04T00:00:00Z', parents: ['F1'] },
    { id: 'x2', name: 'trong_xuat.docx', modifiedTime: '2026-12-10T00:00:00Z', parents: ['XUAT'] },
    { id: 'd1', name: 'bc.docx', modifiedTime: '2026-12-10T00:00:00Z', parents: ['F1'] }])).map(function (x) { return x.json; });
  kiem(uv.filter(function (x) { return x.vai === 'he_thong'; }).length === 3 && uv.some(function (x) { return x.id === 'QDLINK' && x.chi_dinh && x.loai === 'QD'; }), 'Ứng viên: kèm 3 bản hệ thống tạo và file quyết định chuyên viên chỉ định');
  kiem(uv.some(function (x) { return x.id === 'x1' && x.loai === 'PL'; }) && !uv.some(function (x) { return x.id === 'x0' || x.id === 'x2'; }) && uv.some(function (x) { return x.id === 'd1' && x.loai === 'DOCX'; }), 'Ứng viên: bỏ file sửa trước mốc và file trong thư mục xuất');
  // ---- Chọn bản chốt theo dấu hồ sơ ----
  const dau = function (buf, ma) { const z = new PizZip(buf); z.file('docProps/custom.xml', '<Properties><property name="TTQT_ma_ho_so" pid="2"><vt:lpwstr>' + ma + '</vt:lpwstr></property></Properties>'); return z.generate({ type: 'nodebuffer' }); };
  const B = function (buf) { return { data: { buf: buf } }; };
  const tcb = { he_thong: {}, moc_pl: '2026-12-05T00:00:00Z', moc_bc: '2026-12-06T00:00:00Z', moc_qd: '2026-12-08T00:00:00Z' };
  const nen = [
    { json: { id: 'p2', name: 'PL_ht.xlsx', loai: 'PL', vai: 'he_thong' }, _bin: B(pl0) },
    { json: { id: 'b1', name: 'BC_ht.docx', loai: 'BC', vai: 'he_thong' }, _bin: B(bc0) },
    { json: { id: 'q1', name: 'QD_ht.docx', loai: 'QD', vai: 'he_thong' }, _bin: B(qd) },
    { json: { id: 'x1', name: 'PL chot.xlsx', loai: 'PL', vai: 'ung_vien', modifiedTime: '2026-12-10T00:00:00Z', parents: ['HC1'] }, _bin: B(dau(pl1, 'TEST-LT')) },
    { json: { id: 'x9', name: 'PL khac.xlsx', loai: 'PL', vai: 'ung_vien', modifiedTime: '2026-12-11T00:00:00Z', parents: ['HC9'] }, _bin: B(dau(pl1, 'TEST-KHAC')) },
    { json: { id: 'd1', name: 'BC chot.docx', loai: 'DOCX', vai: 'ung_vien', modifiedTime: '2026-12-09T00:00:00Z', parents: ['HC1'] }, _bin: B(dau(bc1, 'TEST-LT')) },
    { json: { id: 'd2', name: 'QD chot.docx', loai: 'DOCX', vai: 'ung_vien', modifiedTime: '2026-12-12T00:00:00Z', parents: ['HC1'] }, _bin: B(qd) },
    { json: { id: 'd3', name: 'QD noi khac.docx', loai: 'DOCX', vai: 'ung_vien', modifiedTime: '2026-12-13T00:00:00Z', parents: ['KHAC'] }, _bin: B(qd) }];
  const cb = (await chayN('Chon_Ban_Chot', { Kiem_Xac_Nhan: [K], Lap_Tim_Chot: [tcb] }, nen)).map(function (x) { return x.json; });
  const hc = function (l) { return cb.filter(function (x) { return x.loai === l && x.vai === 'hoan_chinh'; })[0] || {}; };
  kiem(cb.length === 6 && hc('PL').id === 'x1' && hc('BC').id === 'd1', 'Bản chốt: phụ lục, báo cáo mang dấu đúng mã hồ sơ (bỏ file dấu hồ sơ khác dù mới hơn)');
  kiem(hc('QD').id === 'd2', 'Bản chốt quyết định: .docx không dấu, cùng thư mục báo cáo đã chọn (bỏ file ở thư mục khác)');
  const cb2 = (await chayN('Chon_Ban_Chot', { Kiem_Xac_Nhan: [K], Lap_Tim_Chot: [tcb] }, nen.slice(0, 6)))[0].json;
  kiem(cb2.thieu === true && /quyết định chuyên viên chốt/.test(cb2.ly_do) && /Không lưu trữ, không xóa gì/.test(cb2.ly_do), 'Thiếu bản quyết định chốt: dừng, không xóa gì');
  // ---- File đối chiếu ----
  const lf = (await chayN('Lap_File_Luu', {
    Kiem_Xac_Nhan: [K], Doi_Chieu: ra.map(function (x) { return x.json; }), Chon_Ban_Chot: cb,
    Doc_TTDA_Tho: [{ dossier_id: 'TEST-LT', key: 'ten_du_an', value: 'Đường giao thông xã A/' }, { dossier_id: 'TEST-LT', key: 'ten_du_an__2', value: 'B' }, { dossier_id: 'TEST-KHAC', key: 'ten_du_an', value: 'Khác' }],
    Doc_Findings: [{ dossier_id: 'TEST-LT', rule_id: 'R01', status: 'Chấp nhận', y_kien_cv: 'đồng ý' }, { dossier_id: 'TEST-LT', rule_id: 'R02', status: 'Bỏ qua' }, { dossier_id: 'TEST-LT', rule_id: 'R03', status: 'Chấp nhận' }, { dossier_id: 'TEST-KHAC', rule_id: 'R01', y_kien_cv: 'x' }],
    Doc_Review_Flags: [{ dossier_id: 'TEST-LT', loai_co: 'THIEU', mo_ta: 'thiếu' }, { dossier_id: 'TEST-LT', loai_co: 'GHI_CHU', mo_ta: 'ghi chú' }],
    Doc_Loi_Van_Hanh: [{ dossier_id: 'TEST-LT', nguon: 'run_log', thong_diep: 'lỗi' }],
    Doc_Run_Log: [{ dossier_id: 'TEST-LT', trang_thai: 'loi', ghi_chu: 'a' }, { dossier_id: 'TEST-LT', trang_thai: 'xong' }, { dossier_id: 'TEST-KHAC', trang_thai: 'loi' }],
    Doc_Xuat_Tu_Dong: [{}] }, []))[0];
  const XL = require('xlsx'), wb = XL.read(lf.binary.data.buf, { type: 'buffer' });
  kiem(lf.json.ten_thu_muc === 'Đường giao thông xã A B' && lf.json.ten_du_an === 'Đường giao thông xã A/B', 'File đối chiếu: tên dự án ghép mảnh, tên thư mục bỏ ký tự cấm');
  kiem(wb.SheetNames.join() === 'Thong_Tin,Doi_Chieu,Loi_Gap,Phat_Hien' && XL.utils.sheet_to_json(wb.Sheets.Doi_Chieu).length === ra.length, 'File đối chiếu: 4 sheet, đủ dòng Doi_Chieu');
  kiem(lf.json.so_loi_gap === 3 && lf.json.so_phat_hien === 2, 'Loi_Gap, Phat_Hien: chỉ dòng của hồ sơ; bỏ Run_Log xong, cờ GHI_CHU, phát hiện không có ý kiến');
  // ---- Thư mục hồ sơ trong Luu_Tru ----
  const ct = function (ds) { return chayN('Chon_Thu_Muc', { Kiem_Xac_Nhan: [K], Lap_File_Luu: [{ ten_thu_muc: 'Dự án A' }], Chon_Luu_Tru: [{ id: 'LT' }] }, ds).then(function (r) { return r[0].json; }); };
  const c1 = await ct([{}]), c2 = await ct([{ id: 'f1', name: 'Dự án A' }]), c3 = await ct([{ id: 'f1', name: 'Dự án A' }, { id: 'f2', name: 'Dự án A - TEST-LT' }]);
  kiem(c1.tao && c1.ten === 'Dự án A' && c1.luu_tru === 'LT' && c2.tao && c2.ten === 'Dự án A - TEST-LT' && !c3.tao && c3.id === 'f2', 'Thư mục: theo tên dự án; trùng tên thì thêm mã hồ sơ; đã có thư mục kèm mã thì dùng lại');
  // ---- Kiểm đủ file trước khi xóa ----
  const LC = [{ ten_moi: 'PhuLuc_TEST-LT.xlsx', folder: 'F' }, { ten_moi: 'BaoCao_TEST-LT.docx', folder: 'F' }, { ten_moi: 'QuyetDinh_TEST-LT.docx', folder: 'F' }];
  const kl = function (ds, chep) { return chayN('Kiem_Luu', { Kiem_Xac_Nhan: [K], Lap_Chep: LC, Lap_Tai_Len: [{ ten: 'DoiChieu_TEST-LT.xlsx' }], Chep_File: chep, Tai_Len_Doi_Chieu: [{id:'i3'}] }, ds).then(function (r) { return r[0].json; }); };
  const du = ['PhuLuc_TEST-LT.xlsx', 'BaoCao_TEST-LT.docx', 'QuyetDinh_TEST-LT.docx', 'DoiChieu_TEST-LT.xlsx'].map(function (n, i) { return { id: 'i' + i, name: n }; });
  const k1 = await kl(du, du.slice(0,3)), k2 = await kl(du.slice(1), du.slice(0,3));
  kiem(k1.ok === true && k2.ok === false && /PhuLuc_TEST-LT\.xlsx/.test(k2.ly_do), 'Kiểm lưu trữ: đủ 4 file mới cho xóa; thiếu file thì dừng');
  kiem(!(await kl(du, [{id:'khac'},du[1],du[2]])).ok, 'File cũ trùng tên nhưng khác ID phải dừng trước khi dọn');
  // ---- Tên file chép ----
  const lp = (await chayN('Lap_Chep', { Kiem_Xac_Nhan: [K], Chon_Ban_Chot: cb }, [{ id: 'FOLDER' }])).map(function (x) { return x.json; });
  kiem(lp.length === 3 && lp.map(function (x) { return x.ten_moi; }).join() === 'PhuLuc_TEST-LT.xlsx,BaoCao_TEST-LT.docx,QuyetDinh_TEST-LT.docx' && lp.every(function (x) { return x.folder === 'FOLDER'; }), 'Chép: 3 bản chốt, tên thống nhất theo loại và mã hồ sơ');
  // ---- Lọc file Ho_So cần xóa ----
  const TK = { dossier_id: 'TEST-LT', ho_so: 'HOSO', theo_tab: { Index_Manifest: 5 }, giu: ['XUAT', 'HC1', 'LT'], co_manifest: true };
  const lx = (await chayN('Loc_File_Xoa', { Tong_Ket: [TK] }, [{ id: 'a', name: 'Hop dong.pdf' }, { id: 'XUAT', name: 'Xuat' }, { id: 'HC1', name: 'Hoàn chỉnh' }, { id: 'k', name: 'Ket_Qua' }, { id: 'l', name: 'Luu_Tru' }, { id: 'b', name: 'Du toan' }])).map(function (x) { return x.json; });
  kiem(lx.map(function (x) { return x.id; }).join() === 'a,b', 'Xóa Ho_So: giữ thư mục xuất, thư mục bản chốt, Ket_Qua, Luu_Tru');
  const lx2 = (await chayN('Loc_File_Xoa', { Tong_Ket: [Object.assign({}, TK, { co_manifest: false })] }, [{ id: 'a', name: 'x' }]))[0].json;
  kiem(lx2._bo === true && /Index_Manifest/.test(lx2.ly_do), 'Xóa Ho_So: Index_Manifest không có dòng của hồ sơ thì không xóa file');

  console.log('Thử WF-LT (đối chiếu lưu trữ): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
