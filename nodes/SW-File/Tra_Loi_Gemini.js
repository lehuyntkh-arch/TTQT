const ctx = $('Gop_Config').first().json;
const j = $input.first().json || {};
return [{ json: { dossier_id: ctx.dossier_id, package_id: ctx.package_id, file_id: ctx.file_id, ten_file: ctx.ten_file, trang_thai: 'loi_gemini', ghi_chu: String(j.loi || '').slice(0, 300) } }];
