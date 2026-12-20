// Tìm bản phụ lục WF-C1 đã xuất (PhuLuc_<mã hồ sơ>_YYYYMMDD-HHmm.xlsx trong thư mục xuất XUAT_FOLDER_ID): lấy mốc thời gian xuất.
// Bản hoàn chỉnh phải được sửa SAU mốc này (người dùng chốt Q1 ngày 17/12/2026).
const cfg = {};
$('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[String(i.json.key)] = String(i.json.value || '').trim(); });
const did = $('Form_Ma').first().json.dossier_id;
const xuat = cfg.XUAT_FOLDER_ID || '';
const q = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); };
return [{ json: { q: "name contains 'PhuLuc_" + q(did) + "_' and trashed = false" + (xuat ? " and '" + q(xuat) + "' in parents" : ''), xuat: xuat } }];
