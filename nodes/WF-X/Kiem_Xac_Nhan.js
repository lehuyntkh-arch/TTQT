// Kiểm tra xác nhận: mã hồ sơ gõ hai lần phải trùng nhau; đọc Folder ID từ Config_He_Thong
const f = $('Form_Xac_Nhan').first().json;
const did = String(f.dossier_id || '').trim();
const lai = String(f.nhap_lai_dossier_id || '').trim();
if (!did) { throw new Error('Chua nhap ma ho so'); }
if (did !== lai) { throw new Error('Ma ho so nhap lai (' + lai + ') khong trung voi ma ho so (' + did + '). Khong xoa gi.'); }
const cfg = {};
$('Doc_Config').all().forEach(function (i) { if (i.json.key) { cfg[String(i.json.key)] = String(i.json.value || '').trim(); } });
if (!cfg.HO_SO_FOLDER_ID || !cfg.XUAT_FOLDER_ID) { throw new Error('Thieu HO_SO_FOLDER_ID hoac XUAT_FOLDER_ID trong Config_He_Thong'); }
// chi_ref_id: chỉ xóa các dòng của một file (để WF-0 đọc lại file đó), không xóa file trong Ho_So
const ref = String(f.chi_ref_id || '').trim();
const xoaFile = !ref && /^Có/.test(String(f.xoa_file_ho_so || ''));
// Các tab có dữ liệu theo hồ sơ; giữ Legal_Store, Run_Log, Config_*. Khoi_Luong, Nghiem_Thu thêm 05/12/2026 (WF-0 dựng, WF-B tô đỏ dòng lệch).
// Bỏ File_Queue, Raw_KBNN_Cong_No_Tai_San 13/12/2026: hai tab không workflow nào ghi, đã xóa khỏi TTQT_BoNho
const TABS = ref ? ['Index_Manifest', 'Exact_Store', 'Raw_Phap_Ly', 'Raw_Hop_Dong', 'Raw_Chi_Phi_CDT', 'Review_Flags', 'Khoi_Luong', 'Nghiem_Thu'] : ['Index_Manifest', 'Exact_Store', 'Raw_Phap_Ly', 'Raw_Hop_Dong', 'Raw_Chi_Phi_CDT', 'Review_Flags', 'Findings', 'Locked_Numbers', 'Thong_Tin_Du_An', 'Nguon_Von', 'Von_Theo_Nam', 'Khoi_Luong', 'Nghiem_Thu', 'Xuat_Tu_Dong'];
return TABS.map(function (t) { return { json: { tab: t, dossier_id: did, ref_id: ref, xoa_file: xoaFile, ho_so: cfg.HO_SO_FOLDER_ID, ket_qua: cfg.XUAT_FOLDER_ID } }; });