// Việc chuyển file trên Drive: file cũ bị thay cả → Ho_So/_Ban_Cu; file mới trong Cap_Nhat → thư mục gốc Ho_So (gói CHUNG, WF-0 sau này thấy ở đó)
const tim = $('Tim_File_Cu').all();
const t = $('Tim_Thu_Muc').first().json;
const c = $('Chon_File_Moi').first().json;
const ra = [], canh = [];
$input.all().forEach(function (it, n) {
  const pi = it.pairedItem && typeof it.pairedItem.item === 'number' ? it.pairedItem.item : n;
  const m = (tim[pi] || tim[n]).json;
  if (!m.suf) { return; }
  const r = it.json || {};
  if (r.error) { canh.push('Khong tim duoc file cu ' + m.ten + ' tren Drive: ' + String(r.error.message || r.error)); return; }
  const f = (r.files || []).filter(function (x) { return String(x.id).slice(-6) === m.suf; })[0];
  if (!f) { canh.push('Khong thay file cu ' + m.ten + ' tren Drive (da xoa hay doi ten?)'); return; }
  const cha = (f.parents || []).filter(function (p) { return p !== m.ban_cu_id; });
  if (!cha.length) { return; }
  ra.push({ json: { id: f.id, ten: f.name, add: m.ban_cu_id, remove: cha.join(','), loai: 'cu' } });
});
c.moi.forEach(function (f) { ra.push({ json: { id: f.id, ten: f.name, add: t.ho_so_id, remove: f.parent, loai: 'moi' } }); });
if (ra.length) { ra[0].json.canh = canh; }
return ra;
