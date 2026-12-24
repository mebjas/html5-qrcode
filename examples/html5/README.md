# Scan in plain HTML

Run [index.html](./index.html) with the copy of the library in this checkout.
No framework, package installation or build step is required.

From the **repository root**, start a local server. For example, with Python 3 run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/examples/html5/> on the same computer.

1.  Save the [sample QR image](../../assets/readme/example-qr.png).
2.  Switch to image scanning and choose the saved file. No camera access is needed.
3.  Look for `QR_CODE` and `https://example.org/` under **Last result**.
4.  To test the camera, display the image on another device. Switch back to camera
    scanning, grant access, start scanning and point the camera at the code.
    Stop scanning when you finish.

The example displays the last result as plain text. It does not open links,
upload images or log decoded values. Use HTTPS when testing from a phone
on another device. A local network address over HTTP may block camera access.

See the [quick start](../../README.md#quick-start) to use a published release
in your own app.
