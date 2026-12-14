@echo off
setlocal
cd /d "%~dp0"
py -3.14 -m venv .venv
if errorlevel 1 (
  echo Could not create the virtual environment. Check that Python 3.14 is installed and the py launcher can find it.
  exit /b 1
)
call .venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip install --only-binary=:all: -r requirements.txt
if errorlevel 1 (
  echo Dependency installation failed. Copy the complete error output and share it for troubleshooting.
  exit /b 1
)
echo.
echo Setup complete. Start the API with:
echo .venv\Scripts\activate
echo uvicorn app.main:app --reload
endlocal
