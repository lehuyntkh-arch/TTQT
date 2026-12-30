// Xac_Nhan_Khoa_Hoc (WF-Hoc_Tu_Dong B6):
// Chỉ công nhận quyền xử lý độc quyền bo3_key khi nhận phản hồi hợp lệ từ cổng nội bộ
// Yeu_Cau_Khoa_Hoc (POST /hoc/claim có xác thực x-ttqt-khoa-noi-bo):
// claimed === true, lock_token khác rỗng, owner_id khớp exec_id, và expires_at chưa hết hạn.
let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

const res = ($input.first() && $input.first().json) || {};
const nowMs = Date.now();
const coLoiHttp = Boolean(res.error || res.err || (typeof res.statusCode === 'number' && res.statusCode >= 400));

if (coLoiHttp) {
  const errRaw = res.loi || res.error || res.statusCode || 'khong_ket_noi';
  const errTxt = (errRaw && typeof errRaw === 'object')
    ? String(errRaw.message || errRaw.code || errRaw.status || JSON.stringify(errRaw))
    : String(errRaw);
  return [{
    json: Object.assign({}, ctx, {
      cho_phep: false,
      lock_token: '',
      trang_thai: 'cho_hoc',
      ly_do: 'loi_cong_khoa_noi_bo:' + errTxt.slice(0, 120),
    }),
  }];
}

if (res.da_hoc) {
  return [{
    json: Object.assign({}, ctx, {
      cho_phep: false,
      lock_token: '',
      trang_thai: 'da_hoc',
      ly_do: 'bo3_da_hoc_tai_cong_khoa',
    }),
  }];
}

const expMs = Date.parse(res.expires_at || '') || 0;
const hopLe = Boolean(res.claimed) && Boolean(res.lock_token) &&
  String(res.owner_id || '') === String(ctx.exec_id || '') &&
  expMs > nowMs;

if (!hopLe) {
  return [{
    json: Object.assign({}, ctx, {
      cho_phep: false,
      lock_token: '',
      trang_thai: 'cho_hoc',
      ly_do: res.claimed ? 'khoa_nguyen_tu_khong_hop_le' : 'khong_gianh_duoc_khoa_nguyen_tu',
      lock_owner_id: String(res.owner_id || ''),
    }),
  }];
}

return [{
  json: Object.assign({}, ctx, {
    cho_phep: true,
    lock_token: String(res.lock_token),
    lock_owner_id: String(res.owner_id),
    lock_expires_at: String(res.expires_at),
  }),
}];
