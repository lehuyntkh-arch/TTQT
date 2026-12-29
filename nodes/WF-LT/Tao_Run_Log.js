// Một dòng Run_Log: thư mục lưu trữ, số chỗ khác, số dòng đã xóa từng tab, số file/thư mục đã xóa trong Ho_So
const t = $('Tong_Ket').first().json, l = $('Lap_File_Luu').first().json, c = $('Lap_Chep').first().json;
let files = [], lyDo = '';
try { const a = $('Loc_File_Xoa').all().map(function (i) { return i.json; }); files = a.filter(function (f) { return !f._bo; }); lyDo = (a.filter(function (f) { return f._bo; })[0] || {}).ly_do || ''; } catch (e) { files = []; }
let daXoa = 0;
try { daXoa = $('Xoa_File').all().length; } catch (e) { daXoa = 0; }
const tabs = Object.keys(t.theo_tab).filter(function (k) { return t.theo_tab[k] > 0; }).map(function (k) { return k + ' ' + t.theo_tab[k]; });
const tong = Object.keys(t.theo_tab).reduce(function (a, k) { return a + t.theo_tab[k]; }, 0);
const ghi = 'Luu tru vao thu muc ' + c.folder + ' (' + l.ten_thu_muc + '): 3 file chot + ' + l.ten_file + ' (doi chieu ' + l.so_doi_chieu + ' dong, loi gap ' + l.so_loi_gap + ', phat hien ' + l.so_phat_hien + '). '
  + 'Da xoa ' + tong + ' dong' + (tabs.length ? ' (' + tabs.join(', ') + ')' : '') + '. '
  + (files.length ? 'Chuyen vao thung rac Drive (con khoi phuc trong 30 ngay) ' + daXoa + '/' + files.length + ' file/thu muc trong Ho_So: ' + files.map(function (f) { return f.name; }).join('; ') : lyDo) + '.'
  + (l.bo3_key ? ' | bo3 ' + l.bo3_key + ' | hoc=' + (l.trang_thai_hoc || 'chua_hoc') : '');
return [{ json: { thoi_diem: new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19), workflow: 'WF-LT_Luu_Tru', node: 'Tao_Run_Log', dossier_id: t.dossier_id, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: ghi.slice(0, 45000) } }];