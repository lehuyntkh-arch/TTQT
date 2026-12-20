// Ứng viên phụ lục hoàn chỉnh: file .xlsx sửa sau mốc xuất, không nằm trong thư mục xuất (bản gốc WF-C1, bản AI rà ghi đè), mới nhất trước, tối đa 6 file.
// Chuyên viên dán link thì chỉ xét đúng file đó.
const f = $('Form_Ma').first().json, t = $('Lap_Tim_Moi').first().json;
if (f.file_id) return [{ json: { id: f.file_id, name: '(file chuyên viên chỉ định)', chi_dinh: true } }];
const ds = $input.all().map(function (i) { return i.json || {}; })
  .filter(function (x) { return x.id && x.trashed !== true && !(x.parents || []).includes(t.xuat) && /\.xlsx$/i.test(String(x.name || '')); })
  .sort(function (a, b) { return String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')); })
  .slice(0, 6);
if (!ds.length) return [{ json: { khong_co: true, ly_do: 'Không thấy file .xlsx nào sửa sau lần xuất phụ lục' + (t.moc ? ' (' + t.moc + ')' : '') + '. Đưa phụ lục hoàn chỉnh lên Drive (A- QUYẾT TOÁN) hoặc dán link vào form.' } }];
return ds.map(function (x) { return { json: { id: x.id, name: x.name, modifiedTime: x.modifiedTime } }; });
