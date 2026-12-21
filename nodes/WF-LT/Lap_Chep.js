// Bản chuyên viên chốt của phụ lục, báo cáo, quyết định: chép vào thư mục hồ sơ trong Luu_Tru, đặt tên thống nhất <Loại>_<mã hồ sơ><đuôi file gốc>
const k = $('Kiem_Xac_Nhan').first().json, thuMuc = $input.first().json.id;
if (!thuMuc) throw new Error('Khong tao duoc thu muc luu tru cho ho so ' + k.dossier_id);
const TEN = { PL: 'PhuLuc', BC: 'BaoCao', QD: 'QuyetDinh' };
return $('Chon_Ban_Chot').all().map(function (i) { return i.json || {}; }).filter(function (f) { return f.vai === 'hoan_chinh'; }).map(function (f) {
  const duoi = (String(f.ten || '').match(/\.[A-Za-z0-9]{2,5}$/) || [''])[0].toLowerCase();
  return { json: { id: f.id, loai: f.loai, ten_goc: f.ten, ten_moi: TEN[f.loai] + '_' + k.dossier_id + duoi, folder: thuMuc } };
});