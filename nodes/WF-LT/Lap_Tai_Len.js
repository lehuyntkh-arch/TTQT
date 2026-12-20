// File đối chiếu (Lap_File_Luu) tải lên cùng thư mục hồ sơ trong Luu_Tru
const l = $('Lap_File_Luu').first();
return [{ json: { ten: l.json.ten_file, folder: $('Lap_Chep').first().json.folder }, binary: l.binary }];