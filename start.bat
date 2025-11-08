@echo off
echo 🚀 Starting HandShake - Bumble-Style Recruitment Platform
echo.

echo 📦 Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

cd client
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install client dependencies
    pause
    exit /b 1
)
cd ..

echo.
echo 🗄️ Setting up database...
echo Please make sure PostgreSQL is running and create a database named 'handshake'
echo You can run: createdb handshake
echo.

echo 🚀 Starting development servers...
echo Backend will run on http://localhost:5000
echo Frontend will run on http://localhost:3000
echo.

call npm run dev

pause
