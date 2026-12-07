/**
 * Finalizes the webpack (UMD) bundle at dist/html5-qrcode.min.js.
 *
 *  1. Validates that webpack actually produced the library bundle, so a failed
 *     or partial webpack run cannot silently ship a file that only contains the
 *     global-assignment wrapper (mebjas/html5-qrcode#865).
 *  2. Prepends a version/license banner (mebjas/html5-qrcode#541).
 *  3. Appends scripts/webpack_append_data.min.js, which exposes the library
 *     classes as globals for backwards compatibility.
 *
 * Shared by scripts/build-webpack.sh and scripts/build-webpack.bat.
 */
const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const bundlePath = path.join(rootDir, "dist", "html5-qrcode.min.js");
const appendDataPath = path.join(__dirname, "webpack_append_data.min.js");
const packageJson = require(path.join(rootDir, "package.json"));

// The real bundle (library + ZXing) is several hundred KB.
const MIN_BUNDLE_SIZE_BYTES = 100 * 1024;
const LIBRARY_NAME = "__Html5QrcodeLibrary__";
const BANNER_PREFIX = "/*! html5-qrcode v";

function fail(message) {
    console.error(`[finalize-umd] ${message}`);
    process.exit(1);
}

if (!fs.existsSync(bundlePath)) {
    fail(`${bundlePath} not found; did webpack fail?`);
}

let bundle = fs.readFileSync(bundlePath, "utf8");
if (bundle.startsWith(BANNER_PREFIX)) {
    fail(`${bundlePath} is already finalized; re-run webpack first.`);
}
if (Buffer.byteLength(bundle, "utf8") < MIN_BUNDLE_SIZE_BYTES
    || !bundle.includes(LIBRARY_NAME)) {
    fail(`${bundlePath} looks incomplete `
        + `(${Buffer.byteLength(bundle, "utf8")} bytes); did webpack fail?`);
}

const banner = `${BANNER_PREFIX}${packageJson.version} | `
    + `${packageJson.license} | https://github.com/mebjas/html5-qrcode */`;
const appendData = fs.readFileSync(appendDataPath, "utf8").trim();

fs.writeFileSync(
    bundlePath,
    `${banner}\n${bundle.trimEnd()}\n${appendData}\n`,
    "utf8");
console.log(`[finalize-umd] Finalized ${path.relative(rootDir, bundlePath)} `
    + `(v${packageJson.version}).`);
