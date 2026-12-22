// Sinh giao_dien/mau/ho_so_mau.json (hồ sơ xem thử của giao diện) từ test/du_lieu/TEST-DS06.json: đổi tên riêng, thêm vài tình huống (R05, R12),
// file mẫu Word tối giản tự dựng (không đưa mẫu của Phòng lên kho). Chạy: npm run ho-so-mau
const fs = require('fs'), path = require('path'), PizZip = require('pizzip');
const { GOC } = require('./chung');
const doc = function (p) { return fs.readFileSync(path.join(GOC, p), 'utf8'); };
const mk = function (map) { return function (n) { const a = (map[n] || []).map(function (j) { return { json: j }; }); return { all: function () { return a; }, first: function () { return a[0] || { json: {} }; } }; }; };
const ch = function (p, map, inp) { inp = inp || []; return new Function('$', '$input', doc(p))(mk(map), { all: function () { return inp; }, first: function () { return inp[0] || { json: {} }; } }); };
const D = JSON.parse(doc('test/du_lieu/TEST-DS06.json')), did = 'TEST-DS06';
D.Exact_Store.forEach(function (r) {
  if (r.chunk_total > 1) return; let j; try { j = JSON.parse(r.payload_json); } catch (e) { return; }
  if (r.ref_id === 'HD-oS-Ic4') j.hop_dong.co_cau_gia = { xay_dung_vnd: 4825900000, thiet_bi_vnd: 138056000, khac_vnd: null, trang: '12' };
  const q = j.mau_qtda; if (q && q.m07) (q.m07.dong || []).forEach(function (d) { if (d.da_giai_ngan_vnd === 157412000) d.da_giai_ngan_vnd = 160822000; });
  r.payload_json = JSON.stringify(j);
});
const ex = ch('nodes/WF-0/Doc_Exact_Store.js', { Doc_Exact_Store_Tho: D.Exact_Store }).map(function (i) { return i.json; });
const base = { Gop_Config: [{ dossier_id: did }], Doc_Raw_Chi_Phi_CDT: D.Raw_Chi_Phi_CDT, Doc_TTDA_Cu: D.Thong_Tin_Du_An, Gom_File: [{ dossier_id: did, _liet_ke: [] }], Loc_Doc_Them: [], Doc_Exact_Store: ex };
const th = ch('nodes/WF-0/Tong_Hop_Thong_Tin.js', base), pn = ch('nodes/WF-0/Phan_Nhom_Ho_So.js', base, th), tt = {};
D.Thong_Tin_Du_An.forEach(function (r) { tt[r.key] = Object.assign({}, r); });
pn.filter(function (i) { return i.json.key; }).forEach(function (i) { tt[i.json.key] = Object.assign({ dossier_id: did }, i.json); });
Object.keys(tt).filter(function (k) { return /__\d+$/.test(k); }).sort().forEach(function (k) { const b = k.replace(/__\d+$/, ''); if (tt[b]) tt[b].value = String(tt[b].value) + String(tt[k].value); delete tt[k]; });
const phan = function (d) { return th.filter(function (i) { return i.json._dich === d; }).map(function (i) { return i.json; }); };
const w = function (t) { return '<w:p><w:r><w:t>' + t + '</w:t></w:r></w:p>'; }, z = new PizZip(), NG = 'http://schemas.openxmlformats.org/';
z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="' + NG + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
z.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="' + NG + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NG + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
z.file('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="' + NG + 'wordprocessingml/2006/main"><w:body>' + w('BÁO CÁO KẾT QUẢ THẨM TRA') + '<w:sectPr/></w:body></w:document>');
const H = { did: did, ttda: Object.values(tt), raw: D.Raw_Chi_Phi_CDT.map(function (r, i) { return Object.assign({ row_number: i + 2 }, r); }), nv: phan('nv'), vtn: phan('vtn'), phap_ly: [], hop_dong: [], nghiem_thu: [], findings: [],
  chon_mau: [{ dossier_id: did, cap_phe_duyet: 'STC', canh_bao: '', xuat_folder_id: 'root', file_id: 'mau_bc', vai_tro: 'BC_PHONG', ten_xuat: 'BaoCao_Phong', chi_doc: true }], mau: { mau_bc: z.generate({ type: 'nodebuffer', compression: 'DEFLATE' }).toString('base64') } };
const DOI = [['Suối Tiên', 'Phước An'], ['SUỐI TIÊN', 'PHƯỚC AN'], ['Diên Khánh', 'An Bình'], ['Trụ sở làm việc Công an xã', 'Trụ sở làm việc UBND xã'], ['trụ sở làm việc Công an xã', 'trụ sở làm việc UBND xã'], ['trụ sở CA xã', 'trụ sở UBND xã'], ['Dự toán CA xã', 'Dự toán xã'], ['CA PHƯỚC AN', 'PHƯỚC AN'], ['Công an tỉnh Khánh Hòa', 'Ban Quản lý dự án tỉnh'], ['Công an tỉnh', 'Ban Quản lý dự án tỉnh'], ['Công an', 'Ban QLDA'], ['CÔNG AN', 'BAN QLDA'], ['CATPH10', 'BQLKH'], ['CAT(PH10)', 'BQL(KH)'], ['CAT-PHC(TC)', 'BQL-TC'], ['CAT-PH10', 'BQL-KH'], ['/QĐ-CAT', '/QĐ-BQL'], ['Kiến Việt Nha Trang', 'Minh Khang'], ['Kiến Việt', 'Minh Khang'], ['KIẾN VIỆT NHA TRANG', 'MINH KHANG'], ['86 Nha Trang', 'Hải Đăng'], ['86 NHA TRANG', 'HẢI ĐĂNG'], ['TL Nha Trang', 'Tân Lập'], ['Thanh Vinh', 'Đông Phong'], ['THANH VINH', 'ĐÔNG PHONG'], ['Hoa Việt', 'Trường Sơn'], ['HOA VIỆT', 'TRƯỜNG SƠN'], ['PVI Khánh Hòa', 'Bình Minh'], ['PVI KHÁNH HÒA', 'BÌNH MINH'], ['Miền Trung', 'Nam Hải'], ['Công ty TNHH Xây dựng và Đầu tư', 'Công ty TNHH Xây dựng An Phát'], ['Khánh Hòa', 'Phú Khê'], ['KHÁNH HÒA', 'PHÚ KHÊ'], ['Khanh Hoa', 'Phu Khe'], ['Ninh Hòa', 'Phú Lộc'], [did, 'HO-SO-MAU']];
const doi = function (o) { let t = JSON.stringify(o).normalize('NFC'); DOI.forEach(function (d) { t = t.split(d[0]).join(d[1]); }); return JSON.parse(t); };
const M = doi(H);
// Findings đầu kỳ do chính WF-B tính trên dữ liệu đã đổi tên
const fb = ch('nodes/WF-B/Chay_Quy_Tac.js', { Form_Ma_Ho_So: [{ dossier_id: M.did }], Doc_Thong_Tin_Du_An: M.ttda, Doc_Raw_Chi_Phi_CDT: M.raw.map(function (r) { return Object.assign({}, r); }), Doc_Nguon_Von: M.nv, Doc_Von_Theo_Nam: M.vtn, Doc_Findings_Cu: [] });
M.findings = fb.filter(function (i) { return i.json._dich === 'finding'; }).map(function (i) { const o = Object.assign({ dossier_id: M.did, status: 'Mới', y_kien_cv: '' }, i.json); delete o._dich; if (!o.status) o.status = 'Mới'; return o; });
fs.mkdirSync(path.join(GOC, 'giao_dien', 'mau'), { recursive: true });
fs.writeFileSync(path.join(GOC, 'giao_dien', 'mau', 'ho_so_mau.json'), JSON.stringify(M) + '\n');
const sot = JSON.stringify(M).match(/Công an|Nha Trang|Khánh H[òo]a|\bCAT\b/g); console.log('Hồ sơ mẫu: ' + M.findings.length + ' phát hiện, ' + M.raw.length + ' dòng chi phí' + (sot ? '; CÒN TÊN RIÊNG ' + sot.length : ''));
