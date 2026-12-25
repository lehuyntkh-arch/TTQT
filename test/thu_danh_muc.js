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
const lam = function (docs, nhieu, files=[]) {
  const ex = docs.map(function (d, i) { return { dossier_id: DID, ref_id: (d._ref || 'PL-THU' + String(i).padStart(3, '0')), store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: d._file || ('VB ' + i + '.pdf') }; });
  const exR = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex }).map(function (i) { return i.json; });
  const m = { Tra_Danh_Sach: [{files}], Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR };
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

// 4. Quy tắc PL01 (23/12/2026): chuẩn Đ→D, biến thể số hiệu cùng ngày, Word+scan trùng, phụ lục về đúng gói, sắp xếp gói theo ngày ký HĐ đầu, lọc gọn Mục I
const docs4 = [
  qd('139/NQ-HĐND', '2021-12-10', 'chu_truong', 'Phê duyệt chủ trương đầu tư dự án', {
    van_ban_dan_chieu: [
      { loai: 'chu_truong', so_ky_hieu: '139/NQ-ĐHND', ngay: '2021-12-10', trich_yeu: 'Chủ trương đầu tư dự án' },
      { loai: 'khac', so_ky_hieu: '444/QD-UBND', ngay: '2024-02-07', trich_yeu: 'Giao kế hoạch vốn đầu tư công năm 2024' },
      { loai: 'khac', so_ky_hieu: '444/QĐ-UBND', ngay: '2024-02-07', trich_yeu: 'Giao kế hoạch vốn đầu tư công năm 2024' },
      { loai: 'khac', so_ky_hieu: '385/QĐ-BTC', ngay: '2025-02-26', trich_yeu: 'Quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Kho bạc' },
      { loai: 'khac', so_ky_hieu: '1657/TB-BQL', ngay: '2025-07-02', trich_yeu: 'Thay đổi địa chỉ trụ sở làm việc' },
      { loai: 'nang_luc', so_ky_hieu: '121/2025/UQ', ngay: '2025-07-01', trich_yeu: 'Văn bản ủy quyền' },
      { loai: 'ke_hoach_lcnt', so_ky_hieu: '28/QĐ-ĐD&CN', ngay: '2022-03-15', trich_yeu: 'Phê duyệt kế hoạch lựa chọn nhà thầu' },
      { loai: 'ket_qua_lcnt', so_ky_hieu: '82/QĐ-BQL', ngay: '2024-03-14', trich_yeu: 'Phê duyệt kết quả chỉ định thầu gói thầu số 02' }
    ]
  }),
  qd('28/QĐ-DD&CN', '2022-03-15', 'ke_hoach_lcnt', 'Phê duyệt kế hoạch lựa chọn nhà thầu giai đoạn chuẩn bị'),
  qd('124/2025/BCTĐ-E-HSMT', '2025-04-29', 'tham_dinh', 'Báo cáo thẩm định hồ sơ mời thầu gói thầu số 05'),
  qd('82', '2024-03-14', 'ket_qua_lua_chon_nha_thau', 'Phê duyệt kết quả chỉ định thầu Gói thầu số 02: Tư vấn lập HSMT'),
  // Hợp đồng 1 (2022-03-25) và 2 (2022-03-28) cùng số đầu 01 nhưng khác gói + 1 hợp đồng sau (2024-06-26)
  { doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: '07/2024/HĐ-TVTTr', ngay_van_ban: '2024-06-26', trich_yeu: 'Hợp đồng thực hiện Gói thầu số 04: Thẩm tra thiết kế BVTC', hop_dong: { so_hop_dong: '07/2024/HĐ-TVTTr', ngay_hop_dong: '2024-06-26', ten_goi_thau: 'Gói thầu số 04: Thẩm tra thiết kế BVTC', gia_tri_hop_dong_vnd: 300000000 }, van_ban_dan_chieu: [{ loai: 'hop_dong', so_ky_hieu: '07/2024/HD-TVTTr', ngay: '2024-06-26', trich_yeu: 'Hợp đồng gói thầu số 04' }] },
  { doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: '01/2022/HĐKT', ngay_van_ban: '2022-03-28', trich_yeu: 'Hợp đồng lập Báo cáo nghiên cứu khả thi', hop_dong: { so_hop_dong: '01/2022/HĐKT', ngay_hop_dong: '2022-03-28', ten_goi_thau: 'Gói thầu số 03: Lập Báo cáo nghiên cứu khả thi', gia_tri_hop_dong_vnd: 500000000 } },
  { doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: '01/2022/HĐKS', ngay_van_ban: '2022-03-25', trich_yeu: 'Hợp đồng Khảo sát địa chất và địa hình', hop_dong: { so_hop_dong: '01/2022/HĐKS', ngay_hop_dong: '2022-03-25', ten_goi_thau: 'Gói thầu số 01: Khảo sát địa chất và địa hình', gia_tri_hop_dong_vnd: 200000000 }, van_ban_dan_chieu: [{ loai: 'hop_dong', so_ky_hieu: '01/2022/HDKS', ngay: '2022-03-25', trich_yeu: 'Hợp đồng khảo sát' }] },
  // Phụ lục trùng Đ/D + Word/PDF scan trùng + phụ lục chỉ dẫn chiếu thiếu trích yếu + phụ lục khớp hop_dong_goc_so
  { doc_group: 'HOP_DONG', loai_ho_so: 'phu_luc_hop_dong', so_van_ban: '01A/PLHĐ', ngay_van_ban: '2022-06-22', trich_yeu: 'Phụ lục hợp đồng về việc lập Báo cáo nghiên cứu khả thi', hop_dong: { la_phu_luc: true, so_hop_dong: '01A/PLHĐ', ngay_hop_dong: '2022-06-22', hop_dong_goc_so: '01/2022/HĐKT' }, van_ban_dan_chieu: [{ loai: 'phu_luc_hop_dong', so_ky_hieu: '01A/PLHD', ngay: '2022-06-22', trich_yeu: 'Phụ lục 01A' }, { loai: 'phu_luc_hop_dong', so_ky_hieu: '01C/PLHĐ', ngay: '2023-05-29', trich_yeu: 'Phụ lục hợp đồng' }] },
  { doc_group: 'HOP_DONG', loai_ho_so: 'phu_luc_hop_dong', so_van_ban: '01A/PLHĐ', ngay_van_ban: '2022-06-22', _file: '01A_PLHD_word.docx', trich_yeu: 'Điều chỉnh tiến độ thực hiện hợp đồng tư vấn lập dự án', hop_dong: { la_phu_luc: true, so_hop_dong: '01A/PLHĐ', ngay_hop_dong: '2022-06-22' } },
  { doc_group: 'HOP_DONG', loai_ho_so: 'phu_luc_hop_dong', so_van_ban: '01A/2022/PLHĐKS', ngay_van_ban: '2022-04-13', trich_yeu: 'Phụ lục khảo sát địa chất và địa hình', hop_dong: { la_phu_luc: true, so_hop_dong: '01A/2022/PLHĐKS', ngay_hop_dong: '2022-04-13' } },
  { doc_group: 'HOP_DONG', loai_ho_so: 'phu_luc_hop_dong', so_van_ban: '07A/2024/PLHĐ-TVTTr', ngay_van_ban: '2024-07-12', trich_yeu: 'Phụ lục điều chỉnh thời gian thẩm tra thiết kế BVTC', hop_dong: { la_phu_luc: true, so_hop_dong: '07A/2024/PLHĐ-TVTTr', ngay_hop_dong: '2024-07-12' } },
  // 2 biên bản thương thảo không số giống hệt nhau (trùng) và 2 biên bản thanh lý không số khác hợp đồng cùng ngày (giữ đủ 2)
  { doc_group: 'HOP_DONG', loai_ho_so: 'bien_ban_thuong_thao', ngay_van_ban: '2022-03-21', trich_yeu: 'Biên bản thương thảo hợp đồng gói thầu số 01 Khảo sát địa chất', bien_ban: { goi_thau: 'Gói thầu số 01: Khảo sát địa chất và địa hình', ngay: '2022-03-21' } },
  { doc_group: 'HOP_DONG', loai_ho_so: 'bien_ban_thuong_thao', ngay_van_ban: '2022-03-21', _file: 'BBTT_ban2.pdf', trich_yeu: 'Biên bản thương thảo hợp đồng gói thầu số 01 Khảo sát địa chất', bien_ban: { goi_thau: 'Gói thầu số 01: Khảo sát địa chất và địa hình', ngay: '2022-03-21' } },
  { doc_group: 'HOP_DONG', loai_ho_so: 'thanh_ly', ngay_van_ban: '2025-07-28', trich_yeu: 'Biên bản thanh lý hợp đồng gói thầu số 01', thanh_ly: { hop_dong_so: '01/2022/HĐKS', goi_thau: 'Gói thầu số 01: Khảo sát địa chất và địa hình', ngay_thanh_ly: '2025-07-28' } },
  { doc_group: 'HOP_DONG', loai_ho_so: 'thanh_ly', ngay_van_ban: '2025-07-28', trich_yeu: 'Biên bản thanh lý hợp đồng gói thầu số 03', thanh_ly: { hop_dong_so: '01/2022/HĐKT', goi_thau: 'Gói thầu số 03: Lập Báo cáo nghiên cứu khả thi', ngay_thanh_ly: '2025-07-28' } }
];
const originals = docs4.filter(x=>x.so_van_ban==='01A/PLHĐ').map((x,i)=>({...x,_ref:'HD-12345'+i,_file:'TEST'+i+'.pdf'}));
const filesPL = originals.map((x,i)=>({name:x._file,id:'TEST_Drive_12345'+i}));
const getPL = files=>tim(lam(originals,false,files).dm,/^01A/)[0].tep_pl || [];
kiem(getPL(filesPL).length===2, 'Giữ nguồn Word và scan khi gộp');
kiem(!getPL([filesPL[0],{...filesPL[0],id:'TEST_other_123450'}]).length, 'Bỏ nguồn khi trùng tên và đuôi mã Drive');
const r4 = lam(docs4);
kiem(tim(r4.dm, /^139\/NQ-/).length === 1, 'WF-0 PL01: gộp biến thể đảo chữ 139/NQ-HĐND và 139/NQ-ĐHND cùng ngày');
kiem(tim(r4.dm, /^28\/QĐ-/).length === 1 && tim(r4.dm, /^07\/2024\//).length === 1 && tim(r4.dm, /^01\/2022\/H[ĐD]KS/).length === 1, 'WF-0 PL01: chuẩn Đ→D gộp QĐ-DD&CN/ĐD&CN, HĐ/HD thành một dòng');
kiem(tim(r4.dm, /^01A\/PLH[ĐD]$/).length === 1 && tim(r4.dm, /^01A\/PLH[ĐD]$/)[0].hop_dong_so === '01/2022/HĐKT', 'WF-0 PL01: gộp Word+scan 01A/PLHĐ trùng số+ngày và lấy hop_dong_goc_so');
kiem(tim(r4.dm, /^82\//).length === 1 && tim(r4.dm, /^82\//)[0].loai === 'ket_qua_lcnt', 'WF-0 PL01: chuẩn loại ket_qua_lua_chon_nha_thau → ket_qua_lcnt và gộp "82" với "82/QĐ-BQL"');
kiem(!tim(r4.dm, /^385\/QĐ-BTC/).length && !tim(r4.dm, /^1657\/TB-BQL/).length && !tim(r4.dm, /^121\/2025\/UQ/).length, 'WF-0 PL01: loại QĐ chức năng BTC, thông báo đổi địa chỉ, giấy ủy quyền khỏi danh mục');
kiem(r4.dm.ds.filter(function (v) { return v.loai === 'bien_ban_thuong_thao'; }).length === 1 && r4.dm.ds.filter(function (v) { return v.loai === 'thanh_ly'; }).length === 2, 'WF-0 PL01: gộp biên bản thương thảo không số trùng, giữ riêng 2 thanh lý khác hợp đồng cùng ngày');

// Kiểm tra WF-C Dung_Phu_Luc pl01 trên đầu ra r4
const dpl = doc('nodes/WF-C/Dung_Phu_Luc.js');
const pl01Fn = new Function(dpl.slice(0, dpl.indexOf('// Dựng lại bảng Phụ lục 02')) + '; return pl01;')();
// Hai hợp đồng khác gói có phụ lục cùng số, ngày. Word và scan của cùng hợp đồng vẫn gộp.
const hdTest = docs4.filter(x=>['01/2022/HĐKT','01/2022/HĐKS'].includes(x.so_van_ban));
const plTest = docs4.filter(x=>x.so_van_ban==='01A/PLHĐ');
const khac = structuredClone(plTest[0]);
khac.hop_dong.hop_dong_goc_so='01/2022/HĐKS';
khac._file='TEST-khac.pdf';
const dauVao = [...hdTest,...plTest,khac];
for (const input of [dauVao,dauVao.slice().reverse()]) {
  const dm = lam(input).dm;
  const pls = tim(dm,/^01A/);
  kiem(pls.length===2 && hdTest.every(h=>pls.some(p=>p.hop_dong_so===h.so_van_ban && p.goi_key && p.goi_key===dm.ds.find(x=>x.so===h.so_van_ban).goi_key)), 'WF-0 tách đúng hai gói theo hợp đồng gốc');
  kiem(!pls.some(p=>/Trùng số/.test(p.ghi_chu_so)) && !JSON.stringify(dm.canh_bao).includes('TRUNG SO KHAC VAN BAN'), 'Không cảnh báo trùng số phụ lục khác hợp đồng');
  const sh=pl01Fn({ten:DID,dm:dm.ds,goi:dm.goi,pb:{goi:[]},thieu:[],phVB:[]});
  let cha='';
  const nhom=[];
  for(const r of sh.rows) {
    if(r?.[2]?.v==='Hợp đồng') cha=r[3]?.v;
    if(r?.[3]?.v==='01A/PLHĐ') nhom.push(cha);
  }
  kiem(nhom.length===2 && hdTest.every(h=>nhom.includes(h.so_van_ban)), 'WF-C mỗi hợp đồng có đúng một phụ lục cùng số');
}
const sh4 = pl01Fn({ ten: 'Dự án thử', dm: r4.dm.ds, goi: r4.dm.goi, pb: { goi: [] }, thieu: [], phVB: [] });
const secI = [], secII = [], chua4 = [];
let mode4 = '', gCur = null;
sh4.rows.forEach(function (row) {
  if (!row || !row[1]) return;
  const stt = row[1].v, nd = (row[2] || {}).v || '', so = (row[3] || {}).v || '', ng = (row[4] || {}).v;
  if (stt === 'I') { mode4 = 'I'; return; }
  if (stt === 'II') { mode4 = 'II'; return; }
  if (mode4 === 'I') secI.push({ nd: nd, so: so, ng: ng });
  else if (mode4 === 'II') {
    if (stt !== '' && stt !== undefined) {
      if (/chưa xác định/.test(nd)) { mode4 = 'CHUA'; return; }
      gCur = { ten: nd, hds: [], pls: [] }; secII.push(gCur);
    } else if (gCur) {
      if (nd === 'Hợp đồng') gCur.hds.push(so);
      if (/Phụ lục/.test(nd)) gCur.pls.push(so);
    }
  } else if (mode4 === 'CHUA') chua4.push({ nd: nd, so: so });
});
kiem(!secI.some(function (x) { return /444\/Q|124\/2025/.test(x.so); }) && secI.some(function (x) { return x.so === '139/NQ-HĐND'; }) && secI.some(function (x) { return /28\/QĐ-/.test(x.so); }), 'WF-C PL01 Mục I: bỏ QĐ kế hoạch vốn (444) và báo cáo thẩm định E-HSMT (124), giữ kết quả phê duyệt cốt lõi (139, 28)');
kiem(secII.length === 3 && secII[0].hds[0] === '01/2022/HĐKS' && secII[1].hds[0] === '01/2022/HĐKT' && secII[2].hds[0] === '07/2024/HĐ-TVTTr', 'WF-C PL01 Mục II: 3 gói thầu xếp đúng thứ tự ngày ký hợp đồng đầu tiên (25/03/2022 → 28/03/2022 → 26/06/2024)');
kiem(secII[0].pls.indexOf('01A/2022/PLHĐKS') >= 0 && secII[1].pls.indexOf('01A/PLHĐ') >= 0 && secII[1].pls.indexOf('01C/PLHĐ') >= 0 && secII[2].pls.indexOf('07A/2024/PLHĐ-TVTTr') >= 0 && chua4.length === 0, 'WF-C PL01 Mục II: mọi phụ lục (kể cả 01C/PLHĐ chỉ dẫn chiếu) gom đúng gói, 0 dòng chưa xác định');

console.log(loi ? 'Thử danh mục văn bản WF-0: ' + loi + ' lỗi' : 'Thử danh mục văn bản WF-0: không lỗi');
process.exit(loi ? 1 : 0);
