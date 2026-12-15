// Thử quy tắc WF-B Chay_Quy_Tac trên dữ liệu tự dựng (không gắn hồ sơ thật nào), để mỗi lần sửa code kiểm quy tắc đúng cho mọi hồ sơ.
// R14: Tổng dự toán được duyệt theo Mẫu 04/QTDA của CĐT so với quyết định dự toán mới nhất đọc từ hồ sơ (phan_bo_json.du_toan).
const fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'nodes', 'WF-B', 'Chay_Quy_Tac.js'), 'utf8');
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };

// Mẫu 04 giả lập: dòng tổng, 4 khoản mục; dự toán cột approved_budget_vnd
const dong = function (code0, ten, dt, cdt, nhom) { return { dossier_id: 'TEST-THU', ref_id: 'CP-THU001', code: code0, parent_code: '', name: ten, is_summary_group: nhom ? 'TRUE' : 'FALSE', approved_budget_vnd: dt, tmdt_vnd: dt, cdt_settlement_vnd: cdt, verified_settlement_vnd: '', paid_amount_vnd: '', row_number: 0 }; };
const mau04 = function (xd, tb, qlda, dp) {
  const rs = [dong('', 'Tổng số', xd + tb + qlda + dp, xd + tb + qlda, true), dong('I', 'Chi phí xây dựng', xd, xd, false), dong('II', 'Chi phí thiết bị', tb, tb, false), dong('III', 'Chi phí quản lý dự án', qlda, qlda, false), dong('IV', 'Chi phí dự phòng', dp, 0, false)];
  rs.forEach(function (r, i) { r.row_number = i + 2; });
  return rs;
};
const chay = function (raw, duToan) {
  const pb = { rows: {}, canh_bao: [], du_toan: duToan };
  const data = {
    Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }],
    Doc_Thong_Tin_Du_An: [{ dossier_id: 'TEST-THU', key: 'phan_bo_json', value: JSON.parse(JSON.stringify(JSON.stringify(pb))) }, { dossier_id: 'TEST-THU', key: 'nhom_du_an', value: 'C' }],
    Doc_Raw_Chi_Phi_CDT: raw, Doc_Nguon_Von: [], Doc_Von_Theo_Nam: [], Doc_Findings_Cu: []
  };
  const $ = function (n) { return { first: function () { return { json: (data[n] || [{}])[0] || {} }; }, all: function () { if (!(n in data)) { throw new Error('khong co ' + n); } return data[n].map(function (j) { return { json: j }; }); } }; };
  return new Function('$', 'return (function(){' + code + '})()')($).map(function (i) { return i.json; });
};
const r14 = function (kq) { return kq.filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R14'; }); };
const qd = function (xd, tb, qlda, dp) { return { nguon: 'QĐ thử', tong: xd + tb + qlda + dp, nhom: { XD: xd, TB: tb, QLDA: qlda, DP: dp } }; };

kiem(r14(chay(mau04(1000000000, 200000000, 50000000, 30000000), qd(1000000000, 200000000, 50000000, 30000000))).length === 0, 'R14: Mẫu 04 khớp quyết định dự toán thì không cảnh báo');
kiem(r14(chay(mau04(1000000400, 200000000, 50000000, 30000000), qd(1000000000, 200000000, 50000000, 30000000))).length === 0, 'R14: lệch dưới 1.000 đồng (làm tròn) thì không cảnh báo');
const k = r14(chay(mau04(900000000, 200000000, 50000000, 130000000), qd(1000000000, 200000000, 50000000, 30000000)));
kiem(k.length === 1 && k[0].severity === 'Cao' && /Xây dựng: Mẫu 04 900\.000\.000, quyết định 1\.000\.000\.000/.test(k[0].message) && /Dự phòng/.test(k[0].message), 'R14: Mẫu 04 lệch khoản mục thì một cảnh báo Cao, nêu từng khoản mục lệch');
const g = r14(chay(mau04(1000000000, 200000000, 50000000, 30000000), { nguon: 'QĐ thử', tong: 1280000000, nhom: { XD: 1200000000, QLDA: 50000000, DP: 30000000 } }));
kiem(g.length === 0, 'R14: quyết định gộp xây dựng và thiết bị, Mẫu 04 tách riêng mà tổng bằng nhau thì không cảnh báo');
kiem(r14(chay(mau04(900000000, 200000000, 50000000, 130000000), null)).length === 0, 'R14: hồ sơ không có quyết định dự toán đọc được thì không chạy');

// Sau khi WF-0 Dat_Du_Toan_Raw ghi dự toán theo quyết định vào approved_budget_vnd: số Mẫu 04 nằm ở du_toan_mau04_vnd
const daGhi = function (raw, qdRaw) { return raw.map(function (r, i) { const q = qdRaw[i]; return Object.assign({}, r, { du_toan_mau04_vnd: r.approved_budget_vnd, approved_budget_vnd: q.approved_budget_vnd, du_toan_nguon: 'QĐ thử' }); }); };
const qdThu = qd(1000000000, 200000000, 50000000, 30000000);
const k2 = r14(chay(daGhi(mau04(900000000, 200000000, 50000000, 130000000), mau04(1000000000, 200000000, 50000000, 30000000)), qdThu));
kiem(k2.length === 1 && /Xây dựng: Mẫu 04 900\.000\.000, quyết định 1\.000\.000\.000/.test(k2[0].message) && /du_toan_mau04_vnd/.test(k2[0].message), 'R14: cột dự toán đã theo quyết định, số Mẫu 04 ở du_toan_mau04_vnd lệch thì vẫn cảnh báo');
kiem(r14(chay(daGhi(mau04(1000000000, 200000000, 50000000, 30000000), mau04(1000000000, 200000000, 50000000, 30000000)), qdThu)).length === 0, 'R14: cột dự toán đã theo quyết định, Mẫu 04 khớp thì không cảnh báo');
const r09dt = function (kq) { return kq.filter(function (f) { return f._dich === 'finding' && /\|du-toan-chua-co-qd$/.test(f.finding_id); }); };
kiem(r09dt(chay(mau04(900000000, 200000000, 50000000, 130000000), null)).length === 1, 'R09: hồ sơ không có quyết định dự toán thì cảnh báo cột dự toán đang theo Mẫu 04');
kiem(r09dt(chay(mau04(900000000, 200000000, 50000000, 130000000), qdThu)).length === 0, 'R09: có quyết định dự toán thì không cảnh báo thiếu');

// R12 (người dùng chốt 10/12/2026): gói thi công gộp xây dựng và thiết bị, CĐT đề nghị gộp hết vào chi phí xây dựng (thiết bị bằng 0) mà dự toán có thiết bị.
// Thẩm tra: khoản mục thiết bị = phần thiết bị của giá hợp đồng (pb.cc.tb), xây dựng = phần còn lại; tổng gói không đổi; số đã thanh toán chuyển theo.
const chayR12 = function (xdCDT, tbCDT, gtXD, gtTB, daTT, status) {
  const raw = [dong('', 'Tổng số', 0, xdCDT + tbCDT + 50000000, true), dong('I', 'Chi phí xây dựng', 900000000, xdCDT, false), dong('II', 'Chi phí thiết bị', 150000000, tbCDT, false), dong('III', 'Chi phí quản lý dự án', 60000000, 50000000, false)];
  raw.forEach(function (r, i) { r.row_number = i + 2; });
  const pb = { rows: { '|I|Chi phí xây dựng': { gt: gtXD + gtTB, tt: daTT }, '|II|Chi phí thiết bị': { gt: gtTB, tt: 0 }, '|III|Chi phí quản lý dự án': { gt: 50000000, tt: 50000000 } }, canh_bao: [],
    cc: [{ goi: 'XL-THU', ten: 'Thi công xây dựng và lắp đặt thiết bị', hop_dong: 'HĐ-THU', xd: gtXD, tb: gtTB, nguon: 'mục thiết bị của bảng giá hợp đồng', dong_xd: ['|I|Chi phí xây dựng'], dong_tb: ['|II|Chi phí thiết bị'] }] };
  const fdCu = status ? ['I-Chi phí xây dựng', 'II-Chi phí thiết bị'].map(function (k) { return { dossier_id: 'TEST-THU', finding_id: 'TEST-THU|R12|' + k, rule_id: 'R12', status: status }; }) : [];
  const data = { Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }], Doc_Thong_Tin_Du_An: [{ dossier_id: 'TEST-THU', key: 'phan_bo_json', value: JSON.stringify(pb) }, { dossier_id: 'TEST-THU', key: 'nhom_du_an', value: 'C' }],
    Doc_Raw_Chi_Phi_CDT: raw, Doc_Nguon_Von: [], Doc_Von_Theo_Nam: [], Doc_Findings_Cu: fdCu };
  const $ = function (n) { return { first: function () { return { json: (data[n] || [{}])[0] || {} }; }, all: function () { if (!(n in data)) { throw new Error('khong co ' + n); } return data[n].map(function (j) { return { json: j }; }); } }; };
  return new Function('$', 'return (function(){' + code + '})()')($).map(function (i) { return i.json; });
};
const ghiRaw = function (kq, rn, truong) { const u = kq.filter(function (f) { return f._dich === 'raw' && f.row_number === rn && f[truong] !== undefined; }); return u.length ? u[u.length - 1][truong] : null; };
const r12a = chayR12(1000000000, 0, 880000000, 120000000, 1000000000, null).filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R12'; });
kiem(r12a.length === 2 && r12a.some(function (f) { return /Chi phí thiết bị" là 120\.000\.000/.test(f.message); }) && r12a.some(function (f) { return /Chi phí xây dựng" là 880\.000\.000/.test(f.message); }), 'R12: CĐT gộp hết vào xây dựng thì đề xuất thiết bị = phần thiết bị giá hợp đồng, xây dựng = phần còn lại');
// Giá trị đề nghị của gói nhỏ hơn giá hợp đồng: thiết bị vẫn = phần thiết bị giá hợp đồng (không chia tỷ lệ)
const r12b = chayR12(990000000, 0, 880000000, 120000000, 990000000, null).filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R12'; });
kiem(r12b.some(function (f) { return /Chi phí thiết bị" là 120\.000\.000/.test(f.message); }) && r12b.some(function (f) { return /Chi phí xây dựng" là 870\.000\.000/.test(f.message); }), 'R12: tổng gói khác giá hợp đồng thì thiết bị vẫn theo giá hợp đồng, xây dựng nhận phần chênh');
const r12c = chayR12(1000000000, 0, 880000000, 120000000, 1000000000, 'Chấp nhận');
kiem(ghiRaw(r12c, 3, 'verified_settlement_vnd') === 880000000 && ghiRaw(r12c, 4, 'verified_settlement_vnd') === 120000000, 'R12 Chấp nhận: ghi giá trị thẩm tra xây dựng 880.000.000, thiết bị 120.000.000 vào Raw');
kiem(ghiRaw(r12c, 3, 'paid_amount_vnd') === 880000000 && ghiRaw(r12c, 4, 'paid_amount_vnd') === 120000000, 'R12 Chấp nhận: số đã thanh toán của gói chuyển theo (không sinh công nợ ảo)');
const lk12 = r12c.filter(function (f) { return f._dich === 'lock' && f.key === 'verified_total'; })[0];
kiem(lk12 && lk12.value_vnd === 1050000000, 'R12 Chấp nhận: tổng giá trị thẩm tra không đổi');
const r12d = chayR12(1000000000, 0, 880000000, 120000000, 1000000000, 'Bỏ qua');
kiem(ghiRaw(r12d, 4, 'verified_settlement_vnd') === null, 'R12 Bỏ qua: giữ phân bổ của chủ đầu tư, không ghi Raw');
const r12e = chayR12(880000000, 120000000, 879999520, 120000480, 1000000000, null).filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R12'; });
kiem(r12e.length === 0, 'R12: CĐT đã tách xây dựng, thiết bị, chỉ chênh 480 đồng do làm tròn nghìn đồng thì không đề xuất (15/12/2026)');

// R13 đơn giá (chốt 15/12/2026): đơn giá nghiệm thu bằng đơn giá một dòng hợp đồng cùng đơn vị, tên giống thì không lệch; đơn giá không có trong hợp đồng thì lệch
(function () {
  const fs2 = require('fs'), p2 = require('path');
  const c13 = fs2.readFileSync(p2.join(__dirname, '..', 'nodes/WF-B/Doi_Chieu_KL.js'), 'utf8');
  const chung = { dossier_id: 'TEST-THU', hop_dong_key: 'HD-THU', so_hop_dong: 'HĐ-THU', goi_thau: 'Thi công', loai_goi: 'xay_dung' };
  const K = function (rn, ten, dv, kl, dg, nhom) { return Object.assign({ row_number: rn, ma_hieu: '', ten: ten, don_vi: dv, kl: kl, don_gia: dg, thanh_tien: Math.round(kl * dg), loai: 'xl', nhom: nhom }, chung); };
  const N = function (rn, ten, dv, kl, dg, nhom) { return Object.assign({ row_number: rn, ref_id: 'NT-THU', ngay: '2025-01-01', dot: '', ma_hieu: '', ten: ten, don_vi: dv, kl_hd: kl, kl_luy_ke: kl, don_gia: dg, thanh_tien: Math.round(kl * dg), tt_luy_ke: Math.round(kl * dg), loai: 'xl', nhom: nhom }, chung); };
  const kl13 = [K(2, 'Xây tường gạch đặc', 'm3', 10, 2000000, 'Nhà A'), K(3, 'Xây tường gạch đặc', 'm3', 10, 1500000, 'Nhà B'), K(4, 'Trát tường', 'm2', 50, 100000, 'Nhà A')];
  const nt13 = [N(2, 'Xây tường gạch đặc', 'm3', 10, 1500000, 'Nhà A'), N(3, 'Xây tường gạch đặc', 'm3', 10, 2000000, 'Nhà B'), N(4, 'Trát tường', 'm2', 50, 120000, 'Nhà A')];
  const d13 = { Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }], Doc_Findings_Cu: [], Doc_Khoi_Luong: kl13, Doc_Nghiem_Thu: nt13 };
  const $13 = function (n) { return { first: function () { return { json: (d13[n] || [{}])[0] || {} }; }, all: function () { return (d13[n] || []).map(function (j) { return { json: j }; }); } }; };
  const o13 = new Function('$', '$input', c13)($13, { all: function () { return []; }, first: function () { return { json: {} }; } }).map(function (i) { return i.json; });
  const giaKL = o13.filter(function (x) { return x._dich === 'kl' && /đơn giá/.test(x.ghi_chu_lech || ''); }).map(function (x) { return x.row_number; });
  kiem(giaKL.length === 1 && giaKL[0] === 4, 'R13: hai dòng cùng tên giá khác nhau ghép chéo không báo lệch đơn giá; đơn giá 120.000 không có trong hợp đồng (HĐ 100.000) vẫn báo');
  // Nguyên nhân thiếu (chốt 15/12/2026): cặp không ghép được (hai dòng hợp đồng cùng tên, biên bản ghi khối lượng hợp đồng không trùng dòng nào),
  // biên bản không có công việc, nghiệm thu một phần, ngoài hợp đồng
  const kl2 = [K(2, 'Cửa đi nhôm hệ 55', 'm2', 3.36, 1000000, 'Nhà A'), K(3, 'Cửa đi nhôm hệ 55', 'm2', 48.84, 1000000, 'Nhà B'), K(4, 'Lát gạch nền 600x600', 'm2', 20, 300000, 'Nhà A'), K(5, 'Trát tường', 'm2', 50, 100000, 'Nhà A')];
  const nt2 = [N(2, 'Cửa đi nhôm hệ 55', 'm2', 122.19, 1000000, 'Nhà C'), N(3, 'Cửa đi nhôm hệ 55', 'm2', 48.84, 1000000, 'Nhà B'), N(4, 'Trát tường', 'm2', 50, 100000, 'Nhà A'), N(5, 'Lắp đặt camera giám sát', 'bộ', 2, 5000000, 'Nhà A')];
  nt2[2].kl_luy_ke = 30; nt2[2].tt_luy_ke = 3000000;
  const d2 = { Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }], Doc_Findings_Cu: [], Doc_Khoi_Luong: kl2, Doc_Nghiem_Thu: nt2 };
  const $2 = function (n) { return { first: function () { return { json: (d2[n] || [{}])[0] || {} }; }, all: function () { return (d2[n] || []).map(function (j) { return { json: j }; }); } }; };
  const o2 = new Function('$', '$input', c13)($2, { all: function () { return []; }, first: function () { return { json: {} }; } }).map(function (i) { return i.json; });
  const ghiKL = function (rn) { const x = o2.filter(function (y) { return y._dich === 'kl' && y.row_number === rn; })[0]; return x ? x.ghi_chu_lech : ''; };
  const ghiNT = function (rn) { const x = o2.filter(function (y) { return y._dich === 'nt' && y.row_number === rn; })[0]; return x ? x.ghi_chu_lech : ''; };
  const fd2 = function (duoi) { return o2.filter(function (y) { return y._dich === 'finding' && new RegExp('\\|' + duoi + '$').test(y.finding_id); })[0]; };
  kiem(/có thể là Nghiem_Thu dòng 2/.test(ghiKL(2)) && /có thể là Khoi_Luong dòng 2/.test(ghiNT(2)) && !!fd2('can-xem') && !!fd2('ngoai-hd') && /1 dòng nghiệm thu không tìm thấy/.test(fd2('ngoai-hd').message) && /không có dòng hợp đồng nào tên giống/.test(ghiNT(5)), 'R13: dòng hợp đồng NT 0 và dòng biên bản chưa ghép cùng tên, cùng đơn vị: ghi chéo "có thể là …", Findings can-xem, không tính ngoài hợp đồng (chỉ còn dòng camera)');
  kiem(/biên bản không có dòng nào tên giống/.test(ghiKL(4)) && /nghiệm thu một phần/.test(ghiKL(5)), 'R13: dòng hợp đồng biên bản không có ghi rõ nguyên nhân; nghiệm thu ít hơn hợp đồng ghi "nghiệm thu một phần"');
  const lech2 = fd2('lech');
  kiem(lech2 && /THIẾU MỘT PHẦN so với hợp đồng 1 dòng/.test(lech2.message) && /KHÔNG CÓ công việc của hợp đồng 1 dòng/.test(lech2.message), 'R13: Findings tách thiếu một phần và biên bản không có công việc');
})();

// R15 (chốt 12/12/2026): mỗi hồ sơ một dòng chọn nghị định thanh toán qua Kho bạc; lựa chọn (y_kien_cv) giữ qua các lần chạy
const r15 = function (kq) { return kq.filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R15'; }); };
const k15 = r15(chay(mau04(1000000000, 200000000, 50000000, 30000000), null));
kiem(k15.length === 1 && k15[0].finding_id === 'TEST-THU|R15|nghi-dinh-thanh-toan' && k15[0].status === 'Mới' && /ghi 193 vào y_kien_cv/.test(k15[0].can_quyet), 'R15: một dòng chọn nghị định, status Mới, câu hỏi hướng dẫn ghi 193');
const chayCu = function (cu) { const raw = mau04(1000000000, 200000000, 50000000, 30000000); const pb = { rows: {}, canh_bao: [], du_toan: null };
  const data = { Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }], Doc_Thong_Tin_Du_An: [{ dossier_id: 'TEST-THU', key: 'phan_bo_json', value: JSON.stringify(pb) }, { dossier_id: 'TEST-THU', key: 'nhom_du_an', value: 'C' }], Doc_Raw_Chi_Phi_CDT: raw, Doc_Nguon_Von: [], Doc_Von_Theo_Nam: [], Doc_Findings_Cu: cu };
  const $ = function (n) { return { first: function () { return { json: (data[n] || [{}])[0] || {} }; }, all: function () { if (!(n in data)) { throw new Error('khong co ' + n); } return data[n].map(function (j) { return { json: j }; }); } }; };
  return new Function('$', 'return (function(){' + code + '})()')($).map(function (i) { return i.json; }); };
const k15b = r15(chayCu([{ finding_id: 'TEST-THU|R15|nghi-dinh-thanh-toan', dossier_id: 'TEST-THU', rule_id: 'R15', status: 'Ý kiến riêng', y_kien_cv: '193' }]));
kiem(k15b.length === 1 && k15b[0].y_kien_cv === '193' && k15b[0].status === 'Ý kiến riêng', 'R15: chạy lại giữ lựa chọn 193 ở y_kien_cv');
const k15c = r15(chayCu([{ finding_id: 'TEST-THU|R15|nghi-dinh-thanh-toan', dossier_id: 'TEST-THU', rule_id: 'R15', status: 'Chấp nhận', y_kien_cv: '' }]));
kiem(k15c.length === 1 && k15c[0].status === 'Chấp nhận', 'R15: chạy lại giữ Chấp nhận (Nghị định 254/2025)');

// R09 bộ mẫu biểu theo Điều 4 TT 73/2026/TT-BTC và Mẫu 06 (chốt 14/12/2026): WF-0 ghi mau_qtda_co, vat_tu_ton_dong_vnd, vat_tu_ton_dong_json
const chayTT = function (them) { const raw = mau04(1000000000, 200000000, 50000000, 30000000); const pb = { rows: {}, canh_bao: [], du_toan: null };
  const tt = [{ dossier_id: 'TEST-THU', key: 'phan_bo_json', value: JSON.stringify(pb) }, { dossier_id: 'TEST-THU', key: 'nhom_du_an', value: 'C' }].concat(Object.keys(them).map(function (k) { return { dossier_id: 'TEST-THU', key: k, value: them[k] }; }));
  const data = { Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }], Doc_Thong_Tin_Du_An: tt, Doc_Raw_Chi_Phi_CDT: raw, Doc_Nguon_Von: [], Doc_Von_Theo_Nam: [], Doc_Findings_Cu: [] };
  const $ = function (n) { return { first: function () { return { json: (data[n] || [{}])[0] || {} }; }, all: function () { if (!(n in data)) { throw new Error('khong co ' + n); } return data[n].map(function (j) { return { json: j }; }); } }; };
  return new Function('$', 'return (function(){' + code + '})()')($).map(function (i) { return i.json; }); };
const r09m = function (kq, re) { return kq.filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R09' && re.test(f.finding_id); }); };
const dongLog = function (kq) { return kq.filter(function (f) { return f._dich === 'log'; }).map(function (f) { return String(f.ghi_chu || ''); }).join(' '); };
kiem(r09m(chayTT({ mau_qtda_co: '01, 02, 03, 04, 05, 06, 07', vat_tu_ton_dong_vnd: '0' }), /thieu-mau-|mau-08|vat-tu|mau-06/).length === 0, 'R09 mẫu: đủ Mẫu 01–07, Mẫu 06 ghi không có thì không cảnh báo');
const tm = r09m(chayTT({ mau_qtda_co: '01, 03, 04, 07', vat_tu_ton_dong_vnd: '' }), /thieu-mau-/);
kiem(tm.length === 3 && ['02', '05', '06'].every(function (k) { return tm.some(function (f) { return /thieu-mau-/.test(f.finding_id) && f.finding_id.slice(-2) === k && /khoản 1 Điều 4 Thông tư số 73\/2026\/TT-BTC/.test(f.message); }); }), 'R09 mẫu: dự án hoàn thành thiếu Mẫu 02, 05, 06 thì ba dòng thieu-mau-xx theo khoản 1 Điều 4');
const m8 = chayTT({ mau_qtda_co: '03, 08' });
kiem(r09m(m8, /thieu-mau-07$/).length === 1 && r09m(m8, /thieu-mau-0[124-6]$/).length === 0, 'R09 mẫu: hồ sơ Mẫu 08 chỉ đòi Mẫu 03, 07, 08 (thiếu 07 thì báo 07, không đòi 01, 02, 04, 05, 06)');
kiem(r09m(m8, /\|mau-08$/).length === 1 && r09m(m8, /\|mau-08$/)[0].severity === 'Cao' && /khoản 2 Điều 7 Nghị định số 193\/2026/.test(r09m(m8, /\|mau-08$/)[0].message) && /Điều 18/.test(r09m(m8, /\|mau-08$/)[0].message), 'R09 Mẫu 08: một dòng Cao nêu khoản 2 Điều 7, Điều 18 NĐ 193/2026');
kiem(r09m(chayTT({ mau_qtda_co: 'khong' }), /thieu-mau-/).length === 7, 'R09 mẫu: hồ sơ không có mẫu nào thì báo thiếu đủ 7 mẫu');
const cu = chayTT({});
kiem(r09m(cu, /thieu-mau-/).length === 0 && /chua co khoa mau_qtda_co/.test(dongLog(cu)), 'R09 mẫu: dữ liệu WF-0 cũ (chưa có mau_qtda_co) thì không báo thiếu, chỉ ghi Run_Log');
const vt = r09m(chayTT({ mau_qtda_co: '01, 02, 03, 04, 05, 06, 07', vat_tu_ton_dong_vnd: '4400000', vat_tu_ton_dong_json: JSON.stringify({ giao_tiep_nhan_vnd: 3900000, xu_ly_vnd: 500000, ds: [{ ten: 'Vật tư A', gia_tri_con_lai_vnd: 3900000, don_vi: 'Đơn vị X' }, { ten: 'Thiết bị B', gia_tri_con_lai_vnd: 500000, don_vi: 'Thanh lý' }], canh_bao: [] }) }), /vat-tu-ton-dong$/);
kiem(vt.length === 1 && vt[0].amount_vnd === 4400000 && /4\.400\.000 đồng \(giao đơn vị tiếp nhận 3\.900\.000 đồng; xử lý theo quy định 500\.000 đồng\)/.test(vt[0].message), 'R09 Mẫu 06: có giá trị tồn đọng thì một dòng cho chuyên viên quyết, nêu tổng và hai nhóm');
kiem(r09m(chayTT({ mau_qtda_co: '01, 02, 03, 04, 05, 06, 07' }), /mau-06-chua-doc$/).length === 1, 'R09 Mẫu 06: có mẫu mà chưa đọc được số thì báo xem tay');

// R05, công nợ theo cả hợp đồng (người dùng chốt 15/12/2026): Mẫu 07 ghi thanh toán chung của hợp đồng thuộc nhiều dòng (WF-0 đánh dấu tt_goi)
(function () {
  const raw = [dong('', 'Tổng số', 0, 1000000000 + 50000000, true), dong('I', 'Chi phí xây dựng', 900000000, 900000000, false), dong('II', 'Chi phí thiết bị', 150000000, 100000000, false), dong('III', 'Chi phí quản lý dự án', 60000000, 50000000, false)];
  raw.forEach(function (r, i) { r.row_number = i + 2; });
  const chayG = function (ttXD, ttTB, goi) {
    const pb = { rows: { '|I|Chi phí xây dựng': { tt: ttXD, tt_goi: goi }, '|II|Chi phí thiết bị': { tt: ttTB, tt_goi: goi }, '|III|Chi phí quản lý dự án': { tt: 30000000 } }, canh_bao: [] };
    const data = { Form_Ma_Ho_So: [{ dossier_id: 'TEST-THU' }], Doc_Thong_Tin_Du_An: [{ dossier_id: 'TEST-THU', key: 'phan_bo_json', value: JSON.stringify(pb) }, { dossier_id: 'TEST-THU', key: 'nhom_du_an', value: 'C' }], Doc_Raw_Chi_Phi_CDT: JSON.parse(JSON.stringify(raw)), Doc_Nguon_Von: [], Doc_Von_Theo_Nam: [], Doc_Findings_Cu: [] };
    const $ = function (n) { return { first: function () { return { json: (data[n] || [{}])[0] || {} }; }, all: function () { if (!(n in data)) { throw new Error('khong co ' + n); } return data[n].map(function (j) { return { json: j }; }); } }; };
    return new Function('$', 'return (function(){' + code + '})()')($).map(function (i) { return i.json; });
  };
  const lkG = function (kq, k) { const l = kq.filter(function (f) { return f._dich === 'lock' && f.key === k; })[0]; return l ? l.value_vnd : null; };
  const r05 = function (kq) { return kq.filter(function (f) { return f._dich === 'finding' && f.rule_id === 'R05' && /\|(I|II)-|goi-/.test(f.finding_id); }); };
  const g1 = chayG(918000000, 102000000, 'XL-THU');
  kiem(r05(g1).length === 1 && /goi-XL-THU$/.test(r05(g1)[0].finding_id) && r05(g1)[0].amount_vnd === 20000000 && /thanh toán thừa 20\.000\.000/.test(r05(g1)[0].message), 'R05 gói nhiều dòng: một dòng theo cả hợp đồng, thừa 20.000.000 (không báo từng khoản mục)');
  kiem(lkG(g1, 'no_phai_thu_total') === 20000000 && lkG(g1, 'no_phai_tra_total') === 20000000, 'Công nợ gói nhiều dòng: phải thu 20.000.000 tính trên cả hợp đồng; phải trả chỉ còn quản lý dự án 20.000.000');
  const g2 = chayG(1020000000, 0, 'XL-THU');
  kiem(r05(g2).length === 1 && r05(g2)[0].amount_vnd === 20000000 && lkG(g2, 'no_phai_thu_total') === 20000000 && lkG(g2, 'no_phai_tra_total') === 20000000, 'Gói nhiều dòng: Mẫu 07 dồn cả vào dòng xây dựng thì vẫn chỉ thừa 20.000.000, không báo thừa ở xây dựng và nợ ở thiết bị');
  const g3 = chayG(1020000000, 0, '');
  kiem(r05(g3).length === 1 && /\|I-/.test(r05(g3)[0].finding_id) && r05(g3)[0].amount_vnd === 120000000, 'Không đánh dấu gói thì R05 vẫn xét từng khoản mục như cũ');
})();

console.log(loi ? 'Thử quy tắc WF-B: ' + loi + ' lỗi' : 'Thử quy tắc WF-B: không lỗi');
process.exit(loi ? 1 : 0);
