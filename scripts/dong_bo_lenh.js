// Sinh lệnh quy trình cho hai trợ lý từ MỘT nguồn lenh/*.md (người dùng chốt 20/12/2026, Q5):
//   .claude/commands/<tên>.md   (Claude Code: frontmatter description, argument-hint; {{DOI_SO}} → $ARGUMENTS)
//   .agents/workflows/<tên>.md  (Antigravity, kiểu cũ: frontmatter description; {{DOI_SO}} → lời người dùng gõ kèm lệnh)
//   .agents/skills/<tên>/SKILL.md (Antigravity, kiểu mới thay workflows: frontmatter name, description; cùng nội dung.
//     Trùng tên thì Antigravity chạy skill; giữ cả hai tới khi Antigravity bỏ hẳn workflows. Thêm 21/12/2026)
// Sửa lệnh ở lenh/, rồi chạy: npm run dong-bo-lenh. test/kiem_cau_truc.js mục 11 báo khi hai nơi lệch nguồn.
const fs = require('fs'), path = require('path');
const { GOC } = require('./chung');
const NGUON = path.join(GOC, 'lenh');
const DICH = { claude: path.join(GOC, '.claude', 'commands'), antigravity: path.join(GOC, '.agents', 'workflows') };
const SKILL = path.join(GOC, '.agents', 'skills');
// Skill nền tảng Antigravity dùng chung đa repo: nằm trực tiếp ở .agents/skills/, không sinh từ lenh/, không tạo bản ở .claude/commands/ hay .agents/workflows/.
const SKILL_DOC_LAP = ['model-routing', 'zero-token-watch', 'context-hygiene'];

function sinh() { // { đường dẫn tương đối: nội dung }
  const ra = {};
  fs.readdirSync(NGUON).filter(function (f) { return /\.md$/.test(f) && f !== 'README.md'; }).sort().forEach(function (f) {
    const s = fs.readFileSync(path.join(NGUON, f), 'utf8').replace(/\r\n/g, '\n'); // file sửa trên Windows có thể xuống dòng CRLF
    const m = /^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/.exec(s);
    if (!m) throw new Error('lenh/' + f + ': thiếu frontmatter --- description … ---');
    const tt = {};
    m[1].split('\n').forEach(function (d) { const k = /^([\w-]+):\s*(.*)$/.exec(d); if (k) tt[k[1]] = k[2]; });
    if (!tt.description) throw new Error('lenh/' + f + ': thiếu description');
    const ghi = '<!-- Tự sinh từ lenh/' + f + ' bằng npm run dong-bo-lenh; sửa ở lenh/, không sửa file này. -->\n\n';
    ra[path.join('.claude', 'commands', f)] = '---\ndescription: ' + tt.description + '\n' +
      (tt['argument-hint'] ? 'argument-hint: ' + tt['argument-hint'] + '\n' : '') + '---\n\n' + ghi + m[2].split('{{DOI_SO}}').join('$ARGUMENTS');
    const than = m[2].split('{{DOI_SO}}').join('(lời người dùng gõ kèm lệnh' + (tt['argument-hint'] ? ': ' + tt['argument-hint'] : '') + ')');
    ra[path.join('.agents', 'workflows', f)] = '---\ndescription: ' + tt.description + '\n---\n\n' + ghi + than;
    ra[path.join('.agents', 'skills', f.replace(/\.md$/, ''), 'SKILL.md')] = '---\nname: ' + f.replace(/\.md$/, '') + '\ndescription: ' + tt.description + '\n---\n\n' + ghi + than;
  });
  return ra;
}

// Các file .md đang có ở thư mục đích (để báo file thừa không có nguồn; bỏ qua SKILL_DOC_LAP)
function dangCo() {
  const ra = [];
  Object.keys(DICH).forEach(function (k) {
    if (!fs.existsSync(DICH[k])) return;
    fs.readdirSync(DICH[k]).filter(function (f) { return /\.md$/.test(f); }).forEach(function (f) { ra.push(path.relative(GOC, path.join(DICH[k], f))); });
  });
  if (fs.existsSync(SKILL)) fs.readdirSync(SKILL).forEach(function (d) {
    if (SKILL_DOC_LAP.indexOf(d) >= 0) return;
    const p = path.join(SKILL, d, 'SKILL.md'); if (fs.existsSync(p)) ra.push(path.relative(GOC, p));
  });
  return ra;
}

if (require.main === module) {
  const ra = sinh();
  dangCo().forEach(function (p) {
    if (ra[p]) return;
    fs.unlinkSync(path.join(GOC, p)); console.log('xóa ' + p + ' (không còn nguồn ở lenh/)');
    const d = path.dirname(path.join(GOC, p)); if (path.basename(p) === 'SKILL.md' && !fs.readdirSync(d).length) fs.rmdirSync(d);
  });
  Object.keys(ra).forEach(function (p) { fs.mkdirSync(path.dirname(path.join(GOC, p)), { recursive: true }); fs.writeFileSync(path.join(GOC, p), ra[p]); console.log('ghi ' + p); });
}
module.exports = { sinh, dangCo, SKILL_DOC_LAP };
