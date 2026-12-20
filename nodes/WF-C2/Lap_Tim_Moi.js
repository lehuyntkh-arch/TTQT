// Mốc = lần xuất phụ lục mới nhất của hồ sơ (createdTime bản WF-C1 tạo). Tìm mọi file .xlsx trong Drive sửa sau mốc
// (bản đồng bộ từ máy chuyên viên vào A- QUYẾT TOÁN, kể cả thư mục con; tên file tùy ý). Chưa có bản xuất thì không giới hạn thời gian.
const did = $('Form_Ma').first().json.dossier_id, xuat = $('Lap_Tim_Goc').first().json.xuat;
const re = new RegExp('^PhuLuc_' + did.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_\\d{8}-\\d{4}\\.xlsx$');
let moc = '';
$input.all().forEach(function (i) {
  const f = i.json || {}; if (!f.id || !re.test(String(f.name || ''))) return;
  const t = f.createdTime || ''; if (t > moc) moc = t;
});
return [{ json: { q: "mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' and trashed = false" + (moc ? " and modifiedTime > '" + moc + "'" : ''), moc: moc, xuat: xuat } }];
