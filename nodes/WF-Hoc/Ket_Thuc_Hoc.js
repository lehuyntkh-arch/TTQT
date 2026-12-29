// Ket_Thuc_Hoc (WF-Hoc_Tu_Dong B4): tổng kết trạng thái học (da_hoc / cho_hoc / loi_hoc) kèm bo3_key và exec_id
// để ghi Run_Log và trả về cho workflow gọi (không bao giờ ghi da_hoc giả khi có lỗi hoặc file đổi phiên bản).
const ctx = $('Chot_Quyen_Hoc').first().json || {};
const did = ctx.dossier_id || '';
const bo3Key = ctx.bo3_key || '';
const execId = ctx.execution_id || '';
const inp = $input.all().map(function (i) { return i.json || {}; });
const dau = inp[0] || {};

let tt = 'da_hoc';
let gc = '';
if (ctx.bo_qua) {
  tt = ctx.trang_thai || 'da_hoc';
  gc = ctx.ly_do || 'bỏ qua';
} else if (dau.dung) {
  tt = dau.trang_thai || 'cho_hoc';
  gc = dau.ly_do || 'dừng chờ quét lại';
} else if (dau._ket_qua === 'loi_hoc') {
  tt = 'loi_hoc';
  gc = dau.ly_do || 'lỗi phân tích AI';
} else if (dau.khong_co_de_xuat) {
  tt = 'da_hoc';
  gc = dau.ghi_chu || 'không có sai lệch thực chất';
} else {
  const soDX = inp.filter(function (x) { return x && x.de_xuat_id; }).length;
  tt = 'da_hoc';
  gc = 'đã ghi ' + soDX + ' đề xuất vào De_Xuat_Quy_Tac' + (ctx.phuc_hoi_treo ? ' (phục hồi treo)' : '') + (ctx.thu_lai_ghi_phan ? ' (thử lại sau ghi 1 phần)' : '');
}

return [{
  json: {
    thoi_diem: new Date().toISOString(),
    workflow: 'WF-Hoc_Tu_Dong',
    node: 'Ket_Thuc_Hoc',
    dossier_id: did,
    bo3_key: bo3Key,
    trang_thai: tt,
    token_vao: 0,
    token_ra: 0,
    ghi_chu: 'bo3 ' + bo3Key + (execId ? ' | exec=' + execId : '') + ' | ' + gc,
  },
}];
