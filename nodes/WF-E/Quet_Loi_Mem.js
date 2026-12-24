// Lịch 30 phút: quét lỗi mềm (workflow không dừng) trong các tab, mỗi dòng nguồn một sự kiện; Gom_Loi gom theo dấu vân tay và ĐẾM LẠI
// (che_do dem_lai: so_lan = số dòng hiện có trong tab, quét lại nhiều lần không cộng dồn; dòng bị xóa thì giữ số lớn nhất).
// Nguồn (người dùng chốt 20/12/2026, C4):
//  - Run_Log: trang_thai loi, co_loi, can_xem, loi_* → run_log; ghi_chu cho thấy đã chuyển sang khóa Gemini trả phí → tu_xu_ly (chỉ để đếm, không cần sửa)
//  - Review_Flags: mọi loai_co trừ ghi chú, cập nhật hồ sơ (GHI_CHU, CAP_NHAT, TTC) → review_flag
//  - Xuat_Tu_Dong: trang_thai loi → xuat_tu_dong
//  - Findings: status "Bỏ qua" (chuyên viên bác phát hiện của quy tắc) → cv_bac
const T = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
const tat = function (n) { try { return $(n).all().map(function (i) { return i.json || {}; }); } catch (e) { return []; } };
const out = [];
const them = function (o) { o.che_do = 'dem_lai'; out.push({ json: o }); };
const giu = tat('Cau_Hinh_Log').find(r=>r.key==='RUN_LOG_GIU_NGAY');
const days = Number(giu?.value || 90);
if (!Number.isSafeInteger(days) || days<1) throw new Error('Sai RUN_LOG_GIU_NGAY');
const cutoff = Date.now()-days*86400000;
tat('Doc_Run_Log').forEach(function (r) {
  const stamp=T(r.thoi_diem);
  const time=Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d$/.test(stamp)?stamp.replace(' ','T')+'+07:00':stamp);
  if (Number.isFinite(time) && time<cutoff) return;
  const tt = T(r.trang_thai), gc = T(r.ghi_chu), nd = T(r.node).replace(/\s*\(.*\)\s*$/, '');
  if (/^(loi|co_loi|can_xem|loi_\w+)$/.test(tt)) them({ nguon: 'run_log', workflow: T(r.workflow), node: nd, dossier_id: T(r.dossier_id), loai: 'loi_mem', muc_do: 'Trung bình', thong_diep: gc, lan: T(r.thoi_diem) });
  else if (/khoa tra_phi|tra_phi vao|khoa mien phi:/i.test(gc)) them({ nguon: 'tu_xu_ly', workflow: T(r.workflow), node: nd, dossier_id: T(r.dossier_id), loai: 'chuyen_khoa_tra_phi', muc_do: 'Thấp', thong_diep: 'Khóa Gemini miễn phí lỗi, đã tự chuyển sang khóa trả phí', lan: T(r.thoi_diem) });
});
tat('Doc_Review_Flags').forEach(function (r) {
  const lc = T(r.loai_co);
  if (!lc || /^(GHI_CHU|CAP_NHAT|TTC)$/.test(lc)) return;
  them({ nguon: 'review_flag', workflow: '', node: lc, dossier_id: T(r.dossier_id), loai: 'du_lieu', muc_do: T(r.muc_do) || 'Trung bình', thong_diep: T(r.mo_ta).slice(0, 300), lan: '' });
});
tat('Doc_Xuat_Tu_Dong').forEach(function (r) {
  if (T(r.trang_thai) !== 'loi') return;
  them({ nguon: 'xuat_tu_dong', workflow: 'WF-C1_Xuat_Phu_Luc', node: 'Ket_Qua', dossier_id: T(r.dossier_id), loai: 'loi_mem', muc_do: 'Cao', thong_diep: T(r.ghi_chu), lan: T(r.luc_xong) || T(r.luc_goi) });
});
tat('Doc_Findings').forEach(function (r) {
  if (T(r.status) !== 'Bỏ qua') return;
  them({ nguon: 'cv_bac', workflow: 'WF-B_Quy_Tac_Doi_Chieu', node: T(r.rule_id), dossier_id: T(r.dossier_id), loai: 'quy_tac', muc_do: T(r.severity) || 'Trung bình', thong_diep: T(r.message).slice(0, 300) + (T(r.y_kien_cv) ? ' | ý kiến chuyên viên: ' + T(r.y_kien_cv).slice(0, 200) : ''), lan: '' });
});
return out;
