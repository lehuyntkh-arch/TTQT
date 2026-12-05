// File, thư mục con trực tiếp của Ho_So cần xóa (trừ Ket_Qua); chỉ khi người dùng chọn xóa file
const t = $('Tong_Ket').first().json;
if (!t.xoa_file) { return [{ json: { _bo: true } }]; }
const ds = $input.all().map(function (i) { return i.json; }).filter(function (f) { return f && f.id && f.id !== t.ket_qua && f.id !== t.ho_so && f.name !== 'Ket_Qua'; });
if (!ds.length) { return [{ json: { _bo: true } }]; }
return ds.map(function (f) { return { json: { id: f.id, name: f.name, mimeType: f.mimeType || '' } }; });
