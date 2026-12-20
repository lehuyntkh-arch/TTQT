// Gom sự kiện lỗi (Loi_Moi) vào tab Loi_Van_Hanh: một dòng cho một dấu vân tay (khoa = nguon|workflow|node|băm mẫu thông điệp).
// Mẫu thông điệp: bỏ mã hồ sơ, tên file (cả tên có dấu cách, tính từ dấu ngăn | ; , gần nhất), đường link, ID dài, mọi con số → cùng một lỗi ở hồ sơ/file khác nhau vẫn gộp một dòng.
// che_do cong (Error Trigger, form): so_lan cộng thêm; dem_lai (lịch quét): so_lan = số dòng nguồn hiện có (không giảm).
// Lỗi đã sửa (da_sua) mà so_lan tăng quá so_lan_luc_sua → mở lại (moi, ghi "tái phát"). Chỉ ghi dòng có thay đổi.
const T = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
const N = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
const mau = function (s, did) {
  s = T(s); if (did) s = s.split(did).join('<hs>');
  return s.toLowerCase().replace(/\btest-[\w-]+/g, '<hs>').replace(/https?:\/\/\S+/g, '<url>')
    .replace(/[^|;,()'"\n]+\.(pdf|docx?|xlsx?|json|txt)\b/g, ' <file>').replace(/\b[\w-]{20,}\b/g, '<id>')
    .replace(/\d+(?:[.,:\/-]\d+)*/g, '#').replace(/\s+/g, ' ').trim().slice(0, 160);
};
const bam = function (s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const che = function (s) { return T(s).replace(/AIza[\w-]{20,}/g, '<khoa>').replace(/\b(bearer|token=?)\s*\S+/gi, '$1 <an>').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').slice(0, 1000); };
const moi = $('Loi_Moi').all().map(function (i) { return i.json || {}; }).filter(function (x) { return x.nguon; });
if (!moi.length) return [];
const cu = {};
$input.all().forEach(function (i) { const r = i.json || {}; if (T(r.khoa)) cu[T(r.khoa)] = r; });
const nhom = {};
moi.forEach(function (x) {
  const m = mau(x.thong_diep, T(x.dossier_id));
  const k = [x.nguon, T(x.workflow), T(x.node), bam(m)].join('|');
  const g = nhom[k] || (nhom[k] = { khoa: k, mau: m, dem: 0, che_do: x.che_do, lan_max: '', lan_min: '', x: x });
  g.dem++;
  const l = T(x.lan);
  if (l && l >= g.lan_max) { g.lan_max = l; g.x = x; }
  if (l && (!g.lan_min || l < g.lan_min)) g.lan_min = l;
  if (!l) g.x = x;
});
const bayGio = new Date().toISOString(), out = [];
Object.keys(nhom).forEach(function (k) {
  const g = nhom[k], x = g.x, o = cu[k];
  const soCu = o ? N(o.so_lan) : 0;
  const so = g.che_do === 'cong' ? soCu + g.dem : Math.max(soCu, g.dem);
  if (o && so === soCu) return; // không có gì mới
  const r = o ? Object.assign({}, o) : { khoa: k, nguon: x.nguon, workflow: T(x.workflow), node: T(x.node), loai: T(x.loai), muc_do: T(x.muc_do), mau: g.mau,
    trang_thai: x.nguon === 'tu_xu_ly' ? 'tu_xu_ly' : 'moi', lan_dau: g.lan_min || bayGio, so_lan_luc_sua: '', ngay_sua: '', nhom_nguyen_nhan: '', ma_viec: '', commit_sua: '', ghi_chu: '' };
  delete r.row_number;
  r.so_lan = so;
  r.lan_cuoi = g.lan_max || bayGio;
  r.dossier_id = T(x.dossier_id) || T(r.dossier_id) || 'CHUNG';
  r.thong_diep = che(x.thong_diep);
  r.link = T(x.link) || T(r.link);
  if (o && T(o.trang_thai) === 'da_sua' && so > N(o.so_lan_luc_sua || o.so_lan)) {
    r.trang_thai = 'moi';
    r.ghi_chu = (T(o.ghi_chu) ? T(o.ghi_chu) + ' | ' : '') + 'tái phát ' + bayGio.slice(0, 10) + ' sau khi sửa (commit ' + T(o.commit_sua) + ')';
  }
  out.push({ json: r });
});
return out;
