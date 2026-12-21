// Gọi REST API n8n cho scripts/day_node.js và scripts/keo_workflow.js (dùng chung, chạy được trên Windows, macOS, Linux).
// Khóa API: KHÔNG ghi vào kho.
//   Máy riêng (Antigravity, Claude Code trên máy): đặt biến môi trường N8N_API_KEY (cách đặt: docs/cai_dat_may_moi.md).
//   Môi trường đám mây Claude Code: proxy tự gắn header X-N8N-API-KEY (Network secrets), không cần biến.
// Địa chỉ n8n: biến N8N_URL (mặc định bên dưới).
const { spawnSync } = require('child_process');

// Có proxy HTTPS (môi trường đám mây) thì fetch của Node chỉ đi qua proxy khi bật NODE_USE_ENV_PROXY: chạy lại chính script
// với biến này (thay cho cách viết NODE_USE_ENV_PROXY=1 trong package.json, cách đó hỏng trên cmd, PowerShell của Windows).
function quaProxy() {
  const coProxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!coProxy || process.env.NODE_USE_ENV_PROXY) return;
  const r = spawnSync(process.execPath, process.execArgv.concat(process.argv.slice(1)),
    { stdio: 'inherit', env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1' }) });
  process.exit(r.status === null ? 1 : r.status);
}

const URL_GOC = (process.env.N8N_URL || 'https://n8n.lehuyntkh.asia').replace(/\/$/, '');
function khoa() {
  if (process.env.N8N_API_KEY) return process.env.N8N_API_KEY;
  if (process.env.HTTPS_PROXY || process.env.https_proxy) return 'proxy-gan-khoa'; // proxy đám mây thay bằng khóa thật
  console.error('Chưa có khóa API n8n: đặt biến môi trường N8N_API_KEY (n8n: Settings, n8n API, tạo khóa). Xem docs/cai_dat_may_moi.md.');
  process.exit(1);
}

async function goi(method, duong, body) {
  const r = await fetch(URL_GOC + '/api/v1' + duong, {
    method: method,
    headers: { 'X-N8N-API-KEY': khoa(), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const t = await r.text();
  if (!r.ok) throw new Error(method + ' ' + duong + ': ' + r.status + ' ' + t.slice(0, 500));
  return JSON.parse(t);
}

module.exports = { quaProxy, goi, URL_GOC };
