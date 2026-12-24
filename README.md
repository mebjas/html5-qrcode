# html5-qrcode

[![CircleCI](https://dl.circleci.com/status-badge/img/gh/mebjas/html5-qrcode/tree/master.svg?style=svg)](https://dl.circleci.com/status-badge/redirect/gh/mebjas/html5-qrcode/tree/master)
[![GitHub issues](https://img.shields.io/github/issues/mebjas/html5-qrcode)](https://github.com/mebjas/html5-qrcode/issues)
[![Latest GitHub tag](https://img.shields.io/github/v/tag/mebjas/html5-qrcode)](https://github.com/mebjas/html5-qrcode/releases)
[![License](https://img.shields.io/github/license/mebjas/html5-qrcode)](./LICENSE)
[![Codacy grade](https://app.codacy.com/project/badge/Grade/51e4f0ef8b0b42e1b93ce29875dd23a0)](https://app.codacy.com/gh/mebjas/html5-qrcode/dashboard?utm_source=github.com&utm_medium=referral&utm_content=mebjas/html5-qrcode&utm_campaign=Badge_Grade)
[![Chat on Gitter](https://badges.gitter.im/html5-qrcode/community.svg)](https://gitter.im/html5-qrcode/community)

[![GitHub release downloads](https://img.shields.io/github/downloads/mebjas/html5-qrcode/total?label=Github%20downloads&style=for-the-badge)](https://github.com/mebjas/html5-qrcode/releases)
[![Weekly npm downloads](https://img.shields.io/npm/dw/html5-qrcode?label=npm%20downloads&style=for-the-badge)](https://www.npmjs.com/package/html5-qrcode)
[![html5-qrcode articles on Medium](https://img.shields.io/badge/Medium-12100E?style=for-the-badge&logo=medium&logoColor=white)](https://minhazav.medium.com/list/qr-code-scanning-library-for-html5-javascript-c485a7bedd3d?utm_source=Github_HTML5_Qrcode&utm_medium=Readme_how_to_use&utm_campaign=qr_code_list)

Scan QR codes and barcodes in a web browser using a camera or an image file.
Use the built-in scanner UI or connect the decoder to your own controls.
Decoding runs on the device.

**[Try the live demo][demo]** · [Quick start](#quick-start) · [Compare the UIs](#demo) · [Test images](#test-images) · [API reference][api] · [Changelog](./changelog.md)

> **Maintenance mode.** The project is [looking for new maintainers](#maintainers-and-contributions).
> Please check the project status before starting a pull request.

<a name="how-to-use"></a>

## Quick start

Save this as `index.html` and serve it over HTTPS or on localhost. Choose an
image to test without a camera, or allow camera access and start scanning.

```html
<!doctype html>
<html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Scan a QR code or barcode</title>
<pre id="result" role="status" style="white-space: pre-wrap; overflow-wrap: anywhere"></pre>
<div id="reader" style="width: 100%; max-width: 480px"></div>
<script src="https://unpkg.com/html5-qrcode@2.3.9/html5-qrcode.min.js"></script>
<script>
  const scanner = new Html5QrcodeScanner("reader", { fps: 10 }, false);
  const output = document.getElementById("result");
  scanner.render((text) => {
    if (output.textContent !== text) output.textContent = text;
  });
</script>
</html>
```

Try [this QR image](./assets/readme/example-qr.png). You should see
`https://example.org/` as text. Treat decoded data as untrusted input.
Use `textContent` to display it and let the user decide whether to open a link.

**Using npm?** Run `npm install html5-qrcode@2.3.9` and use
`import { Html5QrcodeScanner } from "html5-qrcode";` in your app in place of
the CDN script. For a working example with no CDN dependency, see
[plain HTML](./examples/html5/).

<a name="screenshots"></a>

## Demo

| [html5-qrcode out of the box](#quick-start) | [ScanApp][scanner] — built with html5-qrcode |
| :---: | :---: |
| `Html5QrcodeScanner` · Built-in UI | `Html5Qrcode` · Custom UI |
| [<img src="./assets/readme/html5-qrcode-scanner.gif" width="312" alt="The quick start shows the default camera controls and prints https://example.org/ above the video.">](#quick-start) | [<img src="./assets/readme/scanapp-camera.gif" width="312" alt="ScanApp uses html5-qrcode to read the same QR code, then shows the link in a result panel with a Copy action.">][scanner] |

The [quick start](#quick-start) uses the built-in camera controls and displays
the decoded text. ScanApp uses a customized version of `Html5Qrcode` to build
its own viewfinder, pause after a scan and offer actions such as **Open**,
**Copy** and **Share**. See [custom controls](#pro-mode-with-custom-controls)
to build your own interface.

<details>
<summary>Open the developer demo on your phone</summary>

Scan this QR code with your phone's camera or [open the same page](https://scanapp.org/html5-qrcode-demo/).
Then point the scanner at one of the [test images](#test-images).

Without a camera, [run the EAN-13 sample][sample] or
[watch the walkthrough](./assets/readme/html5-qrcode-demo.gif).

<img src="./assets/readme/demo-qr.png" width="164" alt="QR code for https://scanapp.org/html5-qrcode-demo/">

</details>

## Choose an API

| Your app needs | Use |
| --- | --- |
| Camera and file selection with built-in controls | [`Html5QrcodeScanner`](#easy-mode-with-built-in-controls) |
| Custom buttons or an existing file picker | [`Html5Qrcode`](#pro-mode-with-custom-controls) |

<a name="easy-mode---with-end-to-end-scanner-user-interface"></a>

### Easy mode with built-in controls

Use `Html5QrcodeScanner` for the camera picker, start and stop buttons, and
image selection. The [quick start](#quick-start) uses this API. Call
`await scanner.clear()` before removing its container, for example when
unmounting a component.

To show file selection first, replace the line that creates `scanner` in the
quick start with the following. Omit the camera entry for a file-only UI.

```js
const options = {
  fps: 10,
  supportedScanTypes: [
    Html5QrcodeScanType.SCAN_TYPE_FILE,
    Html5QrcodeScanType.SCAN_TYPE_CAMERA
  ]
};
const scanner = new Html5QrcodeScanner("reader", options, false);
```

<a name="pro-mode---if-you-want-to-implement-your-own-user-interface"></a>

### Pro mode with custom controls

Use `Html5Qrcode` to supply your own buttons. Call `start()` from a user action,
handle permission errors and await `stop()` when the user finishes.

<details>
<summary>Camera example with start, stop and retry</summary>

Use this in place of the quick start example.

```html
<!doctype html>
<html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Custom camera controls</title>
<script src="https://unpkg.com/html5-qrcode@2.3.9/html5-qrcode.min.js"></script>
<button id="start">Start camera</button>
<button id="stop" disabled>Stop camera</button>
<pre id="result" role="status" style="white-space: pre-wrap; overflow-wrap: anywhere"></pre>
<div id="reader" style="max-width: 480px"></div>
<script>
  const reader = new Html5Qrcode("reader");
  const start = document.getElementById("start");
  const stop = document.getElementById("stop");
  const output = document.getElementById("result");

  start.onclick = async () => {
    start.disabled = true;
    output.textContent = "Starting camera…";
    try {
      await reader.start(
        { facingMode: "environment" },
        { fps: 10 },
        (text) => {
          if (output.textContent !== text) output.textContent = text;
        }
      );
      if (output.textContent === "Starting camera…") {
        output.textContent = "Point the camera at a code.";
      }
      stop.disabled = false;
    } catch {
      start.disabled = false;
      output.textContent = "Could not start the camera. Check access and retry.";
    }
  };

  stop.onclick = async () => {
    stop.disabled = true;
    try {
      await reader.stop();
      output.textContent = "Camera stopped.";
      start.disabled = false;
    } catch {
      stop.disabled = false;
      output.textContent = "Could not stop the camera. Try again.";
    }
  };
</script>
</html>
```

</details>

For an image file, stop any active camera on the same reader first.
Pass a browser `File` from an `<input type="file" accept="image/*">` to
`await reader.scanFile(file, false)` to get the decoded text. Use
`await reader.scanFileV2(file, false)` for the full result, including format.
The second argument controls the image preview. Handle a rejected promise
when an image cannot be read.

## Test images

Select a barcode to open its full-size PNG. Save it for a file scan or display it
on another screen for a camera test. Compare results as strings to preserve
leading zeros. To try your own payload, [make a test QR code][generate]
using non-sensitive data.

[2D codes](#two-dimensional-codes) · [Linear barcodes](#linear-barcodes) ·
[Supplements](#upc-and-ean-supplements) · [Compatibility checks](#decoder-compatibility-checks)

### Two-dimensional codes

| Format | PNG | Expected text |
| --- | :---: | --- |
| QR Code<br>`QR_CODE` | [<img src="./assets/readme/example-qr.png" width="132" alt="Open QR Code sample">](./assets/readme/example-qr.png) | `https://example.org/` |
| Aztec<br>`AZTEC` | [<img src="./assets/readme/aztec.png" width="132" alt="Open Aztec sample">](./assets/readme/aztec.png) | `AZTEC-42` |
| Data Matrix<br>`DATA_MATRIX` | [<img src="./assets/readme/data-matrix.png" width="120" alt="Open Data Matrix sample">](./assets/readme/data-matrix.png) | `DM-1042` |
| PDF417<br>`PDF_417` | [<img src="./assets/readme/pdf-417.png" width="222" alt="Open PDF417 sample">](./assets/readme/pdf-417.png) | `TICKET-1042` |

### Linear barcodes

| Format | PNG | Expected text |
| --- | :---: | --- |
| Code 39<br>`CODE_39` | [<img src="./assets/readme/code-39.png" width="281" alt="Open Code 39 sample">](./assets/readme/code-39.png) | `ABC-1234` |
| Code 128<br>`CODE_128` | [<img src="./assets/readme/code-128.png" width="286" alt="Open Code 128 sample">](./assets/readme/code-128.png) | `ITEM-1042` |
| Interleaved 2 of 5<br>`ITF` | [<img src="./assets/readme/itf.png" width="246" alt="Open Interleaved 2 of 5 sample">](./assets/readme/itf.png) | `12345678` |
| EAN-8<br>`EAN_8` | [<img src="./assets/readme/ean-8.png" width="214" alt="Open EAN-8 sample">](./assets/readme/ean-8.png) | `12345670` |
| EAN-13<br>`EAN_13` | [<img src="./assets/readme/ean-13.png" width="226" alt="Open EAN-13 sample">](./assets/readme/ean-13.png) | `1234567890913` |
| UPC-A<br>`UPC_A` | [<img src="./assets/readme/upc-a.png" width="246" alt="Open UPC-A sample">](./assets/readme/upc-a.png) | `012345000058` |
| UPC-E<br>`UPC_E` | [<img src="./assets/readme/upc-e.png" width="158" alt="Open UPC-E sample">](./assets/readme/upc-e.png) | `01234558` |
| GS1 DataBar Omnidirectional<br>`RSS_14` | [<img src="./assets/readme/rss-14.png" width="246" alt="Open GS1 DataBar Omnidirectional sample">](./assets/readme/rss-14.png) | `09521234543213` |

### UPC and EAN supplements

Both images encode EAN-13 `9520123456788` plus a supplemental barcode.
In file tests, `decodedText` contained only the EAN-13 number. Check the
supplement separately if your application needs it.

| Format | PNG | Supplement |
| --- | :---: | --- |
| EAN-13 + 2<br>`UPC_EAN_EXTENSION` | [<img src="./assets/readme/ean-plus-2.png" width="245" alt="Open EAN-13 + 2 sample">](./assets/readme/ean-plus-2.png) | `05` |
| EAN-13 + 5<br>`UPC_EAN_EXTENSION` | [<img src="./assets/readme/ean-plus-5.png" width="286" alt="Open EAN-13 + 5 sample">](./assets/readme/ean-plus-5.png) | `51234` |

### Decoder compatibility checks

These four images are valid test inputs. In Chrome without a native
`BarcodeDetector`, html5-qrcode 2.3.9 did not decode them. Use them to check
device support and how your app handles a missed scan.

| Format | PNG | Encoded data |
| --- | :---: | --- |
| Codabar<br>`CODABAR` | [<img src="./assets/readme/codabar.png" width="254" alt="Open Codabar sample">](./assets/readme/codabar.png) | `A123456B` |
| Code 93<br>`CODE_93` | [<img src="./assets/readme/code-93.png" width="274" alt="Open Code 93 sample">](./assets/readme/code-93.png) | `ABC-1234` |
| MaxiCode<br>`MAXICODE` | [<img src="./assets/readme/maxicode.png" width="153" alt="Open MaxiCode sample">](./assets/readme/maxicode.png) | `PARCEL-1042` |
| GS1 DataBar Expanded<br>`RSS_EXPANDED` | [<img src="./assets/readme/rss-expanded.png" width="341" alt="Open GS1 DataBar Expanded sample">](./assets/readme/rss-expanded.png) | `(01)09521234543213`<br>`(3103)000123` |

## Supported code formats

The [format enum](./src/core.ts) lists the values you can pass to
`formatsToSupport`. A format name alone does not guarantee that a particular
browser or decoder can read it.

-   **Two-dimensional codes** — QR Code, Aztec, Data Matrix and PDF417.
-   **Linear barcodes** — Code 39, Code 128, ITF, EAN-8, EAN-13, UPC-A, UPC-E,
    RSS-14 and RSS Expanded. Some decoders return UPC-A as EAN-13 with a leading zero.
-   **Decoder-specific support** — Code 93 and Codabar depend on a compatible
    native detector in this build. The bundled ZXing reader does not enable them
    or MaxiCode. Test the exact formats you need on your target devices.

<a name="scanning-only-specific-formats"></a>

For QR-only scanning, pass `formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE]`
in the **constructor** options for either API. When using npm, import
`Html5QrcodeSupportedFormats` and `Html5QrcodeScanType` as needed.

## Configuration

With `Html5QrcodeScanner`, pass the options in the constructor. With
`Html5Qrcode`, pass camera options as the second argument to `start()`.

| Camera option | When to use it |
| --- | --- |
| `fps` | Target decode attempts per second. Start with 10 and reduce it if CPU usage is high. |
| `qrbox` | Limit scanning to a region such as `{ width: 250, height: 140 }` for a wide barcode. Omit it to scan the full frame. |
| `aspectRatio` | Request a video width-to-height ratio, for example `16 / 9`. The camera must support it. |
| `disableFlip` | Set to `true` only when you know the input cannot be mirrored. |

For a [responsive scan region](https://scanapp.org/blog/2022/01/09/setting-dynamic-qr-box-size-in-html5-qrcode.html),
use a function instead of fixed dimensions.

```js
function qrbox(width, height) {
  const size = Math.floor(Math.min(width, height) * 0.75);
  return { width: size, height: size };
}
```

The built-in UI also accepts `supportedScanTypes`, `rememberLastUsedCamera`,
`showTorchButtonIfSupported` and `showZoomSliderIfSupported`. Set
`rememberLastUsedCamera: false` to avoid resuming the previous camera
automatically. Torch and zoom controls depend on device capabilities.

## Supported platforms

Test camera access and image selection separately on the browsers you support.
Camera access requires a secure context such as HTTPS or localhost and user
permission. A phone opening your laptop's plain HTTP address is a common
development pitfall.

| Symptom | What to check |
| --- | --- |
| Camera prompt never appears | Check the origin, browser and OS permissions, and any [iframe camera policy](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia#permissions_policy). Offer an image picker as a fallback. |
| Camera is busy after navigation | Await `scanner.clear()` for the built-in UI or `reader.stop()` for an active custom camera before removing the view. |
| The same code fires repeatedly | A camera can read the same code in successive frames. Guard one-time actions or stop after the first accepted result. |
| Many frames have no match | This is normal between codes. Avoid showing a warning on every missed frame. |
| A barcode fails to scan | Try the entire frame, include the blank margin around the code, and try the original image file. Check the library version and format filter. |

## Working with images and PDFs

`scanFile()` reads images. If your input is a PDF, render the page as an
image first. These ScanApp tools can help you test the workflow in your browser.

-   [Scan QR codes from a PDF][pdf-scan] to check which page contains a readable code.
-   [Convert an image to PDF][image-pdf] to make a test document from a known QR code.
-   [Compress an image][compress] and compare scans of the original and compressed files.

## Documentation

[Getting started](https://scanapp.org/html5-qrcode-docs/docs/intro) ·
[API reference][api] · [Decoder notes](./experimental.md) ·
[Report a bug](https://github.com/mebjas/html5-qrcode/issues)

### Framework support

[Plain HTML](./examples/html5/) · [React](https://github.com/scanapp-org/html5-qrcode-react) ·
[Vue](./examples/vuejs/) · [Lit](./examples/lit/) · [Electron](./examples/electron/)

## How to modify and build

Run these commands from the repository root.

```sh
npm install
npm run build
npm test
```

On Windows, use `npm run build-windows` and `npm run test_windows`.
Make library changes in [src](./src/) and add [tests](./tests/).
The build generates `dist/html5-qrcode.min.js`. Avoid editing generated files by hand.

<a name="how-to-contribute"></a>

## Maintainers and contributions

The author is looking for new maintainers. Bug fixes, new features and pull
request merges are currently paused. To discuss taking over or sharing a
maintained fork, contact `minhazav@gmail.com`.

For a [bug report](https://github.com/mebjas/html5-qrcode/issues), include
the library version, browser, OS, input method and a minimal reproduction.
Remove personal information from images, decoded content and logs.

## Credits

Decoding uses [ZXing for JavaScript](https://github.com/zxing-js/library)
and the browser's native BarcodeDetector when available.

Thanks to our contributors and [GitHub Sponsors](https://github.com/sponsors/mebjas).

[![Support the project on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/L3L84G0C8)

<!-- sponsors -->
<a href="https://github.com/webauthor"><img src="https://github.com/webauthor.png" width="40px" alt="webauthor@" /></a>
<a href="https://github.com/ben-gy"><img src="https://github.com/ben-gy.png" width="40px" alt="ben-gy" /></a>
<a href="https://github.com/bujjivadu"><img src="https://github.com/bujjivadu.png" width="40px" alt="bujjivadu" /></a>
<!-- sponsors -->

ScanApp provides non-monetary support for the project.

<!-- sponsors -->
<a href="https://scanapp.org"><img src="https://scanapp.org/assets/svg/scanapp.svg" width="237" alt="ScanApp" /></a>
<!-- sponsors -->

[demo]: https://scanapp.org/html5-qrcode-demo/?utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=live_demo
[sample]: https://scanapp.org/html5-qrcode-demo/?sample=ean-13&utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=ean13_demo
[scanner]: https://scanapp.org/?utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=camera_example
[generate]: https://scanapp.org/generate/?utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=test_qr
[pdf-scan]: https://scanapp.org/scan-qr-code-from-pdf/?utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=pdf_qr_scanner
[image-pdf]: https://scanapp.org/image-to-pdf/?utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=image_to_pdf
[compress]: https://scanapp.org/image-compressor/?utm_source=github&utm_medium=referral&utm_campaign=html5_qrcode_readme&utm_content=image_compressor
[api]: https://scanapp.org/html5-qrcode-docs/docs/apis
