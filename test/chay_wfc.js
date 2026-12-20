// Chạy thử WF-C cục bộ (không ghi gì lên Drive/Sheets): Chon_Mau → (mẫu trên đĩa) → Giai_Nen_Mau → Soan_File → Dung_Phu_Luc → Dan_Phu_Luc_Word → Nen_File.
// Dùng:  node test/chay_wfc.js <du_lieu.json> <thu_muc_mau> <thu_muc_ra> [dossier_id]
//   du_lieu.json: các tab TTQT_BoNho của hồ sơ (mỗi tab một mảng dòng, có row_number), ví dụ xuất bằng openpyxl.
//   thu_muc_mau: chứa file mẫu đặt tên theo khóa Config (MAU_BC_PHONG.docx, MAU_QD_STC.docx, MAU_BC_TO_THAM_TRA.docx, MAU_QD_UBND.docx, MAU_PL_STC.xlsx, MAU_PL_UBND.xlsx).
//   CHE_DO=phu_luc: chỉ phụ lục (WF-C1). CHE_DO=bao_cao PL_HC=<phụ lục hoàn chỉnh .xlsx> [THAM_QUYEN=STC|UBND]: báo cáo theo phụ lục hoàn chỉnh (WF-C2).
//   CHE_DO=quyet_dinh PL_HC=<phụ lục hoàn chỉnh .xlsx> BC_HC=<báo cáo hoàn chỉnh .docx>: dự thảo quyết định theo báo cáo hoàn chỉnh (WF-C3).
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
const { kiemWord, kiemGoi } = require('./kiem_ooxml');
(async function () {
  const t = function (n) { return wrap((D[n] || []).map(function (r) { return Object.assign({}, r); })); };
  KQ.Form_Ma_Ho_So = wrap([{ dossier_id: did, che_do: process.env.CHE_DO || '', pl_file_id: process.env.PL_HC ? 'PL_HC' : '', tham_quyen: process.env.THAM_QUYEN || '', bc_file_id: process.env.BC_HC ? 'BC_HC' : '' }]);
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
    if (i.json.vai_tro === 'BC_HC') return { json: Object.assign({}, i.json), binary: { data: { _buf: fs.readFileSync(process.env.BC_HC), fileName: 'BaoCaoHoanChinh.docx', mimeType: '' } } };
    if (i.json.vai_tro === 'PL_HC') return { json: Object.assign({}, i.json), binary: { data: { _buf: fs.readFileSync(process.env.PL_HC), fileName: 'PhuLucHoanChinh.xlsx', mimeType: '' } } };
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
    (it.json.doi_chieu || []).forEach(function (g) { console.log('  đối chiếu: ' + g); });
    const goi = kiemGoi(new (require('pizzip'))(it.binary.data._buf));
    if (goi.length) { console.log('  LỖI GÓI OOXML (Word/Excel sẽ báo file hỏng): ' + goi.slice(0, 8).join('; ')); process.exitCode = 1; }
    if (/\.docx$/.test(ten)) {
      const z = new (require('pizzip'))(it.binary.data._buf), loi = kiemWord(z.file('word/document.xml').asText());
      if (loi.length) { console.log('  LỖI CẤU TRÚC WORD (Word sẽ báo file hỏng): ' + loi.join('; ')); process.exitCode = 1; }
    }
  });
})().catch(function (e) { console.error('LỖI:', e.stack || e); process.exit(1); });
