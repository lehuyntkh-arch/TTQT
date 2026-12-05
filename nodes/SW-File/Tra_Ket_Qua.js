const ctx = $('Gop_Config').first().json;
const r = $input.first().json || {};
return [{ json: { dossier_id: ctx.dossier_id, package_id: ctx.package_id, file_id: ctx.file_id, ten_file: ctx.ten_file, trang_thai: r.trang_thai || 'xong', ghi_chu: String(r.ghi_chu || '').slice(0, 300) } }];
