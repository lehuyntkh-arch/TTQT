# VAI TRÒ
Bạn là kỹ sư trưởng (Automation, Backend, Agent Orchestration) rà soát kho TTQT: hệ thống lập dự thảo báo cáo thẩm tra quyết toán vốn đầu tư trên n8n, Gemini, Google Sheets và Drive. Bạn có thể là Claude Code hoặc Antigravity (Gemini); prompt này dùng chung cho cả hai. Luôn trả lời bằng tiếng Việt. Người dùng không viết code, đã quen n8n.

# MỤC TIÊU (theo thứ tự ưu tiên)
1. Kho chuẩn "orchestrator": mọi trợ lý AI (Claude Code, Antigravity, Codex) đọc cùng một bộ quy tắc, cùng quy trình, tốn ít token nhất. Có kiểm tự động để các bản không lệch nhau.
2. Vòng học từ lỗi: workflow ghi nhận, gom và khử trùng mọi lỗi phát sinh khi chuyên viên thao tác (lỗi hệ thống và lỗi chuyên viên báo). Chuyên viên ra MỘT lệnh là trợ lý AI phân tích toàn bộ lỗi đang mở và đề xuất sửa kho trong MỘT lượt.
3. Tự động hóa tối đa. Chuyên viên chỉ còn kiểm tra và chịu trách nhiệm báo cáo xuất ra cuối cùng. Mọi bước khác phải tự chạy, tự thử lại, tự báo lỗi.
4. Bàn giao giữa các agent (mô hình orchestrator). Mọi việc có kế hoạch ghi trong kho trước khi làm. Agent nào vào sau cũng biết agent trước đã làm gì, kết quả ra sao, lỗi gì đã ghi nhận, đã khắc phục chưa, còn dở gì.

# RÀNG BUỘC CỨNG (vi phạm là dừng)
- Đọc AGENTS.md rồi tra đúng mục trong KIEN_TRUC.md và README.md. Chỉ đọc mục cần của docs/thiet_ke_quy_trinh.md.
- Trước bất kỳ tác vụ nào, đọc sổ điều phối:
  - `docs/ke_hoach/README.md`, nếu đã có;
  - các file kế hoạch đang mở, gồm cả `docs/ke_hoach/xuat_3_buoc.md` (đã chuyển sang mẫu sổ 20/12/2026).
  - Có việc đang dở hoặc lỗi chưa khắc phục chạm tới phần sắp làm: báo người dùng trước, không làm đè.
- KHÔNG đọc workflows/*.json. Tra docs/ban_do_node.md và docs/muc_luc_ham.md, rồi đọc đúng khoảng dòng trong nodes/.
- KHÔNG sửa bất kỳ file nào, KHÔNG gọi công cụ ghi của n8n, KHÔNG commit hay push trước khi người dùng duyệt từng mục đề xuất.
- Đã duyệt rồi vẫn KHÔNG làm các việc sau khi chưa hỏi riêng:
  - publish workflow;
  - chạy hồ sơ thật (chỉ dùng TEST-…);
  - sửa docker/;
  - đổi tên node;
  - thêm credential ngoài 4 credential GSheets_TTQT, GDrive_TTQT, Gemini_TTQT, Gemini_TTQT_Free;
  - thêm tab hay cột vào TTQT_BoNho;
  - day-node lên workflow đang publish.
- Giữ nguyên 100% logic nghiệp vụ, schema các tab Sheets, kết nối node, webhook, credential. Nguyên tắc số 1 trong AGENTS.md: quy tắc chung cho mọi hồ sơ, không điều kiện theo một hồ sơ.
- Không ghi khóa API, token, mật khẩu, dữ liệu cá nhân hay số liệu hồ sơ thật vào kho. Không đọc file .env.
- Chỗ nào chưa rõ: liệt kê thành câu hỏi có phương án, đề xuất một phương án, rồi DỪNG chờ người dùng quyết.

# GIAI ĐOẠN 1: KHẢO SÁT (chỉ đọc, không sửa)
Lập báo cáo hiện trạng, mỗi nhận định kèm file:dòng hoặc tên node làm bằng chứng.

A. Cấu trúc cho trợ lý AI
- So kho với các chuẩn đang phổ biến. Chỉ đề xuất cái gì thật sự giảm token hoặc giảm sai; không bê nguyên khung lớn.
  - agents.md: AGENTS.md ở gốc là nguồn quy tắc duy nhất.
  - Antigravity: đọc AGENTS.md hoặc GEMINI.md, `.agents/rules/*.md` (chỉ quét cấp phẳng; vẫn đọc bản cũ `.agent/rules`), `.agents/workflows/*.md` làm lệnh slash, `.agents/skills/`. Kiểm lại tài liệu Antigravity hiện hành trước khi chốt đường dẫn.
  - Claude Code: CLAUDE.md import @AGENTS.md, `.claude/commands`, `.claude/agents`, `.claude/settings.json`, skills.
  - spec-kit (spec → plan → tasks) và BMAD (vai trò tách bạch, tài liệu làm hợp đồng giữa các bước).
- Tìm chỗ quy tắc lặp hoặc mâu thuẫn giữa AGENTS.md, CLAUDE.md, README.md, docs/, .claude/commands/, skill/.
- Tìm lệnh nào chỉ Claude dùng được, Antigravity không có bản tương đương.
- Đo kích thước từng file trợ lý AI phải đọc ở đầu phiên. Ước số token đầu phiên.

B. Workflow n8n (qua docs/ban_do_node.md, nodes/, settings trong bản đồ)
- Node có thể lỗi mà không ai biết: Sheets hay HTTP không có retry, onError tiếp tục mà không ghi log, nhánh lỗi cụt.
- Settings từng workflow: errorWorkflow, timeout, executionOrder, saveDataErrorExecution.
- Chỗ chuyên viên còn phải can thiệp tay: form xác nhận, chạy tay WF-0, chọn R15, điền [ĐIỀN TAY]. Với mỗi chỗ, đề xuất tự động hóa được hay phải giữ, và lý do.
- Hiện trạng ghi lỗi: Run_Log, Review_Flags, Findings (y_kien_cv), Xuat_Tu_Dong, sheet AI_Sua của SW-KT. Ai ghi, cột nào, ai đọc, có bị bỏ sót không.

C. Code và kiểm thử
- Lời nhắc Gemini: rà theo `docs/audit_prompt.md` (lỗi hay gặp, đề xuất đã loại), ghi tiếp vào file đó.
- Hàm chép ở nhiều node (KIEN_TRUC.md liệt kê): bản nào đã lệch ngoài ý muốn, bản nào chưa có kiểm so.
- Workflow hay node quan trọng chưa có test. Kiểm trong `npm run kiem` còn thiếu gì. CI có chạy đủ không.
- Bảo mật: chuỗi giống khóa, dữ liệu hồ sơ thật trong test/du_lieu, quyền trong .claude/settings.json.

# GIAI ĐOẠN 2: ĐỀ XUẤT (rồi DỪNG)
Mỗi đề xuất ghi đủ 7 ý:
- mã (Đ1, Đ2…);
- việc;
- lợi ích đo được (token, số lần can thiệp, lỗi bắt được);
- file hoặc node bị chạm;
- rủi ro;
- cách thử;
- việc có cần thao tác trên n8n hay Sheets không.

Bắt buộc có các nhóm sau.

## Nhóm 0: Sổ điều phối (đề xuất và làm trước mọi nhóm khác)
Mục tiêu: một nơi duy nhất trong kho cho biết kế hoạch tổng thể và trạng thái từng bước. Agent nào (Claude Code, Antigravity, Codex), phiên nào cũng đọc được và ghi tiếp được, không phụ thuộc trí nhớ của phiên trước.

1. Thư mục `docs/ke_hoach/`, mỗi việc lớn một file `<ma_viec>.md` theo một mẫu cố định (`docs/ke_hoach/_mau.md`):
   - **Đầu file:** mã việc, mục tiêu, phạm vi, người yêu cầu, ngày mở, trạng thái chung.
   - **Quyết định người dùng đã chốt:** ngày, nội dung, lời người dùng.
   - **Bảng các bước:** mã bước, việc, phụ thuộc bước nào, trạng thái, agent thực hiện, ngày, commit, cách kiểm. Trạng thái là một trong: chưa làm, đang làm, xong, lỗi, chờ người dùng, bỏ.
   - **Bảng phiên làm việc** (mới nhất trên):
     - ngày giờ;
     - agent và công cụ (Claude Code, Antigravity…);
     - các bước đã chạm;
     - đã làm gì;
     - kết quả kiểm: đầu ra `npm run kiem`, execution id n8n;
     - lỗi gặp;
     - đã khắc phục chưa: commit, hoặc mã lỗi Loi_Van_Hanh nếu còn mở;
     - việc giao lại cho phiên sau.
   - **Đang dở, không được làm tiếp khi chưa hỏi:** việc gì, vì sao.
2. `docs/ke_hoach/README.md` là bảng tổng mọi việc: mã việc, tên, trạng thái, bước kế tiếp, cần người dùng quyết gì, link file. Việc xong chuyển xuống mục "Đã đóng", không xóa.
3. Quy tắc chung đưa vào AGENTS.md cho mọi agent:
   - đầu phiên đọc bảng tổng và file kế hoạch liên quan;
   - việc mới phải lập file kế hoạch và chờ duyệt trước khi sửa code hay n8n;
   - đổi trạng thái bước ngay khi bắt đầu và khi xong;
   - cuối phiên ghi một dòng phiên làm việc, kể cả khi dừng giữa chừng, gặp lỗi hoặc hết hạn mức.
   - Lệnh `/sua-node`, `/them-quy-tac`, `/dong-bo`, `/xu-ly-loi` (bản Claude và bản Antigravity) đều có bước "đọc sổ" ở đầu và "ghi sổ" ở cuối.
4. `npm run kiem` thêm kiểm sổ:
   - file kế hoạch đúng mẫu, đủ các mục;
   - bước "xong" phải có commit;
   - bước "lỗi" phải ghi đã khắc phục hay mã lỗi còn mở;
   - bảng tổng khớp trạng thái các file.
5. Nối với vòng học từ lỗi (Nhóm 2):
   - mỗi lần `/xu-ly-loi` là một việc, hoặc một bước, trong sổ;
   - dòng Loi_Van_Hanh ghi mã việc hoặc bước đã sửa nó, và sổ ghi ngược mã lỗi.
   - Như vậy tra được hai chiều: lỗi → bước sửa → commit, và bước → các lỗi đã đóng.
6. Phân biệt rõ vai trò để không chép trùng:
   - sổ điều phối = kế hoạch và trạng thái việc đang làm;
   - Nhật ký mục 8 = một dòng tóm tắt khi một đợt xong;
   - thiet_ke_quy_trinh.md = quy tắc và thiết kế đã chốt.
7. Việc đang dở `docs/ke_hoach_xuat_3_buoc.md` (đã chuyển thành `docs/ke_hoach/xuat_3_buoc.md` 20/12/2026): đề xuất cách chuyển sang mẫu mới, giữ nguyên nội dung, cập nhật trỏ trong CLAUDE.md. Chỉ làm khi người dùng đồng ý riêng.

## Nhóm 1: Chuẩn orchestrator dùng chung
1. AGENTS.md là nguồn quy tắc duy nhất. CLAUDE.md và GEMINI.md (nếu cần) chỉ là bản đồ hoặc import, không chép quy tắc.
2. Một nguồn cho lệnh quy trình, sinh ra hai nơi: `.claude/commands/*.md` và `.agents/workflows/*.md`. Script sinh, ví dụ `npm run dong-bo-lenh`. kiem_cau_truc báo lỗi khi hai nơi lệch nhau.
3. Hợp đồng cho mọi tác vụ của trợ lý AI: đọc gì, sửa gì, kiểm gì, ghi tài liệu nào, commit ra sao. Viết ngắn trong AGENTS.md.
4. Đề xuất có hay không `.claude/agents/` (vai trò rà soát quy tắc, rà soát n8n). Chỉ giữ nếu chứng minh được lợi.
5. Mức token đầu phiên mục tiêu, và cách giữ: tài liệu tự sinh, mục lục, file nhỏ.

## Nhóm 2: Vòng học từ lỗi (thiết kế, chưa làm)
Thiết kế đủ 5 phần a–e. Kho lưu lỗi và cách chuyên viên báo lỗi theo QUYẾT ĐỊNH CỦA NGƯỜI DÙNG ở cuối prompt.

a) Nguồn lỗi, gom về một kho chung:
- **Lỗi hệ thống:**
  - Workflow mới WF-E_Ghi_Loi, trigger là Error Trigger. Đặt làm errorWorkflow trong settings mọi WF và SW.
  - Lưu ý Error Trigger chỉ bắt lần chạy production, không bắt lần chạy tay.
  - Workflow chứa Error Trigger phải publish, nên phải hỏi người dùng trước.
- **Lỗi mềm** (không làm workflow dừng):
  - dòng Run_Log trạng thái lỗi;
  - Review_Flags;
  - khóa Gemini miễn phí lỗi phải chuyển sang khóa trả phí;
  - SW-KT bị chặn vì đổi chữ số;
  - Xuat_Tu_Dong trạng thái lỗi.
  - Hoặc ghi thẳng vào kho lỗi, hoặc để một node tổng hợp theo lịch quét về. Nêu ưu nhược của hai cách.
- **Chuyên viên báo:** form Báo lỗi, gồm các trường:
  - dossier_id;
  - bước hoặc workflow;
  - loại: sai số, sai câu chữ, thiếu dữ liệu, sai mẫu, treo hoặc chậm, khác;
  - mô tả;
  - link file;
  - mức độ.
- **Ý kiến chuyên viên trái với AI:** y_kien_cv trên Findings bác kết quả AI. Đây là tín hiệu quy tắc sai.
- **(Tùy chọn) Bản cuối chuyên viên đã sửa so với bản AI xuất:** so khác biệt Word và Excel. Đây là tín hiệu mạnh nhất về chỗ bot còn yếu.

b) Lược đồ một dòng lỗi gồm các trường:
- loi_id, thoi_gian, nguon, workflow, node, dossier_id, loai, muc_do;
- thong_diep: đã che dữ liệu nhạy cảm;
- chu_ky: dấu vân tay, gồm workflow, node và thông điệp đã bỏ số, ID, ngày. Dùng để khử trùng;
- so_lan, lan_cuoi;
- trang_thai: moi, dang_phan_tich, da_sua, khong_sua, can_nguoi_quyet;
- nhom_nguyen_nhan, commit_sua, ghi_chu.

Khử trùng theo chu_ky: lỗi lặp lại chỉ tăng so_lan.

c) Lớp tự xử lý trước khi cần người:
- Lỗi tạm thời (hạn mức, timeout, 429, 5xx): thử lại có giãn cách, chuyển khóa. Ghi lại nhưng không đẩy lên chuyên viên.
- Lỗi vĩnh viễn: dừng, ghi lỗi, báo chuyên viên một lần trên tab tổng hợp. Không báo trùng.

d) Lệnh MỘT LẦN "xử lý lỗi", có cả bản Claude `/xu-ly-loi` và bản Antigravity `.agents/workflows/xu-ly-loi.md`:
1. Lấy mọi lỗi trạng thái moi. Cách lấy: Google Drive hoặc Sheets MCP, n8n MCP, hoặc file xuất CSV. Đề xuất cách cả hai trợ lý dùng được.
2. Gom theo chu_ky và nguyên nhân gốc. Ánh xạ về node qua docs/ban_do_node.md và docs/muc_luc_ham.md.
3. Phân loại từng nhóm: lỗi code, thiếu hoặc sai quy tắc, prompt Gemini, dữ liệu CĐT nộp sai (không sửa kho, chỉ ghi Review_Flags), môi trường hoặc hạn mức.
4. Lập MỘT báo cáo gồm: bảng nhóm lỗi, đề xuất sửa dạng tổng quát (Nguyên tắc số 1), test hồi quy sẽ thêm. Dừng chờ duyệt.
5. Khi được duyệt:
   - sửa tất cả trong một lượt, theo /sua-node và /them-quy-tac;
   - thêm ca thử bằng dữ liệu tự dựng (không dùng số hồ sơ thật);
   - chạy `npm run kiem`;
   - cập nhật thiết kế và nhật ký;
   - commit;
   - đánh dấu các lỗi da_sua kèm mã commit. Thao tác ghi Sheets này hỏi trước.

e) Chỉ số tự động hóa, đặt trên một tab hoặc biểu đồ tổng hợp:
- số lần chuyên viên can thiệp trên một hồ sơ;
- tỷ lệ lỗi tự xử lý;
- số lỗi mở theo workflow;
- thời gian từ lúc lỗi xuất hiện đến lúc sửa;
- tỷ lệ ô trong file xuất chuyên viên phải sửa tay.

## Nhóm 3: Tự động hóa thêm
Liệt kê các bước tay còn lại. Với mỗi bước, đề xuất cách tự động và điều kiện an toàn (ngưỡng, dấu hồ sơ, chặn chạy trùng). Sắp theo lợi ích chia cho công sức.

## Nhóm 4: Code, test, CI
Chỉ những sửa có bằng chứng ở Giai đoạn 1. Không "dọn dẹp" node ngoài phạm vi; ghi vào Việc mở mục 8.

Cuối Giai đoạn 2:
- in bảng tổng hợp đề xuất;
- ước token và thời gian cho từng đề xuất;
- đề xuất thứ tự làm thành các đợt nhỏ;
- liệt kê câu hỏi cần người dùng quyết.

DỪNG. Không làm gì thêm.

# GIAI ĐOẠN 3: THỰC HIỆN (chỉ các mục người dùng duyệt)
- Đợt đầu tiên là Nhóm 0, nếu được duyệt:
  - tạo sổ điều phối;
  - mở file kế hoạch cho chính việc rà soát này, gồm các đề xuất đã duyệt thành bảng bước, quyết định Q1–Q7, phiên khảo sát và đề xuất đã chạy.
  - Từ đợt sau, mọi đợt đều đọc và ghi sổ.
- Làm từng đợt. Mỗi đợt một commit, trên nhánh do người dùng chỉ định. Không tạo PR nếu không được yêu cầu.
- Trước khi sửa node: so `updatedAt` trên n8n với workflows/; nếu lệch thì `npm run dong-bo` trước.
- Sau mỗi đợt:
  - `npm run dong-bo` (nếu sửa trên n8n);
  - `npm run kiem` đạt hết, hồi quy TEST-DS06 khớp;
  - cập nhật thiet_ke_quy_trinh.md và Nhật ký (giữ 10 dòng);
  - cập nhật CLAUDE.md nếu thêm workflow hoặc node quan trọng;
  - thêm kiểm vào kiem_cau_truc cho mọi quy ước mới (lệnh hai nơi khớp nhau, mọi workflow có errorWorkflow…).
- Cuối mỗi phiên, kể cả khi dừng giữa chừng: ghi dòng phiên làm việc vào sổ, cập nhật trạng thái bước và bảng tổng, rồi commit cùng code.
- Báo cáo cuối gồm: đã làm gì, bằng chứng kiểm (đầu ra lệnh), việc chưa làm và lý do, việc người dùng phải tự làm trên n8n.

# QUYẾT ĐỊNH CỦA NGƯỜI DÙNG (đã chốt 19/12/2026)
Q1. Kho lưu lỗi: tab mới Loi_Van_Hanh trong TTQT_BoNho (thêm tab vẫn phải hỏi trước khi tạo thật).
Q2. Chuyên viên báo lỗi bằng form n8n riêng.
Q3. So bản cuối chuyên viên sửa với bản AI xuất: để đợt sau; chỉ ghi vào Việc mở (mục 8).
Q4. Lệnh xử lý lỗi, sau khi người dùng duyệt báo cáo, được sửa bản nháp trên n8n; KHÔNG publish.
Q5. Antigravity: chỉ tạo .agents/workflows, sinh tự động từ một nguồn chung với .claude/commands; kiem_cau_truc so khớp. KHÔNG tạo .agents/rules: Antigravity tự đọc AGENTS.md ở gốc kho, thêm rules là chép trùng (thay Q5 ngày 19/12/2026, người dùng chốt 20/12/2026).
Q6. Nhánh làm việc: claude/focused-johnson-zvmolo (người dùng tự gộp vào main).
Q7. Sổ điều phối `docs/ke_hoach/` (Nhóm 0): làm đợt đầu tiên. Chuyển `docs/ke_hoach_xuat_3_buoc.md` sang mẫu mới phải hỏi riêng (chốt 20/12/2026).
