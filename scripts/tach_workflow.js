// Tách workflow n8n (JSON) thành từng file: Code node -> nodes/<WF>/<node>.js, prompt Gemini -> nodes/<WF>/<node>.txt.
// File của node đã xóa hoặc đổi tên trên n8n bị xóa khỏi nodes/<WF>/ (giữ nodes/ khớp đúng workflows/). Sau đó sinh lại docs/ban_do_node.md.
// Dùng: node scripts/tach_workflow.js                (mọi file trong workflows/)
//       node scripts/tach_workflow.js workflows/X.json ...
const fs = require('fs'), path = require('path');
const { GOC, tenFile, promptCua, tenWf } = require('./chung');

const tach = function (file) {
  const w = JSON.parse(fs.readFileSync(file, 'utf8'));
  const thuMuc = path.join(GOC, 'nodes', tenWf(w));
  fs.mkdirSync(thuMuc, { recursive: true });
  const giu = {};
  w.nodes.forEach(function (n) {
    const p = n.parameters || {}, ten = tenFile(n.name);
    if (p.jsCode) { fs.writeFileSync(path.join(thuMuc, ten + '.js'), p.jsCode); giu[ten + '.js'] = 1; }
    const txt = promptCua(p);
    if (txt) { fs.writeFileSync(path.join(thuMuc, ten + '.txt'), txt); giu[ten + '.txt'] = 1; }
  });
  fs.readdirSync(thuMuc).sort().forEach(function (f) {
    if (!giu[f] && /\.(js|txt)$/.test(f)) { fs.unlinkSync(path.join(thuMuc, f)); console.log('  xóa file thừa', path.join('nodes', tenWf(w), f)); }
  });
  console.log(path.relative(GOC, path.resolve(file)) + ' -> nodes/' + tenWf(w) + ' (' + Object.keys(giu).length + ' file)');
};
const banDo = function () { const bd = require('./ban_do'); fs.writeFileSync(bd.FILE, bd.noiDung()); console.log('Đã ghi docs/ban_do_node.md'); };

module.exports = { tach: tach, banDo: banDo };
if (require.main === module) {
  let ds = process.argv.slice(2);
  if (!ds.length) ds = fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).map(function (f) { return path.join(GOC, 'workflows', f); });
  ds.forEach(tach);
  banDo();
}
