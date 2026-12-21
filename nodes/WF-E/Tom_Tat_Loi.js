// Lay_Loi_Mo (trợ lý AI gọi qua n8n MCP, chế độ manual, lệnh /xu-ly-loi): trả lỗi đang mở và chỉ số tự động hóa. Chỉ đọc.
const T = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
const N = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
const rows = $input.all().map(function (i) { return i.json || {}; }).filter(function (r) { return T(r.khoa) && T(r.khoa)[0] !== '_'; });
const MO = ['moi', 'dang_phan_tich', 'can_nguoi_quyet'];
const mo = rows.filter(function (r) { return MO.indexOf(T(r.trang_thai)) >= 0; });
const dem = function (a, f) { const o = {}; a.forEach(function (r) { const k = f(r) || '(trống)'; o[k] = (o[k] || 0) + 1; }); return o; };
const tong = function (a) { return a.reduce(function (s, r) { return s + N(r.so_lan); }, 0); };
const tuXL = rows.filter(function (r) { return T(r.nguon) === 'tu_xu_ly'; }), canNguoi = rows.filter(function (r) { return T(r.nguon) !== 'tu_xu_ly'; });
const suaXong = rows.filter(function (r) { return T(r.trang_thai) === 'da_sua' && T(r.ngay_sua) && T(r.lan_dau); });
const ngay = suaXong.map(function (r) { return (Date.parse(T(r.ngay_sua)) - Date.parse(T(r.lan_dau))) / 86400000; }).filter(function (d) { return isFinite(d) && d >= 0; });
const hs = {}; rows.forEach(function (r) { if (T(r.dossier_id) && T(r.dossier_id) !== 'CHUNG') hs[T(r.dossier_id)] = 1; });
const cv = rows.filter(function (r) { return /^(chuyen_vien|cv_bac)$/.test(T(r.nguon)); });
return [{ json: {
  tom_tat: {
    so_dong_loi: rows.length, so_loi_mo: mo.length,
    mo_theo_workflow: dem(mo, function (r) { return T(r.workflow); }), mo_theo_nguon: dem(mo, function (r) { return T(r.nguon); }),
    trang_thai: dem(rows, function (r) { return T(r.trang_thai); }),
    ty_le_tu_xu_ly: tong(tuXL) + tong(canNguoi) ? Math.round(1000 * tong(tuXL) / (tong(tuXL) + tong(canNguoi))) / 10 + '%' : '',
    lan_can_thiep_chuyen_vien_moi_ho_so: Object.keys(hs).length ? Math.round(10 * tong(cv) / Object.keys(hs).length) / 10 : '',
    so_ngay_tu_loi_den_sua_tb: ngay.length ? Math.round(10 * ngay.reduce(function (s, d) { return s + d; }, 0) / ngay.length) / 10 : ''
  },
  loi_mo: mo.sort(function (a, b) { return N(b.so_lan) - N(a.so_lan); }).map(function (r) {
    return { khoa: r.khoa, nguon: r.nguon, workflow: r.workflow, node: r.node, loai: r.loai, muc_do: r.muc_do, so_lan: N(r.so_lan), lan_dau: r.lan_dau, lan_cuoi: r.lan_cuoi,
      dossier_id: r.dossier_id, mau: r.mau, thong_diep: r.thong_diep, link: r.link, trang_thai: r.trang_thai, ghi_chu: r.ghi_chu };
  })
} }];
