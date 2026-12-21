// Trang kết quả cho form WF-B (chỉ chạy khi mở từ Form_Nhap_Ma; Tu_WF0 không qua đây): số dòng Findings cần quyết, số thay thế đã ghi, lệch khối lượng, nơi xem
const lay = function (n) { try { return $(n).all().map(function (i) { return i.json || {}; }); } catch (e) { return []; } };
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const fd = lay('Lay_FD_Moi');
const cao = fd.filter(function (f) { return f.severity === 'Cao'; }).length;
const moi = fd.filter(function (f) { return f.status === 'Mới'; }).length;
const raw = lay('Loc_Raw').length;
const coRaw = lay('Doc_Raw_Chi_Phi_CDT').some(function (r) { return String(r.dossier_id || '').trim() === did; });
const tong = lay('Doi_Chieu_KL').filter(function (r) { return r._dich === 'tong'; })[0] || {};
const cau = [];
cau.push('Hồ sơ ' + did + ': ' + (fd.length ? fd.length + ' dòng cần chuyên viên quyết ở tab Findings (mức Cao: ' + cao + '; còn status Mới: ' + moi + ').' : 'không có dòng nào cần chuyên viên quyết ở tab Findings.'));
if (raw) cau.push('Đã ghi ' + raw + ' số thay thế vào Raw_Chi_Phi_CDT.');
if (Number(tong.kl_lech) || Number(tong.nt_lech)) cau.push('Lệch khối lượng nghiệm thu (R13): ' + (Number(tong.kl_lech) || 0) + ' dòng Khoi_Luong, ' + (Number(tong.nt_lech) || 0) + ' dòng Nghiem_Thu (cột lech).');
if (!coRaw) cau.push('Lưu ý: Raw_Chi_Phi_CDT chưa có dòng nào của mã này. Kiểm lại mã hồ sơ, hoặc chạy WF-0 trước.');
cau.push('Việc tiếp: mở tab Findings, lọc theo mã hồ sơ, đặt status từng dòng (đọc mức Cao trước), ghi y_kien_cv nếu có ý kiến riêng. Còn dòng Mới thì WF-C dừng. Ghi chú kỹ thuật ở Run_Log (dòng WF-B_Quy_Tac_Doi_Chieu).');
return [{ json: { dossier_id: did, thong_bao: cau.join(' ') } }];
