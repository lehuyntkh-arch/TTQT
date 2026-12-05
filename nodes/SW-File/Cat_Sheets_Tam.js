// File Excel lớn đã chuyển thành Google Sheets tạm (Tao_Sheets_Tam): cắt bớt trước khi xuất lại .xlsx cho Mau_Bang (05/12/2026)
// - bỏ sheet ẩn khi có sheet hiện (thường là bản cũ, rác từ file khác); - mỗi sheet giữ 5.000 dòng, 80 cột đầu (Mau_Bang cũng chỉ đọc 5.000 dòng)
const tao = $('Tao_Sheets_Tam').first().json || {};
const j = $input.first().json || {};
const id = tao.id || null;
const MAX_DONG = 5001, MAX_COT = 80;
if (!id) return [{ json: { id: null, loi: 'Khong chuyen duoc file sang Google Sheets: ' + String((tao.error && (tao.error.message || tao.error)) || 'khong ro').slice(0, 300), requests: [] } }];
const ds = (j.sheets || []).map(function (s) { return s.properties || {}; });
if (!ds.length) return [{ json: { id: id, loi: 'Khong doc duoc danh sach sheet cua ban Google Sheets tam: ' + String((j.error && (j.error.message || j.error)) || 'khong ro').slice(0, 300), requests: [] } }];
const hien = ds.filter(function (p) { return !p.hidden; });
const req = [], ghi = [];
ds.forEach(function (p) {
  if (p.hidden && hien.length) { req.push({ deleteSheet: { sheetId: p.sheetId } }); return; }
  const g = p.gridProperties || {};
  if (g.rowCount > MAX_DONG) { req.push({ deleteDimension: { range: { sheetId: p.sheetId, dimension: 'ROWS', startIndex: MAX_DONG, endIndex: g.rowCount } } }); ghi.push(p.title + ' cat ' + (g.rowCount - MAX_DONG) + ' dong'); }
  if (g.columnCount > MAX_COT) req.push({ deleteDimension: { range: { sheetId: p.sheetId, dimension: 'COLUMNS', startIndex: MAX_COT, endIndex: g.columnCount } } });
});
const an = ds.length - hien.length;
if (!req.length) req.push({ updateSpreadsheetProperties: { properties: { title: '_tam_ttqt' }, fields: 'title' } });
return [{ json: { id: id, loi: null, requests: req, ghi_chu: 'Google Sheets tam: ' + ds.length + ' sheet' + (hien.length && an ? ', bo ' + an + ' sheet an' : '') + (ghi.length ? '; ' + ghi.join(', ') : '') } }];
