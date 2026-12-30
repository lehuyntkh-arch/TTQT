// Kiểm thử dấu hồ sơ ẩn TTQT_ma_ho_so + TTQT_loai_file (PL/BC/QD) theo Hợp đồng 1 (kế hoạch tu_hoc_tu_dong B2).
// Chạy: node test/thu_dau_loai_file.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const PizZip = require('pizzip');
const { kiemGoi, kiemWord } = require('./kiem_ooxml');

const GOC = path.join(__dirname, '..');
const loi = [];
function kiem(ten, fn) {
  try { fn(); } catch (e) { loi.push(ten + ': ' + e.message); }
}

function docThuocTinh(xml) {
  const kq = {}, pids = [];
  const ds = String(xml || '').match(/<(?:\w+:)?property\b[\s\S]*?<\/(?:\w+:)?property>/g) || [];
  ds.forEach(function (p) {
    const ten = (p.match(/\sname="([^"]*)"/) || [])[1];
    const pid = +((p.match(/\spid="(\d+)"/) || [])[1] || 0);
    const val = (p.match(/<(?:\w+:)?lpwstr>([\s\S]*?)<\/(?:\w+:)?lpwstr>/) || [])[1];
    if (ten) kq[ten] = val == null ? '' : val;
    pids.push(pid);
  });
  return { kq, pids, so: ds.length };
}

function taoDocxMau(coCustom) {
  const z = new PizZip();
  const rels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'];
  const ov = ['<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'];
  if (coCustom) {
    rels.push('<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/>');
    ov.push('<Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/>');
    z.file('docProps/custom.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="5" name="GiuNguyen"><vt:lpwstr>ok</vt:lpwstr></property></Properties>');
  }
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + ov.join('') + '</Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels.join('') + '</Relationships>');
  z.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Mẫu TEST</w:t></w:r></w:p><w:sectPr/></w:body></w:document>');
  return z.generate({ type: 'nodebuffer' });
}

// 1) Xuất thực tế 3 file TEST (PL, BC, QD) qua test/chay_wfc.js (Soan_File + Dung_Phu_Luc + Nen_File)
kiem('xuat_3_file_TEST_thuc_te', function () {
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-b2-'));
  try {
    const dirMau = path.join(tam, 'mau');
    const dirRa = path.join(tam, 'ra');
    fs.mkdirSync(dirMau, { recursive: true });
    fs.writeFileSync(path.join(dirMau, 'MAU_BC_PHONG.docx'), taoDocxMau(false));
    fs.writeFileSync(path.join(dirMau, 'MAU_QD_STC.docx'), taoDocxMau(true));
    const duLieu = {
      Config_He_Thong: [],
      Thong_Tin_Du_An: [
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|ten_du_an', key: 'ten_du_an', value: 'Dự án kiểm thử B2' },
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|nhom_du_an', key: 'nhom_du_an', value: 'C' },
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|tham_quyen', key: 'tham_quyen', value: 'STC' },
      ],
      Raw_Chi_Phi_CDT: [
        { dossier_id: 'TEST-B2', row_number: 2, row_key: 'tong', item_code: 'TONG', name: 'Tổng cộng', group: 'TONG', approved_budget_vnd: 1000000, cdt_proposed_vnd: 900000, verified_vnd: 900000, paid_vnd: 800000 },
      ],
      Findings: [],
      Nguon_Von: [],
      Von_Theo_Nam: [],
      Raw_Phap_Ly: [],
      Raw_Hop_Dong: [],
      Locked_Numbers: [
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|approved_total', key: 'approved_total', value: 1000000, source: 'TEST' },
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|cdt_total', key: 'cdt_total', value: 900000, source: 'TEST' },
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|verified_total', key: 'verified_total', value: 900000, source: 'TEST' },
        { dossier_id: 'TEST-B2', khoa: 'TEST-B2|paid_total', key: 'paid_total', value: 800000, source: 'TEST' },
      ],
      Nghiem_Thu: [],
    };
    const fData = path.join(tam, 'du_lieu.json');
    fs.writeFileSync(fData, JSON.stringify(duLieu), 'utf8');
    execFileSync(process.execPath, [path.join(GOC, 'test', 'chay_wfc.js'), fData, dirMau, dirRa, 'TEST-B2'], {
      cwd: GOC,
      encoding: 'utf8',
    });

    const dsRa = fs.readdirSync(dirRa).sort();
    const fPL = dsRa.find(function (f) { return /\.xlsx$/i.test(f); });
    const fBC = dsRa.find(function (f) { return /^BaoCao.*\.docx$/i.test(f); });
    const fQD = dsRa.find(function (f) { return /^(DuThao_QD|QuyetDinh).*\.docx$/i.test(f); });
    assert.ok(fPL && fBC && fQD, 'Phải xuất đủ 3 file PL/BC/QD, thực tế: ' + dsRa.join(', '));

    const kyVong = [
      { ten: fPL, loai: 'PL', word: false },
      { ten: fBC, loai: 'BC', word: true },
      { ten: fQD, loai: 'QD', word: true },
    ];
    kyVong.forEach(function (m) {
      const z = new PizZip(fs.readFileSync(path.join(dirRa, m.ten)));
      assert.deepStrictEqual(kiemGoi(z), [], m.ten + ' lỗi gói OOXML');
      if (m.word) assert.deepStrictEqual(kiemWord(z.file('word/document.xml').asText()), [], m.ten + ' lỗi cấu trúc Word');
      const cx = z.file('docProps/custom.xml');
      assert.ok(cx, m.ten + ' thiếu docProps/custom.xml');
      const tt = docThuocTinh(cx.asText());
      assert.strictEqual(tt.kq.TTQT_ma_ho_so, 'TEST-B2', m.ten + ' sai TTQT_ma_ho_so');
      assert.strictEqual(tt.kq.TTQT_loai_file, m.loai, m.ten + ' sai TTQT_loai_file');
      assert.strictEqual(new Set(tt.pids).size, tt.pids.length, m.ten + ' bị trùng PID');
      assert.ok(tt.pids.every(function (p) { return p >= 2; }), m.ten + ' PID phải >= 2');
      if (m.loai === 'QD') {
        assert.strictEqual(tt.kq.GiuNguyen, 'ok', 'QĐ phải giữ nguyên thuộc tính cũ GiuNguyen');
      }
    });
  } finally {
    fs.rmSync(tam, { recursive: true, force: true });
  }
});

// 2) Kiểm trực tiếp ganDauHoSo (Dung_Phu_Luc.js) và ganDauWord (Soan_File.js): gắn lại không trùng PID/dấu, giữ thuộc tính cũ, mẫu không có custom.xml
function napHam(relPath, marker, retExpr) {
  const src = fs.readFileSync(path.join(GOC, relPath), 'utf8');
  const i = src.indexOf(marker);
  assert.ok(i > 0, 'Không thấy mốc ' + marker + ' trong ' + relPath);
  return new Function(src.slice(0, i) + '\nreturn ' + retExpr + ';')();
}

const dpl = napHam('nodes/WF-C/Dung_Phu_Luc.js', '// ================= Chạy =================', '{ ganDauHoSo: ganDauHoSo }');
const sf = napHam('nodes/WF-C/Soan_File.js', '// ---- Chạy ----', '{ ganDauWord: ganDauWord }');

function fx(n, x) { return { name: n, data: Buffer.from(x, 'utf8') }; }
function lay(arr, n) { return (arr.find(function (f) { return f.name === n; }) || {}).data.toString('utf8'); }

kiem('ganDauHoSo_va_ganDauWord_gan_lai_khong_trung', function () {
  [
    { ten: 'Dung_Phu_Luc', fn: dpl.ganDauHoSo, loai1: 'PL', loai2: 'PL' },
    { ten: 'Soan_File', fn: sf.ganDauWord, loai1: 'BC', loai2: 'QD' },
  ].forEach(function (t) {
    // 2a) Mẫu chưa có custom.xml -> gắn lần 1 -> gắn lại lần 2
    const arr = [
      fx('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="a"/><Default Extension="xml" ContentType="b"/></Types>'),
      fx('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="t" Target="a.xml"/></Relationships>'),
      fx('a.xml', '<a/>'),
    ];
    t.fn(arr, 'TEST-1', t.loai1);
    t.fn(arr, 'TEST-2', t.loai2);
    const z = new PizZip();
    arr.forEach(function (f) { z.file(f.name, f.data); });
    assert.deepStrictEqual(kiemGoi(z), [], t.ten + ' gắn lại lỗi OOXML');
    const tt = docThuocTinh(lay(arr, 'docProps/custom.xml'));
    assert.strictEqual(tt.kq.TTQT_ma_ho_so, 'TEST-2');
    assert.strictEqual(tt.kq.TTQT_loai_file, t.loai2);
    assert.strictEqual(tt.so, 2, t.ten + ' gắn lại không được tạo thuộc tính thừa');
    assert.deepStrictEqual(tt.pids, [2, 3], t.ten + ' PID phải là [2, 3]');
    assert.strictEqual((lay(arr, '_rels/.rels').match(/custom-properties/g) || []).length, 1);
    assert.strictEqual((lay(arr, '[Content_Types].xml').match(/custom\.xml/g) || []).length, 1);

    // 2b) Mẫu có sẵn thuộc tính cũ (pid=5) -> giữ nguyên + pid 6, 7
    const arr2 = [
      fx('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="a"/><Default Extension="xml" ContentType="b"/><Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>'),
      fx('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>'),
      fx('docProps/custom.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="5" name="Cu"><vt:lpwstr>giu</vt:lpwstr></property></Properties>'),
    ];
    t.fn(arr2, 'TEST-3', t.loai2);
    const z2 = new PizZip();
    arr2.forEach(function (f) { z2.file(f.name, f.data); });
    assert.deepStrictEqual(kiemGoi(z2), [], t.ten + ' mẫu cũ lỗi OOXML');
    const tt2 = docThuocTinh(lay(arr2, 'docProps/custom.xml'));
    assert.strictEqual(tt2.kq.Cu, 'giu');
    assert.strictEqual(tt2.kq.TTQT_ma_ho_so, 'TEST-3');
    assert.strictEqual(tt2.kq.TTQT_loai_file, t.loai2);
    assert.deepStrictEqual(tt2.pids, [5, 6, 7]);

    // 2c) Mẫu hợp lệ dùng tiền tố namespace khác (<cp:Properties>, <cp:property>, <v:lpwstr>) -> gắn lại 2 lần vẫn giữ GiuNguyen
    const arr3 = [
      fx('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="a"/><Default Extension="xml" ContentType="b"/><Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>'),
      fx('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>'),
      fx('docProps/custom.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:Properties xmlns:cp="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:v="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><cp:property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="5" name="GiuNguyen"><v:lpwstr>ok</v:lpwstr></cp:property></cp:Properties>'),
    ];
    t.fn(arr3, 'TEST-NS1', t.loai1);
    t.fn(arr3, 'TEST-NS2', t.loai2);
    const z3 = new PizZip();
    arr3.forEach(function (f) { z3.file(f.name, f.data); });
    assert.deepStrictEqual(kiemGoi(z3), [], t.ten + ' mẫu cp:/v: gắn lại 2 lần lỗi OOXML');
    const xml3 = lay(arr3, 'docProps/custom.xml');
    assert.ok(/^<\?xml[^>]+>\n<cp:Properties\b[^>]*xmlns:cp="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/custom-properties"[^>]*xmlns:v="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/docPropsVTypes"/.test(xml3), t.ten + ' mất khai báo namespace cp:/v:');
    assert.ok(/<\/cp:Properties>$/.test(xml3), t.ten + ' thẻ đóng </cp:Properties> sai');
    assert.ok(/<cp:property\b[^>]*name="TTQT_ma_ho_so"><vt:lpwstr>TEST-NS2<\/vt:lpwstr><\/cp:property>/.test(xml3), t.ten + ' dấu TTQT_ma_ho_so phải tương thích với bộ đọc vt:');
    assert.ok(/<cp:property\b[^>]*name="TTQT_loai_file"><vt:lpwstr>(PL|BC|QD)<\/vt:lpwstr><\/cp:property>/.test(xml3), t.ten + ' dấu TTQT_loai_file phải tương thích với bộ đọc vt:');
    const dauCu = xml3.match(/name="TTQT_ma_ho_so"[^>]*>\s*<vt:lpwstr>([^<]*)</);
    assert.strictEqual(dauCu && dauCu[1], 'TEST-NS2', 'Bộ đọc hiện tại phải nhận dấu trên mẫu khác namespace');
    const tt3 = docThuocTinh(xml3);
    assert.strictEqual(tt3.kq.GiuNguyen, 'ok', t.ten + ' bị mất thuộc tính cũ GiuNguyen');
    assert.strictEqual(tt3.kq.TTQT_ma_ho_so, 'TEST-NS2');
    assert.strictEqual(tt3.kq.TTQT_loai_file, t.loai2);
    assert.strictEqual(tt3.so, 3, t.ten + ' phải còn đúng 3 thuộc tính (GiuNguyen + 2 dấu TTQT)');
    assert.deepStrictEqual(tt3.pids, [5, 6, 7], t.ten + ' PID phải duy nhất [5, 6, 7]');
    assert.strictEqual((lay(arr3, '_rels/.rels').match(/custom-properties/g) || []).length, 1);
    assert.strictEqual((lay(arr3, '[Content_Types].xml').match(/custom\.xml/g) || []).length, 1);
  });
});

loi.forEach(function (x) { console.log('LỖI ' + x); });
console.log('Thử dấu loại file PL/BC/QD (Hợp đồng 1): ' + (loi.length ? loi.length + ' lỗi' : 'không lỗi'));
process.exit(loi.length ? 1 : 0);
