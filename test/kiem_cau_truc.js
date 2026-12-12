// Kiểm cấu trúc các workflow trong workflows/ (chạy trong CI cùng kiem_cu_phap.js):
// 1. $('Tên node') trong code và biểu thức phải trỏ tới node có thật (renameNode trên n8n không sửa tham chiếu trong code)
// 2. nodes/<WF>/*.js, *.txt khớp đúng code, prompt trong workflows/ (quên chạy npm run tach thì báo)
// 3. Chỉ dùng 4 credentials của TTQT; không lưu pinData; không node tắt; mọi node (trừ trigger, ghi chú) có đầu vào
// 4. Khối chọn bảng chi phí giống hệt ở WF-B và WF-C; 5. docs/ban_do_node.md khớp workflows/ (quên chạy scripts/ban_do.js thì báo)
// 6. Code node không có điều kiện theo một hồ sơ cụ thể ('TEST-…', so dossier_id với chuỗi) ngoài chú thích (AGENTS.md, Nguyên tắc số 1 điểm 4)
// 7. Không có chuỗi giống khóa API, token, khóa riêng trong kho
const fs = require('fs'), path = require('path');
const { GOC, tenFile, promptCua } = require('../scripts/chung');
const CRED = ['GSheets_TTQT', 'GDrive_TTQT', 'Gemini_TTQT', 'Gemini_TTQT_Free'];
const loi = [];
fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).forEach(function (f) {
  const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8'));
  const wf = w.name.split('_')[0], thuMuc = path.join(GOC, 'nodes', wf);
  const ten = {}; w.nodes.forEach(function (n) { ten[n.name] = n; });
  const coVao = {};
  Object.keys(w.connections || {}).forEach(function (k) { Object.keys(w.connections[k]).forEach(function (loai) { (w.connections[k][loai] || []).forEach(function (o) { (o || []).forEach(function (t) { coVao[t.node] = true; if (!ten[t.node]) loi.push(wf + ': nối tới node không có "' + t.node + '"'); }); }); }); if (!ten[k]) loi.push(wf + ': nối từ node không có "' + k + '"'); });
  if (w.pinData && Object.keys(w.pinData).length) loi.push(wf + ': còn pinData');
  const canCo = {};
  w.nodes.forEach(function (n) {
    const s = JSON.stringify(n.parameters || {});
    const re = /\$\(\s*\\?["']([^"'\\]+)\\?["']\s*\)/g; let m;
    while ((m = re.exec(s))) { if (!ten[m[1]]) loi.push(wf + ' / ' + n.name + ': tham chiếu $(\'' + m[1] + '\') tới node không có'); }
    Object.keys(n.credentials || {}).forEach(function (k) { const c = n.credentials[k] || {}; if (CRED.indexOf(c.name) < 0) loi.push(wf + ' / ' + n.name + ': credential lạ "' + c.name + '"'); });
    if (n.disabled) loi.push(wf + ' / ' + n.name + ': node đang tắt');
    const laTrigger = /trigger/i.test(n.type) || /stickyNote/.test(n.type);
    if (!laTrigger && !coVao[n.name]) loi.push(wf + ' / ' + n.name + ': không có đầu vào');
    const p = n.parameters || {};
    if (p.jsCode) canCo[tenFile(n.name) + '.js'] = p.jsCode;
    const t = promptCua(p); if (t) canCo[tenFile(n.name) + '.txt'] = t;
  });
  const co = fs.existsSync(thuMuc) ? fs.readdirSync(thuMuc).filter(function (x) { return /\.(js|txt)$/.test(x); }) : [];
  Object.keys(canCo).forEach(function (x) {
    if (co.indexOf(x) < 0) loi.push(wf + ': thiếu nodes/' + wf + '/' + x + ' (chạy npm run tach)');
    else if (fs.readFileSync(path.join(thuMuc, x), 'utf8') !== canCo[x]) loi.push(wf + ': nodes/' + wf + '/' + x + ' khác code trong workflows/' + f);
  });
  co.forEach(function (x) { if (!(x in canCo)) loi.push(wf + ': nodes/' + wf + '/' + x + ' không còn node tương ứng'); });
});
// 4. Khối chọn bảng chi phí (// <chon-bang> ... // </chon-bang>) giống hệt ở WF-B Chay_Quy_Tac và WF-C Doc_Raw_Chi_Phi_CDT
(function () {
  const khoi = function (f) { const p = path.join(GOC, 'nodes', f); if (!fs.existsSync(p)) return null; const s = fs.readFileSync(p, 'utf8'); const a = s.indexOf('// <chon-bang>'), b = s.indexOf('// </chon-bang>'); return a < 0 || b < 0 ? null : s.slice(s.indexOf('\n', a), b); };
  const b = khoi('WF-B/Chay_Quy_Tac.js'), c = khoi('WF-C/Doc_Raw_Chi_Phi_CDT.js');
  if (b === null || c === null) loi.push('thiếu khối <chon-bang> ở WF-B Chay_Quy_Tac hoặc WF-C Doc_Raw_Chi_Phi_CDT');
  else if (b !== c) loi.push('khối chọn bảng chi phí ở WF-B Chay_Quy_Tac và WF-C Doc_Raw_Chi_Phi_CDT khác nhau: sửa cả hai');
})();
// 5. Bản đồ node tự sinh khớp workflows/
(function () {
  const bd = require('../scripts/ban_do');
  if (!fs.existsSync(bd.FILE) || fs.readFileSync(bd.FILE, 'utf8') !== bd.noiDung()) loi.push('docs/ban_do_node.md không khớp workflows/: chạy npm run tach');
})();
// 6. Điều kiện theo một hồ sơ cụ thể trong code node (bỏ chú thích; chú thích được nêu TEST-… làm ví dụ)
(function () {
  const boChuThich = function (s) {
    let r = '', q = null, i = 0;
    while (i < s.length) {
      const c = s[i], d = s[i + 1];
      if (q) {
        r += c;
        if (c === '\\') { r += d || ''; i += 2; continue; }
        if (c === q || (c === '\n' && q !== '`')) q = null;
        i++; continue;
      }
      if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; continue; }
      if (c === '"' || c === "'" || c === '`') q = c;
      r += c; i++;
    }
    return r;
  };
  const MAU = [/['"`][^'"`\n]*\bTEST-[A-Za-z0-9]/, /dossier_id\s*[!=]==?\s*['"`]/, /['"`]\s*[!=]==?\s*[\w.$]*dossier_id/];
  const thuMucNodes = path.join(GOC, 'nodes');
  fs.readdirSync(thuMucNodes).forEach(function (wf) {
    fs.readdirSync(path.join(thuMucNodes, wf)).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) {
      boChuThich(fs.readFileSync(path.join(thuMucNodes, wf, f), 'utf8')).split('\n').forEach(function (l, i) {
        if (MAU.some(function (r) { return r.test(l); })) loi.push('nodes/' + wf + '/' + f + ':' + (i + 1) + ': điều kiện theo một hồ sơ cụ thể (viết quy tắc tổng quát): ' + l.trim().slice(0, 100));
      });
    });
  });
})();
// 7. Chuỗi giống khóa bí mật trong mọi file của kho (trừ node_modules, .git)
(function () {
  const MAU = [
    ['khóa API Google', /AIza[0-9A-Za-z_-]{35}/],
    ['token OAuth Google', /ya29\.[0-9A-Za-z_-]{20,}/],
    ['client secret Google', /GOCSPX-[0-9A-Za-z_-]{20,}/],
    ['khóa riêng', new RegExp('-----BEGIN [A-Z ]*' + 'PRIVATE KEY-----')],
    ['token JWT (khóa API n8n…)', /eyJ[0-9A-Za-z_-]{10,}\.eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/],
    ['khóa API dạng sk-', /\bsk-[0-9A-Za-z_-]{20,}/]
  ];
  const duyet = function (d) {
    fs.readdirSync(d).forEach(function (f) {
      if (f === 'node_modules' || f === '.git') return;
      const p = path.join(d, f), st = fs.statSync(p);
      if (st.isDirectory()) return duyet(p);
      if (!/\.(js|json|md|txt|py|yml|yaml|sh|cjs|mjs|env|toml|ini|cfg)$|^\.[\w.-]+$|^Dockerfile$/.test(f) || st.size > 5e6) return;
      const s = fs.readFileSync(p, 'utf8');
      MAU.forEach(function (m) { if (m[1].test(s)) loi.push(path.relative(GOC, p) + ': có chuỗi giống ' + m[0] + ' (không ghi khóa vào kho; xóa và đổi khóa)'); });
    });
  };
  duyet(GOC);
})();
loi.forEach(function (x) { console.log('LỖI ' + x); });
console.log('Kiểm cấu trúc workflow: ' + (loi.length ? loi.length + ' lỗi' : 'không lỗi'));
process.exit(loi.length ? 1 : 0);
