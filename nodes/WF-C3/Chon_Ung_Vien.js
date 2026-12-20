// Ứng viên: phụ lục hoàn chỉnh = file .xlsx sửa sau mốc xuất phụ lục; báo cáo hoàn chỉnh = file .docx sửa sau mốc xuất báo cáo.
// Bỏ file trong thư mục xuất (bản gốc WF-C, bản AI rà ghi đè); mới nhất trước, tối đa 4 file mỗi loại. Chuyên viên dán link thì chỉ xét đúng file đó.
const f = $('Form_Ma').first().json, t = $('Lap_Tim_Moi').first().json;
const all = $input.all().map(function (i) { return i.json || {}; }).filter(function (x) { return x.id && x.trashed !== true && !(x.parents || []).includes(t.xuat); });
const chon = function (loai, id, duoi, moc) {
  if (id) return [{ id: id, name: '(file chuyên viên chỉ định)', chi_dinh: true, loai: loai }];
  return all.filter(function (x) { return duoi.test(String(x.name || '')) && (!moc || String(x.modifiedTime || '') > moc); })
    .sort(function (a, b) { return String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')); })
    .slice(0, 4).map(function (x) { return { id: x.id, name: x.name, modifiedTime: x.modifiedTime, loai: loai }; });
};
const bc = chon('BC', f.bc_id, /\.docx$/i, t.moc_bc), pl = chon('PL', f.pl_id, /\.xlsx$/i, t.moc_pl);
const thieu = [];
if (!bc.length) thieu.push('Không thấy file .docx nào sửa sau lần xuất báo cáo' + (t.moc_bc ? ' (' + t.moc_bc + ')' : '') + ': đưa báo cáo hoàn chỉnh lên Drive (A- QUYẾT TOÁN) hoặc dán link vào form');
if (!pl.length) thieu.push('Không thấy file .xlsx nào sửa sau lần xuất phụ lục' + (t.moc_pl ? ' (' + t.moc_pl + ')' : '') + ': đưa phụ lục hoàn chỉnh lên Drive hoặc dán link vào form');
if (thieu.length) return [{ json: { khong_co: true, ly_do: thieu.join('. ') + '.' } }];
return bc.concat(pl).map(function (x) { return { json: x }; });
