@echo off
title Khoi dong He thong MOFT Smollan - Heineken
color 0b
echo ===================================================================
echo     DANG KHOI DONG HE THONG MOFT SMOLLAN - HEINEKEN
echo ===================================================================
echo.

:: 1. Chuyen den thu muc du an
cd /d "%~dp0"

:: 2. Thiet lap PHP 8.2 cho Laravel
set PATH=C:\wamp64\bin\php\php8.2.29;%PATH%

:: 3. Kiem tra MySQL
echo [1/3] Kiem tra ket noi MySQL...
netstat -ano | findstr :3306 >nul
if %errorlevel% neq 0 (
    echo [CANH BAO] Cong 3306 chua mo, dang bat MySQL tu WampServer...
    start /b cmd /c "C:\wamp64\bin\mysql\mysql8.4.7\bin\mysqld.exe --defaults-file=C:\wamp64\bin\mysql\mysql8.4.7\my.ini"
    timeout /t 2 >nul
) else (
    echo [OK] MySQL dang chay tren cong 3306.
)

:: 4. Khoi dong Backend Laravel (Port 8000, mo gioi han upload 32MB cho Excel)
echo.
echo [2/3] Khoi dong Backend Laravel (Port 8000)...
start "Backend Laravel (Port 8000)" cmd /k "cd /d %~dp0backend && set PATH=C:\wamp64\bin\php\php8.2.29;%PATH% && php -d upload_max_filesize=32M -d post_max_size=32M -d memory_limit=1024M -S 127.0.0.1:8000 -t public vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php"

:: 5. Khoi dong AI Service YOLOv8 (Port 8001)
echo.
echo [3/4] Khoi dong AI Service YOLOv8 (Port 8001)...
start "AI Service YOLOv8 (Port 8001)" cmd /k "cd /d %~dp0ai_service && python -m uvicorn app_api:app --host 127.0.0.1 --port 8001"

:: 6. Khoi dong Frontend Next.js (Port 3000)
echo.
echo [4/4] Khoi dong Frontend Next.js (Port 3000)...
start "Frontend Next.js (Port 3000)" cmd /k "cd /d %~dp0FE && npm run dev"

:: 6. Cho va mo trinh duyet
timeout /t 3 >nul
echo.
echo ===================================================================
echo     HE THONG DA KHOI DONG XONG!
echo     - Trang chu & Dang nhap: http://localhost:3000/login
echo     - Quan ly Cua hang:     http://localhost:3000/admin/outlets
echo     - Cong HeiView Portal:  http://localhost:3000/heiview/dashboard
echo ===================================================================
start http://localhost:3000/login
