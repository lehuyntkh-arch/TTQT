// Dong_Bo_Nhat_Ky_Hoc (WF-LT_Luu_Tru B5):
// Đồng bộ dấu đã học từ WF-Hoc_Tu_Dong (B4) vào tab Nhat_Ky_Hoc (11 cột) sau khi đã lưu trữ & ghi Run_Log.
// Chỉ ghi da_hoc khi bộ 3 lưu trữ KHỚP ĐÚNG phiên bản bo3_key đã da_hoc (tai_su_dung_hoc === true),
// dùng khóa ma_luu (appendOrUpdate) để retry không tạo dòng trùng.
// Nếu đang học, lỗi, đổi tập file (khac_phien_ban) hay chưa học -> không ghi da_hoc giả.
const l = $('Lap_File_Luu').first().json || {};
const x = $('Xac_Nhan_Lan').first().json || {};
const taiSuDung = Boolean(l.tai_su_dung_hoc && l.bo3_key && l.trang_thai_hoc === 'da_hoc_khop_phien_ban');

if (!taiSuDung) {
  return [{
    json: {
      ghi_nhat_ky: false,
      ma_luu: x.ma_luu || '',
      dossier_id: l.dossier_id || x.dossier_id || '',
      bo3_key: l.bo3_key || '',
      trang_thai_hoc: l.trang_thai_hoc || 'chua_hoc',
    },
  }];
}

return [{
  json: {
    ghi_nhat_ky: true,
    ma_luu: x.ma_luu || ((l.dossier_id || '') + '#' + (x.lan || 1)),
    dossier_id: l.dossier_id || x.dossier_id || '',
    lan: x.lan || 1,
    ngay_luu: x.ngay_luu || new Date().toISOString(),
    ngay_xuat_ht: l.ngay_xuat_ht || '',
    kpi_json: JSON.stringify({
      nguon: 'WF-Hoc_Tu_Dong',
      bo3_key: l.bo3_key,
      so_doi_chieu: l.so_doi_chieu || 0,
    }),
    trang_thai_hoc: 'da_hoc',
    ngay_hoc: l.ngay_hoc_tu_dong || new Date().toISOString(),
    ma_viec: 'WF-Hoc_Tu_Dong',
    commit_sua: '',
    ghi_chu: 'Tai su dung dau da_hoc tu WF-Hoc_Tu_Dong | bo3 ' + l.bo3_key,
  },
}];
