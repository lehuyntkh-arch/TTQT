// Gom cập nhật số liệu (Raw_Chi_Phi_CDT) của mọi dòng đã rà trong lần chạy
const raw = [];
for (let r = 0; r < 50; r++) { let it = []; try { it = $('Doc_Tra_Loi').all(0, r); } catch (e) { break; } if (!it || !it.length) { break; } it.forEach(function (i) { (i.json._raw || []).forEach(function (u) { const o = { row_number: u.row_number }; if (u.verified_settlement_vnd !== undefined) { o.verified_settlement_vnd = u.verified_settlement_vnd; } if (u.paid_amount_vnd !== undefined) { o.paid_amount_vnd = u.paid_amount_vnd; } raw.push({ json: o }); }); }); }
return raw.length ? raw : [{ json: { _rong: true } }];
