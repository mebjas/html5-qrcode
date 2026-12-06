import { expect } from "chai";
import { Html5Qrcode } from "../src/html5-qrcode";
import { Html5QrcodeScanner } from "../src/html5-qrcode-scanner";

describe("Issue #1082 - Image load error handling", () => {
    let container: HTMLDivElement;
    let origImage: typeof Image;
    let origCreateObjectURL: typeof URL.createObjectURL;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = "reader-1082";
        document.body.appendChild(container);
        origImage = global.Image;
        origCreateObjectURL = URL.createObjectURL;
    });

    afterEach(() => {
        global.Image = origImage;
        URL.createObjectURL = origCreateObjectURL;
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it("scanFileV2 rejects with descriptive string instead of DOM Event on image error", async () => {
        URL.createObjectURL = () => "blob:mock-url";
        class MockImage {
            public onload: (() => void) | null = null;
            public onerror: ((ev: Event) => void) | null = null;
            public onabort: ((ev: Event) => void) | null = null;
            public onstalled: ((ev: Event) => void) | null = null;
            public onsuspend: ((ev: Event) => void) | null = null;
            set src(_val: string) {
                setTimeout(() => {
                    if (this.onerror) {
                        this.onerror(new Event("error"));
                    }
                }, 0);
            }
        }
        (global as unknown as { Image: unknown }).Image = MockImage;

        const scanner = new Html5Qrcode("reader-1082");
        const fakeFile = new File(["bad"], "bad.png", { type: "image/png" });
        let caught: unknown;
        try {
            await scanner.scanFileV2(fakeFile, false);
        } catch (err) {
            caught = err;
        }
        expect(caught).to.be.a("string");
        expect(String(caught)).to.not.equal("[object Event]");
        expect(String(caught)).to.include("Error loading image file");
    });

    it("Html5QrcodeScanner.setHeaderMessage normalizes Event objects", () => {
        if (typeof (global as unknown as { localStorage?: unknown }).localStorage === "undefined") {
            const store: Record<string, string> = {};
            (global as unknown as { localStorage: Storage }).localStorage = {
                getItem: (k: string) => store[k] ?? null,
                setItem: (k: string, v: string) => { store[k] = String(v); },
                removeItem: (k: string) => { delete store[k]; },
                clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
                key: (i: number) => Object.keys(store)[i] ?? null,
                get length() { return Object.keys(store).length; }
            };
        }
        const scanner = new Html5QrcodeScanner(
            "reader-1082", { fps: 10, rememberLastUsedCamera: false }, false);
        scanner.render(() => {}, () => {});

        const headerMsg = document.getElementById(
            "reader-1082__header_message");
        expect(headerMsg).to.not.be.null;

        (scanner as unknown as {
            setHeaderMessage: (msg: unknown) => void;
        }).setHeaderMessage(new Event("error"));

        expect(headerMsg!.innerText).to.not.equal("[object Event]");
        expect(headerMsg!.innerText).to.include("error");
    });
});

describe("Issue #1058 - Guarded removeChild calls", () => {
    let container: HTMLDivElement;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = "reader-1058";
        document.body.appendChild(container);
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it("Html5Qrcode.stop does not throw when canvasElement is null or detached", async () => {
        const scanner = new Html5Qrcode("reader-1058");
        const internal = scanner as unknown as {
            element: HTMLElement | null;
            canvasElement: HTMLCanvasElement | null;
            isScanning: boolean;
            renderedCamera: { close: () => Promise<void> } | null;
            stateManagerProxy: {
                isScanning: () => boolean;
                canTransitionTo: () => boolean;
                startTransition: () => { execute: () => void };
            };
            hidePausedState: () => void;
        };

        internal.isScanning = true;
        internal.canvasElement = null;
        internal.renderedCamera = { close: async () => {} };
        internal.hidePausedState = () => {};
        internal.stateManagerProxy = {
            isScanning: () => true,
            canTransitionTo: () => true,
            startTransition: () => ({ execute: () => {} })
        };

        await scanner.stop();
        expect(internal.canvasElement).to.be.null;
    });

    it("Html5Qrcode.stop does not throw when canvasElement was moved to another parent", async () => {
        const scanner = new Html5Qrcode("reader-1058");
        const otherParent = document.createElement("div");
        const detachedCanvas = document.createElement("canvas");
        otherParent.appendChild(detachedCanvas);

        const internal = scanner as unknown as {
            element: HTMLElement | null;
            canvasElement: HTMLCanvasElement | null;
            isScanning: boolean;
            renderedCamera: { close: () => Promise<void> } | null;
            stateManagerProxy: {
                isScanning: () => boolean;
                canTransitionTo: () => boolean;
                startTransition: () => { execute: () => void };
            };
            hidePausedState: () => void;
        };

        internal.isScanning = true;
        internal.canvasElement = detachedCanvas;
        internal.renderedCamera = { close: async () => {} };
        internal.hidePausedState = () => {};
        internal.stateManagerProxy = {
            isScanning: () => true,
            canTransitionTo: () => true,
            startTransition: () => ({ execute: () => {} })
        };

        await scanner.stop();
        expect(internal.canvasElement).to.be.null;
        expect(detachedCanvas.parentNode).to.equal(otherParent);
    });
});

describe("Issue #1016 - Null messageDiv guards in Html5QrcodeScanner", () => {
    let container: HTMLDivElement;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = "reader-1016";
        document.body.appendChild(container);
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it("setHeaderMessage and resetHeaderMessage do not throw after container unmount", () => {
        const scanner = new Html5QrcodeScanner(
            "reader-1016", { fps: 10, rememberLastUsedCamera: false }, false);
        scanner.render(() => {}, () => {});

        // Simulate SPA unmount / DOM removal before async callback resolves
        document.body.removeChild(container);

        const internal = scanner as unknown as {
            setHeaderMessage: (msg: unknown) => void;
            resetHeaderMessage: () => void;
        };

        expect(() => internal.setHeaderMessage("camera error")).to.not.throw();
        expect(() => internal.resetHeaderMessage()).to.not.throw();
    });
});
