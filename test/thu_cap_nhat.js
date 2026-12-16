// Thử WF-U Lap_Ke_Hoach trên dữ liệu tự dựng (không gắn hồ sơ thật nào).
// Quy tắc người dùng chốt 15/12/2026: khối (tờ trình, từng Mẫu 01–07/QTDA) có trong file mới thay khối cùng loại ở file cũ;
// file cũ chỉ gồm khối bị thay → thay cả file; còn khối khác → chỉ bỏ khối bị thay; số nhập tay ở bảng chi phí cũ chép sang dòng tương ứng của bảng mới khi ô mới trống.
const fs = require('fs'), path = require('path');
const doc = function (p) { return fs.readFileSync(path.join(__dirname, '..', p), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const DID = 'TEST-THU';
const mk = function (m) { return function (n) { const a = (m[n] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; } }; }; };
const chay = function (f, m) { return new Function('$', '$input', doc(f))(mk(m), { all: function () { return []; }, first: function () { return { json: {} }; } }); };

// Exact_Store: mỗi file một mảnh (file cũ A chia 2 mảnh để thử nối mảnh)
const es = function (ref, ten, j, chia) {
  const p = JSON.stringify(j);
  if (!chia) { return [{ dossier_id: DID, package_id: 'CHUNG', ref_id: ref, store_type: 'trich_xuat_json', chunk_no: 1, chunk_total: 1, payload_json: p, source_file: ten }]; }
  const g = Math.floor(p.length / 2);
  return [2, 1].map(function (n) { return { dossier_id: DID, package_id: 'CHUNG', ref_id: ref, store_type: 'trich_xuat_json', chunk_no: n, chunk_total: 2, payload_json: n === 1 ? p.slice(0, g) : p.slice(g), source_file: ten }; });
};
const dong = function (code, parent, name, cdt) { return { code: code, parent_code: parent, name: name, cdt_settlement_vnd: cdt }; };
const A = { doc_group: 'PHAP_LY', loai_ho_so: 'to_trinh', trich_yeu: 'Đề nghị phê duyệt quyết toán dự án hoàn thành', to_trinh: { so: '10/TTr', gia_tri_de_nghi_vnd: 1000000000 }, bo_mau: true,
  mau_qtda: { m01: { nguon_von: [{ ten: 'NS tỉnh', da_giai_ngan_vnd: 900000000 }] }, m02: { phap_ly: [{ ten: 'QĐ dự án' }] }, m03: { luy_ke: { da_giai_ngan_vnd: 900000000 } }, m06: { tong_vnd: 0, ghi_chu: 'không có' }, m07: { dong: [{ ma: '1', noi_dung: 'Nhà thầu X', da_giai_ngan_vnd: 500000000 }] } },
  rows: [dong('I', '', 'Xây dựng', 800000000)], danh_sach_mau: ['01', '02', '03', '04', '06', '07'], van_ban_dan_chieu: [{ so_ky_hieu: '01/HĐ' }] };
const B = { doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: [dong('I', '', 'Xây dựng', 800000000), dong('1', 'II', 'Khảo sát địa hình', 50000000), dong('2', 'II', 'Giám sát thi công', 70000000), dong('3', 'II', 'Thẩm tra dự toán', 9000000)] };
const C = { doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', hop_dong: { so_hop_dong: '01/HĐ' } };
const D = { doc_group: 'KBNN_CONG_NO_TAI_SAN', loai_ho_so: 'mau_05_qtda', mau_qtda: { m05: { tai_san: [{ ten: 'Nhà', nguyen_gia_vnd: 800000000 }] } } };
const N = { doc_group: 'PHAP_LY', loai_ho_so: 'to_trinh', trich_yeu: 'Tờ trình đề nghị thẩm tra, phê duyệt quyết toán', to_trinh: { so: '15/TTr', gia_tri_de_nghi_vnd: 990000000 }, bo_mau: true,
  mau_qtda: { m01: { nguon_von: [{ ten: 'NS tỉnh', da_giai_ngan_vnd: 900000000 }] }, m05: { tai_san: [{ ten: 'Nhà', nguyen_gia_vnd: 790000000 }] }, m07: { dong: [{ ma: '1', da_giai_ngan_vnd: 500000000 }] } }, rows: [dong('I', '', 'Xây dựng', 790000000), dong('1', 'II', 'Khảo sát địa hình', 50000000), dong('2', 'II', 'Giám sát thi công xây dựng', 72000000), dong('3', 'II', 'Thẩm tra dự toán', 9000000)], danh_sach_mau: ['01', '04', '05', '07'] };
const E = { doc_group: 'PHAP_LY', loai_ho_so: 'to_trinh', trich_yeu: 'Phê duyệt kết quả lựa chọn nhà thầu gói XL01', to_trinh: { gia_tri_de_nghi_vnd: 700000000 }, bo_mau: true,
  mau_qtda: { m01: { nguon_von: [], chi_phi: [], tong_mdt_vnd: 0 }, m05: { tai_san: [], tong_nguyen_gia_vnd: 0 }, m07: { dong: [], tong_giai_ngan_vnd: 0 } }, rows: [], danh_sach_mau: ['01', '05', '07'] };
B.rows[0].tmdt_vnd = 850000000;
const exact = [].concat(es('PL-eeeeee', 'To trinh KQLCNT.pdf', E), es('PL-aaaaaa', 'To trinh cu.pdf', A, true), es('CP-bbbbbb', 'Mau 04 cu.xlsx', B), es('HD-cccccc', 'Hop dong.pdf', C), es('KB-dddddd', 'Mau 05 cu.pdf', D), es('PL-nnnnn1', 'To trinh moi.pdf', N),
  [{ dossier_id: DID, ref_id: 'NT-aaaaaa-p3', chunk_no: 1, payload_json: '{}' }, { dossier_id: 'TEST-KHAC', ref_id: 'CP-zzzzzz', chunk_no: 1, payload_json: JSON.stringify(B), source_file: 'x' }]);
// Raw_Chi_Phi_CDT: bảng cũ (CP-bbbbbb) có số chuyên viên nhập; bảng mới (PL-nnnnn1)
const rr = function (n, ref, code, parent, name, cdt, them) { return Object.assign({ row_number: n, dossier_id: DID, ref_id: ref, code: code, parent_code: parent, name: name, cdt_settlement_vnd: cdt }, them || {}); };
const raw = [
  rr(2, 'CP-bbbbbb', 'I', '', 'Xây dựng', 800000000, { verified_settlement_vnd: 780000000, winning_bid_or_contract_vnd: 795000000, tmdt_vnd: 850000000 }),
  rr(3, 'CP-bbbbbb', '1', 'II', 'Khảo sát địa hình', 50000000, { winning_bid_or_contract_vnd: 49000000 }),
  rr(4, 'CP-bbbbbb', '2', 'II', 'Giám sát thi công', 70000000, { paid_amount_vnd: 60000000 }),
  rr(5, 'CP-bbbbbb', '3', 'II', 'Thẩm tra dự toán', 9000000, {}),
  rr(6, 'PL-aaaaaa', 'I', '', 'Xây dựng', 800000000, {}),
  rr(7, 'PL-nnnnn1', 'I', '', 'Xây dựng', 790000000, {}),
  rr(8, 'PL-nnnnn1', '1', 'II', 'Khảo sát địa hình', 50000000, { winning_bid_or_contract_vnd: 48000000 }),
  rr(9, 'PL-nnnnn1', '2', 'II', 'Giám sát thi công xây dựng', 72000000, {}),
  rr(10, 'PL-nnnnn1', '3', 'II', 'Thẩm tra dự toán', 9000000, {})
];
const kq = chay('nodes/WF-U/Lap_Ke_Hoach.js', {
  Gop_Config: [{ dossier_id: DID }],
  Chon_File_Moi: [{ moi: [{ id: '1abcdefnnnnn1', name: 'To trinh moi.pdf' }] }],
  Doc_Exact_Moi: exact, Doc_Raw: raw
})[0].json;

const ref = function (a) { return a.map(function (m) { return m.ref; }).sort().join(','); };
kiem(ref(kq.thay_het) === 'CP-bbbbbb,KB-dddddd', 'thay cả file: Mẫu 04 Excel cũ, Mẫu 05 cũ (' + ref(kq.thay_het) + ')');
kiem(ref(kq.thay_mot_phan) === 'PL-aaaaaa', 'tờ trình cũ kèm bộ mẫu: thay một phần (' + ref(kq.thay_mot_phan) + ')');
const tp = kq.thay_mot_phan[0] || { khoi_con: [], khoi_bi_thay: [] };
kiem(tp.khoi_con.sort().join(',') === 'm02,m03,m06' && tp.khoi_bi_thay.sort().join(',') === 'm01,m04,m07,to_trinh', 'giữ Mẫu 02, 03, 06 của tờ trình cũ; bỏ tờ trình, Mẫu 01, 04, 07');
kiem(ref(kq.thay_het).indexOf('HD-') < 0 && ref(kq.thay_mot_phan).indexOf('HD-') < 0, 'hợp đồng không bị đụng');
const p = JSON.parse(kq.manh_moi.filter(function (r) { return r.ref_id === 'PL-aaaaaa'; }).sort(function (a, b) { return a.chunk_no - b.chunk_no; }).map(function (r) { return r.payload_json; }).join(''));
kiem(!p.to_trinh && p.loai_ho_so === 'khac' && !p.rows && p.mau_qtda && !p.mau_qtda.m01 && !p.mau_qtda.m07 && p.mau_qtda.m02 && p.mau_qtda.m03 && p.mau_qtda.m06 && p.danh_sach_mau.join(',') === '02,03,06' && p.van_ban_dan_chieu.length === 1 && p._thay_the.length === 1, 'dữ liệu tờ trình cũ ghi lại chỉ còn Mẫu 02, 03, 06 và văn bản dẫn chiếu');
kiem(kq.xoa.Exact_Store.sort().join(',') === 'CP-bbbbbb,KB-dddddd,PL-aaaaaa' && kq.xoa.Raw_Chi_Phi_CDT.sort().join(',') === 'CP-bbbbbb,KB-dddddd,PL-aaaaaa' && kq.xoa.Raw_Phap_Ly.sort().join(',') === 'CP-bbbbbb,KB-dddddd,PL-aaaaaa' && kq.xoa.Index_Manifest.sort().join(',') === 'CP-bbbbbb,KB-dddddd', 'danh sách xóa theo tab');
const cn = {}; kq.raw_cap_nhat.forEach(function (u) { cn[u.row_number] = u; });
kiem(cn[7] && cn[7].verified_settlement_vnd === 780000000 && cn[7].winning_bid_or_contract_vnd === 795000000, 'chép thẩm tra, giá trúng thầu sang dòng cùng khóa');
kiem(!cn[8], 'ô mới đã có số thì không chép đè (giá trúng thầu dòng khảo sát)');
kiem(!cn[9] && kq.ghi_chu.some(function (g) { return /Giám sát thi công/.test(g.mo_ta) && /khong co dong tuong ung/.test(g.mo_ta); }), 'dòng đổi tên không ghép được: ghi Review_Flags, không chép bừa');
kiem(kq.ghi_chu.some(function (g) { return /Xây dựng/.test(g.mo_ta) && /doi tu 800000000 thanh 790000000/.test(g.mo_ta); }), 'số CĐT đổi mà đã chép số thẩm tra: ghi để chuyên viên xem lại');
kiem(kq.co_thay && /Thay cả file/.test(kq.html) && /Thay một phần/.test(kq.html), 'trang xác nhận có hai phần');

// Không có file cũ cùng loại: chỉ thêm
const kq2 = chay('nodes/WF-U/Lap_Ke_Hoach.js', { Gop_Config: [{ dossier_id: DID }], Chon_File_Moi: [{ moi: [{ id: 'zzzzzzhhhhh2' }] }], Doc_Exact_Moi: es('HD-cccccc', 'Hop dong.pdf', C).concat(es('HD-hhhhh2', 'Phu luc.pdf', C)), Doc_Raw: [] })[0].json;
kiem(!kq2.co_thay && !kq2.thay_het.length && /chỉ được thêm/.test(kq2.html), 'file mới không phải tờ trình, mẫu: không thay gì');

kiem([].concat(kq.thay_het, kq.thay_mot_phan).every(function (m) { return m.ref !== 'PL-eeeeee'; }), 'tờ trình xin duyệt KQLCNT kèm khung mẫu rỗng: không đụng');
kiem(!(cn[7] && cn[7].tmdt_vnd) && !kq.ghi_chu.some(function (g) { return /TMĐT/.test(g.mo_ta); }), 'ô Raw bằng số bóc từ file gốc (TMĐT của chủ đầu tư) không phải số tay: không chép, không ghi chú');
// File mới nhắc Mẫu 05 mà không đọc được số: không thay Mẫu 05 cũ, cảnh báo
const N2 = JSON.parse(JSON.stringify(N)); N2.mau_qtda.m05 = { tai_san: [], tong_nguyen_gia_vnd: 0 }; N2.danh_sach_mau = ['01', '04', '05', '07'];
const kq3 = chay('nodes/WF-U/Lap_Ke_Hoach.js', { Gop_Config: [{ dossier_id: DID }], Chon_File_Moi: [{ moi: [{ id: '1abcdefnnnnn1' }] }], Doc_Exact_Moi: es('KB-dddddd', 'Mau 05 cu.pdf', D).concat(es('PL-nnnnn1', 'To trinh moi.pdf', N2)), Doc_Raw: [] })[0].json;
kiem(!kq3.thay_het.length && kq3.ghi_chu.some(function (g) { return /Mẫu 05 nhung khong doc duoc/.test(g.mo_ta); }), 'file mới có Mẫu 05 rỗng: giữ Mẫu 05 cũ, cảnh báo');

// Báo cáo kiểm toán độc lập mới thay báo cáo cũ (thay cả file); kết luận thanh tra, biên bản nghiệm thu nhóm KIEM_TOAN không bị đụng
const KT = function (ngay) { return { doc_group: 'KIEM_TOAN', loai_ho_so: 'khac', trich_yeu: 'Báo cáo kiểm toán báo cáo quyết toán dự án hoàn thành', kiem_toan: { ngay_bao_cao: ngay, gia_tri_kiem_toan_vnd: 950000000 } }; };
const TTra = { doc_group: 'KIEM_TOAN', loai_ho_so: 'khac', trich_yeu: 'Kết luận thanh tra việc quản lý dự án', co_quan_ban_hanh: 'Thanh tra tỉnh' };
const NTh = { doc_group: 'KIEM_TOAN', loai_ho_so: 'khac', trich_yeu: 'Biên bản nghiệm thu hoàn thành hạng mục' };
const kq4 = chay('nodes/WF-U/Lap_Ke_Hoach.js', { Gop_Config: [{ dossier_id: DID }], Chon_File_Moi: [{ moi: [{ id: 'xxxxxxkkkkk2' }] }],
  Doc_Exact_Moi: es('KT-kkkkk1', 'Bao cao kiem toan.pdf', KT('2026-09-01')).concat(es('KT-tttttt', 'Ket luan thanh tra.pdf', TTra), es('KT-nnnnnt', 'BB nghiem thu.pdf', NTh), es('KT-kkkkk2', 'Bao cao kiem toan.pdf', KT('2026-10-21'))), Doc_Raw: [] })[0].json;
kiem(kq4.co_thay && ref(kq4.thay_het) === 'KT-kkkkk1' && !kq4.thay_mot_phan.length && kq4.thay_het[0].khoi_bi_thay.join(',') === 'kiem_toan', 'báo cáo kiểm toán mới thay báo cáo cũ (' + ref(kq4.thay_het) + ')');
kiem(kq4.xoa.Exact_Store.join(',') === 'KT-kkkkk1' && /Báo cáo kiểm toán/.test(kq4.html), 'xóa dữ liệu báo cáo cũ ở các tab, trang xác nhận nêu báo cáo kiểm toán');
const kq5 = chay('nodes/WF-U/Lap_Ke_Hoach.js', { Gop_Config: [{ dossier_id: DID }], Chon_File_Moi: [{ moi: [{ id: 'xxxxxxkkkkk2' }] }],
  Doc_Exact_Moi: es('KT-tttttt', 'Ket luan thanh tra.pdf', TTra).concat(es('KT-nnnnnt', 'BB nghiem thu.pdf', NTh), es('KT-kkkkk2', 'Bao cao kiem toan.pdf', KT('2026-10-21'))), Doc_Raw: [] })[0].json;
kiem(!kq5.co_thay && !kq5.thay_het.length, 'chưa có báo cáo kiểm toán cũ: kết luận thanh tra, biên bản nghiệm thu không bị thay');

if (loi) { console.log('Thử WF-U cập nhật hồ sơ: ' + loi + ' lỗi'); process.exit(1); }
console.log('Thử WF-U cập nhật hồ sơ: không lỗi');
