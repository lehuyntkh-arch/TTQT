// Kiểm cấu trúc các workflow trong workflows/ (chạy trong CI cùng kiem_cu_phap.js):
// 1. $('Tên node') trong code và biểu thức phải trỏ tới node có thật (renameNode trên n8n không sửa tham chiếu trong code)
// 2. nodes/<WF>/*.js, *.txt khớp đúng code, prompt trong workflows/ (quên chạy npm run tach thì báo)
// 3. Chỉ dùng credentials TTQT đã duyệt; không lưu pinData; không node tắt; mọi node (trừ trigger, ghi chú) có đầu vào
// 4. Khối chọn bảng chi phí giống hệt ở WF-B và WF-C; 5. docs/ban_do_node.md khớp workflows/, docs/muc_luc_ham.md khớp nodes/ (quên chạy npm run ban-do thì báo)
// 6. Code node không có điều kiện theo một hồ sơ cụ thể ('TEST-…', so dossier_id với chuỗi) ngoài chú thích (AGENTS.md, Nguyên tắc số 1 điểm 4)
// 7. Không có chuỗi giống khóa API, token, khóa riêng trong kho; 8. Sheets sau trigger lịch có thử lại; 9. Xoa_<X>_Tinh có nhánh xóa hết
// 10. Khóa miễn phí trước (người dùng chốt 16/12/2026): node Gemini gắn khóa trả phí Gemini_TTQT phải có node <tên>_Free gắn Gemini_TTQT_Free cùng mô hình, cùng lời nhắc,
//     và đường vào node trả phí chỉ đi qua nhánh lỗi của khóa miễn phí (trừ SW-NT Gemini_Tra_Phi: Chon_Bac chọn bậc; WF-L Doc_TXT: không sửa WF-L)
// 11. Lệnh quy trình .claude/commands, .agents/workflows và .agents/skills đúng bằng bản sinh từ lenh/ (npm run dong-bo-lenh)
// 12. AGENTS.md (quy tắc) và CLAUDE.md (bản đồ) không chép trùng câu: quy tắc chỉ ở AGENTS.md
// 13. Node dùng thư viện ngoài (require xlsx, pizzip, exceljs, docxtemplater) có tên trong README.md mục "Phụ thuộc image ttqt-n8n"
// 14. Vòng học từ lỗi (rà soát kho Đ9, Đ12): mọi workflow (trừ WF-E, WF-L) đặt errorWorkflow = WF-E; node Sheets ghi append, appendOrUpdate,
//     update, clear bật thử lại (delete không thử lại: lần đầu đã xóa mà thử lại thì xóa nhầm dòng); append vào tab dữ liệu (Raw_*, Exact_Store, Index_Manifest,
//     Nguon_Von, Von_Theo_Nam, Khoi_Luong, Nghiem_Thu) KHÔNG thử lại (thử lại sau lần ghi đã thành công sinh dòng trùng, cộng hai lần); node đọc Sheets
//     bật thử lại; workflow có trigger lịch không lưu lượt chạy thành công; WF-L không sửa
// 15. Tài liệu (UX/UI Đợt 1, 21/12/2026): liên kết tương đối trong README.md, AGENTS.md, CLAUDE.md, docs/ trỏ tới file có thật; mọi file .md trong docs/,
//     docs/luu_tru/ có tên ở docs/README.md; form n8n có mô tả, khóa dữ liệu từng ô dạng khoa_khong_dau; workflow WF-… có form chuyên viên dùng được nhắc trong docs/huong_dan_van_hanh.md
// 16. Code node bật Execute Once không đọc $input.all() (Execute Once chỉ đưa dòng đầu vào đầu tiên)
const fs = require('fs'), path = require('path');
const { GOC, tenFile, promptCua } = require('../scripts/chung');
const CRED = ['GSheets_TTQT', 'GDrive_TTQT', 'Gemini_TTQT', 'Gemini_TTQT_Free'];
const loi = [];
// Đọc file văn bản, đổi CRLF thành LF: file sửa trên Windows không làm kiểm báo lệch giả (rà soát chuyển Antigravity 21/12/2026)
const docLF = function (f) { return fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); };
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
    Object.keys(n.credentials || {}).forEach(function (k) {
      const c = n.credentials[k] || {};
      const github = wf === 'WF-W' && n.type === 'n8n-nodes-base.httpRequest' &&
        ['Goi_GitHub_Dispatch', 'Goi_GitHub_Dispatch_Thu_Lai', 'Tra_Cuu_PR_GitHub'].includes(n.name) &&
        k === 'httpHeaderAuth' && c.name === 'GitHub_TTQT_PR';
      const khoaHoc = wf === 'WF-Hoc' && n.type === 'n8n-nodes-base.httpRequest' &&
        ['Yeu_Cau_Khoa_Hoc', 'Gia_Han_Khoa_Hoc', 'Tra_Khoa_Hoc'].includes(n.name) &&
        k === 'httpHeaderAuth' && c.name === 'TTQT_HOC_LOCK';
      if (CRED.indexOf(c.name) < 0 && !github && !khoaHoc) loi.push(wf + ' / ' + n.name + ': credential lạ "' + c.name + '"');
    });
    if (n.disabled) loi.push(wf + ' / ' + n.name + ': node đang tắt');
    // 16. Code node bật Execute Once chỉ nhận dòng đầu vào đầu tiên: $input.all() khi đó mất các dòng sau (lỗi WF-E Gom_Loi, phát hiện 21/12/2026)
    if (n.executeOnce && /\$input\.all\(\)/.test(String((n.parameters || {}).jsCode || '').replace(/\/\/[^\n]*/g, ''))) loi.push(wf + ' / ' + n.name + ': bật Execute Once mà đọc $input.all() (chỉ nhận dòng đầu; tắt Execute Once hoặc đọc $(\'Tên node\').all())');
    const laTrigger = /trigger|nodes-base\.webhook$/i.test(n.type) || /stickyNote/.test(n.type);
    if (!laTrigger && !coVao[n.name]) loi.push(wf + ' / ' + n.name + ': không có đầu vào');
    const p = n.parameters || {};
    if (p.jsCode) canCo[tenFile(n.name) + '.js'] = p.jsCode;
    const t = promptCua(p); if (t) canCo[tenFile(n.name) + '.txt'] = t;
  });
  const co = fs.existsSync(thuMuc) ? fs.readdirSync(thuMuc).filter(function (x) { return /\.(js|txt)$/.test(x); }) : [];
  Object.keys(canCo).forEach(function (x) {
    if (co.indexOf(x) < 0) loi.push(wf + ': thiếu nodes/' + wf + '/' + x + ' (chạy npm run tach)');
    else if (docLF(path.join(thuMuc, x)) !== String(canCo[x]).replace(/\r\n/g, '\n')) loi.push(wf + ': nodes/' + wf + '/' + x + ' khác code trong workflows/' + f);
  });
  co.forEach(function (x) { if (!(x in canCo)) loi.push(wf + ': nodes/' + wf + '/' + x + ' không còn node tương ứng'); });
});
// 4. Khối chọn bảng chi phí (// <chon-bang> ... // </chon-bang>) giống hệt ở WF-B Chay_Quy_Tac và WF-C Doc_Raw_Chi_Phi_CDT; khối <ooxml> ở SW-KT Doc_File, Ap_Sua, SW-KM Tom_Bo_Mau; khối <manh-sach> ở WF-0 Doc_Exact_Store, SW-NT Lap_Ke_Hoach, WF-R Gom_Ngu_Canh, WF-U Lap_Ke_Hoach
(function () {
  const khoi = function (f) { const p = path.join(GOC, 'nodes', f); if (!fs.existsSync(p)) return null; const s = fs.readFileSync(p, 'utf8'); const a = s.indexOf('// <chon-bang>'), b = s.indexOf('// </chon-bang>'); return a < 0 || b < 0 ? null : s.slice(s.indexOf('\n', a), b); };
  const b = khoi('WF-B/Chay_Quy_Tac.js'), c = khoi('WF-C/Doc_Raw_Chi_Phi_CDT.js');
  if (b === null || c === null) loi.push('thiếu khối <chon-bang> ở WF-B Chay_Quy_Tac hoặc WF-C Doc_Raw_Chi_Phi_CDT');
  else if (b !== c) loi.push('khối chọn bảng chi phí ở WF-B Chay_Quy_Tac và WF-C Doc_Raw_Chi_Phi_CDT khác nhau: sửa cả hai');
  // Khối hàm đọc/sửa OOXML (// <ooxml> ... // </ooxml>) giống hệt ở SW-KT Doc_File, Ap_Sua và SW-KM Tom_Bo_Mau
  const kh = function (f) { const p = path.join(GOC, 'nodes', f); if (!fs.existsSync(p)) return null; const s = fs.readFileSync(p, 'utf8'); const a = s.indexOf('// <ooxml>'), e = s.indexOf('// </ooxml>'); return a < 0 || e < 0 ? null : s.slice(a, e); };
  const d = kh('SW-KT/Doc_File.js'), f = kh('SW-KT/Ap_Sua.js');
  if ((d === null) !== (f === null)) loi.push('thiếu khối <ooxml> ở SW-KT Doc_File hoặc Ap_Sua');
  else if (d !== f) loi.push('khối <ooxml> ở SW-KT Doc_File và Ap_Sua khác nhau: sửa cả hai');
  const t = kh('SW-KM/Tom_Bo_Mau.js');
  if (t === null) loi.push('thiếu khối <ooxml> ở SW-KM Tom_Bo_Mau');
  else if (d !== null && t !== d) loi.push('khối <ooxml> ở SW-KM Tom_Bo_Mau khác SW-KT Doc_File: chép lại cho giống hệt');
  const lt = kh('WF-LT/Doi_Chieu.js');
  if (lt === null) loi.push('thiếu khối <ooxml> ở WF-LT Doi_Chieu');
  else if (d !== null && lt !== d) loi.push('khối <ooxml> ở WF-LT Doi_Chieu khác SW-KT Doc_File: chép lại cho giống hệt');
  // Khối lọc mảnh Exact_Store trùng (// <manh-sach>) giống hệt ở mọi node ghép mảnh
  const km = function (f) { const p = path.join(GOC, 'nodes', f); if (!fs.existsSync(p)) return null; const s = fs.readFileSync(p, 'utf8'); const a = s.indexOf('// <manh-sach>'), e = s.indexOf('// </manh-sach>'); return a < 0 || e < 0 ? null : s.slice(a, e); };
  const dsM = ['WF-0/Doc_Exact_Store.js', 'SW-NT/Lap_Ke_Hoach.js', 'WF-R/Gom_Ngu_Canh.js', 'WF-U/Lap_Ke_Hoach.js'], m0 = km(dsM[0]);
  dsM.forEach(function (f) { const m = km(f); if (m === null) loi.push('thiếu khối <manh-sach> ở ' + f); else if (m0 !== null && m !== m0) loi.push('khối <manh-sach> ở ' + f + ' khác WF-0/Doc_Exact_Store.js: chép lại cho giống hệt'); });
})();
// 5. Bản đồ node tự sinh khớp workflows/
(function () {
  const bd = require('../scripts/ban_do');
  if (!fs.existsSync(bd.FILE) || docLF(bd.FILE) !== bd.noiDung().replace(/\r\n/g, '\n')) loi.push('docs/ban_do_node.md không khớp workflows/: chạy npm run tach');
  const ml = require('../scripts/muc_luc_ham');
  if (!fs.existsSync(ml.FILE) || docLF(ml.FILE) !== ml.noiDung().replace(/\r\n/g, '\n')) loi.push('docs/muc_luc_ham.md không khớp nodes/: chạy npm run ban-do');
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
// 8. Node Google Sheets nối thẳng sau trigger lịch phải bật thử lại (lỗi 500, DNS tạm thời của Google làm dừng lượt chạy theo lịch)
// 9. Cụm xóa dòng cũ Xoa_<X>_Tinh phải có nhánh xóa hết (xoa_het → If → Sheets clear giữ tiêu đề): Sheets từ chối xóa mọi dòng không cố định
(function () {
  fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).forEach(function (f) {
    const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8'));
    const wf = w.name.split('_')[0], ten = {}; w.nodes.forEach(function (n) { ten[n.name] = n; });
    const sau = function (x) { const o = []; ((((w.connections || {})[x] || {}).main) || []).forEach(function (c) { (c || []).forEach(function (t) { o.push(t.node); }); }); return o; };
    w.nodes.filter(function (n) { return /scheduleTrigger/.test(n.type); }).forEach(function (t) {
      sau(t.name).forEach(function (x) { const n = ten[x]; if (n && /googleSheets/.test(n.type) && !n.retryOnFail) loi.push(wf + ' / ' + x + ': node Sheets ngay sau trigger lịch chưa bật thử lại (Retry On Fail)'); });
    });
    w.nodes.filter(function (n) { return /^Xoa_.+_Tinh$/.test(n.name); }).forEach(function (n) {
      if (String((n.parameters || {}).jsCode || '').indexOf('xoa_het') < 0) { loi.push(wf + ' / ' + n.name + ': thiếu nhánh xóa hết (xoa_het), xem Xoa_KL_Tinh'); return; }
      // Trong 2 bước sau node phải có Sheets clear
      const b1 = sau(n.name), b2 = [].concat.apply([], b1.map(sau));
      if (!b1.concat(b2).some(function (x) { const m = ten[x]; return m && /googleSheets/.test(m.type) && (m.parameters || {}).operation === 'clear'; })) loi.push(wf + ' / ' + n.name + ': có xoa_het nhưng không nối tới node Sheets làm trống tab (clear)');
    });
  });
})();
(function () {
  const BO_QUA = ['SW-NT/Gemini_Tra_Phi', 'WF-L/Doc_TXT'];
  fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).forEach(function (f) {
    const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8'));
    const wf = w.name.split('_')[0], ten = {}; w.nodes.forEach(function (n) { ten[n.name] = n; });
    const truoc = function (x) { const o = []; Object.keys(w.connections || {}).forEach(function (s) { ((w.connections[s] || {}).main || []).forEach(function (c) { (c || []).forEach(function (t) { if (t.node === x) o.push(s); }); }); }); return o; };
    w.nodes.filter(function (n) { return /googleGemini/.test(n.type) && n.credentials && Object.keys(n.credentials).some(function (k) { return (n.credentials[k] || {}).name === 'Gemini_TTQT'; }); }).forEach(function (n) {
      if (BO_QUA.indexOf(wf + '/' + n.name) >= 0) return;
      const f2 = ten[n.name + '_Free'];
      if (!f2) { loi.push(wf + ' / ' + n.name + ': gọi thẳng khóa trả phí, thiếu node ' + n.name + '_Free (khóa miễn phí trước)'); return; }
      const cr = Object.keys(f2.credentials || {}).map(function (k) { return (f2.credentials[k] || {}).name; });
      if (cr.indexOf('Gemini_TTQT_Free') < 0) loi.push(wf + ' / ' + n.name + '_Free: không gắn Gemini_TTQT_Free');
      const p = n.parameters || {}, q = f2.parameters || {};
      if (JSON.stringify(p.modelId) !== JSON.stringify(q.modelId)) loi.push(wf + ' / ' + n.name + '_Free: mô hình khác node trả phí');
      const thamChieu = "={{ $('" + n.name + "').params.text }}";
      if (p.text !== undefined && q.text !== p.text && q.text !== thamChieu) loi.push(wf + ' / ' + n.name + '_Free: lời nhắc khác node trả phí');
      if (JSON.stringify(p.messages) !== JSON.stringify(q.messages)) loi.push(wf + ' / ' + n.name + '_Free: messages khác node trả phí');
      // Node trả phí chỉ nhận đầu vào từ nhánh lỗi của khóa miễn phí (Free_Loi…, Re_Free_…)
      truoc(n.name).forEach(function (s) { if (!/^(Free_Loi|Re_Free_)/.test(s)) loi.push(wf + ' / ' + n.name + ': nhận đầu vào thẳng từ ' + s + ', không qua nhánh lỗi khóa miễn phí'); });
    });
  });
})();
// 11. Lệnh hai trợ lý sinh từ một nguồn lenh/ và kiểm frontmatter skill nền tảng độc lập
(function () {
  const { sinh, dangCo, SKILL_DOC_LAP } = require('../scripts/dong_bo_lenh');
  const ra = sinh();
  Object.keys(ra).forEach(function (p) {
    const f = path.join(GOC, p);
    if (!fs.existsSync(f)) loi.push(p + ': chưa sinh, chạy npm run dong-bo-lenh');
    else if (docLF(f) !== ra[p]) loi.push(p + ': khác bản sinh từ lenh/ (sửa ở lenh/ rồi chạy npm run dong-bo-lenh)');
  });
  dangCo().forEach(function (p) { if (!ra[p]) loi.push(p + ': không có nguồn ở lenh/ (thêm vào lenh/ hoặc xóa)'); });
  (SKILL_DOC_LAP || []).forEach(function (ten) {
    const p = path.join('.agents', 'skills', ten, 'SKILL.md');
    const f = path.join(GOC, p);
    if (!fs.existsSync(f)) { loi.push(p + ': thiếu skill nền tảng độc lập'); return; }
    const m = /^---\n([\s\S]*?)\n---\n/.exec(docLF(f));
    if (!m) { loi.push(p + ': thiếu YAML frontmatter --- ... ---'); return; }
    const mName = /^name:\s*(.+?)\s*$/m.exec(m[1]);
    const mDesc = /^description:\s*(.+?)\s*$/m.exec(m[1]);
    if (!mName || mName[1] !== ten) loi.push(p + ': frontmatter name phải đúng "' + ten + '"');
    if (!mDesc || !mDesc[1]) loi.push(p + ': frontmatter thiếu description');
  });
})();

// 12. Câu dài (từ 60 ký tự) có ở cả AGENTS.md và CLAUDE.md: quy tắc chép trùng
(function () {
  const cau = function (f) { return fs.readFileSync(path.join(GOC, f), 'utf8').split('\n').map(function (d) { return d.replace(/^\s*(?:[-*]|\d+\.)\s+/, '').trim(); }).filter(function (d) { return d.length >= 60 && !/^\|/.test(d); }); };
  const a = {}; cau('AGENTS.md').forEach(function (d) { a[d] = true; });
  cau('CLAUDE.md').forEach(function (d) { if (a[d]) loi.push('CLAUDE.md chép trùng câu của AGENTS.md: "' + d.slice(0, 80) + '…" (quy tắc chỉ để ở AGENTS.md)'); });
})();

// 13. Node cần image ttqt-n8n phải có trong danh sách README.md
(function () {
  const rm = fs.readFileSync(path.join(GOC, 'README.md'), 'utf8'), i = rm.indexOf('## Phụ thuộc image ttqt-n8n');
  const muc = i < 0 ? '' : rm.slice(i, rm.indexOf('\n## ', i + 1) < 0 ? undefined : rm.indexOf('\n## ', i + 1));
  if (!muc) { loi.push('README.md thiếu mục "Phụ thuộc image ttqt-n8n"'); return; }
  fs.readdirSync(path.join(GOC, 'nodes')).forEach(function (wf) {
    fs.readdirSync(path.join(GOC, 'nodes', wf)).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) {
      const code = fs.readFileSync(path.join(GOC, 'nodes', wf, f), 'utf8');
      if (/require\(\s*['"](xlsx|pizzip|exceljs|docxtemplater)['"]/.test(code) && muc.indexOf('`' + wf + '/' + f.replace(/\.js$/, '') + '`') < 0) loi.push('nodes/' + wf + '/' + f + ': dùng thư viện ngoài, chưa có trong README.md mục "Phụ thuộc image ttqt-n8n"');
    });
  });
})();
// 14. errorWorkflow = WF-E, thử lại node ghi Sheets
(function () {
  // Tab dữ liệu mà đọc lại KHÔNG lọc dòng trùng (chonBangCP cộng mọi dòng cùng ref_id): append vào đây không thử lại (20/12/2026).
  const TAB_DU_LIEU = ['Index_Manifest', 'Exact_Store', 'Raw_Phap_Ly', 'Raw_Hop_Dong', 'Raw_Chi_Phi_CDT', 'Nguon_Von', 'Von_Theo_Nam', 'Khoi_Luong', 'Nghiem_Thu'];
  // Có thử lại từ trước rà soát kho (lỗi 429 hạn mức): giữ, nơi đọc lọc mảnh trùng (khối <manh-sach>; người dùng chốt 20/12/2026).
  const CU_THU_LAI = ['WF-U/Ghi_Exact_Store'];
  const ds = fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).map(function (f) { return JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8')); });
  const e = ds.filter(function (w) { return /^WF-E_/.test(w.name); })[0];
  if (!e) { loi.push('thiếu workflows/WF-E_*.json (vòng học từ lỗi)'); return; }
  ds.forEach(function (w) {
    const wf = w.name.split('_')[0];
    if (wf === 'WF-L') return;
    if (wf !== 'WF-E' && ((w.settings || {}).errorWorkflow) !== e.id) loi.push(wf + ': chưa đặt errorWorkflow = WF-E (' + e.id + ') trong Settings');
    // Workflow chạy theo lịch: không lưu dữ liệu lượt chạy thành công (mỗi lượt chứa cả tab đã đọc, cơ sở dữ liệu n8n phình to; rà soát kho 20/12/2026)
    if (w.nodes.some(function (n) { return /scheduleTrigger/.test(n.type); }) && (w.settings || {}).saveDataSuccessExecution !== 'none') loi.push(wf + ': có trigger lịch, Settings phải đặt Save successful production executions = Do not save (saveDataSuccessExecution none)');
    w.nodes.forEach(function (n) {
      if (!/googleSheets/.test(n.type)) return;
      const op = (n.parameters || {}).operation, tab = String(((n.parameters || {}).sheetName || {}).value || '');
      // Đọc thử lại luôn an toàn (không ghi gì); tab lớn dần thì lỗi tạm thời của Google hay gặp hơn (rà soát kho 20/12/2026)
      if ((!op || op === 'read') && !n.retryOnFail) loi.push(wf + ' / ' + n.name + ': node đọc Sheets chưa bật thử lại (3 lần, 5 s)');
      if (op === 'append' && (TAB_DU_LIEU.indexOf(tab) >= 0 || (wf === 'WF-LT' && n.name === 'Chep_Log_Nam') || (wf === 'WF-B' && n.name === 'Luu_Lich_Su_R09'))) {
        if (n.retryOnFail && CU_THU_LAI.indexOf(wf + '/' + n.name) < 0) loi.push(wf + ' / ' + n.name + ': append vào tab dữ liệu ' + tab + ' không được bật thử lại (lần ghi đầu đã ghi mà báo lỗi thì thử lại sinh dòng trùng, số liệu cộng hai lần)');
      } else if (['append', 'appendOrUpdate', 'update', 'clear'].indexOf(op) >= 0 && !n.retryOnFail) loi.push(wf + ' / ' + n.name + ': node ghi Sheets chưa bật thử lại (3 lần, 5 s)');
    });
  });
})();

// 15. Tài liệu: liên kết không gãy, mục lục docs/ đủ file, form có mô tả, hướng dẫn nhắc đủ workflow có form
(function () {
  const dsMd = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'KIEN_TRUC.md'];
  (function quet(d) {
    fs.readdirSync(path.join(GOC, d), { withFileTypes: true }).forEach(function (e) {
      const r = d + '/' + e.name;
      if (e.isDirectory()) quet(r); else if (/\.md$/.test(e.name)) dsMd.push(r);
    });
  })('docs');
  dsMd.forEach(function (f) {
    const nd = docLF(path.join(GOC, f)).replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    const re = /\]\(([^)\s]+)\)/g; let m;
    while ((m = re.exec(nd))) {
      const dich = m[1].split('#')[0];
      if (!dich || /^[a-z]+:/i.test(dich)) continue;
      if (!fs.existsSync(path.join(GOC, path.dirname(f), decodeURIComponent(dich)))) loi.push(f + ': liên kết gãy (' + m[1] + ')');
    }
  });
  const mucLuc = docLF(path.join(GOC, 'docs', 'README.md'));
  ['docs', 'docs/luu_tru'].forEach(function (d) {
    fs.readdirSync(path.join(GOC, d)).filter(function (x) { return /\.md$/.test(x) && x !== 'README.md'; }).forEach(function (x) {
      const r = path.posix.relative('docs', d + '/' + x);
      if (mucLuc.indexOf('(' + r + ')') < 0) loi.push('docs/README.md: thiếu dòng cho ' + d + '/' + x + ' (mục lục tài liệu)');
    });
  });
  // Workflow có form mà chuyên viên không dùng: SW- (do workflow khác gọi), WF-L (không chạy lại), WF-LT (bản nháp, đưa vào hướng dẫn khi publish)
  const BO_QUA = ['WF-L', 'WF-LT'];
  const hd = docLF(path.join(GOC, 'docs', 'huong_dan_van_hanh.md'));
  fs.readdirSync(path.join(GOC, 'workflows')).filter(function (f) { return /\.json$/.test(f); }).forEach(function (f) {
    const w = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', f), 'utf8')), wf = w.name.split('_')[0];
    const forms = w.nodes.filter(function (n) { return /formTrigger/.test(n.type); });
    forms.forEach(function (n) { if (!String((n.parameters || {}).formDescription || '').trim()) loi.push(wf + ' / ' + n.name + ': form chưa có mô tả (formDescription)'); });
    // Khóa dữ liệu của ô: bản 2.4+ là fieldName (không có thì fieldLabel), bản cũ hơn luôn là fieldLabel. Nhãn tiếng Việt mà khóa rơi vào nhãn thì code đọc khóa cũ hỏng (UX Đợt 2, 21/12/2026)
    forms.forEach(function (n) {
      (((n.parameters || {}).formFields || {}).values || []).forEach(function (v) {
        if (v.fieldType === 'html' || v.fieldType === 'hiddenField') return;
        const khoa = (n.typeVersion >= 2.4 && v.fieldName) ? v.fieldName : (v.fieldLabel || '');
        if (!/^[a-z0-9_]+$/.test(khoa)) loi.push(wf + ' / ' + n.name + ': ô "' + (v.fieldLabel || '') + '" có khóa dữ liệu "' + khoa + '" không phải dạng khoa_khong_dau' + (n.typeVersion >= 2.4 ? ' (đặt fieldName = khóa cũ)' : ' (form ' + n.typeVersion + ': nhãn là khóa, không đổi nhãn)'));
      });
    });
    if (forms.length && /^WF-/.test(wf) && BO_QUA.indexOf(wf) < 0 && !new RegExp('\\b' + wf.replace(/-/g, '\\-') + '\\b').test(hd)) loi.push('docs/huong_dan_van_hanh.md: chưa nhắc ' + wf + ' (workflow có form chuyên viên dùng)');
  });
})();

loi.forEach(function (x) { console.log('LỖI ' + x); });
console.log('Kiểm cấu trúc workflow: ' + (loi.length ? loi.length + ' lỗi' : 'không lỗi'));
process.exit(loi.length ? 1 : 0);
