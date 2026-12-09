// Chọn bộ mẫu theo thẩm quyền phê duyệt (QĐ 2475/QĐ-UBND về ủy quyền phê duyệt quyết toán)
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const cfg = {};
try { $('Doc_Config').all().forEach(function (i) { if (i.json.key) { cfg[String(i.json.key)] = i.json.value; } }); } catch (e) { }
const da = {};
try { $('Doc_Thong_Tin_Du_An').all().forEach(function (i) { const r = i.json; if (r && String(r.dossier_id) === did && r.key) { da[String(r.key)] = r.value; } }); } catch (e) { }
const nhom = String(da.nhom_du_an || '').toUpperCase().replace('NHÓM', '').replace('NHOM', '').trim();
const cap = String(da.cap_quan_ly || '').toLowerCase().trim();
const ghiDe = String(da.tham_quyen || '').toUpperCase().trim();
const canhBao = [];
let pd;
if (ghiDe === 'STC' || ghiDe === 'UBND') { pd = ghiDe; canhBao.push('Tham quyen lay theo khoa tham_quyen = ' + ghiDe + ' trong Thong_Tin_Du_An.'); }
else if (nhom === 'C') {
  pd = 'STC';
  if (cap === '') canhBao.push('Chua co cap_quan_ly (tinh/xa): tam coi la du an cap tinh do Giam doc So Tai chinh phe duyet theo QD 2475.');
  if (cap === 'xa') canhBao.push('Du an cap xa quan ly: khong thuoc pham vi uy quyen QD 2475. Kiem tra lai tham quyen; tam dung mau So Tai chinh.');
} else if (nhom === 'A' || nhom === 'B') { pd = 'UBND'; }
else { pd = 'STC'; canhBao.push('Chua co nhom_du_an (A/B/C): tam dung mau So Tai chinh phe duyet. Can bo sung truoc khi trinh.'); }
const can = function (k) { if (!cfg[k]) { throw new Error('Thieu khoa ' + k + ' trong Config_He_Thong (ID file mau trong 03_Mau_bieu).'); } return String(cfg[k]).trim(); };
const chung = { dossier_id: did, cap_phe_duyet: pd, canh_bao: canhBao.join(' '), xuat_folder_id: cfg.XUAT_FOLDER_ID || 'root' };
let ds;
if (pd === 'UBND') {
  ds = [
    { file_id: can('MAU_BC_TO_THAM_TRA'), vai_tro: 'BC_TO', ten_xuat: 'BaoCao_ToThamTra' },
    { file_id: can('MAU_BC_PHONG'), vai_tro: 'BC_PHONG', ten_xuat: 'BaoCao_Phong_NoiBo' },
    { file_id: can('MAU_QD_UBND'), vai_tro: 'QD', ten_xuat: 'DuThao_QD_UBND' }
  ];
} else {
  ds = [
    { file_id: can('MAU_BC_PHONG'), vai_tro: 'BC_PHONG', ten_xuat: 'BaoCao_Phong' },
    { file_id: can('MAU_QD_STC'), vai_tro: 'QD', ten_xuat: 'DuThao_QD_STC' }
  ];
}
// Mẫu phụ lục Excel của Phòng (sheet BC-*, QĐ-*): Dung_Phu_Luc điền số liệu vào chính file mẫu; chưa có khóa thì dựng phụ lục như trước
const khoaPL = pd === 'UBND' ? 'MAU_PL_UBND' : 'MAU_PL_STC';
if (cfg[khoaPL]) ds.push({ file_id: String(cfg[khoaPL]).trim(), vai_tro: 'PL', ten_xuat: 'PhuLuc' });
return ds.map(function (x) { return { json: Object.assign({}, chung, x) }; });
