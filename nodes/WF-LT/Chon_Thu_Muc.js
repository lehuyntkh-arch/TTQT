// Thư mục của hồ sơ trong Luu_Tru, đặt theo tên dự án/công trình (Q2). Đã có thư mục cùng tên (dự án khác trùng tên, hoặc lần lưu trước)
// thì dùng "<tên> - <mã hồ sơ>"; thư mục "<tên> - <mã hồ sơ>" đã có (chạy lại) thì dùng luôn.
const k = $('Kiem_Xac_Nhan').first().json, l = $('Lap_File_Luu').first().json;
let luu = '';
try { luu = $('Tao_Luu_Tru').first().json.id || ''; } catch (e) { luu = ''; }
if (!luu) luu = $('Chon_Luu_Tru').first().json.id;
const ten = l.ten_thu_muc, phu = (ten + ' - ' + k.dossier_id).slice(0, 200);
const ds = $input.all().map(function (i) { return i.json || {}; }).filter(function (x) { return x.id && x.trashed !== true; });
const tim = function (n) { return ds.filter(function (x) { return x.name === n; })[0]; };
if (tim(phu)) return [{ json: { id: tim(phu).id, ten: phu, luu_tru: luu, tao: false } }];
return [{ json: { ten: tim(ten) ? phu : ten, luu_tru: luu, tao: true } }];