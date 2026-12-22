// Tình trạng cho trang Hệ thống: lỗi vận hành đang mở (tab Loi_Van_Hanh do WF-E ghi), mới nhất trước. Chỉ đọc.
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const MO = ['moi', 'dang_phan_tich', 'can_nguoi_quyet'];
const mo = $('TT_Loi').all().map(function (i) { return i.json || {}; }).filter(function (r) { return T(r.khoa) && T(r.khoa)[0] !== '_' && MO.indexOf(T(r.trang_thai)) >= 0; });
mo.sort(function (a, b) { return (Date.parse(T(b.lan_cuoi)) || 0) - (Date.parse(T(a.lan_cuoi)) || 0); });
return [{ json: { so_loi_mo: mo.length, ds_loi: mo.slice(0, 30).map(function (r) { return { workflow: T(r.workflow), node: T(r.node), muc_do: T(r.muc_do), so_lan: Number(r.so_lan) || 0, lan_cuoi: T(r.lan_cuoi), dossier_id: T(r.dossier_id), thong_diep: T(r.thong_diep || r.mau).slice(0, 300) }; }) } }];
