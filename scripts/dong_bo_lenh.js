// Sinh lệnh quy trình cho hai trợ lý từ MỘT nguồn lenh/*.md (người dùng chốt 20/12/2026, Q5):
//   .claude/commands/<tên>.md   (Claude Code: frontmatter description, argument-hint; {{DOI_SO}} → $ARGUMENTS)
//   .agents/workflows/<tên>.md  (Antigravity: frontmatter description; {{DOI_SO}} → lời người dùng gõ kèm lệnh)
// Sửa lệnh ở lenh/, rồi chạy: npm run dong-bo-lenh. test/kiem_cau_truc.js mục 11 báo khi hai nơi lệch nguồn.
const fs = require('fs'), path = require('path');
const { GOC } = require('./chung');
const NGUON = path.join(GOC, 'lenh');
const DICH = { claude: path.join(GOC, '.claude', 'commands'), antigravity: path.join(GOC, '.agents', 'workflows') };

function sinh() { // { đường dẫn tương đối: nội dung }
  const ra = {};
  fs.readdirSync(NGUON).filter(function (f) { return /\.md$/.test(f) && f !== 'README.md'; }).sort().forEach(function (f) {
    const s = fs.readFileSync(path.join(NGUON, f), 'utf8');
    const m = /^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/.exec(s);
    if (!m) throw new Error('lenh/' + f + ': thiếu frontmatter --- description … ---');
    const tt = {};
    m[1].split('\n').forEach(function (d) { const k = /^([\w-]+):\s*(.*)$/.exec(d); if (k) tt[k[1]] = k[2]; });
    if (!tt.description) throw new Error('lenh/' + f + ': thiếu description');
    const ghi = '<!-- Tự sinh từ lenh/' + f + ' bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->\n\n';
    ra[path.join('.claude', 'commands', f)] = '---\ndescription: ' + tt.description + '\n' +
      (tt['argument-hint'] ? 'argument-hint: ' + tt['argument-hint'] + '\n' : '') + '---\n\n' + ghi + m[2].split('{{DOI_SO}}').join('$ARGUMENTS');
    ra[path.join('.agents', 'workflows', f)] = '---\ndescription: ' + tt.description + '\n---\n\n' + ghi +
      m[2].split('{{DOI_SO}}').join('(lời người dùng gõ kèm lệnh' + (tt['argument-hint'] ? ': ' + tt['argument-hint'] : '') + ')');
  });
  return ra;
}

// Các file .md đang có ở hai thư mục đích (để báo file thừa không có nguồn)
function dangCo() {
  const ra = [];
  Object.keys(DICH).forEach(function (k) {
    if (!fs.existsSync(DICH[k])) return;
    fs.readdirSync(DICH[k]).filter(function (f) { return /\.md$/.test(f); }).forEach(function (f) { ra.push(path.relative(GOC, path.join(DICH[k], f))); });
  });
  return ra;
}

if (require.main === module) {
  const ra = sinh();
  Object.keys(DICH).forEach(function (k) { fs.mkdirSync(DICH[k], { recursive: true }); });
  dangCo().forEach(function (p) { if (!ra[p]) { fs.unlinkSync(path.join(GOC, p)); console.log('xóa ' + p + ' (không còn nguồn ở lenh/)'); } });
  Object.keys(ra).forEach(function (p) { fs.writeFileSync(path.join(GOC, p), ra[p]); console.log('ghi ' + p); });
}
module.exports = { sinh, dangCo };
