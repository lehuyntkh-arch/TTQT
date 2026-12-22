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
return [{ json: { ghi: ghi, co_ghi: ghi.length > 0, xung_dot: xung, bo: bo, dossier_id: did, nguoi: T(w.nguoi).slice(0, 80) } }];
