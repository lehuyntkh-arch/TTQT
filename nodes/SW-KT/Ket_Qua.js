// Kết quả trả cho nơi gọi (WF-C1, sau này WF-C2/C3): dat, số vòng, số chỗ sửa/từ chối/ghi chú, token, tom_tat (một dòng cho Xuat_Tu_Dong).
// Chỉ trả kết quả phiên cuối sau khi kiểm tra Drive.
const k = $('Ket_Thuc').last().json;
const tom = k.tom_tat + (k.lan_ra ? ' | Drive đổi phiên bản, đã rà lại miễn phí ' + k.lan_ra + ' lần' : '');
const r = Object.assign({}, k); delete r.log; delete r.moc; r.tom_tat = tom; r.trang_thai = /lỗi/.test(tom) ? 'loi' : 'xong';
return [{ json: r }];
