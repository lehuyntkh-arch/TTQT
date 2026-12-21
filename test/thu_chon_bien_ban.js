// Thử cách SW-NT chọn biên bản nghiệm thu khối lượng hoàn thành cuối (Lay_Viec) và cảnh báo sau khi bóc (Ket_Thuc) trên dữ liệu tự dựng (không gắn hồ sơ thật nào).
// Quy tắc người dùng chốt 13/12/2026: cùng hợp đồng, cùng thành viên, có biên bản kèm trang bảng khối lượng thì chỉ chọn trong các biên bản có bảng;
// biên bản chỉ có trang chữ chỉ chọn khi không có biên bản nào kèm bảng. Biên bản chọn không kèm bảng, hoặc bóc ra ít dòng hơn số trang bảng: cờ Review_Flags.
const fs = require('fs'), path = require('path');
const doc = function (p) { return fs.readFileSync(path.join(__dirname, '..', p), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const chay = function (f, S, nyc) { const inp = [{ json: S }]; const $ = function () { if (!nyc) throw new Error('khong co node'); return { first: function () { return { json: nyc }; } }; }; return new Function('$input', '$', doc(f))({ all: function () { return inp; }, first: function () { return inp[0]; } }, $); };

// Trang: l = d (tiêu đề biên bản), t (chữ nối tiếp), p (bảng khối lượng), k (văn bản khác)
let o = 0;
const tr = function (l, them) { o += 100; return Object.assign({ l: l, o: o, e: o + 100 }, them || {}); };
const dd = function (so, ngay, qt, tv) { return tr('d', { so: so, ngay: ngay, dot: qt ? 'Quyết toán' : null, hd: '05/2024/HĐ-XL', goi: 'Thi công xây dựng', lk: true, tv: tv, qt: qt }); };
const lap = function (l, n) { const a = []; for (let i = 0; i < n; i++) a.push(tr(l)); return a; };
const file = function (id, ten, trang) { return { file_id: id, ten: ten, size: 100000, nguyen: false, trang: trang }; };
const chonTu = function (tim) {
  const S = { pha: 'tim', viec: [], tim: tim, hd: {}, bb: [], chon: [], kq: {}, log: [], daBoc: {} };
  return chay('nodes/SW-NT/Lay_Viec.js', S)[0].json;
};

// 1. Liên danh hai thành viên
const tim1 = {
  F1AAAAAA: file('F1AAAAAA', 'Ho so quyet toan phan thanh vien A.pdf', [tr('k')].concat(
    [dd('02/QT-NT/XYZ-AAA', '2025-09-01', true, 'Thành viên A'), tr('t'), tr('k')], lap('t', 3), lap('p', 2), // bản ký mới hơn chỉ có chữ; sau trang "khác" là bảng rời
    [dd('02/QT-NT/XYZ-AAA', null, true, 'Thành viên A')], lap('p', 6))), // cùng số biên bản, kèm bảng, không đọc được ngày
  F2BBBBBB: file('F2BBBBBB', 'Ho so thanh toan thanh vien B.pdf', [dd('03/NT/XYZ-BBB', '2025-03-01', false, 'Thành viên B'), tr('p'), tr('p'), tr('k'),
    dd('04/NT/XYZ-BBB', '2025-05-01', false, 'Thành viên B'), tr('t'), tr('p')])
};
const k1 = chonTu(tim1);
const bbA = k1.bb.filter(function (b) { return k1.chon.indexOf(b.key) >= 0 && /AAA/.test(b.so); });
const bbB = k1.bb.filter(function (b) { return k1.chon.indexOf(b.key) >= 0 && /BBB/.test(b.so); });
kiem(k1.chon.length === 2, 'Liên danh 2 thành viên: chọn đúng 2 biên bản (mỗi thành viên một)');
kiem(bbA.length === 1 && bbA[0].so_bang === 6, 'Thành viên A: bỏ bản ký mới hơn chỉ có chữ, chọn biên bản kèm bảng');
kiem(bbB.length === 1 && bbB[0].so === '04/NT/XYZ-BBB', 'Thành viên B: cả hai biên bản có bảng, chọn ngày gần nhất');
kiem(k1.viec.length + (k1._job ? 1 : 0) === Math.ceil(7 / 4) + Math.ceil(3 / 4), 'Chỉ lập việc bóc cho 2 biên bản được chọn');

// 2. Không biên bản nào kèm bảng: vẫn chọn (biên bản nhiều trang hơn trang bìa một trang)
const tim2 = { F3CCCCCC: file('F3CCCCCC', 'Bien ban nghiem thu.pdf', [dd('01/NT', '2025-01-01', false, null), tr('t'), tr('k'), dd('01/NT', '2025-02-01', false, null)]) };
const k2 = chonTu(tim2);
const c2 = k2.bb.filter(function (b) { return k2.chon.indexOf(b.key) >= 0; });
kiem(c2.length === 1 && c2[0].so_trang === 2, 'Không biên bản nào có bảng: chọn biên bản chữ, bỏ trang bìa một trang');

// 3. Cảnh báo sau khi bóc
const b3 = function (key, soBang) { return { file_id: 'F' + key + 'XXXXXX', ten: 'BB ' + key + '.pdf', key: key, so: 'BB-' + key, hd: '05/2024/HĐ-XL', tv: null, qt: true, tu_trang: 1, so_trang: soBang + 1, so_bang: soBang }; };
const dong = function (n) { const a = []; for (let i = 0; i < n; i++) a.push([String(i + 1), null, 'Công việc ' + (i + 1), 'm3', 1, 1000, 1000, null, null, 1, 1000, null, 'xl', null]); return a; };
const S3 = { did: 'TEST-THU', tim: {}, hd: {}, tok: {}, log: [], bb: [b3('K1', 0), b3('K2', 5), b3('K3', 2)], chon: ['K1', 'K2', 'K3'],
  kq: { K1: { rows: dong(6), loi: [], meta: {} }, K2: { rows: dong(2), loi: [], meta: {} }, K3: { rows: dong(10), loi: [], meta: {} } } };
const co = chay('nodes/SW-NT/Ket_Thuc.js', S3).filter(function (i) { return i.json._dich === 'flag'; }).map(function (i) { return i.json; });
kiem(co.length === 2 && co[0].loai_co === 'NT_KHONG_BANG' && co[1].loai_co === 'NT_IT_DONG', 'Cờ: biên bản không kèm bảng → NT_KHONG_BANG; 5 trang bảng mà 2 dòng → NT_IT_DONG; đủ dòng → không cờ');

// 4. Cờ đã có ở Review_Flags từ lần chạy trước (WF-0 truyền co_cu): không ghi lại; cờ mới vẫn ghi (người dùng chốt 21/12/2026)
const nt = function (k) { return 'NT-' + ('F' + k + 'XXXXXX').slice(-6) + '-p1'; };
const ra4 = chay('nodes/SW-NT/Ket_Thuc.js', S3, { co_cu: JSON.stringify([nt('K1') + '|NT_KHONG_BANG|Trung bình']) });
const co4 = ra4.filter(function (i) { return i.json._dich === 'flag'; }).map(function (i) { return i.json; });
const log4 = ra4.filter(function (i) { return i.json._dich === 'log'; }).map(function (i) { return i.json; })[0] || {};
kiem(co4.length === 1 && co4[0].loai_co === 'NT_IT_DONG' && log4.trang_thai === 'co_loi' && /1 co Review_Flags da ghi/.test(log4.ghi_chu || ''), 'Cờ đã ghi ở lần chạy trước (cùng file, loại, mức độ) không ghi lại; cờ mới vẫn ghi; Run_Log ghi số cờ bỏ');

console.log(loi ? 'Thử chọn biên bản SW-NT: ' + loi + ' lỗi' : 'Thử chọn biên bản SW-NT: không lỗi');
process.exit(loi ? 1 : 0);
