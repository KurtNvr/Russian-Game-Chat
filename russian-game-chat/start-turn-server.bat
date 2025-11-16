@echo off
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

echo Building TURN server image...
docker-compose -f docker-compose.turn.yml build

echo Starting TURN server...
docker-compose -f docker-compose.turn.yml up -d

echo Waiting for server to start...
timeout /t 10 /nobreak

echo Checking container status...
docker ps -f "name=russian-game-chat-turn"

echo.
echo TURN Server should be running on:
echo - UDP: localhost:3478
echo - TCP: localhost:3478
echo - TLS: localhost:5349
echo.

echo Testing connection...
docker exec russian-game-chat-turn netstat -an | findstr 3478

echo.
echo If you see lines with 3478, the server is running correctly!
echo.
pause