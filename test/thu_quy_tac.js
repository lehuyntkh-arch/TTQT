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

console.log(loi ? 'Thử quy tắc WF-B: ' + loi + ' lỗi' : 'Thử quy tắc WF-B: không lỗi');
process.exit(loi ? 1 : 0);
