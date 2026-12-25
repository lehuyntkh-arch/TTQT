// Thử WF-H_Theo_Doi_Hoan_Chinh (rà soát kho Đ15) trên dữ liệu tự dựng, không gắn hồ sơ thật:
// tìm thư mục "Hoàn chỉnh" (cả dạng chữ dựng sẵn và tổ hợp), chọn file chưa xử lý và đã ổn định, đọc dấu hồ sơ,
// chia việc WF-C2 / WF-C3, ghi Run_Log trước khi gọi để không gọi lại, ghi kết quả.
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
const xlsx = function (dau, maTTC) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  if (dau) z.file('docProps/custom.xml', '<Properties><property name="TTQT_ma_ho_so"><vt:lpwstr>' + dau + '</vt:lpwstr></property></Properties>');
  z.file('xl/sharedStrings.xml', '<sst><si><t>ma_ho_so</t></si><si><t>' + (maTTC || '') + '</t></si></sst>');
  z.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="2"><c r="B2" t="s"><v>0</v></c><c r="E2" t="s"><v>1</v></c></row></sheetData></worksheet>');
  return z.generate({ type: 'nodebuffer' });
};
const docx = function (dau) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  if (dau) z.file('docProps/custom.xml', '<Properties><property name="TTQT_ma_ho_so"><vt:lpwstr>' + dau + '</vt:lpwstr></property></Properties>');
  z.file('word/document.xml', '<w:document/>');
  return z.generate({ type: 'nodebuffer' });
};

(async function () {
  // 1. Tên thư mục: mặc định có cả dạng NFC, NFD; Config thay tên
  const t1 = (await chay('Lap_Tim_Thu_Muc.js', { Doc_Config: [] }))[0];
  kiem(t1.q.indexOf("name = 'Hoàn chỉnh'".normalize('NFC')) > 0 && t1.q.indexOf("'" + 'Hoàn chỉnh'.normalize('NFD') + "'") > 0 && t1.cho_phut === 10, 'Thư mục mặc định "Hoàn chỉnh" (NFC, NFD), chờ 10 phút');
  const t2 = (await chay('Lap_Tim_Thu_Muc.js', { Doc_Config: [{ key: 'HOAN_CHINH_TEN_THU_MUC', value: "HC, Ban cuoi's" }, { key: 'HOAN_CHINH_CHO_PHUT', value: '5' }] }))[0];
  kiem(/name = 'HC'/.test(t2.q) && /Ban cuoi\\'s/.test(t2.q) && !/Hoàn chỉnh/.test(t2.q) && t2.cho_phut === 5, 'Config đổi tên thư mục, thời gian chờ; nháy đơn được thoát');
  kiem((await chay('Lap_Tim_File.js', {}, [])).length === 0, 'Không có thư mục "Hoàn chỉnh": dừng');
  const tf = (await chay('Lap_Tim_File.js', {}, [{ id: 'tm1', modifiedTime: '2026-12-01' }, { id: 'tm2', trashed: true }]))[0];
  kiem(/'tm1' in parents/.test(tf.q) && !/tm2/.test(tf.q), 'Tìm file trong thư mục, bỏ thư mục đã xóa');

  // 2. Chọn file: bỏ phiên bản đã có trong Run_Log, bỏ file vừa sửa, bỏ file tạm ~$
  const cu = new Date(Date.now() - 3600000).toISOString(), moi = new Date(Date.now() - 60000).toISOString();
  const tim = [
    { id: 'f1', name: 'PL hoan chinh.xlsx', modifiedTime: cu },
    { id: 'f2', name: 'BC.docx', modifiedTime: cu },
    { id: 'f3', name: 'dang sua.xlsx', modifiedTime: moi },
    { id: 'f4', name: '~$BC.docx', modifiedTime: cu },
    { id: 'f5', name: 'da xu ly.xlsx', modifiedTime: cu },
    { id: 'f6', name: 'ghi chu.pdf', modifiedTime: cu }
  ];
  const rl = [{ workflow: 'WF-H_Theo_Doi_Hoan_Chinh', ghi_chu: 'file f5@' + cu + ' | da xu ly.xlsx | gọi WF-C2' }, { workflow: 'WF-C2_Xuat_Bao_Cao', ghi_chu: 'file f1@' + cu }];
  const m = { Lap_Tim_Thu_Muc: [{ cho_phut: 10 }], Doc_Run_Log: rl, Tim_File: tim };
  kiem((await chay("Chon_File.js", { ...m, Tim_File: [{id:"old",name:"cu.xlsx",modifiedTime:new Date(Date.now()-91*86400000).toISOString()}] })).length === 0, "Không gọi lại bản cũ sau dọn nhật ký 90 ngày");
  const cf = await chay('Chon_File.js', m);
  kiem(cf.map(function (x) { return x.id; }).sort().join(',') === 'f1,f2', 'Chọn f1, f2; bỏ file vừa sửa, file tạm, file đã xử lý, file không phải xlsx/docx (có ' + cf.map(function (x) { return x.id; }).join(',') + ')');
  kiem(cf.filter(function (x) { return x.id === 'f2'; })[0].loai === 'BC' && cf.filter(function (x) { return x.id === 'f1'; })[0].loai === 'PL', 'Loại theo đuôi file: docx = BC, xlsx = PL');

  // 3. Chia việc: hồ sơ A có phụ lục + báo cáo → WF-C3; hồ sơ B chỉ phụ lục (dấu ở sheet Thong_Tin_Chung) → WF-C2; file không dấu → can_xem
  const bin = function (buf) { return { data: { buf: buf } }; };
  const chon = [
    { id: 'a1', name: 'PL A cu.xlsx', loai: 'PL', khoa: 'a1@1', modifiedTime: '1' },
    { id: 'a2', name: 'PL A.xlsx', loai: 'PL', khoa: 'a2@2', modifiedTime: '2' },
    { id: 'a3', name: 'BC A.docx', loai: 'BC', khoa: 'a3@3', modifiedTime: '3' },
    { id: 'b1', name: 'PL B.xlsx', loai: 'PL', khoa: 'b1@4', modifiedTime: '4' },
    { id: 'x1', name: 'la.docx', loai: 'BC', khoa: 'x1@5', modifiedTime: '5' },
    { id: 'x2', name: 'hong.xlsx', loai: 'PL', khoa: 'x2@6', modifiedTime: '6' }
  ];
  const tai = [
    { json: chon[0], binary: bin(xlsx('TEST-A')) }, { json: chon[1], binary: bin(xlsx('TEST-A')) }, { json: chon[2], binary: bin(docx('TEST-A')) },
    { json: chon[3], binary: bin(xlsx('', 'TEST-B')) }, { json: chon[4], binary: bin(docx('')) }, { json: { error: 'x' } }
  ];
  const cv = await chay('Chia_Viec.js', { Chon_File: chon }, tai);
  const a = cv.filter(function (v) { return v.dossier_id === 'TEST-A'; }), b = cv.filter(function (v) { return v.dossier_id === 'TEST-B'; }), g = cv.filter(function (v) { return v.viec === 'ghi'; });
  kiem(a.length === 1 && a[0].viec === 'C3' && a[0].bc_file_id === 'a3' && a[0].pl_file_id === 'a2' && a[0].khoa.length === 3, 'Hồ sơ có báo cáo: một lần gọi WF-C3, báo cáo + phụ lục mới nhất, đánh dấu cả 3 file');
  kiem(b.length === 1 && b[0].viec === 'C2' && b[0].file_id === 'b1', 'Hồ sơ chỉ có phụ lục (dấu ở Thong_Tin_Chung): gọi WF-C2');
  kiem(g.length === 2 && g.every(function (v) { return !v.dossier_id; }) && /không tải được/.test(g[1].ghi_chu), 'File không dấu, không tải được: ghi Run_Log, không gọi');

  // Giới hạn 3 lần gọi mỗi lượt
  const nhieu = [], taiN = [];
  for (let i = 0; i < 5; i++) { const f = { id: 'n' + i, name: 'n' + i + '.xlsx', loai: 'PL', khoa: 'n' + i + '@1', modifiedTime: '1' }; nhieu.push(f); taiN.push({ json: f, binary: bin(xlsx('TEST-N' + i)) }); }
  kiem((await chay('Chia_Viec.js', { Chon_File: nhieu }, taiN)).length === 3, 'Tối đa 3 lần gọi mỗi lượt, hồ sơ còn lại để lượt sau');

  // 4. Ghi Run_Log trước khi gọi: khóa đọc lại được ở Chon_File
  const lt = await chay('Tao_Log_Truoc.js', {}, cv);
  kiem(lt.length === cv.length && lt.filter(function (r) { return r.trang_thai === 'dang_xuat'; }).length === 2 && lt.filter(function (r) { return r.trang_thai === 'can_xem'; }).length === 2, 'Run_Log trước: 2 dang_xuat, 2 can_xem');
  const m2 = { Lap_Tim_Thu_Muc: [{ cho_phut: 0 }], Doc_Run_Log: lt, Tim_File: chon.map(function (f) { return { id: f.id, name: f.name, modifiedTime: f.khoa.split('@')[1] }; }) };
  kiem((await chay('Chon_File.js', m2)).length === 0, 'Lượt sau: mọi phiên bản file đã ghi Run_Log không được chọn lại');

  // 5. Việc từng nhánh, kết quả
  const v2 = await chay('Viec_C2.js', { Chia_Viec: cv }), v3 = await chay('Viec_C3.js', { Chia_Viec: cv });
  kiem(v2.length === 1 && v2[0].file_id === 'b1' && v3.length === 1 && v3[0].bc_file_id === 'a3', 'Nhánh WF-C2, WF-C3 nhận đúng việc');
  const kq = await chay('Tao_Run_Log.js', { Viec_C3: v3 }, [{ error: { message: 'Workflow chưa publish' } }], 'Goi_WF_C3');
  kiem(kq[0].trang_thai === 'loi' && kq[0].dossier_id === 'TEST-A' && kq[0].node === 'Goi_WF_C3' && /chưa publish/.test(kq[0].ghi_chu), 'Lỗi khi gọi: Run_Log trang_thai loi, giữ mã hồ sơ');
  const kq2 = await chay('Tao_Run_Log.js', { Viec_C2: v2 }, [{ dossier_id: 'TEST-B', trang_thai: 'xong', ghi_chu: 'đã xuất' }], 'Goi_WF_C2');
  kiem(kq2[0].trang_thai === 'xong' && /WF-C2: đã xuất/.test(kq2[0].ghi_chu) && !/file [\w-]+@/.test(kq2[0].ghi_chu), 'Kết quả WF-C2 ghi lại, không lẫn khóa file');

  console.log('Thử WF-H theo dõi thư mục Hoàn chỉnh: ' + (loi ? loi + ' lỗi' : 'không lỗi'));
  process.exit(loi ? 1 : 0);
})().catch(function (e) { console.log('LỖI ' + e.stack); process.exit(1); });
