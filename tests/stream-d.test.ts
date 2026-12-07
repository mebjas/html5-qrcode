import { expect } from "chai";

import * as Html5QrcodeLibrary from "../src/index";
import {
    BaseUiElementFactory,
    PublicUiElementIdAndClasses
} from "../src/ui/scanner/base";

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
