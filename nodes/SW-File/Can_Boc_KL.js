// Chọn file cần bóc bảng khối lượng chi tiết (bằng MODEL_MANH, nhánh Gemini_Boc_KL):
// hợp đồng, phụ lục hợp đồng, biên bản nghiệm thu khối lượng hoàn thành của gói thi công xây dựng, lắp đặt thiết bị hoặc gói gộp
const j = JSON.parse(JSON.stringify($input.first().json || {}));
const ctx = j.ctx || {};
const cfg = ctx.cfg || {};
const d = j.data || null;
const tat = /^(khong|tat|0|false)$/i.test(String(cfg.BOC_KHOI_LUONG || '').trim());
let loai = null, loaiGoi = null, lyDo = '';
if (d && !j.loi && !tat && /\.(pdf|docx)$/i.test(String(ctx.ten_file || ''))) {
  const lh = String(d.loai_ho_so || '');
  const hop = d.hop_dong || {};
  const nt = d.nghiem_thu || {};
  if (lh === 'hop_dong' || lh === 'phu_luc_hop_dong' || (d.doc_group === 'HOP_DONG' && (hop.so_hop_dong || hop.ten_goi_thau))) {
    loai = (lh === 'phu_luc_hop_dong' || hop.la_phu_luc === true) ? 'phu_luc_hop_dong' : 'hop_dong';
  } else if (lh === 'nghiem_thu' && ['a_b', 'hang_muc_thiet_bi'].indexOf(String(nt.loai_nghiem_thu || '')) >= 0) {
    loai = 'nghiem_thu';
  }
  if (loai) {
    const chinh = [hop.so_goi_thau, hop.ten_goi_thau, nt.goi_thau].filter(Boolean).join(' ');
    const ten = chinh || [nt.hang_muc, d.trich_yeu, ctx.ten_file].filter(Boolean).join(' ');
    const loaiTru = /tư vấn|giám sát|thiết kế|khảo sát|thẩm tra|thẩm định|kiểm định|kiểm toán|bảo hiểm|quản lý dự án|lập (hồ sơ|báo cáo|dự án|quy hoạch)|rà phá bom|đo đạc|cắm mốc|đánh giá tác động|\bTV\d/i;
    const xd = /thi công|xây lắp|xây dựng|sửa chữa|cải tạo|nâng cấp|mở rộng|\bXL\s*\d/i.test(ten);
    const tb = /thiết bị|lắp đặt|mua sắm|cung cấp|\bTB\s*\d/i.test(ten);
    if (loaiTru.test(ten) && !/thi công|xây lắp|lắp đặt|mua sắm/i.test(chinh || ten)) { lyDo = 'goi tu van/dich vu'; loai = null; }
    else if (xd || tb) { loaiGoi = xd && tb ? 'xay_dung_thiet_bi' : (xd ? 'xay_dung' : 'thiet_bi'); }
    else if (loai === 'nghiem_thu') { loaiGoi = String(nt.loai_nghiem_thu) === 'hang_muc_thiet_bi' ? 'thiet_bi' : 'chua_ro'; }
    else { lyDo = 'khong nhan ra goi thi cong/thiet bi'; loai = null; }
  }
}
j._kl_loai = loai;
j._kl_goi = loaiGoi;
if (!loai) { return [{ json: j }]; }
const bin = ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first().binary;
return [{ json: j, binary: bin }];
