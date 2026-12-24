// Dựng bản sao từ file Git đang theo dõi, không sửa checkout, không kết nối n8n.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { GOC, tenFile, tenWf } = require('./chung');
const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ttqt-audit-'));
const chay = (...args) => execFileSync(process.execPath, args, { cwd: tmp, stdio: 'inherit' });
try {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: GOC, encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const f of files) {
    const target = path.join(tmp, f);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(GOC, f), target);
  }
  for (const d of ['node_modules', 'giao_dien/node_modules']) {
    fs.symlinkSync(path.join(GOC, d), path.join(tmp, d), 'junction');
  }
  execFileSync('git', ['apply', '--no-index', 'scripts/audit.patch'], { cwd: tmp, stdio: 'inherit' });
  for (const file of files.filter(f => /^workflows\/.+\.json$/.test(f))) {
    const p = path.join(tmp, file);
    const w = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const n of w.nodes) {
      if (n.parameters.jsCode) {
        n.parameters.jsCode = fs.readFileSync(path.join(tmp, 'nodes', tenWf(w), tenFile(n.name) + '.js'), 'utf8');
      }
    }
    fs.writeFileSync(p, JSON.stringify(w, null, 2) + '\n');
  }
  chay('scripts/ban_do.js');
  chay('giao_dien/dung.js');
  chay('test/thu_audit_baseline.js');
  chay('test/chay_tat_ca.js');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
