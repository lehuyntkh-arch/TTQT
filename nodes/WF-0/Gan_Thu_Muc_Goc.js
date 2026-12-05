// Gắn id thư mục Ho_So/_Ban_Goc_Cu (có sẵn hoặc vừa tạo) cho từng file cần chuyển
let id = '';
try { id = $('Tao_Thu_Muc_Goc').first().json.id || ''; } catch (e) { id = ''; }
const ds = $('Tim_File_Cu').all().filter(function (i) { return i.json && i.json.id; });
if (!id) { id = (ds[0] && ds[0].json.ban_goc_id) || ''; }
return ds.map(function (i) { const o = Object.assign({}, i.json); delete o._st; o.ban_goc_id = id; return { json: o }; });
