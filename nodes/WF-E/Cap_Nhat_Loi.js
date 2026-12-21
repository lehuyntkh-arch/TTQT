// Form_Cap_Nhat_Loi (trợ lý AI gọi qua n8n MCP sau khi người dùng duyệt, bước 6 lệnh /xu-ly-loi): cập nhật trạng thái các dòng lỗi.
// du_lieu = JSON mảng [{ khoa, trang_thai: da_sua|khong_sua|can_nguoi_quyet|dang_phan_tich|moi, commit_sua, ma_viec, nhom_nguyen_nhan, ghi_chu }].
// Khoa không có trong tab hoặc trạng thái sai thì dừng, không ghi gì. da_sua: ghi ngay_sua, so_lan_luc_sua = so_lan hiện tại (để nhận ra tái phát).
const T = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
const f = $('Form_Cap_Nhat_Loi').first().json || {};
let ds;
try { ds = JSON.parse(T(f.du_lieu)); } catch (e) { throw new Error('du_lieu không phải JSON: ' + e.message); }
if (!Array.isArray(ds) || !ds.length) throw new Error('du_lieu phải là mảng khác rỗng');
const cu = {}; $input.all().forEach(function (i) { const r = i.json || {}; if (T(r.khoa)) cu[T(r.khoa)] = r; });
const TT = ['moi', 'dang_phan_tich', 'da_sua', 'khong_sua', 'can_nguoi_quyet'];
const sai = [];
ds.forEach(function (d, i) {
  if (!cu[T(d.khoa)]) sai.push('dòng ' + (i + 1) + ': không có khoa "' + T(d.khoa) + '"');
  if (TT.indexOf(T(d.trang_thai)) < 0) sai.push('dòng ' + (i + 1) + ': trang_thai "' + T(d.trang_thai) + '" không thuộc ' + TT.join(', '));
  if (T(d.trang_thai) === 'da_sua' && !T(d.commit_sua)) sai.push('dòng ' + (i + 1) + ': da_sua phải có commit_sua');
});
if (sai.length) throw new Error('Không ghi gì: ' + sai.join('; '));
const bayGio = new Date().toISOString();
return ds.map(function (d) {
  const r = Object.assign({}, cu[T(d.khoa)]); delete r.row_number;
  r.trang_thai = T(d.trang_thai);
  ['commit_sua', 'ma_viec', 'nhom_nguyen_nhan'].forEach(function (k) { if (T(d[k])) r[k] = T(d[k]); });
  if (T(d.ghi_chu)) r.ghi_chu = (T(r.ghi_chu) ? T(r.ghi_chu) + ' | ' : '') + bayGio.slice(0, 10) + ': ' + T(d.ghi_chu);
  if (r.trang_thai === 'da_sua') { r.ngay_sua = bayGio; r.so_lan_luc_sua = r.so_lan; }
  return { json: r };
});
