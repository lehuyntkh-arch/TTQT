// Kéo workflow từ n8n về kho qua REST API, KHÔNG đi qua ngữ cảnh của trợ lý AI (workflow lớn như WF-C 400+ KB không tốn token):
// tải từng workflow ra file tạm (dạng {"workflow": {...}}, giống kết quả get_workflow_details), rồi chạy scripts/dong_bo.js.
// Dùng: npm run keo -- <ID hoặc mã workflow> [...]   ví dụ: npm run keo -- WF-C SW-KT   hoặc   npm run keo -- d8yfSNKryWlEPoIw
//   --chi-tai : chỉ tải ra file tạm (in đường dẫn), không đồng bộ.
// Mã workflow (WF-C, SW-KT…) tra theo workflows/*.json đang có trong kho; workflow mới chưa có trong kho thì dùng ID.
// Khóa API, proxy: scripts/n8n_api.js. Không có khóa (môi trường không gọi được REST) thì dùng cách cũ: get_workflow_details (MCP),
// lưu nguyên kết quả ra file, npm run dong-bo -- <file> (lệnh /dong-bo).
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { quaProxy, goi } = require('./n8n_api');
const { GOC } = require('./chung');

// Đổi mã (WF-C) hoặc tên đầy đủ thành ID theo workflows/; chuỗi khác giữ nguyên (coi là ID)
function timId(x) {
  const ds = fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); })
    .map(function (f) { const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8')); return { id: w.id, ten: w.name }; });
  const k = ds.find(function (w) { return w.id === x || w.ten === x || w.ten.split('_')[0] === x; });
  return k ? k.id : x;
}

if (require.main === module) {
  quaProxy();
  const a = process.argv.slice(2);
  const chiTai = a.includes('--chi-tai');
  const ds = a.filter(function (x) { return !x.startsWith('--'); });
  if (!ds.length) { console.log('Dùng: npm run keo -- <ID hoặc mã workflow, ví dụ WF-C> [...] [--chi-tai]'); process.exit(1); }
  (async function () {
    const files = [];
    for (const x of ds) {
      const id = timId(x);
      const w = await goi('GET', '/workflows/' + id);
      const f = path.join(os.tmpdir(), 'ttqt_' + id + '.json');
      fs.writeFileSync(f, JSON.stringify({ workflow: w }));
      console.log(w.name + ' (cập nhật ' + w.updatedAt + ', ' + (w.nodes || []).length + ' node) -> ' + f);
      files.push(f);
    }
    if (chiTai) return;
    const r = spawnSync(process.execPath, [path.join(__dirname, 'dong_bo.js')].concat(files), { stdio: 'inherit' });
    process.exit(r.status === null ? 1 : r.status);
  })().catch(function (e) { console.error(e.message); process.exit(1); });
}
module.exports = { timId };
