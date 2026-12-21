// Bản hệ thống tạo (thư mục xuất, bản cuối mỗi loại theo tên WF-C đặt): phụ lục PhuLuc_<mã>_YYYYMMDD-HHmm.xlsx (WF-C1),
// báo cáo BaoCao_<loại>_<mã>_….docx (WF-C2; bỏ bản nội bộ phòng BaoCao_Phong_NoiBo), quyết định DuThao_QD_<cấp>_<mã>_….docx (WF-C3).
// Mốc mỗi loại = createdTime bản cuối; bản chuyên viên chốt phải sửa SAU mốc (như WF-C2, WF-C3). Chưa có bản xuất thì không giới hạn thời gian.
const k = $('Kiem_Xac_Nhan').first().json, did = k.dossier_id;
const e = did.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = {
  PL: new RegExp('^PhuLuc_' + e + '_\\d{8}-\\d{4}\\.xlsx$'),
  BC: new RegExp('^BaoCao_(?!Phong_NoiBo_)[A-Za-z_]+?_' + e + '_\\d{8}-\\d{4}\\.docx$'),
  QD: new RegExp('^DuThao_QD_[A-Za-z_]+?_' + e + '_\\d{8}-\\d{4}\\.docx$')
};
const ht = {};
$input.all().forEach(function (i) {
  const f = i.json || {}, ten = String(f.name || ''), t = String(f.createdTime || '');
  if (!f.id) return;
  Object.keys(RE).forEach(function (l) { if (RE[l].test(ten) && (!ht[l] || t > ht[l].tao)) ht[l] = { id: f.id, ten: ten, tao: t }; });
});
const moc = function (l) { return ht[l] ? ht[l].tao : ''; };
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const dk = function (mime, m) { return "(mimeType = '" + mime + "'" + (m ? " and modifiedTime > '" + m + "'" : '') + ')'; };
const mocDoc = [moc('BC'), moc('QD')].filter(Boolean).sort()[0] || '';
return [{ json: { he_thong: ht, moc_pl: moc('PL'), moc_bc: moc('BC'), moc_qd: moc('QD'), q: '(' + dk(DOCX, mocDoc) + ' or ' + dk(XLSX, moc('PL')) + ') and trashed = false' } }];