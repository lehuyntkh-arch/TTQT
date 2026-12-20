// Chọn bộ mẫu theo thẩm quyền phê duyệt (QĐ 2475/QĐ-UBND về ủy quyền phê duyệt quyết toán)
// Mẫu Word/Excel lấy theo TÊN FILE trong thư mục 03_Mau_bieu (node Liet_Ke_Mau, MAU_BIEU_FOLDER_ID), file mới nhất cho từng vai trò;
// không tìm thấy thì dùng ID trong Config_He_Thong (MAU_*). Quy ước tên (bỏ dấu, không phân biệt hoa thường):
//   "Nhóm C - Bao cao…" (.docx) → MAU_BC_PHONG; "Nhóm C - Quyet dinh…" → MAU_QD_STC; "Nhóm C - Phụ lục…" (.xlsx) → MAU_PL_STC;
//   "Nhóm A,B - Bao cao…" → MAU_BC_TO_THAM_TRA; "Nhóm A,B - Quyet dinh…" → MAU_QD_UBND; "Nhóm A,B - Phụ lục…" → MAU_PL_UBND.
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const cfg = {};
try { $('Doc_Config').all().forEach(function (i) { if (i.json.key) { cfg[String(i.json.key)] = i.json.value; } }); } catch (e) { }
const da = {};
try { $('Doc_Thong_Tin_Du_An').all().forEach(function (i) { const r = i.json; if (r && String(r.dossier_id) === did && r.key) { da[String(r.key)] = r.value; } }); } catch (e) { }
const nhom = String(da.nhom_du_an || '').toUpperCase().replace('NHÓM', '').replace('NHOM', '').trim();
const cap = String(da.cap_quan_ly || '').toLowerCase().trim();
// WF-C2, WF-C3 (che_do bao_cao, quyet_dinh): thẩm quyền theo phụ lục hoàn chỉnh (sheet Thong_Tin_Chung, dòng tham_quyen cột E) do WF-C2 chuyền vào
const fm = $('Form_Ma_Ho_So').first().json;
const ghiDe = String(fm.tham_quyen || da.tham_quyen || '').toUpperCase().trim();
const canhBao = [];
let pd;
if (ghiDe === 'STC' || ghiDe === 'UBND') { pd = ghiDe; canhBao.push('Tham quyen lay theo khoa tham_quyen = ' + ghiDe + ' trong Thong_Tin_Du_An.'); }
else if (nhom === 'C') {
  pd = 'STC';
  if (cap === '') canhBao.push('Chua co cap_quan_ly (tinh/xa): tam coi la du an cap tinh do Giam doc So Tai chinh phe duyet theo QD 2475.');
  if (cap === 'xa') canhBao.push('Du an cap xa quan ly: khong thuoc pham vi uy quyen QD 2475. Kiem tra lai tham quyen; tam dung mau So Tai chinh.');
} else if (nhom === 'A' || nhom === 'B') { pd = 'UBND'; }
else { pd = 'STC'; canhBao.push('Chua co nhom_du_an (A/B/C): tam dung mau So Tai chinh phe duyet. Can bo sung truoc khi trinh.'); }

// Tìm mẫu theo tên file trong 03_Mau_bieu
const boDau = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); };
const KHOA = { C: { BC: 'MAU_BC_PHONG', QD: 'MAU_QD_STC', PL: 'MAU_PL_STC' }, AB: { BC: 'MAU_BC_TO_THAM_TRA', QD: 'MAU_QD_UBND', PL: 'MAU_PL_UBND' } };
const timThay = {}, trung = {};
let dsFile = [];
try { dsFile = $('Liet_Ke_Mau').all().map(function (i) { return i.json || {}; }); } catch (e) { }
dsFile.forEach(function (f) {
  if (!f.id || !f.name || f.trashed === true) return;
  const t = boDau(f.name).replace(/\s+/g, ' ').trim();
  const m = t.match(/^nhom\s*(c|a\s*[,&\-–\/ ]?\s*(?:va\s*)?b)\b/);
  if (!m) return;
  const nh = m[1] === 'c' ? 'C' : 'AB';
  const duoi = (t.match(/\.([a-z0-9]+)$/) || [])[1] || '';
  let vt = '';
  if (/bao cao/.test(t) && duoi === 'docx') vt = 'BC';
  else if (/quyet dinh/.test(t) && duoi === 'docx') vt = 'QD';
  else if (/phu luc/.test(t) && duoi === 'xlsx') vt = 'PL';
  if (!vt) return;
  const k = KHOA[nh][vt];
  const tg = [f.modifiedTime, f.createdTime].map(function (x) { return Date.parse(x || '') || 0; }).reduce(function (a, b) { return Math.max(a, b); }, 0);
  if (timThay[k]) { trung[k] = (trung[k] || [timThay[k].name]).concat([f.name]); if (tg <= timThay[k].tg) return; }
  timThay[k] = { id: String(f.id), name: String(f.name), tg: tg };
});
Object.keys(trung).forEach(function (k) { canhBao.push('03_Mau_bieu co nhieu file cho ' + k + ' (' + trung[k].join('; ') + '): dung file moi nhat ' + timThay[k].name + '.'); });
const nguonMau = [];
const lay = function (k, batBuoc) {
  if (timThay[k]) { nguonMau.push(k + '=' + timThay[k].name); return timThay[k].id; }
  if (cfg[k]) { nguonMau.push(k + '=Config'); if (dsFile.length) canhBao.push('Khong thay file mau ' + k + ' theo ten trong 03_Mau_bieu: dung ID trong Config_He_Thong.'); return String(cfg[k]).trim(); }
  if (batBuoc) throw new Error('Khong tim thay mau ' + k + ': dat file dung quy uoc ten vao 03_Mau_bieu (vi du "Nhom C - Bao cao ….docx") hoac ghi ID vao Config_He_Thong.');
  return '';
};
const chung = { dossier_id: did, cap_phe_duyet: pd, canh_bao: '', xuat_folder_id: cfg.XUAT_FOLDER_ID || 'root' };
let ds;
if (pd === 'UBND') {
  ds = [
    { file_id: lay('MAU_BC_TO_THAM_TRA', true), vai_tro: 'BC_TO', ten_xuat: 'BaoCao_ToThamTra' },
    { file_id: lay('MAU_BC_PHONG', true), vai_tro: 'BC_PHONG', ten_xuat: 'BaoCao_Phong_NoiBo' },
    { file_id: lay('MAU_QD_UBND', true), vai_tro: 'QD', ten_xuat: 'DuThao_QD_UBND' }
  ];
} else {
  ds = [
    { file_id: lay('MAU_BC_PHONG', true), vai_tro: 'BC_PHONG', ten_xuat: 'BaoCao_Phong' },
    { file_id: lay('MAU_QD_STC', true), vai_tro: 'QD', ten_xuat: 'DuThao_QD_STC' }
  ];
}
// Mẫu phụ lục Excel của Phòng (sheet BC-*, QĐ-*): Dung_Phu_Luc điền số liệu vào chính file mẫu; không có mẫu thì dựng phụ lục như trước
const idPL = lay(pd === 'UBND' ? 'MAU_PL_UBND' : 'MAU_PL_STC', false);
if (idPL) ds.push({ file_id: idPL, vai_tro: 'PL', ten_xuat: 'PhuLuc' });
// che_do 'phu_luc' (WF-C1, luồng xuất 3 bước, chốt 17/12/2026): chỉ xuất phụ lục; tải thêm mẫu báo cáo chính (Phòng / Tổ thẩm tra) để Soan_File
// lấy nội dung từng đoạn vào sheet Thong_Tin_Chung, không xuất file Word
if (String($('Form_Ma_Ho_So').first().json.che_do || '').trim() === 'phu_luc') {
  if (!idPL) throw new Error('Che do chi phu luc: khong tim thay mau phu luc (.xlsx) trong 03_Mau_bieu hoac Config_He_Thong.');
  ds = ds.filter(function (x) { return x.vai_tro === 'PL' || x.vai_tro === (pd === 'UBND' ? 'BC_TO' : 'BC_PHONG'); });
  ds.forEach(function (x) { if (x.vai_tro !== 'PL') x.chi_doc = true; });
}
// che_do 'bao_cao' (WF-C2, luồng xuất 3 bước): chỉ báo cáo chính (Phòng khi STC phê duyệt; nhóm A, B chỉ báo cáo Tổ thẩm tra) + phụ lục hoàn chỉnh (vai trò PL_HC)
if (String(fm.che_do || '').trim() === 'bao_cao') {
  if (!fm.pl_file_id) throw new Error('Che do bao_cao: thieu pl_file_id (phu luc hoan chinh).');
  ds = ds.filter(function (x) { return x.vai_tro === (pd === 'UBND' ? 'BC_TO' : 'BC_PHONG'); });
  ds.push({ file_id: String(fm.pl_file_id), vai_tro: 'PL_HC', ten_xuat: 'PhuLucHoanChinh' });
}
// che_do 'quyet_dinh' (WF-C3): chỉ mẫu quyết định + phụ lục hoàn chỉnh (PL_HC, dán sheet QĐ-…) + báo cáo hoàn chỉnh (BC_HC, nguồn số liệu)
if (String(fm.che_do || '').trim() === 'quyet_dinh') {
  if (!fm.pl_file_id) throw new Error('Che do quyet_dinh: thieu pl_file_id (phu luc hoan chinh).');
  if (!fm.bc_file_id) throw new Error('Che do quyet_dinh: thieu bc_file_id (bao cao hoan chinh).');
  ds = ds.filter(function (x) { return x.vai_tro === 'QD'; });
  ds.push({ file_id: String(fm.pl_file_id), vai_tro: 'PL_HC', ten_xuat: 'PhuLucHoanChinh' });
  ds.push({ file_id: String(fm.bc_file_id), vai_tro: 'BC_HC', ten_xuat: 'BaoCaoHoanChinh' });
}
canhBao.push('Mau: ' + nguonMau.join('; '));
chung.canh_bao = canhBao.join(' ');
return ds.map(function (x) { return { json: Object.assign({}, chung, x) }; });
