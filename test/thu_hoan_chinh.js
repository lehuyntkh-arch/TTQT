// Thử WF-H_Theo_Doi_Hoan_Chinh (Đ15 + tu_hoc_tu_dong B3) trên dữ liệu tự dựng, không gắn hồ sơ thật:
// - Mốc xuất theo schema thật của Xuat_Tu_Dong (trang_thai/luc_xong/file_phu_luc/nhom) và Run_Log WF-C2/WF-C3 (bỏ lượt lỗi).
// - Bắt buộc mốc WF-C3 xác minh được cho QĐ PDF (Q3B) và QĐ DOCX không dấu (legacy).
// - Kiểm đúng cặp Q6A (STC: BC Phòng + QĐ STC; UBND: BC Tổ thẩm tra + QĐ UBND) + ca âm lệch cặp & thiếu thẩm quyền.
// - Hai lượt quét đồng thời (sau dang_hoc vs cùng snapshot trước ghi), chống bỏ đói khi > 3 bộ (cho_hoc/loi_hoc) + không chặn luồng xuất.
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

const xlsx = function (dau, maTTC, loai, thamQuyen) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  if (dau) {
    let props = '<property pid="2" name="TTQT_ma_ho_so"><vt:lpwstr>' + dau + '</vt:lpwstr></property>';
    if (loai) props += '<property pid="3" name="TTQT_loai_file"><vt:lpwstr>' + loai + '</vt:lpwstr></property>';
    z.file('docProps/custom.xml', '<Properties xmlns:vt="vt">' + props + '</Properties>');
  }
  const ss = ['ma_ho_so', maTTC || '', 'tham_quyen', thamQuyen || ''];
  z.file('xl/sharedStrings.xml', '<sst>' + ss.map(function (s) { return '<si><t>' + s + '</t></si>'; }).join('') + '</sst>');
  z.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData>' +
    '<row r="2"><c r="B2" t="s"><v>0</v></c><c r="E2" t="s"><v>1</v></c></row>' +
    '<row r="3"><c r="B3" t="s"><v>2</v></c><c r="E3" t="s"><v>3</v></c></row>' +
    '</sheetData></worksheet>');
  return z.generate({ type: 'nodebuffer' });
};
const docx = function (dau, loai, pfx, text) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  if (dau) {
    const p = pfx ? 'cp:' : '', v = pfx ? 'v:' : 'vt:';
    let props = '<' + p + 'property pid="2" name="TTQT_ma_ho_so"><' + v + 'lpwstr>' + dau + '</' + v + 'lpwstr></' + p + 'property>';
    if (loai) props += '<' + p + 'property pid="3" name="TTQT_loai_file"><' + v + 'lpwstr>' + loai + '</' + v + 'lpwstr></' + p + 'property>';
    z.file('docProps/custom.xml', '<' + p + 'Properties>' + props + '</' + p + 'Properties>');
  }
  z.file('word/document.xml', '<w:document><w:body><w:p><w:r><w:t>' + (text || '') + '</w:t></w:r></w:p></w:body></w:document>');
  return z.generate({ type: 'nodebuffer' });
};
const bin = function (buf) { return { data: { buf: buf } }; };

const TXT_BC_STC = 'BÁO CÁO THẨM TRA QUYẾT TOÁN - Kính trình: Giám đốc Sở Tài chính';
const TXT_QD_STC = 'QUYẾT ĐỊNH Số 12/QĐ-STC của Giám đốc Sở Tài chính';
const TXT_BC_UBND = 'BÁO CÁO THẨM TRA CỦA TỔ THẨM TRA - Kính trình: Ủy ban nhân dân tỉnh';
const TXT_QD_UBND = 'QUYẾT ĐỊNH Số 34/QĐ-UBND của Chủ tịch Ủy ban nhân dân tỉnh';

(async function () {
  // 1. Tên thư mục, thời gian chờ, loại trừ Ket_Qua và quét thêm PDF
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
  kiem(/'tm1' in parents/.test(tf.q) && !/tm2/.test(tf.q) && !/folder_kq/.test(tf.q) && /application\/pdf/.test(tf.q), 'Tìm file: bỏ thư mục đã xóa, loại Ket_Qua, quét thêm metadata PDF');

  // 2. Chọn file: bỏ đã xuất, vừa sửa, ~$, Ket_Qua, không tải PDF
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
  kiem(cf.map(function (x) { return x.id; }).sort().join(',') === 'f1,f2', 'Chọn f1, f2; bỏ vừa sửa, tạm, đã xử lý, PDF, Ket_Qua');

  // 3. Điểm dừng 1 (PL -> C2), Điểm dừng 2 (PL+BC -> C3), file không dấu/lỗi -> can_xem, tối đa 3 xuất
  const chon = [
    { id: 'a1', name: 'PL A cu.xlsx', loai: 'PL', khoa: 'a1@2026-12-20T01:00:00.000Z', modifiedTime: '2026-12-20T01:00:00.000Z', la_moi: true },
    { id: 'a2', name: 'PL A.xlsx', loai: 'PL', khoa: 'a2@2026-12-20T02:00:00.000Z', modifiedTime: '2026-12-20T02:00:00.000Z', la_moi: true },
    { id: 'a3', name: 'BC A.docx', loai: 'BC', khoa: 'a3@2026-12-20T03:00:00.000Z', modifiedTime: '2026-12-20T03:00:00.000Z', la_moi: true },
    { id: 'b1', name: 'PL B.xlsx', loai: 'PL', khoa: 'b1@2026-12-20T04:00:00.000Z', modifiedTime: '2026-12-20T04:00:00.000Z', la_moi: true },
    { id: 'x1', name: 'la.docx', loai: 'BC', khoa: 'x1@2026-12-20T05:00:00.000Z', modifiedTime: '2026-12-20T05:00:00.000Z', la_moi: true },
    { id: 'x2', name: 'hong.xlsx', loai: 'PL', khoa: 'x2@2026-12-20T06:00:00.000Z', modifiedTime: '2026-12-20T06:00:00.000Z', la_moi: true },
  ];
  const tai = [
    { json: chon[0], binary: bin(xlsx('TEST-A', '', 'PL', 'STC')) }, { json: chon[1], binary: bin(xlsx('TEST-A', '', 'PL', 'STC')) }, { json: chon[2], binary: bin(docx('TEST-A', 'BC', false, TXT_BC_STC)) },
    { json: chon[3], binary: bin(xlsx('', 'TEST-B', '', 'STC')) }, { json: chon[4], binary: bin(docx('')) }, { json: { error: 'x' } },
  ];
  const cv = await chay('Chia_Viec.js', { Chon_File: chon }, tai);
  const a = cv.filter(function (v) { return v.dossier_id === 'TEST-A'; }), b = cv.filter(function (v) { return v.dossier_id === 'TEST-B'; }), g = cv.filter(function (v) { return v.viec === 'ghi'; });
  kiem(a.length === 1 && a[0].viec === 'C3' && a[0].bc_file_id === 'a3' && a[0].pl_file_id === 'a2' && a[0].khoa.length === 3, 'Điểm dừng 2: PL+BC → gọi WF-C3, không gọi nhánh học');
  kiem(b.length === 1 && b[0].viec === 'C2' && b[0].file_id === 'b1', 'Điểm dừng 1: chỉ PL (dấu Thong_Tin_Chung) → gọi WF-C2');
  kiem(g.length === 2 && g.every(function (v) { return !v.dossier_id; }) && /không tải được/.test(g[1].ghi_chu), 'File không dấu/không tải được → ghi can_xem');

  const nhieu = [], taiN = [];
  for (let i = 0; i < 5; i++) { const f = { id: 'n' + i, name: 'n' + i + '.xlsx', loai: 'PL', khoa: 'n' + i + '@2026-12-20T01:00:00.000Z', modifiedTime: '2026-12-20T01:00:00.000Z', la_moi: true }; nhieu.push(f); taiN.push({ json: f, binary: bin(xlsx('TEST-N' + i, '', 'PL', 'STC')) }); }
  kiem((await chay('Chia_Viec.js', { Chon_File: nhieu }, taiN)).length === 3, 'Tối đa 3 lần gọi xuất mỗi lượt');

  // 4. Bộ đủ 3 nhóm C (STC: BC Phòng + QĐ STC, QĐ dùng tiền tố cp:/v:) + mốc xuất thật Xuat_Tu_Dong & Run_Log WF-C2/WF-C3
  const tMocC1 = new Date(Date.now() - 10800000).toISOString();
  const tPL = new Date(Date.now() - 9000000).toISOString();
  const tMocC2 = new Date(Date.now() - 7200000).toISOString();
  const tBC = new Date(Date.now() - 5400000).toISOString();
  const tMocC3 = new Date(Date.now() - 4500000).toISOString();
  const tQD = new Date(Date.now() - 3600000).toISOString();
  const tQD2 = new Date(Date.now() - 1800000).toISOString();
  const tSauHet = new Date(Date.now() - 900000).toISOString();

  const xtdC = [{ dossier_id: 'TEST-C', trang_thai: 'xong', luc_xong: tMocC1, file_phu_luc: 'PhuLuc_TEST-C.xlsx [idPL]', nhom: 'C' }];
  const rlMocC = [
    { workflow: 'WF-C2_Xuat_Bao_Cao', dossier_id: 'TEST-C', trang_thai: 'xong', thoi_diem: tMocC2, ghi_chu: 'Phụ lục hoàn chỉnh: PL [c_pl], thẩm quyền STC | BaoCao_Phong_TEST-C.docx' },
    { workflow: 'WF-C3_Xuat_Quyet_Dinh', dossier_id: 'TEST-C', trang_thai: 'xong', thoi_diem: tMocC3, ghi_chu: 'Báo cáo hoàn chỉnh: BC [c_bc] | Phụ lục hoàn chỉnh: PL [c_pl], thẩm quyền STC | DuThao_QD_STC_TEST-C.docx' },
  ];
  const cFiles = [
    { id: 'c_pl', name: 'PhuLuc_C.xlsx', loai: 'PL', parents: ['tmC'], modifiedTime: tPL, khoa: 'c_pl@' + tPL, la_moi: false },
    { id: 'c_bc', name: 'BaoCao_Phong_C.docx', loai: 'BC', parents: ['tmC'], modifiedTime: tBC, khoa: 'c_bc@' + tBC, la_moi: false },
    { id: 'c_qd', name: 'QuyetDinh_STC_C.docx', loai: 'BC', parents: ['tmC'], modifiedTime: tQD, khoa: 'c_qd@' + tQD, la_moi: true },
  ];
  const cTai = [
    { json: cFiles[0], binary: bin(xlsx('TEST-C', '', 'PL', 'STC')) },
    { json: cFiles[1], binary: bin(docx('TEST-C', 'BC', false, TXT_BC_STC)) },
    { json: cFiles[2], binary: bin(docx('TEST-C', 'QD', true, TXT_QD_STC)) },
  ];
  const cvC = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC, Doc_Xuat_Tu_Dong: xtdC }, cTai);
  kiem(cvC.length === 1 && cvC[0].viec === 'HOC' && cvC[0].loai_qd === 'docx' && cvC[0].tham_quyen === 'STC' && cvC[0].ghi_de === false, 'Nhóm C đủ bộ 3 đúng cặp (STC + BC Phòng + QĐ STC, mốc thật): gọi HOC, KHÔNG can_xem, KHÔNG gọi C3');
  const vhC = await chay('Viec_Hoc.js', { Chia_Viec: cvC });
  const bo3C = 'TEST-C|c_pl@' + tPL + '|c_bc@' + tBC + '|c_qd@' + tQD;
  kiem(
    vhC.length === 1 && vhC[0].dossier_id === 'TEST-C' && vhC[0].pl_file_id === 'c_pl' && vhC[0].pl_modified_time === tPL &&
    vhC[0].bc_file_id === 'c_bc' && vhC[0].bc_modified_time === tBC && vhC[0].qd_file_id === 'c_qd' && vhC[0].qd_modified_time === tQD &&
    vhC[0].loai_qd === 'docx' && vhC[0].bo3_key === bo3C && vhC[0].ghi_de === false,
    'Payload bàn giao B4 (Viec_Hoc) đủ 10 trường chuẩn hóa'
  );

  // 4b. Mốc xuất schema thật: PL sửa trước luc_xong ở Xuat_Tu_Dong -> KHÔNG trả HOC; nhưng lượt lỗi không chặn!
  const cvMocPLChan = await chay('Chia_Viec.js', {
    Chon_File: cFiles,
    Doc_Run_Log: rlMocC,
    Doc_Xuat_Tu_Dong: [{ dossier_id: 'TEST-C', trang_thai: 'xong', luc_xong: tSauHet, file_phu_luc: 'PhuLuc_TEST-C.xlsx [idPL]', nhom: 'C' }],
  }, cTai);
  kiem(cvMocPLChan.length === 0, 'Mốc Xuat_Tu_Dong thật (trang_thai=xong, luc_xong sau PL): chặn không trả HOC');

  const cvMocLoiBo = await chay('Chia_Viec.js', {
    Chon_File: cFiles,
    Doc_Run_Log: rlMocC.concat([
      { workflow: 'WF-C2_Xuat_Bao_Cao', dossier_id: 'TEST-C', trang_thai: 'loi', thoi_diem: tSauHet, ghi_chu: 'lỗi tạm' },
      { workflow: 'WF-C3_Xuat_Quyet_Dinh', dossier_id: 'TEST-C', trang_thai: 'loi', thoi_diem: tSauHet, ghi_chu: 'lỗi tạm' },
    ]),
    Doc_Xuat_Tu_Dong: xtdC.concat([{ dossier_id: 'TEST-C', trang_thai: 'loi', luc_xong: tSauHet, file_phu_luc: 'PhuLuc_TEST-C.xlsx [idPL]', nhom: 'C' }]),
  }, cTai);
  kiem(cvMocLoiBo.length === 1 && cvMocLoiBo[0].viec === 'HOC', 'Lượt lỗi ở Xuat_Tu_Dong và Run_Log WF-C2/WF-C3 KHÔNG được lấy làm mốc');

  const cvMocC3Chan = await chay('Chia_Viec.js', {
    Chon_File: cFiles,
    Doc_Run_Log: rlMocC.concat([{ workflow: 'WF-C3_Xuat_Quyet_Dinh', dossier_id: 'TEST-C', trang_thai: 'xong', thoi_diem: tSauHet, ghi_chu: 'xuất lại QĐ' }]),
    Doc_Xuat_Tu_Dong: xtdC,
  }, cTai);
  kiem(cvMocC3Chan.length === 0, 'Mốc Run_Log WF-C3 thật (trang_thai=xong sau QĐ): chặn không trả HOC');

  // 5. Ca âm Q6A: nhóm C lệch BC Tổ / QĐ UBND; nhóm A/B lệch BC Phòng / QĐ STC; thiếu thẩm quyền -> giữ chờ, KHÔNG gọi HOC
  const cThieuVaiBC = [cTai[0], { json: cFiles[1], binary: bin(docx('TEST-C', 'BC', false, 'Báo cáo chưa rõ cấp')) }, cTai[2]];
  const cThieuVaiQD = [cTai[0], cTai[1], { json: cFiles[2], binary: bin(docx('TEST-C', 'QD', false, 'Quyết định chưa rõ cấp')) }];
  const hoSoC = { Chon_File: cFiles, Doc_Run_Log: rlMocC, Doc_Xuat_Tu_Dong: xtdC };
  kiem((await chay('Chia_Viec.js', hoSoC, cThieuVaiBC)).length === 0, 'Q6A: chưa xác minh vai trò BC thì giữ chờ');
  kiem((await chay('Chia_Viec.js', hoSoC, cThieuVaiQD)).length === 0, 'Q6A: chưa xác minh cấp QĐ DOCX thì giữ chờ');
  const cLechBC = [cTai[0], { json: cFiles[1], binary: bin(docx('TEST-C', 'BC', false, TXT_BC_UBND)) }, cTai[2]];
  kiem((await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC, Doc_Xuat_Tu_Dong: xtdC }, cLechBC)).length === 0, 'Ca âm Q6A: nhóm C (STC) có BC Tổ thẩm tra → KHÔNG gọi HOC');
  const cLechQD = [cTai[0], cTai[1], { json: cFiles[2], binary: bin(docx('TEST-C', 'QD', false, TXT_QD_UBND)) }];
  kiem((await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC, Doc_Xuat_Tu_Dong: xtdC }, cLechQD)).length === 0, 'Ca âm Q6A: nhóm C (STC) có QĐ UBND → KHÔNG gọi HOC');

  const rlMocAB = [
    { workflow: 'WF-C2_Xuat_Bao_Cao', dossier_id: 'TEST-AB', trang_thai: 'xong', thoi_diem: tMocC2, ghi_chu: 'Phụ lục hoàn chỉnh: PL [ab_pl], thẩm quyền UBND | BaoCao_ToThamTra_TEST-AB.docx' },
    { workflow: 'WF-C3_Xuat_Quyet_Dinh', dossier_id: 'TEST-AB', trang_thai: 'xong', thoi_diem: tMocC3, ghi_chu: 'Báo cáo hoàn chỉnh: BC [ab_bc] | Phụ lục hoàn chỉnh: PL [ab_pl], thẩm quyền UBND | DuThao_QD_UBND_TEST-AB.docx' },
  ];
  const abFiles3 = [
    { id: 'ab_pl', name: 'PhuLuc_AB.xlsx', loai: 'PL', parents: ['tmAB'], modifiedTime: tPL, khoa: 'ab_pl@' + tPL, la_moi: false },
    { id: 'ab_bc', name: 'BaoCao_AB.docx', loai: 'BC', parents: ['tmAB'], modifiedTime: tBC, khoa: 'ab_bc@' + tBC, la_moi: false },
    { id: 'ab_qd', name: 'QuyetDinh_AB.docx', loai: 'BC', parents: ['tmAB'], modifiedTime: tQD, khoa: 'ab_qd@' + tQD, la_moi: true },
  ];
  const abLechBC = [
    { json: abFiles3[0], binary: bin(xlsx('TEST-AB', '', 'PL', 'UBND')) },
    { json: abFiles3[1], binary: bin(docx('TEST-AB', 'BC', false, TXT_BC_STC)) },
    { json: abFiles3[2], binary: bin(docx('TEST-AB', 'QD', false, TXT_QD_UBND)) },
  ];
  kiem((await chay('Chia_Viec.js', { Chon_File: abFiles3, Doc_Run_Log: rlMocAB }, abLechBC)).length === 0, 'Ca âm Q6A: nhóm A/B (UBND) có BC Phòng (STC) → KHÔNG gọi HOC');
  const abLechQD = [
    { json: abFiles3[0], binary: bin(xlsx('TEST-AB', '', 'PL', 'UBND')) },
    { json: abFiles3[1], binary: bin(docx('TEST-AB', 'BC', false, TXT_BC_UBND)) },
    { json: abFiles3[2], binary: bin(docx('TEST-AB', 'QD', false, TXT_QD_STC)) },
  ];
  kiem((await chay('Chia_Viec.js', { Chon_File: abFiles3, Doc_Run_Log: rlMocAB }, abLechQD)).length === 0, 'Ca âm Q6A: nhóm A/B (UBND) có QĐ STC → KHÔNG gọi HOC');
  const abThieuTQ = [
    { json: abFiles3[0], binary: bin(xlsx('TEST-NOTQ', '', 'PL', '')) },
    { json: abFiles3[1], binary: bin(docx('TEST-NOTQ', 'BC', false, TXT_BC_UBND)) },
    { json: abFiles3[2], binary: bin(docx('TEST-NOTQ', 'QD', false, TXT_QD_UBND)) },
  ];
  kiem((await chay('Chia_Viec.js', { Chon_File: abFiles3 }, abThieuTQ)).length === 0, 'Ca âm Q6A: thiếu thẩm quyền hồ sơ → giữ chờ, không suy từ tên tùy ý');

  // 6. Hai lượt quét đồng thời (sau dang_hoc vs cùng snapshot trước ghi), stub cho_hoc, loi_hoc, da_hoc, đổi 1 thành phần
  const logTruocHoc = await chay('Tao_Log_Truoc.js', {}, cvC);
  kiem(logTruocHoc.length === 1 && logTruocHoc[0].trang_thai === 'dang_hoc' && logTruocHoc[0].ghi_chu.indexOf('bo3 ' + bo3C) === 0 && !/file /.test(logTruocHoc[0].ghi_chu), 'Tao_Log_Truoc HOC ghi dang_hoc + bo3_key, không ghi khóa file luồng xuất');
  // 6a. Lượt 2 đọc SAU khi lượt 1 ghi dang_hoc -> chặn
  const cvCChongSau = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC.concat(logTruocHoc), Doc_Xuat_Tu_Dong: xtdC }, cTai);
  kiem(cvCChongSau.length === 0, 'Lượt quét sau khi đã ghi dang_hoc: chặn gọi lặp cùng bo3_key');
  // 6b. Hai lượt quét đọc CÙNG MỘT SNAPSHOT Run_Log trước khi ghi dang_hoc -> cả 2 phát cùng bo3_key (bằng chứng cần khóa idempotent ở B4)
  const snapA = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC, Doc_Xuat_Tu_Dong: xtdC }, cTai);
  const snapB = await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC, Doc_Xuat_Tu_Dong: xtdC }, cTai);
  kiem(snapA.length === 1 && snapB.length === 1 && snapA[0].bo3_key === snapB[0].bo3_key, 'Hai lượt đọc cùng snapshot trước ghi: phát cùng bo3_key (xác nhận cần khóa idempotent ở B4)');

  const stubRa = await chay('Goi_WF_Hoc.js', {}, vhC);
  kiem(stubRa.length === 1 && stubRa[0].trang_thai === 'cho_hoc' && stubRa[0].bo3_key === bo3C, 'Stub Goi_WF_Hoc trả cho_hoc, không ghi da_hoc giả');
  const logSauStub = await chay('Tao_Run_Log.js', { Viec_Hoc: vhC }, stubRa, 'Goi_WF_Hoc');
  kiem(logSauStub[0].trang_thai === 'cho_hoc' && logSauStub[0].ghi_chu.indexOf('bo3 ' + bo3C) === 0, 'Tao_Run_Log ghi cho_hoc kèm bo3_key');
  kiem((await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC.concat(logTruocHoc, logSauStub), Doc_Xuat_Tu_Dong: xtdC }, cTai)).length === 1, 'Sau cho_hoc (stub B3), lượt sau vẫn giữ bộ 3 đang chờ xử lý');

  const logLoiHoc = await chay('Tao_Run_Log.js', { Viec_Hoc: vhC }, [{ error: { message: 'timeout B4' } }], 'Goi_WF_Hoc');
  kiem(logLoiHoc[0].trang_thai === 'loi_hoc' && /timeout B4/.test(logLoiHoc[0].ghi_chu), 'Lỗi Goi_WF_Hoc ghi loi_hoc');
  kiem((await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC.concat(logTruocHoc, logLoiHoc), Doc_Xuat_Tu_Dong: xtdC }, cTai)).length === 1, 'Sau loi_hoc, lượt sau tự thử lại');

  const logDaHoc = await chay('Tao_Run_Log.js', { Viec_Hoc: vhC }, [{ dossier_id: 'TEST-C', bo3_key: bo3C, trang_thai: 'da_hoc', ghi_chu: 'xong' }], 'Goi_WF_Hoc');
  kiem((await chay('Chia_Viec.js', { Chon_File: cFiles, Doc_Run_Log: rlMocC.concat(logTruocHoc, logDaHoc), Doc_Xuat_Tu_Dong: xtdC }, cTai)).length === 0, 'Sau da_hoc: cùng bo3_key không gọi lặp');

  const cFiles2 = [cFiles[0], cFiles[1], { id: 'c_qd', name: 'QuyetDinh_STC_C.docx', loai: 'BC', parents: ['tmC'], modifiedTime: tQD2, khoa: 'c_qd@' + tQD2, la_moi: true }];
  const cTai2 = [cTai[0], cTai[1], { json: cFiles2[2], binary: bin(docx('TEST-C', 'QD', false, TXT_QD_STC)) }];
  const cvCDoi = await chay('Chia_Viec.js', { Chon_File: cFiles2, Doc_Run_Log: rlMocC.concat(logTruocHoc, logDaHoc), Doc_Xuat_Tu_Dong: xtdC }, cTai2);
  kiem(cvCDoi.length === 1 && cvCDoi[0].viec === 'HOC' && cvCDoi[0].ghi_de === true && cvCDoi[0].bo3_key !== bo3C, 'Đổi 1 thành phần sau da_hoc: tạo bo3_key mới với ghi_de = true');

  // 7. Hàng chờ > 3 bộ (5 bộ H1..H5 + 1 hồ sơ cần xuất X1): bộ đầu cho_hoc/loi_hoc không làm bỏ đói H4, H5 hay X1!
  const qFiles = [], qTai = [];
  for (let k = 1; k <= 5; k++) {
    const id = 'TEST-Q' + k, p = 'tmQ' + k;
    const f1 = { id: 'q' + k + '_pl', name: 'PL.xlsx', loai: 'PL', parents: [p], modifiedTime: tPL, khoa: 'q' + k + '_pl@' + tPL, la_moi: false };
    const f2 = { id: 'q' + k + '_bc', name: 'BC.docx', loai: 'BC', parents: [p], modifiedTime: tBC, khoa: 'q' + k + '_bc@' + tBC, la_moi: false };
    const f3 = { id: 'q' + k + '_qd', name: 'QD.docx', loai: 'BC', parents: [p], modifiedTime: tQD, khoa: 'q' + k + '_qd@' + tQD, la_moi: true };
    qFiles.push(f1, f2, f3);
    qTai.push(
      { json: f1, binary: bin(xlsx(id, '', 'PL', 'STC')) },
      { json: f2, binary: bin(docx(id, 'BC', false, TXT_BC_STC)) },
      { json: f3, binary: bin(docx(id, 'QD', false, TXT_QD_STC)) }
    );
  }
  const fX = { id: 'x_pl', name: 'PL_X.xlsx', loai: 'PL', parents: ['tmX'], modifiedTime: tPL, khoa: 'x_pl@' + tPL, la_moi: true };
  qFiles.push(fX);
  qTai.push({ json: fX, binary: bin(xlsx('TEST-X1', '', 'PL', 'STC')) });

  const luot1 = await chay('Chia_Viec.js', { Chon_File: qFiles }, qTai);
  const hoc1 = luot1.filter(function (v) { return v.viec === 'HOC'; }).map(function (v) { return v.dossier_id; });
  const xuat1 = luot1.filter(function (v) { return v.viec === 'C2'; }).map(function (v) { return v.dossier_id; });
  kiem(hoc1.join(',') === 'TEST-Q1,TEST-Q2,TEST-Q3' && xuat1.join(',') === 'TEST-X1', 'Hàng chờ > 3 bộ (lượt 1): lấy 3 bộ học đầu (Q1–Q3) và KHÔNG chặn hồ sơ cần xuất X1');

  const rlChoLoi = [
    { workflow: 'WF-H_Theo_Doi_Hoan_Chinh', dossier_id: 'TEST-Q1', trang_thai: 'cho_hoc', thoi_diem: '2026-12-29T01:00:00.000Z', ghi_chu: 'bo3 TEST-Q1|q1_pl@' + tPL + '|q1_bc@' + tBC + '|q1_qd@' + tQD + ' | cho_hoc' },
    { workflow: 'WF-H_Theo_Doi_Hoan_Chinh', dossier_id: 'TEST-Q2', trang_thai: 'cho_hoc', thoi_diem: '2026-12-29T01:01:00.000Z', ghi_chu: 'bo3 TEST-Q2|q2_pl@' + tPL + '|q2_bc@' + tBC + '|q2_qd@' + tQD + ' | cho_hoc' },
    { workflow: 'WF-H_Theo_Doi_Hoan_Chinh', dossier_id: 'TEST-Q3', trang_thai: 'loi_hoc', thoi_diem: '2026-12-29T01:02:00.000Z', ghi_chu: 'bo3 TEST-Q3|q3_pl@' + tPL + '|q3_bc@' + tBC + '|q3_qd@' + tQD + ' | loi_hoc' },
  ];
  const luot2 = await chay('Chia_Viec.js', { Chon_File: qFiles, Doc_Run_Log: rlChoLoi }, qTai);
  const hoc2 = luot2.filter(function (v) { return v.viec === 'HOC'; }).map(function (v) { return v.dossier_id; });
  kiem(hoc2.join(',') === 'TEST-Q4,TEST-Q5,TEST-Q1', 'Hàng chờ > 3 bộ (lượt 2 sau cho_hoc/loi_hoc): ưu tiên Q4, Q5 chưa thử rồi quay vòng Q1 — không bỏ đói');

  // 8. Nhóm A/B + QĐ PDF ký số (Q3B): BẮT BUỘC có mốc WF-C3 xác minh được; thiếu mốc WF-C3 không tự ghép!
  const abFiles = [
    { id: 'ab_pl', name: 'PhuLuc_AB.xlsx', loai: 'PL', parents: ['tmAB'], modifiedTime: tPL, khoa: 'ab_pl@' + tPL, la_moi: false },
    { id: 'ab_bc', name: 'BaoCao_ToThamTra_AB.docx', loai: 'BC', parents: ['tmAB'], modifiedTime: tBC, khoa: 'ab_bc@' + tBC, la_moi: true },
  ];
  const abTai = [
    { json: abFiles[0], binary: bin(xlsx('TEST-AB', '', 'PL', 'UBND')) },
    { json: abFiles[1], binary: bin(docx('TEST-AB', 'BC', false, TXT_BC_UBND)) },
  ];
  const cvABKhongMocC3 = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: abFiles,
    Doc_Run_Log: [],
    Tim_File: [{ id: 'ab_qd_pdf', name: 'QD_UBND_123.pdf', parents: ['tmAB'], modifiedTime: tQD }],
  }, abTai);
  kiem(cvABKhongMocC3.length === 1 && cvABKhongMocC3[0].viec === 'C3', 'QĐ PDF (Q3B) khi chưa có mốc WF-C3 xác minh được: KHÔNG tự ghép HOC, vẫn điểm dừng 2 (WF-C3)');

  const cvAB3 = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: abFiles,
    Doc_Run_Log: rlMocAB,
    Tim_File: [{ id: 'ab_qd_pdf', name: 'QD_UBND_123.pdf', parents: ['tmAB'], modifiedTime: tQD }],
  }, abTai);
  kiem(cvAB3.length === 1 && cvAB3[0].viec === 'HOC' && cvAB3[0].loai_qd === 'pdf' && cvAB3[0].qd_file_id === 'ab_qd_pdf' && cvAB3[0].tham_quyen === 'UBND', 'Nhóm A/B đủ bộ 3 với QĐ UBND .pdf sau mốc WF-C3: gọi HOC, loai_qd=pdf');

  // Ca âm PDF lệch cấp (hồ sơ UBND nhưng tên PDF ghi rõ STC) -> không gọi HOC
  const cvABPdfLech = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: abFiles.map(function (f) { return Object.assign({}, f, { la_moi: false }); }),
    Doc_Run_Log: rlMocAB,
    Tim_File: [{ id: 'ab_qd_stc_pdf', name: 'QD_STC_99.pdf', parents: ['tmAB'], modifiedTime: tQD }],
  }, abTai);
  kiem(cvABPdfLech.length === 0, 'Ca âm Q6A: nhóm A/B (UBND) nhưng QĐ PDF ghi rõ STC → KHÔNG gọi HOC');

  // PDF mơ hồ (2 PDF không khớp tên QĐ hoặc thư mục chung 2 hồ sơ) -> KHÔNG tự ghép
  const cvMoHo = await chay('Chia_Viec.js', {
    Lap_Tim_Thu_Muc: [{ cho_phut: 10 }],
    Chon_File: abFiles.map(function (f) { return Object.assign({}, f, { la_moi: false }); }),
    Doc_Run_Log: rlMocAB,
    Tim_File: [
      { id: 'pdf1', name: 'scan_1.pdf', parents: ['tmAB'], modifiedTime: tQD },
      { id: 'pdf2', name: 'scan_2.pdf', parents: ['tmAB'], modifiedTime: tQD2 },
    ],
  }, abTai);
  kiem(cvMoHo.length === 0, 'PDF mơ hồ (2 PDF không khớp tên QĐ): KHÔNG tự ghép');

  // 9. Legacy QĐ .docx không dấu: BẮT BUỘC có mốc WF-C3 xác minh được
  const legFiles = [
    { id: 'lg_pl', name: 'PL_cu.xlsx', loai: 'PL', parents: ['tmLeg'], modifiedTime: tPL, khoa: 'lg_pl@' + tPL, la_moi: false },
    { id: 'lg_bc', name: 'BC_cu.docx', loai: 'BC', parents: ['tmLeg'], modifiedTime: tBC, khoa: 'lg_bc@' + tBC, la_moi: false },
    { id: 'lg_qd', name: 'QD_khong_dau.docx', loai: 'BC', parents: ['tmLeg'], modifiedTime: tQD, khoa: 'lg_qd@' + tQD, la_moi: true },
  ];
  const legTai = [
    { json: legFiles[0], binary: bin(xlsx('TEST-LEG', '', '', 'STC')) },
    { json: legFiles[1], binary: bin(docx('TEST-LEG', '', false, TXT_BC_STC)) },
    { json: legFiles[2], binary: bin(docx('', '', false, TXT_QD_STC)) },
  ];
  const cvLegKhongMoc = await chay('Chia_Viec.js', { Chon_File: legFiles, Doc_Run_Log: [] }, legTai);
  kiem(cvLegKhongMoc.length === 1 && cvLegKhongMoc[0].viec === 'ghi', 'Legacy QĐ .docx không dấu khi CHƯA có mốc WF-C3: không tự đoán QĐ (ghi can_xem)');
  const cvLegCoMoc = await chay('Chia_Viec.js', {
    Chon_File: legFiles,
    Doc_Run_Log: [{ workflow: 'WF-C3_Xuat_Quyet_Dinh', dossier_id: 'TEST-LEG', trang_thai: 'xong', thoi_diem: tMocC3, ghi_chu: 'thẩm quyền STC' }],
  }, legTai);
  kiem(cvLegCoMoc.length === 1 && cvLegCoMoc[0].viec === 'HOC' && cvLegCoMoc[0].qd_file_id === 'lg_qd', 'Legacy QĐ .docx không dấu CÓ mốc WF-C3 + đúng cặp STC → ghép HOC, không sinh can_xem');

  // 10. Tương thích ngược luồng cũ: Tao_Log_Truoc, Viec_C2, Viec_C3, Tao_Run_Log
  const lt = await chay('Tao_Log_Truoc.js', {}, cv);
  kiem(lt.length === cv.length && lt.filter(function (r) { return r.trang_thai === 'dang_xuat'; }).length === 2 && lt.filter(function (r) { return r.trang_thai === 'can_xem'; }).length === 2, 'Run_Log trước luồng cũ: 2 dang_xuat, 2 can_xem');
  const m2 = { Lap_Tim_Thu_Muc: [{ cho_phut: 0 }], Doc_Run_Log: lt, Tim_File: chon.map(function (f) { return { id: f.id, name: f.name, modifiedTime: f.khoa.split('@')[1] }; }) };
  kiem((await chay('Chon_File.js', m2)).length === 0, 'Lượt sau: mọi phiên bản file đã ghi Run_Log không được chọn lại');
  const v2 = await chay('Viec_C2.js', { Chia_Viec: cv }), v3 = await chay('Viec_C3.js', { Chia_Viec: cv });
  kiem(v2.length === 1 && v2[0].file_id === 'b1' && v3.length === 1 && v3[0].bc_file_id === 'a3', 'Nhánh WF-C2, WF-C3 nhận đúng việc');
  const kq = await chay('Tao_Run_Log.js', { Viec_C3: v3 }, [{ error: { message: 'Workflow chưa publish' } }], 'Goi_WF_C3');
  kiem(kq[0].trang_thai === 'loi' && kq[0].dossier_id === 'TEST-A' && kq[0].node === 'Goi_WF_C3' && /chưa publish/.test(kq[0].ghi_chu), 'Lỗi WF-C3 ghi trang_thai loi');
  const kq2 = await chay('Tao_Run_Log.js', { Viec_C2: v2 }, [{ dossier_id: 'TEST-B', trang_thai: 'xong', ghi_chu: 'đã xuất' }], 'Goi_WF_C2');
  kiem(kq2[0].trang_thai === 'xong' && /WF-C2: đã xuất/.test(kq2[0].ghi_chu) && !/file [\w-]+@/.test(kq2[0].ghi_chu), 'Kết quả WF-C2 ghi lại, không lẫn khóa file');

  console.log('Thử WF-H theo dõi thư mục Hoàn chỉnh: ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
