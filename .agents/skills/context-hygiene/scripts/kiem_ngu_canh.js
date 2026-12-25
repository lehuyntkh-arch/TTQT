#!/usr/bin/env node
// Kiểm toán ngân sách ngữ cảnh đầu phiên (0 token, Node.js >= 20, không thư viện ngoài).
// Tuyệt đối không đọc nội dung file bí mật (.env*, *.key, *.pem, mcp_config.json), node_modules/, .git/.
// Cách dùng: node kiem_ngu_canh.js [duong_dan_repo]
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', 'dist', 'build', 'coverage']);
const SECRET_NAME = /^(\.env(\..+)?|mcp_config\.json)$|\.(key|pem|pfx|p12)$/i;

function fmtTok(bytes) {
  return Math.round(bytes / 3.5);
}

function statSafe(p) {
  try { return fs.statSync(p); } catch { return null; }
}

function readTextSafe(p) {
  const base = path.basename(p);
  if (SECRET_NAME.test(base)) return null;
  try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
}

const out = [];
out.push(`=== KIỂM NGÂN SÁCH NGỮ CẢNH: ${path.basename(root)} ===`);

// 1. File rule đầu phiên
let ruleBytes = 0;
let claudeBytes = 0, geminiBytes = 0;
const warns = [];
for (const rel of ['AGENTS.md', 'GEMINI.md', 'CLAUDE.md']) {
  const full = path.join(root, rel);
  const st = statSafe(full);
  if (!st || !st.isFile()) continue;
  const txt = readTextSafe(full) || '';
  const lines = txt ? txt.split(/\r?\n/).length : 0;
  const flag = st.size > 24000 ? ' [VƯỢT TRẦN 24KB]' : st.size > 12000 ? ' [NÊN GỌN]' : '';
  out.push(`Rule ${rel}: ${st.size} B | ${lines} L | ~${fmtTok(st.size)} tok${flag}`);
  if (rel === 'AGENTS.md') ruleBytes += st.size;
  if (rel === 'GEMINI.md') geminiBytes += st.size;
  if (rel === 'CLAUDE.md') claudeBytes += st.size;
  if (st.size > 24000) warns.push(`${rel} > 24.000 B`);
  else if (rel !== 'CLAUDE.md' && st.size > 12000) warns.push(`${rel} > 12 KB`);
}
out.push(`Ước lượng Codex: ${ruleBytes} B (~${fmtTok(ruleBytes)} tok) | Antigravity (AGENTS+GEMINI): ${ruleBytes+geminiBytes} B (~${fmtTok(ruleBytes+geminiBytes)} tok) | Claude (CLAUDE+AGENTS): ${ruleBytes + claudeBytes} B (~${fmtTok(ruleBytes + claudeBytes)} tok)`);

// 2. Skills trong .agents/skills/
const skRoot = path.join(root, '.agents', 'skills');
let skCount = 0;
let skFmBytes = 0;
let skFullBytes = 0;
const skIssues = [];
if (statSafe(skRoot)?.isDirectory()) {
  for (const name of fs.readdirSync(skRoot).sort()) {
    const skFile = path.join(skRoot, name, 'SKILL.md');
    const st = statSafe(skFile);
    if (!st || !st.isFile()) continue;
    skCount++;
    skFullBytes += st.size;
    const txt = (readTextSafe(skFile) || '').replace(/\r\n/g, '\n');
    const m = /^(---\n[\s\S]*?\n---)/.exec(txt);
    if (!m) {
      skIssues.push(`${name}: thiếu frontmatter`);
    } else {
      skFmBytes += Buffer.byteLength(m[1], 'utf8');
      if (!/^name:\s*\S+/m.test(m[1])) skIssues.push(`${name}: thiếu name`);
      if (!/^description:\s*\S+/m.test(m[1])) skIssues.push(`${name}: thiếu description`);
    }
  }
}
out.push(`Skills (.agents/skills/): ${skCount} skill | frontmatter ${skFmBytes} B (~${fmtTok(skFmBytes)} tok) | đầy đủ ${skFullBytes} B`);
if (skIssues.length) warns.push('Skill lỗi: ' + skIssues.join(', '));

// 3. Quét file > 30 KB (chỉ stat, không đọc nội dung)
const big = [];
let secretFound = 0;
function walk(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const ent of entries) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(fp);
    else if (ent.isFile()) {
      if (SECRET_NAME.test(ent.name)) { secretFound++; continue; }
      const st = statSafe(fp);
      if (st && st.size > 30000) big.push({ size: st.size, rel: path.relative(root, fp).replace(/\\/g, '/') });
    }
  }
}
walk(root);
big.sort((a, b) => b.size - a.size);
out.push(`File > 30 KB: ${big.length} file (không đọc nội dung)`);
for (const item of big.slice(0, 5)) {
  out.push(`  - ${item.size} B | ${item.rel}`);
}

// 4. Sẵn sàng Remote Agents & bảo mật
const hasEnvJson = !!statSafe(path.join(root, '.agents', 'environment.json'))?.isFile();
const giTxt = readTextSafe(path.join(root, '.gitignore')) || '';
const giEnv = /\.env/i.test(giTxt);
const ledger = ['docs/ke_hoach/README.md', 'STATE.md', 'docs/trang_thai.md'].find((r) => statSafe(path.join(root, r))?.isFile()) || '(chưa có)';
out.push(`environment.json: ${hasEnvJson ? 'có' : 'không'} | .gitignore chặn .env: ${giEnv ? 'có' : 'chưa'} | file bí mật trong repo: ${secretFound}`);
out.push(`Sổ trạng thái: ${ledger}`);
out.push(`Cảnh báo: ${warns.length ? warns.join('; ') : 'không'}`);

console.log(out.slice(0, 30).join('\n'));
