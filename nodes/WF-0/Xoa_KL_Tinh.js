// Xóa toàn bộ dòng cũ của hồ sơ trong Khoi_Luong trước khi ghi lại (mỗi lần chạy tính lại và ghi đè); gom đoạn liền nhau, xóa từ dưới lên
const did = String($('Gop_Config').first().json.dossier_id || '');
const so = [];
$('Doc_KL_Cu').all().forEach(function (i) { const r = i.json || {}; if (r.row_number && String(r.dossier_id === undefined ? '' : r.dossier_id).trim() === did) { so.push(Number(r.row_number)); } });
so.sort(function (a, b) { return a - b; });
const doan = [];
so.forEach(function (n) { const d = doan[doan.length - 1]; if (d && d.start + d.count === n) { d.count++; } else { doan.push({ start: n, count: 1 }); } });
doan.sort(function (a, b) { return b.start - a.start; });
if (!doan.length) { return [{ json: { count: 0 } }]; }
// Google Sheets không cho xóa hết mọi dòng không cố định (lỗi deleteDimension khi tab chỉ còn dòng của hồ sơ này): khi đó xóa trắng nội dung, giữ dòng tiêu đề (nhánh Het_KL_Cu → Lam_Trong_KL)
const tong = $('Doc_KL_Cu').all().filter(function (i) { return i.json && i.json.row_number; }).length;
if (so.length >= tong) { return [{ json: { count: 0, xoa_het: true, so_dong: so.length } }]; }
return doan.map(function (d) { return { json: { start: d.start, count: d.count } }; });
