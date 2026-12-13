// Dòng Findings cũ của hồ sơ (theo row_number lúc đọc), gom thành khoảng liên tiếp, xóa từ dưới lên để số dòng không lệch.
// WF-B ghi lại toàn bộ Findings cần quyết của hồ sơ (đã giữ status, ghi chú, số thay thế) nên dòng cũ không còn cần thì biến mất.
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const rn = $('Doc_Findings_Cu').all().map(function (i) { return i.json || {}; }).filter(function (r) { return String(r.dossier_id || '') === did && Number(r.row_number) > 1; }).map(function (r) { return Number(r.row_number); }).sort(function (a, b) { return a - b; });
const ds = [];
rn.forEach(function (n) { const c = ds[ds.length - 1]; if (c && c.startIndex + c.numberToDelete === n) { c.numberToDelete++; } else { ds.push({ startIndex: n, numberToDelete: 1 }); } });
ds.reverse();
// Google Sheets không cho xóa hết mọi dòng không cố định (lỗi deleteDimension khi tab chỉ còn dòng của hồ sơ này): khi đó xóa trắng nội dung, giữ dòng tiêu đề (nhánh Het_FD_Cu → Lam_Trong_FD)
const tong = $('Doc_Findings_Cu').all().filter(function (i) { return i.json && Number(i.json.row_number) > 1; }).length;
if (rn.length && rn.length >= tong) { return [{ json: { startIndex: 0, numberToDelete: 0, xoa_het: true, so_dong: rn.length } }]; }
return ds.length ? ds.map(function (d) { return { json: d }; }) : [{ json: { startIndex: 0, numberToDelete: 0 } }];