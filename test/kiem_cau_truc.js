// Kiểm cấu trúc các workflow trong workflows/ (chạy trong CI cùng kiem_cu_phap.js):
// 1. $('Tên node') trong code và biểu thức phải trỏ tới node có thật (renameNode trên n8n không sửa tham chiếu trong code)
// 2. nodes/<WF>/*.js, *.txt khớp đúng code, prompt trong workflows/ (quên chạy scripts/tach_workflow.py thì báo)
// 3. Chỉ dùng 4 credentials của TTQT; không lưu pinData; không node tắt; mọi node (trừ trigger, ghi chú) có đầu vào
// 4. Khối chọn bảng chi phí giống hệt ở WF-B và WF-C; 5. docs/ban_do_node.md khớp workflows/ (quên chạy scripts/ban_do.js thì báo)
const fs = require('fs'), path = require('path');
const GOC = path.join(__dirname, '..');
const CRED = ['GSheets_TTQT', 'GDrive_TTQT', 'Gemini_TTQT', 'Gemini_TTQT_Free'];
const loi = [];
const promptCua = function (p) {
  let txt = p.text || (p.options || {}).systemMessage;
  const msgs = ((p.messages || {}).values) || [];
  if (!txt && msgs.length) txt = msgs.map(function (m) { return String(m.content === undefined ? '' : m.content); }).join('\n\n---\n\n');
  return typeof txt === 'string' && txt.length > 200 && txt.indexOf('={{') !== 0 ? txt : null;
};
const tenFile = function (n) { return n.replace(/[^\w.-]/gu, '_'); };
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
    if (co.indexOf(x) < 0) loi.push(wf + ': thiếu nodes/' + wf + '/' + x + ' (chạy scripts/tach_workflow.py)');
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
  if (!fs.existsSync(bd.FILE) || fs.readFileSync(bd.FILE, 'utf8') !== bd.noiDung()) loi.push('docs/ban_do_node.md không khớp workflows/: chạy node scripts/ban_do.js');
})();
loi.forEach(function (x) { console.log('LỖI ' + x); });
console.log('Kiểm cấu trúc workflow: ' + (loi.length ? loi.length + ' lỗi' : 'không lỗi'));
process.exit(loi.length ? 1 : 0);
