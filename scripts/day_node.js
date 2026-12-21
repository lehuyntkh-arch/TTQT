// Đẩy code MỘT node Code từ file trong kho lên n8n qua REST API (không chép tay, dùng cho node lớn như Soan_File).
// Dùng: npm run day-node -- <workflowId> <tên node> <file .js> [--luu <file kết quả>] [--thu]
//   --thu : chỉ tải workflow về và so, không gửi.
//   --luu : ghi workflow sau khi đẩy (dạng {"workflow": {...}}) để chạy tiếp: npm run dong-bo -- <file kết quả>
// Khóa API, địa chỉ n8n, proxy: scripts/n8n_api.js (máy riêng đặt biến N8N_API_KEY; không ghi khóa vào kho).
// Chỉ đổi parameters.jsCode của đúng node đó; các node, kết nối, thiết lập khác giữ nguyên. Không publish.
const fs = require('fs');
const { quaProxy, goi } = require('./n8n_api');
quaProxy();

const a = process.argv.slice(2);
const thu = a.includes('--thu');
const iLuu = a.indexOf('--luu');
const fileLuu = iLuu >= 0 ? a[iLuu + 1] : '';
const [wfId, tenNode, fileCode] = a.filter(function (x, i) { return !x.startsWith('--') && !(iLuu >= 0 && i === iLuu + 1); });
if (!wfId || !tenNode || !fileCode) {
  console.log('Dùng: node scripts/day_node.js <workflowId> <tên node> <file .js> [--luu <file>] [--thu]');
  process.exit(1);
}
// Thiết lập workflow mà API PUT nhận (trường lạ trong settings làm API từ chối)
const SETTINGS_NHAN = ['saveExecutionProgress', 'saveManualExecutions', 'saveDataErrorExecution', 'saveDataSuccessExecution',
  'executionTimeout', 'errorWorkflow', 'timezone', 'executionOrder', 'callerPolicy', 'callerIds', 'timeSavedPerExecution', 'availableInMCP'];

(async function () {
  const code = fs.readFileSync(fileCode, 'utf8').replace(/\r\n/g, '\n'); // file sửa trên Windows có thể xuống dòng CRLF
  const w = await goi('GET', '/workflows/' + wfId);
  const n = (w.nodes || []).find(function (x) { return x.name === tenNode; });
  if (!n) throw new Error('Không thấy node "' + tenNode + '" trong ' + w.name);
  if (typeof (n.parameters || {}).jsCode !== 'string') throw new Error('Node "' + tenNode + '" không phải node Code (không có jsCode)');
  console.log(w.name + ' (cập nhật ' + w.updatedAt + ', bản ' + w.versionId + '): ' + tenNode + ' trên n8n ' + n.parameters.jsCode.length + ' ký tự, file ' + code.length + ' ký tự' + (n.parameters.jsCode === code ? ' (đã giống)' : ''));
  if (thu) return;
  if (n.parameters.jsCode === code) { console.log('Không cần đẩy.'); }
  else {
    n.parameters.jsCode = code;
    const st = {};
    SETTINGS_NHAN.forEach(function (k) { if (w.settings && w.settings[k] !== undefined) st[k] = w.settings[k]; });
    await goi('PUT', '/workflows/' + wfId, { name: w.name, nodes: w.nodes, connections: w.connections, settings: st, staticData: w.staticData || null });
  }
  const sau = await goi('GET', '/workflows/' + wfId);
  const n2 = sau.nodes.find(function (x) { return x.name === tenNode; });
  const khop = n2 && n2.parameters.jsCode === code;
  console.log((khop ? 'KHỚP' : 'KHÔNG KHỚP') + ': n8n ' + (n2 ? n2.parameters.jsCode.length : 0) + ' ký tự; cập nhật ' + sau.updatedAt + ', bản ' + sau.versionId + ', ' + sau.nodes.length + ' node');
  if (fileLuu) { fs.writeFileSync(fileLuu, JSON.stringify({ workflow: sau })); console.log('Đã lưu ' + fileLuu + ' (chạy tiếp: npm run dong-bo -- ' + fileLuu + ')'); }
  if (!khop) process.exit(2);
})().catch(function (e) { console.error(e.message); process.exit(1); });
