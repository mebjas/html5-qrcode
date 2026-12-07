import { expect } from "chai";

import * as Html5QrcodeLibrary from "../src/index";
import { Html5Qrcode } from "../src/html5-qrcode";
import { Html5QrcodeScanner } from "../src/html5-qrcode-scanner";
import {
    BaseUiElementFactory,
    PublicUiElementIdAndClasses
} from "../src/ui/scanner/base";
import {
    CameraSelectionUi,
    findBackCameraId
} from "../src/ui/scanner/camera-selection-ui";
import { CameraDevice } from "../src/camera/core";

/** jsdom-global may not provide localStorage, which the scanner requires. */
function ensureLocalStorage() {
    const globalRef = global as unknown as { localStorage?: Storage };
    if (typeof globalRef.localStorage !== "undefined") {
        return;
    }
    const store: Record<string, string> = {};
    globalRef.localStorage = {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = String(v); },
        removeItem: (k: string) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
        key: (i: number) => Object.keys(store)[i] ?? null,
        get length() { return Object.keys(store).length; }
    };
}

describe("Issue #799 - Public UI element exports", () => {
    it("exports PublicUiElementIdAndClasses from the package root", () => {
        expect(Html5QrcodeLibrary.PublicUiElementIdAndClasses)
            .eq(PublicUiElementIdAndClasses);
        expect(Html5QrcodeLibrary.PublicUiElementIdAndClasses
            .CAMERA_START_BUTTON_ID).eq("html5-qrcode-button-camera-start");
    });

    it("exports BaseUiElementFactory from the package root", () => {
        expect(Html5QrcodeLibrary.BaseUiElementFactory)
            .eq(BaseUiElementFactory);
        const element = Html5QrcodeLibrary.BaseUiElementFactory
            .createElement<HTMLDivElement>("div", "test-id");
        expect(element.id).eq("test-id");
    });
});

describe("Issue #843 / #598 - Ids on placeholder images and paused UI", () => {
    let container: HTMLDivElement;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = "reader-843";
        document.body.appendChild(container);
        ensureLocalStorage();
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it("assigns public id and class to the camera scan image", () => {
        const scanner = new Html5QrcodeScanner(
            "reader-843", { fps: 10, rememberLastUsedCamera: false }, false);
        scanner.render(() => {}, () => {});
        const scannerInternal = scanner as unknown as {
            insertCameraScanImageToScanRegion: () => void;
            cameraScanImage: HTMLImageElement | null;
        };
        scannerInternal.insertCameraScanImageToScanRegion();

        const image = scannerInternal.cameraScanImage!;
        expect(image).to.not.be.null;
        expect(image.id).eq(PublicUiElementIdAndClasses.CAMERA_SCAN_IMAGE_ID);
        expect(image.id).eq("html5-qrcode-img-camera-scan");
        expect(image.classList.contains(
            PublicUiElementIdAndClasses.ALL_ELEMENT_CLASS)).to.be.true;
    });

    it("assigns public id and class to the file scan image", () => {
        const scanner = new Html5QrcodeScanner(
            "reader-843", { fps: 10, rememberLastUsedCamera: false }, false);
        scanner.render(() => {}, () => {});
        const scannerInternal = scanner as unknown as {
            insertFileScanImageToScanRegion: () => void;
            fileScanImage: HTMLImageElement | null;
        };
        scannerInternal.insertFileScanImageToScanRegion();

        const image = scannerInternal.fileScanImage!;
        expect(image).to.not.be.null;
        expect(image.id).eq(PublicUiElementIdAndClasses.FILE_SCAN_IMAGE_ID);
        expect(image.id).eq("html5-qrcode-img-file-scan");
        expect(image.classList.contains(
            PublicUiElementIdAndClasses.ALL_ELEMENT_CLASS)).to.be.true;
    });

    it("assigns public id and class to the scanner paused UI", () => {
        const html5Qrcode = new Html5Qrcode("reader-843");
        const root = document.createElement("div");
        container.appendChild(root);
        (html5Qrcode as unknown as {
            createScannerPausedUiElement: (root: HTMLElement) => void;
        }).createScannerPausedUiElement(root);

        const pausedUi = root.querySelector(
            `#${PublicUiElementIdAndClasses.SCANNER_PAUSED_UI_ID}`);
        expect(pausedUi).to.not.be.null;
        expect(pausedUi!.id).eq("html5-qrcode-scanner-paused");
        expect(pausedUi!.classList.contains(
            PublicUiElementIdAndClasses.ALL_ELEMENT_CLASS)).to.be.true;
    });
});

describe("Issue #139 - findBackCameraId()", () => {
    it("returns first camera whose label matches back/rear/environment", () => {
        expect(findBackCameraId([
            { id: "front", label: "Front Camera" },
            { id: "back", label: "Back Camera" },
            { id: "back-2", label: "Back Ultra Wide Camera" }
        ])).eq("back");
        expect(findBackCameraId([
            { id: "front", label: "camera2 1, facing front" },
            { id: "rear", label: "REAR camera" }
        ])).eq("rear");
        expect(findBackCameraId([
            { id: "env", label: "camera2 0, facing environment" }
        ])).eq("env");
    });

    it("returns null when labels are absent", () => {
        expect(findBackCameraId([
            { id: "a", label: "" },
            { id: "b", label: null as unknown as string }
        ])).to.be.null;
    });

    it("returns null when no label matches", () => {
        expect(findBackCameraId([
            { id: "a", label: "Front Camera" },
            { id: "b", label: "USB Webcam" }
        ])).to.be.null;
        expect(findBackCameraId([])).to.be.null;
    });
});

describe("Issue #139 - CameraSelectionUi#selectBackCameraIfAvailable()", () => {
    let parentElement: HTMLDivElement;

    beforeEach(() => {
        parentElement = document.createElement("div");
        document.body.appendChild(parentElement);
    });

    afterEach(() => {
        document.body.removeChild(parentElement);
    });

    it("selects the back camera when present", () => {
        const ui = CameraSelectionUi.create(parentElement, [
            { id: "front", label: "Front Camera" },
            { id: "back", label: "Back Camera" }
        ]);
        expect(ui.getValue()).eq("front");
        expect(ui.selectBackCameraIfAvailable()).to.be.true;
        expect(ui.getValue()).eq("back");
    });

    it("keeps first camera selected when no label matches", () => {
        const ui = CameraSelectionUi.create(parentElement, [
            { id: "cam-1", label: "" },
            { id: "cam-2", label: "USB Webcam" }
        ]);
        expect(ui.selectBackCameraIfAvailable()).to.be.false;
        expect(ui.getValue()).eq("cam-1");
    });
});

describe("Issue #139 - Html5QrcodeScanner defaultToBackCamera", () => {
    const cameras: Array<CameraDevice> = [
        { id: "front", label: "Front Camera" },
        { id: "back", label: "Back Camera" }
    ];
    let container: HTMLDivElement;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = "reader-139";
        document.body.appendChild(container);
        ensureLocalStorage();
        localStorage.clear();
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
        localStorage.clear();
    });

    type ScannerInternal = {
        renderCameraSelection: (cameras: Array<CameraDevice>) => void;
        persistedDataManager: { setLastUsedCameraId: (id: string) => void };
        html5Qrcode: { start: (...args: Array<unknown>) => Promise<null> };
    };

    function renderScanner(
        defaultToBackCamera: boolean | undefined,
        lastUsedCameraId?: string): HTMLSelectElement {
        const scanner = new Html5QrcodeScanner("reader-139", {
            fps: 10,
            rememberLastUsedCamera: true,
            defaultToBackCamera: defaultToBackCamera
        }, false);
        scanner.render(() => {}, () => {});
        const scannerInternal = scanner as unknown as ScannerInternal;
        // Avoid touching real camera APIs if the scanner auto starts.
        scannerInternal.html5Qrcode.start = () => new Promise<null>(() => {});
        if (lastUsedCameraId) {
            scannerInternal.persistedDataManager.setLastUsedCameraId(
                lastUsedCameraId);
        }
        scannerInternal.renderCameraSelection(cameras);
        return container.querySelector(
            `#${PublicUiElementIdAndClasses.CAMERA_SELECTION_SELECT_ID}`
        ) as HTMLSelectElement;
    }

    it("selects first camera by default", () => {
        expect(renderScanner(undefined).value).eq("front");
    });

    it("preselects back camera when enabled", () => {
        expect(renderScanner(true).value).eq("back");
    });

    it("remembered camera takes precedence over back camera", () => {
        expect(renderScanner(true, "front").value).eq("front");
    });
});
