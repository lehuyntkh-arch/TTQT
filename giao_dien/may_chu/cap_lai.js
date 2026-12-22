// Quên mật khẩu quản trị: bộ cài gọi file này khi máy chủ đang dừng. Cấp mã mời mới cho một tài khoản, in ra màn hình.
const taoKho = require('./kho'), taoTK = require('./tai_khoan');
const kho = taoKho(process.env.TTQT_DU_LIEU || '/du_lieu'), tk = taoTK(kho), ten = String(process.argv[2] || '').trim().toLowerCase();
const ds = tk.danhSach(), u = ds.find(function (x) { return x.ten === ten; });
if (!u) { console.log('Không có tài khoản "' + ten + '". Đang có: ' + ds.map(function (x) { return x.ten; }).join(', ')); process.exit(1); }
const r = tk.capLaiTaiMay(ten); kho.nhatKy({ viec: 'sua_nguoi', ai: 'Người giữ máy chủ', ten: '', sang: ten + ', cấp lại mã mời tại máy' });
console.log('Tên đăng nhập: ' + ten + '\nMã mời: ' + r + '\nMở trang, chọn "Tôi có mã mời" để đặt mật khẩu mới.');
