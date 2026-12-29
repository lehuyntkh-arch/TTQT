// Gop_De_Xuat (WF-W_Giao_Dien B6): đọc danh sách 15 cột Hợp đồng 4 từ De_Xuat_Quy_Tac,
// lọc theo trang_thai nếu có, sắp xếp mới nhất trước và trả kèm bộ đếm theo Hợp đồng 5.
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
let loc = '';
try { loc = T($('Webhook_Giao_Dien').first().json.body.trang_thai); } catch (e) {}

const ds = $input.all().map(function (i) { return i.json || {}; }).filter(function (r) {
  return Boolean(T(r.de_xuat_id));
}).map(function (r) {
  return {
    de_xuat_id: T(r.de_xuat_id),
    ngay_tao: T(r.ngay_tao),
    bo3_key: T(r.bo3_key),
    nhom_de_xuat: T(r.nhom_de_xuat),
    ma_quy_tac_cu: T(r.ma_quy_tac_cu),
    quy_tac_cu: T(r.quy_tac_cu),
    quy_tac_moi: T(r.quy_tac_moi),
    loai_de_xuat: T(r.loai_de_xuat),
    cham_nguyen_tac: T(r.cham_nguyen_tac),
    so_ho_so: Number(r.so_ho_so || 1),
    danh_sach_ho_so: T(r.danh_sach_ho_so),
    tom_tat_bang_chung: T(r.tom_tat_bang_chung),
    trang_thai: T(r.trang_thai) || 'cho_duyet',
    nguoi_quyet: T(r.nguoi_quyet),
    ghi_chu_quyet: T(r.ghi_chu_quyet),
  };
});

const dem = { cho_duyet: 0, da_duyet: 0, da_tu_choi: 0, da_mo_pr: 0, da_ap_dung: 0 };
ds.forEach(function (r) {
  if (r.trang_thai in dem) dem[r.trang_thai]++;
});

const kq = (loc ? ds.filter(function (r) { return r.trang_thai === loc; }) : ds).sort(function (a, b) {
  return b.ngay_tao.localeCompare(a.ngay_tao);
});

return [{ json: { ok: 1, de_xuat: kq, dem: dem } }];
