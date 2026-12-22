// File mẫu (Word, Excel) thành base64 để trình duyệt dựng bản nháp; quá 15 MB thì báo lỗi
const b = await this.helpers.getBinaryDataBuffer(0, 'data');
if (b.length > 15 * 1024 * 1024) return [{ json: { loi: 'File mẫu quá lớn' } }];
return [{ json: { b64: b.toString('base64') } }];
