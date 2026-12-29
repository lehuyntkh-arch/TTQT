// Chuan_Bi_Ghi_De_Xuat (WF-Hoc_Tu_Dong B4):
// Chạy sau Ghi_Checkpoint_Batch, trích đúng 15 cột Hợp đồng 4 từ Chuan_Hoa_De_Xuat
// để Ghi_De_Xuat (appendOrUpdate theo de_xuat_id) ghi sạch vào tab De_Xuat_Quy_Tac.
const COT_15 = [
  'de_xuat_id', 'ngay_tao', 'trang_thai', 'loai_de_xuat', 'nhom_quy_tac',
  'ma_quy_tac_cu', 'quy_tac_cu', 'quy_tac_moi', 'de_xuat', 'cham_nguyen_tac',
  'so_ho_so', 'bang_chung_an_danh', 'bo3_key', 'nguoi_quyet', 'ngay_quyet',
];

let ds = [];
try { ds = $('Chuan_Hoa_De_Xuat').all().map(function (x) { return x.json || {}; }); } catch (e) {}
if (!ds.length) ds = $input.all().map(function (x) { return x.json || {}; });

return ds.filter(function (r) { return r._can_ghi === true && r.de_xuat_id; }).map(function (r) {
  const row = {};
  COT_15.forEach(function (k) { row[k] = r[k] == null ? '' : r[k]; });
  return { json: row };
});
