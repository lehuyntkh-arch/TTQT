// Kiểm lưu trữ trước khi xóa: thư mục hồ sơ trong Luu_Tru phải có đủ 3 file chép (phụ lục, báo cáo, quyết định) và file đối chiếu.
// Thiếu file nào thì dừng (Bao_Dung ghi Run_Log), không xóa dữ liệu, không xóa Ho_So.
const can = $('Lap_Chep').all().map(function (i) { return i.json.ten_moi; }).concat([$('Lap_Tai_Len').first().json.ten]);
// File cùng tên từ lần trước không được dùng để xác nhận lần này.
const ids = $('Chep_File').all().map(i=>i.json.id);
const chep = ids.filter(Boolean).length;
ids.push($('Tai_Len_Doi_Chieu').first().json.id);
const saved = $input.all().map(i=>i.json).filter(f=>f.id && !f.trashed);
const thieu = can.filter((name,i)=>!ids[i] || !saved.some(f=>f.id===ids[i] && f.name===name));
if (new Set(ids).size !== 4 || ids.length!==4 || new Set(can).size!==4) thieu.push('cần đúng 4 file phân biệt');
const k = $('Kiem_Xac_Nhan').first().json, folder = $('Lap_Chep').first().json.folder;
if (thieu.length || chep < 3) return [{ json: { ok: false, dossier_id: k.dossier_id, loai_dung: 'loi', folder: folder, ly_do: 'Lưu trữ chưa đủ, không xóa gì: thư mục lưu trữ thiếu ' + (thieu.join(', ') || '(không)') + '; chép được ' + chep + '/3 file' } }];
return [{ json: { ok: true, dossier_id: k.dossier_id, folder: folder, file: can } }];