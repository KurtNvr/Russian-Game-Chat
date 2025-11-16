@echo off
echo === RuDiscord API Tests ===

echo.
echo 1. Testing registration...
curl.exe -X POST http://localhost:8080/api/auth/signup -H "Content-Type: application/json" -d "{\"username\": \"testuser\", \"email\": \"test@test.com\", \"password\": \"test123\", \"roles\": [\"user\"]}" --globoff

echo.
echo 2. Testing login...
curl.exe -X POST http://localhost:8080/api/auth/signin -H "Content-Type: application/json" -d "{\"username\": \"testuser\", \"password\": \"test123\"}" --globoff > response.json

echo.
echo 3. Extract token from response...
for /f "tokens=2 delims=:" %%a in ('type response.json ^| findstr "token"') do set TOKEN=%%a
set TOKEN=%TOKEN:"=%
set TOKEN=%TOKEN:,=%
echo Token: %TOKEN%

echo.
echo 4. Testing get channels...
curl.exe -X GET http://localhost:8080/api/chat/channels -H "Authorization: Bearer %TOKEN%" --globoff

echo.
echo 5. Testing send message...
curl.exe -X POST http://localhost:8080/api/chat/message -H "Content-Type: application/json" -H "Authorization: Bearer %TOKEN%" -d "{\"content\": \"Hello from batch test!\", \"channelId\": \"general\"}" --globoff

echo.
echo 6. Testing get messages...
curl.exe -X GET "http://localhost:8080/api/chat/channels/general/messages" -H "Authorization: Bearer %TOKEN%" --globoff

echo.
echo === Tests completed ===
del response.json
pause