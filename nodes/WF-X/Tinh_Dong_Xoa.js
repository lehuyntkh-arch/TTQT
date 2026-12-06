// Các dòng của hồ sơ (và của file, nếu có chi_ref_id) trong tab đang xét, gom thành đoạn liền nhau, xóa từ dưới lên để số dòng không lệch
const cur = $('Loop_Tab').first(1, $runIndex).json;
const did = cur.dossier_id;
const ref = String(cur.ref_id || '').trim();
// chi_ref_id nhận nhiều ref_id cách nhau dấu phẩy, chấm phẩy hoặc khoảng trắng (xóa dữ liệu nhiều file một lần, 06/12/2026)
const refs = {};
ref.split(/[\s,;]+/).forEach(function (x) { if (x) { refs[x] = true; } });
const so = [];
$input.all().forEach(function (i) { const r = i.json || {}; if (r.row_number && String(r.dossier_id === undefined ? '' : r.dossier_id).trim() === did && (!ref || refs[String(r.ref_id === undefined ? '' : r.ref_id).trim()])) { so.push(Number(r.row_number)); } });
so.sort(function (a, b) { return a - b; });
const doan = [];
so.forEach(function (n) { const d = doan[doan.length - 1]; if (d && d.start + d.count === n) { d.count++; } else { doan.push({ start: n, count: 1 }); } });
doan.sort(function (a, b) { return b.start - a.start; });
if (!doan.length) { return [{ json: { tab: cur.tab, start: 0, count: 0, tong_tab: 0 } }]; }
// Google Sheets không cho xóa hết mọi dòng không cố định (lỗi deleteDimension khi tab chỉ còn dòng cần xóa): khi đó xóa trắng nội dung, giữ dòng tiêu đề (Het_Tab → Lam_Trong_Tab)
const tong = $input.all().filter(function (i) { return i.json && i.json.row_number; }).length;
if (so.length >= tong) { return [{ json: { tab: cur.tab, start: 0, count: 0, tong_tab: so.length, xoa_het: true } }]; }
return doan.map(function (d) { return { json: { tab: cur.tab, start: d.start, count: d.count, tong_tab: so.length } }; });
