// Ket_Quyet_De_Xuat (WF-W_Giao_Dien B6): trả kết quả quyết định đề xuất về giao diện quản trị (Hợp đồng 5).
const k = $('Kiem_Quyet_De_Xuat').first().json || {};
const deXuat = {
  de_xuat_id: k.de_xuat_id,
  ngay_tao: k.ngay_tao,
  bo3_key: k.bo3_key,
  nhom_de_xuat: k.nhom_de_xuat,
  ma_quy_tac_cu: k.ma_quy_tac_cu,
  quy_tac_cu: k.quy_tac_cu,
  quy_tac_moi: k.quy_tac_moi,
  loai_de_xuat: k.loai_de_xuat,
  cham_nguyen_tac: k.cham_nguyen_tac,
  so_ho_so: k.so_ho_so,
  danh_sach_ho_so: k.danh_sach_ho_so,
  tom_tat_bang_chung: k.tom_tat_bang_chung,
  trang_thai: k.trang_thai,
  nguoi_quyet: k.nguoi_quyet,
  ghi_chu_quyet: k.ghi_chu_quyet,
};
return [{
  json: {
    ok: 1,
    de_xuat: deXuat,
    tu_choi: k._dong_tu_choi || null,
    san_sang_b8: Boolean(k.san_sang_b8),
  },
}];
