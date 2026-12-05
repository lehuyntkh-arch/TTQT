const cfg = {};
$input.all().forEach(function (r) {
  if (r.json.key) { cfg[String(r.json.key)] = r.json.value; }
});
const d = $('Nhan_File').first().json;
const hopLe = function (v) { return typeof v === 'string' && v.indexOf('models/') === 0; };
cfg.MODEL_RE = hopLe(cfg.MODEL_RE) ? cfg.MODEL_RE : 'models/gemini-3.5-flash-lite';
cfg.MODEL_MANH = hopLe(cfg.MODEL_MANH) ? cfg.MODEL_MANH : 'models/gemini-3.5-flash';
// Văn bản quan trọng nhận ra ngay từ tên file thì bóc bằng MODEL_MANH từ đầu (người dùng chốt 26/11/2026):
// hợp đồng, phụ lục hợp đồng, QĐ phê duyệt/điều chỉnh dự án (BCNCKT, BCKTKT), QĐ kết quả lựa chọn nhà thầu/chỉ định thầu, mẫu biểu quyết toán (QTDA).
// File khác bóc bằng MODEL_RE; nếu lỗi hoặc Gemini nhận ra là văn bản quan trọng thì Phan_Tich_Json cho đọc lại bằng MODEL_MANH.
const ten = String(d.ten_file || '').normalize('NFC').toLowerCase();
const kd = ten.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const QUAN_TRONG = /hop dong|phu luc|plhd|\bhd\b|phe duyet du an|dieu chinh du an|bcnckt|bcktkt|bao cao kinh te|nghien cuu kha thi|ket qua lua chon nha thau|kqlcnt|chi dinh thau|qtda|mau (so )?0[1-7]\b|bao cao quyet toan|bcqt/;
const LOAI_TRU = /nghiem thu|thanh ly|bao lanh|tam ung|thanh toan|ho so du thau|hsdt|hsmt|ho so moi thau|ban ve|nhat ky|chung chi|nang luc/;
cfg.MANH_THEO_TEN = cfg.MODEL_MANH !== cfg.MODEL_RE && QUAN_TRONG.test(kd) && !LOAI_TRU.test(kd);
cfg.MODEL_BOC = cfg.MANH_THEO_TEN ? cfg.MODEL_MANH : cfg.MODEL_RE;
// trang_dau > 0: file PDF > 40 MB, chỉ đọc N trang đầu (WF-0 gửi; người dùng chốt 02/12/2026)
return [{ json: { dossier_id: d.dossier_id, package_id: d.package_id || 'CHUNG', file_id: d.file_id, ten_file: d.ten_file, trang_dau: Number(d.trang_dau) || 0, cfg: cfg } }];
