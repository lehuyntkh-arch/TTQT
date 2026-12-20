// WF-LT_Luu_Tru (kế hoạch luu_tru_du_lieu B3): lưu trữ KẾT QUẢ một hồ sơ đã có quyết định phê duyệt quyết toán (phụ lục, báo cáo, quyết định
// bản chuyên viên chốt và file đối chiếu) vào Luu_Tru/<tên dự án>, rồi xóa dữ liệu hồ sơ khỏi TTQT_BoNho và file đầu vào ở Ho_So (người dùng chốt Q1–Q5 20/12/2026).
// Mã hồ sơ gõ hai lần phải trùng; link file tùy chọn (không có thì tự tìm theo dấu hồ sơ như WF-C2, WF-C3).
const f = $('Form_Xac_Nhan').first().json;
const did = String(f.dossier_id || '').trim(), lai = String(f.nhap_lai_dossier_id || '').trim();
if (!did) throw new Error('Chua nhap ma ho so');
if (did !== lai) throw new Error('Ma ho so nhap lai (' + lai + ') khong trung voi ma ho so (' + did + '). Khong luu tru, khong xoa gi.');
const cfg = {};
$('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[String(i.json.key)] = String(i.json.value || '').trim(); });
if (!cfg.HO_SO_FOLDER_ID || !cfg.XUAT_FOLDER_ID) throw new Error('Thieu HO_SO_FOLDER_ID hoac XUAT_FOLDER_ID trong Config_He_Thong');
const lay = function (link, ten) {
  link = String(link || '').trim(); if (!link) return '';
  const id = (link.match(/\/d\/([\w-]{20,})/) || link.match(/[?&]id=([\w-]{20,})/) || link.match(/^([\w-]{20,})$/) || [])[1] || '';
  if (!id) throw new Error('Khong doc duoc ID file Google Drive (' + ten + ') tu: ' + link);
  return id;
};
const q = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); };
return [{ json: { dossier_id: did, ho_so: cfg.HO_SO_FOLDER_ID, xuat: cfg.XUAT_FOLDER_ID, luu_tru_cfg: cfg.LUU_TRU_FOLDER_ID || '', hoan_chinh: cfg.HOAN_CHINH_FOLDER_ID || '',
  pl_id: lay(f.link_phu_luc, 'phu luc'), bc_id: lay(f.link_bao_cao, 'bao cao'), qd_id: lay(f.link_quyet_dinh, 'quyet dinh'),
  q: "name contains '" + q(did) + "' and trashed = false and '" + q(cfg.XUAT_FOLDER_ID) + "' in parents" } }];