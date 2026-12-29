// Chuan_Bi_Thu_Lai_PR (WF-W_Giao_Dien B8):
// Đường thử lại dispatch có xác thực từ trạng thái da_duyet khi dispatch lỗi hoặc job thất bại,
// không yêu cầu duyệt lại hay sửa quyết định; không đưa token vào item JSON.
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

const body = ($('Webhook_Giao_Dien').first().json && $('Webhook_Giao_Dien').first().json.body) || {};
const id = T(body.de_xuat_id).toUpperCase();
const ds = $('DX_Doc_Thu_Lai').all().map(function (i) { return i.json || {}; }).filter(function (r) { return T(r.de_xuat_id); });
const cu = ds.find(function (r) { return T(r.de_xuat_id).toUpperCase() === id; });

if (!cu) return [{ json: { co_dispatch: false, ok: 0, loi: 'Không tìm thấy đề xuất ' + id, ma: 404 } }];
if (T(cu.trang_thai) !== 'da_duyet') {
  return [{
    json: {
      co_dispatch: false,
      ok: 0,
      trang_thai_hien_tai: T(cu.trang_thai),
      loi: 'Chỉ thử lại gửi PR khi đề xuất đang ở trạng thái da_duyet (hiện tại: ' + T(cu.trang_thai) + ').',
      de_xuat: cu,
    },
  }];
}

const cfg = $('DX_Config_Thu_Lai').all().map(function (i) { return i.json || {}; });
const rowUrl = cfg.find(function (r) { return T(r.key) === 'GITHUB_DISPATCH_URL'; });
const dispatchUrl = cfg.some(function (r) { return r.error || r.err; }) ? '' : T(rowUrl && rowUrl.value);
if (!dispatchUrl || !/^https:\/\/api\.github\.com\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/dispatches$/.test(dispatchUrl)) {
  return [{
    json: {
      co_dispatch: false,
      ok: 1,
      da_gui_dispatch: false,
      ly_do_dispatch: 'chua_cau_hinh_github_dispatch',
      de_xuat: cu,
    },
  }];
}

let nhomQt = '';
let tomTatBc = '';
try {
  const bc = JSON.parse(T(cu.tom_tat_bang_chung) || '{}');
  nhomQt = che(bc.nhom_quy_tac || '', 100);
  tomTatBc = che(bc.tom_tat || '', 500);
} catch (e) {
  tomTatBc = che(cu.tom_tat_bang_chung, 500);
}

const d = new Date();
const ngayDuyet = String(d.getUTCDate()).padStart(2, '0') + '/' +
  String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();

return [{
  json: {
    co_dispatch: true,
    dispatch_url: dispatchUrl,
    de_xuat: cu,
    dispatch_body: {
      event_type: 'duyet-de-xuat-quy-tac',
      client_payload: {
        de_xuat_id: id,
        nhom_de_xuat: T(cu.nhom_de_xuat) === 'loi_thuc_thi' ? 'loi_thuc_thi' : 'quy_tac',
        ma_quy_tac_cu: T(cu.ma_quy_tac_cu).toUpperCase(),
        quy_tac_cu: che(cu.quy_tac_cu, 600),
        quy_tac_moi: che(cu.quy_tac_moi, 800),
        loai_de_xuat: T(cu.loai_de_xuat),
        cham_nguyen_tac: T(cu.cham_nguyen_tac).toUpperCase(),
        nhom_quy_tac: nhomQt || 'Quy tắc bổ sung',
        nguoi_quyet: che(cu.nguoi_quyet || 'Quản trị', 80),
        ngay_duyet: ngayDuyet,
        tom_tat_bang_chung: tomTatBc || 'Đối chiếu ẩn danh bộ 3 hoàn chỉnh',
      },
    },
  },
}];
