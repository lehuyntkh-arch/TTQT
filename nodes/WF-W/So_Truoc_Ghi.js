// So quyết định gửi lên với Findings hiện tại trước khi ghi: chỉ ghi dòng thuộc hồ sơ và chưa ai sửa từ lúc trang đọc;
// dòng đã đổi trả về "xung_dot" để chuyên viên xem lại, không tự đè.
const w = $('Webhook_Giao_Dien').first().json.body, did = $('Kiem_Khoa').first().json.dossier_id;
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const HOP = ['Mới', 'Chấp nhận', 'Bỏ qua', 'Ý kiến riêng'];
const co = {}; $('Ghi_Doc_Findings').all().forEach(function (i) { const f = i.json || {}; if (T(f.dossier_id) === did) co[T(f.finding_id)] = f; });
const ghi = [], xung = [], bo = [];
w.dong.forEach(function (r) {
  const id = T(r.finding_id), f = co[id], st = T(r.status), y = T(r.y_kien_cv);
  if (!f || HOP.indexOf(st) < 0 || (st === 'Ý kiến riêng') !== !!y) { bo.push(id); return; }
  const giong = T(f.status) === st && T(f.y_kien_cv) === y;
  if (!giong && (T(f.status) !== T(r.cu_status) || T(f.y_kien_cv) !== T(r.cu_y))) { xung.push({ finding_id: id, status: T(f.status), y: T(f.y_kien_cv) }); return; }
  ghi.push({ finding_id: id, status: st, y_kien_cv: y });
});
// So theo nhóm trong Findings trên máy chủ, kể cả khi phía gửi thiếu thành viên.
const nhom = new Map();
for (const [id,f] of Object.entries(co)) {
  if (!id.includes('|R12|')) continue;
  const k = T(f.package_id) || 'CHUNG';
  if (!nhom.has(k)) nhom.set(k, []);
  nhom.get(k).push(id);
}
for (const ids of nhom.values()) {
  const gui = w.dong.filter(r => ids.includes(T(r.finding_id)));
  if (!gui.length) continue;
  const ok = ids.every(id => ghi.filter(r => r.finding_id === id).length === 1)
    && gui.length === ids.length && new Set(gui.map(r => T(r.status))).size === 1;
  if (ok) continue;
  for (let i = ghi.length - 1; i >= 0; i--) {
    const id = ghi[i].finding_id;
    if (!ids.includes(id)) continue;
    ghi.splice(i, 1);
    xung.push({finding_id:id, status:T(co[id].status), y:T(co[id].y_kien_cv), ly_do:'R12: cần xác nhận lại cả nhóm'});
  }
}
return [{ json: { ghi: ghi, co_ghi: ghi.length > 0, xung_dot: xung, bo: bo, dossier_id: did, nguoi: T(w.nguoi).slice(0, 80) } }];
