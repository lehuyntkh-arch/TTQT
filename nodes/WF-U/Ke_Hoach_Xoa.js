// Mỗi tab có dòng cần xóa thành một việc cho Loop_Tab (danh sách ref_id của file bị thay)
const k = $('Lap_Ke_Hoach').first().json;
const ra = [];
Object.keys(k.xoa || {}).forEach(function (t) { if ((k.xoa[t] || []).length) { ra.push({ json: { tab: t, dossier_id: k.dossier_id, refs: k.xoa[t] } }); } });
return ra.length ? ra : [{ json: { _bo: true } }];
