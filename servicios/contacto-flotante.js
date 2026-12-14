(function () {
    const script = document.currentScript;
    if (!script || document.getElementById("contacto-flotante")) return;

    const whatsappMessage = script.dataset.whatsappMessage ||
        "Hola, tengo una consulta sobre los servicios de InnoCR.";
    const feedbackUrl = script.dataset.feedbackUrl || "buzon/index.html";
    const widget = document.createElement("div");
    widget.id = "contacto-flotante";
    widget.className = "contacto-flotante";
    widget.innerHTML = `
        <div class="contacto-flotante-menu" id="contacto-flotante-menu" hidden>
            <a class="contacto-flotante-opcion" href="#" data-contacto-whatsapp>
                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                <span>¿Tienes dudas? Escríbenos</span>
            </a>
            <a class="contacto-flotante-opcion" href="#">
                <i class="fa-solid fa-comment-dots" aria-hidden="true"></i>
                <span>Buzón de sugerencias</span>
            </a>
        </div>
        <button class="contacto-flotante-boton" type="button" aria-label="Abrir opciones de contacto"
            aria-controls="contacto-flotante-menu" aria-expanded="false">
            <i class="fa-solid fa-comment-dots" aria-hidden="true"></i>
        </button>
    `;

    const style = document.createElement("style");
    style.textContent = `
        .contacto-flotante {
            position: fixed;
            z-index: 1000;
            right: max(20px, env(safe-area-inset-right));
            bottom: max(20px, env(safe-area-inset-bottom));
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 12px;
            font-family: inherit;
        }
        .contacto-flotante-menu {
            display: grid;
            min-width: 250px;
            gap: 8px;
            padding: 10px;
            border: 1px solid #E2E8F0;
            border-radius: 16px;
            background: #FFFFFF;
            box-shadow: 0 12px 32px rgba(15, 23, 42, .2);
        }
        .contacto-flotante-menu[hidden] { display: none; }
        .contacto-flotante-opcion {
            display: flex;
            min-height: 48px;
            align-items: center;
            gap: 12px;
            padding: 0 13px;
            border-radius: 10px;
            color: #0F172A;
            background: #F8FAFC;
            font-size: 14px;
            font-weight: 700;
            text-decoration: none;
        }
        .contacto-flotante-opcion:hover,
        .contacto-flotante-opcion:focus-visible { background: #FFF7ED; }
        .contacto-flotante-opcion i { width: 20px; color: #1E3A8A; text-align: center; }
        .contacto-flotante-opcion:first-child i { color: #15803D; }
        .contacto-flotante-boton {
            display: grid;
            width: 58px;
            height: 58px;
            place-items: center;
            border: 0;
            border-radius: 50%;
            color: #FFFFFF;
            background: #1E3A8A;
            box-shadow: 0 6px 20px rgba(15, 23, 42, .28);
            font: inherit;
            font-size: 23px;
            cursor: pointer;
            transition: background .2s ease, transform .2s ease;
        }
        .contacto-flotante-boton:hover { background: #172554; transform: translateY(-2px); }
        .contacto-flotante-boton:focus-visible,
        .contacto-flotante-opcion:focus-visible { outline: 3px solid #F97316; outline-offset: 3px; }
        @media (max-width: 480px) {
            .contacto-flotante { right: 16px; bottom: 16px; }
            .contacto-flotante-boton { width: 54px; height: 54px; }
            .contacto-flotante-menu { min-width: min(250px, calc(100vw - 32px)); }
        }
        @media (prefers-reduced-motion: reduce) {
            .contacto-flotante-boton { transition: none; }
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(widget);

    const button = widget.querySelector(".contacto-flotante-boton");
    const menu = widget.querySelector(".contacto-flotante-menu");
    const whatsappLink = widget.querySelector("[data-contacto-whatsapp]");
    const feedbackLink = menu.querySelectorAll("a")[1];
    whatsappLink.href = "https://wa.me/50670373820?text=" + encodeURIComponent(whatsappMessage);
    whatsappLink.target = "_blank";
    whatsappLink.rel = "noopener noreferrer";
    feedbackLink.href = feedbackUrl;

    function closeMenu() {
        menu.hidden = true;
        button.setAttribute("aria-expanded", "false");
    }

    button.addEventListener("click", function () {
        const opening = menu.hidden;
        menu.hidden = !opening;
        button.setAttribute("aria-expanded", String(opening));
    });

    document.addEventListener("click", function (event) {
        if (!widget.contains(event.target)) closeMenu();
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !menu.hidden) {
            closeMenu();
            button.focus();
        }
    });

    menu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeMenu);
    });
})();
