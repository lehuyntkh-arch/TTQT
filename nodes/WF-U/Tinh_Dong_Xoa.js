// Dòng của hồ sơ có ref_id thuộc danh sách trong tab đang xét, gom đoạn liền nhau, xóa từ dưới lên (như WF-X Tinh_Dong_Xoa)
const cur = $('Loop_Tab').first(1, $runIndex).json;
const did = cur.dossier_id;
const refs = {}; (cur.refs || []).forEach(function (x) { refs[String(x).trim()] = true; });
const so = [];
$input.all().forEach(function (i) { const r = i.json || {}; if (r.row_number && String(r.dossier_id === undefined ? '' : r.dossier_id).trim() === did && refs[String(r.ref_id === undefined ? '' : r.ref_id).trim()]) { so.push(Number(r.row_number)); } });
so.sort(function (a, b) { return a - b; });
const doan = [];
so.forEach(function (n) { const d = doan[doan.length - 1]; if (d && d.start + d.count === n) { d.count++; } else { doan.push({ start: n, count: 1 }); } });
doan.sort(function (a, b) { return b.start - a.start; });
if (!doan.length) { return [{ json: { tab: cur.tab, start: 0, count: 0, tong_tab: 0 } }]; }
// Tab chỉ còn dòng cần xóa: Sheets không cho xóa hết dòng, làm trống giữ tiêu đề (Het_Tab → Lam_Trong_Tab)
const tong = $input.all().filter(function (i) { return i.json && i.json.row_number; }).length;
if (so.length >= tong) { return [{ json: { tab: cur.tab, start: 0, count: 0, tong_tab: so.length, xoa_het: true } }]; }
return doan.map(function (d) { return { json: { tab: cur.tab, start: d.start, count: d.count, tong_tab: so.length } }; });
