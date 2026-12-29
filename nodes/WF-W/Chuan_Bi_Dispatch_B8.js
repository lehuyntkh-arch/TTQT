// Chuan_Bi_Dispatch_B8 (WF-W_Giao_Dien B8 - Q5A):
// Chuẩn bị payload ẩn danh, đã xác thực cho GitHub repository_dispatch (duyet-de-xuat-quy-tac).
// Không đưa bo3_key, danh_sach_ho_so, email, đường dẫn hay khóa bí mật lên GitHub.
// Token/URL chỉ đọc từ biến môi trường của máy triển khai (không lưu trong kho hay Sheets).
const k = $('Kiem_Quyet_De_Xuat').first().json || {};
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const che = function (s, maxLen) {
  return T(s)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}|ghp_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,}/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}(?:[.,]\d+)?\b/g, '[SO_TIEN]')
    .replace(/\s+/g, ' ')
    .slice(0, maxLen || 600);
};

const env = (typeof process !== 'undefined' && process && process.env) ? process.env : {};
const dispatchUrl = T(env.TTQT_GITHUB_DISPATCH_URL);
const dispatchToken = T(env.TTQT_GITHUB_DISPATCH_TOKEN);

if (!dispatchUrl || !dispatchToken || !/^https:\/\/api\.github\.com\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/dispatches$/.test(dispatchUrl)) {
  return [{
    json: {
      co_dispatch: false,
      ly_do_dispatch: 'chua_cau_hinh_github_dispatch',
    },
  }];
}

const id = T(k.de_xuat_id).toUpperCase();
if (!/^(?:DX|TEST-DX)-[A-Z0-9-]{2,40}$/.test(id)) {
  return [{
    json: {
      co_dispatch: false,
      ly_do_dispatch: 'de_xuat_id_khong_hop_le',
    },
  }];
}

let nhomQt = '';
let tomTatBc = '';
try {
  const bc = JSON.parse(T(k.tom_tat_bang_chung) || '{}');
  nhomQt = che(bc.nhom_quy_tac || '', 100);
  tomTatBc = che(bc.tom_tat || '', 500);
} catch (e) {
  tomTatBc = che(k.tom_tat_bang_chung, 500);
}

const d = new Date();
const ngayDuyet = String(d.getUTCDate()).padStart(2, '0') + '/' +
  String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();

return [{
  json: {
    co_dispatch: true,
    dispatch_url: dispatchUrl,
    dispatch_token: dispatchToken,
    dispatch_body: {
      event_type: 'duyet-de-xuat-quy-tac',
      client_payload: {
        de_xuat_id: id,
        nhom_de_xuat: T(k.nhom_de_xuat) === 'loi_thuc_thi' ? 'loi_thuc_thi' : 'quy_tac',
        ma_quy_tac_cu: T(k.ma_quy_tac_cu).toUpperCase(),
        quy_tac_cu: che(k.quy_tac_cu, 600),
        quy_tac_moi: che(k.quy_tac_moi, 800),
        loai_de_xuat: T(k.loai_de_xuat),
        cham_nguyen_tac: T(k.cham_nguyen_tac).toUpperCase(),
        nhom_quy_tac: nhomQt || 'Quy tắc bổ sung',
        nguoi_quyet: che(k.nguoi_quyet || 'Quản trị', 80),
        ngay_duyet: ngayDuyet,
        tom_tat_bang_chung: tomTatBc || 'Đối chiếu ẩn danh bộ 3 hoàn chỉnh',
      },
    },
  },
}];
