// Chạy thử WF-C cục bộ (không ghi gì lên Drive/Sheets): Chon_Mau → (mẫu trên đĩa) → Giai_Nen_Mau → Soan_File → Dung_Phu_Luc → Dan_Phu_Luc_Word → Nen_File.
// Dùng:  node test/chay_wfc.js <du_lieu.json> <thu_muc_mau> <thu_muc_ra> [dossier_id]
//   du_lieu.json: các tab TTQT_BoNho của hồ sơ (mỗi tab một mảng dòng, có row_number), ví dụ xuất bằng openpyxl.
//   thu_muc_mau: chứa file mẫu đặt tên theo khóa Config (MAU_BC_PHONG.docx, MAU_QD_STC.docx, MAU_BC_TO_THAM_TRA.docx, MAU_QD_UBND.docx, MAU_PL_STC.xlsx, MAU_PL_UBND.xlsx).
//   Dòng Findings còn status Mới được coi như Chấp nhận để chạy thử (WF-C thật dừng lại).
const fs = require('fs'), path = require('path');
const GOC = path.join(__dirname, '..');
const [, , fData, dirMau, dirRa, didArg] = process.argv;
if (!fData || !dirMau || !dirRa) { console.log('Dùng: node test/chay_wfc.js <du_lieu.json> <thu_muc_mau> <thu_muc_ra> [dossier_id]'); process.exit(1); }
const D = JSON.parse(fs.readFileSync(fData, 'utf8'));
const did = didArg || String(((D.Thong_Tin_Du_An || [])[0] || {}).dossier_id || '');
fs.mkdirSync(dirRa, { recursive: true });
const AsyncFunction = Object.getPrototypeOf(async function () { }).constructor;
const KQ = {};
const node = function (ten) { return fs.readFileSync(path.join(GOC, 'nodes', 'WF-C', ten + '.js'), 'utf8'); };
const wrap = function (arr) { return arr.map(function (j) { return j && j.json ? j : { json: j }; }); };
const $ = function (n) {
  const a = KQ[n]; if (!a) throw new Error('Node chưa chạy: ' + n);
  return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; }, item: a[0] };
};
const helpers = {
  getBinaryDataBuffer: async function (i, k) { return this._inp[i].binary[k || 'data']._buf; },
  prepareBinaryData: async function (buf, fileName, mimeType) { return { _buf: Buffer.from(buf), fileName: fileName, mimeType: mimeType, fileSize: buf.length }; }
};
async function chay(ten, inp) {
  const h = Object.assign({}, helpers); h._inp = inp;
  const ctx = { helpers: { getBinaryDataBuffer: helpers.getBinaryDataBuffer.bind(h), prepareBinaryData: helpers.prepareBinaryData } };
  const f = new AsyncFunction('$', '$input', 'require', node(ten));
  const r = await f.call(ctx, $, { all: function () { return inp; }, first: function () { return inp[0] || { json: {} }; } }, require);
  KQ[ten] = wrap(r || []);
  return KQ[ten];
}
// Kiểm cấu trúc Word (file Word mở báo "found a problem with its contents" khi bảng sai lồng thẻ): w:tr chỉ nằm trong w:tbl, w:tc chỉ trong w:tr,
// w:p không chứa w:p/w:tbl, mỗi w:tr có ít nhất một w:tc, mỗi w:tc kết thúc bằng w:p
const kiemWord = function (xml) {
  const loi = [], st = [], re = /<(\/?)(w:(?:tbl|tr|tc|p))(?=[\s>\/])[^>]*?(\/?)>/g; let m;
  const cha = { 'w:tr': ['w:tbl'], 'w:tc': ['w:tr'] };
  while ((m = re.exec(xml)) && loi.length < 5) {
    const ten = m[2];
    if (m[1]) { const o = st.pop(); if (!o || o.ten !== ten) { loi.push('đóng ' + ten + ' sai chỗ'); break; }
      if (ten === 'w:tr' && !o.tc) loi.push('dòng bảng không có ô (vị trí ' + o.i + ')');
      if (ten === 'w:tc' && o.cuoi !== 'w:p') loi.push('ô bảng không kết thúc bằng đoạn (vị trí ' + o.i + ')');
      if (st.length) st[st.length - 1].cuoi = ten; continue; }
    const tren = st.length ? st[st.length - 1].ten : 'body';
    if (cha[ten] && cha[ten].indexOf(tren) < 0) loi.push(ten + ' nằm trong ' + tren + ' (vị trí ' + m.index + ')');
    if (ten === 'w:tbl' && tren === 'w:p' || ten === 'w:p' && tren === 'w:p') loi.push(ten + ' nằm trong w:p (vị trí ' + m.index + ')');
    if (ten === 'w:tc' && tren === 'w:tr') st[st.length - 1].tc = true;
    if (m[3]) { if (st.length) st[st.length - 1].cuoi = ten; if (ten === 'w:tr') loi.push('dòng bảng rỗng <w:tr/> (vị trí ' + m.index + ')'); continue; }
    st.push({ ten: ten, i: m.index });
  }
  return loi;
};
// Kiểm gói OOXML (.docx, .xlsx): mọi phần có kiểu trong [Content_Types].xml, Override trỏ phần có thật, quan hệ trỏ phần có thật,
// thuộc tính tùy chỉnh (docProps/custom.xml) đúng chuẩn: pid duy nhất từ 2, có fmtid, tên không trùng (Excel/Word mở được, chốt 17/12/2026)
const kiemGoi = function (z) {
  const loi = [], ten = Object.keys(z.files).filter(function (n) { return !z.files[n].dir; });
  const ct = z.file('[Content_Types].xml') ? z.file('[Content_Types].xml').asText() : '';
  if (!ct) return ['thiếu [Content_Types].xml'];
  const def = {}, ov = {};
  (ct.match(/<Default\b[^>]*>/g) || []).forEach(function (d) { def[(d.match(/Extension="([^"]+)"/) || [])[1].toLowerCase()] = 1; });
  (ct.match(/<Override\b[^>]*>/g) || []).forEach(function (o) { const pn = (o.match(/PartName="([^"]+)"/) || [])[1]; ov[pn] = 1; if (ten.indexOf(pn.replace(/^\//, '')) < 0) loi.push('Override trỏ phần không có: ' + pn); });
  ten.forEach(function (n) { if (n === '[Content_Types].xml') return; const e = (n.match(/\.([^./]+)$/) || [])[1]; if (!ov['/' + n] && !(e && def[e.toLowerCase()])) loi.push('phần không có kiểu: ' + n); });
  ten.filter(function (n) { return /\.rels$/.test(n); }).forEach(function (rn) {
    const goc = rn.replace(/_rels\/[^/]*\.rels$/, ''), x = z.file(rn).asText(), ids = {};
    (x.match(/<Relationship\b[^>]*>/g) || []).forEach(function (r) {
      const id = (r.match(/\sId="([^"]+)"/) || [])[1]; if (ids[id]) loi.push(rn + ': Id trùng ' + id); ids[id] = 1;
      if (/TargetMode="External"/.test(r)) return;
      let t = (r.match(/Target="([^"]+)"/) || [])[1] || '';
      t = t.charAt(0) === '/' ? t.slice(1) : path.posix.normalize(goc + t);
      if (ten.indexOf(t) < 0) loi.push(rn + ': quan hệ trỏ phần không có ' + t);
    });
  });
  const cx = z.file('docProps/custom.xml');
  if (cx) {
    const x = cx.asText(), pid = {}, tn = {};
    if (!/<Properties\b[^>]*xmlns="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/custom-properties"/.test(x)) loi.push('custom.xml sai không gian tên');
    (x.match(/<property\b[^>]*>/g) || []).forEach(function (p) {
      const id = +((p.match(/\spid="(\d+)"/) || [])[1] || 0), n = (p.match(/\sname="([^"]*)"/) || [])[1];
      if (id < 2 || pid[id]) loi.push('custom.xml pid sai/trùng ' + id); pid[id] = 1;
      if (!/fmtid="\{D5CDD505-2E9C-101B-9397-08002B2CF9AE\}"/.test(p)) loi.push('custom.xml thiếu fmtid');
      if (tn[n]) loi.push('custom.xml trùng tên ' + n); tn[n] = 1;
    });
  }
  return loi;
};
(async function () {
  const t = function (n) { return wrap((D[n] || []).map(function (r) { return Object.assign({}, r); })); };
  KQ.Form_Ma_Ho_So = wrap([{ dossier_id: did, che_do: process.env.CHE_DO || '' }]);
  KQ.Doc_Config = t('Config_He_Thong');
  KQ.Doc_TTDA_Tho = t('Thong_Tin_Du_An');
  KQ.Doc_Raw_CP_Tho = t('Raw_Chi_Phi_CDT');
  ['Nguon_Von', 'Von_Theo_Nam', 'Raw_Phap_Ly', 'Raw_Hop_Dong', 'Locked_Numbers', 'Nghiem_Thu'].forEach(function (n) { KQ['Doc_' + n] = t(n); });
  KQ.Doc_Findings_Tho = wrap((D.Findings || []).map(function (r) { const o = Object.assign({}, r); if (!o.status || o.status === 'Mới') o.status = 'Chấp nhận'; return o; }));
  await chay('Doc_Thong_Tin_Du_An', []);
  await chay('Doc_Findings', KQ.Doc_Findings_Tho);
  await chay('Doc_Raw_Chi_Phi_CDT', []);
  // Config trỏ tới file mẫu trên đĩa: file_id = tên khóa
  const cfg = KQ.Doc_Config.filter(function (i) { return !/^MAU_/.test(String(i.json.key)); });
  fs.readdirSync(dirMau).forEach(function (f) { const m = f.match(/^(MAU_[A-Z_]+)\.(docx|xlsx)$/); if (m) cfg.push({ json: { key: m[1], value: m[1] } }); });
  KQ.Doc_Config = cfg;
  const cm = await chay('Chon_Mau', []);
  const tai = cm.map(function (i) {
    const k = i.json.file_id, f = fs.readdirSync(dirMau).filter(function (x) { return x.indexOf(k + '.') === 0; })[0];
    return { json: Object.assign({}, i.json), binary: { data: { _buf: fs.readFileSync(path.join(dirMau, f)), fileName: f, mimeType: '' } } };
  });
  KQ.Tai_Mau = tai;
  const gn = await chay('Giai_Nen_Mau', tai);
  const sf = await chay('Soan_File', gn);
  const dp = await chay('Dung_Phu_Luc', sf);
  let cuoi = dp;
  if (fs.existsSync(path.join(GOC, 'nodes', 'WF-C', 'Dan_Phu_Luc_Word.js'))) cuoi = await chay('Dan_Phu_Luc_Word', dp);
  const nf = await chay('Nen_File', cuoi);
  nf.forEach(function (it) {
    const ten = String(it.json.ten_file).replace(/_\d{8}-\d{4}(\.\w+)$/, '$1');
    fs.writeFileSync(path.join(dirRa, ten), it.binary.data._buf);
    console.log(ten, it.binary.data._buf.length, 'byte', it.json.canh_bao ? '| ' + String(it.json.canh_bao).slice(0, 400) : '');
    const goi = kiemGoi(new (require('pizzip'))(it.binary.data._buf));
    if (goi.length) { console.log('  LỖI GÓI OOXML (Word/Excel sẽ báo file hỏng): ' + goi.slice(0, 8).join('; ')); process.exitCode = 1; }
    if (/\.docx$/.test(ten)) {
      const z = new (require('pizzip'))(it.binary.data._buf), loi = kiemWord(z.file('word/document.xml').asText());
      if (loi.length) { console.log('  LỖI CẤU TRÚC WORD (Word sẽ báo file hỏng): ' + loi.join('; ')); process.exitCode = 1; }
    }
  });
})().catch(function (e) { console.error('LỖI:', e.stack || e); process.exit(1); });
