// Dựng đầu vào cho SW-NT_Bien_Ban_KLHT (07/12/2026): toàn bộ file của hồ sơ (Tra_Danh_Sach), bỏ file trùng md5; SW-NT tự lọc file ứng viên.
const did = String($('Gop_Config').first().json.dossier_id || '');
let ds = [];
try { ds = $('Tra_Danh_Sach').first().json.files || []; } catch (e) { ds = []; }
const daCo = {};
const files = [];
ds.forEach(function (f) {
  if (!f || !f.id) return;
  const k = f.md5 ? 'm' + f.md5 : 'i' + f.id;
  if (daCo[k]) return;
  daCo[k] = true;
  files.push({ id: f.id, name: f.name, size: Number(f.size) || 0, thu_muc: f.thu_muc || '', goi: f.goi || '' });
});
return [{ json: { dossier_id: did, files: JSON.stringify(files), so_file: files.length } }];
