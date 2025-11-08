@echo off
echo 🗄️ HandShake Database Setup
echo.

echo 📋 This script will help you set up the PostgreSQL database
echo.

echo 1. Make sure PostgreSQL is installed and running
echo 2. Create a database named 'handshake'
echo 3. Run the schema and sample data
echo.

set /p db_host="Enter database host (default: localhost): "
if "%db_host%"=="" set db_host=localhost

set /p db_port="Enter database port (default: 5432): "
if "%db_port%"=="" set db_port=5432

set /p db_name="Enter database name (default: handshake): "
if "%db_name%"=="" set db_name=handshake

set /p db_user="Enter database user (default: postgres): "
if "%db_user%"=="" set db_user=postgres

set /p db_password="Enter database password: "

echo.
echo 🔧 Creating .env file...
echo DB_HOST=%db_host% > .env
echo DB_PORT=%db_port% >> .env
echo DB_NAME=%db_name% >> .env
echo DB_USER=%db_user% >> .env
echo DB_PASSWORD=%db_password% >> .env
echo JWT_SECRET=handshake_super_secret_jwt_key_2024 >> .env
echo PORT=5000 >> .env
echo NODE_ENV=development >> .env

echo ✅ .env file created
echo.

echo 🚀 Running database initialization...
node server/database/init.js

if %errorlevel% neq 0 (
    echo ❌ Database setup failed
    echo Please check your PostgreSQL connection and try again
    pause
    exit /b 1
)

echo.
echo ✅ Database setup complete!
echo.
echo 🎉 You can now run 'start.bat' to launch HandShake
echo.

pause
