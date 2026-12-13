(function () {
            "use strict";

            const CONFIG = window.CatalogoData;
            const Utils = window.CatalogoUtils;
            const form = document.getElementById("form-catalogo");
            const productList = document.getElementById("lista-productos");
            const addProductButton = document.getElementById("agregar-producto");
            const createButton = document.getElementById("crear-catalogo");
            const statusMessage = document.getElementById("estado-catalogo");
            const resultMessage = document.getElementById("resultado");
            const draftStatus = document.getElementById("estado-guardado");
            const logoInput = document.getElementById("logo-empresa");
            const logoPreview = document.getElementById("vista-previa-logo");
            const primaryColorInput = document.getElementById("color-principal");
            const accentColorInput = document.getElementById("color-acento");
            const countryCodeInput = document.getElementById("codigo-pais");
            const phoneInput = document.getElementById("numero-telefono");
            const cookieBanner = document.getElementById("cookie-banner");
            const cookieStatus = document.getElementById("estado-cookies");
            const DRAFT_KEY = CONFIG.storage.draftKey;
            const CONSENT_KEY = CONFIG.storage.consentKey;
            const GTM_ID = CONFIG.analytics.gtmId;
            const imageUrls = new Set();
            const imageStorageIssues = new Set();
            let draftSaveTimer = null;
            let draftDirty = false;
            let nextProductId = 0;
            let nextProductCode = 1;

            document.getElementById("anio-actual").textContent = new Date().getFullYear();

            function setResult(message, isError) {
                resultMessage.textContent = message;
                resultMessage.classList.toggle("error", Boolean(isError));
                resultMessage.hidden = false;
            }

            function clearResult() {
                resultMessage.hidden = true;
                resultMessage.textContent = "";
                resultMessage.classList.remove("error");
            }

            function clearStatus() {
                statusMessage.textContent = "";
                clearResult();
            }

            function setDraftStatus(message, isError) {
                draftStatus.textContent = message;
                draftStatus.classList.toggle("error", Boolean(isError));
            }

            function syncProductContact(card) {
                const channel = card.querySelector(".producto-canal").value;
                const urlInput = card.querySelector(".producto-url");
                const urlContainer = card.querySelector(".producto-url-contenedor");
                const usesUrl = channel === "url";
                urlInput.disabled = !usesUrl;
                urlInput.required = usesUrl;
                urlContainer.hidden = !usesUrl;
                urlInput.setCustomValidity(usesUrl && urlInput.value.trim() && !Utils.isHttpUrl(urlInput.value.trim())
                    ? "Ingresa una URL que comience con http:// o https://."
                    : "");
            }

            function updateWhatsAppRequirement() {
                const needsWhatsApp = Array.from(productList.querySelectorAll(".producto-canal"))
                    .some(function (select) {
                        return select.value === "whatsapp";
                    });
                countryCodeInput.required = needsWhatsApp;
                phoneInput.required = needsWhatsApp;
            }

            function getProductCode(productData) {
                const savedCode = productData && typeof productData.code === "string" ? productData.code : "";
                const savedCodeMatch = /^PROD-(\d{3,})$/.exec(savedCode);
                if (savedCodeMatch) {
                    nextProductCode = Math.max(nextProductCode, Number(savedCodeMatch[1]) + 1);
                    return savedCode;
                }

                const code = "PROD-" + String(nextProductCode).padStart(3, "0");
                nextProductCode += 1;
                return code;
            }

            function makeProductCard(productData) {
                const id = nextProductId++;
                const productCode = getProductCode(productData);
                const card = document.createElement("section");
                card.className = "producto";
                card.dataset.productId = String(id);
                card.dataset.productCode = productCode;
                card.dataset.storageId = productData && typeof productData.storageId === "string"
                    ? productData.storageId
                    : Utils.createStorageId();
                card.setAttribute("aria-labelledby", "titulo-producto-" + id);
                card.innerHTML =
                    '<div class="producto-cabecera">' +
                    '<div class="producto-identidad">' +
                    '<h3 class="producto-titulo" id="titulo-producto-' + id + '">Producto ' + (productList.children.length + 1) + '</h3>' +
                    '<p class="producto-codigo">Código: <span class="producto-codigo-valor">' + productCode + '</span></p>' +
                    '</div>' +
                    '<div class="controles-producto">' +
                    '<button class="boton boton-secundario control-orden subir-producto" type="button" aria-label="Mover producto ' + (productList.children.length + 1) + ' arriba" title="Mover arriba">↑ Subir</button>' +
                    '<button class="boton boton-secundario control-orden bajar-producto" type="button" aria-label="Mover producto ' + (productList.children.length + 1) + ' abajo" title="Mover abajo">↓ Bajar</button>' +
                    '<button class="boton boton-secundario quitar-producto" type="button" aria-label="Quitar producto ' + (productList.children.length + 1) + '">Quitar</button>' +
                    '</div>' +
                    '</div>' +
                    '<div class="producto-cuerpo">' +
                    '<div>' +
                    '<div class="campo"><label for="producto-nombre-' + id + '">Título</label>' +
                    '<input id="producto-nombre-' + id + '" class="producto-nombre" type="text" maxlength="80" placeholder="Ej. Café molido artesanal" required></div>' +
                    '<div class="campo"><label for="producto-descripcion-' + id + '">Descripción</label>' +
                    '<textarea id="producto-descripcion-' + id + '" class="producto-descripcion" maxlength="500" placeholder="Cuéntale a tus clientes qué ofrece este producto." required></textarea></div>' +
                    '<label class="opcion-consultar"><input class="producto-consultar" type="checkbox">' +
                    '<span>Mostrar “Consultar precio” en lugar de un precio fijo</span></label>' +
                    '<div class="campo precio-contenedor" style="margin-top: 14px;">' +
                    '<span class="etiqueta-campo">Precio</span>' +
                    '<div class="precio-fila"><input class="producto-precio" type="number" min="0" step="0.01" placeholder="0.00" aria-label="Precio del producto">' +
                    '<select class="producto-moneda" aria-label="Moneda del precio"><option value="CRC">CRC (₡)</option><option value="USD">USD ($)</option></select></div>' +
                    '</div>' +
                    '<div class="campo"><label for="producto-canal-' + id + '">Enlace del botón en el PDF</label>' +
                    '<select id="producto-canal-' + id + '" class="producto-canal"><option value="whatsapp">Consultar por WhatsApp</option><option value="url">Abrir una URL propia</option></select></div>' +
                    '<div class="campo producto-url-contenedor" hidden>' +
                    '<label for="producto-url-' + id + '">URL del producto o servicio</label>' +
                    '<input id="producto-url-' + id + '" class="producto-url" type="url" maxlength="500" placeholder="https://tusitio.com/producto" inputmode="url" aria-describedby="ayuda-url-' + id + '">' +
                    '<p class="ayuda" id="ayuda-url-' + id + '">Usa un enlace completo que comience con https:// o http://.</p></div>' +
                    '</div>' +
                    '<div class="producto-lateral">' +
                    '<div class="campo"><label for="foto-producto-' + id + '">Fotografía <span>(opcional)</span></label>' +
                    '<input id="foto-producto-' + id + '" class="producto-foto" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="ayuda-foto-' + id + '">' +
                    '<p class="ayuda" id="ayuda-foto-' + id + '">JPG, PNG o WebP; máximo 5 MB.</p></div>' +
                    '<div class="vista-previa-producto"><span>La foto aparecerá aquí</span><img alt="Vista previa del producto"></div>' +
                    '</div></div>';

                productList.appendChild(card);
                if (productData) {
                    card.querySelector(".producto-nombre").value = productData.name || "";
                    card.querySelector(".producto-descripcion").value = productData.description || "";
                    card.querySelector(".producto-consultar").checked = productData.consult === true;
                    card.querySelector(".producto-precio").value = productData.price === null || productData.price === undefined
                        ? ""
                        : String(productData.price);
                    card.querySelector(".producto-precio").disabled = productData.consult === true;
                    card.querySelector(".precio-contenedor").hidden = productData.consult === true;
                    card.querySelector(".producto-moneda").value = productData.currency === "USD" ? "USD" : "CRC";
                    card.querySelector(".producto-canal").value = productData.channel === "url" ? "url" : "whatsapp";
                    card.querySelector(".producto-url").value = productData.url || "";
                }
                updateProductControls();
                syncProductContact(card);
                return card;
            }

            function updateProductControls() {
                const cards = Array.from(productList.querySelectorAll(".producto"));
                cards.forEach(function (card, index) {
                    card.querySelector(".producto-titulo").textContent = "Producto " + (index + 1);
                    card.querySelector(".quitar-producto").setAttribute("aria-label", "Quitar producto " + (index + 1));
                    card.querySelector(".quitar-producto").disabled = cards.length === 1;
                    card.querySelector(".subir-producto").setAttribute("aria-label", "Mover producto " + (index + 1) + " arriba");
                    card.querySelector(".bajar-producto").setAttribute("aria-label", "Mover producto " + (index + 1) + " abajo");
                    card.querySelector(".subir-producto").disabled = index === 0;
                    card.querySelector(".bajar-producto").disabled = index === cards.length - 1;
                });
                addProductButton.disabled = cards.length >= 24;
                updateWhatsAppRequirement();
            }

            function getDraftSnapshot() {
                return {
                    version: 1,
                    company: {
                        name: document.getElementById("nombre-empresa").value,
                        description: document.getElementById("descripcion-empresa").value,
                        countryCode: countryCodeInput.value,
                        phone: phoneInput.value,
                        email: document.getElementById("correo-empresa").value,
                        website: document.getElementById("sitio-empresa").value,
                        hasLogo: Boolean(logoInput.files && logoInput.files[0])
                    },
                    customization: {
                        primaryColor: primaryColorInput.value,
                        accentColor: accentColorInput.value
                    },
                    products: Array.from(productList.querySelectorAll(".producto")).map(function (card) {
                        const price = card.querySelector(".producto-precio").value;
                        const imageInput = card.querySelector(".producto-foto");
                        return {
                            storageId: card.dataset.storageId,
                            code: card.dataset.productCode,
                            name: card.querySelector(".producto-nombre").value,
                            description: card.querySelector(".producto-descripcion").value,
                            consult: card.querySelector(".producto-consultar").checked,
                            price: price,
                            currency: card.querySelector(".producto-moneda").value,
                            channel: card.querySelector(".producto-canal").value,
                            url: card.querySelector(".producto-url").value,
                            hasImage: Boolean(imageInput.files && imageInput.files[0])
                        };
                    })
                };
            }

            function saveDraft() {
                if (!draftDirty) return true;
                try {
                    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(getDraftSnapshot()));
                    draftDirty = false;
                    setDraftStatus(imageStorageIssues.size
                        ? "Borrador guardado, pero algunas imágenes no pudieron guardarse localmente."
                        : "Borrador guardado en este dispositivo.", imageStorageIssues.size > 0);
                    return true;
                } catch (error) {
                    console.error("No se pudo guardar el borrador local:", error);
                    setDraftStatus("No se pudo guardar el borrador. Revisa el almacenamiento disponible del navegador.", true);
                    return false;
                }
            }

            function scheduleDraftSave() {
                window.clearTimeout(draftSaveTimer);
                draftDirty = true;
                setDraftStatus("Guardando borrador...", false);
                draftSaveTimer = window.setTimeout(saveDraft, 350);
            }

            function restoreImageFile(input, storedFile, storageId) {
                const file = new File([storedFile], storedFile.name || "imagen-guardada.jpg", {
                    type: storedFile.type || "image/jpeg",
                    lastModified: storedFile.lastModified || Date.now()
                });
                const transfer = new DataTransfer();
                transfer.items.add(file);
                input.files = transfer.files;
                input.dataset.imageStored = "true";
                imageStorageIssues.delete(storageId);
                if (input === logoInput) {
                    previewImage(input, logoPreview);
                } else {
                    const preview = input.closest(".producto-lateral").querySelector(".vista-previa-producto");
                    previewImage(input, preview.querySelector("img"), preview);
                }
                input.dataset.storageKey = storageId;
            }

            async function restoreDraft() {
                let serializedDraft;
                try {
                    serializedDraft = window.localStorage.getItem(DRAFT_KEY);
                } catch (error) {
                    console.error("No se pudo leer el borrador local:", error);
                    makeProductCard();
                    setDraftStatus("El navegador no permitió leer el borrador guardado.", true);
                    return;
                }

                if (!serializedDraft) {
                    makeProductCard();
                    return;
                }

                let draft;
                try {
                    draft = JSON.parse(serializedDraft);
                    if (!draft || draft.version !== 1 || !draft.company
                        || !Array.isArray(draft.products) || draft.products.length < 1 || draft.products.length > 24) {
                        throw new Error("El formato del borrador no es válido.");
                    }
                } catch (error) {
                    console.error("No se pudo interpretar el borrador guardado:", error);
                    makeProductCard();
                    setDraftStatus("El borrador guardado no se pudo recuperar. Inicia un catálogo nuevo para limpiarlo.", true);
                    return;
                }

                const company = draft.company;
                document.getElementById("nombre-empresa").value = typeof company.name === "string" ? company.name : "";
                document.getElementById("descripcion-empresa").value = typeof company.description === "string" ? company.description : "";
                countryCodeInput.value = typeof company.countryCode === "string" ? company.countryCode : "506";
                phoneInput.value = typeof company.phone === "string" ? company.phone : "";
                document.getElementById("correo-empresa").value = typeof company.email === "string" ? company.email : "";
                document.getElementById("sitio-empresa").value = typeof company.website === "string" ? company.website : "";
                if (draft.customization && typeof draft.customization === "object") {
                    if (/^#[0-9a-f]{6}$/i.test(draft.customization.primaryColor)) {
                        primaryColorInput.value = draft.customization.primaryColor;
                    }
                    if (/^#[0-9a-f]{6}$/i.test(draft.customization.accentColor)) {
                        accentColorInput.value = draft.customization.accentColor;
                    }
                }

                const restoredProducts = draft.products.map(function (product) {
                    if (!product || typeof product !== "object") {
                        throw new Error("Un producto del borrador no es válido.");
                    }
                    return {
                        storageId: typeof product.storageId === "string" && product.storageId.length < 100
                            ? product.storageId
                            : Utils.createStorageId(),
                        code: typeof product.code === "string" ? product.code : "",
                        name: typeof product.name === "string" ? product.name : "",
                        description: typeof product.description === "string" ? product.description : "",
                        consult: product.consult === true,
                        price: typeof product.price === "string" || typeof product.price === "number"
                            ? product.price
                            : "",
                        currency: product.currency === "USD" ? "USD" : "CRC",
                        channel: product.channel === "url" ? "url" : "whatsapp",
                        url: typeof product.url === "string" ? product.url : "",
                        hasImage: product.hasImage === true
                    };
                });

                const hasMissingProductCodes = restoredProducts.some(function (product) {
                    return !/^PROD-\d{3,}$/.test(product.code);
                });
                restoredProducts.forEach(function (product) {
                    makeProductCard(product);
                });
                updateProductControls();

                let imagesMissing = false;
                if (company.hasLogo === true) {
                    try {
                        const logoFile = await Utils.getStoredImage("logo");
                        if (logoFile) restoreImageFile(logoInput, logoFile, "logo");
                        else {
                            imagesMissing = true;
                            imageStorageIssues.add("logo");
                        }
                    } catch (error) {
                        console.error("No se pudo recuperar el logo guardado:", error);
                        imagesMissing = true;
                        imageStorageIssues.add("logo");
                    }
                }

                for (let index = 0; index < restoredProducts.length; index += 1) {
                    const product = restoredProducts[index];
                    if (!product.hasImage) continue;
                    try {
                        const imageFile = await Utils.getStoredImage("producto:" + product.storageId);
                        if (imageFile) {
                            const input = productList.querySelectorAll(".producto-foto")[index];
                            restoreImageFile(input, imageFile, "producto:" + product.storageId);
                        } else {
                            imagesMissing = true;
                            imageStorageIssues.add("producto:" + product.storageId);
                        }
                    } catch (error) {
                        console.error("No se pudo recuperar la fotografía de un producto:", error);
                        imagesMissing = true;
                        imageStorageIssues.add("producto:" + product.storageId);
                    }
                }

                setDraftStatus(imagesMissing
                    ? "Se recuperó el borrador, pero alguna imagen no estaba disponible; vuelve a seleccionarla."
                    : "Borrador anterior restaurado desde este dispositivo.", imagesMissing);
                if (hasMissingProductCodes) scheduleDraftSave();
            }

            function revokeImageUrl(input) {
                if (input.dataset.previewUrl) {
                    URL.revokeObjectURL(input.dataset.previewUrl);
                    imageUrls.delete(input.dataset.previewUrl);
                    delete input.dataset.previewUrl;
                }
            }

            function validateImageInput(input) {
                const file = input.files && input.files[0];
                input.setCustomValidity("");
                if (!file) return true;
                if (!CONFIG.images.acceptedTypes.includes(file.type)) {
                    input.setCustomValidity("Selecciona una imagen JPG, PNG o WebP.");
                    return false;
                }
                if (file.size > CONFIG.images.maxSizeBytes) {
                    input.setCustomValidity("La imagen debe pesar 5 MB o menos.");
                    return false;
                }
                return true;
            }

            function previewImage(input, image, wrapper) {
                revokeImageUrl(input);
                const file = input.files && input.files[0];
                if (!file || !validateImageInput(input)) {
                    image.removeAttribute("src");
                    if (wrapper) wrapper.classList.remove("con-imagen");
                    if (image === logoPreview) image.classList.remove("visible");
                    return;
                }
                const url = URL.createObjectURL(file);
                input.dataset.previewUrl = url;
                imageUrls.add(url);
                image.src = url;
                if (wrapper) wrapper.classList.add("con-imagen");
                if (image === logoPreview) image.classList.add("visible");
                clearStatus();
            }

            function persistImageInput(input, storageId) {
                const file = input.files && input.files[0];
                const isValid = !file || validateImageInput(input);
                const operation = Utils.queueImageStorage(function () {
                    if (file && isValid) return Utils.storeImage(storageId, file);
                    return Utils.deleteStoredImage(storageId);
                });
                operation.then(function () {
                    if (file && isValid) {
                        input.dataset.storageKey = storageId;
                        input.dataset.imageStored = "true";
                        imageStorageIssues.delete(storageId);
                    } else {
                        delete input.dataset.storageKey;
                        delete input.dataset.imageStored;
                        imageStorageIssues.delete(storageId);
                    }
                    scheduleDraftSave();
                    if (file && !isValid) {
                        imageStorageIssues.add(storageId);
                        setDraftStatus("La imagen debe ser JPG, PNG o WebP y pesar 5 MB o menos para guardarse.", true);
                    }
                }).catch(function (error) {
                    console.error("No se pudo guardar una imagen en este dispositivo:", error);
                    imageStorageIssues.add(storageId);
                    setDraftStatus("El texto del borrador se guarda, pero no se pudo guardar una imagen localmente.", true);
                });
            }

            logoInput.addEventListener("change", function () {
                previewImage(logoInput, logoPreview);
                persistImageInput(logoInput, "logo");
            });

            document.getElementById("codigo-pais").addEventListener("input", function (event) {
                Utils.keepDigits(event.currentTarget);
                clearStatus();
            });
            document.getElementById("numero-telefono").addEventListener("input", function (event) {
                Utils.keepDigits(event.currentTarget);
                clearStatus();
            });

            productList.addEventListener("input", function (event) {
                if (event.target.matches(".producto-url")) {
                    syncProductContact(event.target.closest(".producto"));
                }
                clearStatus();
            });
            productList.addEventListener("change", function (event) {
                const target = event.target;
                if (target.matches(".producto-foto")) {
                    const preview = target.closest(".producto-lateral").querySelector(".vista-previa-producto");
                    previewImage(target, preview.querySelector("img"), preview);
                    persistImageInput(target, "producto:" + target.closest(".producto").dataset.storageId);
                } else if (target.matches(".producto-consultar")) {
                    const priceContainer = target.closest(".producto").querySelector(".precio-contenedor");
                    target.closest(".producto").querySelector(".producto-precio").disabled = target.checked;
                    priceContainer.hidden = target.checked;
                    clearStatus();
                } else if (target.matches(".producto-canal")) {
                    syncProductContact(target.closest(".producto"));
                    updateWhatsAppRequirement();
                    clearStatus();
                } else {
                    clearStatus();
                }
            });

            form.addEventListener("input", function (event) {
                if (!productList.contains(event.target) && event.target !== logoInput) clearStatus();
                scheduleDraftSave();
            });
            form.addEventListener("change", scheduleDraftSave);

            addProductButton.addEventListener("click", function () {
                const card = makeProductCard();
                card.querySelector(".producto-nombre").focus();
                clearStatus();
                scheduleDraftSave();
            });

            productList.addEventListener("click", function (event) {
                const removeButton = event.target.closest(".quitar-producto");
                const moveUpButton = event.target.closest(".subir-producto");
                const moveDownButton = event.target.closest(".bajar-producto");
                if (removeButton && !removeButton.disabled) {
                    const card = removeButton.closest(".producto");
                    const imageInput = card.querySelector(".producto-foto");
                    revokeImageUrl(imageInput);
                    if (imageInput.files.length || imageInput.dataset.storageKey) {
                        const storageId = "producto:" + card.dataset.storageId;
                        Utils.queueImageStorage(function () {
                            return Utils.deleteStoredImage("producto:" + card.dataset.storageId);
                        }).then(function () {
                            imageStorageIssues.delete(storageId);
                        }).catch(function (error) {
                            console.error("No se pudo borrar la fotografía local del producto:", error);
                            imageStorageIssues.add(storageId);
                            setDraftStatus("Se quitó el producto, pero no se pudo borrar su imagen guardada.", true);
                        });
                    }
                    card.remove();
                    updateProductControls();
                    clearStatus();
                    scheduleDraftSave();
                    return;
                }

                if (moveUpButton && !moveUpButton.disabled) {
                    const card = moveUpButton.closest(".producto");
                    productList.insertBefore(card, card.previousElementSibling);
                } else if (moveDownButton && !moveDownButton.disabled) {
                    const card = moveDownButton.closest(".producto");
                    productList.insertBefore(card.nextElementSibling, card);
                } else {
                    return;
                }

                updateProductControls();
                clearResult();
                const movedCard = moveUpButton
                    ? moveUpButton.closest(".producto")
                    : moveDownButton.closest(".producto");
                statusMessage.textContent = movedCard.querySelector(".producto-titulo").textContent + " reordenado.";
                (moveUpButton || moveDownButton).focus();
                scheduleDraftSave();
            });

            function colorToRgb(color) {
                const match = /^#([0-9a-f]{6})$/i.exec(color);
                if (!match) throw new Error("Selecciona colores válidos para personalizar el catálogo.");
                return [
                    parseInt(match[1].slice(0, 2), 16),
                    parseInt(match[1].slice(2, 4), 16),
                    parseInt(match[1].slice(4, 6), 16)
                ];
            }

            function mixColor(color, mixWith, ratio) {
                return color.map(function (channel, index) {
                    return Math.round(channel + (mixWith[index] - channel) * ratio);
                });
            }

            function getRelativeLuminance(color) {
                const channels = color.map(function (channel) {
                    const normalized = channel / 255;
                    return normalized <= 0.04045
                        ? normalized / 12.92
                        : Math.pow((normalized + 0.055) / 1.055, 2.4);
                });
                return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
            }

            function getContrastColor(color) {
                return getRelativeLuminance(color) > 0.179 ? [15, 23, 42] : [255, 255, 255];
            }

            function getCatalogTheme() {
                const primary = colorToRgb(primaryColorInput.value);
                const accent = colorToRgb(accentColorInput.value);
                const secondary = mixColor(primary, [255, 255, 255], 0.18);
                const primaryLuminance = getRelativeLuminance(primary);
                return {
                    primary: primary,
                    secondary: secondary,
                    accent: accent,
                    textOnPrimary: getContrastColor(primary),
                    textOnSecondary: getContrastColor(secondary),
                    textOnLight: primaryLuminance > 0.179 ? [15, 23, 42] : primary
                };
            }

            function drawCover(doc, business, logoData, phone, theme) {
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();
                doc.setFillColor(theme.primary[0], theme.primary[1], theme.primary[2]);
                doc.rect(0, 0, pageWidth, pageHeight, "F");
                doc.setFillColor(theme.secondary[0], theme.secondary[1], theme.secondary[2]);
                doc.circle(pageWidth + 4, 33, 72, "F");
                doc.setFillColor(theme.accent[0], theme.accent[1], theme.accent[2]);
                doc.circle(pageWidth - 14, 33, 7, "F");
                doc.setDrawColor(theme.accent[0], theme.accent[1], theme.accent[2]);
                doc.setLineWidth(1.2);
                doc.line(18, 30, 42, 30);

                if (logoData) {
                    doc.setFillColor(255, 255, 255);
                    doc.roundedRect(18, 44, 46, 46, 5, 5, "F");
                    Utils.fitImage(doc, logoData, 21, 47, 40, 40);
                }

                doc.setFont("helvetica", "bold");
                doc.setFontSize(13);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text("CATÁLOGO DIGITAL", 18, 27);

                const nameY = logoData ? 110 : 96;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(32);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                const companyLines = doc.splitTextToSize(business.name, 174).slice(0, 3);
                doc.text(companyLines, 18, nameY);

                const descriptionY = nameY + companyLines.length * 13 + 13;
                const maxContactY = Math.min(207, pageHeight - 90);
                const maxIntroLines = Math.max(1, Math.floor((maxContactY - descriptionY - 18) / 8));
                doc.setFont("helvetica", "normal");
                doc.setFontSize(16);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                const allIntroLines = doc.splitTextToSize(business.description, 170);
                const introLines = allIntroLines.slice(0, Math.min(7, maxIntroLines));
                if (allIntroLines.length > introLines.length) {
                    const lastIntroLine = introLines.length - 1;
                    introLines[lastIntroLine] = introLines[lastIntroLine].replace(/\s+\S*$/, "").replace(/\s+$/, "") + "...";
                }
                doc.text(introLines, 18, descriptionY);

                const contactY = descriptionY + introLines.length * 8 + 18;
                doc.setDrawColor(71, 85, 105);
                doc.line(18, contactY, pageWidth - 18, contactY);
                doc.setFont("helvetica", "bold");
                doc.setFontSize(14);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text("CONTÁCTANOS", 18, contactY + 12);
                let contactDetailY = contactY + 22;
                if (phone) {
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(14);
                    doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                    doc.text("WhatsApp: +" + phone, 18, contactDetailY);
                    doc.link(18, contactDetailY - 6, 170, 8, {
                        url: Utils.buildWhatsAppUrl(phone, "Hola, quisiera conocer más sobre sus productos y servicios.")
                    });
                    contactDetailY += 10;
                } else {
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(12);
                    doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                    doc.text("Abre el enlace de cada producto para hacer una consulta.", 18, contactDetailY);
                    contactDetailY += 8;
                }
                if (business.email) {
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(12);
                    doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                    const emailLines = doc.splitTextToSize("Correo: " + business.email, 170).slice(0, 2);
                    doc.text(emailLines, 18, contactDetailY);
                    doc.link(18, contactDetailY - 6, 170, emailLines.length * 7, {
                        url: "mailto:" + business.email
                    });
                    contactDetailY += emailLines.length * 6 + 2;
                }
                if (business.website) {
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(12);
                    doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                    const websiteLines = doc.splitTextToSize("Web: " + business.website, 170).slice(0, 2);
                    doc.text(websiteLines, 18, contactDetailY);
                    if (Utils.isHttpUrl(business.website)) {
                        doc.link(18, contactDetailY - 6, 170, websiteLines.length * 7, {
                            url: business.website
                        });
                    }
                }

                doc.setFont("helvetica", "bold");
                doc.setFontSize(11);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text("PRODUCTOS Y SERVICIOS", 18, pageHeight - 18);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(11);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text(new Date().toLocaleDateString("es-CR"), pageWidth - 18, pageHeight - 18, { align: "right" });
            }

            function drawProductPage(doc, products, business, firstIndex, total, phone, theme) {
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();
                const margin = 12;
                const gap = 8;
                const contentTop = 42;
                const contentBottom = pageHeight - 14;
                const cardWidth = (pageWidth - margin * 2 - gap) / 2;
                const cardHeight = (contentBottom - contentTop - gap) / 2;
                const padding = 5;
                const textWidth = cardWidth - padding * 2;

                doc.setFillColor(248, 250, 252);
                doc.rect(0, 0, pageWidth, pageHeight, "F");
                doc.setFillColor(theme.primary[0], theme.primary[1], theme.primary[2]);
                doc.rect(0, 0, pageWidth, 36, "F");
                doc.setFillColor(theme.accent[0], theme.accent[1], theme.accent[2]);
                doc.rect(0, 36, pageWidth, 2, "F");
                doc.setFont("helvetica", "bold");
                doc.setFontSize(16);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                const businessLines = doc.splitTextToSize(business.name, pageWidth - margin * 2).slice(0, 2);
                doc.text(businessLines, margin, 13);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(11);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                const lastIndex = firstIndex + products.length;
                const productRange = products.length > 1
                    ? (firstIndex + 1) + "-" + lastIndex
                    : String(firstIndex + 1);
                doc.text("PRODUCTOS " + productRange + " DE " + total, margin, 30);
                doc.text("CATÁLOGO DIGITAL", pageWidth - margin, 30, { align: "right" });

                products.forEach(function (product, productOffset) {
                    const column = productOffset % 2;
                    const row = Math.floor(productOffset / 2);
                    const cardX = margin + column * (cardWidth + gap);
                    const cardY = contentTop + row * (cardHeight + gap);
                    const imageProperties = product.image ? doc.getImageProperties(product.image) : null;
                    const isPortrait = imageProperties && imageProperties.height > imageProperties.width;
                    const imageWidth = isPortrait ? 38 : textWidth;
                    const imageHeight = isPortrait ? 46 : 36;
                    const imageBox = {
                        x: cardX + (cardWidth - imageWidth) / 2,
                        y: cardY + padding,
                        w: imageWidth,
                        h: imageHeight
                    };
                    const buttonHeight = 13;
                    const buttonY = cardY + cardHeight - buttonHeight - 6;
                    const priceY = buttonY - 4;

                    doc.setFillColor(255, 255, 255);
                    doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 3, 3, "F");
                    doc.setDrawColor(203, 213, 225);
                    doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 3, 3, "S");

                    doc.setFillColor(248, 250, 252);
                    doc.roundedRect(imageBox.x, imageBox.y, imageBox.w, imageBox.h, 2, 2, "F");
                    if (product.image) {
                        Utils.fitImage(doc, product.image, imageBox.x + 2, imageBox.y + 2, imageBox.w - 4, imageBox.h - 4);
                    } else {
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(10);
                        doc.setTextColor(100, 116, 139);
                        doc.text("Fotografía no disponible", cardX + cardWidth / 2, imageBox.y + imageBox.h / 2, { align: "center" });
                    }

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(15);
                    doc.setTextColor(15, 23, 42);
                    const titleLines = doc.splitTextToSize(product.name, textWidth);
                    if (titleLines.length > 2) {
                        titleLines.length = 2;
                        titleLines[1] = titleLines[1].replace(/\s+\S*$/, "").replace(/\s+$/, "") + "...";
                    }
                    const titleY = imageBox.y + imageBox.h + 7;
                    doc.text(titleLines, cardX + padding, titleY, { lineHeightFactor: 1.05 });

                    const descriptionY = titleY + titleLines.length * 6 + 3;
                    const descriptionFontSize = 10;
                    const maxDescriptionHeight = priceY - descriptionY - 5;
                    const maxDescriptionLines = Math.max(1, Math.floor(maxDescriptionHeight / (descriptionFontSize * 0.4 * 1.15)));
                    let descriptionLines = doc.splitTextToSize(product.description, textWidth);
                    if (descriptionLines.length > maxDescriptionLines) {
                        descriptionLines = descriptionLines.slice(0, maxDescriptionLines);
                        descriptionLines[maxDescriptionLines - 1] = descriptionLines[maxDescriptionLines - 1]
                            .replace(/\s+\S*$/, "")
                            .replace(/\s+$/, "") + "...";
                    }
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(descriptionFontSize);
                    doc.setTextColor(71, 85, 105);
                    doc.text(descriptionLines, cardX + padding, descriptionY, { lineHeightFactor: 1.15 });

                    const priceLabel = product.consult || product.price === null
                        ? "Precio a consultar"
                        : product.currency + " " + product.price.toLocaleString("es-CR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        });
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(14);
                    doc.setTextColor(theme.textOnLight[0], theme.textOnLight[1], theme.textOnLight[2]);
                    while (doc.getTextWidth(priceLabel) > textWidth && doc.getFontSize() > 10) {
                        doc.setFontSize(doc.getFontSize() - 1);
                    }
                    doc.text(priceLabel, cardX + cardWidth / 2, priceY, { align: "center" });

                    doc.setFillColor(21, 128, 61);
                    doc.roundedRect(cardX + padding, buttonY, textWidth, buttonHeight, 2, 2, "F");
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(10);
                    doc.setTextColor(255, 255, 255);
                    const buttonLabel = product.channel === "url"
                        ? "Toca para ver el producto en línea"
                        : "Toca para consultar por WhatsApp";
                    doc.text(buttonLabel, cardX + cardWidth / 2, buttonY + 8.5, { align: "center" });

                    const contactUrl = product.channel === "url"
                        ? product.url
                        : Utils.buildProductWhatsAppUrl(phone, product);
                    doc.link(cardX + padding, buttonY, textWidth, buttonHeight, { url: contactUrl });
                });

                doc.setDrawColor(226, 232, 240);
                doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(10);
                doc.setTextColor(100, 116, 139);
                doc.text("CATÁLOGO DIGITAL", margin, pageHeight - 4);
                doc.text((firstIndex + 1) + " / " + total, pageWidth - margin, pageHeight - 4, { align: "right" });
            }

            function drawClosingPage(doc, business, logoData, products, theme) {
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();
                doc.setFillColor(theme.primary[0], theme.primary[1], theme.primary[2]);
                doc.rect(0, 0, pageWidth, pageHeight, "F");
                doc.setFillColor(theme.secondary[0], theme.secondary[1], theme.secondary[2]);
                doc.circle(pageWidth + 4, 28, 62, "F");
                doc.setFillColor(theme.accent[0], theme.accent[1], theme.accent[2]);
                doc.rect(0, 0, 6, pageHeight, "F");

                if (logoData) {
                    doc.setFillColor(255, 255, 255);
                    doc.roundedRect(20, 15, 40, 40, 5, 5, "F");
                    Utils.fitImage(doc, logoData, 23, 18, 34, 34);
                }

                doc.setFont("helvetica", "bold");
                doc.setFontSize(13);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text("GRACIAS POR CONOCERNOS", 20, 76);
                doc.setFontSize(30);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                const nameLines = doc.splitTextToSize(business.name, 170).slice(0, 2);
                doc.text(nameLines, 20, 91);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(14);
                doc.setTextColor(203, 213, 225);
                const descriptionY = 97 + nameLines.length * 12;
                const descriptionLines = doc.splitTextToSize(business.description, 170).slice(0, 4);
                doc.text(descriptionLines, 20, descriptionY, { lineHeightFactor: 1.25 });

                const countY = descriptionY + descriptionLines.length * 6 + 14;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(12);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text("CATÁLOGO DE " + products.length + (products.length === 1
                    ? " PRODUCTO O SERVICIO"
                    : " PRODUCTOS Y SERVICIOS"), 20, countY);

                const contactY = countY + 13;
                doc.setFillColor(theme.secondary[0], theme.secondary[1], theme.secondary[2]);
                doc.roundedRect(20, contactY, 170, 83, 4, 4, "F");
                doc.setFont("helvetica", "bold");
                doc.setFontSize(15);
                doc.setTextColor(theme.textOnSecondary[0], theme.textOnSecondary[1], theme.textOnSecondary[2]);
                doc.text("CONTACTO", 28, contactY + 13);

                let detailY = contactY + 27;
                const contactRows = [];
                if (business.phone) {
                    contactRows.push({
                        label: "WhatsApp: +" + business.phone,
                        url: Utils.buildWhatsAppUrl(
                            business.phone,
                            "Hola, me interesa conocer más sobre " + business.name + "."
                        )
                    });
                }
                if (business.email) {
                    contactRows.push({ label: "Correo: " + business.email, url: "mailto:" + business.email });
                }
                if (business.website) {
                    contactRows.push({ label: "Sitio web: " + business.website, url: business.website });
                }

                doc.setFont("helvetica", "normal");
                doc.setFontSize(12);
                doc.setTextColor(theme.textOnSecondary[0], theme.textOnSecondary[1], theme.textOnSecondary[2]);
                contactRows.forEach(function (contact) {
                    const lines = doc.splitTextToSize(contact.label, 150).slice(0, 2);
                    doc.text(lines, 28, detailY);
                    doc.link(28, detailY - 5, 150, lines.length * 6, { url: contact.url });
                    detailY += lines.length * 6 + 4;
                });
                if (!contactRows.length) {
                    doc.text("Abre el enlace de cada producto para más información.", 28, detailY);
                }

                doc.setDrawColor(theme.accent[0], theme.accent[1], theme.accent[2]);
                doc.line(20, pageHeight - 18, pageWidth - 20, pageHeight - 18);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(10);
                doc.setTextColor(theme.textOnPrimary[0], theme.textOnPrimary[1], theme.textOnPrimary[2]);
                doc.text("Gracias por elegir " + business.name, 20, pageHeight - 10);
                doc.text(new Date().toLocaleDateString("es-CR"), pageWidth - 20, pageHeight - 10, { align: "right" });
            }

            async function buildCatalog() {
                if (!window.jspdf || !window.jspdf.jsPDF) {
                    throw new Error("No se pudo cargar el creador de PDF. Revisa tu conexión a internet e inténtalo de nuevo.");
                }

                const cards = Array.from(productList.querySelectorAll(".producto"));
                cards.forEach(syncProductContact);
                updateWhatsAppRequirement();
                const needsWhatsApp = cards.some(function (card) {
                    return card.querySelector(".producto-canal").value === "whatsapp";
                });
                const countryCode = countryCodeInput.value.trim();
                const phoneNumber = phoneInput.value.trim();
                const phone = needsWhatsApp ? countryCode + phoneNumber : "";
                const websiteInput = document.getElementById("sitio-empresa");
                websiteInput.setCustomValidity(!websiteInput.value.trim() || Utils.isHttpUrl(websiteInput.value.trim())
                    ? ""
                    : "El sitio web debe comenzar con http:// o https://.");
                countryCodeInput.setCustomValidity((!needsWhatsApp && !phoneNumber) || /^\d{1,3}$/.test(countryCode)
                    ? ""
                    : "Ingresa un código de país de 1 a 3 dígitos.");
                phoneInput.setCustomValidity((!needsWhatsApp && !phoneNumber)
                    || (/^\d{1,14}$/.test(phoneNumber) && /^\d{1,3}$/.test(countryCode)
                        && (countryCode + phoneNumber).length <= 15)
                    ? ""
                    : "Ingresa el número sin símbolos; el total no debe superar 15 dígitos.");

                const imageInputs = [logoInput].concat(Array.from(productList.querySelectorAll(".producto-foto")));
                imageInputs.forEach(validateImageInput);
                if (!form.reportValidity()) return;

                const business = {
                    name: document.getElementById("nombre-empresa").value.trim(),
                    description: document.getElementById("descripcion-empresa").value.trim(),
                    email: document.getElementById("correo-empresa").value.trim(),
                    website: websiteInput.value.trim(),
                    phone: phoneNumber && /^\d{1,15}$/.test(countryCode + phoneNumber)
                        ? countryCode + phoneNumber
                        : phone
                };
                const products = cards.map(function (card) {
                    const priceInput = card.querySelector(".producto-precio");
                    const rawPrice = priceInput.value.trim();
                    const price = rawPrice === "" ? null : Number(rawPrice);
                    if (price !== null && (!Number.isFinite(price) || price < 0)) {
                        priceInput.setCustomValidity("Ingresa un precio válido o marca la opción de consultar.");
                        throw new Error("Revisa el precio de los productos.");
                    }
                    priceInput.setCustomValidity("");
                    return {
                        code: card.dataset.productCode,
                        name: card.querySelector(".producto-nombre").value.trim(),
                        description: card.querySelector(".producto-descripcion").value.trim(),
                        consult: card.querySelector(".producto-consultar").checked,
                        price: price,
                        currency: card.querySelector(".producto-moneda").value,
                        channel: card.querySelector(".producto-canal").value,
                        url: card.querySelector(".producto-url").value.trim(),
                        imageFile: card.querySelector(".producto-foto").files[0] || null,
                        image: null
                    };
                });

                const logoFile = logoInput.files && logoInput.files[0];
                statusMessage.textContent = "Preparando el logotipo...";
                const logoData = logoFile ? await Utils.readImageAsJpeg(logoFile) : null;
                const theme = getCatalogTheme();
                const jsPDF = window.jspdf.jsPDF;
                const doc = new jsPDF({
                    orientation: "portrait",
                    unit: "mm",
                    format: "a4",
                    compress: true,
                    putOnlyUsedFonts: true
                });
                doc.setProperties({
                    title: "Catálogo - " + business.name,
                    subject: "Catálogo de productos y servicios",
                    author: business.name,
                    creator: "Generador de catálogos"
                });
                drawCover(doc, business, logoData, phone, theme);
                const productPageCount = Math.ceil(products.length / CONFIG.pdf.productsPerPage);
                for (let pageIndex = 0; pageIndex < productPageCount; pageIndex += 1) {
                    const firstIndex = pageIndex * CONFIG.pdf.productsPerPage;
                    const pageProducts = products.slice(firstIndex, firstIndex + CONFIG.pdf.productsPerPage);
                    for (let productOffset = 0; productOffset < pageProducts.length; productOffset += 1) {
                        const product = pageProducts[productOffset];
                        const productIndex = firstIndex + productOffset;
                        statusMessage.textContent = "Preparando producto " + (productIndex + 1) + " de " + products.length + "...";
                        if (product.imageFile) product.image = await Utils.readImageAsJpeg(product.imageFile);
                    }
                    doc.addPage();
                    drawProductPage(doc, pageProducts, business, firstIndex, products.length, phone, theme);
                    pageProducts.forEach(function (product) {
                        product.image = null;
                        product.imageFile = null;
                    });
                }
                doc.addPage();
                drawClosingPage(doc, business, logoData, products, theme);

                const filename = business.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                    .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "catalogo";
                statusMessage.textContent = "Preparando la descarga...";
                doc.save(filename + "-catalogo.pdf");
            }

            function setupModal(modalId, openerId, closeButtonId) {
                const modal = document.getElementById(modalId);
                const content = modal.querySelector(".modal-contenido");
                let previousFocus = null;

                function open() {
                    previousFocus = document.activeElement;
                    modal.classList.add("activo");
                    modal.setAttribute("aria-hidden", "false");
                    content.focus();
                }

                function close() {
                    modal.classList.remove("activo");
                    modal.setAttribute("aria-hidden", "true");
                    if (previousFocus) previousFocus.focus();
                }

                document.getElementById(openerId).addEventListener("click", function (event) {
                    if (event.currentTarget.tagName === "A") event.preventDefault();
                    open();
                });
                document.getElementById(closeButtonId).addEventListener("click", close);
                modal.addEventListener("click", function (event) {
                    if (event.target === modal) close();
                });
                return { modal: modal, open: open, close: close };
            }

            function hideCookieBanner() {
                cookieBanner.classList.remove("visible");
                cookieBanner.setAttribute("aria-hidden", "true");
            }

            function showCookieBanner() {
                cookieBanner.classList.add("visible");
                cookieBanner.setAttribute("aria-hidden", "false");
                document.getElementById("rechazar-cookies").focus();
            }

            function getConsentDecision() {
                try {
                    const consent = JSON.parse(window.localStorage.getItem(CONSENT_KEY));
                    return consent && (consent.decision === "denied" ||
                        (consent.decision === "granted" &&
                            (consent.scope === "minimum" || consent.scope === "all")))
                        ? consent.decision
                        : null;
                } catch (error) {
                    console.warn("No se pudo leer el consentimiento de cookies:", error);
                    cookieStatus.textContent = "No se pudo leer tu preferencia de cookies; el seguimiento queda desactivado.";
                    cookieStatus.classList.add("error");
                    return null;
                }
            }

            function saveConsentDecision(decision, scope) {
                try {
                    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({
                        decision: decision,
                        scope: scope,
                        timestamp: Date.now()
                    }));
                    return true;
                } catch (error) {
                    console.error("No se pudo guardar la preferencia de cookies:", error);
                    cookieStatus.textContent = "No se pudo guardar tu preferencia. Google Analytics y Google Ads permanecerán desactivados.";
                    cookieStatus.classList.add("error");
                    return false;
                }
            }

            function updateGoogleConsent(decision) {
                if (!window.gtag) return;
                const value = decision === "granted" ? "granted" : "denied";
                window.gtag("consent", "update", {
                    analytics_storage: value,
                    ad_storage: value,
                    ad_user_data: value,
                    ad_personalization: value
                });
            }

            function loadGoogleTagManager() {
                if (document.getElementById("gtm-script")) {
                    updateGoogleConsent("granted");
                    return;
                }

                window.dataLayer = window.dataLayer || [];
                window.gtag = function () {
                    window.dataLayer.push(arguments);
                };
                window.gtag("consent", "default", {
                    analytics_storage: "denied",
                    ad_storage: "denied",
                    ad_user_data: "denied",
                    ad_personalization: "denied",
                    functionality_storage: "granted",
                    security_storage: "granted"
                });
                window.gtag("js", new Date());
                updateGoogleConsent("granted");

                const script = document.createElement("script");
                script.id = "gtm-script";
                script.async = true;
                script.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
                script.onerror = function () {
                    console.error("No se pudo cargar Google Tag Manager.");
                    cookieStatus.textContent = "No se pudieron cargar las etiquetas de Google. Puedes intentarlo de nuevo más tarde.";
                    cookieStatus.classList.add("error");
                    showCookieBanner();
                };
                document.head.appendChild(script);
            }

            async function startNewCatalog() {
                const confirmButton = document.getElementById("confirmar-nuevo-catalogo");
                confirmButton.disabled = true;
                window.clearTimeout(draftSaveTimer);

                const errors = [];
                try {
                    window.localStorage.removeItem(DRAFT_KEY);
                    draftDirty = false;
                } catch (error) {
                    console.error("No se pudo borrar el borrador local:", error);
                    errors.push("No se pudo borrar el borrador del almacenamiento del navegador.");
                }
                if (Utils.hasImageDatabase()) {
                    try {
                        await Utils.queueImageStorage(Utils.clearStoredImages);
                        imageStorageIssues.clear();
                    } catch (error) {
                        console.error("No se pudieron borrar todas las imágenes guardadas:", error);
                        errors.push("No se pudieron borrar todas las imágenes guardadas.");
                    }
                }

                revokeImageUrl(logoInput);
                productList.querySelectorAll(".producto-foto").forEach(revokeImageUrl);
                logoPreview.removeAttribute("src");
                logoPreview.classList.remove("visible");
                form.reset();
                productList.replaceChildren();
                nextProductCode = 1;
                makeProductCard();
                clearStatus();
                newCatalogModal.close();
                confirmButton.disabled = false;
                setDraftStatus(errors.length
                    ? "El formulario se reinició, pero hubo un problema al borrar datos: " + errors.join(" ")
                    : "Catálogo nuevo listo. Los datos anteriores de este catálogo se borraron de este dispositivo.",
                    errors.length > 0);
            }

            const cookiePolicyModal = setupModal("modal-cookies", "abrir-modal-cookies", "cerrar-modal-cookies");
            const newCatalogModal = setupModal(
                "modal-nuevo-catalogo",
                "abrir-modal-nuevo-catalogo",
                "cancelar-nuevo-catalogo"
            );
            document.getElementById("ver-politica-cookies").addEventListener("click", function (event) {
                event.preventDefault();
                hideCookieBanner();
                cookiePolicyModal.open();
            });
            document.getElementById("abrir-preferencias-cookies").addEventListener("click", function (event) {
                event.preventDefault();
                cookieStatus.textContent = "";
                cookieStatus.classList.remove("error");
                showCookieBanner();
            });
            document.getElementById("confirmar-nuevo-catalogo").addEventListener("click", startNewCatalog);
            document.getElementById("aceptar-minimo-cookies").addEventListener("click", function () {
                if (!saveConsentDecision("granted", "minimum")) return;
                cookieStatus.textContent = "";
                cookieStatus.classList.remove("error");
                hideCookieBanner();
                loadGoogleTagManager();
            });
            document.getElementById("aceptar-cookies").addEventListener("click", function () {
                if (!saveConsentDecision("granted", "all")) return;
                cookieStatus.textContent = "";
                cookieStatus.classList.remove("error");
                hideCookieBanner();
                loadGoogleTagManager();
            });
            document.getElementById("rechazar-cookies").addEventListener("click", function () {
                if (!saveConsentDecision("denied")) return;
                updateGoogleConsent("denied");
                cookieStatus.textContent = "";
                cookieStatus.classList.remove("error");
                hideCookieBanner();
            });
            document.getElementById("abrir-modal-cookies").addEventListener("click", function (event) {
                event.preventDefault();
                cookiePolicyModal.open();
            });

            document.addEventListener("keydown", function (event) {
                if (event.key !== "Escape") return;
                if (cookiePolicyModal.modal.classList.contains("activo")) cookiePolicyModal.close();
                if (newCatalogModal.modal.classList.contains("activo")) newCatalogModal.close();
            });

            form.addEventListener("submit", async function (event) {
                event.preventDefault();
                clearStatus();
                statusMessage.textContent = "Preparando tu catálogo PDF...";
                createButton.disabled = true;
                createButton.setAttribute("aria-busy", "true");
                try {
                    await buildCatalog();
                    statusMessage.textContent = "";
                    if (form.checkValidity()) setResult("¡Listo! Tu catálogo PDF se descargó con los enlaces de contacto configurados para cada producto.", false);
                } catch (error) {
                    console.error("No se pudo crear el catálogo PDF:", error);
                    statusMessage.textContent = "";
                    setResult(error.message || "No se pudo crear el PDF. Verifica las imágenes e inténtalo de nuevo.", true);
                } finally {
                    createButton.disabled = false;
                    createButton.removeAttribute("aria-busy");
                }
            });

            window.addEventListener("beforeunload", function () {
                window.clearTimeout(draftSaveTimer);
                saveDraft();
                imageUrls.forEach(function (url) {
                    URL.revokeObjectURL(url);
                });
            });

            window.addEventListener("pagehide", function () {
                window.clearTimeout(draftSaveTimer);
                saveDraft();
            });

            document.getElementById("aceptar-cookies").setAttribute("aria-label", "Aceptar cookies analíticas y de publicidad");

            const savedConsent = getConsentDecision();
            if (savedConsent === "granted") {
                loadGoogleTagManager();
            } else if (savedConsent === null) {
                window.setTimeout(showCookieBanner, 300);
            }

            restoreDraft().catch(function (error) {
                console.error("No se pudo restaurar el borrador local:", error);
                if (!productList.children.length) makeProductCard();
                setDraftStatus("No se pudo restaurar el borrador. Inicia un catálogo nuevo para limpiar los datos locales.", true);
            });
        }());
