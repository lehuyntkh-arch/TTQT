// Bộ thử cục bộ TTQT: chạy code các node trong nodes/ với dữ liệu TTQT_BoNho đã tải (test/du_lieu/<dossier>.json),
// chuỗi WF-0 (Doc_Exact_Store → Tong_Hop_Thong_Tin → Phan_Nhom_Ho_So) → WF-B (Chay_Quy_Tac),
// so danh sách Findings và Locked_Numbers với kết quả mẫu (test/ket_qua_mau/<dossier>.txt).
// Dùng:  node test/chay.js            (so với mẫu, lệch thì thoát mã 1)
//        node test/chay.js --cap-nhat (ghi lại kết quả mẫu sau khi đã kiểm tra thay đổi là đúng)
const fs = require('fs'), path = require('path');
const GOC = path.join(__dirname, '..');
const doc = function (p) { return fs.readFileSync(path.join(GOC, p), 'utf8'); };
const mk = function (map) { return function (n) { const a = (map[n] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; }, last: function () { return a[a.length - 1] || { json: {} }; } }; }; };
const chay = function (file, map, inp) { inp = inp || []; return new Function('$', '$input', doc(file))(mk(map), { all: function () { return inp; }, first: function () { return inp[0] || { json: {} }; } }); };

const capNhat = process.argv.indexOf('--cap-nhat') >= 0;
const dsFile = fs.readdirSync(path.join(__dirname, 'du_lieu')).filter(function (f) { return /\.json$/.test(f); });
let loi = 0;
dsFile.forEach(function (f) {
  const did = f.replace(/\.json$/, '');
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'du_lieu', f), 'utf8'));
  const ex = chay('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: D.Exact_Store || [] }).map(function (i) { return i.json; });
  const base = { Gop_Config: [{ dossier_id: did }], Doc_Raw_Chi_Phi_CDT: D.Raw_Chi_Phi_CDT || [], Doc_TTDA_Cu: D.Thong_Tin_Du_An || [], Gom_File: [{ dossier_id: did, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: ex };
  const th = chay('nodes/WF-0/Tong_Hop_Thong_Tin.js', base);
  const pn = chay('nodes/WF-0/Phan_Nhom_Ho_So.js', base, th);
  // Thong_Tin_Du_An sau WF-0: giá trị mới ghi đè, các mảnh key__N ghép lại (như node Doc_Thong_Tin_Du_An)
  const tt = {};
  (D.Thong_Tin_Du_An || []).forEach(function (r) { tt[r.key] = Object.assign({}, r); });
  pn.filter(function (i) { return i.json.key; }).forEach(function (i) { tt[i.json.key] = Object.assign({ dossier_id: did }, i.json); });
  Object.keys(tt).filter(function (k) { return /__\d+$/.test(k); }).sort().forEach(function (k) { const b = k.replace(/__\d+$/, ''); if (tt[b]) { tt[b].value = String(tt[b].value) + String(tt[k].value); } delete tt[k]; });
  const ob = chay('nodes/WF-B/Chay_Quy_Tac.js', { Form_Ma_Ho_So: [{ dossier_id: did }], Doc_Thong_Tin_Du_An: Object.values(tt), Doc_Raw_Chi_Phi_CDT: D.Raw_Chi_Phi_CDT || [], Doc_Nguon_Von: D.Nguon_Von || [], Doc_Von_Theo_Nam: D.Von_Theo_Nam || [], Doc_Findings_Cu: D.Findings || [] });
  const dong = ob.filter(function (i) { return i.json._dich === 'finding'; }).map(function (i) { return 'FINDING ' + i.json.finding_id + ' | ' + i.json.severity + ' | ' + String(i.json.message).replace(/\s+/g, ' '); })
    .concat(ob.filter(function (i) { return i.json._dich === 'lock'; }).map(function (i) { return 'LOCK ' + i.json.key + ' = ' + i.json.value_vnd; }))
    .concat(ob.filter(function (i) { return i.json._dich === 'raw'; }).map(function (i) { return 'RAW ' + JSON.stringify(i.json); }));
  const kq = dong.join('\n') + '\n';
  const mau = path.join(__dirname, 'ket_qua_mau', did + '.txt');
  if (capNhat || !fs.existsSync(mau)) { fs.mkdirSync(path.dirname(mau), { recursive: true }); fs.writeFileSync(mau, kq); console.log(did + ': đã ghi kết quả mẫu (' + dong.length + ' dòng)'); return; }
  const cu = fs.readFileSync(mau, 'utf8').split('\n').filter(Boolean), moi = kq.split('\n').filter(Boolean);
  const them = moi.filter(function (x) { return cu.indexOf(x) < 0; }), bot = cu.filter(function (x) { return moi.indexOf(x) < 0; });
  if (!them.length && !bot.length) { console.log(did + ': KHỚP kết quả mẫu (' + moi.length + ' dòng)'); return; }
  loi++;
  console.log(did + ': KHÁC kết quả mẫu');
  them.forEach(function (x) { console.log('  + ' + x.slice(0, 220)); });
  bot.forEach(function (x) { console.log('  - ' + x.slice(0, 220)); });
});
if (loi) { console.log('\nCó ' + loi + ' hồ sơ khác mẫu. Nếu thay đổi là đúng: node test/chay.js --cap-nhat'); process.exit(1); }
