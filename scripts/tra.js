// Tra cứu chỉ đọc. Không mở JSON workflow, dữ liệu hồ sơ, tệp môi trường hoặc bundle.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').split(/\r?\n/);
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
const q = fold(process.argv.slice(2).join(' ').trim());
const plan = 'docs/ke_hoach/README.md';
const clip = line => {
  if (line.length <= 160) return line;
  const pos = Math.max(0, fold(line).indexOf(q) - 48);
  return (pos ? '…' : '') + line.slice(pos, pos + 156) + '…';
};
if (!q) {
  for (const line of read(plan)) {
    if (line.startsWith('## Đã đóng')) break;
    if (/^\| [a-z0-9_]+ \|/.test(line)) console.log(clip(line));
  }
  console.log('Tra nhanh bằng node scripts/tra.js <tên workflow, node, hàm hoặc quy tắc>');
} else {
  let total = 0;
  for (const file of [plan, 'KIEN_TRUC.md', 'docs/ban_do_node.md', 'docs/muc_luc_ham.md', 'docs/thiet_ke_quy_trinh.md']) {
    const hits = [];
    let section = '';
    read(file).forEach((line, i) => {
      if (line.startsWith('## ')) section = line.split(' ')[1];
      if (!fold(line).includes(q)) return;
      const exact = fold(line).startsWith('| ' + q + ' |') || fold(line).startsWith('## ' + q + '_');
      const context = file.endsWith('muc_luc_ham.md') && !line.startsWith('## ') ? section + ' ' : '';
      hits.push({i, exact, text:context + clip(line)});
    });
    if (!hits.length) continue;
    total += hits.length;
    console.log(file + ' (' + hits.length + ')');
    for (const h of hits.sort((a,b)=>Number(b.exact)-Number(a.exact)).slice(0,3)) console.log((h.i+1) + ' ' + h.text);
  }
  if (!total) console.log('Không có kết quả trong mục lục. Thử tên node hoặc từ khóa ngắn hơn.');
}
