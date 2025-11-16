@echo off
echo === Testing Private Messages ===

echo.
echo 1. Login as user1...
curl.exe -X POST http://localhost:8080/api/auth/signin -H "Content-Type: application/json" -d "{\"username\": \"user1\", \"password\": \"password123\"}" --globoff > user1_token.json

echo.
echo 2. Extract user1 token...
for /f "tokens=*" %%i in ('type user1_token.json ^| findstr "token"') do (
    set "line=%%i"
    set "line=!line:"token":"=!"
    set "line=!line:",=!"
    set "line=!line: =!"
    set "USER1_TOKEN=!line!"
)
echo User1 Token: !USER1_TOKEN!

echo.
echo 3. Send private message from user1 to user2...
curl.exe -X POST http://localhost:8080/api/private/message -H "Content-Type: application/json" -H "Authorization: Bearer !USER1_TOKEN!" -d "{\"content\": \"Привет user2! Это приватное сообщение\", \"receiverUsername\": \"user2\"}" --globoff

echo.
echo 4. Get conversation between user1 and user2...
curl.exe -X GET "http://localhost:8080/api/private/conversation/user2" -H "Authorization: Bearer !USER1_TOKEN!" --globoff

echo.
echo === Test completed ===
del user1_token.json
pause