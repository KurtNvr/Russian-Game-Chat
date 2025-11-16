@echo off
echo === RuDiscord Manual API Test ===
echo.
echo 1. First, run login command manually and copy the FULL token:
echo curl.exe -X POST http://localhost:8080/api/auth/signin -H "Content-Type: application/json" -d "{\"username\": \"testuser\", \"password\": \"test123\"}" --globoff
echo.
echo 2. Paste your token here and press Enter:
set /p TOKEN="Enter JWT token: "
echo.
echo 3. Testing send message...
curl.exe -X POST http://localhost:8080/api/chat/message -H "Content-Type: application/json" -H "Authorization: Bearer %TOKEN%" -d "{\"content\": \"Тестовое сообщение\", \"channelId\": \"general\"}" --globoff
echo.
echo 4. Testing get messages...
curl.exe -X GET "http://localhost:8080/api/chat/channels/general/messages" -H "Authorization: Bearer %TOKEN%" --globoff
echo.
echo === Test completed ===
pause