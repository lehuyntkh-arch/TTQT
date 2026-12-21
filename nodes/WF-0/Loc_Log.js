// Google Sheets giới hạn 50.000 ký tự mỗi ô: cắt ghi_chu còn 45.000 ký tự
const ra = $input.all().filter(function (i) { return i.json._dich === 'log'; }).map(function (i) { const o = Object.assign({}, i.json); delete o._dich; const gc = String(o.ghi_chu || ''); if (gc.length > 45000) { o.ghi_chu = gc.slice(0, 45000) + ' ...[cat bot ' + (gc.length - 45000) + ' ky tu]'; } return { json: o }; });
// Loc_Thong_Tin chia danh_muc_vb_json, phan_bo_json tối đa 8 mảnh × 45.000 ký tự (KICH, TOI_DA ở Loc_Thong_Tin): dài hơn thì phần thừa bị bỏ,
// WF-B, WF-C ghép lại ra JSON hỏng. Ghi Run_Log can_xem (WF-E gom thành lỗi mềm) để không mất im lặng (rà soát kho, 20/12/2026).
const KICH = 45000, TOI_DA = 8, CHIA = ['danh_muc_vb_json', 'phan_bo_json'];
$input.all().filter(function (i) { return i.json._dich === 'ttda' && CHIA.indexOf(String(i.json.key)) >= 0; }).forEach(function (i) {
  const n = String(i.json.value === null || i.json.value === undefined ? '' : i.json.value).length;
  if (n <= KICH * TOI_DA) return;
  ra.push({ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-0_Chay_Tron_Goi', node: 'Loc_Thong_Tin', dossier_id: i.json.dossier_id, trang_thai: 'can_xem', token_vao: 0, token_ra: 0,
    ghi_chu: 'Thong_Tin_Du_An ' + i.json.key + ' dai ' + n + ' ky tu, vuot ' + (KICH * TOI_DA) + ' (8 manh): phan thua bi bo, WF-B, WF-C doc ra JSON hong; can tang TOI_DA o Loc_Thong_Tin, Doc_Thong_Tin_Du_An' } });
});
return ra;