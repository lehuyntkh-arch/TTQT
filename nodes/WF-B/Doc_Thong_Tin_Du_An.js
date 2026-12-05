// Node mang tên Doc_Thong_Tin_Du_An để code phía sau đọc như cũ: lấy dòng từ Doc_TTDA_Tho (Google Sheets)
// rồi ghép các mảnh key__2..key__N (WF-0 chia giá trị dài vì giới hạn 50.000 ký tự/ô) vào key theo thứ tự
const rs = $('Doc_TTDA_Tho').all().map(function (i) { return i.json || {}; });
const manh = {};
rs.forEach(function (r) {
  const m = String(r.key || '').match(/^(.*)__(\d+)$/);
  if (m) { const k = String(r.dossier_id) + '|' + m[1]; (manh[k] = manh[k] || []).push([Number(m[2]), r.value === null || r.value === undefined ? '' : String(r.value)]); }
});
const out = [];
rs.forEach(function (r) {
  if (/__\d+$/.test(String(r.key || ''))) { return; }
  const o = Object.assign({}, r);
  const k = String(r.dossier_id) + '|' + r.key;
  if (manh[k]) { o.value = (o.value === null || o.value === undefined ? '' : String(o.value)) + manh[k].sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }).join(''); }
  out.push({ json: o });
});
return out.length ? out : [{ json: {} }];
