(function () {
    const encabezados = document.querySelectorAll("[data-frases-rotativas]");

    encabezados.forEach(function (encabezado) {
        const frases = encabezado.dataset.frasesRotativas
            .split("|")
            .map(function (frase) {
                return frase.trim();
            })
            .filter(Boolean);

        let indice = frases.indexOf(encabezado.textContent.trim());

        if (frases.length < 2 || indice === -1) {
            console.error("No se pudieron cargar las frases rotativas del encabezado.", encabezado);
            return;
        }

        window.setInterval(function () {
            if (document.visibilityState === "visible") {
                indice = (indice + 1) % frases.length;
                encabezado.textContent = frases[indice];
            }
        }, 5500);
    });
})();
