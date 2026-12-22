'use strict';
// Phần dùng chung: gọi máy chủ, điều hướng, đăng nhập, danh sách hồ sơ
const TTQT = { toi: null, man: {}, roi: null };
const $ = function (i) { return document.getElementById(i); };
const E = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
const F = function (n) { return n === null || n === undefined || n === '' ? '' : Number(n).toLocaleString('vi-VN'); };
const GIO = function (t) { return new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
const TAT = function (t) { return String(t || '?').trim().split(/\s+/).slice(-2).map(function (x) { return x[0]; }).join('').toUpperCase(); };
const VAI = { quan_tri: 'Quản trị', chuyen_vien: 'Chuyên viên, được quyết', chi_xem: 'Chỉ xem' };
const tin = function (t, lau) { if ([...$('tin').children].some(function (p) { return p.textContent === t; })) return; const p = document.createElement('p'); p.textContent = t; $('tin').append(p); setTimeout(function () { p.remove(); }, lau || 5000); };
async function api(duong, than) {
  let r, j;
  try { r = await fetch('/api/' + duong, than === undefined ? { headers: {} } : { method: 'POST', headers: { 'content-type': 'application/json', 'x-ttqt': '1' }, body: JSON.stringify(than) }); }
  catch (e) { throw new Error('Mất kết nối tới máy chủ. Kiểm tra mạng rồi thử lại.'); }
  try { j = await r.json(); } catch (e) { j = { loi: 'Máy chủ trả lời lạ (' + r.status + ').' }; }
  if (!r.ok) { const l = new Error(j.loi || 'Lỗi ' + r.status); l.ma = r.status; if (r.status === 401 && TTQT.toi) { TTQT.toi = null; veVao('dang_nhap', l.message); } throw l; }
  return j;
}
// biểu mẫu: chạy hàm, khóa nút trong lúc chờ, lỗi hiện ngay dưới nút
function nopForm(f, lam) {
  f.onsubmit = async function (e) {
    e.preventDefault(); const b = f.querySelector('button.chinh'), l = f.querySelector('.loi'), o = b.textContent; b.disabled = true; b.textContent = 'Đang gửi…'; l.textContent = '';
    try { await lam(Object.fromEntries(new FormData(f))); } catch (x) { l.textContent = x.message; const m = f.querySelector('input[type=password]'); if (m && x.ma === 401) { m.value = ''; m.focus(); } }
    if (b.isConnected) { b.disabled = false; b.textContent = o; }
  };
}
const O = function (nhan, ten, them) { return '<label class="o">' + nhan + '<input name="' + ten + '" ' + (them || '') + ' required></label>'; };

// ---- đăng nhập, kích hoạt mã mời, cài đặt lần đầu
function veVao(kieu, baoTruoc) {
  if (TTQT.roi) { TTQT.roi(); TTQT.roi = null; } $('hop').close(); document.title = 'Thẩm tra quyết toán';
  const MK = 'type="password" minlength="10" maxlength="200" autocomplete="new-password"', TEN = 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="31"';
  const P = {
    dang_nhap: ['Đăng nhập', '', O('Tên đăng nhập', 'ten', TEN) + O('Mật khẩu', 'mat_khau', 'type="password" autocomplete="current-password" maxlength="200"'), 'Đăng nhập', '<button type="button" class="link" data-sang="kich_hoat">Tôi có mã mời, đặt mật khẩu lần đầu</button>'],
    kich_hoat: ['Đặt mật khẩu của bạn', 'Mã mời do quản trị gửi, dùng một lần trong 72 giờ.', O('Tên đăng nhập', 'ten', TEN) + O('Mã mời', 'ma_moi', 'autocomplete="one-time-code" autocapitalize="none" spellcheck="false"') + O('Mật khẩu mới, ít nhất 10 ký tự', 'mat_khau', MK) + O('Nhập lại mật khẩu', 'lai', MK), 'Đặt mật khẩu và vào', '<button type="button" class="link" data-sang="dang_nhap">Quay lại đăng nhập</button>'],
    cai_dat: ['Tạo tài khoản quản trị', 'Chỉ làm một lần. Mã cài đặt hiện ở cuối cửa sổ cài đặt.', O('Mã cài đặt', 'ma', 'autocomplete="off" autocapitalize="none" spellcheck="false"') + O('Họ tên', 'ho_ten', 'autocomplete="name" maxlength="60"') + O('Tên đăng nhập, chữ thường không dấu', 'ten', TEN) + O('Mật khẩu, ít nhất 10 ký tự', 'mat_khau', MK) + O('Nhập lại mật khẩu', 'lai', MK), 'Tạo và vào', '']
  }[kieu];
  $('trang').innerHTML = '<div id="vao"><div class="trai"><span class="dauhieu" style="justify-self:start">TTQT</span><h1>Quyết từng phát hiện, thấy ngay phụ lục đổi ở đâu</h1><p>Thẩm tra quyết toán vốn đầu tư. Mỗi quyết định ghi tên người và giờ.</p>' +
    '<div class="giay" aria-hidden="true"><b class="t">Bảng tổng hợp kết quả thẩm tra chi tiết</b><table><tr><td>Chi phí xây dựng<td class="d"><del>4.858.717.000</del>4.720.661.000</tr><tr><td>Chi phí thiết bị<td class="d"><del>0</del>138.056.000</tr><tr><td>Chi phí quản lý dự án<td>153.304.000</tr></table><div class="dauson"><b>Chấp nhận</b>Chuyên viên thẩm tra</div></div></div>' +
    '<form id="fvao"><h2>' + P[0] + '</h2>' + (P[1] ? '<p class="mo">' + P[1] + '</p>' : '') + P[2] + '<button class="chinh">' + P[3] + '</button><p class="loi" role="alert">' + E(baoTruoc || '') + '</p>' + P[4] + '</form></div>';
  nopForm($('fvao'), async function (d) {
    if ('lai' in d && d.lai !== d.mat_khau) throw new Error('Hai lần nhập mật khẩu chưa giống nhau.');
    delete d.lai; TTQT.toi = (await api({ dang_nhap: 'dang-nhap', kich_hoat: 'kich-hoat', cai_dat: 'cai-dat' }[kieu], d)).nguoi; dieuHuong();
  });
  $('fvao').onclick = function (e) { if (e.target.dataset.sang) veVao(e.target.dataset.sang); };
  if (innerWidth >= 900) $('fvao').querySelector('input').focus();
}

// ---- khung trang có thanh đầu
function khung(muc, than) {
  const M = [['ho-so', 'Hồ sơ']].concat(TTQT.toi.vai === 'quan_tri' ? [['nguoi-dung', 'Người dùng'], ['he-thong', 'Hệ thống']] : []).concat([['tai-khoan', 'Tài khoản']]);
  $('trang').innerHTML = '<div id="khung"><header id="dau"><span class="dauhieu">TTQT</span><div class="ten"><b>' + E(TTQT.toi.ho_ten) + '</b><small>' + VAI[TTQT.toi.vai] + '</small></div><nav class="menu" aria-label="Trang">' + M.map(function (m) { return '<a href="#/' + m[0] + '"' + (m[0] === muc ? ' aria-current="page"' : '') + '>' + m[1] + '</a>'; }).join('') + '</nav></header>' + bangMau() + '<main class="noi">' + than + '</main></div>';
}
const bangMau = function () { return TTQT.toi.mau ? '<div class="mau"><span>Đang dùng hồ sơ mẫu đã đổi tên, không ghi vào hệ thống thật.</span>' + (TTQT.toi.vai === 'quan_tri' ? '<a href="#/he-thong">Kết nối n8n</a>' : '') + '</div>' : '<div></div>'; };

const HOM_NAY = function () { return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); };
const NGAY = function (d) { return d ? d.split('-').reverse().join('/') : ''; };
const nhoLoc = { chu: '', loc: 'tat' };
TTQT.man['ho-so'] = async function (moi) {
  document.title = 'Hồ sơ, Thẩm tra quyết toán';
  khung('ho-so', '<div class="dh"><h1>Hồ sơ đang thẩm tra</h1><div class="nn"><button class="nut" id="csv" hidden>Tải bảng tổng hợp</button><button class="nut" id="lai">Tải lại</button></div></div><div id="nd"><p class="cho">Đang lấy danh sách…</p></div>');
  $('lai').onclick = function () { TTQT.man['ho-so'](true); };
  let d; try { d = (await api('ho-so' + (moi === true ? '?moi=1' : ''))).ho_so; } catch (e) { if ($('nd')) $('nd').innerHTML = '<div class="to"><h2>Chưa lấy được danh sách hồ sơ</h2><p>' + E(e.message) + '</p></div>'; return; }
  if (!$('nd')) return;
  if (!d.length) { $('nd').innerHTML = '<div class="to"><h2>Chưa có hồ sơ nào</h2><p>Hồ sơ hiện ở đây sau khi n8n đọc xong và chạy quy tắc đối chiếu (WF-0, WF-B).</p></div>'; return; }
  const nay = HOM_NAY(), xem = TTQT.toi.vai === 'chi_xem', tre = function (h) { return h.phan_cong && h.phan_cong.han && h.phan_cong.han < nay && h.xong < h.tong; };
  const tong = function (k) { return d.reduce(function (a, h) { return a + (h.so[k] || 0); }, 0); }, coSo = d.filter(function (h) { return h.so.cdt_total && h.so.verified_total; }), chenh = coSo.reduce(function (a, h) { return a + h.so.verified_total - h.so.cdt_total; }, 0);
  const LOC = { tat: ['Tất cả', function () { return true; }], toi: ['Của tôi', function (h) { return h.phan_cong && h.phan_cong.ten === TTQT.toi.ten; }], do: ['Còn phải quyết', function (h) { return h.xong < h.tong; }], tre: ['Quá hạn', tre] };
  $('nd').innerHTML = '<div class="pt" style="margin-bottom:16px">' + [['Hồ sơ', d.length, ''], ['Phát hiện chưa quyết', d.reduce(function (a, h) { return a + h.tong - h.xong; }, 0), ''], ['Chủ đầu tư đề nghị', F(tong('cdt_total')), ''], ['Sau thẩm tra', F(tong('verified_total')), chenh ? (chenh > 0 ? 'tăng ' : 'giảm ') + F(Math.abs(chenh)) : '']].map(function (x) { return '<div><span>' + x[0] + '</span><strong class="so">' + x[1] + '</strong>' + (x[2] ? '<span class="so">' + x[2] + '</span>' : '') + '</div>'; }).join('') + '</div>' +
    '<div class="locs"><label class="o tim"><span class="an">Tìm hồ sơ</span><input id="tim" type="search" placeholder="Tìm theo tên, chủ đầu tư, mã" value="' + E(nhoLoc.chu) + '"></label><div class="nhomloc" role="group" aria-label="Lọc hồ sơ">' + Object.keys(LOC).map(function (k) { return '<button data-loc="' + k + '">' + LOC[k][0] + ' <b>' + d.filter(LOC[k][1]).length + '</b></button>'; }).join('') + '</div></div><ul class="so-ho" id="dshs"></ul>';
  const khongDau = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  const ve = function () {
    document.querySelectorAll('[data-loc]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.loc === nhoLoc.loc); });
    const c = khongDau(nhoLoc.chu), l = d.filter(LOC[nhoLoc.loc][1]).filter(function (h) { return !c || khongDau([h.ten, h.chu_dau_tu, h.dossier_id].join(' ')).indexOf(c) >= 0; });
    $('dshs').innerHTML = l.map(function (h) {
      const c = h.tong - h.xong, x = h.xuat && h.xuat.trang_thai, p = h.phan_cong, m = E(h.dossier_id);
      return '<li><a href="#/ho-so/' + encodeURIComponent(h.dossier_id) + '"><div><strong>' + E(h.ten || h.dossier_id) + '</strong><p class="mo">' + E([h.chu_dau_tu, h.nhom ? (/nhóm/i.test(h.nhom) ? h.nhom : 'Nhóm ' + h.nhom) : '', 'mã ' + h.dossier_id].filter(Boolean).join(', ')) + '</p>' + (h.so.cdt_total ? '<p class="mo">Đề nghị <span class="so">' + F(h.so.cdt_total) + '</span>, sau thẩm tra <span class="so">' + F(h.so.verified_total) + '</span> đồng</p>' : '') + (h.cuoi ? '<p class="mo">' + E(h.cuoi.ai) + ' quyết lần cuối ' + GIO(h.cuoi.luc) + '</p>' : '') + '</div><div><p class="conl">' + (c ? 'Còn ' + c + ' trong ' + h.tong + ' phát hiện' : 'Đã quyết hết ' + h.tong + ' phát hiện') + '</p><div class="thanh"><i style="width:' + (h.tong ? h.xong / h.tong * 100 : 0) + '%"></i></div><p class="mo" style="margin-top:6px">' + [h.cao ? h.cao + ' phát hiện mức cao' : '', h.cho_ghi ? h.cho_ghi + ' dòng chờ ghi vào hệ thống' : x === 'xong' ? 'Đã xuất phụ lục' : x === 'dang_xuat' ? 'Đang xuất phụ lục' : ''].filter(Boolean).join(', ') + '</p>' + (x === 'loi' ? '<p class="loi">Xuất phụ lục bị lỗi</p>' : '') + '</div></a><div class="pc"><span>' + (p && p.ho_ten ? 'Phụ trách: ' + E(p.ho_ten) : 'Chưa giao người phụ trách') + (p && p.han ? ', <span class="' + (tre(h) ? 'loi' : '') + '">hạn ' + NGAY(p.han) + (tre(h) ? ', đã quá hạn' : '') + '</span>' : '') + '</span>' + (xem || (TTQT.toi.vai !== 'quan_tri' && p && p.ten && p.ten !== TTQT.toi.ten) ? '' : '<button class="link" data-pc="' + m + '">' + (TTQT.toi.vai === 'quan_tri' ? 'Phân công' : p && p.ten ? 'Đổi hạn, trả lại' : 'Nhận hồ sơ') + '</button>') + '</div></li>';
    }).join('') || '<li><p class="cho">Không có hồ sơ nào khớp.</p></li>';
  };
  ve(); $('tim').oninput = function () { nhoLoc.chu = this.value; ve(); };
  $('nd').onclick = function (e) { const b = e.target.closest('[data-loc]'); if (b) { nhoLoc.loc = b.dataset.loc; ve(); } if (e.target.dataset.pc) hopPhanCong(d.find(function (h) { return h.dossier_id === e.target.dataset.pc; })); };
  $('csv').hidden = false; $('csv').onclick = function () {
    const o = function (v) { const t = String(v === null || v === undefined ? '' : v); return /^[=+\-@\t]/.test(t) && isNaN(Number(t)) ? '"\'' + t.replace(/"/g, '""') + '"' : /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const r = [['Mã hồ sơ', 'Tên dự án', 'Chủ đầu tư', 'Nhóm', 'Phụ trách', 'Hạn', 'Tổng phát hiện', 'Đã quyết', 'Mức cao chưa quyết', 'Đề nghị quyết toán', 'Sau thẩm tra', 'Chênh lệch', 'Xuất phụ lục']].concat(d.map(function (h) { const p = h.phan_cong || {}, a = h.so.cdt_total, b = h.so.verified_total; return [h.dossier_id, h.ten, h.chu_dau_tu, h.nhom, p.ho_ten, NGAY(p.han), h.tong, h.xong, h.cao, a, b, a && b ? b - a : '', h.xuat ? h.xuat.trang_thai : '']; }));
    taiVe(new Blob(['\ufeff' + r.map(function (x) { return x.map(o).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'Tong_hop_ho_so_' + nay + '.csv');
  };
};
const taiVe = function (b, ten) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = ten; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 10000); };
async function hopPhanCong(h) {
  let n; try { n = (await api('ho-so/nguoi')).nguoi; } catch (e) { return tin(e.message); }
  const p = h.phan_cong || {}, d = $('hop');
  d.innerHTML = '<h2>Người phụ trách</h2><p class="mo">' + E(h.ten || h.dossier_id) + '</p><form id="fpc" style="display:grid;gap:14px;margin-top:14px"><label class="o">Giao cho<select name="ten"><option value="">Chưa giao</option>' + n.map(function (u) { return '<option value="' + E(u.ten) + '"' + (u.ten === (p.ten || (TTQT.toi.vai === 'quan_tri' ? '' : TTQT.toi.ten)) ? ' selected' : '') + '>' + E(u.ho_ten) + '</option>'; }).join('') + '</select></label><label class="o">Hạn xong (có thể để trống)<input type="date" name="han" value="' + E(p.han || '') + '"></label><p class="loi" role="alert"></p><div class="di"><button type="button" class="nut" data-dong>Không đổi</button><button class="chinh">Lưu</button></div></form>';
  d.onclick = function (e) { if (e.target.dataset.dong !== undefined) d.close(); }; d.showModal();
  nopForm($('fpc'), async function (v) { await api('ho-so/phan-cong', { id: h.dossier_id, ten: v.ten, han: v.han }); d.close(); TTQT.man['ho-so'](); });
}

async function dieuHuong() {
  if (!TTQT.toi) return veVao('dang_nhap');
  if (TTQT.roi) { TTQT.roi(); TTQT.roi = null; } $('hop').close();
  const p = location.hash.replace(/^#\/?/, '').split('/'), m = p[0] || 'ho-so';
  if (m === 'ho-so' && p[1]) return TTQT.moBan(decodeURIComponent(p.slice(1).join('/')));
  scrollTo(0, 0); return (TTQT.man[m] || TTQT.man['ho-so'])();
}
addEventListener('hashchange', dieuHuong);
addEventListener('DOMContentLoaded', async function () {
  try { const r = await api('toi'); TTQT.toi = r.nguoi; if (r.chua_cai) return veVao('cai_dat'); dieuHuong(); }
  catch (e) { $('trang').innerHTML = '<p class="cho">' + E(e.message) + '</p>'; }
});
