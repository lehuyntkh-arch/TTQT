const file = $input.first().json;
const id = $('Chuan_Bi').first().json.file_id;
if (!id || file.id !== id || file.labels?.trashed !== false || !/^"[^"\r\n]+"$/.test(file.etag || '') || !file.version) {
  throw Error('SW-KT không xác minh được phiên bản Drive. Dừng để bảo vệ tệp.');
}
if ($runIndex > 0) {
  const cu = $('Ban_Dau').first(0, $runIndex - 1).json;
  if (cu.etag === file.etag && cu.version === String(file.version)) {
    throw Error('Drive từ chối điều kiện ghi nhưng phiên bản không đổi. Kiểm tra cấu hình trước khi rà tiếp.');
  }
}
return [{json:{file_id:id, etag:file.etag, version:String(file.version), chi_free:$runIndex > 0}}];
