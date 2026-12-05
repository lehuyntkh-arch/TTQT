// Có dữ liệu mới (Mẫu 01) thì xóa toàn bộ dòng cũ của hồ sơ trong Nguon_Von trước khi ghi lại; gom đoạn liền nhau, xóa từ dưới lên để số dòng không lệch
const moi = $input.all().filter(function (i) { return i.json && i.json.nguon_von !== undefined; });
if (!moi.length) { return [{ json: { count: 0 } }]; }
const did = String($('Gop_Config').first().json.dossier_id || '');
const so = [];
$('Doc_NV_Cu').all().forEach(function (i) { const r = i.json || {}; if (r.row_number && String(r.dossier_id === undefined ? '' : r.dossier_id).trim() === did) { so.push(Number(r.row_number)); } });
so.sort(function (a, b) { return a - b; });
const doan = [];
so.forEach(function (n) { const d = doan[doan.length - 1]; if (d && d.start + d.count === n) { d.count++; } else { doan.push({ start: n, count: 1 }); } });
doan.sort(function (a, b) { return b.start - a.start; });
if (!doan.length) { return [{ json: { count: 0 } }]; }
return doan.map(function (d) { return { json: { start: d.start, count: d.count } }; });
