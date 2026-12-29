// Thử WF-H_Theo_Doi_Hoan_Chinh (rà soát kho Đ15 + nâng cấp tu_hoc_tu_dong B3) trên dữ liệu tự dựng, không gắn hồ sơ thật:
// - Tìm thư mục "Hoàn chỉnh" (NFC/NFD), loại trừ Ket_Qua (XUAT_FOLDER_ID), quét thêm metadata PDF (Q3B).
// - Hai điểm dừng xuất (PL -> WF-C2, PL+BC -> WF-C3) vs Mốc đủ bộ 3 hoàn chỉnh (PL+BC+QĐ -> nhánh tự học B4).
// - Áp dụng đồng nhất Q6A cho nhóm C (BC Phòng + QĐ STC) và nhóm A/B (BC Tổ thẩm tra + QĐ UBND).
// - QĐ .docx có TTQT_loai_file='QD' không sinh can_xem, không gọi lặp WF-C3; PDF QĐ Q3B liên kết duy nhất (PDF mơ hồ không tự ghép); legacy.
// - Giữ trọn file thành phần khi lượt sau chỉ đổi 1 file; trạng thái học không chặn luồng xuất cũ; chống gọi lặp đồng thời cùng bo3_key;
//   đổi 1 thành phần tạo bo3_key mới (ghi_de=true); stub B3 trả cho_hoc (không ghi da_hoc giả), loi_hoc tự thử lại.
const fs = require('fs'), path = require('path');
const PizZip = require('pizzip');
const doc = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'nodes', 'WF-H', f), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const goi = function (a) { const x = (a || []).map(function (j) { return j && j.json ? j : { json: j }; }); return { all: function () { return x; }, first: function () { return x[0] || { json: {} }; } }; };
async function chay(f, m, vao, truoc) {
  const ctx = { helpers: { getBinaryDataBuffer: async function (i) { return vao[i].binary.data.buf; } } };
  const fn = new Function('$', '$input', '$prevNode', 'require', 'return (async function () {' + doc(f) + '}).call(this);');
  const r = await fn.call(ctx, function (n) { if (!(n in m)) throw new Error('chưa chạy ' + n); return goi(m[n]); }, goi(vao), { name: truoc || '' }, require);
  return r.map(function (i) { return i.json; });
}
const xlsx = function (dau, maTTC, loai) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  if (dau) {
    let props = '<property pid="2" name="TTQT_ma_ho_so"><vt:lpwstr>' + dau + '</vt:lpwstr></property>';
    if (loai) props += '<property pid="3" name="TTQT_loai_file"><vt:lpwstr>' + loai + '</vt:lpwstr></property>';
    z.file('docProps/custom.xml', '<Properties xmlns:vt="vt">' + props + '</Properties>');
  }
  z.file('xl/sharedStrings.xml', '<sst><si><t>ma_ho_so</t></si><si><t>' + (maTTC || '') + '</t></si></sst>');
  z.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="2"><c r="B2" t="s"><v>0</v></c><c r="E2" t="s"><v>1</v></c></row></sheetData></worksheet>');
  return z.generate({ type: 'nodebuffer' });
};
const docx = function (dau, loai, pfx) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  if (dau) {
    const p = pfx ? 'cp:' : '', v = pfx ? 'v:' : 'vt:';
    let props = '<' + p + 'property pid="2" name="TTQT_ma_ho_so"><' + v + 'lpwstr>' + dau + '</' + v + 'lpwstr></' + p + 'property>';
    if (loai) props += '<' + p + 'property pid="3" name="TTQT_loai_file"><' + v + 'lpwstr>' + loai + '</' + v + 'lpwstr></' + p + 'property>';
    z.file('docProps/custom.xml', '<' + p + 'Properties>' + props + '</' + p + 'Properties>');
  }
  z.file('word/document.xml', '<w:document/>');
  return z.generate({ type: 'nodebuffer' });
};
const bin = function (buf) { return { data: { buf: buf } }; };

(async function () {
  // 1. Tên thư mục, thời gian chờ, loại trừ Ket_Qua (XUAT_FOLDER_ID) và quét thêm PDF
  const t1 = (await chay('Lap_Tim_Thu_Muc.js', { Doc_Config: [{ key: 'XUAT_FOLDER_ID', value: 'folder_kq' }] }))[0];
  kiem(t1.q.indexOf("name = 'Hoàn chỉnh'".normalize('NFC')) > 0 && t1.q.indexOf("'" + 'Hoàn chỉnh'.normalize('NFD') + "'") > 0 && t1.cho_phut === 10 && t1.xuat_folder_id === 'folder_kq', 'Thư mục mặc định "Hoàn chỉnh" (NFC, NFD), chờ 10 phút, đọc XUAT_FOLDER_ID');
  const t2 = (await chay('Lap_Tim_Thu_Muc.js', { Doc_Config: [{ key: 'HOAN_CHINH_TEN_THU_MUC', value: "HC, Ban cuoi's" }, { key: 'HOAN_CHINH_CHO_PHUT', value: '5' }] }))[0];
  kiem(/name = 'HC'/.test(t2.q) && /Ban cuoi\\'s/.test(t2.q) && !/Hoàn chỉnh/.test(t2.q) && t2.cho_phut === 5, 'Config đổi tên thư mục, thời gian chờ; nháy đơn được thoát');
  kiem((await chay('Lap_Tim_File.js', { Lap_Tim_Thu_Muc: [t1] }, [])).length === 0, 'Không có thư mục "Hoàn chỉnh": dừng');
  const tf = (await chay('Lap_Tim_File.js', { Lap_Tim_Thu_Muc: [t1] }, [
    { id: 'tm1', modifiedTime: '2026-12-01' },
    { id: 'tm2', trashed: true },
    { id: 'folder_kq', modifiedTime: '2026-12-02' },
  ]))[0];
  kiem(/'tm1' in parents/.test(tf.q) && !/tm2/.test(tf.q) && !/folder_kq/.test(tf.q) && /application\/pdf/.test(tf.q), 'Tìm file: bỏ thư mục đã xóa, loại Ket_Qua (folder_kq), quét thêm metadata PDF');

  // 2. Chọn file: bỏ đã xuất, bỏ file vừa sửa, bỏ ~$, bỏ Ket_Qua, không tải PDF
  const cu = new Date(Date.now() - 3600000).toISOString(), moi = new Date(Date.now() - 60000).toISOString();
  const tim = [
    { id: 'f1', name: 'PL hoan chinh.xlsx', modifiedTime: cu },
    { id: 'f2', name: 'BC.docx', modifiedTime: cu },
    { id: 'f3', name: 'dang sua.xlsx', modifiedTime: moi },
    { id: 'f4', name: '~$BC.docx', modifiedTime: cu },
    { id: 'f5', name: 'da xu ly.xlsx', modifiedTime: cu },
    { id: 'f6', name: 'ghi chu.pdf', modifiedTime: cu },
    { id: 'f7', name: 'PL trong Ket_Qua.xlsx', modifiedTime: cu, parents: ['folder_kq'] },
  ];
  const rl = [{ workflow: 'WF-H_Theo_Doi_Hoan_Chinh', trang_thai: 'dang_xuat', ghi_chu: 'file f5@' + cu + ' | da xu ly.xlsx | gọi WF-C2' }, { workflow: 'WF-C2_Xuat_Bao_Cao', ghi_chu: 'file f1@' + cu }];
  const m = { Lap_Tim_Thu_Muc: [{ cho_phut: 10, xuat_folder_id: 'folder_kq' }], Doc_Run_Log: rl, Tim_File: tim };
  kiem((await chay('Chon_File.js', { ...m, Tim_File: [{ id: 'old', name: 'cu.xlsx', modifiedTime: new Date(Date.now() - 91 * 86400000).toISOString() }] })).length === 0, 'Không gọi lại bản cũ sau dọn nhật ký 90 ngày');
  const cf = await chay('Chon_File.js', m);
  kiem(cf.map(function (x) { return x.id; }).sort().join(',') === 'f1,f2', 'Chọn f1, f2; bỏ vừa sửa, tạm, đã xử lý, PDF (không tải), Ket_Qua');
  kiem(cf.filter(function (x) { return x.id === 'f2'; })[0].loai === 'BC' && cf.filter(function (x) { return x.id === 'f1'; })[0].loai === 'PL', 'Loại sơ bộ theo đuôi: docx = BC, xlsx = PL');

  // 3. Điểm dừng 1 (PL -> C2), Điểm dừng 2 (PL+BC -> C3), file lỗi/không dấu -> can_xem, giới hạn 3 lệnh xuất
  const chon = [
    { id: 'a1', name: 'PL A cu.xlsx', loai: 'PL', khoa: 'a1@2026-12-20T01:00:00.000Z', modifiedTime: '2026-12-20T01:00:00.000Z', la_moi: true },
    { id: 'a2', name: 'PL A.xlsx', loai: 'PL', khoa: 'a2@2026-12-20T02:00:00.000Z', modifiedTime: '2026-12-20T02:00:00.000Z', la_moi: true },
    { id: 'a3', name: 'BC A.docx', loai: 'BC', khoa: 'a3@2026-12-20T03:00:00.000Z', modifiedTime: '2026-12-20T03:00:00.000Z', la_moi: true },
    { id: 'b1', name: 'PL B.xlsx', loai: 'PL', khoa: 'b1@2026-12-20T04:00:00.000Z', modifiedTime: '2026-12-20T04:00:00.000Z', la_moi: true },
    { id: 'x1', name: 'la.docx', loai: 'BC', khoa: 'x1@2026-12-20T05:00:00.000Z', modifiedTime: '2026-12-20T05:00:00.000Z', la_moi: true },
    { id: 'x2', name: 'hong.xlsx', loai: 'PL', khoa: 'x2@2026-12-20T06:00:00.000Z', modifiedTime: '2026-12-20T06:00:00.000Z', la_moi: true },
  ];
  const tai = [
    { json: chon[0], binary: bin(xlsx('TEST-A', '', 'PL')) }, { json: chon[1], binary: bin(xlsx('TEST-A', '', 'PL')) }, { json: chon[2], binary: bin(docx('TEST-A', 'BC')) },
    { json: chon[3], binary: bin(xlsx('', 'TEST-B')) }, { json: chon[4], binary: bin(docx('')) }, { json: { error: 'x' } },
  ];
  const cv = await chay('Chia_Viec.js', { Chon_File: chon }, tai);
  const a = cv.filter(function (v) { return v.dossier_id === 'TEST-A'; }), b = cv.filter(function (v) { return v.dossier_id === 'TEST-B'; }), g = cv.filter(function (v) { return v.viec === 'ghi'; });
  kiem(a.length === 1 && a[0].viec === 'C3' && a[0].bc_file_id === 'a3' && a[0].pl_file_id === 'a2' && a[0].khoa.length === 3, 'Điểm dừng 2: có PL+BC → gọi WF-C3, không gọi nhánh học');
  kiem(b.length === 1 && b[0].viec === 'C2' && b[0].file_id === 'b1', 'Điểm dừng 1: chỉ có PL (dấu Thong_Tin_Chung) → gọi WF-C2');
  kiem(g.length === 2 && g.every(function (v) { return !v.dossier_id; }) && /không tải được/.test(g[1].ghi_chu), 'File không dấu/không tải được → ghi can_xem');

  const nhieu = [], taiN = [];
  for (let i = 0; i < 5; i++) { const f = { id: 'n' + i, name: 'n' + i + '.xlsx', loai: 'PL', khoa: 'n' + i + '@2026-12-20T01:00:00.000Z', modifiedTime: '2026-12-20T01:00:00.000Z', la_moi: true }; nhieu.push(f); taiN.push({ json: f, binary: bin(xlsx('TEST-N' + i)) }); }
  kiem((await chay('Chia_Viec.js', { Chon_File: nhieu }, taiN)).length === 3, 'Tối đa 3 lần gọi xuất mỗi lượt, hồ sơ còn lại để lượt sau');

  // 4. Bộ đủ 3 cho nhóm C (BC Phòng + QĐ STC .docx có TTQT_loai_file='QD' dùng tiền tố cp:/v:) -> HOC, KHÔNG can_xem, KHÔNG gọi C3
  const tPL = new Date(Date.now() - 7200000).toISOString();
  const tBC = new Date(Date.now() - 5400000).toISOString();
  const tQD = new Date(Date.now() - 3600000).toISOString();
  const cFiles = [
    { id: 'c_pl', name: 'PhuLuc_C.xlsx', loai: 'PL', parents: ['tmC'], modifiedTime: tPL, khoa: 'c_pl@' + tPL, la_moi: false },
    { id: 'c_bc', name: 'BaoCao_Phong_C.docx', loai: 'BC', parents: ['tmC'], modifiedTime: tBC, khoa: 'c_bc@' + tBC, la_moi: false },
    { id: 'c_qd', name: 'QuyetDinh_STC_C.docx', loai: 'BC', parents: ['tmC'], modifiedTime: tQD, khoa: 'c_qd@' + tQD, la_moi: true },
  ];
  const cTai = [
    { json: cFiles[0], binary: bin(xlsx('TEST-C', '', 'PL')) },
    { json: cFiles[1], binary: bin(docx('TEST-C', 'BC')) },
    { json: cFiles[2], binary: bin(docx('TEST-C', 'QD', true)) },
  ];
  const cvC = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: [], Doc_Xuat_Tu_Dong: [] }, cTai);
  kiem(cvC.length === 1 && cvC[0].viec === 'HOC' && cvC[0].loai_qd === 'docx' && cvC[0].ghi_de === false, 'Nhóm C đủ bộ 3 (QĐ DOCX có TTQT_loai_file=QD): gọi HOC, KHÔNG sinh can_xem, KHÔNG gọi C3');
  const vhC = await chay('Viec_Hoc.js', { Chia_Viec: cvC });
  const bo3C = 'TEST-C|c_pl@' + tPL + '|c_bc@' + tBC + '|c_qd@' + tQD;
  kiem(
    vhC.length === 1 && vhC[0].dossier_id === 'TEST-C' && vhC[0].pl_file_id === 'c_pl' && vhC[0].pl_modified_time === tPL &&
    vhC[0].bc_file_id === 'c_bc' && vhC[0].bc_modified_time === tBC && vhC[0].qd_file_id === 'c_qd' && vhC[0].qd_modified_time === tQD &&
    vhC[0].loai_qd === 'docx' && vhC[0].bo3_key === bo3C && vhC[0].ghi_de === false,
    'Payload bàn giao B4 (Viec_Hoc) đủ 10 trường chuẩn hóa'
  );

  // 5. Chống gọi lặp đồng thời (dang_hoc), stub B3 (cho_hoc không ghi da_hoc giả), loi_hoc tự thử lại, da_hoc khóa bộ cũ
  const logTruocHoc = await chay('Tao_Log_Truoc.js', {}, cvC);
  kiem(logTruocHoc.length === 1 && logTruocHoc[0].trang_thai === 'dang_hoc' && logTruocHoc[0].ghi_chu.indexOf('bo3 ' + bo3C) === 0 && !/file /.test(logTruocHoc[0].ghi_chu), 'Tao_Log_Truoc HOC ghi dang_hoc + bo3_key, không ghi khóa file luồng xuất');
  // Lượt quét đồng thời khi lượt 1 đang dang_hoc -> không gọi lặp!
  const cvCChong = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: logTruocHoc }, cTai);
  kiem(cvCChong.length === 0, 'Hai lượt quét đồng thời: dang_hoc chặn gọi lặp cùng bo3_key');
  // Stub Goi_WF_Hoc trả cho_hoc -> Tao_Run_Log ghi cho_hoc -> lượt sau vẫn chọn lại (không làm mất bộ chờ B4)
  const stubRa = await chay('Goi_WF_Hoc.js', {}, vhC);
  kiem(stubRa.length === 1 && stubRa[0].trang_thai === 'cho_hoc' && stubRa[0].bo3_key === bo3C, 'Stub Goi_WF_Hoc trả cho_hoc, không ghi da_hoc giả');
  const logSauStub = await chay('Tao_Run_Log.js', { Viec_Hoc: vhC }, stubRa, 'Goi_WF_Hoc');
  kiem(logSauStub[0].trang_thai === 'cho_hoc' && logSauStub[0].ghi_chu.indexOf('bo3 ' + bo3C) === 0, 'Tao_Run_Log ghi cho_hoc kèm bo3_key');
  const cvCSauStub = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: logTruocHoc.concat(logSauStub) }, cTai);
  kiem(cvCSauStub.length === 1 && cvCSauStub[0].viec === 'HOC', 'Sau cho_hoc (stub B3), lượt sau vẫn giữ bộ 3 đang chờ xử lý');
  // Khi gọi WF-Hoc lỗi -> Tao_Run_Log ghi loi_hoc -> lượt sau tự thử lại
  const logLoiHoc = await chay('Tao_Run_Log.js', { Viec_Hoc: vhC }, [{ error: { message: 'timeout B4' } }], 'Goi_WF_Hoc');
  kiem(logLoiHoc[0].trang_thai === 'loi_hoc' && /timeout B4/.test(logLoiHoc[0].ghi_chu), 'Lỗi Goi_WF_Hoc ghi loi_hoc để WF-E gom và cho phép thử lại');
  const cvCSauLoi = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: logTruocHoc.concat(logLoiHoc) }, cTai);
  kiem(cvCSauLoi.length === 1 && cvCSauLoi[0].viec === 'HOC', 'Sau loi_hoc, lượt sau tự động thử lại');
  // Khi B4 hoàn tất ghi da_hoc -> cùng bo3_key không gọi lặp nữa
  const logDaHoc = await chay('Tao_Run_Log.js', { Viec_Hoc: vhC }, [{ dossier_id: 'TEST-C', bo3_key: bo3C, trang_thai: 'da_hoc', ghi_chu: 'xong' }], 'Goi_WF_Hoc');
  const cvCSauDaHoc = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: logTruocHoc.concat(logDaHoc) }, cTai);
  kiem(cvCSauDaHoc.length === 0, 'Sau da_hoc: cùng bo3_key không gọi lặp');
  // Đổi 1 thành phần (QĐ sửa lại bản mới tQD2) -> tạo bo3_key mới với ghi_de = true
  const tQD2 = new Date(Date.now() - 1800000).toISOString();
  const cFiles2 = [cFiles[0], cFiles[1], { id: 'c_qd', name: 'QuyetDinh_STC_C.docx', loai: 'BC', parents: ['tmC'], modifiedTime: tQD2, khoa: 'c_qd@' + tQD2, la_moi: true }];
  const cTai2 = [cTai[0], cTai[1], { json: cFiles2[2], binary: bin(docx('TEST-C', 'QD')) }];
  const cvCDoi = await chay('Chia_Viec.js', { Chon_File: cFiles2, Doc_Run_Log: logTruocHoc.concat(logDaHoc) }, cTai2);
  kiem(cvCDoi.length === 1 && cvCDoi[0].viec === 'HOC' && cvCDoi[0].ghi_de === true && cvCDoi[0].bo3_key !== bo3C, 'Đổi 1 thành phần sau da_hoc: tạo bo3_key mới với ghi_de = true');

  // 6. Giữ trọn bộ thành phần ở Chon_File khi lượt sau chỉ đổi 1 file + trạng thái học không chặn luồng xuất cũ
  const cfGiuDu = await chay('Chon_File.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10, xuat_folder_id: 'folder_kq' }],
    Doc_Run_Log: [
      { workflow: 'WF-H_Theo_Doi_Hoan_Chinh', trang_thai: 'dang_xuat', ghi_chu: 'file c_pl@' + tPL + '; file c_bc@' + tBC },
      logDaHoc[0],
    ],
    Tim_File: [
      { id: 'c_pl', name: 'PhuLuc_C.xlsx', parents: ['tmC'], modifiedTime: tPL },
      { id: 'c_bc', name: 'BaoCao_Phong_C.docx', parents: ['tmC'], modifiedTime: tBC },
      { id: 'c_qd', name: 'QuyetDinh_STC_C.docx', parents: ['tmC'], modifiedTime: tQD2 },
    ],
  });
  kiem(cfGiuDu.length === 3 && cfGiuDu.filter(function (x) { return x.la_moi; }).map(function (x) { return x.id; }).join(',') === 'c_qd', 'Chon_File giữ đủ 3 thành phần cùng thư mục khi lượt sau chỉ đổi QĐ');
  // Nếu cả 3 file đã da_hoc và không có file mới -> Chon_File trả rỗng (không tải lặp vô ích)
  const cfKhongTaiLap = await chay('Chon_File.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Doc_Run_Log: [
      { workflow: 'WF-H_Theo_Doi_Hoan_Chinh', trang_thai: 'dang_xuat', ghi_chu: 'file c_pl@' + tPL + '; file c_bc@' + tBC },
      logDaHoc[0],
    ],
    Tim_File: [
      { id: 'c_pl', name: 'PhuLuc_C.xlsx', parents: ['tmC'], modifiedTime: tPL },
      { id: 'c_bc', name: 'BaoCao_Phong_C.docx', parents: ['tmC'], modifiedTime: tBC },
      { id: 'c_qd', name: 'QuyetDinh_STC_C.docx', parents: ['tmC'], modifiedTime: tQD },
    ],
  });
  kiem(cfKhongTaiLap.length === 0, 'Cả bộ 3 đã da_hoc không bị tải lặp ở lượt sau');

  // 7. Nhóm A/B (Q6A): chỉ có PL + BC Tổ thẩm tra chưa kích hoạt học; có thêm QĐ UBND (.pdf ký số Q3B) -> kích hoạt HOC với loai_qd='pdf'
  const abFiles = [
    { id: 'ab_pl', name: 'PhuLuc_AB.xlsx', loai: 'PL', parents: ['tmAB'], modifiedTime: tPL, khoa: 'ab_pl@' + tPL, la_moi: false },
    { id: 'ab_bc', name: 'BaoCao_ToThamTra_AB.docx', loai: 'BC', parents: ['tmAB'], modifiedTime: tBC, khoa: 'ab_bc@' + tBC, la_moi: true },
  ];
  const abTai = [
    { json: abFiles[0], binary: bin(xlsx('TEST-AB', '', 'PL')) },
    { json: abFiles[1], binary: bin(docx('TEST-AB', 'BC')) },
  ];
  const cvAB2 = await chay('Chia_Viec.js', { Chon_File: abFiles, Tim_File: [] }, abTai);
  kiem(cvAB2.length === 1 && cvAB2[0].viec === 'C3', 'Nhóm A/B (Q6A) mới có PL + BC Tổ thẩm tra: chưa kích hoạt tự học');
  const cvAB3 = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: abFiles,
    Tim_File: [{ id: 'ab_qd_pdf', name: 'QD_UBND_123.pdf', parents: ['tmAB'], modifiedTime: tQD }],
  }, abTai);
  kiem(cvAB3.length === 1 && cvAB3[0].viec === 'HOC' && cvAB3[0].loai_qd === 'pdf' && cvAB3[0].qd_file_id === 'ab_qd_pdf', 'Nhóm A/B đủ bộ 3 với QĐ UBND .pdf (Q3B): kích hoạt HOC, loai_qd=pdf');

  // 8. PDF mơ hồ (2 PDF không khớp tên QĐ hoặc thư mục chung 2 hồ sơ) -> KHÔNG tự ghép
  const cvMoHo = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: abFiles.map(function (f) { return Object.assign({}, f, { la_moi: false }); }),
    Tim_File: [
      { id: 'pdf1', name: 'scan_1.pdf', parents: ['tmAB'], modifiedTime: tQD },
      { id: 'pdf2', name: 'scan_2.pdf', parents: ['tmAB'], modifiedTime: tQD2 },
    ],
  }, abTai);
  kiem(cvMoHo.length === 0, 'PDF mơ hồ (2 PDF không khớp tên QĐ): KHÔNG tự ghép, không gọi HOC');

  const chungFiles = [
    { id: 'h1_pl', name: 'PL1.xlsx', loai: 'PL', parents: ['tmChung'], modifiedTime: tPL, khoa: 'h1_pl@' + tPL, la_moi: false },
    { id: 'h1_bc', name: 'BC1.docx', loai: 'BC', parents: ['tmChung'], modifiedTime: tBC, khoa: 'h1_bc@' + tBC, la_moi: false },
    { id: 'h2_pl', name: 'PL2.xlsx', loai: 'PL', parents: ['tmChung'], modifiedTime: tPL, khoa: 'h2_pl@' + tPL, la_moi: false },
  ];
  const chungTai = [
    { json: chungFiles[0], binary: bin(xlsx('TEST-H1', '', 'PL')) },
    { json: chungFiles[1], binary: bin(docx('TEST-H1', 'BC')) },
    { json: chungFiles[2], binary: bin(xlsx('TEST-H2', '', 'PL')) },
  ];
  const cvChung = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: chungFiles,
    Tim_File: [{ id: 'qd_chung', name: 'QD_phe_duyet.pdf', parents: ['tmChung'], modifiedTime: tQD }],
  }, chungTai);
  kiem(cvChung.length === 0, 'Thư mục chứa 2 hồ sơ (không liên kết duy nhất): KHÔNG tự ghép PDF QĐ');

  // 9. Legacy: BC không có TTQT_loai_file + QĐ .docx không dấu cùng thư mục duy nhất 1 hồ sơ -> ghép HOC, KHÔNG sinh can_xem
  const legFiles = [
    { id: 'lg_pl', name: 'PL_cu.xlsx', loai: 'PL', parents: ['tmLeg'], modifiedTime: tPL, khoa: 'lg_pl@' + tPL, la_moi: false },
    { id: 'lg_bc', name: 'BC_cu.docx', loai: 'BC', parents: ['tmLeg'], modifiedTime: tBC, khoa: 'lg_bc@' + tBC, la_moi: false },
    { id: 'lg_qd', name: 'QD_khong_dau.docx', loai: 'BC', parents: ['tmLeg'], modifiedTime: tQD, khoa: 'lg_qd@' + tQD, la_moi: true },
  ];
  const legTai = [
    { json: legFiles[0], binary: bin(xlsx('TEST-LEG')) },
    { json: legFiles[1], binary: bin(docx('TEST-LEG')) },
    { json: legFiles[2], binary: bin(docx('')) },
  ];
  const cvLeg = await chay('Chia_Viec.js', { Chon_File: legFiles }, legTai);
  kiem(cvLeg.length === 1 && cvLeg[0].viec === 'HOC' && cvLeg[0].qd_file_id === 'lg_qd' && cvLeg[0].loai_qd === 'docx', 'Legacy: BC không có TTQT_loai_file + QĐ .docx không dấu cùng thư mục 1 hồ sơ → ghép HOC, không sinh can_xem');

  // 10. Mốc thời gian xuất (Doc_Xuat_Tu_Dong): file sửa TRƯỚC mốc xuất hệ thống không kích hoạt
  const mocSauQD = new Date(Date.now() - 1200000).toISOString();
  const cvMoc = await chay('Chia_Viec.js', {
    Chon_File: cFiles,
    Doc_Xuat_Tu_Dong: [{ dossier_id: 'TEST-C', loai: 'QD', thoi_diem: mocSauQD }],
  }, cTai);
  kiem(cvMoc.length === 0, 'Mốc thời gian xuất: QĐ sửa trước mốc xuất WF-C3 không kích hoạt tự học');

  // 11. Tương thích ngược luồng cũ: Tao_Log_Truoc, Viec_C2, Viec_C3, Tao_Run_Log
  const lt = await chay('Tao_Log_Truoc.js', {}, cv);
  kiem(lt.length === cv.length && lt.filter(function (r) { return r.trang_thai === 'dang_xuat'; }).length === 2 && lt.filter(function (r) { return r.trang_thai === 'can_xem'; }).length === 2, 'Run_Log trước luồng cũ: 2 dang_xuat, 2 can_xem');
  const m2 = { Lap_Tim_Thu_Muc: [{ cho_phut: 0 }], Doc_Run_Log: lt, Tim_File: chon.map(function (f) { return { id: f.id, name: f.name, modifiedTime: f.khoa.split('@')[1] }; }) };
  kiem((await chay('Chon_File.js', m2)).length === 0, 'Lượt sau: mọi phiên bản file đã ghi Run_Log không được chọn lại');
  const v2 = await chay('Viec_C2.js', { Chia_Viec: cv }), v3 = await chay('Viec_C3.js', { Chia_Viec: cv });
  kiem(v2.length === 1 && v2[0].file_id === 'b1' && v3.length === 1 && v3[0].bc_file_id === 'a3', 'Nhánh WF-C2, WF-C3 nhận đúng việc');
  const kq = await chay('Tao_Run_Log.js', { Viec_C3: v3 }, [{ error: { message: 'Workflow chưa publish' } }], 'Goi_WF_C3');
  kiem(kq[0].trang_thai === 'loi' && kq[0].dossier_id === 'TEST-A' && kq[0].node === 'Goi_WF_C3' && /chưa publish/.test(kq[0].ghi_chu), 'Lỗi khi gọi WF-C3: Run_Log trang_thai loi, giữ mã hồ sơ');
  const kq2 = await chay('Tao_Run_Log.js', { Viec_C2: v2 }, [{ dossier_id: 'TEST-B', trang_thai: 'xong', ghi_chu: 'đã xuất' }], 'Goi_WF_C2');
  kiem(kq2[0].trang_thai === 'xong' && /WF-C2: đã xuất/.test(kq2[0].ghi_chu) && !/file [\w-]+@/.test(kq2[0].ghi_chu), 'Kết quả WF-C2 ghi lại, không lẫn khóa file');

  console.log('Thử WF-H theo dõi thư mục Hoàn chỉnh: ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
