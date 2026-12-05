// Kiểm cú pháp mọi file code node (nodes/**/*.js) và mọi workflow JSON đọc được
const fs = require('fs'), path = require('path');
let loi = 0, dem = 0;
const duyet = function (d) { fs.readdirSync(d).forEach(function (f) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { duyet(p); } else if (/\.js$/.test(f)) { dem++; try { new (Object.getPrototypeOf(async function () {}).constructor)('$', '$input', fs.readFileSync(p, 'utf8')); } catch (e) { loi++; console.log('LỖI CÚ PHÁP ' + p + ': ' + e.message); } } }); };
duyet(path.join(__dirname, '..', 'nodes'));
fs.readdirSync(path.join(__dirname, '..', 'workflows')).forEach(function (f) { try { JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflows', f), 'utf8')); } catch (e) { loi++; console.log('LỖI JSON ' + f); } });
console.log('Đã kiểm ' + dem + ' file code' + (loi ? ', ' + loi + ' lỗi' : ', không lỗi'));
process.exit(loi ? 1 : 0);
