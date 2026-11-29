(function (global) {
    "use strict";

    const config = global.CatalogoData;
    let imageDatabasePromise = null;
    let imageStorageQueue = Promise.resolve();

    function keepDigits(input) {
        input.value = input.value.replace(/\D/g, "").slice(0, Number(input.maxLength));
    }

    function createStorageId() {
        return global.crypto && typeof global.crypto.randomUUID === "function"
            ? global.crypto.randomUUID()
            : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    }

    function openImageDatabase() {
        if (!global.indexedDB) {
            return Promise.reject(new Error("Este navegador no permite guardar imágenes localmente."));
        }
        if (!imageDatabasePromise) {
            imageDatabasePromise = new Promise(function (resolve, reject) {
                const request = global.indexedDB.open(config.storage.imageDatabase, 1);
                request.onupgradeneeded = function () {
                    const database = request.result;
                    if (!database.objectStoreNames.contains(config.storage.imageStore)) {
                        database.createObjectStore(config.storage.imageStore, { keyPath: "id" });
                    }
                };
                request.onsuccess = function () {
                    resolve(request.result);
                };
                request.onerror = function () {
                    reject(request.error || new Error("No se pudo abrir el almacenamiento local de imágenes."));
                };
                request.onblocked = function () {
                    reject(new Error("El almacenamiento local de imágenes está bloqueado por otra pestaña."));
                };
            });
        }
        return imageDatabasePromise;
    }

    function storeImage(id, file) {
        return openImageDatabase().then(function (database) {
            return new Promise(function (resolve, reject) {
                const transaction = database.transaction(config.storage.imageStore, "readwrite");
                transaction.objectStore(config.storage.imageStore).put({ id: id, file: file });
                transaction.oncomplete = resolve;
                transaction.onerror = function () {
                    reject(transaction.error || new Error("No se pudo guardar una imagen."));
                };
                transaction.onabort = function () {
                    reject(transaction.error || new Error("Se canceló el guardado de una imagen."));
                };
            });
        });
    }

    function getStoredImage(id) {
        return openImageDatabase().then(function (database) {
            return new Promise(function (resolve, reject) {
                const request = database.transaction(config.storage.imageStore, "readonly")
                    .objectStore(config.storage.imageStore).get(id);
                request.onsuccess = function () {
                    resolve(request.result && request.result.file instanceof Blob ? request.result.file : null);
                };
                request.onerror = function () {
                    reject(request.error || new Error("No se pudo recuperar una imagen guardada."));
                };
            });
        });
    }

    function deleteStoredImage(id) {
        return openImageDatabase().then(function (database) {
            return new Promise(function (resolve, reject) {
                const transaction = database.transaction(config.storage.imageStore, "readwrite");
                transaction.objectStore(config.storage.imageStore).delete(id);
                transaction.oncomplete = resolve;
                transaction.onerror = function () {
                    reject(transaction.error || new Error("No se pudo borrar una imagen guardada."));
                };
                transaction.onabort = function () {
                    reject(transaction.error || new Error("Se canceló el borrado de una imagen."));
                };
            });
        });
    }

    function clearStoredImages() {
        return openImageDatabase().then(function (database) {
            return new Promise(function (resolve, reject) {
                const transaction = database.transaction(config.storage.imageStore, "readwrite");
                transaction.objectStore(config.storage.imageStore).clear();
                transaction.oncomplete = resolve;
                transaction.onerror = function () {
                    reject(transaction.error || new Error("No se pudieron borrar las imágenes guardadas."));
                };
                transaction.onabort = function () {
                    reject(transaction.error || new Error("Se canceló el borrado de las imágenes."));
                };
            });
        });
    }

    function queueImageStorage(operation) {
        imageStorageQueue = imageStorageQueue.then(operation, operation);
        return imageStorageQueue;
    }

    function hasImageDatabase() {
        return imageDatabasePromise !== null;
    }

    function isHttpUrl(value) {
        try {
            const url = new URL(value);
            return url.protocol === "http:" || url.protocol === "https:";
        } catch (error) {
            return false;
        }
    }

    function buildWhatsAppUrl(phone, message) {
        return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
    }

    function buildProductWhatsAppUrl(phone, product) {
        const message = "Hola, quisiera consultar por este producto de su catálogo.\n\n"
            + "Código: " + product.code + "\n"
            + "Producto: " + product.name + "\n"
            + "Descripción: " + product.description;
        return buildWhatsAppUrl(phone, message);
    }

    function readImageAsJpeg(file) {
        return new Promise(function (resolve, reject) {
            const objectUrl = URL.createObjectURL(file);
            const image = new Image();
            image.onload = function () {
                URL.revokeObjectURL(objectUrl);
                const scale = Math.min(1, config.images.maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
                const context = canvas.getContext("2d");
                if (!context) {
                    reject(new Error("No se pudo preparar una de las imágenes."));
                    return;
                }
                context.fillStyle = "#FFFFFF";
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", config.images.jpegQuality));
            };
            image.onerror = function () {
                URL.revokeObjectURL(objectUrl);
                reject(new Error("No se pudo leer una de las imágenes seleccionadas."));
            };
            image.src = objectUrl;
        });
    }

    function fitImage(doc, imageData, x, y, maxWidth, maxHeight) {
        const properties = doc.getImageProperties(imageData);
        const ratio = Math.min(maxWidth / properties.width, maxHeight / properties.height);
        const width = properties.width * ratio;
        const height = properties.height * ratio;
        doc.addImage(imageData, "JPEG", x + (maxWidth - width) / 2, y + (maxHeight - height) / 2, width, height, undefined, "FAST");
    }

    function readImageUrlAsJpeg(url) {
        return global.fetch(url).then(function (response) {
            if (!response.ok) {
                throw new Error("No se pudo cargar el logo de InnoCR.");
            }
            return response.blob();
        }).then(readImageAsJpeg);
    }

    global.CatalogoUtils = Object.freeze({
        keepDigits: keepDigits,
        createStorageId: createStorageId,
        storeImage: storeImage,
        getStoredImage: getStoredImage,
        deleteStoredImage: deleteStoredImage,
        clearStoredImages: clearStoredImages,
        queueImageStorage: queueImageStorage,
        hasImageDatabase: hasImageDatabase,
        isHttpUrl: isHttpUrl,
        buildWhatsAppUrl: buildWhatsAppUrl,
        buildProductWhatsAppUrl: buildProductWhatsAppUrl,
        readImageAsJpeg: readImageAsJpeg,
        readImageUrlAsJpeg: readImageUrlAsJpeg,
        fitImage: fitImage
    });
}(window));
