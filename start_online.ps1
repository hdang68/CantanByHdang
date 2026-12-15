# ====================================================================
# CATAN ONLINE - SCRIPT KHỞI ĐỘNG MÁY CHỦ VÀ TẠO ĐƯỜNG TRUYỀN ONLINE
# ====================================================================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$host.UI.RawUI.WindowTitle = "Catan Online - Máy Chủ & Phòng Chơi"

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $projectDir) { $projectDir = "D:\Catan Online" }
Set-Location $projectDir

Clear-Host
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "             🎲 CATAN ONLINE - ĐANG KHỞI ĐỘNG...                " -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Dọn dẹp tiến trình cũ nếu có chiếm cổng 3000
try {
    $existingConns = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
    foreach ($conn in $existingConns) {
        if ($conn.OwningProcess) {
            Write-Host "[!] Đang giải phóng cổng 3000 từ phiên trước (PID: $($conn.OwningProcess))..." -ForegroundColor DarkYellow
            Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    }
} catch {}

# Dọn dẹp các instance cloudflared cũ nếu có
try {
    Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
} catch {}

# 2. Khởi động Node.js Server
Write-Host "[1/3] Đang khởi động Server Catan (Node.js)..." -ForegroundColor Green
$serverProcess = Start-Process -FilePath "node" -ArgumentList "src/server.js" -WorkingDirectory $projectDir -PassThru -NoNewWindow

Start-Sleep -Milliseconds 800

# 3. Khởi động Cloudflared Tunnel cho bạn bè chơi online
Write-Host "[2/3] Đang thiết lập đường truyền Cloudflare Tunnel Online..." -ForegroundColor Green
$logFile = Join-Path $env:TEMP "catan_tunnel_$([System.Guid]::NewGuid().ToString('N')).log"

$tunnelProcess = Start-Process -FilePath "cloudflared" -ArgumentList "tunnel --protocol http2 --url http://localhost:3000" -RedirectStandardError $logFile -PassThru -WindowStyle Hidden

$tunnelUrl = $null
$retries = 30
while ($retries -gt 0 -and -not $tunnelUrl) {
    Start-Sleep -Milliseconds 500
    if (Test-Path $logFile) {
        $content = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
        if ($content -match 'https://[a-zA-Z0-9-]+\.trycloudflare\.com') {
            $tunnelUrl = $matches[0]
            break
        }
    }
    $retries--
}

# 4. Hiển thị thông tin
Clear-Host
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "              🎲 CATAN ONLINE - PHÒNG CHƠI ĐÃ SẴN SÀNG!         " -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  🏠 CHỦ PHÒNG (Chơi trên máy tính này):" -ForegroundColor White
Write-Host "     http://localhost:3000" -ForegroundColor Green
Write-Host ""

if ($tunnelUrl) {
    try {
        Set-Clipboard -Value $tunnelUrl
        Write-Host "  🌐 LINK ONLINE (Gửi cho BẠN BÈ vào chơi từ xa):" -ForegroundColor White
        Write-Host "     $tunnelUrl" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "  ✨ [ĐÃ TỰ ĐỘNG COPY LINK VÀO CLIPBOARD - BẠN CHỈ CẦN CTRL+V ĐỂ GỬI]" -ForegroundColor Cyan
    } catch {
        Write-Host "  🌐 LINK ONLINE (Gửi cho BẠN BÈ vào chơi từ xa):" -ForegroundColor White
        Write-Host "     $tunnelUrl" -ForegroundColor Yellow
    }
} else {
    Write-Host "  ⚠️  Không lấy được link Cloudflare công khai." -ForegroundColor Red
    Write-Host "     Bạn bè cùng mạng Wi-Fi/LAN vẫn có thể vào qua IP máy của bạn port 3000." -ForegroundColor Gray
}

Write-Host ""
Write-Host "----------------------------------------------------------------" -ForegroundColor DarkGray
Write-Host "  Đang mở trình duyệt vào game ngay bây giờ..." -ForegroundColor White
Write-Host "  (Để tắt server: Nhấn phím Ctrl + C hoặc đóng cửa sổ này)" -ForegroundColor DarkGray
Write-Host "----------------------------------------------------------------" -ForegroundColor DarkGray

# Mở trình duyệt cho host
Start-Process "http://localhost:3000"

# Giữ cửa sổ và lắng nghe cho đến khi đóng
try {
    while (-not $serverProcess.HasExited) {
        Start-Sleep -Seconds 1
    }
} finally {
    Write-Host "`nĐang dừng máy chủ..." -ForegroundColor DarkYellow
    if ($tunnelProcess -and -not $tunnelProcess.HasExited) {
        Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($serverProcess -and -not $serverProcess.HasExited) {
        Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $logFile) {
        Remove-Item $logFile -Force -ErrorAction SilentlyContinue
    }
}
