// data.js
// Configuración central del Buzón de Sugerencias de InnoCR.

(function () {
    "use strict";

    window.CONFIG_BUZON = {
        WEB_APP_URL: "https://script.google.com/macros/s/AKfycbxUYDX5lxSHfMlSSYzdUQWuvbtfzEf2Hbj7_QtNxPNU2lEEI8oIr9-AkD4xct8vGg-usw/exec",
        CORREO_RESPALDO: "info@innocr.com",
        ASUNTO_CORREO: "Buzón de sugerencias InnoCR",
        TIMEOUT_MS: 15000,
    };

    window.TEXTOS_BUZON = {
        titulo: "Cuéntanos tus sugerencias",
        subtitulo:
            "Tu opinión nos ayuda a mejorar nuestros servicios y crear nuevas soluciones.",
        marca: { prefijo: "Buzón", principal: "Inno", acento: "CR" },
        volver: { texto: "← Atrás", href: "/servicios/index.html" },
        marcaHref: "/servicios/index.html",
        privacidad:
            "Tus datos se usan únicamente para atender tu comentario. No publicamos ni compartimos la información.",
        botonEnviar: "Enviar sugerencia",
        ayudaComentario: "Máximo 1 500 caracteres.",
        placeholders: {
            nombre: "Tu nombre",
            correo: "tu@correo.com",
            mensaje: "Cuéntanos tu experiencia o comparte tu sugerencia...",
        },
        estados: {
            enviando: "Enviando tu sugerencia...",
            exito: "✅ ¡Gracias! Tu sugerencia fue enviada correctamente.",
            error: "⚠️ No se pudo enviar. Se abrirá tu correo como respaldo.",
            errorRed: "⚠️ Problema de conexión. Se abrirá tu correo como respaldo.",
            abriendoCorreo: "Abriendo tu aplicación de correo...",
        },
        modales: {
            espera: {
                titulo: "Enviando tu sugerencia…",
                texto: "Esto solo tomará un momento.",
            },
            exito: {
                titulo: "¡Gracias por tu sugerencia!",
                texto:
                    "Tu opinión es muy valiosa para nosotros. La revisaremos con atención.",
                boton: "Continuar",
                redirigirA: "/servicios/index.html",
            },
            error: {
                titulo: "No se pudo enviar",
                texto:
                    "Ocurrió un problema al enviar tu sugerencia. Inténtalo de nuevo.",
                botonReintentar: "Reintentar",
                botonCerrar: "Cerrar",
            },
        },
        placeholders: {
            nombre: "Tu nombre",
            correo: "tu@correo.com",
            telefono: "8888-8888",
            mensaje: "Cuéntanos tu experiencia o comparte tu sugerencia...",
        },
    };

    window.TELEFONO_PREFIJO = "506";

    window.OPCIONES_TIPO_COMENTARIO = [
        { value: "", label: "Selecciona una opción", disabled: true, selected: true },
        { value: "Sugerencia", label: "Sugerencia" },
        { value: "Comentario positivo", label: "Comentario positivo" },
        { value: "Problema o dificultad", label: "Problema o dificultad" },
        { value: "Nuevo servicio", label: "Propuesta de nuevo servicio" },
        { value: "Otro", label: "Otro" },
    ];

    window.OPCIONES_EXPERIENCIA = [
        { value: "", label: "Selecciona una valoración", disabled: true, selected: true },
        { value: "1 - Necesita mejorar", label: "1 - Necesita mejorar" },
        { value: "2 - Regular", label: "2 - Regular" },
        { value: "3 - Buena", label: "3 - Buena" },
        { value: "4 - Muy buena", label: "4 - Muy buena" },
        { value: "5 - Excelente", label: "5 - Excelente" },
    ];
})();