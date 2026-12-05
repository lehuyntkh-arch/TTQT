// Findings cần quyết của lần chạy này: của Chay_Quy_Tac và R13 của Doi_Chieu_KL (bỏ trường điều hướng _dich).
// Trùng finding_id (R13 có ý kiến chuyên viên được Chay_Quy_Tac giữ như "phát hiện không còn") thì lấy bản của Doi_Chieu_KL.
const r13 = (function () { try { return $('Doi_Chieu_KL').all().filter(function (i) { return i.json._dich === 'finding'; }); } catch (e) { return []; } })();
const co = {}; r13.forEach(function (i) { co[i.json.finding_id] = 1; });
const ds = $('Chay_Quy_Tac').all().filter(function (i) { return i.json._dich === 'finding' && !co[i.json.finding_id]; }).concat(r13);
return ds.map(function (i) { const o = Object.assign({}, i.json); delete o._dich; return { json: o }; });
