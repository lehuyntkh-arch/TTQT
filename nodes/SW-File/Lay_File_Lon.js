// Lấy file .xlsx đã cắt bớt (Xuat_Xlsx_Tam) làm đầu vào cho Mau_Bang như file nhỏ; bản Google Sheets tạm đã xóa (Xoa_Sheets_Tam)
const goc = $('Doi_Xls').first().json;
const cat = $('Cat_Sheets_Tam').first().json || {};
let bin = null;
try { const x = $('Xuat_Xlsx_Tam').first(); bin = x && x.binary && x.binary.data ? x.binary.data : null; } catch (e) { bin = null; }
const MAX = 12000000;
const json = Object.assign({}, goc, { _tu_google_sheets: true, _ghi_chu_lon: cat.ghi_chu || null });
if (cat.loi || !bin) { json._loi_lon = 'File Excel ' + goc._qua_lon_mb + ' MB: ' + (cat.loi || 'khong xuat lai duoc .xlsx tu Google Sheets tam') + '. Can xem tay.'; return [{ json: json }]; }
if (Number(bin.bytes || 0) > MAX) { json._loi_lon = 'File Excel ' + goc._qua_lon_mb + ' MB: sau khi bo sheet an va cat dong van con ' + Math.round(Number(bin.bytes) / 1e6) + ' MB, khong doc duoc. Can xem tay.'; return [{ json: json }]; }
return [{ json: json, binary: { data: bin } }];
