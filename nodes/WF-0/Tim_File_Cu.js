// Tìm file .doc trong Ho_So để tự chuyển định dạng (người dùng chốt 30/11/2026): .doc → .pdf (Google Drive chuyển).
// Từ 05/12/2026 file .xls không chuyển nữa: SW-File đọc thẳng bằng thư viện xlsx (image ttqt-n8n).
// Cùng thư mục đã có file đích cùng tên thì không chuyển lại (Tra_Danh_Sach bỏ file cũ khỏi danh sách).
const st = $input.first().json;
const files = st.files || [];
const coTen = {};
files.forEach(function (f) { coTen[(f.thu_muc || '') + '/' + String(f.name || '').toLowerCase()] = true; });
const hoSo = $('Gop_Config').first().json.ho_so_folder_id;
const ra = [];
files.forEach(function (f) {
  const m = String(f.name || '').match(/^(.*)\.(doc)$/i);
  if (!m || !f.parent) { return; }
  const kieu = m[2].toLowerCase();
  const tenMoi = m[1] + (kieu === 'xls' ? '.xlsx' : '.pdf');
  if (coTen[(f.thu_muc || '') + '/' + tenMoi.toLowerCase()]) { return; }
  ra.push({ json: { id: f.id, name: f.name, kieu: kieu, ten_moi: tenMoi, parent: f.parent, thu_muc: f.thu_muc || '', goi: f.goi, ban_goc_id: st.ban_goc_id || '', ho_so_id: hoSo } });
});
if (!ra.length) { return [{ json: { _khong_co: true, _st: st } }]; }
ra[0].json._st = st;
return ra;
