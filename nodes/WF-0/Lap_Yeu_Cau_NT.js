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
// Cờ SW-NT đã có ở Review_Flags (đọc ở Doc_Da_Co): SW-NT không ghi lại (người dùng chốt 21/12/2026)
const coCu = [];
try { $('Doc_Da_Co').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id || '') !== did || !/^(TB-|NT-|KC-)/.test(String(r.ref_id || ''))) return; const k = String(r.ref_id || '') + '|' + r.loai_co + '|' + String(r.muc_do || ''); if (coCu.indexOf(k) < 0) coCu.push(k); }); } catch (e) { }
return [{ json: { dossier_id: did, files: JSON.stringify(files), so_file: files.length, co_cu: JSON.stringify(coCu) } }];
