@echo off
start "TurfKaro Server" cmd /k "cd /d C:\projects\Turfkaro\server && npm run server"
start "User Site" cmd /k "cd /d C:\projects\Turfkaro\client\user && npm run dev"
start "Owner Site" cmd /k "cd /d C:\projects\Turfkaro\client\owner && npm run dev"
timeout /t 8 >nul
start http://localhost:5173
start http://localhost:5174
