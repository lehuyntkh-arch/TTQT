// Một dòng Run_Log cho mỗi lần ghi từ giao diện (đúng lược đồ chung), để tra ai ghi, bao nhiêu dòng
const k = $('So_Truoc_Ghi').first().json;
return [{ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-W', node: 'Ghi_Findings', dossier_id: k.dossier_id, trang_thai: 'ok', token_vao: 0, token_ra: 0, ghi_chu: k.nguoi + ' ghi ' + k.ghi.length + ' dong Findings tu giao dien' + (k.xung_dot.length ? ', ' + k.xung_dot.length + ' dong bo qua vi vua bi sua' : '') } }];
