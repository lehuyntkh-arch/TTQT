// Bộ thử bộ cài (cai_dat/), không cần Docker: phần hỏi đáp ghi .env đúng cho từng lựa chọn, workflow nạp cho n8n mới, cai.sh và cai.ps1 làm cùng các bước.
// Cài thật bằng Docker: .github/workflows/thu_cai_dat.yml
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { GOC } = require('../scripts/chung');
let loi = 0; const xem = function (ten, dung, them) { if (dung) console.log('OK   ' + ten); else { loi++; console.log('LỖI  ' + ten + (them === undefined ? '' : ': ' + JSON.stringify(them).slice(0, 400))); } };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-cai-')); fs.mkdirSync(path.join(T, 'cai_dat'));
fs.copyFileSync(path.join(GOC, 'cai_dat', 'cai.js'), path.join(T, 'cai_dat', 'cai.js')); fs.cpSync(path.join(GOC, 'workflows'), path.join(T, 'workflows'), { recursive: true });
const ENV = path.join(T, 'cai_dat', '.env'), env = function () { const o = {}; fs.readFileSync(ENV, 'utf8').split('\n').forEach(function (l) { const m = /^(\w+)=(.*)$/.exec(l); if (m) o[m[1]] = m[2]; }); return o; };
const chay = function (vao, bien, them) { const e = Object.assign({}, process.env, { TTQT_TU_DONG: '', TTQT_TRON_BO: '', TTQT_CONG: '', TTQT_CONG_N8N: '' }, bien); return cp.spawnSync(process.execPath, [path.join(T, 'cai_dat', 'cai.js')].concat(them || []), { input: vao, env: e, encoding: 'utf8' }); };
let r = chay('\n\n\n', { TTQT_TEN_SO: 'Sở Tài chính', TTQT_TEN_PHONG: 'Phòng Đầu tư', TTQT_MAU: '#1e3a5f' }); let e = env();
xem('Bấm Enter hết: chỉ giao diện, mạng nội bộ, ghi biến thương hiệu', r.status === 0 && e.COMPOSE_PROFILES === '' && e.TTQT_NGHE === '0.0.0.0' && e.TTQT_CONG === '8686' && /^[0-9a-f]{4}(-[0-9a-f]{4}){3}$/.test(e.TTQT_MA_CAI_DAT) && e.TTQT_N8N_KHOA.length > 40 && e.TTQT_TEN_SO === 'Sở Tài chính' && e.TTQT_TEN_PHONG === 'Phòng Đầu tư' && e.TTQT_MAU === '#1e3a5f', [r.stdout, r.stderr]);
const ma = e.TTQT_MA_CAI_DAT, khoa = e.TTQT_N8N_KHOA; r = chay('', { TTQT_TEN_SO: '', TTQT_TEN_PHONG: '', TTQT_MAU: '' }); e = env();
xem('Chạy lại để cập nhật: không hỏi, giữ mã, khóa và thương hiệu', r.status === 0 && !/Chọn số/.test(r.stdout) && e.TTQT_MA_CAI_DAT === ma && e.TTQT_N8N_KHOA === khoa && e.TTQT_TEN_SO === 'Sở Tài chính' && e.TTQT_TEN_PHONG === 'Phòng Đầu tư' && e.TTQT_MAU === '#1e3a5f');
const token = 'eyJ' + 'a'.repeat(80); r = chay('2\n9\n2\n\n\nsai mien\nttqt.abc.vn\nn8n.abc.vn\n' + token + '\n', {}, ['dat-lai']); e = env();
xem('Trọn bộ qua Cloudflare: gõ sai thì hỏi lại, chỉ nghe trong máy', r.status === 0 && e.COMPOSE_PROFILES === 'tron-bo,cloudflare' && e.TTQT_NGHE === '127.0.0.1' && e.TTQT_TIN_PROXY === 'cloudflare' && e.N8N_DIA_CHI === 'https://n8n.abc.vn/' && e.CLOUDFLARE_TUNNEL_TOKEN === token && e.TTQT_N8N === 'http://n8n:5678' && e.TTQT_N8N_KHOA === khoa, [r.stdout.slice(-400), e]);
const N = path.join(T, 'cai_dat', 'nap'), wf = fs.readdirSync(path.join(N, 'workflows')), cr = JSON.parse(fs.readFileSync(path.join(N, 'credentials.json'), 'utf8')), w = fs.readFileSync(path.join(N, 'workflows', 'WF-W_Giao_Dien.json'), 'utf8');
xem('Workflow nạp đủ, đều tắt, WF-W có bản băm khóa', wf.length === fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).length && wf.every(function (f) { return JSON.parse(fs.readFileSync(path.join(N, 'workflows', f), 'utf8')).active === false; }) && w.indexOf('DIEN_KHI_CAI') < 0 && w.indexOf(khoa) < 0);
xem('Vỏ credential đúng tên kho, gồm vỏ Header Auth GitHub và cổng khóa', cr.map(function (c) { return c.name; }).sort().join() === 'GDrive_TTQT,GSheets_TTQT,Gemini_TTQT,Gemini_TTQT_Free,GitHub_TTQT_PR,TTQT_HOC_LOCK' && cr.every(function (c) { return !Object.keys(c.data).length; }), cr);
const wfw = JSON.parse(w);
const ghHeader = cr.find(function (c) { return c.name === 'GitHub_TTQT_PR'; });
const ghNodes = wfw.nodes.filter(function (n) { return n.credentials && n.credentials.httpHeaderAuth; });
xem('Ba node GitHub trỏ đúng vỏ credential được nhập trên bộ cài trọn bộ',
  ghHeader && ghHeader.type === 'httpHeaderAuth' && ghNodes.length === 3 &&
  ghNodes.every(function (n) { return n.credentials.httpHeaderAuth.id === ghHeader.id; }));
r = chay('1\n3\n\nttqt.abc.vn\n', {}, ['dat-lai']); e = env(); xem('Đổi sang tên miền trực tiếp', e.COMPOSE_PROFILES === 'ten-mien' && e.TTQT_TIN_PROXY === 'caddy' && e.TTQT_CADDYFILE === 'Caddyfile' && e.TTQT_N8N === '', [r.stdout.slice(-300), e]);
const truoc = fs.readFileSync(ENV, 'utf8'); r = chay('2\n', {}, ['dat-lai']); xem('Bỏ ngang thì .env không đổi', r.status === 1 && fs.readFileSync(ENV, 'utf8') === truoc);
if (process.platform !== 'win32') xem('.env chỉ chủ máy đọc được', (fs.statSync(ENV).mode & 0o077) === 0);
fs.rmSync(T, { recursive: true, force: true });
const sh = fs.readFileSync(path.join(GOC, 'cai_dat', 'cai.sh'), 'utf8'), ps = fs.readFileSync(path.join(GOC, 'cai_dat', 'cai.ps1'), 'utf8');
['n8n /khoi_tao_n8n.js', 'import:credentials --input=/nap/credentials.json', 'import:workflow --separate --input=/nap/workflows', 'publish:workflow --id=WFWGiaoDienTTQT1', 'up -d --remove-orphans', 'node:22-alpine node cai_dat/cai.js', 'ttqt_du_lieu:/luu/du_lieu:ro', 'may_chu/cap_lai.js', '.da_nap', 'tag ttqt-web:truoc ttqt-web:tai-cho', 'up -d --no-build web', 'Cập nhật WF-W trong n8n', 'unpublish:workflow --id=WFWGiaoDienTTQT1', 'codeload.github.com'].forEach(function (b) { const c = b.replace('node:22-alpine node cai_dat/cai.js', 'cai_dat/cai.js'); if (sh.indexOf(c) < 0 || ps.indexOf(c) < 0) xem('cai.sh và cai.ps1 cùng có bước "' + b + '"', false); });
xem('cai.sh và cai.ps1 cùng các bước; cai.ps1 có BOM cho Windows PowerShell', ps.charCodeAt(0) === 0xFEFF);
const idB = require('../workflows/WF-B_Quy_Tac_Doi_Chieu.json').id;
for (const script of [sh,ps]) {
  const b=script.indexOf('publish:workflow --id='+idB);
  xem('Máy mới nhập xong mới bật WF-B trước WF-W', b>script.indexOf('import:workflow --separate') && b<script.indexOf('publish:workflow --id=WFWGiaoDienTTQT1'));
}
xem('ID WF-W trong bộ cài khớp workflows/', sh.indexOf(JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', 'WF-W_Giao_Dien.json'), 'utf8')).id) > 0);
console.log(loi ? 'Thử bộ cài: ' + loi + ' LỖI' : 'Thử bộ cài: không lỗi'); process.exit(loi ? 1 : 0);
