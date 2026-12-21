// Trang kết quả cho form WF-X: số dòng đã xóa từng tab, file trong Ho_So, việc tiếp (đọc lại Tong_Ket, Kiem_Xac_Nhan, Tao_Run_Log)
const t = $('Tong_Ket').first().json || {};
const k = $('Kiem_Xac_Nhan').first().json || {};
const ref = String(k.ref_id || '').trim();
const theo = t.theo_tab || {};
const co = Object.keys(theo).filter(function (x) { return Number(theo[x]) > 0; });
const tong = co.reduce(function (a, x) { return a + Number(theo[x]); }, 0);
let files = [];
try { files = $('Loc_File_Xoa').all().map(function (i) { return i.json; }).filter(function (f) { return !f._bo; }); } catch (e) { files = []; }
let daXoa = 0;
try { daXoa = $('Xoa_File').all().length; } catch (e) { daXoa = 0; }
const cau = [];
cau.push('Hồ sơ ' + t.dossier_id + (ref ? ', chỉ dữ liệu của file ' + ref : '') + ': ' + (tong ? 'đã xóa ' + tong + ' dòng trong TTQT_BoNho (' + co.map(function (x) { return x + ' ' + theo[x]; }).join(', ') + ').' : 'không có dòng nào để xóa trong TTQT_BoNho (kiểm lại mã hồ sơ' + (ref ? ', ref_id' : '') + ').'));
cau.push(t.xoa_file ? 'Đã xóa vĩnh viễn ' + daXoa + '/' + files.length + ' file, thư mục trong Ho_So (giữ Ket_Qua).' : 'Không xóa file trong Ho_So.');
cau.push(ref ? 'Việc tiếp: chạy WF-0 cùng mã hồ sơ để đọc lại file đó.' : 'Run_Log giữ dòng WF-X_Don_Dep ghi lại lần dọn này.');
return [{ json: { thong_bao: cau.join(' ') } }];
