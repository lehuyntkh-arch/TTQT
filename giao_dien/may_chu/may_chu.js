// Máy chủ giao diện TTQT: phục vụ trang, đăng nhập, chuyển lệnh sang n8n. Chỉ dùng thư viện có sẵn của Node 22.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const taoKho = require('./kho'), taoTK = require('./tai_khoan'), taoHS = require('./ho_so');
const { loi } = taoTK;

function tao(mt, tc) {
  tc = tc || {};
  const APP = tc.app || path.join(__dirname, '..');
  const WEB = tc.web || path.join(APP, 'web');
  const kho = taoKho(mt.TTQT_DU_LIEU || path.join(APP, 'du_lieu')), tk = taoTK(kho, tc.gio), hs = taoHS(kho, mt, APP);
  const BAN = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).version;
  // hỏi GitHub mỗi ngày một lần xem có bản mới (chỉ tải một file công khai, không gửi gì đi); tắt: TTQT_KIEM_BAN_MOI=0
  let banMoi = { luc: 0, ban: '' };
  const moiHon = function (a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  const timBanMoi = async function () {
    if (mt.TTQT_KIEM_BAN_MOI === '0') return ''; if (Date.now() - banMoi.luc < 86400000) return banMoi.ban; let b = '';
    try { const r = await fetch('https://raw.githubusercontent.com/lehuyntkh-arch/TTQT/main/giao_dien/package.json', { signal: AbortSignal.timeout(6000) }); const v = String((await r.json()).version || ''); if (/^\d+\.\d+\.\d+$/.test(v) && moiHon(v, BAN)) b = v; } catch (e) { /* máy không ra Internet: bỏ qua, ngày sau hỏi lại */ }
    banMoi = { luc: Date.now(), ban: b }; return b;
  };
  const TIN_PROXY = mt.TTQT_TIN_PROXY || ''; // 'cloudflare' hoặc 'caddy': trang nằm sau proxy do bộ cài dựng, tin tiêu đề của đúng proxy đó
  const LOAI = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  const AN_TOAN = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'content-security-policy': "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" };
  const tra = function (rq, rs, ma, v, dau) {
    let b = Buffer.isBuffer(v) ? v : Buffer.from(typeof v === 'string' ? v : JSON.stringify(v));
    const h = Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, AN_TOAN, dau);
    if (b.length > 1400 && /gzip/.test(rq.headers['accept-encoding'] || '') && !/woff2|png/.test(h['content-type'])) { b = zlib.gzipSync(b); h['content-encoding'] = 'gzip'; h.vary = 'accept-encoding'; }
    h['content-length'] = b.length; rs.writeHead(ma, h); rs.end(rq.method === 'HEAD' ? undefined : b);
  };
  const docThan = function (rq) {
    return new Promise(function (r, l) { let n = 0; const m = []; rq.on('data', function (d) { n += d.length; if (n > 5e6) { l(loi(413, 'Dữ liệu gửi lên quá lớn.')); rq.destroy(); } else m.push(d); }); rq.on('end', function () { try { const o = JSON.parse(Buffer.concat(m).toString('utf8') || '{}'); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; r(o); } catch (e) { l(loi(400, 'Dữ liệu gửi lên không đọc được.')); } }); rq.on('error', l); });
  };
  const cookie = function (rq) { const m = /(?:^|;\s*)ttqt=([\w-]{20,80})(?:;|$)/.exec(rq.headers.cookie || ''); return m ? m[1] : ''; };
  const https = function (rq) { return !!TIN_PROXY && /^https/.test(rq.headers['x-forwarded-proto'] || ''); };
  const ipCua = function (rq) { const f = TIN_PROXY === 'cloudflare' ? rq.headers['cf-connecting-ip'] : TIN_PROXY === 'caddy' ? String(rq.headers['x-forwarded-for'] || '').split(',').pop().trim() : ''; if (f) return f; return rq.socket.remoteAddress; };
  const datCK = function (rq, ma) { return { 'set-cookie': 'ttqt=' + ma + '; Path=/; HttpOnly; SameSite=Strict' + (https(rq) ? '; Secure' : '') + (ma ? '' : '; Max-Age=0') }; };
  const toi = function (u) { return { ten: u.ten, ho_ten: u.ho_ten, vai: u.vai, mau: hs.laMau() }; };

  // [quyền tối thiểu, hàm]: 0 không cần đăng nhập, 1 xem, 2 quyết, 3 quản trị
  const thuMucDuLieu = mt.TTQT_DU_LIEU || path.join(APP, 'du_lieu');
  const muc = require('./han_muc')(path.join(thuMucDuLieu, 'han_muc.sqlite'));
  const khoaHoc = require('./khoa_hoc')(path.join(thuMucDuLieu, 'khoa_hoc.sqlite'), tc.gio);
  const API = {
    'GET /api/quan-tri/han-muc': [3, c=>muc.xem(c.q.get('id'))],
    'POST /api/quan-tri/han-muc': [3, c=>{
      const r=muc.dat(c.than);
      kho.nhatKy({viec:'han_muc_gemini',ten:c.u.ten,ai:c.u.ho_ten,...r});
      return r;
    }],
    'GET /api/quan-tri/de-xuat': [3, c => hs.dsDeXuat(c.q.get('trang_thai') || '', c.q.get('moi') === '1')],
    'POST /api/quan-tri/de-xuat/quyet': [3, c => hs.quyetDeXuat(c.u, c.than)],
    'POST /api/quan-tri/de-xuat/pr': [3, c => hs.xuLyPrDeXuat(c.u, c.than)],
    'GET /api/toi': [0, function (c) { return c.u ? { nguoi: toi(c.u) } : { nguoi: null, chua_cai: tk.chuaCo() }; }],
    'GET /api/thuong-hieu': [0, function (c) {
      const mau = /^#[0-9a-fA-F]{6}$/.test(String(mt.TTQT_MAU || '').trim()) ? String(mt.TTQT_MAU).trim() : '#0b4a58';
      const n8n = c.u ? String(mt.N8N_DIA_CHI || hs.cauHinh().n8n || '').replace(/\/+$/, '') : '';
      return {
        ten_so: String(mt.TTQT_TEN_SO || '').trim().slice(0, 120),
        ten_phong: String(mt.TTQT_TEN_PHONG || '').trim().slice(0, 120),
        mau: mau,
        ban: BAN,
        n8n_url: /^https?:\/\//.test(n8n) ? n8n : ''
      };
    }],
    'POST /api/cai-dat': [0, async function (c) { const r = await tk.khoiTao(c.than, mt.TTQT_MA_CAI_DAT, c.ip); kho.nhatKy({ viec: 'cai_dat', ai: r.u.ho_ten, ten: r.u.ten }); c.dau = datCK(c.rq, r.ma); return { nguoi: toi(r.u) }; }],
    'POST /api/dang-nhap': [0, async function (c) { const r = await tk.dangNhap(c.than.ten, c.than.mat_khau, c.ip); kho.nhatKy({ viec: 'dang_nhap', ai: r.u.ho_ten, ten: r.u.ten }); c.dau = datCK(c.rq, r.ma); return { nguoi: toi(r.u) }; }],
    'POST /api/kich-hoat': [0, async function (c) { const r = await tk.kichHoat(c.than.ten, c.than.ma_moi, c.than.mat_khau, c.ip); kho.nhatKy({ viec: 'kich_hoat', ai: r.u.ho_ten, ten: r.u.ten }); c.dau = datCK(c.rq, r.ma); return { nguoi: toi(r.u) }; }],
    'POST /api/dang-xuat': [0, function (c) { tk.dangXuat(c.ma); c.dau = datCK(c.rq, ''); return { ok: 1 }; }],
    'POST /api/doi-mat-khau': [1, async function (c) { await tk.doiMK(c.u, c.than.cu, c.than.moi, c.ma, c.ip); kho.nhatKy({ viec: 'doi_mat_khau', ai: c.u.ho_ten, ten: c.u.ten }); return { ok: 1 }; }],
    'GET /api/ho-so': [1, function (c) { return hs.danhSach(c.q.get('moi') === '1').then(function (d) { return { ho_so: d }; }); }],
    'GET /api/ho-so/doc': [1, async function (c) { const did = c.q.get('id') || ''; const H = await hs.layHoSo(did, c.q.get('moi') === '1'); return { ho_so: H, soan: hs.dangSoan(did) }; }],
    'GET /api/ho-so/soan': [1, function (c) { return hs.dangSoan(c.q.get('id') || ''); }],
    'POST /api/ho-so/quyet': [2, function (c) { return hs.quyet(c.u, String(c.than.id || ''), c.than); }],
    'POST /api/ho-so/ghi': [2, function (c) { return hs.ghi(c.u, String(c.than.id || '')); }],
    'POST /api/ho-so/don-nhap-cu': [2, function (c) { return hs.donNhapCu(c.u, String(c.than.id || '')); }],
    'GET /api/ho-so/nguoi': [2, function (c) { return { nguoi: tk.danhSach().filter(function (u) { return !u.khoa && u.vai !== 'chi_xem' && (c.u.vai === 'quan_tri' || u.ten === c.u.ten); }).map(function (u) { return { ten: u.ten, ho_ten: u.ho_ten }; }) }; }],
    'POST /api/ho-so/phan-cong': [2, function (c) { const n = c.than.ten ? tk.timTen(c.than.ten) : null; if (c.than.ten && !n) throw loi(400, 'Không có người này hoặc tài khoản đang khóa.'); return { phan_cong: hs.phanCong(c.u, String(c.than.id || ''), n, String(c.than.han || '')) }; }],
    'POST /api/ho-so/ghi-chu': [2, function (c) { return hs.ghiChu(c.u, String(c.than.id || ''), c.than.phat_hien, c.than.noi); }],
    'GET /api/quan-tri/tinh-trang': [3, async function () {
      let dia = null; try { const s = fs.statfsSync(kho.goc); dia = { trong: s.bavail * s.bsize, tong: s.blocks * s.bsize }; } catch (e) { /* hệ thống file không cho hỏi */ }
      const k = { ban: BAN, ban_moi: await timBanMoi(), chup: kho.dsChup().pop() || '', dia: dia, nguoi: tk.danhSach().length, n8n: hs.cauHinh().n8n, loi_n8n: '', van_hanh: null };
      try { k.van_hanh = await hs.tinhTrang(); } catch (e) { k.loi_n8n = e.message; } return k;
    }],
    'GET /api/nhat-ky': [1, function (c) { const id = c.q.get('id'); if (!id && c.u.vai !== 'quan_tri') throw loi(403, 'Chỉ quản trị xem được nhật ký chung.'); return { dong: kho.docNhatKy(id ? function (o) { return o.did === id; } : null, 300) }; }],
    'GET /api/quan-tri/nguoi-dung': [3, function () { return { nguoi: tk.danhSach() }; }],
    'POST /api/quan-tri/them': [3, function (c) { const r = tk.them(c.than); kho.nhatKy({ viec: 'them_nguoi', ai: c.u.ho_ten, ten: c.u.ten, sang: r.u.ten }); return r; }],
    'POST /api/quan-tri/sua': [3, function (c) { const r = tk.sua(c.u, c.than.ten, c.than); kho.nhatKy({ viec: 'sua_nguoi', ai: c.u.ho_ten, ten: c.u.ten, sang: r.u.ten + (c.than.cap_lai ? ', cấp lại mã mời' : c.than.vai ? ', vai trò ' + c.than.vai : c.than.khoa ? ', khóa' : ', mở khóa') }); return r; }],
    'GET /api/quan-tri/ket-noi': [3, function () { return { n8n: hs.cauHinh().n8n }; }],
    'POST /api/quan-tri/ket-noi': [3, function (c) { hs.luuKetNoi(c.u, c.than.n8n); return { n8n: hs.cauHinh().n8n }; }],
    'POST /api/quan-tri/thu': [3, function () { return hs.thu(); }],
    'GET /api/quan-tri/wf-w': [3, function (c) { c.dau = { 'content-disposition': 'attachment; filename="WF-W_Giao_Dien.json"' }; return hs.wfw(); }]
  };
  const MUC = { chi_xem: 1, chuyen_vien: 2, quan_tri: 3 };

  const may = http.createServer(async function (rq, rs) {
    let u; try { u = new URL(rq.url, 'http://x'); } catch (e) { return tra(rq, rs, 400, { loi: 'Địa chỉ sai.' }); }
    try {
      if (u.pathname === '/suc-khoe') return tra(rq, rs, 200, { ok: 1 });
      if (u.pathname.indexOf('/api/') === 0) {
        const a = API[rq.method + ' ' + u.pathname]; if (!a) throw loi(404, 'Không có lệnh này.');
        const c = { rq: rq, q: u.searchParams, ma: cookie(rq), ip: ipCua(rq), than: {}, dau: {} };
        c.u = tk.xemPhien(c.ma);
        if (a[0] && !c.u) throw loi(401, 'Phiên đăng nhập đã hết. Đăng nhập lại.');
        if (a[0] > 1 && MUC[c.u.vai] < a[0]) throw loi(403, 'Tài khoản của bạn không có quyền làm việc này.');
        if (rq.method === 'POST') { // chặn trang khác gửi lệnh hộ: tiêu đề riêng và Origin cùng máy chủ
          const o = rq.headers.origin; let cung = true; if (o) { try { cung = new URL(o).host === rq.headers.host; } catch (e) { cung = false; } }
          if (rq.headers['x-ttqt'] !== '1' || !cung) throw loi(403, 'Yêu cầu bị chặn vì không đến từ trang TTQT.');
          c.than = await docThan(rq);
        }
        const v = await a[1](c); return tra(rq, rs, 200, v, c.dau);
      }
      if (rq.method !== 'GET' && rq.method !== 'HEAD') throw loi(405, 'Không hỗ trợ.');
      let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
      const f = path.join(WEB, path.normalize(p));
      if (f.indexOf(WEB + path.sep) !== 0 || !LOAI[path.extname(f)]) throw loi(404, 'Không có trang này.');
      let st; try { st = fs.statSync(f); } catch (e) { throw loi(404, 'Không có trang này.'); }
      const et = '"' + st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36) + '"', d = { 'content-type': LOAI[path.extname(f)], 'cache-control': 'no-cache', etag: et };
      if (rq.headers['if-none-match'] === et) { rs.writeHead(304, Object.assign({}, AN_TOAN, d)); return rs.end(); }
      tra(rq, rs, 200, fs.readFileSync(f), d);
    } catch (e) {
      const ma = e.ma || (e instanceof URIError ? 400 : 500); if (ma === 500) console.error(new Date().toISOString(), rq.method, u.pathname, e);
      if (!rs.headersSent) tra(rq, rs, ma, Object.assign({ loi: ma === 500 ? 'Máy chủ gặp lỗi. Xem nhật ký container ttqt-web.' : e.message }, e.khoa_ghi ? { khoa_ghi: e.khoa_ghi } : null, e.khong_khop ? { khong_khop: e.khong_khop } : null));
    }
  });
  // Chỉ bật trong mạng Compose riêng. Không xuất cổng nội bộ qua proxy.
  let noiBo = null;
  if (mt.TTQT_NOI_BO === '1') {
    const crypto = require('crypto');
    const kiemKhoaNoiBo = (rq) => {
      const kyVong = String(mt.TTQT_HOC_LOCK_SECRET || hs.cauHinh().khoa_n8n || '').trim();
      const gui = String(rq.headers['x-ttqt-khoa-noi-bo'] || '').trim();
      if (!kyVong || !gui) return false;
      const a = Buffer.from(kyVong), b = Buffer.from(gui);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    };
    noiBo = http.createServer(async (rq, rs) => {
      if (rq.method !== 'POST' || rq.headers.origin || !/^application\/json/.test(rq.headers['content-type'] || '')) return tra(rq, rs, 403, {});
      try {
        const b = await docThan(rq);
        if (rq.url === '/cap') return tra(rq, rs, 200, muc.cap(b));
        if (rq.url === '/dong' && b.execution && typeof b.ref === 'string') {
          if (b.ref.trim()) return tra(rq, rs, 200, { giu_lan: true });
          return tra(rq, rs, 200, { lan: muc.dong(b.did, b.lan, b.execution).lan });
        }
        if (rq.url === '/lan') return tra(rq, rs, 200, { lan: muc.xem(b.did).lan });
        if (rq.url === '/hoc/claim' || rq.url === '/hoc/gia-han' || rq.url === '/hoc/xong') {
          if (!kiemKhoaNoiBo(rq)) return tra(rq, rs, 401, { claimed: false, loi: 'sai_khoa_noi_bo' });
          if (rq.url === '/hoc/claim') return tra(rq, rs, 200, khoaHoc.claim(b));
          if (rq.url === '/hoc/gia-han') return tra(rq, rs, 200, khoaHoc.giaHan(b));
          if (rq.url === '/hoc/xong') return tra(rq, rs, 200, khoaHoc.xong(b));
        }
        return tra(rq, rs, 404, {});
      } catch (e) { return tra(rq, rs, e.ma || 500, { paid: false, claimed: false, loi: e.message || 'loi_noi_bo' }); }
    });
    const congNoiBo = tc.congNoiBo !== undefined ? tc.congNoiBo : (mt.TTQT_CONG_NOI_BO !== undefined ? Number(mt.TTQT_CONG_NOI_BO) : 8091);
    may.once('listening', () => noiBo.listen(congNoiBo));
    may.on('close', () => noiBo.close());
  }
  may.on('close', () => { muc.close(); khoaHoc.close(); });
  may.requestTimeout = 120000;
  const chup = function () { try { kho.chup(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)); } catch (e) { console.error('Không chụp được bản lưu hằng ngày:', e.message); } };
  chup(); const nhip = setInterval(chup, 3600000); nhip.unref(); may.on('close', function () { clearInterval(nhip); });
  return { may: may, noiBo: noiBo, kho: kho, tk: tk, hs: hs, khoaHoc: khoaHoc };
}
module.exports = tao;
if (require.main === module) {
  const cong = +process.env.PORT || 8080, r = tao(process.env);
  r.may.listen(cong, function () { console.log('Giao diện TTQT chạy ở cổng ' + cong + (r.hs.laMau() ? ' (chưa nối n8n, dùng hồ sơ mẫu)' : ', n8n ' + r.hs.cauHinh().n8n)); });
  ['SIGTERM', 'SIGINT'].forEach(function (s) { process.on(s, function () { r.may.close(function () { process.exit(0); }); setTimeout(function () { process.exit(0); }, 3000).unref(); }); });
}
