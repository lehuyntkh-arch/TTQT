// Cột khoa = dossier_id|key: Ghi_Locked_Numbers khớp theo cột này để giữ số chốt của hồ sơ khác (người dùng chốt 07/12/2026)
return $input.all().map(function (i) {
  const o = Object.assign({}, i.json);
  o.khoa = String(o.dossier_id || '').trim() + '|' + String(o.key || '').trim();
  return { json: o };
});
