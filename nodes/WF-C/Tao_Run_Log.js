const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '');
// tên file kèm ID Drive trong ngoặc vuông (WF-C1 lấy ID file phụ lục cho bước AI rà soát, luồng xuất 3 bước)
const ten = $input.all().map(function (i) { return (i.json.name || '') + (i.json.id ? ' [' + i.json.id + ']' : ''); }).join('; ');
const f = $('Soan_File').first().json;
return [{ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-C_Soan_Bao_Cao', node: 'Tai_Len_Drive', dossier_id: did, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: f.cap_phe_duyet + ' | ' + ten + (f.canh_bao ? ' | ' + f.canh_bao : '') } }];