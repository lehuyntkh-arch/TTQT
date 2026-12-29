// Kiểm thử WF-Hoc_Tu_Dong (kế hoạch tu_hoc_tu_dong B4) trên dữ liệu TEST ẩn danh:
// - Chốt quyền học theo bo3_key: chống trùng da_hoc / dang_hoc, phục hồi trạng thái treo, thử lại sau ghi 1 phần, đổi 1 thành phần.
// - Minh định phiên bản Drive (đổi phiên bản -> cho_hoc), QĐ PDF chỉ làm tín hiệu đủ bộ (Q3B), đối chiếu PL/BC + Tao_File_Tam.
// - Lọc nhiễu, tách sai quy tắc vs lỗi thực thi, đối chiếu docs/quy_tac_goc.json, xử lý 429, lọc Tu_Choi_Quy_Tac, 15 cột Hợp đồng 4,
//   che nhạy cảm, Q2B trình ngay sau 1 bộ, và thử lại sau ghi 1 phần không tạo thêm dòng trùng.
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const PizZip = require('pizzip');
const XLSX = require('xlsx');

const GOC = path.join(__dirname, '..');
const doc = function (f) { return fs.readFileSync(path.join(GOC, 'nodes', 'WF-Hoc', f), 'utf8'); };
const qtg = JSON.parse(fs.readFileSync(path.join(GOC, 'docs', 'quy_tac_goc.json'), 'utf8'));

let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const goi = function (a) {
  const x = (a || []).map(function (j) { return j && j.json ? j : { json: j }; });
  return { all: function () { return x; }, first: function () { return x[0] || { json: {} }; } };
};
async function chay(f, m, vao, opt) {
  opt = opt || {};
  const ctx = {
    helpers: {
      getBinaryDataBuffer: async function (i) { return vao[i].binary.data.buf; },
      prepareBinaryData: async function (buf, fileName, mimeType) { return { buf: Buffer.from(buf), fileName, mimeType }; },
    },
  };
  const fn = new Function('$', '$input', '$execution', '$runIndex', 'require', 'return (async function () {' + doc(f) + '}).call(this);');
  const r = await fn.call(
    ctx,
    function (n) { if (!(n in m)) throw new Error('chưa có ' + n); return goi(m[n]); },
    goi(vao),
    { id: opt.execId || 'exec-1' },
    typeof opt.runIndex === 'number' ? opt.runIndex : 0,
    require
  );
  return r;
}

function taoDocx(doan) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  z.file('word/document.xml', '<w:document><w:body>' + doan.map(function (t) { return '<w:p><w:r><w:t>' + t + '</w:t></w:r></w:p>'; }).join('') + '</w:body></w:document>');
  return z.generate({ type: 'nodebuffer' });
}

function taoXlsx(rows) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'PL02');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

(async function () {
  const t1 = '2026-12-20T01:00:00.000Z', t2 = '2026-12-20T02:00:00.000Z', t3 = '2026-12-20T03:00:00.000Z';
  const payload = {
    dossier_id: 'TEST-H4',
    pl_file_id: 'id_pl', pl_modified_time: t1,
    bc_file_id: 'id_bc', bc_modified_time: t2,
    qd_file_id: 'id_qd_pdf', qd_modified_time: t3,
    loai_qd: 'pdf',
    bo3_key: 'TEST-H4|id_pl@' + t1 + '|id_bc@' + t2 + '|id_qd_pdf@' + t3,
    ghi_de: false,
  };
  const cfg = [
    { key: 'XUAT_FOLDER_ID', value: 'kq_dir' },
    { key: 'LUU_TRU_FOLDER_ID', value: 'lt_dir' },
    { key: 'CHO_FREE_GIAY', value: '60' },
    { key: 'HOC_TREO_PHUT', value: '60' },
  ];

  // 1. Chot_Quyen_Hoc: bình thường, chặn trùng da_hoc / dang_hoc, phục hồi treo, thử lại ghi 1 phần, đổi 1 thành phần
  const r1 = (await chay('Chot_Quyen_Hoc.js', { Doc_Config: cfg, Doc_Run_Log: [], Doc_De_Xuat: [] }, [payload], { execId: 'ex-1' }))[0].json;
  kiem(r1.bo_qua === false && r1.bo3_key === payload.bo3_key && r1.loai_qd === 'pdf', 'Chot_Quyen_Hoc: nhận đúng payload 10 trường từ WF-H/Viec_Hoc');

  const rlDaHoc = [{ workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'da_hoc', thoi_diem: new Date().toISOString(), ghi_chu: 'bo3 ' + payload.bo3_key + ' | exec=ex-1 | xong' }];
  const r2 = (await chay('Chot_Quyen_Hoc.js', { Doc_Config: cfg, Doc_Run_Log: rlDaHoc, Doc_De_Xuat: [] }, [payload], { execId: 'ex-2' }))[0].json;
  kiem(r2.bo_qua === true && r2.trang_thai === 'da_hoc', 'Chot_Quyen_Hoc: cùng bo3_key đã da_hoc -> bỏ qua, không gọi Gemini');

  const rlDangHoc = [{ workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'dang_hoc', thoi_diem: new Date(Date.now() - 5 * 60000).toISOString(), ghi_chu: 'bo3 ' + payload.bo3_key + ' | exec=ex-1 | đang chạy' }];
  const r3 = (await chay('Chot_Quyen_Hoc.js', { Doc_Config: cfg, Doc_Run_Log: rlDangHoc, Doc_De_Xuat: [] }, [payload], { execId: 'ex-2' }))[0].json;
  kiem(r3.bo_qua === true && r3.trang_thai === 'dang_hoc', 'Chot_Quyen_Hoc: lượt khác đang dang_hoc (<60p) -> chặn trùng');

  const rlTreo = [{ workflow: 'WF-Hoc_Tu_Dong', trang_thai: 'dang_hoc', thoi_diem: new Date(Date.now() - 90 * 60000).toISOString(), ghi_chu: 'bo3 ' + payload.bo3_key + ' | exec=ex-1 | treo' }];
  const r4 = (await chay('Chot_Quyen_Hoc.js', { Doc_Config: cfg, Doc_Run_Log: rlTreo, Doc_De_Xuat: [] }, [payload], { execId: 'ex-3' }))[0].json;
  kiem(r4.bo_qua === false && r4.phuc_hoi_treo === true, 'Chot_Quyen_Hoc: phục hồi trạng thái dang_hoc bị treo (>=60p)');

  const dxMotPhan = [{ de_xuat_id: 'DX-PARTIAL', bo3_key: payload.bo3_key, trang_thai: 'cho_duyet' }];
  const r5 = (await chay('Chot_Quyen_Hoc.js', { Doc_Config: cfg, Doc_Run_Log: [], Doc_De_Xuat: dxMotPhan }, [payload], { execId: 'ex-4' }))[0].json;
  kiem(r5.bo_qua === false && r5.thu_lai_ghi_phan === true && r5.so_dong_da_ghi_truoc === 1, 'Chot_Quyen_Hoc: nhận diện thử lại sau khi đã ghi 1 phần');

  const payloadMoi = Object.assign({}, payload, { bc_modified_time: '2026-12-20T05:00:00.000Z', bo3_key: 'TEST-H4|id_pl@' + t1 + '|id_bc@2026-12-20T05:00:00.000Z|id_qd_pdf@' + t3, ghi_de: true });
  const r6 = (await chay('Chot_Quyen_Hoc.js', { Doc_Config: cfg, Doc_Run_Log: rlDaHoc, Doc_De_Xuat: [] }, [payloadMoi], { execId: 'ex-5' }))[0].json;
  kiem(r6.bo_qua === false && r6.ghi_de === true, 'Chot_Quyen_Hoc: đổi 1 thành phần tạo bo3_key mới -> cho phép học lại với ghi_de=true');

  // 2. Kiem_Phien_Ban: đổi phiên bản -> cho_hoc; khớp phiên bản với QĐ PDF -> không tải PDF, đối chiếu PL/BC
  const kpbDoi = (await chay('Kiem_Phien_Ban.js', {
    Chot_Quyen_Hoc: [r1],
    Doc_Meta_Hoan_Chinh: [
      { id: 'id_pl', name: 'PL.xlsx', modifiedTime: '2026-12-20T09:00:00.000Z' },
      { id: 'id_bc', name: 'BC.docx', modifiedTime: t2 },
      { id: 'id_qd_pdf', name: 'QD.pdf', modifiedTime: t3 },
    ],
    Tim_Ban_He_Thong: [],
  }, []))[0].json;
  kiem(kpbDoi.dung === true && kpbDoi.trang_thai === 'cho_hoc', 'Kiem_Phien_Ban: file đổi modifiedTime trên Drive -> trả cho_hoc chờ quét lại');

  const kpbOk = (await chay('Kiem_Phien_Ban.js', {
    Chot_Quyen_Hoc: [r1],
    Doc_Meta_Hoan_Chinh: [
      { id: 'id_pl', name: 'PL.xlsx', modifiedTime: t1 },
      { id: 'id_bc', name: 'BC.docx', modifiedTime: t2 },
      { id: 'id_qd_pdf', name: 'QD_STC.pdf', modifiedTime: t3 },
    ],
    Tim_Ban_He_Thong: [
      { id: 'ht_pl', name: 'PhuLuc_TEST-H4_20261219-0900.xlsx', createdTime: '2026-12-19T09:00:00.000Z' },
      { id: 'ht_bc', name: 'BaoCao_Phong_TEST-H4_20261219-1000.docx', createdTime: '2026-12-19T10:00:00.000Z' },
    ],
  }, [])).map(function (x) { return x.json; });
  const qdItem = kpbOk.find(function (x) { return x.loai === 'QD'; });
  kiem(kpbOk.length === 5 && qdItem && qdItem.pdf_tin_hieu === true, 'Kiem_Phien_Ban: QĐ PDF chỉ gắn pdf_tin_hieu=true (không tải binary PDF), ghép đúng PL/BC');

  // 3. Doi_Chieu (tái dùng lõi WF-LT) + Tao_File_Tam + Gom_Sai_Lech (lọc nhiễu, che nhạy cảm, nạp quy_tac_goc.json)
  const taiItems = [
    { json: { dossier_id: 'TEST-H4', loai: 'PL', vai: 'he_thong', ten: 'PhuLuc_TEST-H4_20261219-0900.xlsx' }, binary: { data: { buf: taoXlsx([['STT', 'Khoản mục', 'Số tiền'], [1, 'Chi phí tư vấn', 125000000]]) } } },
    { json: { dossier_id: 'TEST-H4', loai: 'PL', vai: 'hoan_chinh', ten: 'PL.xlsx' }, binary: { data: { buf: taoXlsx([['STT', 'Khoản mục', 'Số tiền'], [1, 'Chi phí tư vấn', 130000000]]) } } },
    { json: { dossier_id: 'TEST-H4', loai: 'BC', vai: 'he_thong', ten: 'BaoCao_Phong_TEST-H4_20261219-1000.docx' }, binary: { data: { buf: taoDocx(['Mục công nợ: [CẦN BỔ SUNG: công nợ]', 'Liên hệ test@example.com gộp công nợ 125.000.000 đồng']) } } },
    { json: { dossier_id: 'TEST-H4', loai: 'BC', vai: 'hoan_chinh', ten: 'BC.docx' }, binary: { data: { buf: taoDocx(['Mục công nợ: Không có công nợ', 'Liên hệ test@example.com tách riêng công nợ còn dư 130.000.000 đồng']) } } },
    { json: { dossier_id: 'TEST-H4', loai: 'QD', vai: 'hoan_chinh', ten: 'QD_STC.pdf', pdf_tin_hieu: true } },
  ];
  const dcRa = await chay('Doi_Chieu.js', {}, taiItems);
  const dcJson = dcRa.map(function (x) { return x.json; });
  kiem(
    dcJson.some(function (x) { return x.loai === 'PL' && x.kieu === 'sửa số'; }) &&
    dcJson.some(function (x) { return x.loai === 'BC' && x.kieu === 'dien_cho_trong'; }) &&
    dcJson.some(function (x) { return x.loai === 'QD' && x.kieu === 'pdf_da_ky'; }),
    'Doi_Chieu: đối chiếu PL/BC, lọc dien_cho_trong, nhận QĐ PDF pdf_da_ky không cần binary'
  );

  const fileTam = (await chay('Tao_File_Tam.js', { Chot_Quyen_Hoc: [r1] }, dcRa))[0];
  const wbTam = XLSX.read(fileTam.binary.data.buf, { type: 'buffer' });
  const dcSheetTxt = JSON.stringify(XLSX.utils.sheet_to_json(wbTam.Sheets.Doi_Chieu));
  kiem(fileTam.json.ten_file === 'DoiChieu_Tam_TEST-H4.xlsx' && wbTam.SheetNames.join(',') === 'Thong_Tin,Doi_Chieu' && !/test@example\.com/.test(dcSheetTxt), 'Tao_File_Tam: dựng DoiChieu_Tam_TEST-H4.xlsx mở được, che email');

  const gomRa = (await chay('Gom_Sai_Lech.js', {
    Chot_Quyen_Hoc: [Object.assign({}, r1, { quy_tac_goc: qtg })],
    Doc_Tu_Choi: [],
  }, dcRa))[0].json;
  kiem(
    gomRa.khong_co_de_xuat === false && gomRa.qd_pdf_tin_hieu === true && gomRa.so_cum >= 2 &&
    !/test@example\.com|125\.000\.000|130\.000\.000/.test(gomRa.cum_sai_lech_json) &&
    /NT-01/.test(gomRa.quy_tac_goc_rut_gon) && /QT-01/.test(gomRa.quy_tac_goc_rut_gon),
    'Gom_Sai_Lech: lọc nhiễu, che email/số tiền thật và nạp danh mục NT/QT từ quy_tac_goc.json'
  );

  // 4. Kiem_Ket_Qua_AI: xử lý 429 (lần 1 chờ, lần 2 loi_hoc), lỗi 403 báo ngay, kết quả hợp lệ -> ok
  const k429L1 = (await chay('Kiem_Ket_Qua_AI.js', { Gom_Sai_Lech: [gomRa], Chot_Quyen_Hoc: [r1] }, [{ error: '429 RESOURCE_EXHAUSTED retry in 90s' }], { runIndex: 0 }))[0].json;
  kiem(k429L1._ket_qua === 'cho_429' && k429L1._cho_giay === 90, 'Kiem_Ket_Qua_AI: lỗi 429 lần 1 -> cho_429 chờ 90s');
  const k429L2 = (await chay('Kiem_Ket_Qua_AI.js', { Gom_Sai_Lech: [gomRa], Chot_Quyen_Hoc: [r1] }, [{ error: '429 RESOURCE_EXHAUSTED' }], { runIndex: 1 }))[0].json;
  kiem(k429L2._ket_qua === 'loi_hoc', 'Kiem_Ket_Qua_AI: lỗi 429 lần 2 -> loi_hoc (không ghi da_hoc giả)');
  const k403 = (await chay('Kiem_Ket_Qua_AI.js', { Gom_Sai_Lech: [gomRa], Chot_Quyen_Hoc: [r1] }, [{ error: '403 permission denied' }], { runIndex: 0 }))[0].json;
  kiem(k403._ket_qua === 'loi_hoc' && /cấu hình khóa/.test(k403.ly_do), 'Kiem_Ket_Qua_AI: lỗi 403 cấu hình -> báo lỗi ngay');

  // 5. Chuan_Hoa_De_Xuat: 15 cột Hợp đồng 4, tách sai quy tắc vs lỗi thực thi, lọc Tu_Choi_Quy_Tac, thử lại sau ghi 1 phần không tạo dòng trùng
  const aiJson = JSON.stringify([
    {
      nhom_de_xuat: 'quy_tac', ma_quy_tac_cu: 'QT-27',
      quy_tac_cu: 'PL04 công nợ mỗi hợp đồng một dòng',
      quy_tac_moi: 'PL04 đưa hợp đồng còn công nợ lên trên, nhóm công nợ bằng 0 xuống cuối bảng, Sở Tài chính vẫn ở cuối',
      loai_de_xuat: 'Thay thế', cham_nguyen_tac: '',
      tom_tat_bang_chung: 'Chuyên viên sắp lại thứ tự công nợ; email mẫu cv@example.com, số 125.000.000 đồng',
    },
    {
      nhom_de_xuat: 'loi_thuc_thi', ma_quy_tac_cu: 'QT-38',
      quy_tac_cu: 'AI chỉ được sửa chữ, không đổi chữ số',
      quy_tac_moi: 'SW-KT sửa nhầm số thứ tự mục, cần khóa chặt regex số',
      loai_de_xuat: 'Khắc phục đúng quy tắc cũ', cham_nguyen_tac: 'NT-01',
      tom_tat_bang_chung: 'SW-KT sửa lố 1 đoạn',
    },
    {
      nhom_de_xuat: 'quy_tac', ma_quy_tac_cu: '',
      quy_tac_cu: 'Chưa có quy tắc',
      quy_tac_moi: 'Đề xuất bị quản trị từ chối trước đó',
      loai_de_xuat: 'Cập nhật mới', cham_nguyen_tac: '',
      tom_tat_bang_chung: 'Ngoại lệ cá biệt',
    },
  ]);

  // Tính dấu vân tay của đề xuất thứ 3 để đưa vào Tu_Choi_Quy_Tac
  const dvtBiTuChoi = crypto.createHash('sha256')
    .update('quy_tac||đề xuất bị quản trị từ chối trước đó').digest('hex').slice(0, 16);

  const dxLan1 = (await chay('Chuan_Hoa_De_Xuat.js', {
    Chot_Quyen_Hoc: [r1],
    Doc_Tu_Choi: [{ dau_van_tay: dvtBiTuChoi, ma_quy_tac_cu: '', tom_tat_mau: 'từ chối', ly_do_tu_choi: 'đặc thù', nguoi_tu_choi: 'qt', ngay_tu_choi: '2026-12-28' }],
    Doc_De_Xuat: [],
  }, [Object.assign({}, gomRa, { ai_raw_text: aiJson, quy_tac_goc: qtg })])).map(function (x) { return x.json; });

  const COT_15 = ['de_xuat_id', 'ngay_tao', 'bo3_key', 'nhom_de_xuat', 'ma_quy_tac_cu', 'quy_tac_cu', 'quy_tac_moi', 'loai_de_xuat', 'cham_nguyen_tac', 'so_ho_so', 'danh_sach_ho_so', 'tom_tat_bang_chung', 'trang_thai', 'nguoi_quyet', 'ghi_chu_quyet'];
  kiem(dxLan1.length === 2, 'Chuan_Hoa_De_Xuat: lọc bỏ đúng đề xuất đã có trong Tu_Choi_Quy_Tac (3 -> 2)');
  kiem(Object.keys(dxLan1[0]).join(',') === COT_15.join(','), 'Chuan_Hoa_De_Xuat: xuất đủ đúng 15 cột Hợp đồng 4');
  kiem(
    dxLan1[0].nhom_de_xuat === 'quy_tac' && dxLan1[0].loai_de_xuat === 'Thay thế' && dxLan1[0].so_ho_so === 1 && dxLan1[0].trang_thai === 'cho_duyet' &&
    dxLan1[1].nhom_de_xuat === 'loi_thuc_thi' && dxLan1[1].loai_de_xuat === 'Khắc phục đúng quy tắc cũ' && dxLan1[1].cham_nguyen_tac === 'NT-01',
    'Chuan_Hoa_De_Xuat: tách đúng quy_tac/loi_thuc_thi, gắn mã QT/NT, Q2B 1 bộ trình ngay'
  );
  kiem(!/cv@example\.com|125\.000\.000/.test(dxLan1[0].tom_tat_bang_chung), 'Chuan_Hoa_De_Xuat: che sạch email và số tiền thật trong bằng chứng');

  // Thử lại sau khi lượt 1 đã ghi 1 phần (dòng 0 đã lên De_Xuat_Quy_Tac, dòng 1 chưa kịp ghi) -> de_xuat_id khớp 100%, so_ho_so giữ nguyên 1
  const dxThuLai = (await chay('Chuan_Hoa_De_Xuat.js', {
    Chot_Quyen_Hoc: [r1],
    Doc_Tu_Choi: [{ dau_van_tay: dvtBiTuChoi }],
    Doc_De_Xuat: [dxLan1[0]],
  }, [Object.assign({}, gomRa, { ai_raw_text: aiJson, quy_tac_goc: qtg })])).map(function (x) { return x.json; });
  kiem(
    dxThuLai.length === 2 &&
    dxThuLai[0].de_xuat_id === dxLan1[0].de_xuat_id && dxThuLai[0].so_ho_so === 1 &&
    dxThuLai[1].de_xuat_id === dxLan1[1].de_xuat_id,
    'Thử lại sau lỗi ghi 1 phần: de_xuat_id tất định khớp 100%, appendOrUpdate không tạo dòng trùng và không cộng dồn so_ho_so'
  );

  // 6. Ket_Thuc_Hoc: ghi Run_Log đúng trạng thái (da_hoc / cho_hoc / loi_hoc) kèm bo3_key & exec
  const ktOk = (await chay('Ket_Thuc_Hoc.js', { Chot_Quyen_Hoc: [r1] }, dxLan1.map(function (j) { return { json: j }; })))[0].json;
  kiem(ktOk.trang_thai === 'da_hoc' && ktOk.ghi_chu.indexOf('bo3 ' + payload.bo3_key) === 0 && /exec=ex-1/.test(ktOk.ghi_chu), 'Ket_Thuc_Hoc: hoàn tất ghi da_hoc kèm bo3_key & exec');
  const ktDoi = (await chay('Ket_Thuc_Hoc.js', { Chot_Quyen_Hoc: [r1] }, [{ json: kpbDoi }]))[0].json;
  kiem(ktDoi.trang_thai === 'cho_hoc', 'Ket_Thuc_Hoc: file đổi phiên bản -> ghi cho_hoc, không ghi da_hoc giả');
  const ktLoi = (await chay('Ket_Thuc_Hoc.js', { Chot_Quyen_Hoc: [r1] }, [{ json: k429L2 }]))[0].json;
  kiem(ktLoi.trang_thai === 'loi_hoc', 'Ket_Thuc_Hoc: AI lỗi -> ghi loi_hoc, không ghi da_hoc giả');

  console.log('Thử WF-Hoc_Tu_Dong (B4): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
