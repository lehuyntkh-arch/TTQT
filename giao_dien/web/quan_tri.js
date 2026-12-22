'use strict';
// Màn quản trị: người dùng, kết nối n8n; màn tài khoản cá nhân
const hopTin = function (h) { const d = $('hop'); d.innerHTML = h; d.showModal(); d.onclick = function (e) { if (e.target.dataset.dong !== undefined) d.close(); }; return d; };
const chep = async function (t) { try { await navigator.clipboard.writeText(t); tin('Đã chép.'); } catch (e) { tin('Trình duyệt chặn chép tự động. Giữ vào mã để chép.'); } };
function hopMaMoi(r) {
  const t = 'Trang thẩm tra quyết toán: ' + location.origin + '\nTên đăng nhập: ' + r.u.ten + '\nMã mời: ' + r.ma_moi + '\nChọn "Tôi có mã mời" để tự đặt mật khẩu. Mã dùng một lần, hết hạn sau 72 giờ.';
  hopTin('<h2>Mã mời cho ' + E(r.u.ho_ten) + '</h2><p>Gửi mã này cho đúng người đó để tự đặt mật khẩu. Mã chỉ hiện một lần.</p><div class="ma">' + E(r.ma_moi) + '</div><div class="di"><button class="nut" data-dong>Đóng</button><button class="chinh" id="cm">Chép lời nhắn</button></div>');
  $('cm').onclick = function () { chep(t); };
}
TTQT.man['nguoi-dung'] = async function () {
  if (TTQT.toi.vai !== 'quan_tri') return TTQT.man['ho-so'](); document.title = 'Người dùng, Thẩm tra quyết toán';
  khung('nguoi-dung', '<h1>Người dùng</h1><p class="mo">Mỗi người một tài khoản và tự đặt mật khẩu. Bạn không thấy mật khẩu của ai.</p><section class="to"><h2>Thêm người</h2><form id="fthem"><div class="luoi">' + O('Họ tên', 'ho_ten', 'maxlength="60" autocomplete="off"') + O('Tên đăng nhập, không dấu', 'ten', 'maxlength="31" autocomplete="off" autocapitalize="none" spellcheck="false"') + '<label class="o">Vai trò<select name="vai"><option value="chuyen_vien">Chuyên viên, được quyết</option><option value="chi_xem">Chỉ xem</option><option value="quan_tri">Quản trị</option></select></label><button class="chinh">Tạo mã mời</button></div><p class="loi" role="alert"></p></form></section><section class="to"><h2>Danh sách</h2><ul class="nguoi" id="ds"></ul></section>');
  const ve = async function () {
    const n = (await api('quan-tri/nguoi-dung')).nguoi; if (!$('ds')) return;
    $('ds').innerHTML = n.map(function (u) {
      const minh = u.ten === TTQT.toi.ten;
      return '<li><div><b>' + E(u.ho_ten) + '</b>' + (minh ? ' (bạn)' : '') + '<p class="mo">' + E(u.ten) + ', ' + (u.khoa ? 'đang khóa' : u.cho_kich_hoat ? (u.han_moi && u.han_moi < Date.now() ? 'mã mời đã hết hạn' : 'chờ đặt mật khẩu') : u.lan_cuoi ? 'vào lần cuối ' + GIO(u.lan_cuoi) : 'chưa vào') + '</p></div><select data-vai="' + E(u.ten) + '" aria-label="Vai trò của ' + E(u.ho_ten) + '"' + (minh ? ' disabled' : '') + '>' + Object.keys(VAI).map(function (v) { return '<option value="' + v + '"' + (v === u.vai ? ' selected' : '') + '>' + VAI[v] + '</option>'; }).join('') + '</select><div class="nn">' + (minh ? '' : '<button class="nut" data-cap="' + E(u.ten) + '">Cấp lại mã mời</button><button class="nut" data-khoa="' + E(u.ten) + '" data-gt="' + (u.khoa ? 0 : 1) + '">' + (u.khoa ? 'Mở khóa' : 'Khóa') + '</button>') + '</div></li>';
    }).join('');
  };
  const lam = async function (o) { try { const r = await api('quan-tri/sua', o); if (r.ma_moi) hopMaMoi(r); else tin('Đã lưu.'); } catch (e) { tin(e.message); } ve(); };
  nopForm($('fthem'), async function (d) { const r = await api('quan-tri/them', d); $('fthem').reset(); hopMaMoi(r); ve(); });
  $('ds').onchange = function (e) { if (e.target.dataset.vai) lam({ ten: e.target.dataset.vai, vai: e.target.value }); };
  $('ds').onclick = function (e) {
    const t = e.target.dataset;
    if (t.khoa) lam({ ten: t.khoa, khoa: t.gt === '1' });
    if (t.cap) { hopTin('<h2>Cấp lại mã mời?</h2><p>Mật khẩu hiện tại của người này sẽ mất hiệu lực và họ bị đăng xuất khỏi mọi máy.</p><div class="di"><button class="nut" data-dong>Không</button><button class="chinh" id="dy">Cấp lại mã mời</button></div>'); $('dy').onclick = function () { $('hop').close(); lam({ ten: t.cap, cap_lai: true }); }; }
  };
  ve().catch(function (e) { tin(e.message); });
};
TTQT.man['ket-noi'] = function () { return TTQT.man['he-thong'](); };
TTQT.man['he-thong'] = async function () {
  if (TTQT.toi.vai !== 'quan_tri') return TTQT.man['ho-so'](); document.title = 'Hệ thống, Thẩm tra quyết toán';
  const c = await api('quan-tri/ket-noi').catch(function (e) { tin(e.message); return { n8n: '' }; });
  khung('he-thong', '<h1>Hệ thống</h1><section class="to"><h2>Tình trạng</h2><div id="tt"><p class="mo">Đang kiểm…</p></div></section><section class="to"><h2>Kết nối n8n</h2><p class="mo">Giao diện đọc và ghi bảng TTQT_BoNho qua một workflow n8n tên WF-W_Giao_Dien. Khóa Google vẫn nằm trong n8n.</p><ol class="buoc"><li><div><b>Tải workflow có sẵn khóa của máy này</b><p class="mo">Mỗi máy chủ giao diện có khóa riêng, nên dùng đúng file tải ở đây.</p></div><div><a class="nut" style="display:inline-block;padding:10px 16px;border-radius:8px;color:inherit;text-decoration:none" href="/api/quan-tri/wf-w" download="WF-W_Giao_Dien.json">Tải WF-W_Giao_Dien.json</a></div></li><li><div><b>Nhập vào n8n rồi publish</b><p class="mo">Trên n8n: tạo workflow trống, bấm dấu ba chấm, chọn Import from File. Kiểm các node Google đã có GSheets_TTQT và GDrive_TTQT, rồi bấm Publish.</p></div></li><li><div><b>Ghi địa chỉ n8n</b></div><form id="fn"><div class="luoi" style="margin:0"><label class="o">Địa chỉ<input name="n8n" type="url" inputmode="url" placeholder="https://n8n.tenmien.vn" value="' + E(c.n8n) + '"></label><button class="chinh">Lưu và kiểm tra</button></div><p class="loi" role="alert"></p></form></li></ol><p class="mo" style="margin-top:18px">Để trống địa chỉ thì trang quay về hồ sơ mẫu.</p></section>');
  tinhTrang();
  nopForm($('fn'), async function (d) {
    const r = await api('quan-tri/ket-noi', d); $('fn').n8n.value = r.n8n; TTQT.toi.mau = !r.n8n; const m = document.querySelector('.mau'); if (r.n8n && m) m.outerHTML = '<div></div>';
    if (!r.n8n) return tin('Đã quay về hồ sơ mẫu.');
    await api('quan-tri/thu', {}); tinhTrang(); tin('Kết nối tốt. Mở mục Hồ sơ để bắt đầu.');
  });
};
async function tinhTrang() {
  let k; try { k = await api('quan-tri/tinh-trang'); } catch (e) { if ($('tt')) $('tt').innerHTML = '<p class="loi">' + E(e.message) + '</p>'; return; }
  if (!$('tt')) return; const GB = function (b) { return (b / 1073741824).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' GB'; }, v = k.van_hanh, it = k.dia && k.dia.trong < 2147483648;
  const D = [['Phiên bản', E(k.ban) + (k.ban_moi ? ', <b>có bản ' + E(k.ban_moi) + '</b>. Chạy lại lệnh cài để cập nhật' : ''), 1], ['n8n', !k.n8n ? 'Chưa nối, đang dùng hồ sơ mẫu' : k.loi_n8n ? E(k.loi_n8n) : 'Đang nối tốt', !k.loi_n8n], ['Lỗi vận hành đang mở', v ? v.so_loi_mo + '' : 'Chưa có dữ liệu', !v || !v.so_loi_mo], ['Bản lưu hằng ngày', k.chup ? 'Mới nhất ' + NGAY(k.chup) : 'Chưa có', !!k.chup], ['Ổ đĩa', k.dia ? 'Còn trống ' + GB(k.dia.trong) + ' trong ' + GB(k.dia.tong) : 'Không đọc được', !it], ['Người dùng', k.nguoi + '', 1]];
  $('tt').innerHTML = '<dl class="tinhtrang">' + D.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd class="' + (x[2] ? '' : 'loi') + '">' + x[1] + '</dd></div>'; }).join('') + '</dl>' + (v && v.ds_loi.length ? '<details><summary>Xem ' + v.ds_loi.length + ' lỗi mới nhất</summary><ul class="con">' + v.ds_loi.map(function (l) { return '<li><b>' + E([l.workflow, l.node].filter(Boolean).join(', ')) + '</b>, ' + l.so_lan + ' lần' + (l.dossier_id && l.dossier_id !== 'CHUNG' ? ', hồ sơ ' + E(l.dossier_id) : '') + '<p class="mo">' + E(l.thong_diep) + '</p></li>'; }).join('') + '</ul></details>' : '');
}
TTQT.man['tai-khoan'] = function () {
  document.title = 'Tài khoản, Thẩm tra quyết toán'; const MK = 'type="password" minlength="10" maxlength="200" autocomplete="new-password"';
  khung('tai-khoan', '<h1>Tài khoản</h1><section class="to" style="max-width:480px"><h2>Đổi mật khẩu</h2><form id="fmk" style="display:grid;gap:14px;margin-top:12px"><input type="text" name="u" autocomplete="username" value="' + E(TTQT.toi.ten) + '" hidden>' + O('Mật khẩu hiện tại', 'cu', 'type="password" autocomplete="current-password"') + O('Mật khẩu mới, ít nhất 10 ký tự', 'moi', MK) + O('Nhập lại mật khẩu mới', 'lai', MK) + '<button class="chinh">Đổi mật khẩu</button><p class="loi" role="alert"></p></form></section><section class="to" style="max-width:480px"><h2>Hiển thị</h2><label class="o" style="margin-top:12px">Nền trang<select id="nen"><option value="">Theo máy</option><option value="light">Sáng</option><option value="dark">Tối</option></select></label></section><p style="margin-top:22px"><button class="nut" id="ra">Đăng xuất</button></p>');
  nopForm($('fmk'), async function (d) { if (d.moi !== d.lai) throw new Error('Hai lần nhập mật khẩu mới chưa giống nhau.'); await api('doi-mat-khau', { cu: d.cu, moi: d.moi }); $('fmk').reset(); tin('Đã đổi mật khẩu. Các máy khác bị đăng xuất.'); });
  $('ra').onclick = async function () { try { await api('dang-xuat', {}); } catch (e) { /* vẫn về trang đăng nhập */ } TTQT.toi = null; location.hash = ''; veVao('dang_nhap'); };
  $('nen').value = document.documentElement.dataset.theme || ''; $('nen').onchange = function () { try { localStorage.setItem('ttqt-nen', this.value); } catch (e) { /* bộ nhớ trình duyệt bị chặn */ } datNen(this.value); };
};
const datNen = function (v) { if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme; };
try { datNen(localStorage.getItem('ttqt-nen') || ''); } catch (e) { /* bộ nhớ trình duyệt bị chặn */ }
