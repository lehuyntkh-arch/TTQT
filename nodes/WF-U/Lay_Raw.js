// Số chuyên viên nhập tay ở bảng chi phí cũ, chép sang dòng tương ứng của bảng mới (Lap_Ke_Hoach đã chọn dòng); số ghi dạng số
const k = $('Lap_Ke_Hoach').first().json;
const SO = { winning_bid_or_contract_vnd: 1, verified_settlement_vnd: 1, paid_amount_vnd: 1, tmdt_vnd: 1 };
const ra = (k.raw_cap_nhat || []).map(function (u) {
  const o = { row_number: u.row_number };
  Object.keys(u).forEach(function (f) {
    if (f === 'row_number') { return; }
    let v = u[f];
    if (SO[f] && typeof v === 'string') { const n = Number(v.split(',').join('').replace(/\s/g, '')); if (v.trim() !== '' && isFinite(n)) { v = Math.round(n); } }
    o[f] = v;
  });
  return { json: o };
});
return ra.length ? ra : [{ json: { _bo: true } }];
