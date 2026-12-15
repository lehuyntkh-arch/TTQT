// Kết quả SW-File cho file đang đọc; nghỉ CHO_GIUA_FILE_GIAY rồi sang file kế
const cur = $('Loop_File').first(1).json;
const r = $input.first().json || {};
let tt = r.trang_thai || '', ghi = r.ghi_chu || '';
if (r.error) { tt = 'loi_sw'; ghi = String(r.error.message || r.error); }
if (!tt) { tt = 'xong'; }
return [{ json: { file_id: cur.file_id, ten_file: cur.ten_file, trang_thai: tt, ghi_chu: String(ghi).slice(0, 300), cho_giay: $('Gop_Config').first().json.cho_giay } }];
