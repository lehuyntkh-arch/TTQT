// Thử WF-0 Dung_Khoi_Luong trên dữ liệu tự dựng (không gắn hồ sơ thật nào). Quy tắc người dùng chốt 15/12/2026:
// - Khoi_Luong và Nghiem_Thu có ba dòng tổng hệ thống tính (loai tong_he_thong): phần xây dựng, phần thiết bị, cộng; WF-B, WF-C không đọc các dòng này;
// - đơn giá của biên bản nghiệm thu (chỉ có cột khối lượng) lấy theo dòng cùng tên, cùng đơn vị của bảng giá hợp đồng sau phụ lục; thành tiền tính bằng code;
// - khối lượng biên bản đọc nhầm gấp 1.000 lần (số thập phân "310,8" thành 310800) thì chia lại;
// - dòng phụ lục ghi đơn vị khác dòng hợp đồng nhưng cùng nhóm, cùng khối lượng, cùng đơn giá, tên gần giống thì vẫn là cùng dòng.
const fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'nodes/WF-0/Dung_Khoi_Luong.js'), 'utf8');
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const DID = 'TEST-THU';
const COT = ['stt', 'ma_hieu', 'ten', 'don_vi', 'kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke', 'thay_doi', 'loai', 'nhom'];
const d = function (stt, ten, dv, kl, dg, loai, nhom, thayDoi) { return [stt, null, ten, dv, kl, dg, kl !== null && dg !== null ? Math.round(kl * dg) : null, null, null, null, null, thayDoi || null, loai, nhom]; };
const n = function (stt, ten, dv, kl, loai, nhom) { return [stt, null, ten, dv, kl, null, null, null, null, kl, null, null, loai, nhom]; };
const nh = function (stt, ten, cha) { return [stt, null, ten, null, null, null, null, null, null, null, null, null, 'nhom', cha || null]; };
const HD = '05/2024/HĐ-XL';
const hopDong = { loai: 'hop_dong', loai_goi: 'xay_dung_thiet_bi', so_hop_dong: HD, ngay: '2024-05-01', goi_thau: 'Thi công xây dựng và lắp đặt thiết bị', tong_bang_vnd: 231080000, cot: COT, rows: [
  nh('I', 'PHẦN XÂY DỰNG'),
  d('1', 'Bê tông móng', 'm3', 10.5, 1000000, 'xl', 'I PHẦN XÂY DỰNG'),
  d('2', 'Trát tường ngoài dày 1,5cm', 'm2', 310.8, 100000, 'xl', 'I PHẦN XÂY DỰNG'),
  nh('II', 'CUNG CẤP LẮP ĐẶT THIẾT BỊ'),
  d('1', 'Bình bột ABC 8kg', 'bình', 44, 900000, 'xl', 'II CUNG CẤP LẮP ĐẶT THIẾT BỊ'),
  d('2', 'Máy bơm chữa cháy', 'cái', 2, 50000000, 'xl', 'II CUNG CẤP LẮP ĐẶT THIẾT BỊ')
] };
// phụ lục ghi lại cả bảng: bình bột ghi đơn vị khác (cùng khối lượng, đơn giá), máy bơm giảm còn 1 cái
const phuLuc = { loai: 'phu_luc_hop_dong', loai_goi: 'xay_dung_thiet_bi', so_hop_dong: HD, so_phu_luc: '01/PLHĐ', ngay: '2024-09-01', tong_bang_vnd: 181080000, cot: COT, rows: [
  nh('I', 'PHẦN XÂY DỰNG'),
  d('1', 'Bê tông móng', 'm3', 10.5, 1000000, 'xl', 'I PHẦN XÂY DỰNG'),
  d('2', 'Trát tường ngoài dày 1,5cm', 'm2', 310.8, 100000, 'xl', 'I PHẦN XÂY DỰNG'),
  nh('II', 'CUNG CẤP LẮP ĐẶT THIẾT BỊ'),
  d('1', 'Bình bột ABC 8kg', 'cái', 44, 900000, 'xl', 'II CUNG CẤP LẮP ĐẶT THIẾT BỊ'),
  d('2', 'Máy bơm chữa cháy', 'cái', 1, 50000000, 'xl', 'II CUNG CẤP LẮP ĐẶT THIẾT BỊ')
] };
// biên bản nghiệm thu KLHT chỉ có khối lượng; dòng trát tường đọc nhầm 310,8 thành 310800
const bienBan = { loai: 'nghiem_thu', nguon: 'bbnt_klht', so_hop_dong: HD, so_bien_ban: '01/NT-KLHT', ngay: '2024-12-01', cot: COT, rows: [
  nh('I', 'PHẦN XÂY DỰNG'),
  n('1', 'Bê tông móng', 'm3', 10.5, 'xl', 'I PHẦN XÂY DỰNG'),
  n('2', 'Trát tường ngoài dày 1,5cm', 'm2', 310800, 'xl', 'I PHẦN XÂY DỰNG'),
  nh('II', 'CUNG CẤP LẮP ĐẶT THIẾT BỊ'),
  n('1', 'Máy bơm chữa cháy', 'cái', 1, 'xl', 'II CUNG CẤP LẮP ĐẶT THIẾT BỊ'),
  n('2', 'Hạng mục không có trong hợp đồng', 'bộ', 3, 'xl', 'II CUNG CẤP LẮP ĐẶT THIẾT BỊ')
] };
const ex = [hopDong, phuLuc, bienBan].map(function (k, i) { return { dossier_id: DID, ref_id: ['HD-AAAAAA', 'PL-BBBBBB', 'NT-CCCCCC'][i], chunk_no: 1, payload_json: JSON.stringify({ kl: k }), source_file: 'File ' + i + '.pdf' }; });
const m = { Gop_Config: [{ dossier_id: DID }], Doc_Exact_Store: ex };
const $ = function (t) { const a = (m[t] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; } }; };

(new Function('$', 'return (async function(){' + code + '})()'))($).then(function (o) {
  const kl = o.filter(function (i) { return i.json._dich === 'kl'; }).map(function (i) { return i.json; });
  const nt = o.filter(function (i) { return i.json._dich === 'nt'; }).map(function (i) { return i.json; });
  const tong = function (a, chu) { return a.filter(function (r) { return r.loai === 'tong_he_thong' && r.ten.indexOf(chu) >= 0; })[0] || {}; };
  kiem(kl.filter(function (r) { return /Bình bột/.test(r.ten); }).length === 1, 'Phụ lục ghi đơn vị khác (bình → cái), cùng nhóm, khối lượng, đơn giá: vẫn là một dòng, không thêm dòng mới');
  const kX = tong(kl, 'XÂY DỰNG'), kT = tong(kl, 'THIẾT BỊ'), kC = tong(kl, 'CỘNG');
  kiem(kX.thanh_tien === 41580000 && kT.thanh_tien === 89600000 && kC.thanh_tien === 131180000, 'Khoi_Luong: 3 dòng tổng sau phụ lục (XD 41,58 tr; TB 39,6 + 50 = 89,6 tr; cộng 131,18 tr)');
  kiem(kT.thanh_tien_hd_goc === 139600000 && kX.stt === 'Σ' && kX.dossier_id === DID, 'Khoi_Luong: cột thanh_tien_hd_goc là tổng theo hợp đồng gốc (TB 139,6 tr), stt Σ, có dossier_id');
  kiem(/thiếu 49\.900\.000/.test(kC.nguon || ''), 'Khoi_Luong: dòng cộng so với giá cuối bảng phụ lục (181,08 tr) và báo phần thiếu 49,9 tr');
  const tr = nt.filter(function (r) { return /Trát tường/.test(r.ten); })[0] || {};
  kiem(tr.kl_hd === 310.8 && tr.kl_luy_ke === 310.8 && tr.don_gia === 100000 && tr.tt_luy_ke === 31080000, 'Nghiem_Thu: khối lượng đọc nhầm 310800 chia lại 310,8; đơn giá theo hợp đồng sau phụ lục; thành tiền tính bằng code');
  const nX = tong(nt, 'XÂY DỰNG'), nT = tong(nt, 'THIẾT BỊ'), nC = tong(nt, 'CỘNG');
  kiem(nX.tt_luy_ke === 41580000 && nT.tt_luy_ke === 50000000 && nC.tt_luy_ke === 91580000, 'Nghiem_Thu: 3 dòng tổng lũy kế (XD 41,58 tr; TB 50 tr theo mục thiết bị; cộng 91,58 tr)');
  kiem(/1 dòng chưa có đơn giá/.test(nC.nhom || ''), 'Nghiem_Thu: dòng không có trong hợp đồng để trống đơn giá, dòng cộng ghi số dòng chưa có đơn giá');
  console.log(loi ? 'Thử Khoi_Luong, Nghiem_Thu WF-0: ' + loi + ' lỗi' : 'Thử Khoi_Luong, Nghiem_Thu WF-0: không lỗi');
  process.exit(loi ? 1 : 0);
}).catch(function (e) { console.log('LỖI  chạy Dung_Khoi_Luong: ' + e.message); process.exit(1); });
