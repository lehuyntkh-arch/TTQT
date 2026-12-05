const cfg = {};
$input.all().forEach(function (r) { if (r.json.key) { cfg[String(r.json.key)] = r.json.value; } });
const did = String($('Form_Chay_Ho_So').first().json.dossier_id || '').trim();
if (!did) { throw new Error('Chua nhap dossier_id'); }
if (!cfg.HO_SO_FOLDER_ID) { throw new Error('Thieu HO_SO_FOLDER_ID trong Config_He_Thong'); }
const hopLe = function (v) { return typeof v === 'string' && v.indexOf('models/') === 0; };
return [{ json: { dossier_id: did, ho_so_folder_id: String(cfg.HO_SO_FOLDER_ID).trim(), model_re: hopLe(cfg.MODEL_RE) ? cfg.MODEL_RE : 'models/gemini-3.5-flash-lite' } }];
