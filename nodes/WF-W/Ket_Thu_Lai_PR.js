// Ket_Thu_Lai_PR (WF-W_Giao_Dien B8): giữ nguyên trạng thái da_duyet sau khi gửi lại dispatch.
const cb = $('Chuan_Bi_Thu_Lai_PR').first().json || {};
const inp = ($input.first() && $input.first().json) || {};
const coLoi = Boolean(inp.error || inp.err || (typeof inp.statusCode === 'number' && inp.statusCode >= 400));
const msgLoi = typeof inp.error === 'object' && inp.error !== null
  ? (inp.error.message || inp.error.httpCode || 'loi_http')
  : (inp.error || inp.message || inp.statusCode || 'khong_ket_noi');
return [{
  json: {
    ok: coLoi ? 0 : 1,
    da_gui_dispatch: !coLoi,
    ly_do_dispatch: coLoi ? ('loi_dispatch:' + String(msgLoi).slice(0, 160)) : 'da_gui_lai_repository_dispatch',
    de_xuat: cb.de_xuat || {},
  },
}];
