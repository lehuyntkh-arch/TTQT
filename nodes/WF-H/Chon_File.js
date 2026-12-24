// Chọn file cần xử lý: chưa có trong Run_Log của WF-H theo khóa id@modifiedTime (mỗi phiên bản file chỉ xử lý MỘT lần, kể cả khi lần đó lỗi;
// chuyên viên lưu lại file thì có phiên bản mới), sửa lần cuối cách đây ít nhất HOAN_CHINH_CHO_PHUT phút (mặc định 10, chờ đồng bộ xong).
// Cũ trước, tối đa 10 file mỗi lượt; còn lại lượt sau.
const WF = 'WF-H_Theo_Doi_Hoan_Chinh';
const cho = $('Lap_Tim_Thu_Muc').first().json.cho_phut;
const ngayGiu = Number($('Lap_Tim_Thu_Muc').first().json.ngay_giu) || 90;
const tuNgay = Date.now() - ngayGiu * 86400000;
const da = {};
$('Doc_Run_Log').all().forEach(function (i) {
  const r = i.json || {}; if (r.workflow !== WF) return;
  (String(r.ghi_chu || '').match(/file [\w-]+@[\w:.\-]+/g) || []).forEach(function (k) { da[k.slice(5)] = true; });
});
const moc = new Date(Date.now() - cho * 60000).toISOString();
const ds = $('Tim_File').all().map(function (i) { return i.json || {}; })
  .filter(function (x) { return x.id && x.trashed !== true && /\.(xlsx|docx)$/i.test(String(x.name || '')) && !/^~\$/.test(String(x.name || '')); })
  .map(function (x) { return { id: x.id, name: x.name, modifiedTime: x.modifiedTime || '', loai: /\.docx$/i.test(x.name) ? 'BC' : 'PL', khoa: x.id + '@' + (x.modifiedTime || '') }; })
  .filter(function (x) { return !da[x.khoa] && Date.parse(x.modifiedTime) >= tuNgay && x.modifiedTime <= moc; })
  .sort(function (a, b) { return a.modifiedTime.localeCompare(b.modifiedTime); })
  .slice(0, 10);
return ds.map(function (x) { return { json: x }; });
