// Ket qua mot lan goi SW-File cho file dang xu ly; nghi CHO_GIUA_FILE_GIAY (mac dinh 5 giay) roi sang file ke. File loi se duoc Kiem_Vong dua vao vong sau.
const cfg = {};
try { $('Doc_Config').all().forEach(function (r) { if (r.json.key) { cfg[String(r.json.key)] = r.json.value; } }); } catch (e) {}
const so = function (v, mac) { const n = parseInt(v, 10); return isNaN(n) || n < 0 ? mac : n; };
const cur = $('Loop_File').first(1).json;
const r = $input.first().json || {};
let tt = r.trang_thai || '';
let ghi = r.ghi_chu || '';
if (r.error) { tt = 'loi_sw'; ghi = String(r.error.message || r.error); }
if (!tt) { tt = 'xong'; }
return [{ json: {
  dossier_id: cur.dossier_id, package_id: cur.package_id, file_id: cur.file_id, ten_file: cur.ten_file, duong_dan: cur.duong_dan,
  trang_thai: tt, ghi_chu: String(ghi).slice(0, 300), cho_giay: so(cfg.CHO_GIUA_FILE_GIAY, 5)
} }];
