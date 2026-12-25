# Bộ cài TTQT cho Windows (Docker Desktop). Bấm đúp Cai_TTQT.bat, hoặc: powershell -ExecutionPolicy Bypass -File cai.ps1 [dat-lai | sao-luu | quen-mat-khau <tên>]
# Cùng việc với cai.sh, sửa một file thì sửa cả hai (test/thu_cai_dat.js so các bước).
param([string]$Lenh = '', [string]$Ten = '')
$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = [Text.Encoding]::UTF8; $OutputEncoding = [Text.Encoding]::UTF8
if ($PSVersionTable.PSVersion.Major -ge 7) { $PSNativeCommandUseErrorActionPreference = $false }
$Kho = 'lehuyntkh-arch/TTQT'; $Nhanh = if ($env:TTQT_NHANH) { $env:TTQT_NHANH } else { 'main' }; $TuDong = $env:TTQT_TU_DONG -eq '1'
function Noi($t) { Write-Host "`n$t" }
function Dung($t) { Write-Host "`nDỪNG: $t" -ForegroundColor Red; exit 1 }
function Chay { & docker @args; if ($LASTEXITCODE -ne 0) { Dung "Lệnh docker $($args[0]) $($args[1]) bị lỗi. Xem thông báo ở trên." } }

if ('', 'dat-lai', 'sao-luu', 'quen-mat-khau' -notcontains $Lenh) { Dung "Không có lệnh `"$Lenh`". Dùng: dat-lai, sao-luu, quen-mat-khau <tên>." }

# 1. Docker
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Dung 'Máy chưa có Docker Desktop. Tải ở https://www.docker.com/products/docker-desktop, cài, mở lên rồi chạy lại.' }
$ErrorActionPreference = 'Continue'; & docker info *> $null; $chay = $LASTEXITCODE; $ErrorActionPreference = 'Stop'
if ($chay -ne 0) { Dung 'Docker Desktop chưa chạy. Mở Docker Desktop, chờ báo Running rồi chạy lại.' }

# 2. Mã nguồn
$TM = ''; if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot 'docker-compose.yml'))) { $TM = Split-Path $PSScriptRoot -Parent }
if (-not $TM) { $TM = if ($env:TTQT_THU_MUC) { $env:TTQT_THU_MUC } else { Join-Path $HOME 'ttqt' } }
if (($Lenh -eq '' -or $Lenh -eq 'dat-lai') -and $env:TTQT_GIU_MA -ne '1') {
  if (Test-Path (Join-Path $TM '.git')) { Noi 'Lấy bản mới nhất…'; & git -C $TM pull --ff-only; if ($LASTEXITCODE -ne 0) { Noi 'Không lấy được bản mới. Dùng bản đang có.' } }
  else {
    Noi "Tải TTQT về $TM…"; $T = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid()); New-Item -ItemType Directory $T | Out-Null
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest -UseBasicParsing "https://codeload.github.com/$Kho/zip/refs/heads/$Nhanh" -OutFile "$T/kho.zip"; Expand-Archive "$T/kho.zip" "$T/kho"
    New-Item -ItemType Directory -Force $TM | Out-Null
    foreach ($x in 'nodes', 'workflows', 'giao_dien', 'docker') { $p = Join-Path $TM $x; if (Test-Path $p) { Remove-Item -Recurse -Force $p } }
    Copy-Item -Recurse -Force (Join-Path (Get-ChildItem "$T/kho" -Directory)[0].FullName '*') $TM; Remove-Item -Recurse -Force $T
  }
}
if (-not (Test-Path (Join-Path $TM 'cai_dat/docker-compose.yml'))) { Dung "Không thấy bộ cài trong $TM." }
Set-Location (Join-Path $TM 'cai_dat')
function Bien($k) { $l = Get-Content .env -Encoding UTF8 | Where-Object { $_ -like "$k=*" } | Select-Object -Last 1; if ($l) { $l.Substring($k.Length + 1) } else { '' } }

function SaoLuu {
  New-Item -ItemType Directory -Force sao_luu | Out-Null; $f = 'ttqt_' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.tgz'; Noi 'Tạm dừng để sao lưu…'
  Chay compose stop; & docker run --rm -v ttqt_du_lieu:/luu/du_lieu:ro -v ttqt_n8n_data:/luu/n8n:ro -v "$PWD/.env:/luu/env:ro" -v "$PWD/sao_luu:/ra" node:22-alpine tar czf "/ra/$f" -C /luu .; $rc = $LASTEXITCODE
  Chay compose up -d; if ($rc -ne 0) { Dung 'Sao lưu không thành công.' }
  Noi "Đã lưu $PWD/sao_luu/$f. File có mật khẩu đã băm và khóa kết nối, cất nơi riêng."
}
if ($Lenh -eq 'sao-luu') { if (-not (Test-Path .env)) { Dung 'Chưa cài.' }; SaoLuu; exit 0 }
if ($Lenh -eq 'quen-mat-khau') {
  if (-not $Ten) { Dung 'Gõ kèm tên đăng nhập.' }
  Chay compose stop web; & docker compose run --rm --no-deps web node may_chu/cap_lai.js $Ten; Chay compose up -d web; exit 0
}

# 3. Hỏi và ghi .env
$tt = if ($TuDong) { '-i' } else { '-it' }; $ts = @('run', '--rm', $tt, '-e', 'TTQT_TU_DONG', '-e', 'TTQT_TRON_BO', '-e', 'TTQT_CONG', '-e', 'TTQT_CONG_N8N', '-e', 'TTQT_TEN_SO', '-e', 'TTQT_TEN_PHONG', '-e', 'TTQT_MAU', '-v', "${TM}:/ttqt", '-w', '/ttqt', 'node:22-alpine', 'node', 'cai_dat/cai.js')
if ($Lenh) { $ts += $Lenh }; if ($IsLinux -or $IsMacOS) { $ts = @('run', '--user', "$(id -u):$(id -g)") + $ts[1..($ts.Count - 1)] }; Chay @ts
$HS = Bien 'COMPOSE_PROFILES'

# 4. Dựng và bật
$CuWeb = $false; $ErrorActionPreference = 'Continue'; & docker image inspect ttqt-web:tai-cho *> $null; $coAnh = $LASTEXITCODE -eq 0; $dangChay = & docker compose ps -q web 2> $null; $ErrorActionPreference = 'Stop'
if ($coAnh -and $dangChay) {
  $CuWeb = $true; SaoLuu; Chay tag ttqt-web:tai-cho ttqt-web:truoc # giữ bản đang chạy để quay về
  Get-ChildItem sao_luu -Filter 'ttqt_*.tgz' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 10 | Remove-Item -Force
}
Noi 'Dựng giao diện (lần đầu mất vài phút)…'; Chay compose build
if ($HS -like '*tron-bo*' -and -not (Test-Path .da_nap)) {
  $CU = ''; if (-not $TuDong) { $CU = (Read-Host "`nCó bản sao n8n cũ (.tgz, xem HUONG_DAN.md mục 4) muốn chuyển sang? Gõ đường dẫn, hoặc Enter để cài n8n mới").Trim('"', ' ') }
  if ($CU) {
    if (-not (Test-Path $CU)) { Dung "Không thấy file $CU." }; $CU = (Resolve-Path $CU).Path; Chay compose create n8n
    Chay run --rm -v ttqt_n8n_data:/d -v "${CU}:/cu.tgz:ro" node:22-alpine sh -c 'tar xzf /cu.tgz -C /d && chown -R 1000:1000 /d'
    Noi 'Nhập workflow kết nối giao diện…'; Chay compose run --rm --no-deps -T n8n import:workflow --input=/nap/workflows/WF-W_Giao_Dien.json
  } else {
    Chay compose run --rm --no-deps -T --entrypoint node -v ./khoi_tao_n8n.js:/khoi_tao_n8n.js:ro n8n /khoi_tao_n8n.js
    Noi 'Nhập workflow vào n8n mới…'; Chay compose run --rm --no-deps -T n8n import:credentials --input=/nap/credentials.json
    Chay compose run --rm --no-deps -T n8n import:workflow --separate --input=/nap/workflows
    Chay compose run --rm --no-deps -T n8n publish:workflow --id=XzhYzZdTaZnYRyQ9
  }
  Chay compose run --rm --no-deps -T n8n publish:workflow --id=WFWGiaoDienTTQT1; New-Item -ItemType File .da_nap | Out-Null
}
# WF-W đi kèm phiên bản giao diện: bản trong kho đổi thì nhập đè và khởi động lại n8n. Workflow khác không tự đè (có thể đã sửa trên n8n)
if ($HS -like '*tron-bo*') {
  $wfw = (Get-FileHash 'nap/workflows/WF-W_Giao_Dien.json').Hash; $cuW = if (Test-Path .da_nap) { [string](Get-Content .da_nap -Raw) } else { '' }
  if ($CuWeb -and $cuW.Trim() -ne $wfw) {
    Noi 'Cập nhật WF-W trong n8n…'; Chay compose stop n8n
    # n8n không cho nhập đè workflow đang publish mà lệnh vẫn báo xong (2.46.6): gỡ publish trước
    Chay compose run --rm --no-deps -T n8n unpublish:workflow --id=WFWGiaoDienTTQT1; Chay compose run --rm --no-deps -T n8n import:workflow --input=/nap/workflows/WF-W_Giao_Dien.json; Chay compose run --rm --no-deps -T n8n publish:workflow --id=WFWGiaoDienTTQT1
  }
  Set-Content .da_nap $wfw -NoNewline
}
Chay compose up -d --remove-orphans
function Song {
  for ($i = 0; $i -lt 60; $i++) { & docker compose exec -T web node -e "fetch('http://127.0.0.1:8080/suc-khoe').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" *> $null; if ($LASTEXITCODE -eq 0) { return $true }; Start-Sleep 2 }
  return $false
}
$ErrorActionPreference = 'Continue'
if (-not (Song)) {
  & docker compose logs --tail 30 web
  if ($CuWeb) { & docker tag ttqt-web:truoc ttqt-web:tai-cho; & docker compose up -d --no-build web; if (Song) { Dung 'Bản mới không chạy được nên đã quay về bản cũ, trang vẫn dùng bình thường. Gửi đoạn nhật ký ở trên để được hỗ trợ.' } }
  Dung 'Trang chưa chạy được. Gửi đoạn nhật ký ở trên để được hỗ trợ.'
}

# 5. Kết quả
$IP = 'localhost'; try { $IP = [Net.Dns]::GetHostAddresses([Net.Dns]::GetHostName()) | Where-Object { $_.AddressFamily -eq 'InterNetwork' -and $_.ToString() -notmatch '^(127|169\.254|172\.(1[6-9]|2\d|3[01]))\.' } | Select-Object -First 1 } catch { }; if (-not $IP) { $IP = 'localhost' }
$M = Bien 'TTQT_TEN_MIEN'; $DC = if ($M) { "https://$M" } else { "http://${IP}:$(Bien 'TTQT_CONG')" }
Noi "XONG. Mở trang: $DC"
Write-Host "Mã cài đặt (tạo tài khoản quản trị, chỉ dùng lần đầu): $(Bien 'TTQT_MA_CAI_DAT')"
if ($HS -like '*tron-bo*') { $m8 = Bien 'N8N_DIA_CHI'; if (-not $m8) { $m8 = "http://${IP}:$(Bien 'TTQT_CONG_N8N')" }; Write-Host "n8n: $m8"; Write-Host 'n8n mới cần đăng nhập Google, Gemini cho 4 credential: xem cai_dat/HUONG_DAN.md mục 3.' } else { Write-Host 'Bước tiếp: trong trang, mục Hệ thống, nối với n8n đang chạy.' }
Write-Host 'Cập nhật về sau: bấm đúp lại Cai_TTQT.bat.'
