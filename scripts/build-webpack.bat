@ECHO OFF
:: This is a build script for webpack/UMD based build.

ECHO Initiating webpack build sequence.

:: Fail fast: if webpack fails, do not produce a partial html5-qrcode.min.js.
call webpack
IF ERRORLEVEL 1 EXIT /B 1

:: Validate the bundle, prepend the version banner and append
:: 'webpack_append_data.min.js' to make classes global to be backwards
:: compatible.
node scripts\finalize-umd.js
IF ERRORLEVEL 1 EXIT /B 1

ECHO Webpack building done.
