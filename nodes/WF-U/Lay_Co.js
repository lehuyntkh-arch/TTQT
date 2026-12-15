// Ghi chú cần chuyên viên xem lại (dòng chi phí cũ không khớp bảng mới, số CĐT đổi) và cảnh báo khi liệt kê Cap_Nhat → Review_Flags loại CAP_NHAT
const k = $('Lap_Ke_Hoach').first().json;
const c = $('Chon_File_Moi').first().json;
const ds = (k.ghi_chu || []).concat((c.canh || []).map(function (s) { return { ref_id: '', mo_ta: 'CAP NHAT: ' + s }; }));
const ra = ds.map(function (g) { return { json: { dossier_id: k.dossier_id, package_id: 'CHUNG', ref_id: g.ref_id || '', loai_co: 'CAP_NHAT', muc_do: 'Trung binh', mo_ta: String(g.mo_ta).slice(0, 45000), nguoi_xu_ly: '', trang_thai: 'mo' } }; });
return ra.length ? ra : [{ json: { _bo: true } }];
