// Máy tính bản nháp phụ lục: chạy NGUYÊN mã node WF-B (Chay_Quy_Tac) và WF-C (Soan_File, Dung_Phu_Luc…) trên dữ liệu hồ sơ, trong Web Worker.
// TTQT_NODE do giao_dien/dung.js sinh từ nodes/, không chép tay: sửa quy tắc trong kho rồi dựng lại là bản nháp đổi theo.
// Không ghi gì ra ngoài. Bản chính thức vẫn do WF-C1 xuất.
(function (G) {
  const { Buffer: Buf, PizZip } = G.TTQT_VENDOR, NODE = G.TTQT_NODE;
  let H = null, MAU = {};
  function dat(ho) { H = ho; MAU = {}; Object.keys(H.mau || {}).forEach(function (k) { MAU[k] = Buf.from(H.mau[k], 'base64'); }); }
  const S = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
  const wrap = function (a) { return a.map(function (j) { return j && j.json ? j : { json: j }; }); };
  const cp = function (a) { return a.map(function (r) { return Object.assign({}, r); }); };
  const mk = function (KQ) { return function (n) { const a = KQ[n]; if (!a) throw new Error('Node chưa chạy: ' + n); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; }, item: a[0] }; }; };
  const chay = async function (KQ, ten, inp) {
    const h = { getBinaryDataBuffer: async function (i, k) { return Buf.from(inp[i].binary[k || 'data']._buf); }, prepareBinaryData: async function (b, f, m) { return { _buf: Buf.from(b), fileName: f, mimeType: m }; } };
    const lookup = mk(KQ); lookup.nguonPL = KQ.nguonPL; lookup.canhBaoNhap = msg => KQ.canhBaoNhap(msg);
    const r = await NODE[ten].call({ helpers: h }, lookup, { all: function () { return inp; }, first: function () { return inp[0] || { json: {} }; } }, function () { return PizZip; }, Buf);
    return (KQ[ten] = wrap(r || []));
  };
  async function wfB(raw, fd) {
    const KQ = { Form_Ma_Ho_So: wrap([{ dossier_id: H.did }]), Doc_TTDA_Tho: wrap(cp(H.ttda)), Doc_Raw_Chi_Phi_CDT: wrap(cp(raw)), Doc_Nguon_Von: wrap(cp(H.nv)), Doc_Von_Theo_Nam: wrap(cp(H.vtn)), Doc_Findings_Cu: wrap(cp(fd)) };
    await chay(KQ, 'Doc_Thong_Tin_Du_An', []);
    const ra = (await chay(KQ, 'Chay_Quy_Tac', [])).map(function (i) { return i.json; }), raw2 = cp(raw);
    ra.forEach(function (u) { if (u._dich !== 'raw') return; const r = raw2.find(function (x) { return x.row_number === u.row_number; }); if (r) Object.keys(u).forEach(function (k) { if (k !== '_dich' && k !== 'row_number') r[k] = u[k]; }); });
    const fs = ra.filter(function (x) { return x._dich === 'finding'; }), co = {}; fs.forEach(function (f) { co[f.finding_id] = 1; });
    // R13 (khối lượng) do node Doi_Chieu_KL tạo, không tính lại ở đây: giữ dòng đang có trong Findings
    fd.forEach(function (f) { if (f.rule_id === 'R13' && !co[f.finding_id]) fs.push(Object.assign({}, f)); });
    return { findings: fs, lock: ra.filter(function (x) { return x._dich === 'lock'; }).map(function (x) { return Object.assign({ dossier_id: H.did }, x); }), raw: raw2 };
  }
  // quyet: [{ids, status, y, noi_dung, so:{row_number, truong, gia_tri}|null, dong:[dòng Findings]}]; đè lên status, ý kiến đang có ở Findings
  async function tinh(quyet) {
    const raw = cp(H.raw), cu = cp(H.findings || []), theo = {}; cu.forEach(function (f) { theo[f.finding_id] = f; });
    cu.forEach(function (f) { const y = S(f.y_kien_cv); if (y && S(f.ai_da_ra) !== y) { f.ai_da_ra = y; f.ai_noi_dung_bc = y; f.status = 'Ý kiến riêng'; } });
    quyet.forEach(function (q) {
      if (q.so) { const r = raw.find(function (x) { return x.row_number === q.so.row_number; }); if (r) r[q.so.truong] = q.so.gia_tri; }
      q.ids.forEach(function (id) {
        let f = theo[id]; if (!f) { f = Object.assign({}, (q.dong || []).find(function (d) { return d.finding_id === id; })); if (!f.finding_id) return; theo[id] = f; cu.push(f); }
        Object.assign(f, { dossier_id: H.did, status: q.status, y_kien_cv: q.y || '', ai_noi_dung_bc: q.noi_dung || q.y || '', ai_da_ra: q.y || '' });
      });
    });
    let b;
    try {
      b = await wfB(raw, cu);
      b = await wfB(b.raw, b.findings);
    } catch (e) {
      // Quyết định cũ thiếu nửa cặp vẫn cần hiển thị để chuyên viên rà soát.
      if (!/^R12:/.test(e && e.message)) throw e;
      return { lock: {}, sheets: [], buf: null, loi: e.message, findings: cu };
    }
    const lock = {}; b.lock.forEach(function (l) { lock[l.key] = l.value_vnd; });
    const ra = { lock: lock, sheets: [], buf: null, loi: '', findings: b.findings.map(function (f) { const o = {}; ['finding_id', 'rule_id', 'severity', 'message', 'can_quyet', 'amount_vnd', 'status', 'y_kien_cv', 'evidence_refs', 'package_id'].forEach(function (k) { o[k] = f[k]; }); return o; }) };
    try { ra.buf = await phuLuc(b, msg => { ra.canhBao = [ra.canhBao, msg].filter(Boolean).join(" "); }); ra.sheets = docXlsx(ra.buf);
      const pl = b.nguonPL && ra.sheets.find(s => s.ten === b.nguonPL.ten);
      if (pl) {
        const rows = new Map(pl.hang.map(r => [r.r, r.o]));
        for (const [r, c, ids] of b.nguonPL.ds) {
          const cell = (rows.get(r) || []).find(o => o.c === c);
          if (cell && ids?.length) cell.tep = ids.filter(id => typeof id === 'string' && /^[A-Za-z0-9_-]{10,100}$/.test(id));
        }
      }
      if (!ra.sheets.length) throw new Error('File phụ lục dựng ra không có sheet nào. Kiểm tra mẫu phụ lục (.xlsx) trong 03_Mau_bieu.'); } catch (e) { ra.buf = null; ra.loi = String(e && e.message || e); }
    return ra;
  }
  async function phuLuc(b, canhBaoNhap) {
    if (H.loi_mau) throw new Error('Chưa lấy được file mẫu: ' + H.loi_mau);
    // dòng chưa quyết: WF-C thật dừng lại; bản nháp giữ status Mới để câu chữ mang [CẦN KIỂM TRA]
    const moi = {}, tho = b.findings.map(function (f) { const o = Object.assign({ dossier_id: H.did }, f); if (!S(o.y_kien_cv) && (!o.status || o.status === 'Mới')) { moi[o.finding_id] = 1; o.status = 'Chấp nhận'; } return o; });
    // bảng chi phí nhiều bản: chuyên viên đã chọn thì giữ lựa chọn; chưa chọn bảng nào mà còn dòng Mới thì tạm lấy bảng ĐANG DÙNG (khớp Locked_Numbers) để xem trước bản nháp (WF-C thật vẫn chặn)
    const dsBang = tho.filter(function (o) { return /\|R09\|bang-chi-phi\|/.test(o.finding_id); });
    dsBang.forEach(function (o) { if (moi[o.finding_id]) o.status = 'Mới'; });
    if (dsBang.length > 1 && !dsBang.some(function (o) { return o.status === 'Chấp nhận'; }) && dsBang.some(function (o) { return moi[o.finding_id]; })) {
      const lk = b.lock.find(function (l) { return l.key === 'cdt_total'; });
      const refLk = lk ? (String(lk.source_refs || '').match(/^Raw_Chi_Phi_CDT ([^ ]+)$/) || [])[1] : null;
      const tam = (refLk && dsBang.find(function (o) { return o.evidence_refs === refLk; })) || dsBang.find(function (o) { return /ĐANG DÙNG/.test(o.message || ''); }) || dsBang[0];
      if (tam) tam.status = 'Chấp nhận';
    }
    const KQ = { Form_Ma_Ho_So: wrap([{ dossier_id: H.did, che_do: 'phu_luc' }]), Doc_TTDA_Tho: wrap(cp(H.ttda)), Doc_Raw_CP_Tho: wrap(cp(b.raw)), Doc_Nguon_Von: wrap(cp(H.nv)), Doc_Von_Theo_Nam: wrap(cp(H.vtn)), Doc_Raw_Phap_Ly: wrap(cp(H.phap_ly || [])), Doc_Raw_Hop_Dong: wrap(cp(H.hop_dong || [])), Doc_Locked_Numbers: wrap(b.lock), Doc_Nghiem_Thu: wrap(cp(H.nghiem_thu || [])), Doc_Findings_Tho: wrap(tho), Chon_Mau: wrap(cp(H.chon_mau)) };
    await chay(KQ, 'Doc_Thong_Tin_Du_An', []);
    KQ.Doc_Findings_Tho = wrap(tho.filter(function (o) { return o.status !== 'Mới'; }));
    await chay(KQ, 'Doc_Findings', KQ.Doc_Findings_Tho);
    KQ.Doc_Findings.forEach(function (i) { if (moi[i.json.finding_id]) i.json.status = 'Mới'; });
    KQ.nguonPL = (ten, ds) => { b.nguonPL = { ten, ds }; };
    KQ.canhBaoNhap = canhBaoNhap;
    await chay(KQ, 'Doc_Raw_Chi_Phi_CDT', []);
    const tai = KQ.Chon_Mau.map(function (i) { if (!MAU[i.json.file_id]) throw new Error('Thiếu file mẫu ' + i.json.vai_tro); return { json: Object.assign({}, i.json), binary: { data: { _buf: MAU[i.json.file_id], fileName: i.json.file_id } } }; });
    KQ.Tai_Mau = tai;
    const g = await chay(KQ, 'Giai_Nen_Mau', tai), s = await chay(KQ, 'Soan_File', g), d = await chay(KQ, 'Dung_Phu_Luc', s);
    const pl = d.find(function (i) { return i.json.vai_tro === 'PL' || /\.xlsx$/i.test(((i.binary || {}).data || {}).fileName || ''); });
    if (!pl) throw new Error('Không dựng được file phụ lục');
    return pl.binary.data._buf;
  }
  // Đọc file .xlsx vừa dựng thành ô có kiểu để vẽ lên màn hình
  const xun = function (s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (a, n) { return String.fromCodePoint(+n); }).replace(/&amp;/g, '&'); };
  const at = function (t, k) { const m = t.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; };
  const chu = function (x) { let s = '', m; const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; x = x.replace(/<rPh\b[\s\S]*?<\/rPh>/g, ''); while ((m = re.exec(x))) s += xun(m[1]); return s; };
  const cot = function (r) { let n = 0; r.replace(/\d+/, '').split('').forEach(function (c) { n = n * 26 + c.charCodeAt(0) - 64; }); return n; };
  const chuCot = function (n) { let s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  const cong = function (b) { let t = 0; b.replace(/\(0-([\d.]+)\)/g, '~$1').replace(/([+-]?)\s*(~?)([\d.]+)/g, function (a, d, am, so) { t += (d === '-' ? -1 : 1) * (am ? -1 : 1) * Number(so); return ''; }); return t; };
  function docXlsx(buf) {
    const z = new PizZip(buf), T = function (p) { const f = z.file(p); return f ? f.asText() : ''; };
    const ss = (T('xl/sharedStrings.xml').match(/<si>[\s\S]*?<\/si>|<si\/>/g) || []).map(chu), st = T('xl/styles.xml');
    const phan = function (t) { const m = st.match(new RegExp('<' + t + '\\b[^>]*>([\\s\\S]*?)</' + t + '>')); return m ? m[1] : ''; };
    const font = (phan('fonts').match(/<font\b[^>]*?(?:\/>|>[\s\S]*?<\/font>)/g) || []).map(function (f) { return { b: /<b(\s*\/>|\s+val="1")/.test(f), i: /<i(\s*\/>|\s+val="1")/.test(f) }; });
    const nf = {}; (phan('numFmts').match(/<numFmt\b[^>]*>/g) || []).forEach(function (n) { nf[at(n, 'numFmtId')] = xun(at(n, 'formatCode') || ''); });
    const xf = (phan('cellXfs').match(/<xf\b[^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g) || []).map(function (x) { const id = +at(x, 'numFmtId'), f = font[+at(x, 'fontId')] || {}, a = (x.match(/<alignment\b[^>]*>/) || [''])[0]; return { b: f.b, i: f.i, h: at(a, 'horizontal') || '', ngay: (id >= 14 && id <= 17) || /[dy]/i.test((nf[id] || '').replace(/"[^"]*"|\[[^\]]*\]/g, '')), k: +at(x, 'borderId') > 0 }; });
    const rel = {}; (T('xl/_rels/workbook.xml.rels').match(/<Relationship\b[^>]*>/g) || []).forEach(function (r) { rel[at(r, 'Id')] = at(r, 'Target'); });
    return (T('xl/workbook.xml').match(/<sheet\b[^>]*>/g) || []).map(function (s) {
      const p = rel[(s.match(/\s\w+:id="([^"]*)"/) || [])[1]], x = T(p[0] === '/' ? p.slice(1) : 'xl/' + p), gop = {}, che = {};
      (x.match(/<mergeCell\b[^>]*>/g) || []).forEach(function (m) { const a = at(m, 'ref').split(':'); if (!a[1]) return; const r1 = +a[0].replace(/\D/g, ''), r2 = +a[1].replace(/\D/g, ''), c1 = cot(a[0]), c2 = cot(a[1]); gop[r1 + ',' + c1] = [r2 - r1 + 1, c2 - c1 + 1]; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) che[r + ',' + c] = 1; });
      const cols = []; (x.match(/<col\b[^>]*>/g) || []).forEach(function (c) { for (let k = +at(c, 'min'); k <= Math.min(+at(c, 'max'), 12); k++) cols[k] = at(c, 'hidden') === '1' ? 0 : +at(c, 'width'); });
      const hang = [], tri = {}, ct = {}, choTinh = []; let max = 1;
      (x.match(/<row\b[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g) || []).forEach(function (rw) {
        const n = +at(rw.match(/^<row\b[^>]*>/)[0], 'r'), o = [];
        (rw.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
          const mo = c.match(/^<c\b[^>]*>/)[0], k = cot(at(mo, 'r')), t = at(mo, 't') || 'n', f = xf[+(at(mo, 's') || 0)] || {}; if (che[n + ',' + k] || k > 12) return;
          const v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1], f0 = (c.match(/<f\b[^>]*>([^<]*)<\/f>/) || [])[1], dc = at(mo, 'r'); let s0 = '', so = null;
          if (t === 's') s0 = v == null ? '' : ss[+v] || ''; else if (t === 'inlineStr') s0 = chu(c); else if (v != null && t === 'n') { so = Number(v); if (f.ngay) { s0 = new Date(Math.round((so - 25569) * 864e5)).toISOString().slice(0, 10).split('-').reverse().join('/'); so = null; } } else s0 = v == null ? '' : xun(v);
          if (so !== null) tri[dc] = so; const tinhO = f0 && v == null; if (tinhO) ct[dc] = xun(f0);
          if (s0 || so !== null || f.k || tinhO) { if (tinhO) choTinh.push([dc, o.length, o]); o.push({ c: k, t: s0, n: so, b: f.b ? 1 : 0, i: f.i ? 1 : 0, h: f.h, k: f.k ? 1 : 0, g: gop[n + ',' + k] || null }); if (k > max && (s0 || so !== null || tinhO)) max = k; }
        });
        if (o.length) hang.push({ r: n, o: o });
      });
      // công thức chưa có giá trị lưu sẵn (Excel tính khi mở): tính tổng, cộng, trừ trong cùng sheet; dạng khác để trống
      const dang = {}, giaTri = function (dc) {
        if (dc in tri) return tri[dc]; if (!ct[dc] || dang[dc]) return 0; dang[dc] = 1;
        const b = ct[dc].replace(/\$/g, '').replace(/SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)/g, function (a, c1, r1, c2, r2) { let t = 0; for (let x = +r1; x <= +r2; x++) for (let y = cot(c1); y <= cot(c2); y++) t += giaTri(chuCot(y) + x) || 0; return t < 0 ? '(0-' + -t + ')' : String(t); }).replace(/[A-Z]+\d+/g, function (d) { const t = giaTri(d) || 0; return t < 0 ? '(0-' + -t + ')' : String(t); });
        tri[dc] = /^[\d.+\-() ]+$/.test(b) ? cong(b) : null; return tri[dc];
      };
      choTinh.forEach(function (c) { const g = giaTri(c[0]); if (g !== null) c[2][c[1]].n = g; });
      for (let k = hang.length - 1; k >= 0; k--) if (!hang[k].o.some(function (e) { return e.t || e.n !== null; })) hang.splice(k, 1);
      return { ten: xun(at(s, 'name')), cols: cols, max: max, hang: hang };
    });
  }
  G.TTQT_MAY = { dat: dat, tinh: tinh };
  if (typeof importScripts === 'function') {
    let hang = Promise.resolve();
    G.onmessage = function (e) {
      const m = e.data;
      hang = hang.then(async function () {
        try {
          if (m.ho_so) { dat(m.ho_so); G.postMessage({ id: m.id, kq: true }); return; }
          const k = await tinh(m.quyet), b = k.buf; delete k.buf; if (m.file && b) k.file = new Uint8Array(b);
          G.postMessage({ id: m.id, kq: k });
        } catch (l) { G.postMessage({ id: m.id, loi: String(l && l.message || l) }); }
      });
    };
  }
})(typeof self !== 'undefined' ? self : globalThis);
