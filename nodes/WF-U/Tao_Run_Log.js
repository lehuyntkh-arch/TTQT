// Một dòng Run_Log: khối đã thay, file đã chuyển, số đã chép, dòng cần xem lại
const k = $('Lap_Ke_Hoach').first().json;
let chuyen = [];
try { chuyen = $('Chuyen_File').all().map(function (i, n) { const j = i.json || {}; const v = $('Lap_Chuyen_File').all()[n].json; return (j.error ? 'LOI ' : '') + (v.loai === 'cu' ? 'cu→_Ban_Cu ' : 'moi→Ho_So ') + v.ten; }); } catch (e) { chuyen = []; }
let canh = [];
try { canh = $('Lap_Chuyen_File').first().json.canh || []; } catch (e) { canh = []; }
const ghi = 'Khoi moi: ' + k.khoi_moi.join(', ') + '. Thay ca file: ' + k.thay_het.map(function (m) { return m.ten; }).join('; ') +
  '. Thay mot phan: ' + k.thay_mot_phan.map(function (m) { return m.ten + ' (bo ' + m.khoi_bi_thay.join(', ') + ')'; }).join('; ') +
  '. Cap nhat ' + k.raw_cap_nhat.length + ' dong Raw_Chi_Phi_CDT; ' + k.ghi_chu.length + ' dong can xem lai. Chuyen file: ' + chuyen.join('; ') + (canh.length ? '. Canh bao: ' + canh.join('; ') : '') + '. Goi WF-0.';
return [{ json: { thoi_diem: new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19), workflow: 'WF-U_Cap_Nhat_Ho_So', node: 'Tao_Run_Log', dossier_id: k.dossier_id, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: ghi.slice(0, 45000) } }];
