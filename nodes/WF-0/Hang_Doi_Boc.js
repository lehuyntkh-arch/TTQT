// Vòng 1: nhận danh sách file từ Gom_File. Vòng sau: nhận lại các file lỗi từ Kiem_Vong (qua node chờ).
const dau = $input.first().json || {};
if (dau._vong_sau) { return (dau.con_lai || []).map(function (f) { return { json: f }; }); }
return $input.all();
