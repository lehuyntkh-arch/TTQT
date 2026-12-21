// Thử quy tắc ghép gói thầu với dòng chi phí của WF-0 Tong_Hop_Thong_Tin trên dữ liệu tự dựng (không gắn hồ sơ thật nào).
// Quy tắc người dùng chốt 08/12/2026: xác định tính chất công việc (gói tư vấn hay thi công) TRƯỚC, rồi mới xét đối tượng, giai đoạn;
// gói thi công gộp xây dựng và thiết bị mà hợp đồng không ghi tách cơ cấu giá: phần thiết bị = các dòng của mục lớn "thiết bị" cuối bảng giá hợp đồng.
const fs = require('fs'), path = require('path');
const doc = function (p) { return fs.readFileSync(path.join(__dirname, '..', p), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const DID = 'TEST-THU';
const mk = function (m) { return function (n) { const a = (m[n] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; } }; }; };
const chay = function (f, m, inp) { inp = inp || []; return new Function('$', '$input', doc(f))(mk(m), { all: function () { return inp; }, first: function () { return inp[0] || { json: {} }; } }); };

// Mẫu 04 giả lập (tên chung chung, số tròn)
const r = function (code, parent, name, cdt, nhom) { return { code: code, parent_code: parent, name: name, is_summary_group: !!nhom, cdt_settlement_vnd: cdt, approved_budget_vnd: null }; };
const rows = [
  r('', '', 'Tổng số', 3000000000, true),
  r('II', '', 'Xây dựng và thiết bị', 2000000000), r('III', '', 'Thiết bị', 0), r('IV', '', 'Quản lý dự án', 50000000),
  r('V', '', 'Tư vấn', 700000000, true),
  r('1', 'V', 'Khảo sát địa chất lập báo cáo nghiên cứu khả thi', 40000000),
  r('2', 'V', 'Khảo sát địa chất lập thiết kế bản vẽ thi công', 60000000),
  r('3', 'V', 'Thẩm định giá thiết bị', 10000000),
  r('4', 'V', 'Lập thiết kế bản vẽ thi công và dự toán', 300000000),
  r('5', 'V', 'Tư vấn đấu thầu xây lắp', 20000000),
  r('6', 'V', 'Giám sát công tác khảo sát', 5000000),
  r('7', 'V', 'Giám sát', 250000000)
];
const hd = function (so, ten, gia, them) { return Object.assign({ doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: so, trich_yeu: 'Hợp đồng ' + ten, hop_dong: { so_goi_thau: null, ten_goi_thau: ten, nha_thau: 'Nhà thầu thử', so_hop_dong: so, ngay_hop_dong: '2025-01-01', gia_tri_hop_dong_vnd: gia, la_phu_luc: false } }, them || {}); };
const COT = ['stt', 'ma_hieu', 'ten', 'don_vi', 'kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke', 'thay_doi', 'loai', 'nhom'];
const kl = function (stt, ten, tt, loai) { return [stt, null, ten, null, null, null, tt, null, null, null, null, null, loai, null]; };
// bảng giá hợp đồng thi công: dòng "thiết bị" trong hạng mục thi công vẫn là xây dựng; mục lớn cuối "Cung cấp, lắp đặt thiết bị" là thiết bị; tổng bảng chưa thuế = giá/1,1
const bang = [kl('I', 'NHÀ LÀM VIỆC', null, 'nhom'), kl('1', 'Bê tông móng', 1300000000, 'xl'), kl('2', 'Thiết bị vệ sinh', 100000000, 'tb'), kl('II', 'SÂN ĐƯỜNG', null, 'nhom'), kl('1', 'Đường bê tông', 200000000, 'xl'), kl('III', 'CUNG CẤP, LẮP ĐẶT THIẾT BỊ', null, 'nhom'), kl('1', 'Máy phát điện', 200000000, 'tb'), kl('', 'TỔNG CỘNG', 1800000000, 'tong')];
const docs = [
  { doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows },
  hd('01/HĐ-XL', 'Gói thầu XL01: Thi công xây dựng và lắp đặt thiết bị công trình', 1980000000, { kl: { loai: 'hop_dong', so_hop_dong: '01/HĐ-XL', cot: COT, rows: bang } }),
  hd('02/HĐ-TĐG', 'Thẩm định giá thiết bị', 10000000),
  hd('03/HĐ-TK', 'Thiết kế bản vẽ thi công', 300000000),
  hd('04/HĐ-GS', 'Giám sát thi công xây dựng', 252000000),
  hd('05/HĐ-ĐT', 'Lập HSMT, đánh giá HSDT gói thầu XL01', 20000000),
  hd('06/HĐ-KS', 'Khảo sát địa chất giai đoạn thiết kế bản vẽ thi công', 60000000),
  hd('07/HĐ-GSKS', 'Giám sát khảo sát địa chất', 5000000),
  hd('08/HĐ-KS', 'Khảo sát địa chất', 41000000)
];
const ex = docs.map(function (d, i) { return { dossier_id: DID, ref_id: 'HD-THU' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Hop dong ' + i + '.pdf' }; });
const exR = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex }).map(function (i) { return i.json; });
const out = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR });
const tt = {}; out.forEach(function (i) { if (i.json.key) tt[i.json.key] = i.json.value; });
let pbS = tt.phan_bo_json || ''; for (let n = 2; n <= 8; n++) pbS += tt['phan_bo_json__' + n] || '';
const pb = JSON.parse(pbS);
const dongCua = function (so) { const g = pb.goi.filter(function (x) { return String(x.hop_dong).indexOf(so) >= 0; })[0]; return g ? g.dong.map(function (k) { return k.split('|')[2]; }) : []; };
const la = function (so, ten) { const d = dongCua(so); return d.length === 1 && d[0] === ten.slice(0, 40); };

kiem(la('02/HĐ-TĐG', 'Thẩm định giá thiết bị'), 'Gói tư vấn thẩm định giá thiết bị vào dòng tư vấn, không vào khoản mục Thiết bị');
kiem(la('03/HĐ-TK', 'Lập thiết kế bản vẽ thi công và dự toán'), 'Gói tư vấn thiết kế là lập thiết kế bản vẽ thi công và dự toán (chữ "thiết kế" không ghép với "thiết bị")');
kiem(la('04/HĐ-GS', 'Giám sát'), 'Gói giám sát thi công xây dựng vào dòng giám sát, không vào tư vấn đấu thầu xây lắp');
kiem(la('05/HĐ-ĐT', 'Tư vấn đấu thầu xây lắp'), 'Gói lập HSMT, đánh giá HSDT gói XL01 vào dòng tư vấn đấu thầu xây lắp (theo gói được nhắc)');
kiem(la('06/HĐ-KS', 'Khảo sát địa chất lập thiết kế bản vẽ thi công'), 'Gói khảo sát giai đoạn thiết kế bản vẽ thi công không vào dòng khảo sát giai đoạn nghiên cứu khả thi');
kiem(la('07/HĐ-GSKS', 'Giám sát công tác khảo sát'), 'Gói giám sát khảo sát vào dòng giám sát công tác khảo sát, không vào dòng giám sát thi công');
kiem(la('08/HĐ-KS', 'Khảo sát địa chất lập báo cáo nghiên cứu khả thi'), 'Gói khảo sát không ghi giai đoạn: vào dòng khảo sát còn lại chưa có giá');
const xl = dongCua('01/HĐ-XL');
kiem(xl.length === 2 && xl.indexOf('Xây dựng và thiết bị') >= 0 && xl.indexOf('Thiết bị') >= 0, 'Gói thi công gộp xây dựng và thiết bị gắn cả dòng xây dựng và dòng thiết bị');
const cc = (pb.cc || [])[0] || {};
kiem(cc.tb === 220000000 && cc.xd === 1760000000 && /CUNG CẤP, LẮP ĐẶT THIẾT BỊ/.test(cc.nguon || ''), 'Phần thiết bị = mục lớn "thiết bị" cuối bảng giá, quy theo giá hợp đồng (200 tr × 1.980/1.800 = 220 tr); dòng thiết bị trong hạng mục thi công tính vào xây dựng');


// Phần thiết bị theo bảng giá SAU phụ lục cuối (người dùng chốt 15/12/2026): phụ lục giảm khối lượng một dòng thiết bị thì phần thiết bị giảm theo
(function () {
  const plKL = [kl('I', 'NHÀ LÀM VIỆC', null, 'nhom'), kl('1', 'Bê tông móng', 1300000000, 'xl'), kl('2', 'Thiết bị vệ sinh', 100000000, 'tb'), kl('II', 'SÂN ĐƯỜNG', null, 'nhom'), kl('1', 'Đường bê tông', 200000000, 'xl'), kl('III', 'CUNG CẤP, LẮP ĐẶT THIẾT BỊ', null, 'nhom'), kl('1', 'Máy phát điện', 150000000, 'tb'), kl('', 'TỔNG CỘNG', 1750000000, 'tong')];
  const plDoc = { doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: '01/PLHĐ', ngay_van_ban: '2025-06-01', trich_yeu: 'Phụ lục hợp đồng thi công', hop_dong: { la_phu_luc: true, hop_dong_goc_so: '01/HĐ-XL', so_goi_thau: null, ten_goi_thau: 'Gói thầu XL01: Thi công xây dựng và lắp đặt thiết bị công trình', gia_tri_sau_phu_luc_vnd: 1925000000 },
    kl: { loai: 'phu_luc_hop_dong', so_hop_dong: '01/HĐ-XL', so_phu_luc: '01/PLHĐ', ngay: '2025-06-01', cot: COT, rows: plKL } };
  const docs2 = docs.slice(0, 2).concat([plDoc]);
  const ex2 = docs2.map(function (d, i) { return { dossier_id: DID, ref_id: 'HD-PLT' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Ho so ' + i + '.pdf' }; });
  const exR2 = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex2 }).map(function (i) { return i.json; });
  const out2 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR2 });
  const t2 = {}; out2.forEach(function (i) { if (i.json.key) t2[i.json.key] = i.json.value; });
  let s2 = t2.phan_bo_json || ''; for (let n = 2; n <= 8; n++) s2 += t2['phan_bo_json__' + n] || '';
  const c2 = (JSON.parse(s2).cc || [])[0] || {};
  kiem(c2.tb === 165000000 && c2.xd === 1760000000 && /sau phụ lục \(1 dòng đổi/.test(c2.nguon || ''), 'Phần thiết bị theo bảng giá sau phụ lục: Máy phát điện 200 tr → 150 tr, quy theo giá hợp đồng (150 × 1.980/1.800 = 165 tr), xây dựng = giá sau phụ lục 1.925 tr − 165 tr');
})();

// Gói tư vấn có phụ lục làm đổi giá (người dùng chốt 13/12/2026): nhiều dòng chi phí cùng tính chất công việc thì chọn dòng có giá trị
// CĐT đề nghị đúng bằng giá sau phụ lục cuối, rồi giá hợp đồng đầu, rồi giá theo QĐ kết quả lựa chọn nhà thầu
(function () {
  const rows2 = [
    r('', '', 'Tổng số', 1000000000, true), r('II', '', 'Xây dựng', 795000000),
    r('V', '', 'Tư vấn', 205000000, true),
    r('1', 'V', 'Giám sát thi công xây dựng hạng mục nhà chính', 95000000),
    r('2', 'V', 'Giám sát thi công xây dựng hạng mục sân đường', 110000000)
  ];
  const pl = { doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: '01/PL-GS1', ngay_van_ban: '2025-06-01', trich_yeu: 'Phụ lục hợp đồng giám sát', hop_dong: { la_phu_luc: true, hop_dong_goc_so: '11/HĐ-GS1', so_goi_thau: null, ten_goi_thau: 'Giám sát thi công xây dựng gói thầu số 01', gia_tri_sau_phu_luc_vnd: 110000000 } };
  const docs2 = [{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows2 },
    hd('11/HĐ-GS1', 'Giám sát thi công xây dựng gói thầu số 01', 100000000), pl, hd('12/HĐ-GS2', 'Giám sát thi công xây dựng gói thầu số 02', 95000000)];
  const ex2 = docs2.map(function (d, i) { return { dossier_id: DID, ref_id: 'HD-PL' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Hop dong PL ' + i + '.pdf' }; });
  const exR2 = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex2 }).map(function (i) { return i.json; });
  const out2 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR2 });
  const tt2 = {}; out2.forEach(function (i) { if (i.json.key) tt2[i.json.key] = i.json.value; });
  let s2 = tt2.phan_bo_json || ''; for (let n = 2; n <= 8; n++) s2 += tt2['phan_bo_json__' + n] || '';
  const pb2 = JSON.parse(s2);
  const dong2 = function (so) { const g = pb2.goi.filter(function (x) { return String(x.hop_dong).indexOf(so) >= 0; })[0]; return g ? g.dong.map(function (k) { return k.split('|')[2]; }) : []; };
  const a = dong2('11/HĐ-GS1'), b = dong2('12/HĐ-GS2');
  kiem(a.length === 1 && a[0] === 'Giám sát thi công xây dựng hạng mục sân đường'.slice(0, 40) && b.length === 1 && b[0] === 'Giám sát thi công xây dựng hạng mục nhà chính'.slice(0, 40),
    'Gói tư vấn có phụ lục đổi giá: ghép dòng có giá trị đề nghị bằng giá sau phụ lục cuối (' + JSON.stringify(a) + ' / ' + JSON.stringify(b) + ')');
  const r2 = pb2.rows['V|2|' + 'Giám sát thi công xây dựng hạng mục sân đường'.slice(0, 40)] || {};
  kiem(r2.gt === 100000000, 'Gói có phụ lục: cột giá trúng thầu vẫn là giá hợp đồng đầu (không có QĐ KQLCNT), giá sau phụ lục chỉ dùng để ghép và nhận xét (gt=' + r2.gt + ')');
})();

// Ghép gói (người dùng chốt 14/12/2026): gói khảo sát "giai đoạn thiết kế cơ sở" thuộc giai đoạn nghiên cứu khả thi; dòng chi phí chỉ ghi tên việc ("Bảo hiểm")
// ghép được với gói có tên dài lặp tên dự án ("Bảo hiểm công trình thuộc dự án …")
(function () {
  const rows3 = [
    r('', '', 'Tổng số', 400000000, true),
    r('V', '', 'Tư vấn', 300000000, true),
    r('1', 'V', 'Khảo sát địa hình lập báo cáo nghiên cứu khả thi', 20000000),
    r('2', 'V', 'Khảo sát địa hình lập thiết kế bản vẽ thi công', 30000000),
    r('3', 'V', 'Lập báo cáo nghiên cứu khả thi', 250000000),
    r('VI', '', 'Chi phí khác', 100000000, true),
    r('1', 'VI', 'Phí thẩm định báo cáo nghiên cứu khả thi', 2000000),
    r('2', 'VI', 'Bảo hiểm', 25000000),
    r('3', 'VI', 'Kiểm toán độc lập', 73000000)
  ];
  const docs3 = [{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows3 },
    hd('21/HĐ-KS', 'Tư vấn khảo sát địa hình dự án Nhà làm việc đơn vị thử nghiệm số một (giai đoạn thiết kế cơ sở)', 20000000),
    hd('22/HĐ-BH', 'Bảo hiểm công trình thuộc dự án Nhà làm việc đơn vị thử nghiệm số một', 25000000)];
  const ex3 = docs3.map(function (d, i) { return { dossier_id: DID, ref_id: 'HD-GD' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Hop dong GD ' + i + '.pdf' }; });
  const exR3 = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex3 }).map(function (i) { return i.json; });
  const m3 = { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [{ dossier_id: DID, key: 'ten_du_an', value: 'Nhà làm việc đơn vị thử nghiệm số một' }], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR3 };
  const out3 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', m3);
  const tt3 = {}; out3.forEach(function (i) { if (i.json.key) tt3[i.json.key] = i.json.value; });
  let s3 = tt3.phan_bo_json || ''; for (let n = 2; n <= 8; n++) s3 += tt3['phan_bo_json__' + n] || '';
  const pb3 = JSON.parse(s3);
  const gt3 = function (k) { return (pb3.rows[k] || {}).gt; };
  kiem(gt3('V|1|Khảo sát địa hình lập báo cáo nghiên cứu khả thi'.slice(0, 44)) === 20000000 && gt3('V|2|' + 'Khảo sát địa hình lập thiết kế bản vẽ thi công'.slice(0, 40)) === undefined, 'Gói khảo sát giai đoạn thiết kế cơ sở vào dòng khảo sát lập báo cáo nghiên cứu khả thi, không vào dòng thiết kế bản vẽ thi công');
  kiem(gt3('VI|2|Bảo hiểm') === 25000000 && gt3('VI|3|Kiểm toán độc lập') === undefined, 'Gói bảo hiểm công trình (tên lặp tên dự án) vào dòng chi phí "Bảo hiểm", không vào dòng kiểm toán');
})();

// Dự toán chi tiết (người dùng chốt 14/12/2026): quyết định dự toán mới nhất chỉ ghi khoản mục thì dòng chi tiết lấy ở bảng dự toán chi tiết gần nhất
// có tổng khoản mục khớp quyết định; khoản mục lệch thì không lấy; mỗi dòng dự toán vào một dòng chi phí, chỉ cộng dòng cùng việc, cùng đối tượng
(function () {
  const rows4 = [
    r('', '', 'Tổng số', 900000000, true),
    r('V', '', 'Tư vấn', 500000000, true),
    r('1', 'V', 'Khảo sát địa chất lập báo cáo nghiên cứu khả thi', 40000000),
    r('2', 'V', 'Khảo sát địa chất lập thiết kế bản vẽ thi công', 60000000),
    r('3', 'V', 'Thẩm định giá thiết bị', 20000000),
    r('4', 'V', 'Thẩm tra thiết kế bản vẽ thi công và dự toán', 50000000),
    r('5', 'V', 'Giám sát', 300000000),
    r('VI', '', 'Chi phí khác', 100000000, true),
    r('1', 'VI', 'Kiểm toán độc lập', 60000000),
    r('2', 'VI', 'Bảo hiểm', 40000000),
    r('VII', '', 'Dự phòng', 0, true)
  ];
  const qdMoi = { doc_group: 'PHAP_LY', loai_ho_so: 'du_toan', so_van_ban: '99/QĐ-THU', ngay_van_ban: '2025-11-01', du_toan: { tong_du_toan_vnd: 1000000000, hang_muc: [
    { ma: '1', ten: 'Chi phí tư vấn', gia_tri_vnd: 600000000 }, { ma: '2', ten: 'Chi phí khác', gia_tri_vnd: 120000000 }, { ma: '3', ten: 'Chi phí dự phòng', gia_tri_vnd: 280000000 }] } };
  const bangCT = { doc_group: 'CHI_PHI', loai_ho_so: 'du_toan', so_van_ban: 'BANG-DT-THU', ngay_van_ban: '2025-05-01', du_toan: { tong_du_toan_vnd: 1000000000, hang_muc: [
    { ma: 'I', ten: 'CHI PHÍ TƯ VẤN ĐẦU TƯ XÂY DỰNG', gia_tri_vnd: 600000000 },
    { ma: '1', cha: 'I', ten: 'Chi phí khảo sát giai đoạn thiết kế cơ sở', gia_tri_vnd: 50000000 },
    { ma: 'a', cha: '1', ten: 'Chi phí khảo sát địa chất', gia_tri_vnd: 45000000 },
    { ma: 'b', cha: '1', ten: 'Chi phí giám sát khảo sát (Bảng 2.23 Thông tư thử)', gia_tri_vnd: 5000000 },
    { ma: '2', cha: 'I', ten: 'Chi phí khảo sát địa chất giai đoạn thiết kế bản vẽ thi công', gia_tri_vnd: 65000000 },
    { ma: '3', cha: 'I', ten: 'Chi phí thẩm định giá thiết bị', gia_tri_vnd: 22000000 },
    { ma: '4', cha: 'I', ten: 'Chi phí thẩm định hồ sơ mời thầu xây lắp (Nghị định thử)', gia_tri_vnd: 8000000 },
    { ma: '5', cha: 'I', ten: 'Chi phí thẩm tra thiết kế xây dựng (Bảng 2.16 Thông tư thử)', gia_tri_vnd: 30000000 },
    { ma: '6', cha: 'I', ten: 'Chi phí thẩm tra dự toán công trình (Bảng 2.17 Thông tư thử)', gia_tri_vnd: 25000000 },
    { ma: '7', cha: 'I', ten: 'Chi phí giám sát thi công xây dựng (Bảng 2.21 Thông tư thử)', gia_tri_vnd: 400000000 },
    { ma: 'II', ten: 'CHI PHÍ KHÁC', gia_tri_vnd: 130000000 },
    { ma: '1', cha: 'II', ten: 'Chi phí kiểm toán (Nghị định thử)', gia_tri_vnd: 80000000 },
    { ma: '2', cha: 'II', ten: 'Chi phí bảo hiểm công trình', gia_tri_vnd: 50000000 },
    { ma: 'III', ten: 'DỰ PHÒNG', gia_tri_vnd: 270000000 },
    { ma: '1', cha: 'III', ten: 'Chi phí dự phòng', gia_tri_vnd: 270000000 }] } };
  const docs4 = [{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows4 }, qdMoi, bangCT];
  const ex4 = docs4.map(function (d, i) { return { dossier_id: DID, ref_id: 'DT-CT' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Du toan ' + i + '.pdf' }; });
  const exR4 = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex4 }).map(function (i) { return i.json; });
  const out4 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR4 });
  const tt4 = {}; out4.forEach(function (i) { if (i.json.key) tt4[i.json.key] = i.json.value; });
  let s4 = tt4.phan_bo_json || ''; for (let n = 2; n <= 8; n++) s4 += tt4['phan_bo_json__' + n] || '';
  const pb4 = JSON.parse(s4), dt4 = function (k) { const m = k.split('|'); return (pb4.rows[m[0] + '|' + m[1] + '|' + m[2].slice(0, 40)] || {}).dt; };
  kiem(pb4.du_toan.nguon.indexOf('99/QĐ-THU') === 0 && pb4.du_toan.nhom.TV === 600000000 && /BANG-DT-THU/.test(pb4.du_toan.chi_tiet.TV || ''), 'Dự toán chi tiết: tổng khoản mục theo quyết định mới nhất, dòng chi tiết tư vấn lấy ở bảng chi tiết có tổng khớp');
  kiem(dt4('V|1|Khảo sát địa chất lập báo cáo nghiên cứu khả thi') === 45000000 && dt4('V|2|Khảo sát địa chất lập thiết kế bản vẽ thi công') === 65000000, 'Dự toán chi tiết: dòng con không ghi giai đoạn lấy giai đoạn ở dòng cha (thiết kế cơ sở = khả thi)');
  kiem(dt4('V|3|Thẩm định giá thiết bị') === 22000000 && dt4('V|4|Thẩm tra thiết kế bản vẽ thi công và dự toán') === 55000000 && dt4('V|5|Giám sát') === 400000000, 'Dự toán chi tiết: chỉ cộng dòng cùng việc, cùng đối tượng (thẩm tra thiết kế + thẩm tra dự toán); không gộp thẩm định HSMT vào thẩm định giá, giám sát khảo sát vào giám sát thi công');
  kiem(dt4('VI|1|Kiểm toán độc lập') === undefined && dt4('VI|2|Bảo hiểm') === undefined && !pb4.du_toan.chi_tiet.KHAC && pb4.canh_bao.some(function (c) { return /khoan muc KHAC/.test(c) && /khong lay dong chi tiet/.test(c); }), 'Dự toán chi tiết: khoản mục có tổng bảng chi tiết khác quyết định thì không lấy dòng chi tiết, cảnh báo');
})();

// Dat_Du_Toan_Raw (người dùng chốt 08/12/2026): cột Tổng dự toán được duyệt lấy theo quyết định dự toán trong hồ sơ, số Mẫu 04 giữ ở du_toan_mau04_vnd
const dtRaw = function (rs) { return rs.map(function (x, i) { return Object.assign({ dossier_id: DID, ref_id: 'CP-THU001', row_number: i + 2 }, x); }); };
const m04 = dtRaw([
  { code: '', parent_code: '', name: 'Tổng số', approved_budget_vnd: 3000000000 },
  { code: 'I', parent_code: '', name: 'Chi phí xây dựng và thiết bị', approved_budget_vnd: 2500000000 },
  { code: 'II', parent_code: '', name: 'Chi phí quản lý dự án', approved_budget_vnd: 100000000 },
  { code: 'III', parent_code: '', name: 'Chi phí tư vấn', approved_budget_vnd: 300000000 },
  { code: '1', parent_code: 'III', name: 'Lập báo cáo kinh tế kỹ thuật', approved_budget_vnd: 200000000 },
  { code: '2', parent_code: 'III', name: 'Giám sát thi công', approved_budget_vnd: 100000000 },
  { code: 'IV', parent_code: '', name: 'Chi phí dự phòng', approved_budget_vnd: 100000000 }]);
const pbDT = { rows: { 'III|1|Lập báo cáo kinh tế kỹ thuật': { dt: 210000000 } }, du_toan: { nguon: 'QĐ thử', tong: 3000000000, nhom: { XD: 2300000000, TB: 300000000, QLDA: 110000000, TV: 260000000, DP: 30000000 } } };
const chayDT = function (raw, pbx) { return chay('nodes/WF-0/Dat_Du_Toan_Raw.js', { Gop_Config: [{ dossier_id: DID }], Phan_Nhom_Ho_So: [{ _dich: 'ttda', key: 'phan_bo_json', value: JSON.stringify(pbx), nguon: 'CP-THU001' }] }, raw.map(function (j) { return { json: j }; })).map(function (i) { return i.json; }); };
const kqDT = chayDT(m04, pbDT), theoDong = {}; kqDT.forEach(function (o) { theoDong[o.row_number] = o; });
kiem(theoDong[3].approved_budget_vnd === 2600000000 && theoDong[3].du_toan_mau04_vnd === 2500000000 && /gộp xây dựng và thiết bị/.test(theoDong[3].du_toan_nguon), 'Dự toán: khoản mục "xây dựng và thiết bị" lấy số quyết định (cộng xây dựng và thiết bị), giữ số Mẫu 04 ở du_toan_mau04_vnd');
kiem(theoDong[2].approved_budget_vnd === 3000000000 && theoDong[4].approved_budget_vnd === 110000000 && theoDong[8].approved_budget_vnd === 30000000, 'Dự toán: dòng tổng và các khoản mục lấy theo quyết định');
kiem(theoDong[6].approved_budget_vnd === 210000000 && theoDong[7].approved_budget_vnd === 100000000 && /không ghi chi tiết/.test(theoDong[7].du_toan_nguon), 'Dự toán: dòng chi tiết có trong bảng dự toán lấy theo quyết định, không có thì giữ số Mẫu 04 và ghi nguồn');
const lan2 = m04.map(function (x) { return Object.assign({}, x, theoDong[x.row_number] || {}); });
kiem(chayDT(lan2, pbDT).length === 0, 'Dự toán: chạy lại không đổi số, không lấy số quyết định đã ghi làm số Mẫu 04');
const pbGT = JSON.parse(JSON.stringify(pbDT)); pbGT.rows['III|2|Giám sát thi công'] = { gt: 95000000 };
const kqGT = {}; chayDT(m04, pbGT).forEach(function (o) { kqGT[o.row_number] = o; });
kiem(kqGT[7].gia_trung_thau_he_thong === 95000000 && kqGT[6].gia_trung_thau_he_thong === '' && kqGT[7].winning_bid_or_contract_vnd === undefined, 'Cột xám gia_trung_thau_he_thong: ghi giá hệ thống tính (phan_bo_json.gt), dòng chưa có giá để trống, không ghi vào cột chuyên viên nhập');
const pbNg = JSON.parse(JSON.stringify(pbDT)); pbNg.rows['III|1|Lập báo cáo kinh tế kỹ thuật'].dt_nguon = 'BANG-DT-THU ngay 2025-05-01';
const kqNg = {}; chayDT(m04, pbNg).forEach(function (o) { kqNg[o.row_number] = o; });
kiem(kqNg[6].approved_budget_vnd === 210000000 && /dòng chi tiết theo BANG-DT-THU/.test(kqNg[6].du_toan_nguon), 'Dự toán: dòng chi tiết lấy từ bảng dự toán chi tiết khác quyết định thì ghi rõ nguồn');
const khongQD = chayDT(m04, { rows: {} });
kiem(khongQD.length === m04.length && khongQD.every(function (o) { return o.approved_budget_vnd === o.du_toan_mau04_vnd && /chưa có quyết định dự toán/.test(o.du_toan_nguon); }), 'Dự toán: hồ sơ không có quyết định dự toán thì giữ số Mẫu 04, ghi nguồn');
// phan_bo_json không đổi nên Tong_Hop_Thong_Tin không xuất lại: lấy bản đã lưu (Doc_TTDA_Cu), ghép mảnh key__2
const pbStr = JSON.stringify(pbDT), cat = Math.floor(pbStr.length / 2);
const tuCu = chay('nodes/WF-0/Dat_Du_Toan_Raw.js', { Gop_Config: [{ dossier_id: DID }], Phan_Nhom_Ho_So: [{ _dich: 'log' }], Doc_TTDA_Cu: [{ dossier_id: DID, key: 'phan_bo_json', value: pbStr.slice(0, cat), nguon: 'CP-THU001' }, { dossier_id: DID, key: 'phan_bo_json__2', value: pbStr.slice(cat), nguon: 'CP-THU001' }] }, m04.map(function (j) { return { json: j }; })).map(function (i) { return i.json; });
kiem(tuCu.length === kqDT.length && tuCu.every(function (o, i) { return o.approved_budget_vnd === kqDT[i].approved_budget_vnd; }), 'Dự toán: phan_bo_json không đổi (không có trong đầu ra Tong_Hop_Thong_Tin) thì lấy bản đã lưu ở Thong_Tin_Du_An, ghép mảnh');

// Bộ mẫu biểu, Mẫu 06/QTDA (chốt 14/12/2026): WF-0 Phan_Nhom_Ho_So ghi mau_qtda_co (gộp mọi file), vat_tu_ton_dong_vnd do code cộng từng dòng; Mẫu 06 ghi "không có" = 0, Doc_Exact_Store không bỏ khối m06 rỗng
const chayMau = function (dsDoc, ttCu) {
  const exM = dsDoc.map(function (d, i) { return { dossier_id: DID, ref_id: 'KB-MAU' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Mau ' + i + '.xlsx' }; });
  const exMR = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: exM }).map(function (i) { return i.json; });
  const mM = { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: ttCu || [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exMR };
  const o = chay('nodes/WF-0/Phan_Nhom_Ho_So.js', mM, chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', mM));
  const k = {}; o.forEach(function (i) { if (i.json._dich === 'ttda') k[i.json.key] = i.json.value; }); return k;
};
const m06 = { dong: [{ stt: '1', nhom: 'I', ten: 'Vật tư A', gia_tri_con_lai_vnd: 3900000, don_vi: 'Đơn vị X' }, { stt: '1', nhom: 'II', ten: 'Thiết bị B', gia_tri_con_lai_vnd: 500000, don_vi: 'Thanh lý' }], tong_gia_tri_vnd: 4400000, khong_co: false, doc_duoc: true };
const kM1 = chayMau([{ doc_group: 'KBNN_CONG_NO_TAI_SAN', mau_qtda: { m01: { nguon_von: [], chi_phi: [], tong_de_nghi_vnd: 1000 }, m06: m06 }, danh_sach_mau: ['01', '02', '06'] }, { doc_group: 'CHI_PHI', ten_mau: '04/QTDA', rows: rows, danh_sach_mau: ['04'] }]);
kiem(kM1.mau_qtda_co === '01, 02, 04, 06', 'Bộ mẫu: gộp danh sách mẫu của mọi file (Mẫu 04 từ bảng chi phí)');
kiem(kM1.vat_tu_ton_dong_vnd === '4400000' && JSON.parse(kM1.vat_tu_ton_dong_json).giao_tiep_nhan_vnd === 3900000 && JSON.parse(kM1.vat_tu_ton_dong_json).xu_ly_vnd === 500000, 'Mẫu 06: code cộng giá trị còn lại từng dòng, tách nhóm I (giao tiếp nhận) và II (xử lý)');
const kM2 = chayMau([{ doc_group: 'KBNN_CONG_NO_TAI_SAN', mau_qtda: { m06: { dong: [], tong_gia_tri_vnd: null, khong_co: true, doc_duoc: true } }, danh_sach_mau: ['06'] }]);
kiem(kM2.vat_tu_ton_dong_vnd === '0' && kM2.mau_qtda_co === '06', 'Mẫu 06 ghi "không có": giữ khối m06, vat_tu_ton_dong_vnd = 0');
const kM3 = chayMau([{ doc_group: 'KBNN_CONG_NO_TAI_SAN', mau_qtda: { m01: { nguon_von: [{ ten: 'Vốn ngân sách tỉnh', loai_von: 'nsdp', tmdt_vnd: 900000000 }], chi_phi: [], tong_de_nghi_vnd: 690000000 } }, danh_sach_mau: ['03', '08'] }]);
kiem(kM3.mau_qtda_co === '03, 08' && kM3.vat_tu_ton_dong_vnd === undefined, 'Mẫu 08: bảng vốn, chi phí ở m01 nhưng không tính là có Mẫu 01');
const kM4 = chayMau([{ doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong' }], [{ dossier_id: DID, key: 'vat_tu_ton_dong_vnd', value: '4400000' }]);
kiem(kM4.mau_qtda_co === 'khong' && kM4.vat_tu_ton_dong_vnd === '', 'Không còn Mẫu 06: ghi mau_qtda_co = khong, xóa vat_tu_ton_dong_vnd cũ');

// Mẫu 07 ghi số đã thanh toán của cả hợp đồng ở một dòng mà hợp đồng thuộc nhiều dòng chi phí (gói gộp xây dựng và thiết bị; người dùng chốt 15/12/2026):
// chia cho mọi dòng của gói theo tỷ lệ giá trị đề nghị, đánh dấu tt_goi; Mẫu 07 đã ghi riêng từng dòng của gói thì giữ nguyên
(function () {
  const rows5 = [r('', '', 'Tổng số', 2050000000, true), r('II', '', 'Xây dựng', 1800000000), r('III', '', 'Thiết bị', 200000000), r('IV', '', 'Quản lý dự án', 50000000)];
  const chay5 = function (dongM07) {
    const docs5 = [{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows5, mau_07: { dong: dongM07 } },
      hd('01/HĐ-XL', 'Gói thầu XL01: Thi công xây dựng và lắp đặt thiết bị công trình', 1980000000, { kl: { loai: 'hop_dong', so_hop_dong: '01/HĐ-XL', cot: COT, rows: bang } })];
    const ex5 = docs5.map(function (d, i) { return { dossier_id: DID, ref_id: 'HD-TT' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Thu ' + i + '.pdf' }; });
    const exR5 = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex5 }).map(function (i) { return i.json; });
    const o5 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR5 });
    const t5 = {}; o5.forEach(function (i) { if (i.json.key) t5[i.json.key] = i.json.value; });
    let s5 = t5.phan_bo_json || ''; for (let n = 2; n <= 8; n++) s5 += t5['phan_bo_json__' + n] || '';
    return JSON.parse(s5);
  };
  const m07 = function (ma, nd, nhom, v) { return { ma: ma, noi_dung: nd, nhom: nhom, don_vi: 'Nhà thầu thử', so_hop_dong: '01/HĐ-XL', da_giai_ngan_vnd: v }; };
  const p1 = chay5([m07('1', 'Thi công xây dựng và lắp đặt thiết bị công trình', 'Xây dựng', 2050000000), m07('2', 'Quản lý dự án', 'Quản lý dự án', 50000000)]);
  const xd = p1.rows['|II|Xây dựng'] || {}, tb = p1.rows['|III|Thiết bị'] || {};
  kiem(xd.tt === 1845000000 && tb.tt === 205000000 && xd.tt_goi && xd.tt_goi === tb.tt_goi, 'Mẫu 07 ghi thanh toán cả hợp đồng gói gộp xây dựng và thiết bị ở một dòng: chia 1.845 tr / 205 tr theo tỷ lệ giá trị đề nghị, đánh dấu cùng gói');
  kiem(!(p1.rows['|IV|Quản lý dự án'] || {}).tt_goi, 'Dòng của hợp đồng chỉ thuộc một dòng chi phí không bị đánh dấu gói');
  const p2 = chay5([m07('1', 'Thi công xây dựng', 'Xây dựng', 1800000000), m07('2', 'Cung cấp, lắp đặt thiết bị', 'Thiết bị', 250000000)]);
  const xd2 = p2.rows['|II|Xây dựng'] || {}, tb2 = p2.rows['|III|Thiết bị'] || {};
  kiem(xd2.tt === 1800000000 && tb2.tt === 250000000 && !xd2.tt_goi, 'Mẫu 07 đã ghi riêng phần xây dựng, thiết bị của cùng hợp đồng thì giữ nguyên số từng dòng');
})();

// Báo cáo kiểm toán (người dùng chốt 16/12/2026): số kết quả kiểm toán chép nguyên văn từ bảng chi tiết của báo cáo vào từng dòng chi phí (kể cả dòng nhóm, dòng tổng),
// dòng báo cáo không có thì để trống (không lấy số chủ đầu tư); báo cáo tự mâu thuẫn (dòng nhóm khác cộng dòng con, bảng phụ khác bảng chi tiết) thì ghi pb.kt.mau_thuan
(function () {
  const rows6 = [r('', '', 'Tổng số', 2299000000, true), r('II', '', 'Xây dựng', 2000000000), r('IV', '', 'Quản lý dự án', 50000000),
    r('V', '', 'Tư vấn', 150000000, true), r('1', 'V', 'Khảo sát địa chất lập báo cáo nghiên cứu khả thi', 40000000), r('2', 'V', 'Tư vấn đấu thầu thiết kế', 10000000), r('3', 'V', 'Giám sát', 100000000),
    r('VI', '', 'Chi phí khác', 99000000, true), r('1', 'VI', 'Kiểm toán độc lập', 60000000), r('2', 'VI', 'Bảo hiểm', 39000000)];
  const ct = { so_bao_cao: '01/BCKT', ngay_bao_cao: '2026-01-10', chi_tiet: [
    { ma: 'A', ten: 'CHI PHÍ XÂY DỰNG', de_nghi_vnd: 2100000000, kiem_toan_vnd: 2000000000 }, { ma: '1', cha: 'A', ten: 'Chi phí xây dựng', de_nghi_vnd: 2100000000, kiem_toan_vnd: 2000000000 },
    { ma: 'B', ten: 'CHI PHÍ QUẢN LÝ DỰ ÁN', de_nghi_vnd: 50000000, kiem_toan_vnd: 50000000 },
    { ma: 'C', ten: 'CHI PHÍ TƯ VẤN ĐẦU TƯ XÂY DỰNG', de_nghi_vnd: 150000000, kiem_toan_vnd: 150000000 },
    { ma: '1', cha: 'C', ten: 'Chi phí khảo sát địa chất', de_nghi_vnd: 40000000, kiem_toan_vnd: 40000000 },
    { ma: '2', cha: 'C', ten: 'Chi phí lập HSYC, đánh giá HSĐX tư vấn thiết kế', de_nghi_vnd: 10000000, kiem_toan_vnd: 10000000 },
    { ma: '3', cha: 'C', ten: 'Chi phí giám sát thi công xây dựng', de_nghi_vnd: 100000000, kiem_toan_vnd: 100000000 },
    { ma: '4', cha: 'C', ten: 'Chi phí thẩm định HSYC', de_nghi_vnd: null, kiem_toan_vnd: null },
    { ma: 'D', ten: 'CHI PHÍ KHÁC', de_nghi_vnd: 99000000, kiem_toan_vnd: 98000000 },
    { ma: '1', cha: 'D', ten: 'Chi phí kiểm toán', de_nghi_vnd: 59000000, kiem_toan_vnd: 59000000 }, { ma: '2', cha: 'D', ten: 'Bảo hiểm công trình', de_nghi_vnd: 39000000, kiem_toan_vnd: 39000000 },
    { ma: 'TONG', ten: 'TỔNG CỘNG', de_nghi_vnd: 2399000000, kiem_toan_vnd: 2298000000 }],
    bang_phu: [{ ten_bang: 'Bảng chi tiết chi phí khác', dong: [{ ma: 'C', ten: 'CHI PHÍ KHÁC', kiem_toan_vnd: 90000000 }, { ma: '1', cha: 'C', ten: 'Chi phí kiểm toán', kiem_toan_vnd: 59000000 }, { ma: '2', cha: 'C', ten: 'Bảo hiểm công trình', kiem_toan_vnd: 39000000 }] }] };
  const chay6 = function (them) {
    const docs6 = [{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows6 }, Object.assign({ doc_group: 'KIEM_TOAN', so_van_ban: '01/BCKT', ngay_van_ban: '2026-01-10', kiem_toan: { so_bao_cao: '01/BCKT', gia_tri_kiem_toan_vnd: 2298000000, chi_tiet: [{ khoan_muc: 'Chi phí xây lắp', gia_tri_kiem_toan_vnd: 2000000000 }, { khoan_muc: 'Chi phí tư vấn ĐTXD', gia_tri_kiem_toan_vnd: 150000000 }] } }, them)];
    const ex6 = docs6.map(function (d, i) { return { dossier_id: DID, ref_id: (i ? 'KT-' : 'CP-') + 'KT' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Thu ' + i + '.pdf' }; });
    const exR6 = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex6 }).map(function (i) { return i.json; });
    const o6 = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR6 });
    const t6 = {}; o6.forEach(function (i) { if (i.json.key) t6[i.json.key] = i.json.value; });
    let s6 = t6.phan_bo_json || ''; for (let n = 2; n <= 8; n++) s6 += t6['phan_bo_json__' + n] || '';
    return JSON.parse(s6);
  };
  const p = chay6({ kiem_toan_ct: ct }), kt = function (k) { return (p.rows[k] || {}).kt; };
  kiem(kt('|II|Xây dựng') === 2000000000 && kt('|IV|Quản lý dự án') === 50000000 && kt('|V|Tư vấn') === 150000000 && kt('|VI|Chi phí khác') === 98000000 && kt('||Tổng số') === 2298000000, 'Kiểm toán: dòng nhóm, dòng khoản mục, dòng tổng lấy đúng số báo cáo ghi');
  kiem(kt('V|1|Khảo sát địa chất lập báo cáo nghiên cứu') === 40000000 && kt('V|2|Tư vấn đấu thầu thiết kế') === 10000000 && kt('V|3|Giám sát') === 100000000, 'Kiểm toán: dòng con tên khác nhau vẫn ghép đúng (tên, số tiền, độ giống)');
  kiem(kt('VI|1|Kiểm toán độc lập') === 59000000 && kt('VI|2|Bảo hiểm') === 39000000, 'Kiểm toán: số kiểm toán khác số chủ đầu tư vẫn chép số báo cáo (không lấy số chủ đầu tư)');
  kiem(p.kt && p.kt.chua_ghep.length === 0, 'Kiểm toán: dòng báo cáo không có số (không thực hiện) không bị báo chưa ghép');
  const mt = (p.kt && p.kt.mau_thuan) || [];
  kiem(mt.length === 3 && mt.some(function (s) { return /dòng D "CHI PHÍ KHÁC" ghi giá trị đề nghị 99\.000\.000, cộng các dòng con 98\.000\.000/.test(s); }) && mt.some(function (s) { return /ghi "CHI PHÍ KHÁC" kiểm toán 90\.000\.000, bảng chi tiết chi phí ghi 98\.000\.000/.test(s); }), 'Kiểm toán: báo mâu thuẫn nội bộ (dòng nhóm khác cộng dòng con, bảng phụ khác bảng chi tiết), không báo chỗ đã khớp');
  const q = chay6({});
  kiem((q.rows['|V|Tư vấn'] || {}).kt === 150000000 && (q.rows['|II|Xây dựng'] || {}).kt === 2000000000 && (q.rows['V|1|Khảo sát địa chất lập báo cáo nghiên cứu'] || {}).kt === undefined, 'Kiểm toán chỉ có bảng theo khoản mục: ghép vào dòng nhóm, dòng con để trống');
})();

// Quyết định dự toán chỉ có một phần khoản mục (người dùng chốt 21/12/2026): không làm dự toán dòng tổng, khoản mục; dự toán lấy QĐ dự án (Doc_Exact_Store
// giữ bảng dự toán QĐ dự án, đánh dấu _du_toan_du_phong); dòng chi tiết trùng tên vẫn lấy số của quyết định một phần khoản mục
(function () {
  const rows = [
    r('', '', 'Tổng số', 1000000000, true),
    r('I', '', 'Chi phí xây dựng', 700000000),
    r('II', '', 'Chi phí quản lý dự án', 50000000),
    r('III', '', 'Chi phí tư vấn', 200000000, true),
    r('1', 'III', 'Lập báo cáo nghiên cứu khả thi', 80000000),
    r('2', 'III', 'Giám sát thi công xây dựng', 120000000),
    r('IV', '', 'Chi phí khác', 50000000, true),
    r('1', 'IV', 'Phí thẩm định báo cáo nghiên cứu khả thi', 10000000),
    r('2', 'IV', 'Bảo hiểm công trình', 40000000)];
  const qdDA = { doc_group: 'PHAP_LY', loai_ho_so: 'quyet_dinh_du_an', so_van_ban: '10/QĐ-THU', ngay_van_ban: '2024-01-10', trich_yeu: 'Phê duyệt dự án đầu tư xây dựng', du_toan: { tong_du_toan_vnd: 1100000000, hang_muc: [
    { ten: 'Chi phí xây dựng', gia_tri_vnd: 750000000 }, { ten: 'Chi phí quản lý dự án', gia_tri_vnd: 60000000 }, { ten: 'Chi phí tư vấn', gia_tri_vnd: 210000000 },
    { ten: 'Chi phí khác', gia_tri_vnd: 55000000 }, { ten: 'Chi phí dự phòng', gia_tri_vnd: 25000000 }] } };
  const qdMP = { doc_group: 'PHAP_LY', loai_ho_so: 'du_toan', so_van_ban: '20/QĐ-THU', ngay_van_ban: '2024-06-01', du_toan: { tong_du_toan_vnd: 95000000, hang_muc: [
    { ma: 'I', ten: 'CHI PHÍ TƯ VẤN', gia_tri_vnd: 85000000 }, { ma: '1', cha: 'I', ten: 'Chi phí lập báo cáo nghiên cứu khả thi', gia_tri_vnd: 85000000 },
    { ma: 'II', ten: 'CHI PHÍ KHÁC', gia_tri_vnd: 10000000 }, { ma: '1', cha: 'II', ten: 'Phí thẩm định báo cáo nghiên cứu khả thi', gia_tri_vnd: 10000000 },
    { ma: '2', cha: 'II', ten: 'Chi phí rà phá bom mìn', gia_tri_vnd: 0 }] } };
  const pbCua = function (ds) {
    const ex = ds.map(function (d, i) { return { dossier_id: DID, ref_id: 'MP-' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Van ban ' + i + '.pdf' }; });
    const exR = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: ex }).map(function (i) { return i.json; });
    const out = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exR });
    const tt = {}; out.forEach(function (i) { if (i.json.key) tt[i.json.key] = i.json.value; });
    let v = tt.phan_bo_json || ''; for (let n = 2; n <= 8; n++) v += tt['phan_bo_json__' + n] || '';
    return { pb: JSON.parse(v), exR: exR };
  };
  const k1 = 'III|1|Lập báo cáo nghiên cứu khả thi', k2 = 'IV|1|Phí thẩm định báo cáo nghiên cứu khả thi';
  const a = pbCua([{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows }, qdDA, qdMP]), pa = a.pb;
  kiem(a.exR.some(function (x) { return /_du_toan_du_phong/.test(x.payload_json) && /"du_toan"/.test(x.payload_json); }), 'Dự toán một phần: Doc_Exact_Store giữ bảng dự toán QĐ dự án (đánh dấu dự phòng), không xóa');
  kiem(pa.du_toan.nguon.indexOf('10/QĐ-THU') === 0 && pa.du_toan.tong === 1100000000 && pa.du_toan.nhom.XD === 750000000 && pa.du_toan.nhom.TV === 210000000 && pa.du_toan.theo_qd_du_an === true, 'Dự toán một phần: QĐ dự toán chỉ có tư vấn, chi phí khác không làm dự toán tổng, khoản mục; lấy QĐ dự án');
  kiem(pa.rows[k1].dt === 85000000 && pa.rows[k1].dt_mot_phan === 1 && /20\/QĐ-THU/.test(pa.rows[k1].dt_nguon) && pa.rows[k2].dt === 10000000, 'Dự toán một phần: dòng chi tiết trùng tên vẫn lấy số của quyết định một phần khoản mục, ghi nguồn');
  kiem(!pa.du_toan.them.length && pa.canh_bao.some(function (c) { return /chi co mot phan khoan muc/.test(c) && /thieu XD, QLDA/.test(c); }), 'Dự toán một phần: dòng không ghép được không thêm vào Phụ lục 02; cảnh báo khoản mục thiếu');
  // không có QĐ dự án: không có dự toán tổng, khoản mục; Dat_Du_Toan_Raw giữ Mẫu 04, dòng chi tiết trùng tên lấy số quyết định
  const pn = pbCua([{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rows }, qdMP]).pb;
  kiem(!pn.du_toan.nhom && pn.du_toan.mot_phan.length === 1 && pn.rows[k1].dt === 85000000, 'Dự toán một phần, không có QĐ dự án: không dựng dự toán khoản mục, vẫn giữ số dòng chi tiết');
  const raw = dtRaw([
    { code: '', parent_code: '', name: 'Tổng số', approved_budget_vnd: 1000000000 },
    { code: 'III', parent_code: '', name: 'Chi phí tư vấn', approved_budget_vnd: 200000000 },
    { code: '1', parent_code: 'III', name: 'Lập báo cáo nghiên cứu khả thi', approved_budget_vnd: 80000000 },
    { code: '2', parent_code: 'III', name: 'Giám sát thi công xây dựng', approved_budget_vnd: 120000000 }]);
  const kq = {}; chayDT(raw, pn).forEach(function (o) { kq[o.row_number] = o; });
  kiem(kq[2].approved_budget_vnd === 1000000000 && kq[3].approved_budget_vnd === 200000000 && /một phần khoản mục/.test(kq[2].du_toan_nguon) && kq[4].approved_budget_vnd === 85000000 && /20\/QĐ-THU/.test(kq[4].du_toan_nguon) && kq[5].approved_budget_vnd === 120000000, 'Dự toán một phần: Raw giữ Mẫu 04 ở dòng tổng, khoản mục; dòng chi tiết trùng tên lấy số quyết định');
})();

// Người dùng chốt 21/12/2026: (A) QĐ phê duyệt (điều chỉnh) giá/dự toán gói thầu chỉ là giá gói thầu, không làm giá trúng thầu;
// (B) gói gộp xây dựng và thiết bị chưa có cơ cấu giá mà hồ sơ có gói thiết bị riêng: giá gói gộp vào dòng xây dựng, dòng thiết bị lấy giá gói thiết bị
(function () {
  const rowsAB = [
    r('', '', 'Tổng số', 3300000000, true),
    r('II', '', 'Xây dựng', 2600000000, true), r('II.1', 'II', 'Chi phí xây dựng', 2600000000),
    r('III', '', 'Thiết bị', 480000000, true), r('III.1', 'III', 'Chi phí thiết bị', 480000000),
    r('V', '', 'Tư vấn', 220000000, true), r('1', 'V', 'Khảo sát địa chất, lập thiết kế bản vẽ thi công và dự toán', 200000000), r('2', 'V', 'Thẩm tra thiết kế bản vẽ thi công và dự toán', 20000000)];
  const qdGia = { doc_group: 'PHAP_LY', loai_ho_so: 'ket_qua_lcnt', so_van_ban: '76/QĐ-THU', ngay_van_ban: '2024-03-13', trich_yeu: 'Phê duyệt điều chỉnh giá dự toán các gói thầu: số 01; 02 dự án thử',
    lcnt: { goi_thau: [{ so_goi: '01', ten_goi: 'Tư vấn khảo sát địa chất, lập thiết kế bản vẽ thi công và dự toán', gia_trung_thau_vnd: 260000000 }, { so_goi: '02', ten_goi: 'Thẩm tra thiết kế bản vẽ thi công và dự toán', gia_trung_thau_vnd: 25000000 }] } };
  const dsAB = [{ doc_group: 'CHI_PHI', loai_ho_so: 'mau_04_qtda', rows: rowsAB }, qdGia,
    hd('01/HĐ-TK', 'Gói thầu số 01: Tư vấn khảo sát địa chất, lập thiết kế bản vẽ thi công và dự toán', 200000000),
    hd('02/HĐ-TT', 'Gói thầu số 02: Thẩm tra thiết kế bản vẽ thi công và dự toán', 20000000),
    hd('05/HĐXL', 'Gói thầu số 05: Thi công xây dựng và lắp đặt thiết bị', 2500000000),
    hd('06/HĐTB', 'Gói thầu số 06: Cung cấp và lắp đặt thiết bị văn phòng và dạy học', 480000000)];
  const exAB = dsAB.map(function (d, i) { return { dossier_id: DID, ref_id: 'AB-' + i, store_type: 'exact', chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d), source_file: 'Van ban ' + i + '.pdf' }; });
  const exRAB = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: exAB }).map(function (i) { return i.json; });
  const oAB = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', { Gop_Config: [{ dossier_id: DID }], Doc_Raw_Chi_Phi_CDT: [], Doc_TTDA_Cu: [], Gom_File: [{ dossier_id: DID, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: exRAB });
  const tAB = {}; oAB.forEach(function (i) { if (i.json.key) tAB[i.json.key] = i.json.value; });
  let vAB = tAB.phan_bo_json || ''; for (let n = 2; n <= 8; n++) vAB += tAB['phan_bo_json__' + n] || '';
  const pAB = JSON.parse(vAB), gtAB = function (k) { const m = k.split('|'); return (pAB.rows[m[0] + '|' + m[1] + '|' + m[2].slice(0, 40)] || {}).gt; };
  kiem(gtAB('V|1|Khảo sát địa chất, lập thiết kế bản vẽ thi công và dự toán') === 200000000 && gtAB('V|2|Thẩm tra thiết kế bản vẽ thi công và dự toán') === 20000000, 'QĐ điều chỉnh giá dự toán gói thầu chỉ là giá gói thầu: cột giá trúng thầu lấy giá hợp đồng, không lấy giá trong QĐ');
  kiem(gtAB('II|II.1|Chi phí xây dựng') === 2500000000 && gtAB('III|III.1|Chi phí thiết bị') === 480000000 && pAB.canh_bao.some(function (c) { return /thiet bi rieng/.test(c); }), 'Gói gộp xây dựng và thiết bị chưa có cơ cấu giá, có gói thiết bị riêng: gói gộp vào dòng xây dựng, dòng thiết bị lấy giá gói thiết bị');
})();

console.log(loi ? 'Thử ghép gói WF-0: ' + loi + ' lỗi' : 'Thử ghép gói WF-0: không lỗi');
process.exit(loi ? 1 : 0);
