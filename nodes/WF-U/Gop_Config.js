// Mã hồ sơ từ form, Folder ID Ho_So và thời gian nghỉ giữa hai file từ Config_He_Thong
const cfg = {};
$input.all().forEach(function (r) { if (r.json.key) { cfg[String(r.json.key)] = String(r.json.value === undefined ? '' : r.json.value).trim(); } });
const did = String($('Form_Cap_Nhat').first().json.dossier_id || '').trim();
if (!did) { throw new Error('Chua nhap dossier_id'); }
if (!cfg.HO_SO_FOLDER_ID) { throw new Error('Thieu HO_SO_FOLDER_ID trong Config_He_Thong'); }
const so = function (v, mac) { const n = parseInt(v, 10); return isNaN(n) || n < 0 ? mac : n; };
return [{ json: { dossier_id: did, ho_so_id: cfg.HO_SO_FOLDER_ID, cho_giay: so(cfg.CHO_GIUA_FILE_GIAY, 5) } }];
