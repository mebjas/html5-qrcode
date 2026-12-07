/**
 * Append the libary components to globals for backwards compatibility.
 *
 * Assigns to `window` explicitly (instead of top-level `var` declarations) so
 * this also works when the bundle is loaded via dynamic `import()` (#539).
 * Existing globals with the same names are not overwritten.
 */
if (typeof window !== "undefined" && window.__Html5QrcodeLibrary__) {
    (function (lib) {
        var names = [
            "Html5QrcodeScanner",
            "Html5Qrcode",
            "Html5QrcodeSupportedFormats",
            "Html5QrcodeScannerState",
            "Html5QrcodeScanType"
        ];
        for (var i = 0; i < names.length; i++) {
            if (!window[names[i]]) {
                window[names[i]] = lib[names[i]];
            }
        }
    })(window.__Html5QrcodeLibrary__);
}
