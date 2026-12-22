// Chạy mọi bộ kiểm (npm run kiem): tự tìm test/kiem_*.js, chay.js, thu_*.js nên thêm bộ thử mới không phải sửa package.json.
// Chạy song song theo số nhân máy; bộ đạt chỉ in một dòng, bộ lỗi in nguyên kết quả. Xem đủ: npm run kiem -- --day-du
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const LA_THU_VIEN = ['kiem_ooxml.js']; // file dùng chung, không phải bộ kiểm
const dayDu = process.argv.indexOf('--day-du') > 0;
const ds = fs.readdirSync(__dirname).filter(function (f) { return (/^(kiem|thu)_.*\.js$/.test(f) || f === 'chay.js') && LA_THU_VIEN.indexOf(f) < 0; });
const t0 = Date.now(), hong = []; let i = 0, xong = 0;
const tiep = function () {
  if (i >= ds.length) return; const f = ds[i++], t = Date.now(), p = spawn(process.execPath, [path.join(__dirname, f)], { cwd: path.join(__dirname, '..') }); let ra = '';
  const them = function (d) { ra += d; }; p.stdout.on('data', them); p.stderr.on('data', them);
  p.on('close', function (ma) {
    const cuoi = ra.trim().split('\n').pop(), dat = ma === 0; if (!dat) hong.push(f);
    console.log((dat ? 'ĐẠT  ' : 'LỖI  ') + f + ' (' + ((Date.now() - t) / 1000).toFixed(1) + ' giây)' + (dat ? ': ' + cuoi : '')); if (!dat || dayDu) console.log(ra.trim().replace(/^/gm, '     '));
    if (++xong === ds.length) { console.log('\n' + (hong.length ? 'CÓ LỖI ở ' + hong.join(', ') : 'Đạt hết ' + ds.length + ' bộ') + ', ' + ((Date.now() - t0) / 1000).toFixed(1) + ' giây'); process.exitCode = hong.length ? 1 : 0; } else tiep();
  });
};
for (let k = 0; k < Math.max(2, os.cpus().length); k++) tiep();
