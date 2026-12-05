// status tự động: có ý kiến ở y_kien_cv thì "Ý kiến riêng"; xóa ý kiến thì trở về "Mới"
const out = [];
$('Doc_Findings_Nhanh').all().forEach(function (i) { const f = i.json || {}; if (!f.finding_id) { return; } const y = String(f.y_kien_cv || '').trim();
  if (y && f.status !== 'Ý kiến riêng') { out.push({ json: { finding_id: f.finding_id, status: 'Ý kiến riêng' } }); }
  else if (!y && f.status === 'Ý kiến riêng') { out.push({ json: { finding_id: f.finding_id, status: 'Mới' } }); } });
return out.length ? out : [{ json: { _rong: true } }];
