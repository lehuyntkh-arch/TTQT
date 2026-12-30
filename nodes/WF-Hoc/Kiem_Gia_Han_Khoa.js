// Kiem_Gia_Han_Khoa (WF-Hoc_Tu_Dong B9):
// Cổng chặn (fencing) ngay trước khi ghi Sheets (Ghi_Checkpoint_Batch / Ghi_De_Xuat / Ghi_Run_Log):
// Bắt buộc nhận phản hồi gia hạn hợp lệ (ok === true, expires_at chưa hết hạn) từ Gia_Han_Khoa_Hoc
// (POST /hoc/gia-han). Nếu khóa đã hết hạn (409), bị lượt khác giành hoặc cổng khóa lỗi,
// dừng ngay và KHÔNG ghi bất kỳ dòng nào vào Sheets.
let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

let dsChuanHoa = [];
try { dsChuanHoa = $('Chuan_Hoa_De_Xuat').all(); } catch (e) {}

const res = ($input.first() && $input.first().json) || {};
const nowMs = Date.now();
const coLoiHttp = Boolean(res.error || res.err || (typeof res.statusCode === 'number' && res.statusCode >= 400));
const expMs = Date.parse(res.expires_at || '') || 0;
const giaHanHopLe = !coLoiHttp && Boolean(res.ok) &&
  String(res.owner_id || '') === String(ctx.exec_id || '') &&
  expMs > nowMs;

if (!giaHanHopLe) {
  const errRaw = res.loi || res.error || res.statusCode || '409';
  const errTxt = (errRaw && typeof errRaw === 'object')
    ? String(errRaw.message || errRaw.code || errRaw.status || JSON.stringify(errRaw))
    : String(errRaw);
  const lyDo = coLoiHttp
    ? 'mat_quyen_khoa_truoc_khi_ghi:' + errTxt.slice(0, 120)
    : 'khoa_hoc_het_han_hoac_khong_hop_le';
  return [{
    json: {
      dossier_id: String(ctx.dossier_id || ''),
      bo3_key: String(ctx.bo3_key || ''),
      exec_id: String(ctx.exec_id || ''),
      _mat_quyen_khoa: true,
      _can_ghi: false,
      trang_thai: 'mat_quyen_khoa_hoc',
      ly_do: lyDo,
    },
  }];
}

if (!dsChuanHoa.length) {
  return [{
    json: {
      dossier_id: String(ctx.dossier_id || ''),
      bo3_key: String(ctx.bo3_key || ''),
      _mat_quyen_khoa: false,
      _can_ghi: false,
      _lock_expires_at: String(res.expires_at),
    },
  }];
}

return dsChuanHoa.map(function (item) {
  return {
    json: Object.assign({}, item.json || {}, {
      _mat_quyen_khoa: false,
      _lock_expires_at: String(res.expires_at),
    }),
  };
});
