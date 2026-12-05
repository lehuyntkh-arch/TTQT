// Không có ý kiến mới để rà (lần tự chạy thì không ghi Run_Log)
if ($('Form_Nhap_Ma').first().json.tu_dong) { return []; }
const g = $input.first().json;
return [{ json: { thoi_diem: new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19), workflow: 'WF-R_Ra_Soat_Y_Kien', node: 'Log_Rong', dossier_id: g.dossier_id, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: g.ghi_chu || '' } }];
