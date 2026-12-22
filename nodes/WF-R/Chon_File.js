// Chọn file gốc: kết quả tìm theo tên, id kết thúc bằng phần đuôi của ref_id (ref_id = tiền tố + 6 ký tự cuối file_id)
const job = $('Lay_Viec').last().json;
const ds = $input.all().map(function (i) { return i.json; }).filter(function (x) { return x && x.id; });
let fid = '';
if (job.duoi_id) { const m = ds.filter(function (x) { return String(x.id).slice(-job.duoi_id.length) === job.duoi_id; }); if (m.length) { fid = m[0].id; } }
const o = Object.assign({}, job, { file_id: fid });
// không tìm thấy file gốc: chỉ còn dữ liệu đã bóc nên dùng MODEL_RE (người dùng chốt 13/12/2026)
if (job.ten_file && !fid) { o.loi_file = 'không tìm thấy file gốc trên Drive, chỉ dùng dữ liệu đã bóc';
  // lời nhắc dựng trước khi tìm file: đổi câu báo có tài liệu đính kèm, tránh AI ghi căn cứ, số trang từ file không có (22/12/2026)
  const moc = '\n\nTài liệu đính kèm là bản gốc file "', vt = String(job.prompt || '').lastIndexOf(moc);
  if (vt >= 0) o.prompt = job.prompt.slice(0, vt) + '\n\nKhông có tài liệu gốc đính kèm; chỉ dựa trên dữ liệu đã bóc.';
  if (job.model_re) o.model = job.model_re; }
return [{ json: o }];