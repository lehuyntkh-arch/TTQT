// Kiểm đồng bộ 1-1 giữa mục 1 docs/thiet_ke_quy_trinh.md và docs/quy_tac_goc.json (B1, móc vào npm run kiem).
// Chạy: node test/kiem_quy_tac.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  MD_MAC_DINH,
  JSON_MAC_DINH,
  kiemTra,
  sinhJson,
} = require('../scripts/kiem_quy_tac');

const loi = [];
function kiem(ten, fn) {
  try { fn(); } catch (e) { loi.push(ten + ': ' + e.message); }
}

// 1) Hai nguồn thật khớp 1-1, đủ NT-01..NT-07 và QT >= 1
kiem('khop_that_1_1', function () {
  const kq = kiemTra(MD_MAC_DINH, JSON_MAC_DINH);
  assert.strictEqual(kq.dat, true, 'Lệch thật: ' + kq.loi.join('; '));
  assert.strictEqual(kq.du_lieu.nguyen_tac_bat_bien.length, 7, 'Phải đủ 7 nguyên tắc NT-01..NT-07');
  assert.ok(kq.du_lieu.quy_tac_nghiep_vu.length >= 39, 'Phải có đủ các quy tắc QT hiện hành');
});

// 2) Sinh lại cho kết quả giống hệt từng byte (deterministic)
kiem('sinh_lai_giong_nhau', function () {
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-qt-'));
  try {
    const out1 = path.join(tam, 'a.json');
    const out2 = path.join(tam, 'b.json');
    const goc = fs.readFileSync(JSON_MAC_DINH, 'utf8');
    const r1 = sinhJson(MD_MAC_DINH, out1);
    const r2 = sinhJson(MD_MAC_DINH, out2);
    assert.strictEqual(r1.chuoi, r2.chuoi, 'Hai lần sinh liên tiếp phải giống hệt nhau');
    assert.strictEqual(r1.chuoi, goc, 'Sinh lại phải khớp từng byte với docs/quy_tac_goc.json');
  } finally {
    fs.rmSync(tam, { recursive: true, force: true });
  }
});

// 3) Fixture cố tình làm lệch: mã lặp, thiếu dòng, thừa dòng, nội dung lệch đều bị bắt theo mã
kiem('bat_loi_ma_lap_thieu_lech', function () {
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-qt-err-'));
  try {
    const mdGoc = fs.readFileSync(MD_MAC_DINH, 'utf8');
    const jsonGoc = JSON.parse(fs.readFileSync(JSON_MAC_DINH, 'utf8'));

    // 3a) Mã lặp trong MD (NT-01 và QT-01)
    const mdLap = mdGoc
      .replace('- **[NT-02]', '- **[NT-01]')
      .replace('| QT-02 |', '| QT-01 |');
    const pMdLap = path.join(tam, 'lap.md');
    fs.writeFileSync(pMdLap, mdLap, 'utf8');
    const kLap = kiemTra(pMdLap, JSON_MAC_DINH);
    assert.strictEqual(kLap.dat, false, 'Phải bắt mã lặp trong MD');
    assert.ok(kLap.loi.some(function (x) { return /MD mã lặp: NT-01/.test(x); }), 'Phải báo NT-01 lặp');
    assert.ok(kLap.loi.some(function (x) { return /MD mã lặp: QT-01/.test(x); }), 'Phải báo QT-01 lặp');

    // 3b) Mã lặp trong JSON
    const jLap = JSON.parse(JSON.stringify(jsonGoc));
    jLap.quy_tac_nghiep_vu.push(Object.assign({}, jLap.quy_tac_nghiep_vu[0]));
    const pJLap = path.join(tam, 'j_lap.json');
    fs.writeFileSync(pJLap, JSON.stringify(jLap, null, 2), 'utf8');
    const kJLap = kiemTra(MD_MAC_DINH, pJLap);
    assert.strictEqual(kJLap.dat, false, 'Phải bắt mã lặp trong JSON');
    assert.ok(kJLap.loi.some(function (x) { return /JSON mã lặp: QT-01/.test(x); }), 'Phải báo QT-01 lặp trong JSON');

    // 3c) Thiếu dòng trong JSON (bỏ QT-05)
    const jThieu = JSON.parse(JSON.stringify(jsonGoc));
    jThieu.quy_tac_nghiep_vu = jThieu.quy_tac_nghiep_vu.filter(function (x) { return x.ma !== 'QT-05'; });
    const pJThieu = path.join(tam, 'j_thieu.json');
    fs.writeFileSync(pJThieu, JSON.stringify(jThieu, null, 2), 'utf8');
    const kThieu = kiemTra(MD_MAC_DINH, pJThieu);
    assert.strictEqual(kThieu.dat, false, 'Phải bắt thiếu dòng');
    assert.ok(kThieu.loi.some(function (x) { return /Thiếu trong JSON: QT-05/.test(x); }), 'Phải báo thiếu QT-05');

    // 3d) Thừa dòng trong JSON (thêm QT-99)
    const jThua = JSON.parse(JSON.stringify(jsonGoc));
    jThua.quy_tac_nghiep_vu.push({ ma: 'QT-99', chu_de: 'Giả lập', noi_dung: 'TEST', ngay_chot: '29/12/2026' });
    const pJThua = path.join(tam, 'j_thua.json');
    fs.writeFileSync(pJThua, JSON.stringify(jThua, null, 2), 'utf8');
    const kThua = kiemTra(MD_MAC_DINH, pJThua);
    assert.strictEqual(kThua.dat, false, 'Phải bắt thừa dòng');
    assert.ok(kThua.loi.some(function (x) { return /Thừa trong JSON.*QT-99/.test(x); }), 'Phải báo thừa QT-99');

    // 3e) Nội dung lệch (NT-03 và QT-01) + ngày chốt lệch (QT-04)
    const jLech = JSON.parse(JSON.stringify(jsonGoc));
    jLech.nguyen_tac_bat_bien.find(function (x) { return x.ma === 'NT-03'; }).noi_dung += ' (sửa thử)';
    jLech.quy_tac_nghiep_vu.find(function (x) { return x.ma === 'QT-01'; }).noi_dung += ' (sửa thử)';
    jLech.quy_tac_nghiep_vu.find(function (x) { return x.ma === 'QT-04'; }).ngay_chot = '01/01/2027';
    const pJLech = path.join(tam, 'j_lech.json');
    fs.writeFileSync(pJLech, JSON.stringify(jLech, null, 2), 'utf8');
    const kLech = kiemTra(MD_MAC_DINH, pJLech);
    assert.strictEqual(kLech.dat, false, 'Phải bắt nội dung lệch');
    assert.ok(kLech.loi.some(function (x) { return /noi_dung.*NT-03/.test(x); }), 'Phải báo lệch NT-03');
    assert.ok(kLech.loi.some(function (x) { return /noi_dung.*QT-01/.test(x); }), 'Phải báo lệch QT-01');
    assert.ok(kLech.loi.some(function (x) { return /ngay_chot.*QT-04/.test(x); }), 'Phải báo lệch ngày chốt QT-04');
  } finally {
    fs.rmSync(tam, { recursive: true, force: true });
  }
});

loi.forEach(function (x) { console.log('LỖI ' + x); });
const kq = kiemTra(MD_MAC_DINH, JSON_MAC_DINH);
console.log(
  'Kiểm quy tắc gốc (' +
  (kq.du_lieu ? kq.du_lieu.nguyen_tac_bat_bien.length : 0) + ' NT, ' +
  (kq.du_lieu ? kq.du_lieu.quy_tac_nghiep_vu.length : 0) + ' QT, 3 nhóm ca thử): ' +
  (loi.length ? loi.length + ' lỗi' : 'không lỗi')
);
process.exit(loi.length ? 1 : 0);
