const row=$input.first().json;
const soMoi=$('Loc_Log_Thieu').all().filter(i=>!i.json._da_du).length;
return [{json:{thoi_diem:new Date().toISOString(),workflow:'WF-LT_Luu_Tru',node:'Kiem_Log_Nam',trang_thai:'xong',
  ghi_chu:'Run_Log '+row.nam+' đã đối chiếu '+row.da_kiem+' dòng, chép thêm '+soMoi+' dòng. Giữ nguyên nguồn, chờ duyệt dọn.'}}];
