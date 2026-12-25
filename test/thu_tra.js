const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const root = path.join(__dirname,'..');
const tra = (...args) => execFileSync(process.execPath,[path.join(root,'scripts/tra.js'),...args],{cwd:__dirname,encoding:'utf8'});
assert.match(tra(),/audit_workflow_ttqt/);
assert.match(tra('sw-kt'),/SW-KT_Kiem_Tra_AI/);
assert.match(tra('Kiem_Ghi_Drive'),/nodes\/SW-KT\/Kiem_Ghi_Drive.js/);
assert.match(tra('quyet toan'),/quyết toán/i);
assert.ok(tra('a').length<3500);
assert.match(tra('../.env'),/Không có kết quả/);
for(const file of ['CLAUDE.md','GEMINI.md']) {
  const body=fs.readFileSync(path.join(root,file),'utf8');
  assert.ok(body.includes('AGENTS.md') && body.includes('scripts/tra.js'));
}
console.log('Tra cứu chung và hướng dẫn ba trợ lý đạt');
