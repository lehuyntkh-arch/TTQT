// Mỗi file mẫu một item để Tai_File tải (tối đa 8 file; bộ mẫu một nhóm thường 3 file: phụ lục, báo cáo, quyết định).
const k = $input.first().json;
return (k.files || []).slice(0, 8).map(function (f) { return { json: { file_id: f.file_id, name: f.name } }; });
