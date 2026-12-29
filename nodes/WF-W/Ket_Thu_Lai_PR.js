// Ket_Thu_Lai_PR (WF-W_Giao_Dien B8): giữ nguyên trạng thái da_duyet sau khi gửi lại dispatch.
const cb = $('Chuan_Bi_Thu_Lai_PR').first().json || {};
const inp = ($input.first() && $input.first().json) || {};
const coLoi = Boolean(inp.error || inp.err || (typeof inp.statusCode === 'number' && inp.statusCode >= 400));
return [{
  json: {
    ok: coLoi ? 0 : 1,
    da_gui_dispatch: !coLoi,
    ly_do_dispatch: coLoi ? ('loi_dispatch:' + String(inp.error || inp.message || inp.statusCode || 'khong_ket_noi').slice(0, 120)) : 'da_gui_lai_repository_dispatch',
    de_xuat: cb.de_xuat || {},
  },
}];
