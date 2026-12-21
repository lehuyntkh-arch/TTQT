// Cột Tổng dự toán được duyệt (Raw_Chi_Phi_CDT.approved_budget_vnd) lấy theo HỒ SƠ (người dùng chốt 08/12/2026, thay quy tắc "theo Mẫu 04/QTDA" sáng 08/12/2026):
// quyết định phê duyệt (điều chỉnh) dự toán mới nhất; không có QĐ dự toán riêng thì QĐ phê duyệt/điều chỉnh dự án (phan_bo_json.du_toan do Tong_Hop_Thong_Tin dựng).
// Số Mẫu 04/QTDA của chủ đầu tư giữ ở cột du_toan_mau04_vnd; cột du_toan_nguon ghi nguồn số đang dùng. Mẫu 04 khác quyết định thì WF-B cảnh báo R14.
// - Dòng tổng: tổng dự toán của quyết định. Dòng khoản mục (dòng gốc): số khoản mục của quyết định; bảng chi phí gộp "xây dựng và thiết bị" mà quyết định tách thiết bị
//   thì cộng thiết bị vào xây dựng; quyết định gộp mà bảng chi phí tách thì dòng xây dựng nhận số gộp, dòng thiết bị để trống.
// - Dòng chi tiết: số dòng tương ứng của bảng dự toán chi tiết (WF-0 đã ghép, pb.rows[].dt); khoản mục chỉ có một dòng chi tiết thì nhận số khoản mục;
//   quyết định mới nhất không ghi dòng chi tiết thì dòng chi tiết lấy ở bảng dự toán chi tiết gần nhất có tổng khoản mục khớp quyết định (pb.rows[].dt_nguon, người dùng chốt 14/12/2026);
//   còn lại giữ số Mẫu 04 (quyết định không ghi chi tiết dòng này).
// - Hồ sơ không có quyết định dự toán: giữ số Mẫu 04, nguồn ghi rõ (WF-B cảnh báo R09).
// - Quyết định dự toán chỉ có một phần khoản mục (người dùng chốt 21/12/2026; Tong_Hop_Thong_Tin không chọn làm pb.du_toan): không ghi đè dòng tổng, dòng khoản mục;
//   dòng chi tiết trùng tên lấy số của quyết định đó (pb.rows[].dt_mot_phan), nguồn ghi rõ.
// - Khoản mục quyết định không có (hoặc bảng chi phí có nhiều dòng gốc cùng khoản mục): giữ số Mẫu 04, nguồn ghi rõ.
// Chạy lại: cột du_toan_nguon đã có thì số Mẫu 04 lấy ở du_toan_mau04_vnd (không lấy lại cột approved_budget_vnd đã ghi đè).
// Cột gia_trung_thau_he_thong (người dùng chốt 14/12/2026, ô xám, chỉ để xem): giá trúng thầu hệ thống tính cho từng dòng (phan_bo_json.rows[].gt), cùng số WF-B, WF-C dùng
//   khi chuyên viên chưa nhập cột winning_bid_or_contract_vnd; dòng chưa ghép được gói thầu để trống. Cột winning_bid_or_contract_vnd vẫn là ô chuyên viên nhập, không ghi vào.
// Chỉ xử lý bảng chi phí WF-0 đã dùng để tổng hợp (ref_id = nguồn của phan_bo_json). Chỉ xuất dòng có thay đổi; Ghi_Du_Toan_Raw cập nhật theo row_number.
const did = String($('Gop_Config').first().json.dossier_id || '');
const has = function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; };
const num = function (v) { if (!has(v)) { return null; } const n = Number(String(v).split(',').join('')); return isNaN(n) ? null : Math.round(n); };
let pb = null, pbRef = '';
$('Phan_Nhom_Ho_So').all().forEach(function (i) { const j = i.json || {}; if (j._dich === 'ttda' && j.key === 'phan_bo_json') { try { pb = JSON.parse(String(j.value || '')); pbRef = String(j.nguon || ''); } catch (e) { } } });
// Tong_Hop_Thong_Tin chỉ xuất khóa có giá trị đổi so với lần ghi trước: phan_bo_json không đổi thì lấy bản đã lưu ở Thong_Tin_Du_An (ghép mảnh key__2…key__8)
if (!pb) {
  const cu = {}, nguonCu = {};
  try { $('Doc_TTDA_Cu').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id) === did && r.key) { cu[String(r.key)] = String(r.value === null || r.value === undefined ? '' : r.value); nguonCu[String(r.key)] = String(r.nguon || ''); } }); } catch (e) { }
  let v = cu.phan_bo_json || ''; for (let m = 2; m <= 8; m++) { v += cu['phan_bo_json__' + m] || ''; }
  try { if (v) { pb = JSON.parse(v); pbRef = nguonCu.phan_bo_json || ''; } } catch (e) { pb = null; }
}
if (!pb || !pbRef) { return []; }
const tat = $input.all().map(function (i) { return i.json; }).filter(function (r) { return r && String(r.dossier_id || '') === did && r.row_number !== undefined && String(r.ref_id || '') === pbRef; });
if (!tat.length) { return []; }
const laTong = function (r) { const t = String(r.name || '').trim().toLowerCase(); return r.code === 'TONG' || t.indexOf('tổng') === 0 || t.indexOf('tong') === 0; };
const catDT = function (name) {
  const n = String(name || '').normalize('NFC').toLowerCase(); if (!n) { return null; }
  if (/dự phòng/.test(n)) { return 'DP'; } if (/quản lý dự án|qlda/.test(n)) { return 'QLDA'; } if (/tư vấn/.test(n)) { return 'TV'; }
  if (/bồi thường|tái định cư|giải phóng mặt bằng|gpmb/.test(n)) { return 'BT'; } if (/xây dựng và thiết bị|xây lắp/.test(n)) { return 'XD'; } if (/thiết bị/.test(n)) { return 'TB'; } if (/xây dựng/.test(n)) { return 'XD'; } if (/khác/.test(n)) { return 'KHAC'; }
  return null;
};
const khoaDong = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
// số Mẫu 04 của chủ đầu tư
const m04 = function (r) { return has(r.du_toan_nguon) ? num(r.du_toan_mau04_vnd) : num(r.approved_budget_vnd); };
const dj = pb.du_toan && pb.du_toan.nhom ? pb.du_toan : null;
const qd = dj ? 'QĐ ' + String(dj.nguon || '') : '';
const kq = {};
const dat = function (r, v, nguon) { kq[r.row_number] = { r: r, v: v, nguon: nguon }; };
if (!dj) {
  const ngMP = pb.du_toan && pb.du_toan.mot_phan ? 'Mẫu 04/QTDA (quyết định dự toán trong hồ sơ chỉ có một phần khoản mục)' : 'Mẫu 04/QTDA (hồ sơ chưa có quyết định dự toán)';
  tat.forEach(function (r) {
    const p = has(r.parent_code) && !laTong(r) && pb.rows ? pb.rows[khoaDong(r)] : null;
    if (p && p.dt_mot_phan && num(p.dt) !== null) { dat(r, num(p.dt), 'QĐ ' + String(p.dt_nguon || '') + ' (dòng chi tiết; quyết định dự toán chỉ có một phần khoản mục)'); return; }
    dat(r, m04(r), ngMP);
  });
} else {
  const s = {}; Object.keys(dj.nhom).forEach(function (c) { const v = num(dj.nhom[c]); if (v !== null) { s[c] = v; } });
  const goc = tat.filter(function (r) { return !has(r.parent_code) && !laTong(r); });
  const theoCat = {}; goc.forEach(function (r) { const c = catDT(r.name); if (c) { (theoCat[c] = theoCat[c] || []).push(r); } });
  const gopRaw = !theoCat.TB && theoCat.XD, gopQD = theoCat.TB && theoCat.XD && s.TB === undefined && s.XD !== undefined;
  if (gopRaw && s.TB !== undefined) { s.XD = (s.XD || 0) + s.TB; }
  const giaGoc = {};
  goc.forEach(function (r) {
    const c = catDT(r.name);
    if (!c || theoCat[c].length > 1) { dat(r, m04(r), 'Mẫu 04/QTDA (' + (c ? 'nhiều dòng cùng khoản mục' : 'không xác định khoản mục') + ')'); return; }
    if (c === 'TB' && gopQD) { dat(r, null, qd + ' (quyết định gộp xây dựng và thiết bị, số ở dòng xây dựng)'); giaGoc[String(r.code)] = { v: null, qd: true }; return; }
    if (s[c] === undefined) { dat(r, m04(r), 'Mẫu 04/QTDA (quyết định dự toán không có khoản mục này)'); return; }
    dat(r, s[c], qd + (c === 'XD' && (gopRaw || gopQD) ? ' (gộp xây dựng và thiết bị)' : ''));
    giaGoc[String(r.code)] = { v: s[c], qd: true };
  });
  tat.filter(laTong).forEach(function (r) { const t = num(dj.tong); dat(r, t !== null ? t : m04(r), t !== null ? qd : 'Mẫu 04/QTDA'); });
  const con = tat.filter(function (r) { return has(r.parent_code) && !laTong(r); });
  con.forEach(function (r) {
    const p = pb.rows && pb.rows[khoaDong(r)];
    if (p && p.dt !== undefined && num(p.dt) !== null) { dat(r, num(p.dt), p.dt_nguon ? qd + ' (khoản mục); dòng chi tiết theo ' + p.dt_nguon + (p.dt_mot_phan ? ' (quyết định dự toán một phần khoản mục)' : ' (tổng khoản mục khớp quyết định)') : qd + ' (bảng dự toán chi tiết)'); return; }
    const g = giaGoc[String(r.parent_code)];
    const anhEm = con.filter(function (x) { return String(x.parent_code) === String(r.parent_code); });
    if (g && g.qd && anhEm.length === 1) { dat(r, g.v, qd); return; }
    dat(r, m04(r), g && g.qd ? 'Mẫu 04/QTDA (quyết định dự toán không ghi chi tiết dòng này)' : 'Mẫu 04/QTDA');
  });
}
const out = [];
Object.keys(kq).forEach(function (k) {
  const o = kq[k], r = o.r, mau = m04(r);
  const p = pb.rows && pb.rows[khoaDong(r)], gt = p ? num(p.gt) : null;
  const moi = { row_number: r.row_number, approved_budget_vnd: o.v === null ? '' : o.v, du_toan_mau04_vnd: mau === null ? '' : mau, du_toan_nguon: o.nguon, gia_trung_thau_he_thong: gt === null ? '' : gt };
  if (num(r.approved_budget_vnd) === (o.v === null ? null : o.v) && num(r.du_toan_mau04_vnd) === mau && String(r.du_toan_nguon || '') === o.nguon && num(r.gia_trung_thau_he_thong) === gt) { return; }
  out.push({ json: moi });
});
return out;