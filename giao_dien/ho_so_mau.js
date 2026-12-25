// Dữ liệu đối chiếu R09 dùng trong kiểm thử, không thay đổi hồ sơ mẫu trên đĩa.
const h = require('./mau/ho_so_mau.json');
const ref = h.raw[0].ref_id;
module.exports = {
  ...h,
  raw: [...h.raw, ...h.raw.map((r, i) => ({ ...r, name: i === 0 ? 'Tổng số' : r.name, row_number: h.raw.length + i + 2, ref_id: 'PL-MAU002' }))],
  index_manifest: [
    { ref_id: ref, file_name: 'Mẫu 04 – Chi phí đầu tư.xlsx', doc_group: 'CHI_PHI' },
    { ref_id: 'PL-MAU002', file_name: 'Tờ trình quyết toán.pdf', doc_group: 'PHAP_LY', doc_no: '02/TTr' }
  ]
};
