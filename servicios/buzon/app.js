// app.js
// Lógica del Buzón de Sugerencias de InnoCR con modales animados.
// Depende de data.js (CONFIG_BUZON, TEXTOS_BUZON, OPCIONES_*, TELEFONO_PREFIJO).

(function () {
    "use strict";

    // ---------- Referencias al DOM ----------
    const form = document.getElementById("form-buzon");
    const estado = document.getElementById("estado-formulario");
    const botonEnviar = document.getElementById("boton-enviar");

    const selectTipo = document.getElementById("tipo");
    const selectCalificacion = document.getElementById("calificacion");
    const inputNombre = document.getElementById("nombre");
    const inputCorreo = document.getElementById("correo");
    const inputTelefono = document.getElementById("telefono");
    const inputTelefonoPrefijo = document.getElementById("telefono-prefijo");
    const textareaMensaje = document.getElementById("mensaje");

    // Modales
    const modalEspera = document.getElementById("modal-espera");
    const modalExito = document.getElementById("modal-exito");
    const modalError = document.getElementById("modal-error");
    const botonContinuar = document.getElementById("boton-continuar");
    const botonReintentar = document.getElementById("boton-reintentar");
    const botonCerrarError = document.getElementById("boton-cerrar-error");

    // ---------- Poblar selects ----------
    function poblarSelect(select, opciones) {
        if (!select || !Array.isArray(opciones) || opciones.length === 0) {
            console.warn("poblarSelect: datos inválidos", { select, opciones });
            return;
        }
        select.innerHTML = "";
        opciones.forEach(function (op) {
            const option = document.createElement("option");
            option.value = op.value;
            option.textContent = op.label;
            if (op.disabled) option.disabled = true;
            if (op.selected) option.selected = true;
            select.appendChild(option);
        });
    }

    function poblarSelects() {
        if (typeof window.OPCIONES_TIPO_COMENTARIO === "undefined") {
            console.error("OPCIONES_TIPO_COMENTARIO no está definido. Revisa data.js");
        }
        if (typeof window.OPCIONES_EXPERIENCIA === "undefined") {
            console.error("OPCIONES_EXPERIENCIA no está definido. Revisa data.js");
        }
        poblarSelect(selectTipo, window.OPCIONES_TIPO_COMENTARIO);
        poblarSelect(selectCalificacion, window.OPCIONES_EXPERIENCIA);
    }

    // ---------- Aplicar textos desde data.js ----------
    function aplicarTextos() {
        if (typeof window.TEXTOS_BUZON === "undefined") {
            console.error("TEXTOS_BUZON no está definido. Revisa data.js");
            return;
        }
        const t = window.TEXTOS_BUZON;
        const m = t.modales || {};

        const set = function (id, text) {
            const el = document.getElementById(id);
            if (el && typeof text === "string") el.textContent = text;
        };

        set("titulo-buzon", t.titulo);
        set("subtitulo-buzon", t.subtitulo);
        set("marca-prefijo", t.marca && t.marca.prefijo);
        set("marca-principal", t.marca && t.marca.principal);
        set("marca-acento", t.marca && t.marca.acento);
        set("privacidad", t.privacidad);
        set("ayuda-comentario", t.ayudaComentario);
        set("boton-enviar", t.botonEnviar);

        const marca = document.getElementById("marca");
        if (marca && t.marcaHref) marca.setAttribute("href", t.marcaHref);

        const volver = document.getElementById("volver");
        if (volver && t.volver) {
            volver.textContent = t.volver.texto;
            volver.setAttribute("href", t.volver.href);
        }

        if (t.placeholders) {
            if (inputNombre) inputNombre.placeholder = t.placeholders.nombre;
            if (inputCorreo) inputCorreo.placeholder = t.placeholders.correo;
            if (inputTelefono) inputTelefono.placeholder = t.placeholders.telefono;
            if (textareaMensaje) textareaMensaje.placeholder = t.placeholders.mensaje;
        }

        if (m.espera) {
            set("modal-espera-titulo", m.espera.titulo);
            set("modal-espera-texto", m.espera.texto);
        }
        if (m.exito) {
            set("modal-exito-titulo", m.exito.titulo);
            set("modal-exito-texto", m.exito.texto);
            set("boton-continuar", m.exito.boton);
        }
        if (m.error) {
            set("modal-error-titulo", m.error.titulo);
            set("modal-error-texto", m.error.texto);
            set("boton-reintentar", m.error.botonReintentar);
            set("boton-cerrar-error", m.error.botonCerrar);
        }
    }

    // ---------- Modales ----------
    function abrirModal(modal) {
        if (!modal) return;
        modal.hidden = false;
        void modal.offsetWidth; // forzar reflow para la transición
        modal.classList.add("visible");
    }

    function cerrarModal(modal) {
        if (!modal) return;
        modal.classList.remove("visible");
        setTimeout(function () {
            modal.hidden = true;
        }, 250);
    }

    // ---------- Estado ----------
    function mostrarEstado(mensaje, tipo) {
        if (!estado) return;
        estado.textContent = mensaje || "";
        estado.classList.remove("error", "enviando");
        if (tipo === "error") estado.classList.add("error");
        if (tipo === "enviando") estado.classList.add("enviando");
    }

    function bloquearBoton(bloquear) {
        if (!botonEnviar) return;
        botonEnviar.disabled = bloquear;
        botonEnviar.setAttribute("aria-busy", bloquear ? "true" : "false");
    }

    // ---------- Teléfono: máscara y prefijo editable ----------
    function configurarTelefono() {
        // Máscara del número local: solo dígitos, formato 8888-8888
        if (inputTelefono) {
            inputTelefono.addEventListener("input", function () {
                let v = inputTelefono.value.replace(/\D/g, "").slice(0, 8);
                if (v.length > 4) {
                    v = v.slice(0, 4) + "-" + v.slice(4);
                }
                inputTelefono.value = v;
            });
        }

        // Prefijo: solo dígitos, máximo 4; si queda vacío, restaura 506 al salir
        if (inputTelefonoPrefijo) {
            inputTelefonoPrefijo.addEventListener("input", function () {
                inputTelefonoPrefijo.value = inputTelefonoPrefijo.value
                    .replace(/\D/g, "")
                    .slice(0, 4);
            });
            inputTelefonoPrefijo.addEventListener("blur", function () {
                if (!inputTelefonoPrefijo.value.trim()) {
                    inputTelefonoPrefijo.value = "506";
                }
            });
        }
    }

    // ---------- Construir payload ----------
    function construirPayload() {
        // Prefijo: solo dígitos, por defecto 506
        const prefijoRaw = inputTelefonoPrefijo
            ? inputTelefonoPrefijo.value.replace(/\D/g, "")
            : "";
        const prefijo = prefijoRaw || "506";

        // Teléfono local: solo dígitos
        const telLocal = inputTelefono
            ? inputTelefono.value.replace(/\D/g, "")
            : "";

        const telefonoCompleto = telLocal ? "+" + prefijo + telLocal : "";

        return {
            tipo_comentario: selectTipo ? selectTipo.value.trim() : "",
            comentario: textareaMensaje ? textareaMensaje.value.trim() : "",
            experiencia: selectCalificacion ? selectCalificacion.value.trim() : "",
            nombre: inputNombre ? inputNombre.value.trim() : "",
            correo: inputCorreo ? inputCorreo.value.trim() : "",
            telefono: telefonoCompleto,
        };
    }

    // ---------- Envío al Web App ----------
    async function enviarAlWebApp(payload) {
        const url = window.CONFIG_BUZON.WEB_APP_URL;

        if (!url || url.indexOf("TU_DEPLOYMENT_ID") !== -1) {
            throw new Error("WEB_APP_URL no configurada");
        }

        const controlador = new AbortController();
        const timeoutId = setTimeout(function () {
            controlador.abort();
        }, window.CONFIG_BUZON.TIMEOUT_MS);

        try {
            const respuesta = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payload),
                redirect: "follow",
                signal: controlador.signal,
            });

            clearTimeout(timeoutId);

            if (!respuesta.ok) {
                throw new Error("HTTP " + respuesta.status);
            }

            const texto = await respuesta.text();
            let data = null;
            try {
                data = JSON.parse(texto);
            } catch (e) {
                return { success: true, raw: texto };
            }

            if (data && data.success === false) {
                throw new Error(data.message || "El servidor rechazó la petición");
            }

            return data || { success: true };
        } catch (error) {
            clearTimeout(timeoutId);
            throw error;
        }
    }

    // ---------- Respaldo mailto ----------
    function abrirCorreoRespaldo(payload) {
        const texto = [
            "Hola, quiero compartir una opinión para InnoCR.",
            "",
            "Tipo: " + (payload.tipo_comentario || "No indicado"),
            "Experiencia: " + (payload.experiencia || "No indicado"),
            "Nombre: " + (payload.nombre || "No indicado"),
            "Correo: " + (payload.correo || "No indicado"),
            "Teléfono: " + (payload.telefono || "No indicado"),
            "",
            "Comentario:",
            payload.comentario,
        ].join("\n");

        const asunto = encodeURIComponent(window.CONFIG_BUZON.ASUNTO_CORREO);
        const cuerpo = encodeURIComponent(texto);

        window.location.href =
            "mailto:" +
            window.CONFIG_BUZON.CORREO_RESPALDO +
            "?subject=" + asunto +
            "&body=" + cuerpo;
    }

    // ---------- Manejo del submit ----------
    async function manejarSubmit(event) {
        event.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const payload = construirPayload();

        if (!payload.comentario || payload.comentario.length < 10) {
            mostrarEstado("El comentario debe tener al menos 10 caracteres.", "error");
            if (textareaMensaje) textareaMensaje.focus();
            return;
        }

        abrirModal(modalEspera);
        bloquearBoton(true);
        mostrarEstado("");

        try {
            await enviarAlWebApp(payload);

            cerrarModal(modalEspera);
            abrirModal(modalExito);

            form.reset();
            if (selectTipo) selectTipo.selectedIndex = 0;
            if (selectCalificacion) selectCalificacion.selectedIndex = 0;
            if (inputTelefonoPrefijo) inputTelefonoPrefijo.value = "506";
        } catch (error) {
            console.error("Error al enviar al Web App:", error);
            cerrarModal(modalEspera);
            abrirModal(modalError);
        } finally {
            bloquearBoton(false);
        }
    }

    // ---------- Modales: botones ----------
    function configurarModales() {
        if (botonContinuar) {
            botonContinuar.addEventListener("click", function () {
                const destino =
                    (window.TEXTOS_BUZON.modales &&
                        window.TEXTOS_BUZON.modales.exito &&
                        window.TEXTOS_BUZON.modales.exito.redirigirA) ||
                    "/servicios/index.html";
                window.location.href = destino;
            });
        }

        if (botonReintentar) {
            botonReintentar.addEventListener("click", function () {
                cerrarModal(modalError);
                if (typeof form.requestSubmit === "function") {
                    form.requestSubmit();
                } else {
                    manejarSubmit(new Event("submit", { cancelable: true }));
                }
            });
        }

        if (botonCerrarError) {
            botonCerrarError.addEventListener("click", function () {
                cerrarModal(modalError);
            });
        }

        document.addEventListener("keydown", function (ev) {
            if (ev.key === "Escape" && modalError && !modalError.hidden) {
                cerrarModal(modalError);
            }
        });
    }

    // ---------- Init ----------
    function iniciar() {
        aplicarTextos();
        poblarSelects();
        configurarTelefono();
        configurarModales();

        // Asegurar valor por defecto del prefijo al cargar
        if (inputTelefonoPrefijo && !inputTelefonoPrefijo.value.trim()) {
            inputTelefonoPrefijo.value =
                (typeof window.TELEFONO_PREFIJO !== "undefined" && window.TELEFONO_PREFIJO) || "506";
        }

        if (form) form.addEventListener("submit", manejarSubmit);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciar);
    } else {
        iniciar();
    }
})();