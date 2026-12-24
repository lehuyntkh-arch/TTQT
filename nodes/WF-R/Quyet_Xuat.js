// So với lần xuất trước (tab Xuat_Tu_Dong, mỗi hồ sơ một dòng): gọi WF-C1 khi dấu Findings khác lần trước và không có lần xuất đang chạy.
// Dòng "dang_xuat" quá 60 phút coi như lần chạy đó bị ngắt: cho chạy lại, tối đa 2 lần cùng một dấu. Lần xuất lỗi (WF-C1 ghi "loi")
// không tự chạy lại cùng dấu: chuyên viên xem ghi_chu, sửa rồi Findings đổi thì tự xuất lại (hoặc chạy WF-C1 bằng form).
const now = Date.now();
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const lichSu = new Map(), trung = new Set();
for (const { json: row } of $input.all()) {
  const id = T(row.dossier_id);
  if (lichSu.has(id)) trung.add(id);
  else lichSu.set(id, row);
}
// Chỉ gọi WF-C1 một lần mỗi lượt, sau khi xét lịch sử từng hồ sơ.
for (const { json: k } of $('Dau_Nguon_Xuat').all()) {
  const r = lichSu.get(k.dossier_id) || {};
  if (trung.has(k.dossier_id)) continue;
  // Dấu cũ, kể cả dòng xuất tay thiếu dấu, cần xác nhận riêng một lần.
  if (lichSu.has(k.dossier_id) && !/^v2:[^:]+:\d+-\d+-\d+$/.test(T(r.dau_findings))
      && T(r.ghi_chu) !== 'XAC_NHAN_XUAT_LAI ' + k.dossier_id) continue;
  const luc = Date.parse(T(r.luc_goi)) || 0, cungDau = T(r.dau_findings) === k.dau_findings, lan = cungDau ? (+r.so_lan || 0) : 0;
  if (T(r.trang_thai) === 'dang_xuat' && now - luc < 60 * 60000) { continue; }
  if (cungDau && (T(r.trang_thai) === 'xong' || T(r.trang_thai) === 'loi' || lan >= 2)) { continue; }
  return [{ json: { dossier_id: k.dossier_id, dau_findings: k.dau_findings, trang_thai: 'dang_xuat', luc_goi: new Date(now).toISOString(), so_lan: lan + 1, luc_xong: '', file_phu_luc: '', ghi_chu: 'WF-R gọi WF-C1 (Findings đã xử lý xong, yên 5 phút)' } }];
}
return [];
