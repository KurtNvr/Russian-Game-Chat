Write-Host "Russian Game Chat - Docker Diagnostics" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Check Docker version
Write-Host "`n1. Checking Docker version..." -ForegroundColor Yellow
docker --version

# Check Docker service
Write-Host "`n2. Checking Docker service..." -ForegroundColor Yellow
Get-Service | Where-Object {$_.Name -like "*docker*"} | Format-Table Name, Status -AutoSize

# Check Docker processes
Write-Host "`n3. Checking Docker processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -like "*docker*"} | Format-Table ProcessName, Id -AutoSize

# Check Docker network
Write-Host "`n4. Checking Docker networks..." -ForegroundColor Yellow
try {
    docker network ls
} catch {
    Write-Host "ERROR: Cannot connect to Docker daemon" -ForegroundColor Red
}

# Check if ports are available
Write-Host "`n5. Checking port availability..." -ForegroundColor Yellow
$ports = @(3478, 5349)
foreach ($port in $ports) {
    try {
        $result = Test-NetConnection -ComputerName localhost -Port $port -InformationLevel Quiet
        if ($result) {
            Write-Host "Port $port is in use" -ForegroundColor Yellow
        } else {
            Write-Host "Port $port is available" -ForegroundColor Green
        }
    } catch {
        Write-Host "Port $port check failed" -ForegroundColor Red
    }
}

# Check Docker disk space
Write-Host "`n6. Checking Docker disk space..." -ForegroundColor Yellow
try {
    docker system df
} catch {
    Write-Host "ERROR: Cannot check disk space" -ForegroundColor Red
}

Write-Host "`nDiagnostics complete!" -ForegroundColor Green
Write-Host "If Docker is not working, we'll use public TURN servers instead." -ForegroundColor Yellow