// Thư mục con ngay dưới Ho_So: Cap_Nhat (chủ đầu tư nộp bản sửa) và _Ban_Cu (cất file cũ bị thay)
const c = $('Gop_Config').first().json;
const r = $input.first().json || {};
if (r.error) { throw new Error('Khong liet ke duoc thu muc Ho_So: ' + String(r.error.message || r.error)); }
let capNhat = '', banCu = '';
(r.files || []).forEach(function (f) {
  const ten = String(f.name || '').trim();
  if (/^cap[_ ]?nhat$/i.test(ten) && !capNhat) { capNhat = f.id; }
  if (/^_ban_cu$/i.test(ten) && !banCu) { banCu = f.id; }
});
return [{ json: { dossier_id: c.dossier_id, ho_so_id: c.ho_so_id, cap_nhat_id: capNhat, ban_cu_id: banCu } }];
