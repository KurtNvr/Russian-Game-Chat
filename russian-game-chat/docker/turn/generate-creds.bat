@echo off
chcp 65001 > nul
echo Starting Russian Game Chat TURN Server...
echo.

echo Checking Docker status...
docker --version
if %errorlevel% neq 0 (
    echo ERROR: Docker is not installed or not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)

echo Checking if Docker daemon is responsive...
docker version > nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker daemon is not responding!
    echo Please restart Docker Desktop and try again.
    echo.
    echo We will use public TURN servers instead.
    pause
    exit /b 1
)

echo Building TURN server image...
docker-compose -f docker-compose.turn.yml build

if %errorlevel% neq 0 (
    echo ERROR: Docker build failed!
    echo We will use public TURN servers instead.
    pause
    exit /b 1
)

echo Starting TURN server...
docker-compose -f docker-compose.turn.yml up -d

if %errorlevel% neq 0 (
    echo ERROR: Docker compose failed!
    echo We will use public TURN servers instead.
    pause
    exit /b 1
)

echo Waiting for server to start...
timeout /t 5 /nobreak

echo Checking container status...
docker ps -f "name=russian-game-chat-turn"

echo.
echo TURN Server should be running on:
echo - UDP: localhost:3478
echo - TCP: localhost:3478
echo - TLS: localhost:5349
echo.

echo Testing connection...
netstat -an | findstr 3478

if %errorlevel% neq 0 (
    echo WARNING: TURN server ports not found, but container might be starting...
)

echo.
echo If everything looks good, the TURN server is running!
echo If not, we'll automatically use public TURN servers.
echo.
pause