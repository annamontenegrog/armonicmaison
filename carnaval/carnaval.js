(function () {
    "use strict";

    var CAMISETAS = window.CAMISETAS || [];
    var WHATSAPP = window.WHATSAPP || "";
    var tactil = window.matchMedia("(pointer: coarse)").matches;
    var DOBLE = tactil ? "Doble toque" : "Doble clic";
    var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var GANCHO = '<svg class="percha__gancho" viewBox="0 0 100 46" aria-hidden="true">' +
        '<path d="M50 30 C50 22 58 20 58 12 C58 6 54 2 50 2 C46 2 43 5 43 9" fill="none" stroke="#B9B2A4" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M50 30 L6 44 L94 44 Z" fill="none" stroke="#8D877B" stroke-width="4" stroke-linejoin="round"/></svg>';

    function siluetaPronto(color) {
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
            '<path d="M64 20 L84 12 Q100 30 116 12 L136 20 L180 46 L164 86 L146 78 L146 190 L54 190 L54 78 L36 86 L20 46 Z" fill="' + color + '"/>' +
            '<path d="M84 12 Q100 30 116 12" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="4"/>' +
            '<text x="100" y="124" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="56" fill="rgba(255,255,255,.9)">?</text>' +
            '<text x="100" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="14" letter-spacing="3" fill="rgba(255,255,255,.85)">PRONTO</text></svg>';
        return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    }

    function aviso(texto) {
        var el = document.getElementById("aviso");
        el.textContent = texto;
        el.classList.add("is-visible");
        clearTimeout(aviso._t);
        aviso._t = setTimeout(function () { el.classList.remove("is-visible"); }, 2200);
    }

    /* ---------------- Perchero giratorio ---------------- */
    var escena = document.getElementById("escena");
    var aro = document.getElementById("aro");
    var N = CAMISETAS.length;
    var paso = 360 / N;
    var angulo = 0, velocidad = 0, ultimoToque = 0;
    var radio = 0;
    var perchas = [];
    var balanceo = 0, velBalanceo = 0, encima = false;

    function construirPerchero() {
        var carta = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--carta")) || 200;
        radio = Math.max((carta * 0.82) / Math.tan(Math.PI / N), carta * 0.9);
        aro.innerHTML = "";
        perchas = [];

        var barra = document.createElement("div");
        barra.className = "perchero__barra";
        barra.style.width = barra.style.height = (radio * 2) + "px";
        barra.style.left = barra.style.top = (-radio) + "px";
        barra.style.transform = "rotateX(90deg)";
        aro.appendChild(barra);

        CAMISETAS.forEach(function (c, i) {
            var percha = document.createElement("div");
            percha.className = "percha" + (c.pronto ? " percha--pronto" : "");
            perchas.push(percha);

            ["frente", "atras"].forEach(function (lado) {
                var cara = document.createElement("button");
                cara.type = "button";
                cara.className = "percha__cara percha__cara--" + lado;
                cara.dataset.indice = i;
                if (lado === "atras") cara.tabIndex = -1;
                var src = c.pronto ? siluetaPronto(c.color) : (lado === "frente" ? c.frente : c.espalda);
                cara.setAttribute("aria-label", c.pronto ? "Diseño próximamente" : "Ver camiseta " + c.nombre);
                cara.innerHTML = GANCHO +
                    '<img class="percha__img" src="' + src + '" alt="" draggable="false">' +
                    '<span class="percha__nombre">' + (c.pronto ? "Próximamente" : c.nombre) +
                    '<small>' + (c.pronto ? "Carnaval drop" : (c.pre || "Carnaval drop")) + '</small></span>';
                percha.appendChild(cara);
            });
            aro.appendChild(percha);
        });
        pintar();
    }

    function pintar() {
        aro.style.transform = "translateZ(" + (-radio) + "px) rotateX(-9deg) rotateY(" + angulo + "deg)";
        perchas.forEach(function (p, i) {
            // profundidad: +1 = de frente al foco, 0 = de lado, -1 = atrás
            var d = Math.cos((i * paso + angulo) * Math.PI / 180);
            var brillo = d >= 0 ? 0.7 + 0.3 * d : 0.7 + 0.32 * d;
            var opacidad = d >= 0 ? 1 : 1 + 0.45 * d;
            var desenfoque = d >= 0 ? 0 : -d * 1.8;
            p.style.setProperty("--brillo", brillo.toFixed(3));
            p.style.setProperty("--opacidad", opacidad.toFixed(3));
            p.style.setProperty("--desenfoque", desenfoque.toFixed(2) + "px");
            p.style.zIndex = Math.round((d + 1) * 100);
            p.style.transform = "rotateY(" + (i * paso) + "deg) translateZ(" + radio + "px) rotateZ(" + balanceo.toFixed(2) + "deg)";
        });
    }

    function bucle(t) {
        var quieto = !arrastre.activo && Math.abs(velocidad) < 0.02;
        if (arrastre.activo) {
            // nada: el arrastre ya mueve el ángulo
        } else if (Math.abs(velocidad) >= 0.02) {
            angulo += velocidad;
            velocidad *= 0.95;
        } else if (!reducido && !encima && t - ultimoToque > 2500 && !vistaAbierta) {
            angulo -= 0.12;
        }
        if (arrastre.activo) velocidad *= 0.85;
        // balanceo: las camisetas se inclinan por la inercia, como tela colgada con peso
        if (!reducido) {
            var objetivo = Math.max(-9, Math.min(9, -velocidad * 2.2));
            velBalanceo += (objetivo - balanceo) * 0.07;
            velBalanceo *= 0.86;
            balanceo += velBalanceo;
        }
        if (!quieto || arrastre.activo || !reducido) pintar();
        requestAnimationFrame(bucle);
    }

    var arrastre = { activo: false, x: 0, inicioX: 0, movido: false, id: null };
    escena.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") encima = true; });
    escena.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { encima = false; ultimoToque = performance.now() - 1500; } });
    escena.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" && !arrastre.activo) encima = true; });
    escena.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        arrastre = { activo: true, x: e.clientX, inicioX: e.clientX, movido: false, id: e.pointerId };
        velocidad = 0; ultimoToque = performance.now();
    });
    window.addEventListener("pointermove", function (e) {
        if (!arrastre.activo || e.pointerId !== arrastre.id) return;
        var dx = e.clientX - arrastre.x;
        if (!arrastre.movido && Math.abs(e.clientX - arrastre.inicioX) > 6) {
            arrastre.movido = true;
            escena.classList.add("arrastrando");
            try { escena.setPointerCapture(e.pointerId); } catch (err) {}
        }
        if (arrastre.movido) {
            angulo += dx * 0.28;
            velocidad = dx * 0.28;
            pintar();
        }
        arrastre.x = e.clientX;
        ultimoToque = performance.now();
    });
    function soltar(e) {
        if (!arrastre.activo || (e && e.pointerId !== arrastre.id)) return;
        arrastre.activo = false;
        escena.classList.remove("arrastrando");
        ultimoToque = performance.now();
    }
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);

    aro.addEventListener("click", function (e) {
        var cara = e.target.closest(".percha__cara");
        if (!cara) return;
        var c = CAMISETAS[+cara.dataset.indice];
        if (c.pronto) { aviso("Este diseño se revela muy pronto 👀"); return; }
        abrir(c, cara.classList.contains("percha__cara--atras") ? "espalda" : "frente", cara);
    });
    aro.addEventListener("focusin", function (e) {
        var cara = e.target.closest(".percha__cara");
        if (!cara) return;
        var i = +cara.dataset.indice;
        var objetivo = -i * paso;
        angulo = objetivo + Math.round((angulo - objetivo) / 360) * 360;
        velocidad = 0; ultimoToque = performance.now(); pintar();
    });

    /* ---------------- Visor de la camiseta ---------------- */
    var vista = document.getElementById("vista");
    var marco = document.getElementById("visorMarco");
    var capaZoom = document.getElementById("visorZoom");
    var giro = document.getElementById("visorGiro");
    var vistaAbierta = false, origenFoco = null, actual = null, tallaElegida = "";

    var rot = 0, rotX = 0, velRot = 0, objetivoRot = null;
    var zoom = 1, tx = 0, ty = 0;
    var gesto = { activo: false, x: 0, y: 0, ix: 0, iy: 0, movido: false };
    var ultimoTap = { t: 0, x: 0, y: 0 };

    function pintarVisor() {
        giro.style.transform = "rotateX(" + rotX + "deg) rotateY(" + rot + "deg)";
        capaZoom.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + zoom + ")";
        var deFrente = Math.cos(rot * Math.PI / 180) >= 0;
        document.querySelectorAll("[data-lado]").forEach(function (b) {
            b.classList.toggle("is-activo", (b.dataset.lado === "frente") === deFrente);
        });
    }

    function animarVisor() {
        if (vistaAbierta) {
            if (!gesto.activo) {
                if (Math.abs(velRot) > 0.05) {
                    rot += velRot; velRot *= 0.93;
                } else if (objetivoRot === null) {
                    objetivoRot = Math.round(rot / 180) * 180; // se acomoda de frente o de espalda
                }
                if (objetivoRot !== null && Math.abs(velRot) <= 0.05) {
                    rot += (objetivoRot - rot) * 0.12;
                    if (Math.abs(objetivoRot - rot) < 0.05) rot = objetivoRot;
                }
                rotX *= 0.88;
            }
            pintarVisor();
        }
        requestAnimationFrame(animarVisor);
    }

    function irA(lado) {
        var base = lado === "frente" ? 0 : 180;
        objetivoRot = base + Math.round((rot - base) / 360) * 360;
        velRot = 0;
        if (zoom !== 1) quitarZoom();
    }

    function ponerZoom(cx, cy) {
        var w = marco.clientWidth, h = marco.clientHeight;
        zoom = 2.4;
        tx = limitar(cx * (1 - zoom), w * (1 - zoom), 0);
        ty = limitar(cy * (1 - zoom), h * (1 - zoom), 0);
        marco.classList.add("con-zoom");
        document.getElementById("visorAyuda").textContent = "Arrastra para mover · " + DOBLE + " para alejar";
        document.getElementById("btnZoom").innerHTML = '<i class="fas fa-search-minus" aria-hidden="true"></i>';
    }
    function quitarZoom() {
        zoom = 1; tx = 0; ty = 0;
        marco.classList.remove("con-zoom");
        document.getElementById("visorAyuda").textContent = "Arrastra para girar · " + DOBLE + " para hacer zoom";
        document.getElementById("btnZoom").innerHTML = '<i class="fas fa-search-plus" aria-hidden="true"></i>';
    }
    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }

    capaZoom.style.transformOrigin = "0 0";
    capaZoom.style.transformStyle = "preserve-3d";

    marco.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        gesto = { activo: true, x: e.clientX, y: e.clientY, ix: e.clientX, iy: e.clientY, movido: false };
        velRot = 0; objetivoRot = null;
        marco.setPointerCapture(e.pointerId);
        marco.classList.add("arrastrando");
        capaZoom.classList.add("sin-transicion");
    });
    marco.addEventListener("pointermove", function (e) {
        if (!gesto.activo) return;
        var dx = e.clientX - gesto.x, dy = e.clientY - gesto.y;
        if (Math.hypot(e.clientX - gesto.ix, e.clientY - gesto.iy) > 5) gesto.movido = true;
        if (zoom > 1) {
            tx = limitar(tx + dx, marco.clientWidth * (1 - zoom), 0);
            ty = limitar(ty + dy, marco.clientHeight * (1 - zoom), 0);
        } else {
            rot += dx * 0.5; velRot = dx * 0.5;
            rotX = limitar(rotX - dy * 0.15, -12, 12);
        }
        gesto.x = e.clientX; gesto.y = e.clientY;
        pintarVisor();
    });
    function finGesto(e) {
        if (!gesto.activo) return;
        gesto.activo = false;
        marco.classList.remove("arrastrando");
        capaZoom.classList.remove("sin-transicion");
        if (zoom > 1) velRot = 0;
        if (!gesto.movido) {
            var ahora = performance.now();
            if (ahora - ultimoTap.t < 320 && Math.hypot(e.clientX - ultimoTap.x, e.clientY - ultimoTap.y) < 30) {
                var r = marco.getBoundingClientRect();
                if (zoom > 1) quitarZoom(); else ponerZoom(e.clientX - r.left, e.clientY - r.top);
                ultimoTap.t = 0;
            } else {
                ultimoTap = { t: ahora, x: e.clientX, y: e.clientY };
            }
        }
    }
    marco.addEventListener("pointerup", finGesto);
    marco.addEventListener("pointercancel", finGesto);
    marco.addEventListener("dblclick", function (e) { e.preventDefault(); });

    document.querySelectorAll("[data-lado]").forEach(function (b) {
        b.addEventListener("click", function () { irA(b.dataset.lado); });
    });
    document.getElementById("btnZoom").addEventListener("click", function () {
        if (zoom > 1) quitarZoom(); else ponerZoom(marco.clientWidth / 2, marco.clientHeight / 2);
    });

    function pintarModelo(c) {
        var medio = document.getElementById("modeloMedio");
        if (c.video && /\.gif($|\?)/i.test(c.video)) {
            medio.innerHTML = '<img src="' + c.video + '" alt="Modelo con la camiseta ' + c.nombre + '">';
        } else if (c.video) {
            medio.innerHTML = '<video src="' + c.video + '" autoplay muted loop playsinline preload="metadata" poster="' + c.frente + '"></video>';
        } else {
            medio.innerHTML = '<div class="modelo__pendiente"><img src="' + c.frente + '" alt=""><span><i class="fas fa-video" aria-hidden="true"></i>Video del modelo (3–5 s)<br>muy pronto</span></div>';
        }
    }

    function pintarTallas(c) {
        var cont = document.getElementById("tallas");
        cont.innerHTML = "";
        tallaElegida = "";
        (c.tallas || []).forEach(function (t) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "talla"; b.textContent = t;
            b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
            b.addEventListener("click", function () {
                tallaElegida = t;
                cont.querySelectorAll(".talla").forEach(function (o) { o.setAttribute("aria-checked", o === b ? "true" : "false"); });
                actualizarPedido();
            });
            cont.appendChild(b);
        });
        actualizarPedido();
    }

    function actualizarPedido() {
        var a = document.getElementById("pedir");
        var txt = document.getElementById("pedirTexto");
        if (!tallaElegida) {
            a.classList.add("is-inactivo"); a.setAttribute("aria-disabled", "true"); a.href = "#";
            txt.textContent = "Elige una talla";
            return;
        }
        var msg = "Hola Armonic Maison 👋 Quiero la camiseta " + actual.nombre + " del Carnaval Drop en talla " + tallaElegida + ".";
        a.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
        a.classList.remove("is-inactivo"); a.removeAttribute("aria-disabled");
        txt.textContent = "Pedir talla " + tallaElegida + " por WhatsApp";
    }

    function abrir(c, lado, desde) {
        actual = c; origenFoco = desde || document.activeElement;
        document.getElementById("vistaPre").textContent = (c.pre ? c.pre + " · " : "") + "Carnaval drop";
        document.getElementById("vistaNombre").textContent = c.nombre;
        document.getElementById("vistaFrase").textContent = c.frase || "";
        document.getElementById("vistaPrecio").textContent = c.precio || "Precio por confirmar";
        var fr = document.getElementById("visorFrente"), es = document.getElementById("visorEspalda");
        fr.src = c.frente; fr.alt = c.nombre + ", frente";
        es.src = c.espalda; es.alt = c.nombre + ", espalda";
        pintarModelo(c); pintarTallas(c); quitarZoom();

        // entrada: da media vuelta hasta el lado tocado
        rot = (lado === "espalda" ? 180 : 0) - 160; rotX = 0; velRot = 0;
        objetivoRot = lado === "espalda" ? 180 : 0;

        vista.hidden = false; vistaAbierta = true;
        document.body.classList.add("sin-scroll");
        if (location.hash !== "#" + c.id) history.replaceState(null, "", "#" + c.id);
        vista.querySelector(".vista__caja").scrollTop = 0;
        vista.querySelector(".vista__cerrar").focus({ preventScroll: true });
    }

    function cerrar() {
        vista.hidden = true; vistaAbierta = false;
        document.body.classList.remove("sin-scroll");
        var v = vista.querySelector("video"); if (v) v.pause();
        history.replaceState(null, "", location.pathname);
        if (origenFoco && origenFoco.focus) origenFoco.focus({ preventScroll: true });
        ultimoToque = performance.now();
    }
    vista.querySelectorAll("[data-cerrar]").forEach(function (el) { el.addEventListener("click", cerrar); });
    document.addEventListener("keydown", function (e) {
        if (!vistaAbierta) return;
        if (e.key === "Escape") cerrar();
        if (e.key === "ArrowLeft") { velRot = -6; objetivoRot = null; }
        if (e.key === "ArrowRight") { velRot = 6; objetivoRot = null; }
    });

    /* ---------------- Inicio ---------------- */
    construirPerchero();
    var anchoPrevio = window.innerWidth;
    window.addEventListener("resize", function () {
        if ((window.innerWidth > 820) !== (anchoPrevio > 820)) construirPerchero();
        anchoPrevio = window.innerWidth;
        if (zoom > 1) quitarZoom();
    });
    requestAnimationFrame(bucle);
    requestAnimationFrame(animarVisor);

    function abrirDesdeEnlace() {
        var directo = CAMISETAS.filter(function (c) { return !c.pronto && "#" + c.id === location.hash; })[0];
        if (directo && !vistaAbierta) abrir(directo, "frente");
    }
    window.addEventListener("hashchange", abrirDesdeEnlace);
    abrirDesdeEnlace();
})();
