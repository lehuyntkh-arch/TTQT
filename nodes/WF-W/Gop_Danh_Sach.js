// Danh sách hồ sơ có Findings: tên dự án, chủ đầu tư, tình trạng từng phát hiện, tổng số tiền đã khóa, lần xuất phụ lục gần nhất
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const lay = function (n) { return $(n).all().map(function (i) { return i.json || {}; }); };
const hs = {};
lay('DS_Findings').forEach(function (f) {
  const d = T(f.dossier_id); if (!d || !f.finding_id) return;
  (hs[d] = hs[d] || { dossier_id: d, ten: '', chu_dau_tu: '', nhom: '', findings: [], so: {}, xuat: null }).findings.push({ finding_id: T(f.finding_id), status: T(f.status), y: T(f.y_kien_cv) ? 1 : 0, cao: T(f.severity) === 'Cao' ? 1 : 0 });
});
const KHOA = { ten_du_an: 'ten', chu_dau_tu: 'chu_dau_tu', nhom_du_an: 'nhom' };
lay('DS_TTDA').forEach(function (r) { const h = hs[T(r.dossier_id)], k = KHOA[T(r.key)]; if (h && k) h[k] = T(r.value); });
const SO = ['cdt_total', 'verified_total', 'paid_total', 'no_phai_tra_total', 'no_phai_thu_total'];
lay('DS_Locked').forEach(function (r) { const h = hs[T(r.dossier_id)], k = T(r.key), v = Number(r.value_vnd); if (h && SO.indexOf(k) >= 0 && T(r.value_vnd) !== '' && isFinite(v)) h.so[k] = v; });
lay('DS_Xuat').forEach(function (r) { const h = hs[T(r.dossier_id)]; if (h) h.xuat = { trang_thai: T(r.trang_thai), luc_xong: T(r.luc_xong), file: T(r.file_phu_luc) }; });
return [{ json: { ho_so: Object.keys(hs).sort().map(function (k) { return hs[k]; }) } }];
