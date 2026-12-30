// Tach_Tu_Choi_De_Xuat (WF-W_Giao_Dien B6): xuất đúng 6 cột Hợp đồng 4 để ghi vào Tu_Choi_Quy_Tac.
const k = $('Kiem_Quyet_De_Xuat').first().json || {};
const tc = k._dong_tu_choi || {};
return [{
  json: {
    dau_van_tay: String(tc.dau_van_tay || ''),
    ma_quy_tac_cu: String(tc.ma_quy_tac_cu || ''),
    tom_tat_mau: String(tc.tom_tat_mau || ''),
    ly_do_tu_choi: String(tc.ly_do_tu_choi || ''),
    nguoi_tu_choi: String(tc.nguoi_tu_choi || ''),
    ngay_tu_choi: String(tc.ngay_tu_choi || new Date().toISOString()),
  },
}];
