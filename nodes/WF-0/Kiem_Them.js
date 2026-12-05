const vao = $('Loc_Doc_Them').all();
return $input.all().map(function (i, k) {
  const r = i.json || {};
  const v = (vao[k] || {}).json || {};
  let tt = r.trang_thai || '', g = r.ghi_chu || '';
  if (r.error) { tt = 'loi_sw'; g = String(r.error.message || r.error); }
  return { json: { dossier_id: v.dossier_id, package_id: v.package_id, file_id: v.file_id, ten_file: v.ten_file, duong_dan: v.duong_dan, trang_thai: tt || 'xong', ghi_chu: String(g).slice(0, 300), lan: 1 } };
});
