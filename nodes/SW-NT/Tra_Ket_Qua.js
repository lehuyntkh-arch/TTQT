// Trả một dòng tóm tắt cho WF-0 (Goi_SW_NT)
const kt = $('Ket_Thuc').all().map(function (i) { return i.json; });
const log = kt.filter(function (j) { return j._dich === 'log'; })[0] || {};
return [{ json: { dossier_id: log.dossier_id, trang_thai: log.trang_thai, exact: kt.filter(function (j) { return j._dich === 'exact'; }).length, flag: kt.filter(function (j) { return j._dich === 'flag'; }).length, ghi_chu: String(log.ghi_chu || '').slice(0, 2000) } }];
