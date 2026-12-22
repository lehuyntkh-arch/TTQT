// Phần hỏi đáp của bộ cài, chạy trong container node:22-alpine nên giống nhau trên Linux, macOS, Windows.
// Ghi cai_dat/.env (khóa, lựa chọn) và cai_dat/nap/ (workflow nhập vào n8n mới). Chạy lại giữ nguyên lựa chọn cũ; thêm "dat-lai" để chọn lại.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), readline = require('readline');
const D = __dirname, ENV = path.join(D, '.env'), GOC = path.join(D, '..');
const docEnv = function (p) { const o = {}; try { fs.readFileSync(p, 'utf8').split(/\r?\n/).forEach(function (l) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) o[m[1]] = m[2]; }); } catch (e) { if (e.code !== 'ENOENT') throw e; } return o; };
const tuDong = process.env.TTQT_TU_DONG === '1', datLai = process.argv.indexOf('dat-lai') > 0;
const e = docEnv(ENV), moi = !e.TTQT_MA_CAI_DAT;
const rl = tuDong ? null : readline.createInterface({ input: process.stdin, output: process.stdout });
// hàng đợi dòng gõ vào: không mất dòng khi dán nhiều dòng cùng lúc
const dong = [], cho = []; let het = false;
const thoat = function () { console.log('\nĐã dừng, chưa đổi gì.'); process.exit(1); };
if (rl) { rl.on('line', function (l) { cho.length ? cho.shift()(l) : dong.push(l); }); rl.on('close', function () { het = true; if (cho.length) thoat(); }); }
const doc1 = function () { return new Promise(function (r) { if (dong.length) r(dong.shift()); else if (het) thoat(); else cho.push(r); }); };
const hoi = async function (cau, md, ktra) {
  if (tuDong) return md;
  for (;;) { process.stdout.write(cau + (md ? ' [' + md + ']' : '') + ': '); const v = (await doc1()).trim() || md, l = ktra ? ktra(v) : ''; if (!l) return v; console.log('  ' + l); }
};
const chon = async function (cau, ds, md) { console.log('\n' + cau); ds.forEach(function (d, i) { console.log('  ' + (i + 1) + '. ' + d); }); return +(await hoi('Chọn số', String(md), function (v) { return /^\d$/.test(v) && +v >= 1 && +v <= ds.length ? '' : 'Gõ một số từ 1 đến ' + ds.length + '.'; })); };
const mien = function (v) { return /^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(v) ? '' : 'Gõ tên miền dạng ttqt.tenmien.vn, không kèm https://'; };
const cong = function (v) { return /^\d{2,5}$/.test(v) && +v < 65536 ? '' : 'Cổng là một số, ví dụ 8686.'; };

(async function () {
  if (moi || datLai) {
    console.log('\nBỘ CÀI TTQT\nBấm Enter để lấy lựa chọn trong ngoặc vuông.');
    const loai = tuDong ? (process.env.TTQT_TRON_BO === '1' ? 2 : 1) : await chon('Cài gì trên máy này?', ['Chỉ giao diện, nối với n8n đang chạy ở nơi khác', 'Trọn bộ: giao diện và n8n'], /tron-bo/.test(e.COMPOSE_PROFILES || '') ? 2 : 1);
    const mo = tuDong ? 1 : await chon('Người dùng mở trang từ đâu?', ['Trong mạng nội bộ (http, dùng địa chỉ IP của máy)', 'Từ Internet qua Cloudflare Tunnel (https, không cần mở cổng modem)', 'Từ Internet, tên miền trỏ thẳng về máy này (https, cần mở cổng 80 và 443)'], /cloudflare/.test(e.COMPOSE_PROFILES || '') ? 2 : /ten-mien/.test(e.COMPOSE_PROFILES || '') ? 3 : 1);
    const hs = []; if (loai === 2) hs.push('tron-bo');
    e.TTQT_CONG = process.env.TTQT_CONG || await hoi('\nCổng của trang trên máy này', e.TTQT_CONG || '8686', cong);
    if (loai === 2) e.TTQT_CONG_N8N = process.env.TTQT_CONG_N8N || await hoi('Cổng của n8n', e.TTQT_CONG_N8N || '5678', cong);
    e.TTQT_NGHE = mo === 1 ? '0.0.0.0' : '127.0.0.1'; e.TTQT_TIN_PROXY = mo === 2 ? 'cloudflare' : mo === 3 ? 'caddy' : '';
    e.TTQT_TEN_MIEN = ''; e.N8N_TEN_MIEN = ''; e.N8N_DIA_CHI = ''; e.N8N_PROXY_HOPS = mo === 1 ? '0' : '1'; e.N8N_SECURE_COOKIE = mo === 1 ? 'false' : 'true';
    if (mo > 1) {
      e.TTQT_TEN_MIEN = await hoi('Tên miền của trang (ví dụ ttqt.tenmien.vn)', '', mien);
      if (loai === 2) { e.N8N_TEN_MIEN = await hoi('Tên miền của n8n (ví dụ n8n.tenmien.vn)', '', mien); e.N8N_DIA_CHI = 'https://' + e.N8N_TEN_MIEN + '/'; }
    }
    if (mo === 2) {
      hs.push('cloudflare');
      console.log('\nTrên trang Cloudflare Zero Trust, tạo một Tunnel, chép mã token. Thêm Public Hostname:\n  ' + e.TTQT_TEN_MIEN + ' tới http://web:8080' + (loai === 2 ? '\n  ' + e.N8N_TEN_MIEN + ' tới http://n8n:5678' : ''));
      e.CLOUDFLARE_TUNNEL_TOKEN = await hoi('Dán token của Tunnel', e.CLOUDFLARE_TUNNEL_TOKEN ? 'giữ token cũ' : '', function (v) { return v === 'giữ token cũ' || /^[\w=.-]{60,}$/.test(v) ? '' : 'Token là một chuỗi dài bắt đầu bằng ey…'; }).then(function (v) { return v === 'giữ token cũ' ? e.CLOUDFLARE_TUNNEL_TOKEN : v; });
    }
    if (mo === 3) { hs.push('ten-mien'); e.TTQT_CADDYFILE = loai === 2 ? 'Caddyfile.tron_bo' : 'Caddyfile'; }
    e.COMPOSE_PROFILES = hs.join(',');
    if (loai === 2) e.TTQT_N8N = 'http://n8n:5678'; else if (e.TTQT_N8N === 'http://n8n:5678') e.TTQT_N8N = '';
  }
  if (!e.TTQT_MA_CAI_DAT) e.TTQT_MA_CAI_DAT = crypto.randomBytes(8).toString('hex').replace(/(.{4})(?=.)/g, '$1-');
  if (!e.TTQT_N8N_KHOA) e.TTQT_N8N_KHOA = crypto.randomBytes(32).toString('base64url');
  const tam = ENV + '.tam'; fs.writeFileSync(tam, '# Bộ cài TTQT ghi file này. Có khóa: không gửi cho ai, không đưa lên GitHub.\n' + Object.keys(e).map(function (k) { return k + '=' + e[k]; }).join('\n') + '\n', { mode: 0o600 }); fs.renameSync(tam, ENV);
  if (/tron-bo/.test(e.COMPOSE_PROFILES || '')) {
    // workflow cho n8n mới: giữ nguyên ID để các workflow gọi nhau đúng; credential tạo sẵn vỏ rỗng cùng ID, người dùng đăng nhập Google sau
    const N = path.join(D, 'nap'); fs.rmSync(N, { recursive: true, force: true }); fs.mkdirSync(path.join(N, 'workflows'), { recursive: true });
    const bam = crypto.createHash('sha256').update(e.TTQT_N8N_KHOA).digest('hex'), cr = {};
    fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).forEach(function (f) {
      const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8').split('DIEN_KHI_CAI_SHA256_KHOA').join(bam));
      w.nodes.forEach(function (n) { Object.keys(n.credentials || {}).forEach(function (k) { const c = n.credentials[k]; if (c && c.id) cr[c.id] = { id: c.id, name: c.name, type: k, data: {} }; }); });
      w.active = false; delete w.updatedAt;
      // versionId theo nội dung: nhập đè mà thiếu mã mới thì n8n giữ mã cũ và publish lại nội dung cũ, không báo gì
      w.versionId = ''; w.versionId = crypto.createHash('sha256').update(JSON.stringify(w)).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-4$3-8$4-$5'); fs.writeFileSync(path.join(N, 'workflows', f), JSON.stringify(w));
    });
    fs.writeFileSync(path.join(N, 'credentials.json'), JSON.stringify(Object.values(cr)));
  }
  if (rl) { cho.length = 0; rl.close(); }
})();
