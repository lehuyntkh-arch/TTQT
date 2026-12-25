// Kiểm một bản vừa cài (GitHub Actions gọi; chạy tay trên máy vừa cài mà CHƯA tạo quản trị cũng được). Tạo tài khoản "quantri".
const fs = require('fs'), path = require('path');
const env = {}; fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n').forEach(function (l) { const m = /^(\w+)=(.*)$/.exec(l); if (m) env[m[1]] = m[2]; });
const G = 'http://127.0.0.1:' + env.TTQT_CONG, sau = process.argv[2] === 'sau', tronBo = /tron-bo/.test(env.COMPOSE_PROFILES);
const dung = function (ten, ok, them) { console.log((ok ? 'OK   ' : 'LỖI  ') + ten + (ok ? '' : ': ' + JSON.stringify(them).slice(0, 400))); if (!ok) process.exit(1); };
const goi = async function (p, than, ck) { const r = await fetch(G + p, { method: than ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-ttqt': '1', cookie: ck || '' }, body: than ? JSON.stringify(than) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { ma: r.status, j: j, ck: (r.headers.get('set-cookie') || '').split(';')[0] }; };
(async function () {
  if (sau) { const r = await goi('/api/toi'); dung('Sau cập nhật, sao lưu: dữ liệu tài khoản còn nguyên', r.j.nguoi === null && r.j.chua_cai === false, r); return; }
  if (process.argv[2] === 'wfw') { // hỏi thẳng n8n: bản cập nhật đã vào chưa (n8n 3.7.4 publish qua outbox bất đồng bộ)
    let cuoi = null;
    for (let i = 0; i < 60; i++) { try { const q = await fetch('http://127.0.0.1:' + env.TTQT_CONG_N8N + '/webhook/ttqt-giao-dien', { method: 'POST', headers: { 'content-type': 'application/json', 'x-ttqt-khoa': env.TTQT_N8N_KHOA }, body: '{"viec":"thu"}' }); const j = await q.json(); if (j.phien_ban) { cuoi = j; if (String(j.phien_ban) === process.argv[3]) { dung('WF-W trên n8n là phiên bản ' + process.argv[3], true, j); return; } } } catch (e) { /* n8n đang khởi động */ } await new Promise(function (x) { setTimeout(x, 3000); }); }
    dung('WF-W trên n8n là phiên bản ' + process.argv[3], false, cuoi || 'quá lâu'); }
  let r = await goi('/'); dung('Trang mở được', r.ma === 200 && /TTQT|quyết toán/.test(r.j), r);
  for (const f of ['sinh/node.js', 'sinh/vendor.js', 'sinh/chu.css', 'may.js']) dung('Có ' + f, (await goi('/' + f)).ma === 200);
  r = await goi('/api/thuong-hieu'); dung('Có /api/thuong-hieu', r.ma === 200 && /^#[0-9a-fA-F]{6}$/.test(r.j.mau || ''), r);
  r = await goi('/api/cai-dat', { ma: env.TTQT_MA_CAI_DAT, ten: 'quantri', ho_ten: 'Quản Trị', mat_khau: 'mot cau thu dai' }); dung('Tạo quản trị bằng mã cài đặt', r.ma === 200, r); const ck = r.ck;
  if (!tronBo) { r = await goi('/api/ho-so', null, ck); dung('Có hồ sơ mẫu', r.j.ho_so && r.j.ho_so.length === 1, r); return; }
  for (let i = 0; i < 60; i++) { r = await goi('/api/quan-tri/thu', {}, ck); if (r.ma === 200) break; await new Promise(function (x) { setTimeout(x, 3000); }); }
  dung('Giao diện gọi được WF-W trên n8n vừa cài', r.ma === 200, r);
})();
