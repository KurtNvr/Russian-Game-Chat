@echo off
setlocal enabledelayedexpansion

echo === RuDiscord API Tests ===

echo.
echo 1. Testing registration with new user...
curl.exe -X POST http://localhost:8080/api/auth/signup -H "Content-Type: application/json" -d "{\"username\": \"testuser_%RANDOM%\", \"email\": \"test%RANDOM%@test.com\", \"password\": \"test123\", \"roles\": [\"user\"]}" --globoff

echo.
echo 2. Testing login...
curl.exe -s -X POST http://localhost:8080/api/auth/signin -H "Content-Type: application/json" -d "{\"username\": \"testuser\", \"password\": \"test123\"}" --globoff > response.json

echo.
echo 3. Extract token from response...
set "TOKEN="
for /f "tokens=*" %%i in ('type response.json ^| findstr "token"') do (
    set "line=%%i"
    set "line=!line:"token":"=!"
    set "line=!line:",=!"
    set "line=!line: =!"
    set "TOKEN=!line!"
)
echo Token: !TOKEN!

if "!TOKEN!"=="" (
    echo ERROR: Could not extract token from response
    goto :error
)

echo.
echo 4. Testing get channels...
curl.exe -X GET http://localhost:8080/api/chat/channels -H "Authorization: Bearer !TOKEN!" --globoff

echo.
echo 5. Testing send message...
curl.exe -X POST http://localhost:8080/api/chat/message -H "Content-Type: application/json" -H "Authorization: Bearer !TOKEN!" -d "{\"content\": \"Hello from batch test!\", \"channelId\": \"general\"}" --globoff

echo.
echo 6. Testing get messages...
curl.exe -X GET "http://localhost:8080/api/chat/channels/general/messages" -H "Authorization: Bearer !TOKEN!" --globoff

echo.
echo === Tests completed successfully ===
goto :end

:error
echo.
echo === Tests failed ===

:end
del response.json 2>nul
pause