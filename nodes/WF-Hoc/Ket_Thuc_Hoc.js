// Ket_Thuc_Hoc (WF-Hoc_Tu_Dong B4):
// Tổng hợp trạng thái kết thúc chính xác (da_hoc / cho_hoc / loi_hoc) cho Run_Log.
// Quy tắc cứng: chỉ trả da_hoc khi mọi dòng cần ghi đều ghi thành công (không có item lỗi,
// đủ số dòng) HOẶC quá trình hợp lệ nhưng không có sai lệch / tất cả đề xuất đã được lọc
// hoặc giữ nguyên quyết định quản trị. Ghi một phần bị lỗi (ví dụ 429) BẮT BUỘC trả loi_hoc.
let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

const dsIn = $input.all().map(function (x) { return (x && x.json) || {}; });
const dau = dsIn[0] || {};
const bo3 = String(ctx.bo3_key || dau.bo3_key || '').trim();
const did = String(ctx.dossier_id || dau.dossier_id || '').trim();
const execId = String(ctx.exec_id || dau.exec_id || 'exec');

let trangThai = 'da_hoc';
let lyDo = '';
let soDeXuat = 0;

// 1. Nhánh dừng sớm từ Chot_Quyen_Hoc / Kiem_Phien_Ban / Doi_Chieu / Gom_Sai_Lech / Kiem_Ket_Qua_AI / Chuan_Hoa_De_Xuat (0 dòng ghi)
if (dau.cho_phep === false || dau.hop_le === false || dau._loi_tai_file || dau._loi_quy_tac ||
    dau.co_sai_lech === false || dau.ket_qua === 'loi_hoc' || dau._can_ghi === false) {
  trangThai = String(dau.trang_thai || (dau.ket_qua === 'loi_hoc' ? 'loi_hoc' : 'cho_hoc'));
  lyDo = String(dau.ly_do || '');
} else {
  // 2. Nhánh sau Ghi_De_Xuat: kiểm tra từng item trả về vs tổng dòng cần ghi từ Chuan_Hoa_De_Xuat
  let tongCanGhi = 0;
  try {
    const chuan = $('Chuan_Hoa_De_Xuat').all().map(function (x) { return x.json || {}; });
    const dongGhi = chuan.filter(function (r) { return r._can_ghi === true; });
    tongCanGhi = dongGhi.length;
  } catch (e) {}

  const loiGhi = [];
  let soThanhCong = 0;
  for (let i = 0; i < dsIn.length; i++) {
    const r = dsIn[i];
    const coLoi = Boolean(r.error || r.err || (typeof r.statusCode === 'number' && r.statusCode >= 400));
    if (coLoi) {
      const errRaw = r.error || r.message || r.statusCode || 'loi_ghi';
      const errTxt = (errRaw && typeof errRaw === 'object')
        ? String(errRaw.message || errRaw.code || errRaw.status || JSON.stringify(errRaw))
        : String(errRaw);
      loiGhi.push(errTxt);
    } else if (r.de_xuat_id) {
      soThanhCong++;
    }
  }

  if (loiGhi.length > 0 || (tongCanGhi > 0 && soThanhCong < tongCanGhi)) {
    trangThai = 'loi_hoc';
    lyDo = 'loi_ghi_de_xuat_mot_phan:ok=' + soThanhCong + '/' + (tongCanGhi || dsIn.length) +
      (loiGhi.length ? ';err=' + loiGhi[0].slice(0, 120) : '');
    soDeXuat = soThanhCong;
  } else {
    trangThai = 'da_hoc';
    soDeXuat = soThanhCong;
    lyDo = soDeXuat > 0 ? ('ghi_' + soDeXuat + '_de_xuat') : 'khong_co_de_xuat_moi';
  }
}

const ghiChu = ['bo3 ' + bo3, 'exec=' + execId, lyDo ? 'ly_do=' + lyDo : '', 'so_de_xuat=' + soDeXuat]
  .filter(Boolean).join(' | ').slice(0, 450);

return [{
  json: {
    thoi_diem: new Date().toISOString(),
    workflow: 'WF-Hoc_Tu_Dong',
    node: 'Ket_Thuc_Hoc',
    dossier_id: did,
    trang_thai: trangThai,
    token_vao: 0,
    token_ra: 0,
    ghi_chu: ghiChu,
    bo3_key: bo3,
    ly_do: lyDo,
    so_de_xuat: soDeXuat,
  },
}];
