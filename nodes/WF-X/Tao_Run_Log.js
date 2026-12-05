// Một dòng Run_Log: số dòng đã xóa từng tab, số file/thư mục đã xóa trong Ho_So
const t = $('Tong_Ket').first().json;
let files = [];
try { files = $('Loc_File_Xoa').all().map(function (i) { return i.json; }).filter(function (f) { return !f._bo; }); } catch (e) { files = []; }
let daXoa = 0;
try { daXoa = $('Xoa_File').all().length; } catch (e) { daXoa = 0; }
const tabs = Object.keys(t.theo_tab).filter(function (k) { return t.theo_tab[k] > 0; }).map(function (k) { return k + ' ' + t.theo_tab[k]; });
const tong = Object.keys(t.theo_tab).reduce(function (a, k) { return a + t.theo_tab[k]; }, 0);
const ghi = 'Da xoa ' + tong + ' dong' + (tabs.length ? ' (' + tabs.join(', ') + ')' : '') + '. ' + (t.xoa_file ? 'Xoa vinh vien ' + daXoa + '/' + files.length + ' file/thu muc trong Ho_So (giu Ket_Qua)' + (files.length ? ': ' + files.map(function (f) { return f.name; }).join('; ') : '') : 'Khong xoa file trong Ho_So') + '.';
return [{ json: { thoi_diem: new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19), workflow: 'WF-X_Don_Dep', node: 'Tao_Run_Log', dossier_id: t.dossier_id, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: ghi.slice(0, 45000) } }];
