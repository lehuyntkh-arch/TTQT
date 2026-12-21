// Đã lưu trữ đủ: xóa mọi dòng của hồ sơ trong các tab dữ liệu theo hồ sơ (danh sách như WF-X Kiem_Xac_Nhan, thêm Xuat_Tu_Dong);
// giữ Legal_Store, Run_Log (dọn theo ngày, B4), Loi_Van_Hanh (vòng học từ lỗi), Config_*.
const k = $('Kiem_Xac_Nhan').first().json;
const TABS = ['Index_Manifest', 'Exact_Store', 'Raw_Phap_Ly', 'Raw_Hop_Dong', 'Raw_Chi_Phi_CDT', 'Review_Flags', 'Findings', 'Locked_Numbers', 'Thong_Tin_Du_An', 'Nguon_Von', 'Von_Theo_Nam', 'Khoi_Luong', 'Nghiem_Thu', 'Xuat_Tu_Dong'];
return TABS.map(function (t) { return { json: { tab: t, dossier_id: k.dossier_id } }; });