// File, thư mục con trực tiếp của Ho_So cần xóa (Q5: luôn xóa sau khi lưu trữ đủ), trừ các thư mục phải giữ (Tong_Ket.giu) và thư mục tên Ket_Qua, Luu_Tru.
// Chỉ xóa khi Index_Manifest có dòng của hồ sơ này (Ho_So đang chứa hồ sơ này); không có thì không xóa file, ghi lý do vào Run_Log.
const t = $('Tong_Ket').first().json;
if (!t.co_manifest) return [{ json: { _bo: true, ly_do: 'Index_Manifest khong co dong cua ho so: khong xoa file trong Ho_So (co the Ho_So dang chua ho so khac)' } }];
const giu = {}; t.giu.forEach(function (x) { giu[x] = true; });
const ds = $input.all().map(function (i) { return i.json; }).filter(function (f) { return f && f.id && !giu[f.id] && f.name !== 'Ket_Qua' && f.name !== 'Luu_Tru'; });
if (!ds.length) return [{ json: { _bo: true, ly_do: 'Ho_So khong con file nao can xoa' } }];
return ds.map(function (f) { return { json: { id: f.id, name: f.name, mimeType: f.mimeType || '' } }; });