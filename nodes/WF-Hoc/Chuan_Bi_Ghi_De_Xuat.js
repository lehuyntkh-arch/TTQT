// Chuan_Bi_Ghi_De_Xuat (WF-Hoc_Tu_Dong B4):
// Chạy sau Ghi_Checkpoint_Batch, trích đúng 15 cột Hợp đồng 4 từ Chuan_Hoa_De_Xuat
// để Ghi_De_Xuat (appendOrUpdate theo de_xuat_id) ghi sạch vào tab De_Xuat_Quy_Tac.
// Chỉ ghi đề xuất sau khi checkpoint được lưu thành công.
const checkpoint = $input.all();
if (!checkpoint.length || checkpoint.some(function (i) {
  const j = i.json || {};
  return j.error || j.err || Number(j.statusCode) >= 400 || j.trang_thai !== 'cho_ghi_de_xuat';
})) throw new Error('Không ghi được checkpoint đề xuất. Thử lại trước khi ghi vào Sheets.');

const ds = $('Chuan_Hoa_De_Xuat').all().map(function (x) { return x.json || {}; });
return ds.filter(function (r) { return r._can_ghi === true && r.de_xuat_id; }).map(function (r) {
  return { json: {
    de_xuat_id: r.de_xuat_id,
    ngay_tao: r.ngay_tao,
    bo3_key: r.bo3_key,
    nhom_de_xuat: r.loai_de_xuat,
    ma_quy_tac_cu: r.ma_quy_tac_cu,
    quy_tac_cu: r.quy_tac_cu,
    quy_tac_moi: r.quy_tac_moi,
    loai_de_xuat: r.de_xuat,
    cham_nguyen_tac: r.cham_nguyen_tac,
    so_ho_so: r.so_ho_so,
    danh_sach_ho_so: r.danh_sach_ho_so,
    tom_tat_bang_chung: JSON.stringify({
      dau_van_tay: r._dau_van_tay,
      nhom_quy_tac: r.nhom_quy_tac,
      tom_tat: r.bang_chung_an_danh,
    }),
    trang_thai: r.trang_thai,
    nguoi_quyet: r.nguoi_quyet,
    ghi_chu_quyet: '',
  } };
});
