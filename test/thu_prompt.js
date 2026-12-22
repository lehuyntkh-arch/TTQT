// Thử lời nhắc gửi Gemini và code quanh nó (audit 22/12/2026, docs/audit_prompt.md) trên dữ liệu tự dựng, không gọi Gemini:
// WF-R (ngữ cảnh quá dài, không tìm được file gốc), SW-KT (chưa có khung), SW-File (Mẫu 03 nhiều nguồn vốn), quy tắc tiên quyết còn trong lời nhắc.
// GOC_NODES=<thư mục> để chạy cùng bộ thử trên bản nodes/ khác (so trước/sau khi sửa).
const fs = require('fs'), path = require('path');
const GOC = process.env.GOC_NODES || path.join(__dirname, '..', 'nodes');
const doc = function (p) { return fs.readFileSync(path.join(GOC, p), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const chay = function (f, m, vao) {
  const nut = function (a) { a = (a || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; }, last: function () { return a[a.length - 1] || { json: {} }; }, isExecuted: a.length > 0 }; };
  return new Function('$', '$input', '$runIndex', doc(f))(function (n) { return nut(m[n]); }, nut(vao), 0);
};
const DID = 'TEST-THU', khac = function (n, c) { return Array(n + 1).join(c); };

// 1. WF-R Gom_Ngu_Canh: 60 khoản mục, 6 văn bản dài, phát hiện không gắn dòng chi phí
const ref = function (i) { return 'HD-aaaaa' + i; };
const exact = [0, 1, 2, 3, 4, 5].map(function (i) { return { dossier_id: DID, ref_id: ref(i), chunk_no: 1, checksum: '1', source_file: 'Hop dong ' + i + '.pdf', payload_json: JSON.stringify({ loai_ho_so: 'hop_dong', so_van_ban: '1' + i + '/2024/HD-THU', trich_yeu: khac(5500, 'x') }) }; });
const raw = []; for (let i = 1; i <= 60; i++) raw.push({ dossier_id: DID, row_number: i + 1, code: String(i), parent_code: 'V', name: 'Chi phí tư vấn số ' + i, approved_budget_vnd: 1000000 * i, cdt_settlement_vnd: 1000000 * i });
const nen = { Form_Nhap_Ma: [{ dossier_id: DID }], Doc_Config: [{ key: 'MODEL_RE', value: 'models/re' }, { key: 'MODEL_MANH', value: 'models/manh' }], Doc_TTDA: [{ dossier_id: DID, key: 'ten_du_an', value: 'Dự án thử' }], Doc_Raw: raw, Doc_Exact: exact };
const goi = function (evi) { return chay('WF-R/Gom_Ngu_Canh.js', Object.assign({ Doc_Findings: [{ dossier_id: DID, finding_id: DID + '|R09|thu', message: 'Cần xem lại hồ sơ', evidence_refs: evi, y_kien_cv: 'Chấp nhận', status: 'Mới' }] }, nen))[0].json; };
const j1 = goi([0, 1, 2, 3, 4, 5].map(ref).join(','));
const phan = function (p) { const a = p.indexOf('DỮ LIỆU:\n') + 9; let b = p.indexOf('\n\nTài liệu đính kèm là', a); if (b < 0) b = p.indexOf('\n\nKhông có tài liệu gốc', a); return p.slice(a, b); };
const dl = phan(j1.prompt); let c1 = null; try { c1 = JSON.parse(dl); } catch (e) { }
kiem(dl.length <= 20010, 'WF-R: ngữ cảnh không quá 20.000 ký tự (' + dl.length + ')');
kiem(!!c1, 'WF-R: ngữ cảnh quá dài vẫn là JSON đọc được');
kiem(!!c1 && c1.van_ban_lien_quan.length >= 1 && c1.van_ban_lien_quan[0].ref === ref(0), 'WF-R: còn văn bản căn cứ sau khi rút gọn (' + (c1 ? c1.van_ban_lien_quan.length : 0) + '/6)');
kiem(!!c1 && c1.danh_sach_khoan_muc.length === 60 && c1.danh_sach_khoan_muc.every(function (x) { return x.id && x.ten; }), 'WF-R: đủ id khoản mục để AI trả cap_nhat_so');
kiem(!!c1 && (c1.da_rut_gon || []).indexOf('van_ban_lien_quan') >= 0, 'WF-R: phần bị rút ghi ở da_rut_gon');
const j2 = goi(''), c2 = JSON.parse(phan(j2.prompt));
kiem(!c2.da_rut_gon && c2.danh_sach_khoan_muc[0].du_toan_vnd === 1000000, 'WF-R: ngữ cảnh ngắn giữ nguyên, không rút');

// 2. WF-R Chon_File: tìm được / không tìm được file gốc
const cf = function (ds) { return chay('WF-R/Chon_File.js', { Lay_Viec: [j1] }, ds)[0].json; };
const co = cf([{ id: 'zzzz' + j1.duoi_id, name: 'a' }]), kh = cf([{ id: 'khongkhop', name: 'b' }]);
kiem(co.prompt === j1.prompt && co.model === 'models/manh' && !!co.file_id, 'WF-R: có file gốc thì giữ lời nhắc, MODEL_MANH');
kiem(kh.model === 'models/re' && kh.prompt.indexOf('Tài liệu đính kèm là bản gốc') < 0 && /Không có tài liệu gốc đính kèm/.test(kh.prompt), 'WF-R: không có file gốc thì lời nhắc không báo có tài liệu đính kèm');
kiem(kh.prompt.indexOf(dl) > 0, 'WF-R: không có file gốc vẫn giữ đủ dữ liệu');

// 3. SW-KT Lap_AI1: có và chưa có khung tham chiếu
const ai1 = function (khung) { return chay('SW-KT/Lap_AI1.js', { Chuan_Bi: [{ loai: 'PL', dossier_id: DID, model: 'm', khung_all: { PL: khung } }], Doc_Findings: [] }, [{ kieu: 'xlsx', o: [{ ma: 'S!A1', chu: 'Tên' }] }])[0].json.prompt; };
const kk = ai1(''), ck = ai1('Bố cục: 4 sheet');
kiem(!/rà theo hiểu biết về mẫu biểu/.test(kk) && !/thiếu hoặc thừa so với bố cục mẫu/.test(kk) && /KHÔNG nhận xét bố cục/.test(kk), 'SW-KT: chưa có khung thì không rà mẫu biểu theo hiểu biết');
kiem(/thiếu hoặc thừa so với bố cục mẫu/.test(ck) && /Bố cục: 4 sheet/.test(ck) && !/KHÔNG nhận xét bố cục/.test(ck), 'SW-KT: có khung thì rà bố cục như trước');

// 4. SW-File Gop_Bo_Mau: Mẫu 03 nhiều nguồn vốn, code cộng
const m03 = function (theoNam, lk) {
  const bm = { danh_sach_mau: [{ mau: '03' }], mau_03: { luy_ke: { duoc_giao_vnd: lk, da_giai_ngan_vnd: lk, tam_ung_vnd: 0 }, theo_nam: theoNam } };
  return chay('SW-File/Gop_Bo_Mau.js', { Can_Boc_Mau: [{ ctx: { cfg: {} }, data: { loai_ho_so: 'mau_03_qtda' }, flags: [] }] }, [{ text: JSON.stringify(bm) }])[0].json.data.mau_qtda.m03.theo_nam;
};
const n = function (nam, nguon, v) { return { nam: nam, nguon: nguon, duoc_giao_vnd: v, da_giai_ngan_vnd: v, tam_ung_vnd: v === null ? null : 0 }; };
const a1 = m03([n('2023', null, null), n('2023', 'NS tỉnh', 300), n('2023', 'NS huyện', 200), n('2024', 'NS tỉnh', 100)], 600);
kiem(a1.length === 2 && a1[0].da_giai_ngan_vnd === 500 && a1[1].da_giai_ngan_vnd === 100, 'Mẫu 03: cộng các nguồn trong năm, bỏ dòng năm trống');
const a2 = m03([n('2023', null, 500), n('2023', 'NS tỉnh', 300), n('2023', 'NS huyện', 200), n('2024', null, 100)], 600);
kiem(a2.length === 2 && a2[0].da_giai_ngan_vnd === 500, 'Mẫu 03: dòng năm có số thì không cộng dòng nguồn (không nhân đôi)');
const a3 = m03([{ nam: '2023', duoc_giao_vnd: 500, da_giai_ngan_vnd: 500, tam_ung_vnd: 0 }, { nam: '2024 kéo dài 2025', duoc_giao_vnd: 0, da_giai_ngan_vnd: 100, tam_ung_vnd: 0 }], 600);
kiem(a3.length === 2 && a3[0].da_giai_ngan_vnd === 500 && a3[1].nam === '2024 kéo dài 2025', 'Mẫu 03: kết quả dạng cũ (không có nguon) không đổi');
kiem(!/nhiều nguồn thì cộng/.test(doc('SW-File/Gemini_Boc_Mau.txt')), 'Mẫu 03: lời nhắc không bảo Gemini cộng');

// 5. Quy tắc tiên quyết người dùng đã chốt phải còn trong lời nhắc
const R = doc('WF-R/Gom_Ngu_Canh.js');
[['WF-R/Gom_Ngu_Canh.js', /Ý KIẾN CỦA CHUYÊN VIÊN LÀ KẾT LUẬN CUỐI CÙNG/], ['WF-R/Gom_Ngu_Canh.js', /không tự cộng, trừ, nhân, chia/], ['WF-R/Gom_Ngu_Canh.js', /Nghị định 193\/2026\/NĐ-CP, Thông tư 73\/2026\/TT-BTC/],
  ['SW-KT/Lap_AI1.js', /KHÔNG dùng hiểu biết ngoài hồ sơ/], ['SW-KT/Lap_AI2.js', /Giữ nguyên MỌI chữ số/],
  ['SW-File/Gemini_Boc_Tach.txt', /không suy đoán/], ['SW-File/Gemini_Boc_Mau.txt', /không tự cộng/], ['SW-File/Gemini_Boc_KL.txt', /không tự cộng/], ['SW-File/Gemini_Boc_KT.txt', /không tự cộng/]
].forEach(function (x) { kiem(x[1].test(doc(x[0])), 'Quy tắc tiên quyết còn trong ' + x[0] + ': ' + x[1].source.slice(0, 50)); });
kiem(/gói thầu Hệ thống phòng cháy chữa cháy/.test(R) && !/CẤM: dùng các từ/.test(R), 'WF-R: không cấm từ là tên riêng, thuật ngữ của hồ sơ');
console.log('Thử lời nhắc (audit prompt): ' + (loi ? loi + ' lỗi' : 'không lỗi'));
process.exit(loi ? 1 : 0);
