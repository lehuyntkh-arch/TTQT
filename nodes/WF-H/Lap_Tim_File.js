// File .xlsx, .docx và .pdf (Q3B — chỉ lấy metadata, không tải/bóc PDF) nằm ngay trong các thư mục "Hoàn chỉnh"
// (30 thư mục sửa gần nhất), loại trừ thư mục xuất Ket_Qua (XUAT_FOLDER_ID). Không có thư mục thì dừng.
let xuatId = '';
try { xuatId = String($('Lap_Tim_Thu_Muc').first().json.xuat_folder_id || '').trim(); } catch (e) { }
const tm = $input.all().map(function (i) { return i.json || {}; })
  .filter(function (x) { return x.id && x.trashed !== true && (!xuatId || x.id !== xuatId); })
  .sort(function (a, b) { return String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')); }).slice(0, 30);
if (!tm.length) return [];
return [{
  json: {
    q: '(' + tm.map(function (x) { return "'" + x.id + "' in parents"; }).join(' or ') + ") and trashed = false and (mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' or mimeType = 'application/pdf')",
  },
}];
