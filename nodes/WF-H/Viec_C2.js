// Hồ sơ cần lập báo cáo (WF-C2) theo phụ lục hoàn chỉnh mới. Không có thì dừng nhánh.
return $('Chia_Viec').all().map(function (i) { return i.json; }).filter(function (v) { return v.viec === 'C2'; })
  .map(function (v) { return { json: { dossier_id: v.dossier_id, file_id: v.file_id } }; });
