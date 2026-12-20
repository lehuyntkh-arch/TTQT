// Tìm các bản WF-C đã xuất của hồ sơ trong thư mục xuất XUAT_FOLDER_ID: phụ lục (PhuLuc_<mã>_YYYYMMDD-HHmm.xlsx, WF-C1)
// và báo cáo (BaoCao_…_<mã>_YYYYMMDD-HHmm.docx, WF-C2) để lấy mốc thời gian xuất. Bản hoàn chỉnh phải được sửa SAU mốc (người dùng chốt Q1 17/12/2026).
const cfg = {};
$('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[String(i.json.key)] = String(i.json.value || '').trim(); });
const did = $('Form_Ma').first().json.dossier_id;
const xuat = cfg.XUAT_FOLDER_ID || '';
const q = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); };
return [{ json: { q: "(name contains 'PhuLuc_" + q(did) + "_' or name contains 'BaoCao_') and trashed = false" + (xuat ? " and '" + q(xuat) + "' in parents" : ''), xuat: xuat } }];
