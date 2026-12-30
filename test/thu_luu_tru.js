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
  kiem(wb.SheetNames.join() === 'Thong_Tin,Doi_Chieu,Loi_Gap,Phat_Hien,Truy_Vet' && XL.utils.sheet_to_json(wb.Sheets.Doi_Chieu).length === ra.length, 'File đối chiếu: 5 sheet, đủ dòng Doi_Chieu');
  // C1: chèn giữa bảng, đánh lại STT và sửa một số tiền sau dòng chèn.
  const oCu = await xlsx({B1:'Xây', C1:'Nội dung ghi chú trước đây'});
  const oMoi = await xlsx({B1:'Xây', D1:'Diễn giải bổ sung'});
  const doiO = await chay('Doi_Chieu', [tep(oCu,'PL','he_thong','a'), tep(oMoi,'PL','hoan_chinh','b')]);
  kiem(doiO.length === 2 && tim(doiO,'PL','bỏ')[0]?.vi_tri === 'PL01!C1' &&
    tim(doiO,'PL','thêm')[0]?.vi_tri === 'PL01!D1', 'Thêm/bỏ ô diễn giải trong dòng khớp theo nhãn');
  const bang = async function (chen) {
    const book = new ExcelJS.Workbook(), pl = book.addWorksheet('Bang');
    const ten = ['Một','Hai','Ba','Bốn','Năm','Sáu','Bảy','Tám','Chín','Mười'];
    ten.forEach((t, i) => {
      if (chen && i === 4) pl.addRow([5, 'Khoản mới', 99]);
      pl.addRow([pl.rowCount + 1, 'Khoản ' + t, chen && i === 7 ? 80 : i]);
    });
    const info = book.addWorksheet('Thong_Tin_Chung');
    for (const key of chen ? ['b','a'] : ['a','b']) info.addRow([info.rowCount + 1, key, null, null, chen && key === 'a' ? 8 : 7]);
    const ai = book.addWorksheet('AI_Sua');
    ai.addRow(['STT','Vòng','Ô/đoạn','Cũ','Mới','Lý do','Kết quả']);
    ai.addRow([1, 2, 'Bang!C8', '6', '7', 'lần hai', 'Đã sửa']);
    ai.addRow([2, 1, 'Bang!C8', '5', '6', 'lần đầu', 'Đã sửa']);
    return Buffer.from(await book.xlsx.writeBuffer());
  };
  const truoc = await bang(false), sau = await bang(true);
  const word = docx(['Đầu', 'Giá trị là 7 đồng', 'Cuối', 'TTQT_AI_SUA: danh sách',
    'Vòng 2, P2 (Đã sửa): «Giá trị là 6 đồng» → «Giá trị là 7 đồng». Lý do: sửa',
    'Vòng 1, P2 (Đã sửa): «Giá trị là 5 đồng» → «Giá trị là 6 đồng». Lý do: sửa']);
  const doiC1 = await chay('Doi_Chieu', [
    tep(truoc,'PL','he_thong','PL_20261205-0900.xlsx'), tep(sau,'PL','hoan_chinh','pl.xlsx'),
    tep(word,'BC','he_thong','bc.docx'), tep(docx(['Đầu','Mới chèn','Giá trị là 8 đồng','Cuối']),'BC','hoan_chinh','chot.docx'),
    tep(qd,'QD','he_thong','qd.docx'), tep(Buffer.from('%PDF-1.7'),'QD','hoan_chinh','chot.docx')]);
  const plMoi = doiC1.map(x => x.json).filter(x => x.loai === 'PL');
  const nguoc = await chay('Doi_Chieu',[tep(sau,'PL','he_thong','a'),tep(truoc,'PL','hoan_chinh','b')]);
  kiem(plMoi.length === 3 && tim(doiC1,'PL','thêm (dòng)').length === 1 && nguoc.length === 3 &&
    tim(nguoc,'PL','bỏ (dòng)').length === 1, 'Chèn/bỏ giữa 10 dòng, không báo nhảy STT');
  kiem(plMoi.some(r => r.vi_tri === 'Thong_Tin_Chung!E1 / E2' && r.nguon_sai === 'wf_c'), 'Khớp khóa B khi đảo dòng');
  kiem(plMoi.some(r => r.vi_tri === 'Bang!C8 / C9' && r.nguon_sai === 'sw_kt_sua_lo' && r.ban_goc_wfc === '5'),
    'Excel lấy bản gốc vòng nhỏ nhất ở ô bị dịch');
  const suaBC = tim(doiC1,'BC','sửa số')[0];
  kiem(suaBC?.vi_tri === 'P2 / P3' && suaBC.nguon_sai === 'sw_kt_sua_lo' && suaBC.ban_goc_wfc === 'Giá trị là 5 đồng',
    'Word qua hai vòng và chèn đoạn, tra P2 bên trái');
  const wordChiSuaSo = docx(['Đầu', 'Chủ đầu tư nộp 100 đồng', 'Cuối', 'TTQT_AI_SUA',
    'Vòng 1, P2 (Đã sửa): «chủ đầu tư nộp 100 đồng» → «Chủ đầu tư nộp 100 đồng». Lý do: viết hoa']);
  const chiSuaSo = await chay('Doi_Chieu', [tep(wordChiSuaSo,'BC','he_thong','a.docx'), tep(docx(['Đầu', 'Chủ đầu tư nộp 200 đồng', 'Cuối']),'BC','hoan_chinh','b.docx')]);
  kiem(chiSuaSo.length === 1 && chiSuaSo[0].json.kieu === 'sửa số' && chiSuaSo[0].json.nguon_sai === 'wf_c',
    'SW-KT chỉ sửa chữ, chuyên viên chỉ đổi số: không đổ oan sw_kt_sua_lo');
  kiem(doiC1.filter(x => x.json._ai_sua).length === 3 && plMoi[0]._ai_sua.length === 2, 'Chỉ item đầu mỗi loại mang lịch sử');
  kiem(tim(doiC1,'QD','pdf_da_ky')[0]?.nguon_sai === 'pdf_da_ky', 'Nhận diện chữ ký %PDF-');
  const khung = ['[CẦN BỔ SUNG: tên]', '[ĐIỀN TAY]', '[CẦN KIỂM TRA]', 'Số: .../QĐ-A', 'ngày ... tháng ... năm 202...'];
  const dien = await chay('Doi_Chieu',[tep(docx(khung),'BC','he_thong','a'),tep(docx(['Tên', 'Đã nhập', 'Đã kiểm', 'Số: 1/QĐ-A', 'ngày 1 tháng 2 năm 2026']),'BC','hoan_chinh','b')]);
  kiem(dien.length === 5 && dien.every(x => x.json.kieu === 'dien_cho_trong' && x.json.nguon_sai === 'dien_cho_trong'), 'Điền đủ ba dạng ngoặc và hai khung số/ngày');
  const pb = 'x'.repeat(29999) + ' y';
  const luu = await chayN('Lap_File_Luu', {
    Kiem_Xac_Nhan: [K], Doi_Chieu: doiC1, Chon_Ban_Chot: [{loai:'PL', vai:'he_thong', ten:'PL_20261205-0900.xlsx'}],
    Doc_TTDA_Tho: [{...K,key:'phan_bo_json',value:pb.slice(0,30000)}, {...K,key:'phan_bo_json__2',value:'y'}],
    Doc_Locked_Numbers: [{...K,key:'a',value_vnd:0,source_refs:'ref'}, {dossier_id:'TEST-KHAC',key:'b'}],
    Doc_Raw_Chi_Phi_CDT: Array.from({length:301}, (_,i) => ({...K,code:i,name:'Chi',approved_budget_vnd:i}))
  });
  const sheets = XL.read(luu[0].binary.data.buf, {type:'buffer'}).Sheets;
  const tv = XL.utils.sheet_to_json(sheets.Truy_Vet, {header:1});
  const phan = key => tv.filter(r => r[0] === key);
  kiem(sheets.Doi_Chieu.I1.v === 'Nguồn sai' && sheets.Doi_Chieu.J1.v === 'Bản gốc trước AI sửa' &&
    phan('META').length === 9 && phan('META').some(r => r[2] === 'PL:20261205-0900') &&
    phan('META').some(r => r[1] === 'bo3_key') && phan('META').some(r => r[1] === 'trang_thai_hoc') &&
    phan('META').some(r => r[1] === 'tong_so_o_so' && +r[2] > 0) &&
    phan('AI_SUA').length === 4 && phan('AI_SUA').some(r => r[1] === 'BC|P2|v1'), '10 cột và truy vết META (kèm bo3_key, trang_thai_hoc, tong_so_o_so), AI_SUA');
  kiem(phan('LOCKED').length === 1 && phan('LOCKED')[0][2] === '0 | ref' && phan('RAW_CP').length === 300 &&
    JSON.parse(phan('RAW_CP')[0][2]).dt === 0 && phan('PHAN_BO').length === 2 && phan('PHAN_BO').map(r => r[2]).join('') === pb,
    'Truy vết lọc hồ sơ, giữ số 0, giới hạn 300 dòng và ghép lại PHAN_BO');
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

  // ---- B5: đồng bộ bo3_key và Nhat_Ky_Hoc với WF-Hoc_Tu_Dong ----
  const cbCoBo3 = [
    { dossier_id: 'TEST-LT', loai: 'PL', vai: 'he_thong', id: 'htPL', ten: 'PL_20261205-0900.xlsx', modifiedTime: '2026-12-05T09:00:00Z' },
    { dossier_id: 'TEST-LT', loai: 'PL', vai: 'hoan_chinh', id: 'hcPL', ten: 'PL_chot.xlsx', modifiedTime: '2026-12-29T08:00:00Z' },
    { dossier_id: 'TEST-LT', loai: 'BC', vai: 'he_thong', id: 'htBC', ten: 'BC_20261205-0905.docx', modifiedTime: '2026-12-05T09:05:00Z' },
    { dossier_id: 'TEST-LT', loai: 'BC', vai: 'hoan_chinh', id: 'hcBC', ten: 'BC_chot.docx', modifiedTime: '2026-12-29T08:05:00Z' },
    { dossier_id: 'TEST-LT', loai: 'QD', vai: 'he_thong', id: 'htQD', ten: 'QD_20261205-0910.docx', modifiedTime: '2026-12-05T09:10:00Z' },
    { dossier_id: 'TEST-LT', loai: 'QD', vai: 'hoan_chinh', id: 'hcQD', ten: 'QD_chot.docx', modifiedTime: '2026-12-29T08:10:00Z' },
  ];
  const bo3Chuan = 'TEST-LT|hcPL@2026-12-29T08:00:00Z|hcBC@2026-12-29T08:05:00Z|hcQD@2026-12-29T08:10:00Z';
  const chayLap = (logs) => chayN('Lap_File_Luu', {
    Kiem_Xac_Nhan: [K], Doc_TTDA_Tho: [{ dossier_id: 'TEST-LT', key: 'ten_du_an', value: 'Dự án B5' }],
    Doi_Chieu: [{ loai: 'PL', kieu: 'sửa số', vi_tri: 'A1', ban_he_thong: '1', ban_chuyen_vien: '2' }],
    Chon_Ban_Chot: cbCoBo3, Doc_Loi_Van_Hanh: [], Doc_Run_Log: logs,
    Doc_Review_Flags: [], Doc_Xuat_Tu_Dong: [], Doc_Findings: [], Doc_Locked_Numbers: [], Doc_Raw_Chi_Phi_CDT: [],
  }, [{}]).then(r => r[0].json);

  // 1. Đã học đúng phiên bản -> tái sử dụng & ghi Nhat_Ky_Hoc với ma_luu idempotent
  const lfDaHoc = await chayLap([{ dossier_id: 'TEST-LT', workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'da_hoc', thoi_diem: '2026-12-29T09:00:00Z', ghi_chu: 'bo3 ' + bo3Chuan + ' | exec=e1' }]);
  kiem(lfDaHoc.bo3_key === bo3Chuan && lfDaHoc.trang_thai_hoc === 'da_hoc_khop_phien_ban' && lfDaHoc.tai_su_dung_hoc === true, 'B5: khớp đúng bo3_key đã da_hoc -> tái sử dụng');
  const xLan = { ma_luu: 'TEST-LT#1', dossier_id: 'TEST-LT', lan: 1, ngay_luu: '2026-12-29T10:00:00Z' };
  const nk1 = (await chayN('Dong_Bo_Nhat_Ky_Hoc', { Lap_File_Luu: [lfDaHoc], Xac_Nhan_Lan: [xLan] }, [{}]))[0].json;
  const nkRetry = (await chayN('Dong_Bo_Nhat_Ky_Hoc', { Lap_File_Luu: [lfDaHoc], Xac_Nhan_Lan: [xLan] }, [{}]))[0].json;
  kiem(nk1.ghi_nhat_ky === true && nk1.ma_luu === 'TEST-LT#1' && nk1.trang_thai_hoc === 'da_hoc' && nk1.ma_viec === 'WF-Hoc_Tu_Dong' && nkRetry.ma_luu === nk1.ma_luu, 'B5: Dong_Bo_Nhat_Ky_Hoc ghi đúng 11 cột, retry giữ nguyên ma_luu');

  // 2. Đang học / Lỗi học / Đổi 1 file (khác phiên bản) -> không ghi da_hoc giả vào Nhat_Ky_Hoc
  const lfDangHoc = await chayLap([{ dossier_id: 'TEST-LT', workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'dang_hoc', thoi_diem: '2026-12-29T09:05:00Z', ghi_chu: 'bo3 ' + bo3Chuan }]);
  const nkDang = (await chayN('Dong_Bo_Nhat_Ky_Hoc', { Lap_File_Luu: [lfDangHoc], Xac_Nhan_Lan: [xLan] }, [{}]))[0].json;
  kiem(lfDangHoc.trang_thai_hoc === 'dang_hoc' && !lfDangHoc.tai_su_dung_hoc && nkDang.ghi_nhat_ky === false, 'B5: đang học -> không ghi da_hoc giả vào Nhat_Ky_Hoc');

  const lfLoiHoc = await chayLap([{ dossier_id: 'TEST-LT', workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'loi_hoc', thoi_diem: '2026-12-29T09:10:00Z', ghi_chu: 'bo3 ' + bo3Chuan }]);
  const nkLoi = (await chayN('Dong_Bo_Nhat_Ky_Hoc', { Lap_File_Luu: [lfLoiHoc], Xac_Nhan_Lan: [xLan] }, [{}]))[0].json;
  kiem(lfLoiHoc.trang_thai_hoc === 'loi_hoc' && !lfLoiHoc.tai_su_dung_hoc && nkLoi.ghi_nhat_ky === false, 'B5: lỗi học -> không ghi da_hoc giả vào Nhat_Ky_Hoc');

  const bo3Cu = 'TEST-LT|hcPL@2026-12-29T07:00:00Z|hcBC@2026-12-29T08:05:00Z|hcQD@2026-12-29T08:10:00Z';
  const lfKhac = await chayLap([{ dossier_id: 'TEST-LT', workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'da_hoc', thoi_diem: '2026-12-29T08:30:00Z', ghi_chu: 'bo3 ' + bo3Cu }]);
  const nkKhac = (await chayN('Dong_Bo_Nhat_Ky_Hoc', { Lap_File_Luu: [lfKhac], Xac_Nhan_Lan: [xLan] }, [{}]))[0].json;
  kiem(lfKhac.trang_thai_hoc === 'khac_phien_ban' && lfKhac.bo3_key_da_hoc_truoc === bo3Cu && !lfKhac.tai_su_dung_hoc && nkKhac.ghi_nhat_ky === false, 'B5: đổi 1 file trong bộ 3 -> khac_phien_ban, không tái sử dụng nhầm');

  // 3. Kiểm thứ tự xác minh lưu trữ trước khi dọn trong WF-LT_Luu_Tru.json vẫn nguyên vẹn
  const wfLt = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflows', 'WF-LT_Luu_Tru.json'), 'utf8'));
  const nextOf = (n) => ((wfLt.connections[n] && wfLt.connections[n].main) || []).flat().map(x => x.node);
  kiem(nextOf('Kiem_Luu').includes('Luu_Dat') && nextOf('Ghi_Danh_Muc').includes('Doc_Danh_Muc') && nextOf('Kiem_Danh_Muc').includes('Lap_Tab_Xoa') && nextOf('Ghi_Run_Log').includes('Dong_Bo_Nhat_Ky_Hoc'), 'B5: giữ nguyên thứ tự xác minh lưu trữ trước khi dọn, đồng bộ Nhat_Ky_Hoc chạy sau Ghi_Run_Log');

  console.log('Thử WF-LT (đối chiếu lưu trữ): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
