// Tổng hợp số dòng đã xóa theo từng tab
const theoTab = {};
for (let r = 0; r < 60; r++) {
  let it = [];
  try { it = $('Tinh_Dong_Xoa').all(0, r); } catch (e) { break; }
  if (!it || !it.length) { break; }
  const t = it[0].json.tab; theoTab[t] = it[0].json.tong_tab || 0;
}
const k = $('Kiem_Xac_Nhan').first().json;
return [{ json: { dossier_id: k.dossier_id, xoa_file: k.xoa_file, ho_so: k.ho_so, ket_qua: k.ket_qua, theo_tab: theoTab } }];
