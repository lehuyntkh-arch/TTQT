// Kiểm lưu trữ trước khi xóa: thư mục hồ sơ trong Luu_Tru phải có đủ 3 file chép (phụ lục, báo cáo, quyết định) và file đối chiếu.
// Thiếu file nào thì dừng (Bao_Dung ghi Run_Log), không xóa dữ liệu, không xóa Ho_So.
const can = $('Lap_Chep').all().map(function (i) { return i.json.ten_moi; }).concat([$('Lap_Tai_Len').first().json.ten]);
const co = {};
$input.all().forEach(function (i) { const x = i.json || {}; if (x.id && x.trashed !== true) co[x.name] = x.id; });
let chep = 0;
try { chep = $('Chep_File').all().filter(function (i) { return i.json && i.json.id; }).length; } catch (e) { chep = 0; }
const thieu = can.filter(function (n) { return !co[n]; });
const k = $('Kiem_Xac_Nhan').first().json, folder = $('Lap_Chep').first().json.folder;
if (thieu.length || chep < 3) return [{ json: { ok: false, dossier_id: k.dossier_id, loai_dung: 'loi', folder: folder, ly_do: 'Lưu trữ chưa đủ, không xóa gì: thư mục lưu trữ thiếu ' + (thieu.join(', ') || '(không)') + '; chép được ' + chep + '/3 file' } }];
return [{ json: { ok: true, dossier_id: k.dossier_id, folder: folder, file: can } }];