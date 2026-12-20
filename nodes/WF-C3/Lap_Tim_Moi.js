// Mốc phụ lục = lần xuất phụ lục mới nhất của hồ sơ; mốc báo cáo = lần xuất báo cáo mới nhất (createdTime bản WF-C tạo).
// Tìm file .docx sửa sau mốc báo cáo và file .xlsx sửa sau mốc phụ lục trong Drive (bản đồng bộ từ máy chuyên viên vào A- QUYẾT TOÁN, kể cả thư mục con; tên file tùy ý).
// Chưa có bản xuất nào thì không giới hạn thời gian.
const did = $('Form_Ma').first().json.dossier_id, xuat = $('Lap_Tim_Goc').first().json.xuat;
const e = did.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rePL = new RegExp('^PhuLuc_' + e + '_\\d{8}-\\d{4}\\.xlsx$'), reBC = new RegExp('^BaoCao_[A-Za-z_]+?_' + e + '_\\d{8}-\\d{4}\\.docx$');
let mocPL = '', mocBC = '';
$input.all().forEach(function (i) {
  const f = i.json || {}, ten = String(f.name || ''), t = f.createdTime || ''; if (!f.id) return;
  if (rePL.test(ten) && t > mocPL) mocPL = t;
  if (reBC.test(ten) && t > mocBC) mocBC = t;
});
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const dk = function (mime, moc) { return "(mimeType = '" + mime + "'" + (moc ? " and modifiedTime > '" + moc + "'" : '') + ')'; };
return [{ json: { q: '(' + dk(DOCX, mocBC) + ' or ' + dk(XLSX, mocPL) + ') and trashed = false', moc_pl: mocPL, moc_bc: mocBC, xuat: xuat } }];
