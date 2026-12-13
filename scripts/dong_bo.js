// Đồng bộ workflow từ n8n về kho: nhận file kết quả get_workflow_details (MCP n8n, dạng {"workflow": {...}})
// hoặc file export của n8n (dạng {...} có "nodes"), ghi workflows/<tên workflow>.json chỉ với các trường cần giữ
// (không lưu pinData, staticData, shared, khóa), tách code và prompt vào nodes/, sinh lại docs/ban_do_node.md, docs/muc_luc_ham.md.
// Dùng: npm run dong-bo -- <file1.json> [<file2.json> ...]   rồi: npm run kiem
const fs = require('fs'), path = require('path');
const { GOC } = require('./chung');
const { tach, banDo } = require('./tach_workflow');

const GIU = ['id', 'name', 'description', 'nodes', 'connections', 'settings', 'versionId', 'updatedAt'];
const ds = process.argv.slice(2);
if (!ds.length) { console.log('Dùng: npm run dong-bo -- <file kết quả get_workflow_details.json> ...'); process.exit(1); }
ds.forEach(function (src) {
  const d = JSON.parse(fs.readFileSync(src, 'utf8'));
  const w = d.workflow || d;
  if (!w.nodes) { console.log('Không thấy nodes trong ' + src); process.exit(1); }
  const ra = {}; GIU.forEach(function (k) { ra[k] = w[k] === undefined ? null : w[k]; });
  const dich = path.join(GOC, 'workflows', w.name + '.json');
  fs.writeFileSync(dich, JSON.stringify(ra, null, 2));
  console.log(src + ' -> workflows/' + w.name + '.json (' + w.nodes.length + ' node, cập nhật ' + w.updatedAt + ')');
  tach(dich);
});
banDo();
