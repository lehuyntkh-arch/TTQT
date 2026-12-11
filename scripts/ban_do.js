// Sinh docs/ban_do_node.md từ workflows/*.json: mỗi workflow một bảng node (loại, file code/prompt, tab Sheets, node kế tiếp, $() đọc).
// Dùng: node scripts/ban_do.js        ghi lại docs/ban_do_node.md (dong_bo.py, tach_workflow.py tự gọi)
//       require('./ban_do').noiDung()  trả nội dung để test/kiem_cau_truc.js so với file đã commit
const fs = require('fs'), path = require('path');
const GOC = path.join(__dirname, '..');
const FILE = path.join(GOC, 'docs', 'ban_do_node.md');

const tenFile = function (n) { return n.replace(/[^\w.-]/gu, '_'); };
const rl = function (v) { if (v && typeof v === 'object') return v.cachedResultName || v.value || ''; return v === undefined || v === null ? '' : String(v); };
const ngan = function (s, n) { s = String(s).replace(/\s+/g, ' ').replace(/\|/g, '\\|'); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const promptCua = function (p) {
  let txt = p.text || (p.options || {}).systemMessage;
  const msgs = ((p.messages || {}).values) || [];
  if (!txt && msgs.length) txt = msgs.map(function (m) { return String(m.content === undefined ? '' : m.content); }).join('\n\n---\n\n');
  return typeof txt === 'string' && txt.length > 200 && txt.indexOf('={{') !== 0 ? txt : null;
};

const chiTiet = function (wf, n) {
  const p = n.parameters || {}, t = n.type.split('.').pop(), ct = [];
  if (p.jsCode) ct.push('`nodes/' + wf + '/' + tenFile(n.name) + '.js` (' + p.jsCode.split('\n').length + ' dòng)');
  if (promptCua(p)) ct.push('prompt `nodes/' + wf + '/' + tenFile(n.name) + '.txt`');
  if (t === 'googleSheets') ct.push((p.operation || 'append') + ' ' + rl(p.sheetName));
  else if (t === 'googleDrive') ct.push((p.resource ? p.resource + '.' : '') + (p.operation || 'download'));
  else if (t === 'httpRequest') ct.push((p.method || 'GET') + ' ' + ngan(rl(p.url), 60));
  else if (t === 'executeWorkflow') ct.push('gọi ' + rl(p.workflowId));
  else if (t === 'googleGemini') ct.push((p.resource || '') + '.' + (p.operation || ''));
  else if (t === 'executeWorkflowTrigger') ct.push('vào: ' + (((p.workflowInputs || {}).values) || []).map(function (v) { return v.name; }).join(', '));
  else if (t === 'formTrigger') ct.push('form "' + ngan(p.formTitle || '', 50) + '"' + (n.webhookId ? ' webhookId ' + n.webhookId : ''));
  else if (t === 'scheduleTrigger') ct.push('lịch ' + ngan(JSON.stringify((p.rule || {}).interval || p.rule || ''), 50));
  else if (t === 'wait') ct.push('chờ ' + ngan(rl(p.amount), 40));
  const ref = {}; const s = JSON.stringify(p); const re = /\$\(\s*\\?["']([^"'\\]+)\\?["']\s*\)/g; let m;
  while ((m = re.exec(s))) ref[m[1]] = 1;
  if (Object.keys(ref).length) ct.push('đọc ' + Object.keys(ref).map(function (x) { return '`' + x + '`'; }).join(', '));
  const cr = Object.keys(n.credentials || {}).map(function (k) { return (n.credentials[k] || {}).name; });
  if (cr.length) ct.push(cr.join(', '));
  if (n.onError && n.onError !== 'stopWorkflow') ct.push('onError ' + n.onError);
  if (n.retryOnFail) ct.push('thử lại ' + (n.maxTries || 3));
  return ct.join('; ');
};

const noiDung = function () {
  const ra = ['# Bản đồ node (TỰ SINH: `node scripts/ban_do.js`, không sửa tay)', '',
    'Mỗi workflow: node theo thứ tự trên canvas (trái → phải), loại, chi tiết (file code/prompt, tab Sheets, workflow gọi, `$()` đọc, credentials, xử lý lỗi), node kế tiếp (`n:` = cổng ra thứ n của IF/Switch).', ''];
  fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).sort().forEach(function (f) {
    const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8'));
    const wf = w.name.split('_')[0];
    ra.push('## ' + w.name + ' (`' + w.id + '`, ' + w.nodes.length + ' node)', '');
    if (w.description) ra.push(ngan(w.description, 400), '');
    ra.push('| Node | Loại | Chi tiết | → Tiếp |', '| --- | --- | --- | --- |');
    const nodes = w.nodes.slice().sort(function (a, b) { return (a.position[0] - b.position[0]) || (a.position[1] - b.position[1]); });
    nodes.forEach(function (n) {
      const t = n.type.split('.').pop();
      if (t === 'stickyNote') return;
      const outs = ((w.connections[n.name] || {}).main) || [];
      const tiep = outs.map(function (o, i) {
        const ds = (o || []).map(function (c) { return c.node; }).join(', ');
        return outs.length > 1 ? i + ': ' + (ds || '–') : ds;
      }).join(' · ');
      ra.push('| ' + n.name + ' | ' + t + ' | ' + chiTiet(wf, n) + ' | ' + tiep + ' |');
    });
    ra.push('');
  });
  return ra.join('\n');
};

module.exports = { noiDung: noiDung, FILE: FILE };
if (require.main === module) { fs.writeFileSync(FILE, noiDung()); console.log('Đã ghi ' + path.relative(GOC, FILE)); }
