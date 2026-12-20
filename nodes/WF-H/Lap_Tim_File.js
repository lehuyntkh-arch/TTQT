// File .xlsx, .docx nằm ngay trong các thư mục "Hoàn chỉnh" (30 thư mục sửa gần nhất). Không có thư mục thì dừng (không ra item).
const tm = $input.all().map(function (i) { return i.json || {}; }).filter(function (x) { return x.id && x.trashed !== true; })
  .sort(function (a, b) { return String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')); }).slice(0, 30);
if (!tm.length) return [];
return [{ json: { q: '(' + tm.map(function (x) { return "'" + x.id + "' in parents"; }).join(' or ') + ") and trashed = false and (mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')" } }];
