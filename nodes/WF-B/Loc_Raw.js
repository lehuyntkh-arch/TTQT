// Số thay thế (✎) cần ghi vào Raw_Chi_Phi_CDT theo row_number; bỏ _dich vì Raw có cột _dich
return $input.all().map(function (i) { const o = Object.assign({}, i.json); delete o._dich; return { json: o }; });
