const file = $input.first().json;
const id = $('Chuan_Bi').first().json.file_id;
if (!id || file.id !== id || file.labels?.trashed !== false || !/^"[^"\r\n]+"$/.test(file.etag || '') || !file.version) {
  throw Error('SW-KT không xác minh được phiên bản Drive. Dừng để bảo vệ tệp.');
}
const goc = $('Ban_Dau').first(0, $runIndex).json;
if (file.etag !== goc.etag || String(file.version) !== goc.version) return [{json:{ra_lai:true}}];
const k = $('Ket_Thuc').first(0, $runIndex);
if (!k.binary?.data) throw Error('SW-KT không có bản đã rà hợp lệ');
if (k.json.file_id !== id) throw Error('SW-KT sai tệp đầu ra');
return [{json:{...k.json,etag:goc.etag,ra_lai:false}, binary:k.binary}];
