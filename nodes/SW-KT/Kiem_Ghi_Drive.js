const r = $input.first().json;
if (r.statusCode === 412) return [{json:{ra_lai:true}}];
if (r.statusCode !== 200 || JSON.parse(r.body || '{}').id !== $('Chuan_Bi').first().json.file_id) {
  throw Error('SW-KT chưa xác nhận ghi Drive, HTTP ' + r.statusCode);
}
return [{json:{ra_lai:false}}];
