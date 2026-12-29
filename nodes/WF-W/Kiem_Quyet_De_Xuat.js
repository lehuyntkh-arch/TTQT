// Kiem_Quyet_De_Xuat (WF-W_Giao_Dien B6):
// Kiểm tra đề xuất trước khi ghi quyết định quản trị:
// - Giữ nguyên trạng thái đã quyết khi gửi lặp hoặc hai quản trị cùng thao tác (trả xung_dot: true).
// - Khi từ chối: trích chính xác dau_van_tay từ tom_tat_bang_chung (JSON) để lưu đúng 6 cột Tu_Choi_Quy_Tac.
// - Không tự kích hoạt GitHub repository_dispatch ở B6 (dành cho B8).
const crypto = require('crypto');
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const body = ($('Webhook_Giao_Dien').first().json && $('Webhook_Giao_Dien').first().json.body) || {};
const id = T(body.de_xuat_id);
const qd = T(body.quyet_dinh);
const sua = T(body.quy_tac_moi_sua).slice(0, 1000);
const lyDo = T(body.ly_do).slice(0, 500);
const nguoi = T(body.nguoi_quyet) || 'quan_tri';

const ds = $input.all().map(function (i) { return i.json || {}; }).filter(function (r) { return T(r.de_xuat_id); });
const cu = ds.find(function (r) { return T(r.de_xuat_id) === id; });

if (!cu) {
  return [{ json: { cho_ghi: false, ok: 0, loi: 'Không tìm thấy đề xuất ' + id, ma: 404 } }];
}

const stCu = T(cu.trang_thai) || 'cho_duyet';
if (stCu !== 'cho_duyet') {
  // Giữ nguyên quyết định đã có, không ghi đè khi gửi lặp hoặc 2 quản trị cùng thao tác
  return [{
    json: {
      cho_ghi: false,
      ok: 0,
      xung_dot: true,
      trang_thai_hien_tai: stCu,
      nguoi_quyet_cu: T(cu.nguoi_quyet),
      de_xuat: cu,
    },
  }];
}

const stMoi = qd === 'duyet' ? 'da_duyet' : 'da_tu_choi';
const quyTacMoiSau = (qd === 'duyet' && sua) ? sua : T(cu.quy_tac_moi);

const dongDeXuat = {
  de_xuat_id: T(cu.de_xuat_id),
  ngay_tao: T(cu.ngay_tao),
  bo3_key: T(cu.bo3_key),
  nhom_de_xuat: T(cu.nhom_de_xuat),
  ma_quy_tac_cu: T(cu.ma_quy_tac_cu),
  quy_tac_cu: T(cu.quy_tac_cu),
  quy_tac_moi: quyTacMoiSau,
  loai_de_xuat: T(cu.loai_de_xuat),
  cham_nguyen_tac: T(cu.cham_nguyen_tac),
  so_ho_so: Number(cu.so_ho_so || 1),
  danh_sach_ho_so: T(cu.danh_sach_ho_so),
  tom_tat_bang_chung: T(cu.tom_tat_bang_chung),
  trang_thai: stMoi,
  nguoi_quyet: nguoi,
  ghi_chu_quyet: lyDo,
};

let dongTuChoi = null;
if (qd === 'tu_choi') {
  let dvt = '';
  let nhomQt = '';
  try {
    const bc = JSON.parse(T(cu.tom_tat_bang_chung) || '{}');
    dvt = T(bc.dau_van_tay).toLowerCase();
    nhomQt = T(bc.nhom_quy_tac);
  } catch (e) {}
  if (!dvt) {
    // Fallback đúng công thức dùng chung với B4 nếu dòng cũ thiếu tom_tat_bang_chung.dau_van_tay
    const mau = T(cu.quy_tac_moi).toLowerCase()
      .replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const khoa = (nhomQt || 'khác').toLowerCase() + '|' + T(cu.ma_quy_tac_cu).toUpperCase() + '|' + mau;
    dvt = crypto.createHash('sha256').update(khoa).digest('hex').slice(0, 16);
  }
  dongTuChoi = {
    dau_van_tay: dvt,
    ma_quy_tac_cu: T(cu.ma_quy_tac_cu),
    tom_tat_mau: T(cu.quy_tac_moi).slice(0, 300),
    ly_do_tu_choi: lyDo,
    nguoi_tu_choi: nguoi,
    ngay_tu_choi: new Date().toISOString(),
  };
}

return [{
  json: Object.assign({}, dongDeXuat, {
    cho_ghi: true,
    la_tu_choi: qd === 'tu_choi',
    san_sang_b8: qd === 'duyet',
    _dong_tu_choi: dongTuChoi,
  }),
}];
