// Dựng phần sinh tự động của trang (web/sinh/): mã node từ nodes/, thư viện, phông chữ. Chạy: npm run dung (trong giao_dien/), hoặc Dockerfile tự chạy.
const fs = require('fs'), path = require('path');
const NODES = process.env.TTQT_NODES || path.join(__dirname, '..', 'nodes'), RA = path.join(__dirname, 'web', 'sinh');
const DUNG = { 'WF-B': ['Chay_Quy_Tac'], 'WF-C': ['Doc_Thong_Tin_Du_An', 'Doc_Findings', 'Doc_Raw_Chi_Phi_CDT', 'Giai_Nen_Mau', 'Soan_File', 'Dung_Phu_Luc'] };
// mỗi node thành một hàm nhận $, $input, require, Buffer: trang không cần eval (CSP chặn eval)
const maNode = function () {
  let s = '// Sinh từ nodes/ bằng giao_dien/dung.js, không sửa tay\nself.TTQT_NODE = {};\n';
  Object.keys(DUNG).forEach(function (wf) { DUNG[wf].forEach(function (n) { s += 'self.TTQT_NODE.' + n + ' = async function ($, $input, require, Buffer) {\n' + fs.readFileSync(path.join(NODES, wf, n + '.js'), 'utf8') + '\n};\n'; }); });
  return s;
};
module.exports = { maNode: maNode };
if (require.main === module) {
  const eb = require('esbuild');
  fs.rmSync(RA, { recursive: true, force: true }); fs.mkdirSync(path.join(RA, 'chu'), { recursive: true });
  fs.writeFileSync(path.join(RA, 'node.js'), eb.transformSync(maNode(), { minifyWhitespace: true, minifySyntax: true, legalComments: 'none', charset: 'utf8' }).code);
  eb.buildSync({ stdin: { contents: "import { Buffer } from 'buffer/'; import P from 'pizzip'; globalThis.TTQT_VENDOR = { Buffer, PizZip: P };", resolveDir: __dirname }, bundle: true, minify: true, format: 'iife', inject: [path.join(__dirname, 'dem.js')], outfile: path.join(RA, 'vendor.js') });
  let css = '';
  [['be-vietnam-pro', 'Be Vietnam Pro', [['400', 'normal'], ['500', 'normal'], ['600', 'normal'], ['700', 'normal']]], ['tinos', 'Tinos', [['400', 'normal'], ['700', 'normal'], ['400', 'italic']]]].forEach(function (p) {
    const d = path.join(__dirname, 'node_modules', '@fontsource', p[0]);
    p[2].forEach(function (k) {
      const goc = fs.readFileSync(path.join(d, k[0] + (k[1] === 'italic' ? '-italic' : '') + '.css'), 'utf8'); // lấy đúng dải ký tự của gói
      (goc.match(/@font-face\s*{[^}]*}/g) || []).forEach(function (f) {
        const t = (f.match(/files\/([\w-]+\.woff2)/) || [])[1]; if (!t || !/-(vietnamese|latin|latin-ext)-\d/.test(t)) return;
        fs.copyFileSync(path.join(d, 'files', t), path.join(RA, 'chu', t));
        css += "@font-face{font-family:'" + p[1] + "';font-style:" + k[1] + ';font-weight:' + k[0] + ";font-display:swap;src:url(chu/" + t + ") format('woff2');unicode-range:" + (f.match(/unicode-range:\s*([^;}]+)/) || [, 'U+0-10FFFF'])[1].trim() + '}\n';
      });
    });
  });
  fs.writeFileSync(path.join(RA, 'chu.css'), css);
  console.log('Đã dựng web/sinh: ' + fs.readdirSync(RA).map(function (f) { const s = fs.statSync(path.join(RA, f)); return s.isFile() ? f + ' ' + Math.round(s.size / 1024) + ' KB' : f + '/ ' + fs.readdirSync(path.join(RA, f)).length + ' file'; }).join(', '));
}
