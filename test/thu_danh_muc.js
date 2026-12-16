// Thử danh mục văn bản (Phụ lục 01) của WF-0 Tong_Hop_Thong_Tin → Phan_Nhom_Ho_So, SW-File Chuan_Hoa (số hiệu ký tự lạ) trên dữ liệu tự dựng.
// Quy tắc người dùng chốt 16/12/2026: Mẫu 02 nạp trước làm chuẩn; cùng số mà lệch ngày là một văn bản khi trích yếu tương đồng từ 80%;
// số đọc lỗi ký tự (ˆ ^) khớp số đúng; thiếu file KHLCNT so với mọi file gốc KHLCNT và báo từng văn bản một dòng; danh mục dài không bỏ dòng có bản gốc.
const fs = require('fs'), path = require('path');
const doc = function (p) { return fs.readFileSync(path.join(__dirname, '..', p), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const DID = 'TEST-THU';
const mk = function (m) { return function (n) { const a = (m[n] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; } }; }; };
const chay = function (f, m, inp) { inp = inp || []; return new Function('$', '$input', doc(f))(mk(m), { all: function () { return inp; }, first: function () { return inp[0] || { json: {} }; } }); };

const qd = function (so, ngay, loai, ty, them) { return Object.assign({ doc_group: 'PHAP_LY', loai_ho_so: loai, so_van_ban: so, ngay_van_ban: ngay, trich_yeu: ty, co_quan_ban_hanh: 'Cơ quan A' }, them || {}); };
const lam = function (docs, nhieu) {
  const ex = docs.map(function (d, i) { return { dossier_id: DID, ref_id: (d._ref || 'PL-THU' + String(i).padStart(3, '0')), store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: d._file || ('VB ' + i + '.pdf') }; });
  const exR = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex }).map(function (i) { return i.json; });
  const m = { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR };
  const o1 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', m);
  const o2 = chay('nodes/WF-0/Phan_Nhom_Ho_So.js', m, o1);
  const tt = {}; o2.forEach(function (i) { if (i.json.key) tt[i.json.key] = i.json.value; });
  const o3 = chay('nodes/WF-0/Loc_Thong_Tin.js', m, o2);
  let s = ''; o3.forEach(function (i) { if (i.json.key === 'danh_muc_vb_json') s = i.json.value + s; });
  for (let n = 2; n <= 8; n++) o3.forEach(function (i) { if (i.json.key === 'danh_muc_vb_json__' + n) s += i.json.value; });
  return { dm: JSON.parse(tt.danh_muc_vb_json), luu: s ? JSON.parse(s) : null };
};
const tim = function (dm, re) { return dm.ds.filter(function (v) { return re.test(String(v.so)); }); };

// 1. Mẫu 02 (ô số kèm ngày) + file gốc + dẫn chiếu đọc lỗi ký tự; KHLCNT chỉ có dẫn chiếu; KHLCNT có file mà chưa bóc được gói
const m02 = { doc_group: 'CHI_PHI', loai_ho_so: 'mau_qtda', mau_qtda: { m02: {
  phap_ly: [
    { ten: 'Quyết định phê duyệt kế hoạch lựa chọn nhà thầu giai đoạn chuẩn bị đầu tư', so: '12A/QĐ-ABC ngày 18/7/2024', ngay: null, co_quan: 'Cơ quan A' },
    { ten: 'Quyết định phê duyệt kế hoạch lựa chọn nhà thầu', so: '30/QĐ-UBND', ngay: '2025-04-03', co_quan: 'UBND tỉnh' },
    { ten: 'Quyết định phê duyệt dự án', so: '45/QĐ-UBND', ngay: '2024-01-10', co_quan: 'UBND tỉnh' },
    { ten: 'Quyết định phê duyệt dự toán', so: '77/QĐ-ABC', ngay: '2024-05-01', co_quan: 'Cơ quan A' }],
  hop_dong: [{ goi: 'Gói thầu: Khảo sát địa chất', loai: 'hop_dong', so: '05/2024/HĐ-KS', ngay: '2024-08-01', cac_ben: 'A và B' }] } } };
const docs1 = [m02,
  qd('12A/QĐ-ABC', '2024-07-18', 'ke_hoach_lcnt', 'V/v phê duyệt Kế hoạch lựa chọn nhà thầu các gói thầu thuộc giai đoạn chuẩn bị', { lcnt: { goi_thau: [] } }),
  qd('30/QĐ-UBND', '2025-04-03', 'ke_hoach_lcnt', 'Phê duyệt kế hoạch lựa chọn nhà thầu dự án', { lcnt: { khlcnt: true, goi_thau: [{ so_goi: 'XL01', ten_goi: 'Thi công xây dựng công trình' }] } }),
  // QĐ dự án ghi cùng số 45 nhưng ngày khác Mẫu 02, trích yếu cùng việc: một văn bản
  qd('45/QĐ-UBND', '2024-01-12', 'quyet_dinh_du_an', 'Phê duyệt dự án đầu tư xây dựng'),
  // file khác cùng số 77 với Mẫu 02 nhưng khác ngày, khác nội dung: hai văn bản
  qd('77/QĐ-ABC', '2025-09-09', 'khac', 'Thành lập tổ giúp việc kiểm kê tài sản cơ quan'),
  // hai file gốc khác nhau cùng số, cùng ngày, cùng loại, khác gói: hai văn bản
  qd('88A/QĐ-ABC', '2024-08-02', 'ket_qua_lcnt', 'Phê duyệt chỉ định thầu tư vấn khảo sát địa chất', { _file: '88A.QD-ABC chi dinh thau dia chat.pdf' }),
  qd('88A/QĐ-ABC', '2024-08-02', 'ket_qua_lcnt', 'Phê duyệt chỉ định thầu tư vấn khảo sát địa hình', { _file: '88A.QD-ABC chi dinh thau dia hinh.pdf',
    van_ban_dan_chieu: [{ loai: 'ke_hoach_lcnt', so_ky_hieu: '12ˆ/QĐ-ABC', ngay: '2024-07-18', trich_yeu: 'Phê duyệt Kế hoạch lựa chọn nhà thầu' }] }),
  qd('99/STC-ĐTC', '2026-04-08', 'tham_dinh', 'Cho ý kiến thuê kiểm toán độc lập', { van_ban_dan_chieu: [
    { loai: 'ke_hoach_lcnt', so_ky_hieu: '30/QĐ-ỦBND', ngay: '2025-04-03', trich_yeu: 'Phê duyệt kế hoạch lựa chọn nhà thầu' },
    { loai: 'ke_hoach_lcnt', so_ky_hieu: '555/QĐ-ABC', ngay: null, trich_yeu: 'Phê duyệt kế hoạch lựa chọn nhà thầu' }] })];
const r1 = lam(docs1);
const k12 = tim(r1.dm, /^12/);
kiem(k12.length === 1 && k12[0].so === '12A/QĐ-ABC' && k12[0].ban_goc && k12[0].ngay === '2024-07-18', 'Mẫu 02 ghi số kèm ngày, dẫn chiếu đọc lỗi "12ˆ" gộp vào file gốc 12A (một dòng, có bản gốc)');
kiem(tim(r1.dm, /^30\//).length === 1, 'Dẫn chiếu "30/QĐ-ỦBND" (sai dấu) gộp với 30/QĐ-UBND');
const k45 = tim(r1.dm, /^45\//);
kiem(k45.length === 1 && k45[0].ban_goc && k45[0].ngay === '2024-01-12' && /Mẫu số 02\/QTDA ghi ngày 10\/1\/2024/.test(k45[0].ghi_chu_so || ''), 'Cùng số, lệch ngày, cùng loại văn bản: một văn bản, ngày theo file gốc, ghi chú ngày Mẫu 02');
kiem(tim(r1.dm, /^77\//).length === 2 && r1.dm.canh_bao.some(function (c) { return /^TRUNG SO KHAC VAN BAN: 77\//.test(c); }), 'Cùng số, lệch ngày, trích yếu khác: hai văn bản, có cảnh báo');
kiem(tim(r1.dm, /^88A\//).filter(function (v) { return v.ban_goc; }).length === 2, 'Hai file gốc cùng số, cùng ngày, khác nội dung: giữ cả hai');
const tk = r1.dm.thieu_nhom || [];
kiem(tk.filter(function (t) { return /^THIEU FILE KHLCNT: 555\/QĐ-ABC/.test(t.noi_dung) && /dẫn chiếu trong 99\/STC-ĐTC/.test(t.noi_dung); }).length === 1 && !tk.some(function (t) { return /THIEU FILE KHLCNT: (12|30)/.test(t.noi_dung); }), 'Thiếu file KHLCNT: chỉ văn bản không có file (555), nêu nơi dẫn chiếu; 12A (có file, chưa bóc gói) không bị báo thiếu');
kiem(tk.some(function (t) { return /^KHLCNT CHUA BOC DUOC DANH SACH GOI: .*12A\/QĐ-ABC/.test(t.noi_dung); }), 'File KHLCNT chưa bóc được danh sách gói: báo riêng');
kiem(!tk.some(function (t) { return t.ma === 'nhom-5'; }), 'Nhóm 5 có file gốc: không báo thiếu nhóm');
kiem(!r1.dm.canh_bao.some(function (c) { return /con thieu file KHLCNT/.test(c); }), 'Dòng "gói không có trong KHLCNT" không còn lặp danh sách thiếu file');

// 2. Danh mục rất dài: lưu đủ qua nhiều ô (Loc_Thong_Tin), không bỏ dòng có bản gốc
const nhieu = [];
for (let i = 1; i <= 260; i++) nhieu.push(qd(i + '/QĐ-XYZ', '2025-01-' + String(1 + (i % 28)).padStart(2, '0'), 'khac', 'Quyết định về việc giao nhiệm vụ số ' + i + ' ' + 'nội dung dài '.repeat(25)));
const r2 = lam(nhieu);
kiem(r2.dm.ds.filter(function (v) { return v.ban_goc; }).length === 260 && r2.luu && r2.luu.ds.length === 260, 'Danh mục 260 văn bản (> 50.000 ký tự) lưu đủ qua nhiều ô, không bỏ dòng');

// 3. SW-File Chuan_Hoa: số hiệu có ký tự lạ sửa theo tên file
const ch = doc('nodes/SW-File/Chuan_Hoa.js');
const suaSo = new Function(ch.slice(ch.indexOf('const suaSo = []'), ch.indexOf('if (d && ctx && ctx.ten_file)')) + ';return suaSoTheoTen;')();
kiem(suaSo('5588ˆ/QĐ-ABC', '5588A.QĐ-ABC_PHE DUYET_02.08.2024.pdf') === '5588A/QĐ-ABC' && suaSo('12^/2024/HĐ-KS', 'HD 12B.2024.HĐ-KS.pdf') === '12B/2024/HĐ-KS', 'Chuan_Hoa: số "5588ˆ" sửa theo tên file 5588A');
kiem(suaSo('5588ˆ/QĐ-ABC', 'QD 5589A.pdf') === '5588ˆ/QĐ-ABC' && suaSo('308/QĐ-UBND', '309.QĐ-UBND.pdf') === '308/QĐ-UBND', 'Chuan_Hoa: tên file khác số hoặc số không có ký tự lạ thì giữ nguyên');

console.log(loi ? 'Thử danh mục văn bản WF-0: ' + loi + ' lỗi' : 'Thử danh mục văn bản WF-0: không lỗi');
process.exit(loi ? 1 : 0);
