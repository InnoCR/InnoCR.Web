(function (global) {
    "use strict";

    global.CatalogoData = Object.freeze({
        storage: Object.freeze({
            draftKey: "innocr_catalogo_draft_v1",
            consentKey: "innocr_catalogo_cookies_consent_v1",
            imageDatabase: "innocr_catalogo_images_v1",
            imageStore: "images"
        }),
        analytics: Object.freeze({
            gtmId: "GTM-PHGKWSVQ"
        }),
        images: Object.freeze({
            maxSizeBytes: 5 * 1024 * 1024,
            maxDimension: 1800,
            jpegQuality: 0.88,
            acceptedTypes: Object.freeze(["image/jpeg", "image/png", "image/webp"])
        }),
        pdf: Object.freeze({
            productsPerPage: 4
        })
    });
}(window));
