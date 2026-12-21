// Hồ sơ cần lập dự thảo quyết định (WF-C3) theo báo cáo hoàn chỉnh mới. Không có thì dừng nhánh.
return $('Chia_Viec').all().map(function (i) { return i.json; }).filter(function (v) { return v.viec === 'C3'; })
  .map(function (v) { return { json: { dossier_id: v.dossier_id, bc_file_id: v.bc_file_id, pl_file_id: v.pl_file_id } }; });
