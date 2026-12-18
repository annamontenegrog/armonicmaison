/*
 * Carnaval Drop
 *  - Tendedero: una cuerda curva con las camisetas colgadas con pinzas. Se arrastra
 *    de lado con inercia, las camisetas se mecen y al tocar una sale volando a su vista.
 *  - Vista de la camiseta: fotos reales (frente/espalda o giro de 360°) con zoom.
 * Los diseños se editan en camisetas.js.
 */
(function () {
"use strict";

const CAMISETAS = window.CAMISETAS || [];
const WHATSAPP = window.WHATSAPP || "";
const GRAMAJES = window.GRAMAJES || [];
const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tactil = matchMedia("(pointer: coarse)").matches;
const DOBLE = tactil ? "Doble toque" : "Doble clic";
const $ = (id) => document.getElementById(id);
const COLORES = ["#E4032E", "#FFD100", "#00A651", "#0096D6", "#E5007E", "#FF7A00", "#00C2B8"];
const COLOR_DE = { azul: "#0096D6", verde: "#00A651", amarillo: "#FFD100", rojo: "#E4032E", naranja: "#FF7A00" };
const colorDe = (c, i) => c.color || COLOR_DE[(c.id || "").split("-").pop()] || COLORES[i % COLORES.length];
const estado = { vistaAbierta: false };

function aviso(texto) {
    const el = $("aviso");
    el.textContent = texto;
    el.classList.add("is-visible");
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => el.classList.remove("is-visible"), 2200);
}

const fotosDe = (c) => (c.giro && c.giro.length > 2 ? c.giro : [c.frente, c.espalda]);

/* =====================================================================
 * Decoración: banderines y confeti
 * ===================================================================== */
function pintarBanderines() {
    const svg = $("banderines");
    const W = innerWidth, H = 120;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let html = "";
    const cuerdas = W < 700 ? [{ y0: 4, caida: 18, paso: 34, tam: 22 }]
        : [{ y0: 6, caida: 34, paso: 46, tam: 30 }, { y0: -6, caida: 60, paso: 58, tam: 36 }];
    cuerdas.forEach((k, ci) => {
        const y = (x) => k.y0 + k.caida * Math.sin(Math.PI * x / W);
        let d = "M0 " + y(0);
        for (let x = 10; x <= W; x += 10) d += " L" + x + " " + y(x).toFixed(1);
        html += `<path d="${d}" fill="none" stroke="rgba(23,7,53,.45)" stroke-width="1.5"/>`;
        let j = ci * 3;
        for (let x = k.paso / 2 + ci * 20; x < W; x += k.paso, j++) {
            const yy = y(x), s = k.tam, col = COLORES[j % COLORES.length];
            html += `<path class="bandera" style="animation-delay:${(-(x % 7) / 2).toFixed(2)}s" d="M${x - s / 2} ${yy} L${x + s / 2} ${yy} L${x} ${yy + s * 1.15} Z" fill="${col}" stroke="#170735" stroke-width="2" stroke-linejoin="round"/>`;
        }
    });
    svg.innerHTML = html;
}

function lanzarConfeti() {
    if (reducido) return;
    const cont = $("confeti");
    const n = innerWidth < 700 ? 22 : 40;
    let html = "";
    for (let i = 0; i < n; i++) {
        const redondo = Math.random() < 0.35;
        html += `<i class="${redondo ? "redondo" : ""}" style="left:${(Math.random() * 100).toFixed(1)}%;background:${COLORES[i % COLORES.length]};` +
            `animation-duration:${(9 + Math.random() * 10).toFixed(1)}s;animation-delay:${(-Math.random() * 18).toFixed(1)}s;` +
            `--deriva:${Math.round(Math.random() * 160 - 80)}px"></i>`;
    }
    cont.innerHTML = html;
}

/* =====================================================================
 * Tendedero
 * ===================================================================== */
const tend = {
    items: [], off: 0, vel: 0, objetivo: null, ancho: 260, paso: 280, total: 0,
    W: 0, H: 0, arrastre: null, encima: false, arrastrado: false, ultimoT: 0, centro: -1
};

// Forma de la cuerda: cae en el centro y sube hacia los lados (como un tendedero real),
// y se curva hacia el frente: lo del centro se ve más cerca (más grande) que los lados.
const caida = () => Math.min(tend.H * 0.17, tend.W * 0.085);
function cuerdaY(x) {
    const u = (x - tend.W / 2) / (tend.W / 2);
    return tend.H * 0.12 + caida() * (1 - u * u);
}
function cuerdaPend(x) {
    const u = (x - tend.W / 2) / (tend.W / 2);
    return (-2 * u * caida()) / (tend.W / 2);
}

function pintarCuerda() {
    const svg = $("cuerda");
    const { W, H } = tend;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let d = "M-40 " + cuerdaY(-40).toFixed(1);
    for (let x = -20; x <= W + 40; x += 16) d += " L" + x + " " + cuerdaY(x).toFixed(1);
    svg.innerHTML =
        `<path d="${d}" fill="none" stroke="rgba(8,0,25,.45)" stroke-width="7" transform="translate(2 5)" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="#170735" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="#FFD100" stroke-width="4.5" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="#E4032E" stroke-width="4.5" stroke-dasharray="5 10"/>` +
        `<path d="${d}" fill="none" stroke="#00A651" stroke-width="4.5" stroke-dasharray="5 10" stroke-dashoffset="-5"/>`;
}

function crearPrenda(c, i, copia) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "prenda" + (c.pronto ? " prenda--pronto" : "");
    const col = colorDe(c, i);
    b.style.setProperty("--color", col);
    const nombre = c.pronto ? "Próximamente" : c.nombre;
    b.setAttribute("aria-label", c.pronto ? "Diseño próximamente" : "Ver camiseta " + c.nombre);
    if (copia) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
    const pinzaI = COLORES[(i * 2 + 1) % COLORES.length], pinzaD = COLORES[(i * 2 + 4) % COLORES.length];
    b.innerHTML =
        `<span class="prenda__cuerpo">` +
        `<img class="prenda__foto" src="${c.frente}" alt="" draggable="false" decoding="async">` +
        `<span class="pinza pinza--i" style="--color:${pinzaI}"></span><span class="pinza pinza--d" style="--color:${pinzaD}"></span>` +
        `<span class="prenda__tag">${nombre}</span>` +
        `</span>`;
    const item = { el: b, cuerpo: b.firstChild, foto: b.querySelector("img"), datos: c, indice: i, ang: 0, vang: 0, sobre: 0, quieto: true };
    b.addEventListener("click", (e) => {
        if (tend.arrastrado) { e.preventDefault(); return; }
        tocarPrenda(item);
    });
    b.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        item.hover = true; item.vang += (Math.random() < 0.5 ? -1 : 1) * 1.6;
    });
    b.addEventListener("pointerleave", () => { item.hover = false; });
    b.addEventListener("focus", () => { if (!copia) centrarEn(item); });
    return item;
}

function tocarPrenda(item) {
    if (item.datos.pronto) {
        item.vang += 5;
        aviso("¡Este diseño sale muy pronto!");
        return;
    }
    abrirVista(item.datos, "frente", item);
}

function armarTendedero() {
    const escena = $("tendedero"), pista = $("pista");
    tend.W = escena.clientWidth; tend.H = escena.clientHeight;
    tend.ancho = Math.round(Math.max(170, Math.min(310, tend.W < 700 ? tend.W * 0.6 : tend.W * 0.2)));
    tend.paso = Math.round(tend.ancho * (tend.W < 700 ? 1.02 : 1.06));
    pista.style.setProperty("--w", tend.ancho + "px");
    pintarCuerda();

    // repetimos la colección las veces necesarias para que la cuerda nunca se quede vacía
    const n = CAMISETAS.length;
    if (!n) return;
    let copias = 1;
    while (n * copias * tend.paso < tend.W + tend.paso * 2.5) copias++;
    if (tend.items.length !== n * copias) {
        pista.innerHTML = "";
        tend.items = [];
        for (let k = 0; k < copias; k++) CAMISETAS.forEach((c, i) => {
            const it = crearPrenda(c, i, k > 0);
            it.base = (k * n + i) * tend.paso;
            tend.items.push(it);
            pista.appendChild(it.el);
        });
    } else tend.items.forEach((it, j) => { it.base = j * tend.paso; });
    tend.total = tend.items.length * tend.paso;
    $("contadorTotal").textContent = String(n).padStart(2, "0");
    pintarTendedero(0);
}

function posicionX(it) {
    const T = tend.total;
    // centro de la primera camiseta en el centro de la pantalla cuando off = 0
    let x = ((it.base + tend.off + tend.W / 2 + T / 2) % T + T) % T - T / 2;
    return x;
}

function centrarEn(item) {
    // mueve la cuerda por el camino más corto hasta dejar esta camiseta en el centro
    const x = posicionX(item);
    tend.objetivo = tend.off + (tend.W / 2 - x);
    tend.vel = 0;
}

function pintarTendedero(dt) {
    const { W } = tend;
    const acel = tend.acel || 0;
    let mejor = null, mejorD = Infinity;
    for (const it of tend.items) {
        const x = posicionX(it);
        const u = (x - W / 2) / (W / 2);
        const fuera = Math.abs(u) > 1.35;
        if (fuera) { if (!it.oculta) { it.el.style.visibility = "hidden"; it.oculta = true; } continue; }
        if (it.oculta) { it.el.style.visibility = ""; it.oculta = false; }

        // vaivén: péndulo amortiguado empujado por la aceleración de la cuerda y una brisa suave
        if (dt > 0) {
            const brisa = reducido ? 0 : Math.sin(performance.now() / 1300 + it.indice * 1.7) * 0.35;
            const fuerza = -28 * it.ang - 3.2 * it.vang - acel * 0.0035 + brisa;
            it.vang += fuerza * dt;
            it.ang += it.vang * dt;
            it.ang = Math.max(-0.5, Math.min(0.5, it.ang));
        }
        it.sobre += ((it.hover ? 1 : 0) - it.sobre) * Math.min(1, dt * 10);

        const y = cuerdaY(x);
        const incl = Math.atan(cuerdaPend(x));
        const cerca = 1 - Math.min(1, u * u);
        const escala = (0.74 + 0.26 * cerca) * (1 + 0.06 * it.sobre);
        const giroY = u * -26 * (1 - it.sobre);
        it.el.style.transform =
            `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(900px) rotateZ(${incl.toFixed(4)}rad) rotateY(${giroY.toFixed(2)}deg) scale(${escala.toFixed(4)})`;
        it.el.style.zIndex = String(Math.round(cerca * 100) + (it.sobre > 0.5 ? 200 : 0));
        it.cuerpo.style.transform = `rotate(${it.ang.toFixed(4)}rad)`;

        const d = Math.abs(x - W / 2);
        if (d < mejorD) { mejorD = d; mejor = it; }
    }
    if (mejor && mejor !== tend.centroItem) {
        if (tend.centroItem) tend.centroItem.el.classList.remove("is-centro");
        mejor.el.classList.add("is-centro");
        tend.centroItem = mejor;
        $("contadorActual").textContent = String(mejor.indice + 1).padStart(2, "0");
    }
}

function animarTendedero() {
    const escena = $("tendedero");
    const DERIVA = reducido ? 0 : -18; // px/s cuando nadie la toca
    let antes = performance.now();
    let velPrev = 0;

    const cuadro = (ahora) => {
        const dt = Math.min(0.05, (ahora - antes) / 1000);
        antes = ahora;
        if (!estado.vistaAbierta && !document.hidden) {
            if (tend.arrastre) {
                // la velocidad la marca el dedo
            } else if (tend.objetivo !== null) {
                const falta = tend.objetivo - tend.off;
                tend.vel = falta * 7;
                if (Math.abs(falta) < 0.5) { tend.off = tend.objetivo; tend.objetivo = null; tend.vel = 0; }
            } else {
                // inercia que se apaga hasta la deriva suave
                const meta = tend.encima ? 0 : DERIVA;
                tend.vel += (meta - tend.vel) * Math.min(1, dt * 1.6);
            }
            if (!tend.arrastre) tend.off += tend.vel * dt;
            tend.acel = dt > 0 ? (tend.vel - velPrev) / dt : 0;
            tend.acel = Math.max(-6000, Math.min(6000, tend.acel));
            velPrev = tend.vel;
            pintarTendedero(dt);
        }
        requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);

    // arrastre con ratón o dedo
    escena.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        tend.arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY, ix: e.clientX, t: performance.now(), movido: false, vertical: false };
        tend.objetivo = null;
        tend.arrastrado = false;
    });
    addEventListener("pointermove", (e) => {
        const a = tend.arrastre; if (!a || a.id !== e.pointerId) return;
        const dx = e.clientX - a.x;
        if (!a.movido) {
            if (Math.abs(e.clientX - a.ix) > 6) {
                a.movido = true;
                escena.classList.add("arrastrando");
            } else if (Math.abs(e.clientY - a.y) > 10 && e.pointerType !== "mouse") { tend.arrastre = null; return; }
            else return;
        }
        const ahora = performance.now();
        const dtt = Math.max(1, ahora - a.t) / 1000;
        tend.off += dx;
        tend.vel = tend.vel * 0.6 + (dx / dtt) * 0.4;
        a.x = e.clientX; a.t = ahora;
    });
    const soltar = (e) => {
        const a = tend.arrastre; if (!a || a.id !== e.pointerId) return;
        tend.arrastre = null;
        escena.classList.remove("arrastrando");
        if (a.movido) {
            tend.arrastrado = true;
            setTimeout(() => { tend.arrastrado = false; }, 60);
            if (performance.now() - a.t > 90) tend.vel = 0; // si se detuvo antes de soltar, no hay impulso
            tend.vel = Math.max(-4000, Math.min(4000, tend.vel));
        }
    };
    addEventListener("pointerup", soltar);
    addEventListener("pointercancel", soltar);
    escena.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") tend.encima = true; });
    escena.addEventListener("pointerleave", () => { tend.encima = false; });

    // rueda / trackpad horizontal (o Shift + rueda)
    escena.addEventListener("wheel", (e) => {
        const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
        if (!dx) return;
        e.preventDefault();
        tend.objetivo = null;
        tend.off -= dx;
        tend.vel = -dx * 20;
    }, { passive: false });

    // teclado
    escena.addEventListener("keydown", (e) => {
        if (e.target !== escena) return;
        const c = tend.centroItem;
        if (!c) return;
        const j = tend.items.indexOf(c);
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const sig = tend.items[(j + (e.key === "ArrowRight" ? 1 : -1) + tend.items.length) % tend.items.length];
            centrarEn(sig);
        } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            tocarPrenda(c);
        }
    });
}

function pintarLista() {
    const ul = $("lista");
    ul.innerHTML = "";
    CAMISETAS.forEach((c, i) => {
        if (c.pronto && i > 0 && CAMISETAS.slice(0, i).some((x) => x.pronto)) return; // un solo "Próximamente"
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.style.setProperty("--color", colorDe(c, i));
        b.textContent = c.pronto ? "Más diseños pronto" : c.nombre;
        if (c.pronto) b.disabled = true;
        else b.addEventListener("click", () => {
            const it = tend.items.find((x) => x.datos === c && !x.oculta) || tend.items.find((x) => x.datos === c);
            abrirVista(c, "frente", it && !it.oculta ? it : null);
        });
        li.appendChild(b);
        ul.appendChild(li);
    });
}

/* =====================================================================
 * Vuelo: la camiseta sale de la cuerda y aterriza en su vista
 * ===================================================================== */
function cajaContenida(marco, img) {
    const r = marco.getBoundingClientRect();
    const x0 = r.left + r.width * 0.04, y0 = r.top + r.height * 0.04, w = r.width * 0.92, h = r.height * 0.92;
    const asp = (img.naturalHeight || 1) / (img.naturalWidth || 1);
    let cw = w, ch = w * asp;
    if (ch > h) { ch = h; cw = h / asp; }
    return { left: x0 + (w - cw) / 2, top: y0 + (h - ch) / 2, width: cw, height: ch };
}

function volar(img, desde, hasta, giro, duracion) {
    const clon = document.createElement("img");
    clon.src = img.currentSrc || img.src;
    clon.className = "vuela";
    Object.assign(clon.style, { left: hasta.left + "px", top: hasta.top + "px", width: hasta.width + "px", height: hasta.height + "px" });
    document.body.appendChild(clon);
    const sx = desde.width / hasta.width, sy = desde.height / hasta.height;
    const ini = `translate(${desde.left - hasta.left}px, ${desde.top - hasta.top}px) scale(${sx}, ${sy})`;
    const anim = clon.animate([
        { transform: ini + ` rotate(${giro}rad)`, filter: "drop-shadow(0 22px 18px rgba(8,0,25,.45))" },
        { transform: `translate(${(desde.left - hasta.left) * 0.45}px, ${(desde.top - hasta.top) * 0.45 - 40}px) scale(${(sx + 1) / 2 * 1.04}) rotate(${-giro * 0.5 - 0.06}rad)`, offset: 0.55 },
        { transform: "none", filter: "drop-shadow(0 30px 30px rgba(0,0,0,.35))" }
    ], { duration: duracion, easing: "cubic-bezier(.3,.7,.2,1)", fill: "forwards" });
    return anim.finished.then(() => clon, () => clon);
}

function rectDeFoto(it) {
    // tamaño de la foto en la cuerda sin contar el giro (para que el vuelo no se deforme)
    const r = it.foto.getBoundingClientRect();
    const w = it.foto.offsetWidth, h = it.foto.offsetHeight;
    const esc = Math.min(r.width / w, r.height / h) || 1;
    const cw = w * esc, ch = h * esc;
    return { left: r.left + (r.width - cw) / 2, top: r.top + (r.height - ch) / 2, width: cw, height: ch };
}

let origenFoco = null, actual = null, tallaElegida = "", gramajeElegido = "";
const visor = {
    fotos: [], i: 0, zoom: 1, tx: 0, ty: 0,
    gesto: { activo: false }, ultimoTap: { t: 0, x: 0, y: 0 }
};

function prepararVisor() {
    const marco = $("visorMarco");
    const capa = $("visorZoom");
    const pila = $("visorFotos");

    const pintar = () => {
        capa.style.transform = `translate(${visor.tx}px, ${visor.ty}px) scale(${visor.zoom})`;
    };
    // Con dos fotos (frente/espalda) la camiseta es una tarjeta de dos caras que gira en 3D.
    visor.giro = 0;
    visor.ponerGiro = (grados, suave) => {
        visor.giro = grados;
        pila.classList.toggle("girando", !suave);
        pila.style.transform = visor.fotos.length === 2 ? `rotateY(${grados}deg)` : "";
        const n = ((grados % 360) + 360) % 360;
        const atras = n > 90 && n < 270;
        if (visor.fotos.length === 2 && atras !== (visor.i === 1)) {
            visor.i = atras ? 1 : 0;
            [...pila.children].forEach((img, j) => img.classList.toggle("is-activa", j === visor.i));
            document.querySelectorAll("[data-lado]").forEach((b) => b.classList.toggle("is-activo", b.dataset.lado === (atras ? "espalda" : "frente")));
        }
    };
    visor.mostrarCuadro = (k, suave = true) => {
        const n = visor.fotos.length;
        if (n === 2) {
            // gira por el camino corto hasta la cara pedida
            const meta = ((k % 2) + 2) % 2 === 1 ? 180 : 0;
            const actualN = ((visor.giro % 360) + 360) % 360;
            let delta = meta - actualN;
            if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
            if (Math.abs(delta) < 1 && Math.abs(meta - actualN) < 1) delta = 0;
            visor.ponerGiro(visor.giro + delta, suave);
            return;
        }
        visor.i = ((k % n) + n) % n;
        pila.classList.toggle("sin-fundido", !suave);
        [...pila.children].forEach((img, j) => img.classList.toggle("is-activa", j === visor.i));
        const lado = Math.cos((visor.i / n) * Math.PI * 2) >= 0 ? "frente" : "espalda";
        document.querySelectorAll("[data-lado]").forEach((b) => b.classList.toggle("is-activo", b.dataset.lado === lado));
    };
    const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
    visor.ponerZoom = (cx, cy) => {
        const w = marco.clientWidth, h = marco.clientHeight;
        visor.zoom = 2.5;
        visor.tx = limitar(cx * (1 - visor.zoom), w * (1 - visor.zoom), 0);
        visor.ty = limitar(cy * (1 - visor.zoom), h * (1 - visor.zoom), 0);
        marco.classList.add("con-zoom");
        $("visorAyuda").textContent = "Arrastra para mover · " + DOBLE + " para alejar";
        $("btnZoom").innerHTML = '<i class="fas fa-search-minus" aria-hidden="true"></i>';
        pintar();
    };
    visor.quitarZoom = () => {
        visor.zoom = 1; visor.tx = 0; visor.ty = 0;
        marco.classList.remove("con-zoom");
        $("visorAyuda").textContent = (visor.fotos.length > 2 ? "Arrastra para girar" : "Arrastra para girar la camiseta") + " · " + DOBLE + " para hacer zoom";
        $("btnZoom").innerHTML = '<i class="fas fa-search-plus" aria-hidden="true"></i>';
        pintar();
    };

    marco.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        visor.gesto = { activo: true, x: e.clientX, y: e.clientY, ix: e.clientX, iy: e.clientY, movido: false, acum: 0 };
        marco.setPointerCapture(e.pointerId);
        marco.classList.add("arrastrando");
        capa.classList.add("sin-transicion");
    });
    marco.addEventListener("pointermove", (e) => {
        const g = visor.gesto; if (!g.activo) return;
        const dx = e.clientX - g.x, dy = e.clientY - g.y;
        if (Math.hypot(e.clientX - g.ix, e.clientY - g.iy) > 5) g.movido = true;
        if (visor.zoom > 1) {
            visor.tx = limitar(visor.tx + dx, marco.clientWidth * (1 - visor.zoom), 0);
            visor.ty = limitar(visor.ty + dy, marco.clientHeight * (1 - visor.zoom), 0);
            pintar();
        } else {
            const n = visor.fotos.length;
            g.acum += dx;
            if (n > 2) {
                const paso = Math.max(10, marco.clientWidth / (n * 1.6));
                while (Math.abs(g.acum) >= paso) {
                    visor.mostrarCuadro(visor.i + (g.acum > 0 ? -1 : 1), false);
                    g.acum -= Math.sign(g.acum) * paso;
                }
            } else {
                // con dos fotos: la camiseta gira siguiendo el mouse o el dedo
                if (g.giroInicial === undefined) g.giroInicial = visor.giro;
                visor.ponerGiro(g.giroInicial + (e.clientX - g.ix) * (360 / Math.max(320, marco.clientWidth * 1.4)), false);
            }
        }
        g.x = e.clientX; g.y = e.clientY;
    });
    const fin = (e) => {
        const g = visor.gesto; if (!g.activo) return;
        g.activo = false;
        marco.classList.remove("arrastrando");
        capa.classList.remove("sin-transicion");
        if (visor.fotos.length === 2 && g.giroInicial !== undefined) {
            // al soltar, se acomoda en la cara más cercana
            visor.ponerGiro(Math.round(visor.giro / 180) * 180, true);
        }
        if (!g.movido) {
            const ahora = performance.now();
            if (ahora - visor.ultimoTap.t < 320 && Math.hypot(e.clientX - visor.ultimoTap.x, e.clientY - visor.ultimoTap.y) < 30) {
                const r = marco.getBoundingClientRect();
                if (visor.zoom > 1) visor.quitarZoom(); else visor.ponerZoom(e.clientX - r.left, e.clientY - r.top);
                visor.ultimoTap.t = 0;
            } else visor.ultimoTap = { t: ahora, x: e.clientX, y: e.clientY };
        }
    };
    marco.addEventListener("pointerup", fin);
    marco.addEventListener("pointercancel", fin);

    document.querySelectorAll("[data-lado]").forEach((b) => b.addEventListener("click", () => {
        const n = visor.fotos.length;
        if (visor.zoom > 1) visor.quitarZoom();
        visor.mostrarCuadro(b.dataset.lado === "frente" ? 0 : (n === 2 ? 1 : Math.round(n / 2)));
    }));
    $("btnZoom").addEventListener("click", () => {
        if (visor.zoom > 1) visor.quitarZoom(); else visor.ponerZoom(marco.clientWidth / 2, marco.clientHeight * 0.38);
    });

    visor.cargar = (c, lado) => {
        visor.fotos = fotosDe(c);
        pila.innerHTML = "";
        visor.fotos.forEach((src, j) => {
            const img = document.createElement("img");
            img.src = src; img.alt = j === 0 ? c.nombre + ", frente" : c.nombre + (visor.fotos.length === 2 ? ", espalda" : ", vista " + (j + 1));
            img.draggable = false;
            if (j > 1) img.loading = "lazy";
            pila.appendChild(img);
        });
        pila.classList.toggle("doble", visor.fotos.length === 2);
        visor.quitarZoom();
        visor.i = -1;
        if (visor.fotos.length === 2) visor.ponerGiro(lado === "espalda" ? 180 : 0, false);
        else { pila.style.transform = ""; visor.mostrarCuadro(lado === "espalda" ? Math.round(visor.fotos.length / 2) : 0, false); }
    };
    // pequeño giro de muestra para que se note que la camiseta se puede girar
    visor.amague = () => {
        if (reducido || visor.fotos.length !== 2 || visor.zoom > 1) return;
        const base = visor.giro;
        visor.ponerGiro(base + 28, true);
        setTimeout(() => { if (!visor.gesto.activo) visor.ponerGiro(base, true); }, 520);
    };
}

function pintarModelo(c) {
    const medio = $("modeloMedio");
    if (c.video && /\.gif($|\?)/i.test(c.video)) {
        medio.innerHTML = '<img src="' + c.video + '" alt="Modelo con la camiseta ' + c.nombre + '">';
    } else if (c.video) {
        medio.innerHTML = '<video src="' + c.video + '" autoplay muted loop playsinline preload="metadata" poster="' + c.frente + '"></video>';
    } else {
        medio.innerHTML = '<div class="modelo__pendiente"><img src="' + c.frente + '" alt=""><span><i class="fas fa-video" aria-hidden="true"></i>Video del modelo (3–5 s)<br>muy pronto</span></div>';
    }
}

function pintarTallas(c) {
    const cont = $("tallas");
    cont.innerHTML = ""; tallaElegida = "";
    (c.tallas || []).forEach((t) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "talla"; b.textContent = t;
        b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
        b.addEventListener("click", () => {
            tallaElegida = t;
            cont.querySelectorAll(".talla").forEach((o) => o.setAttribute("aria-checked", o === b ? "true" : "false"));
            actualizarPedido();
        });
        cont.appendChild(b);
    });
    actualizarPedido();
}

const precioDe = (c, g) => (c.precios && c.precios[g]) || c.precio || "";

function gramajesDe(c) {
    if (!c.precios) return GRAMAJES;
    return GRAMAJES.filter((x) => x.g in c.precios);
}

function pintarGramajes(c) {
    const cont = $("gramajes");
    cont.innerHTML = "";
    const lista = gramajesDe(c);
    const ini = lista.find((x) => x.inicial) || lista[0];
    gramajeElegido = ini ? ini.g : "";
    lista.forEach((x) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "gramaje";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", x.g === gramajeElegido ? "true" : "false");
        const p = precioDe(c, x.g);
        b.innerHTML = `<b>${x.g} g</b><span>${x.nombre}</span><small>${p || "Por confirmar"}</small>`;
        b.title = x.detalle || "";
        b.addEventListener("click", () => {
            gramajeElegido = x.g;
            cont.querySelectorAll(".gramaje").forEach((o) => o.setAttribute("aria-checked", o === b ? "true" : "false"));
            pintarPrecio();
            actualizarPedido();
        });
        cont.appendChild(b);
    });
    cont.parentElement.querySelectorAll(".detalle__etiqueta")[0].hidden = !lista.length;
    pintarPrecio();
}

function pintarPrecio() {
    const g = GRAMAJES.find((x) => x.g === gramajeElegido);
    const p = precioDe(actual, gramajeElegido);
    $("vistaPrecio").textContent = (p || "Precio por confirmar") + (g ? " · " + g.g + " g" : "");
}

function actualizarPedido() {
    const a = $("pedir"), txt = $("pedirTexto");
    if (!tallaElegida) {
        a.classList.add("is-inactivo"); a.setAttribute("aria-disabled", "true"); a.href = "#";
        txt.textContent = "Elige una talla"; return;
    }
    const g = gramajeElegido ? ", gramaje " + gramajeElegido + " g" : "";
    const p = precioDe(actual, gramajeElegido);
    const msg = "Hola Armonic Maison 👋 Quiero la camiseta " + actual.nombre + " del Carnaval Drop en talla " + tallaElegida + g + (p ? " (" + p + ")" : "") + ".";
    a.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
    a.classList.remove("is-inactivo"); a.removeAttribute("aria-disabled");
    txt.textContent = "Pedir talla " + tallaElegida + " por WhatsApp";
}


let itemAbierto = null, cerrandoAhora = false;

function abrirVista(c, lado, item) {
    if (estado.vistaAbierta) return;
    actual = c; origenFoco = document.activeElement;
    $("vistaPre").textContent = (c.pre ? c.pre + " · " : "") + "Carnaval Drop";
    $("vistaNombre").textContent = c.nombre;
    $("vistaFrase").textContent = c.frase || "";
    pintarModelo(c); pintarGramajes(c); pintarTallas(c);
    visor.cargar(c, lado || "frente");
    const vista = $("vista");
    const conVuelo = !!(item && !reducido && item.foto.complete);
    vista.classList.toggle("vuelo", conVuelo);
    vista.classList.toggle("llegando", conVuelo);
    vista.hidden = false; estado.vistaAbierta = true;
    document.body.classList.add("sin-scroll");
    vista.querySelector(".vista__caja").scrollTop = 0;
    if (location.hash !== "#" + c.id) history.replaceState(null, "", "#" + c.id);
    vista.querySelector(".vista__cerrar").focus({ preventScroll: true });
    itemAbierto = item || null;

    if (conVuelo) {
        const desde = rectDeFoto(item);
        const hasta = cajaContenida($("visorMarco"), item.foto);
        item.el.classList.add("vacia");
        volar(item.foto, desde, hasta, item.ang, 720).then((clon) => {
            vista.classList.remove("llegando");
            requestAnimationFrame(() => clon.remove());
            setTimeout(visor.amague, 250);
        });
    } else setTimeout(visor.amague, 600);
}

function cerrarVista() {
    if (!estado.vistaAbierta || cerrandoAhora) return;
    const vista = $("vista");
    const vid = vista.querySelector("video"); if (vid) vid.pause();
    history.replaceState(null, "", location.pathname);
    const it = itemAbierto;
    const terminar = () => {
        vista.hidden = true; estado.vistaAbierta = false; cerrandoAhora = false;
        vista.classList.remove("cerrando", "vuelo", "llegando");
        document.body.classList.remove("sin-scroll");
        if (it) { it.el.classList.remove("vacia"); it.vang += 3; }
        itemAbierto = null;
        if (origenFoco && origenFoco.focus) origenFoco.focus({ preventScroll: true });
    };
    const fotoActiva = $("visorFotos").querySelector("img.is-activa");
    if (it && !reducido && visor.i === 0 && visor.zoom === 1 && fotoActiva && fotoActiva.complete) {
        cerrandoAhora = true;
        const desde = cajaContenida($("visorMarco"), fotoActiva);
        const hasta = rectDeFoto(it);
        vista.classList.add("llegando", "cerrando");
        // vuelo de regreso: se anima el clon desde la vista hasta la cuerda
        const clon = document.createElement("img");
        clon.src = fotoActiva.currentSrc || fotoActiva.src;
        clon.className = "vuela";
        Object.assign(clon.style, { left: desde.left + "px", top: desde.top + "px", width: desde.width + "px", height: desde.height + "px" });
        document.body.appendChild(clon);
        const sx = hasta.width / desde.width, sy = hasta.height / desde.height;
        clon.animate([
            { transform: "none" },
            { transform: `translate(${hasta.left - desde.left}px, ${hasta.top - desde.top}px) scale(${sx}, ${sy})` }
        ], { duration: 520, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }).finished.finally(() => {
            terminar();
            requestAnimationFrame(() => clon.remove());
        });
    } else terminar();
}
document.querySelectorAll("[data-cerrar]").forEach((el) => el.addEventListener("click", cerrarVista));
document.addEventListener("keydown", (e) => {
    if (!estado.vistaAbierta) return;
    if (e.key === "Escape") cerrarVista();
    if (e.key === "ArrowLeft") visor.mostrarCuadro(visor.i - 1);
    if (e.key === "ArrowRight") visor.mostrarCuadro(visor.i + 1);
});

/* =====================================================================
 * Arranque
 * ===================================================================== */
function abrirDesdeEnlace() {
    const c = CAMISETAS.find((x) => !x.pronto && "#" + x.id === location.hash);
    if (c && !estado.vistaAbierta) abrirVista(c, "frente", null);
}

function iniciar() {
    pintarBanderines();
    lanzarConfeti();
    prepararVisor();
    armarTendedero();
    pintarLista();
    animarTendedero();
    addEventListener("hashchange", abrirDesdeEnlace);
    abrirDesdeEnlace();
    let t;
    addEventListener("resize", () => {
        clearTimeout(t);
        t = setTimeout(() => { pintarBanderines(); armarTendedero(); }, 120);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(armarTendedero);
}

iniciar();
})();
