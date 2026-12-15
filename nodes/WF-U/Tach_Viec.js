// Mỗi file chưa đọc thành một việc gọi SW-File (gói CHUNG: file được chuyển ra thư mục gốc Ho_So sau khi xác nhận)
const c = $('Chon_File_Moi').first().json;
return c.can_doc.map(function (f) { return { json: { dossier_id: c.dossier_id, package_id: 'CHUNG', file_id: f.id, ten_file: f.name } }; });
