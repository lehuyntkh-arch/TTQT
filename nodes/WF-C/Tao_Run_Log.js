const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '');
const ten = $input.all().map(function (i) { return (i.json.name || '') + (i.json.id ? ' [' + i.json.id + ']' : ''); }).join('; ');
const f = $('Soan_File').first().json;
// Đ13: số chỗ trống từng file (Nen_File đếm): CBS = [CẦN BỔ SUNG], DT = [ĐIỀN TAY], CKT = [CẦN KIỂM TRA]
const cho = $('Nen_File').all().filter(function (i) { return i.json.dem_cho; }).map(function (i) { const d = i.json.dem_cho; return (i.json.ten_file || (i.binary && i.binary.data && i.binary.data.fileName) || '?') + ': CBS ' + d.cbs + ', DT ' + d.dt + ', CKT ' + d.ckt; }).join('; ');
return [{ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-C_Soan_Bao_Cao', node: 'Tai_Len_Drive', dossier_id: did, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: f.cap_phe_duyet + ' | ' + ten + (cho ? ' | cho_trong: ' + cho : '') + (f.canh_bao ? ' | ' + f.canh_bao : '') } }];
