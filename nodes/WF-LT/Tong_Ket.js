// Số dòng đã xóa từng tab; thư mục phải giữ khi xóa file Ho_So (thư mục xuất, Luu_Tru, thư mục hồ sơ lưu trữ, thư mục chứa bản chốt, thư mục Hoàn chỉnh)
const theoTab = {};
for (let r = 0; r < 60; r++) {
  let it = [];
  try { it = $('Tinh_Dong_Xoa').all(0, r); } catch (e) { break; }
  if (!it || !it.length) { break; }
  theoTab[it[0].json.tab] = it[0].json.tong_tab || 0;
}
const k = $('Kiem_Xac_Nhan').first().json;
const giu = [k.xuat, k.ho_so, k.hoan_chinh, $('Lap_Chep').first().json.folder];
try { giu.push($('Chon_Thu_Muc').first().json.luu_tru); } catch (e) { /* không có */ }
$('Chon_Ban_Chot').all().forEach(function (i) { if (i.json.vai === 'hoan_chinh') (i.json.cha || []).forEach(function (p) { giu.push(p); }); });
return [{ json: { dossier_id: k.dossier_id, ho_so: k.ho_so, theo_tab: theoTab, giu: giu.filter(Boolean), co_manifest: (theoTab.Index_Manifest || 0) > 0 } }];