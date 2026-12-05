// Cột lech/ghi_chu_lech của Nghiem_Thu cần ghi (theo row_number); bỏ _dich
return $('Doi_Chieu_KL').all().filter(function (i) { return i.json._dich === 'nt'; }).map(function (i) { const o = Object.assign({}, i.json); delete o._dich; return { json: o }; });
