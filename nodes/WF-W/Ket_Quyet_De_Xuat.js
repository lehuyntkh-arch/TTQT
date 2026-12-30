// Ket_Quyet_De_Xuat (WF-W_Giao_Dien B6/B8): trả kết quả quyết định đề xuất về giao diện quản trị (Hợp đồng 5).
// Quy tắc cứng B8: giữ trạng thái da_duyet nếu dispatch thất bại hoặc chưa cấu hình;
// chỉ đánh dấu da_mo_pr khi xác minh PR đã thực sự tồn tại (có pr_number & pr_url hợp lệ).
const k = $('Kiem_Quyet_De_Xuat').first().json || {};
const inp = ($input.first() && $input.first().json) || {};

let daGuiDispatch = false;
let lyDoDispatch = '';
let trangThaiCuoi = k.trang_thai;

if (!k.la_tu_choi) {
  let cb = {};
  try { cb = $('Chuan_Bi_Dispatch_B8').first().json || {}; } catch (e) {}
  if (cb.co_dispatch === false) {
    daGuiDispatch = false;
    lyDoDispatch = String(cb.ly_do_dispatch || 'chua_cau_hinh_github_dispatch');
    trangThaiCuoi = 'da_duyet';
  } else if (cb.co_dispatch === true) {
    const coLoi = Boolean(inp.error || inp.err || (typeof inp.statusCode === 'number' && inp.statusCode >= 400));
    if (coLoi) {
      daGuiDispatch = false;
      lyDoDispatch = 'loi_dispatch:' + String(inp.error || inp.message || inp.statusCode || 'khong_ket_noi').slice(0, 120);
      trangThaiCuoi = 'da_duyet';
    } else {
      daGuiDispatch = true;
      lyDoDispatch = 'da_gui_repository_dispatch';
      // Chỉ chuyển sang da_mo_pr khi đã xác minh PR tồn tại thực sự
      if (inp.pr_number && inp.pr_url && /^https:\/\/github\.com\/.+\/pull\/\d+$/.test(String(inp.pr_url))) {
        trangThaiCuoi = 'da_mo_pr';
      } else {
        trangThaiCuoi = 'da_duyet';
      }
    }
  }
}

const deXuat = {
  de_xuat_id: k.de_xuat_id,
  ngay_tao: k.ngay_tao,
  bo3_key: k.bo3_key,
  nhom_de_xuat: k.nhom_de_xuat,
  ma_quy_tac_cu: k.ma_quy_tac_cu,
  quy_tac_cu: k.quy_tac_cu,
  quy_tac_moi: k.quy_tac_moi,
  loai_de_xuat: k.loai_de_xuat,
  cham_nguyen_tac: k.cham_nguyen_tac,
  so_ho_so: k.so_ho_so,
  danh_sach_ho_so: k.danh_sach_ho_so,
  tom_tat_bang_chung: k.tom_tat_bang_chung,
  trang_thai: trangThaiCuoi,
  nguoi_quyet: k.nguoi_quyet,
  ghi_chu_quyet: k.ghi_chu_quyet,
};
return [{
  json: {
    ok: 1,
    de_xuat: deXuat,
    tu_choi: k._dong_tu_choi || null,
    san_sang_b8: Boolean(k.san_sang_b8),
    da_gui_dispatch: daGuiDispatch,
    ly_do_dispatch: lyDoDispatch,
  },
}];
