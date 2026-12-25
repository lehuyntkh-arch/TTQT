// n8n 3.7.4 khởi tạo khóa khi dịch vụ khởi động. CLI import không thực hiện bước này.
// Chỉ chạy trên volume mới trong container tạm, không xuất cổng, không đọc hoặc đặt khóa.
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs');

async function init() {
  const db = '/home/node/.n8n/database.sqlite';
  if (fs.existsSync(db)) {
    console.log('Đã có cơ sở dữ liệu n8n, bỏ qua khởi tạo mới.');
    return;
  }
  const child = spawn('n8n', ['start'], {
    stdio: 'inherit',
    env: {...process.env, N8N_LISTEN_ADDRESS:'127.0.0.1', N8N_PORT:'5678', N8N_DIAGNOSTICS_ENABLED:'false'}
  });
  const closed = once(child, 'close');
  try {
    for (let i=0; i<120; i++) {
      if (child.exitCode !== null || child.signalCode) throw Error('n8n dừng trước khi sẵn sàng');
      try {
        const r = await fetch('http://127.0.0.1:5678/healthz/readiness', {signal:AbortSignal.timeout(1500)});
        if (r.ok && fs.existsSync(db)) return;
      } catch (e) {
        if (e.name !== 'TimeoutError' && e.cause?.code !== 'ECONNREFUSED') throw e;
      }
      await sleep(1000);
    }
    throw Error('Hết thời gian khởi tạo n8n');
  } finally {
    if (child.exitCode === null && !child.signalCode) child.kill('SIGTERM');
    const [code] = await closed;
    if (code !== 0) throw Error('n8n không dừng bình thường sau khi khởi tạo');
  }
}
init().catch(e=>{ console.error(e.message); process.exitCode=1; });
