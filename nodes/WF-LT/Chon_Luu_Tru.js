// Thư mục Luu_Tru: Config LUU_TRU_FOLDER_ID nếu có; không có thì thư mục tên "Luu_Tru" cạnh thư mục xuất (cùng thư mục cha, Lay_Cha_Ket_Qua), chưa có thì tạo (Tao_Luu_Tru).
const k = $('Kiem_Xac_Nhan').first().json;
if (k.luu_tru_cfg) return [{ json: { id: k.luu_tru_cfg, co: true } }];
let cha = '';
try { cha = (($('Lay_Cha_Ket_Qua').first().json || {}).parents || [])[0] || ''; } catch (e) { cha = ''; }
const ds = $input.all().map(function (i) { return i.json || {}; }).filter(function (x) { return x.id && x.name === 'Luu_Tru' && x.trashed !== true; });
if (ds.length) return [{ json: { id: ds[0].id, co: true } }];
return [{ json: { co: false, cha: cha || 'root' } }];