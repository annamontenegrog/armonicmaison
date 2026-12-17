/*
 * Carnaval Drop
 *  - Perchero: escena 3D (Three.js) solo para el riel, los ganchos, el giro y las sombras.
 *    Las camisetas son las FOTOS tal cual, sin luces ni efectos que cambien sus colores.
 *  - Vista de la camiseta: fotos reales (frente/espalda o giro de 360°) con zoom.
 * Los diseños se editan en camisetas.js.
 */
import * as THREE from "three";
import { RoomEnvironment } from "/carnaval/vendor/RoomEnvironment.js";

const CAMISETAS = window.CAMISETAS || [];
const WHATSAPP = window.WHATSAPP || "";
const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tactil = matchMedia("(pointer: coarse)").matches;
const DOBLE = tactil ? "Doble toque" : "Doble clic";
const FONDO = new THREE.Color("#F3EFE9");
const $ = (id) => document.getElementById(id);

function aviso(texto) {
    const el = $("aviso");
    el.textContent = texto;
    el.classList.add("is-visible");
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => el.classList.remove("is-visible"), 2200);
}

function cargarImagen(src) {
    return new Promise((ok, mal) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => ok(img);
        img.onerror = () => mal(new Error("No se pudo cargar " + src));
        img.src = src;
    });
}

const fotosDe = (c) => (c.giro && c.giro.length > 2 ? c.giro : [c.frente, c.espalda]);

/* =====================================================================
 * Medidas de la foto: dónde está el cuello (para colgar el gancho)
 * ===================================================================== */
function medirFoto(img) {
    const M = 240;
    const cv = document.createElement("canvas");
    cv.width = cv.height = M;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, M, M);
    const a = g.getImageData(0, 0, M, M).data;
    const op = (x, y) => a[(y * M + x) * 4 + 3] > 128;
    let x0 = M, x1 = 0, y0 = M, y1 = 0;
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) if (op(x, y)) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const cx = Math.round((x0 + x1) / 2);
    let cuello = y0;
    for (let y = 0; y < M; y++) if (op(cx, y)) { cuello = y; break; }
    return { cx: cx / M, cuello: cuello / M, abajo: y1 / M, arriba: y0 / M };
}

function texturaDe(img, renderer) {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
}

async function prepararRecursos(renderer) {
    return Promise.all(CAMISETAS.map(async (c, i) => {
        const urls = fotosDe(c);
        const imgs = await Promise.all(urls.map(cargarImagen));
        return {
            datos: c, indice: i,
            imgs, texs: imgs.map((im) => texturaDe(im, renderer)),
            aspecto: imgs[0].height / imgs[0].width,
            medida: medirFoto(imgs[0]),
            giro360: urls.length > 2
        };
    }));
}

/* La foto sobre una superficie con una caída muy leve (no se ve como lámina rígida) */
function geometriaFoto(ancho, alto, signo) {
    const geo = new THREE.PlaneGeometry(ancho, alto, 24, 24);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / (ancho / 2), y = p.getY(i) / (alto / 2);
        p.setZ(i, 0.004 - signo * (0.03 * ancho * x * x + 0.008 * ancho * (1 - y) * x * x));
    }
    geo.computeVertexNormals();
    return geo;
}

const materialFoto = (mapa) => new THREE.MeshBasicMaterial({
    map: mapa, alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, toneMapped: false
});

/* --- metal --- */
const cromo = new THREE.MeshStandardMaterial({ color: 0xE6E8EB, metalness: 1, roughness: 0.2 });
const alambre = new THREE.MeshStandardMaterial({ color: 0xCFD3D8, metalness: 1, roughness: 0.25 });
const rielOscuro = new THREE.MeshStandardMaterial({ color: 0x1F2124, metalness: 0.6, roughness: 0.4 });

// Gancho: solo la parte que sale del cuello y la curva que abraza el riel (0, 0)
function crearGancho(largo) {
    const r = 0.0075;
    const g = new THREE.Group();
    const curva = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -largo, 0),
        new THREE.Vector3(0, -largo + 0.05, 0),
        new THREE.Vector3(0.006, -0.09, 0),
        new THREE.Vector3(0.035, -0.045, 0),
        new THREE.Vector3(0.042, 0.0, 0),
        new THREE.Vector3(0.026, 0.035, 0),
        new THREE.Vector3(-0.006, 0.045, 0),
        new THREE.Vector3(-0.034, 0.024, 0),
        new THREE.Vector3(-0.04, -0.008, 0),
        new THREE.Vector3(-0.03, -0.03, 0)
    ], false, "centripetal");
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 64, r, 8), alambre));
    const nudo = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.7, r * 1.7, 0.03, 10), alambre);
    nudo.position.y = -largo + 0.012;
    g.add(nudo);
    return g;
}

function texturaSombra(centro = 0.32) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const g = cv.getContext("2d");
    const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    gr.addColorStop(0, `rgba(60,46,28,${centro})`);
    gr.addColorStop(0.45, `rgba(60,46,28,${centro * 0.35})`);
    gr.addColorStop(1, "rgba(60,46,28,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
}

/* =====================================================================
 * Perchero
 * ===================================================================== */
const estado = { vistaAbierta: false };

function iniciarPerchero(recursos, renderer) {
    const cont = $("perchero");
    const escena = new THREE.Scene();
    escena.background = FONDO;
    const pmrem = new THREE.PMREMGenerator(renderer);
    escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    escena.fog = new THREE.Fog(FONDO, 8, 17);
    escena.add(new THREE.HemisphereLight(0xffffff, 0xd9cfbf, 0.7));
    const sol = new THREE.DirectionalLight(0xffffff, 1.6);
    sol.position.set(2, 6, 4);
    escena.add(sol);

    const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    const mirar = new THREE.Vector3(0, -0.7, 0);

    const n = recursos.length;
    const R = Math.max(1.45, (n * 1.55) / (2 * Math.PI));
    const PISO = -1.42;

    // estructura fija
    const est = new THREE.Group();
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(R, 0.034, 20, 240), cromo);
    anillo.rotation.x = Math.PI / 2; anillo.position.y = 0.2;
    const riel = new THREE.Mesh(new THREE.TorusGeometry(R, 0.013, 12, 240), rielOscuro);
    riel.rotation.x = Math.PI / 2;
    est.add(anillo, riel);
    for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.03), rielOscuro);
        s.position.set(Math.sin(a) * R, 0.1, Math.cos(a) * R); s.rotation.y = a;
        est.add(s);
    }
    for (const a of [Math.PI * 0.64, Math.PI, Math.PI * 1.36]) {
        const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 9, 16), cromo);
        poste.position.set(Math.sin(a) * R, 4.7, Math.cos(a) * R);
        const pieza = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), rielOscuro);
        pieza.position.set(Math.sin(a) * R, 0.24, Math.cos(a) * R); pieza.rotation.y = a;
        est.add(poste, pieza);
    }
    const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 9, 16), cromo);
    eje.position.y = 4.9;
    est.add(eje);
    escena.add(est);

    // sombra general muy suave
    const sombraGeneral = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.4, R * 2.6),
        new THREE.MeshBasicMaterial({ map: texturaSombra(0.05), transparent: true, depthWrite: false }));
    sombraGeneral.rotation.x = -Math.PI / 2; sombraGeneral.position.y = PISO - 0.01;
    const texSombra = texturaSombra(0.24);

    const carrusel = new THREE.Group();
    escena.add(carrusel);
    const ANCHO = 1;
    const items = recursos.map((rec, i) => {
        const a = (i / n) * Math.PI * 2;
        const base = new THREE.Group();
        base.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
        base.rotation.y = a;
        const carro = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.04), rielOscuro);
        carro.position.y = 0.03;
        base.add(carro);

        const pendulo = new THREE.Group(); base.add(pendulo);
        const giro = new THREE.Group(); pendulo.add(giro);

        const alto = ANCHO * rec.aspecto;
        const m = rec.medida;
        // y del cuello dentro de la foto (centro de la foto = 0)
        const yCuello = alto / 2 - m.cuello * alto;
        const xCuello = (m.cx - 0.5) * ANCHO;
        const LARGO = 0.2; // del riel al cuello
        const foto = new THREE.Group();
        foto.position.set(-xCuello, -LARGO - yCuello + 0.015, 0);
        giro.add(foto);
        giro.add(crearGancho(LARGO));

        const caras = [];
        if (rec.giro360) {
            const mesh = new THREE.Mesh(geometriaFoto(ANCHO, alto, 1), materialFoto(rec.texs[0]));
            mesh.material.side = THREE.DoubleSide;
            mesh.userData = { rec, lado: "frente" };
            foto.add(mesh); caras.push(mesh);
        } else {
            const fr = new THREE.Mesh(geometriaFoto(ANCHO, alto, 1), materialFoto(rec.texs[0]));
            const es = new THREE.Mesh(geometriaFoto(ANCHO, alto, -1), materialFoto(rec.texs[1]));
            es.rotation.y = Math.PI;
            fr.userData = { rec, lado: "frente" }; es.userData = { rec, lado: "espalda" };
            foto.add(fr, es); caras.push(fr, es);
        }

        // sombra propia en el piso (se mueve con la camiseta)
        const sombra = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO * 0.95, ANCHO * 0.3),
            new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
        sombra.rotation.x = -Math.PI / 2;
        sombra.position.y = PISO;
        base.add(sombra);

        carrusel.add(base);
        return { rec, a, base, pendulo, giro, foto, caras, sombra, alto,
            ax: 0, vx: 0, az: 0, vz: 0, ay: 0, vy: 0, fase: Math.random() * 10, hover: 0, cuadro: 0 };
    });
    const todasCaras = items.flatMap((it) => it.caras);

    function ajustar() {
        const w = cont.clientWidth, h = cont.clientHeight;
        renderer.setSize(w, h, false);
        camara.aspect = w / h;
        const estrecho = w / h < 1.25;
        camara.fov = estrecho ? 40 : 28;
        mirar.y = estrecho ? -0.5 : -0.7;
        const dist = estrecho ? R * 3.35 + 1.1 : R * 2.75 + 1.6;
        camara.position.set(0, estrecho ? 0.6 : 0.55, dist);
        camara.lookAt(mirar);
        camara.updateProjectionMatrix();
    }
    ajustar();
    new ResizeObserver(ajustar).observe(cont);

    let angulo = 0, omega = 0, omegaPrev = 0;
    const OMEGA_AUTO = reducido ? 0 : -0.2;
    let ultimoToque = -1e9, encima = false, hoverItem = null;
    const arr = { activo: false };
    const rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function tocar(ev) {
        const r = cont.getBoundingClientRect();
        ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        rc.setFromCamera(ndc, camara);
        return rc.intersectObjects(todasCaras, false)[0] || null;
    }

    cont.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        Object.assign(arr, { activo: true, x: e.clientX, ix: e.clientX, movido: false, t: performance.now(), id: e.pointerId });
        ultimoToque = performance.now();
    });
    window.addEventListener("pointermove", (e) => {
        if (arr.activo && e.pointerId === arr.id) {
            const dx = e.clientX - arr.x;
            if (!arr.movido && Math.abs(e.clientX - arr.ix) > 6) {
                arr.movido = true;
                cont.classList.add("arrastrando");
                try { cont.setPointerCapture(e.pointerId); } catch (_) {}
            }
            if (arr.movido) {
                const ahora = performance.now();
                const dt = Math.max(8, ahora - arr.t) / 1000;
                const da = dx * 0.006;
                angulo += da;
                omega = THREE.MathUtils.lerp(omega, da / dt, 0.5);
                arr.t = ahora;
            }
            arr.x = e.clientX;
            ultimoToque = performance.now();
            return;
        }
        if (e.pointerType === "mouse" && e.target === renderer.domElement && !estado.vistaAbierta) {
            const hit = tocar(e);
            hoverItem = hit ? items.find((it) => it.rec === hit.object.userData.rec) : null;
            cont.classList.toggle("sobre-camiseta", !!hoverItem);
        }
    });
    function soltar(e) {
        if (!arr.activo || e.pointerId !== arr.id) return;
        arr.activo = false;
        cont.classList.remove("arrastrando");
        if (performance.now() - arr.t > 90) omega *= 0.2;
        if (!arr.movido) {
            const hit = tocar(e);
            if (hit) {
                const rec = hit.object.userData.rec;
                if (rec.datos.pronto) aviso("Este diseño se revela muy pronto 👀");
                else abrirVista(rec.datos, hit.object.userData.lado);
            }
        }
        ultimoToque = performance.now();
    }
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    cont.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") encima = true; });
    cont.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "mouse") { encima = false; hoverItem = null; cont.classList.remove("sobre-camiseta"); }
    });
    cont.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") { omega = 1.6; ultimoToque = performance.now(); }
        if (e.key === "ArrowRight") { omega = -1.6; ultimoToque = performance.now(); }
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const it = alFrente();
            if (it && !it.rec.datos.pronto) abrirVista(it.rec.datos, "frente");
        }
    });

    const v = new THREE.Vector3();
    function alFrente() {
        let mejor = null, z = -1e9;
        for (const it of items) { it.base.getWorldPosition(v); if (v.z > z) { z = v.z; mejor = it; } }
        return mejor;
    }

    const lista = $("lista");
    for (const c of CAMISETAS) {
        if (c.pronto) continue;
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button"; b.className = "chip"; b.textContent = "Ver " + c.nombre;
        b.addEventListener("click", () => abrirVista(c, "frente"));
        li.appendChild(b); lista.appendChild(li);
    }
    const rotulo = $("rotulo");
    let rotuloActual = null;

    let visible = true;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.01 }).observe(cont);
    const reloj = new THREE.Clock();
    const G = 3.2, K = 24, C = 2.6;
    const DOS_PI = Math.PI * 2;

    function cuadro() {
        requestAnimationFrame(cuadro);
        const dt = Math.min(0.05, reloj.getDelta());
        if (!visible || estado.vistaAbierta) return;
        const t = reloj.elapsedTime;

        if (!arr.activo) {
            const quieto = encima || hoverItem || performance.now() - ultimoToque < 2200;
            const objetivo = quieto ? 0 : OMEGA_AUTO;
            const rapidez = Math.abs(omega) > Math.abs(OMEGA_AUTO) + 0.05 ? 1.4 : 0.9;
            omega += (objetivo - omega) * (1 - Math.exp(-dt * rapidez));
            angulo += omega * dt;
        }
        const alfa = THREE.MathUtils.clamp((omega - omegaPrev) / Math.max(dt, 0.001), -40, 40);
        omegaPrev = omega;
        carrusel.rotation.y = angulo;

        for (const it of items) {
            const aT = alfa * R, aC = omega * omega * R;
            const objZ = Math.atan2(aT, G) * 0.5;
            const objX = -Math.atan2(aC, G) * 0.55;
            const brisa = reducido ? 0 : 0.014 * Math.sin(t * 0.9 + it.fase) + 0.008 * Math.sin(t * 1.7 + it.fase * 2);
            it.vz += (-K * (it.az - objZ - brisa) - C * it.vz) * dt;
            it.vx += (-K * (it.ax - objX - brisa * 0.6) - C * it.vx) * dt;
            it.az += it.vz * dt; it.ax += it.vx * dt;
            const objY = reducido ? 0 : 0.05 * Math.sin(t * 0.5 + it.fase);
            it.vy += (-10 * (it.ay - objY) - 2 * it.vy) * dt;
            it.ay += it.vy * dt;
            it.pendulo.rotation.set(it.ax, 0, it.az);
            it.giro.rotation.y = it.ay;
            it.hover += ((it === hoverItem ? 1 : 0) - it.hover) * (1 - Math.exp(-dt * 10));
            it.giro.position.z = it.hover * 0.05;
            // la sombra sigue el balanceo
            it.sombra.position.x = -Math.sin(it.az) * 1.2;
            it.sombra.position.z = Math.sin(it.ax) * 1.2 + 0.05;
            // las sombras de atrás casi no se ven (como en una foto de estudio)
            it.base.getWorldPosition(v);
            it.sombra.material.opacity = Math.pow(Math.max(0, v.z / R), 1.5);

            // orientación respecto a la cámara: 0 = de frente
            const yaw = angulo + it.a + it.ay;
            const rel = ((-yaw % DOS_PI) + DOS_PI) % DOS_PI;
            if (it.rec.giro360) {
                const nF = it.rec.texs.length;
                const k = Math.round(rel / (DOS_PI / nF)) % nF;
                if (k !== it.cuadro) { it.cuadro = k; it.caras[0].material.map = it.rec.texs[k]; }
                it.foto.rotation.y = rel - (k * DOS_PI) / nF; // la foto mira a la cámara, solo gira lo que falta
            }
            // una foto girada recibe un poco menos de luz
            const luz = 0.82 + 0.18 * Math.abs(Math.cos(rel));
            for (const c of it.caras) c.material.color.setScalar(luz);
        }

        const frente = alFrente();
        if (frente !== rotuloActual) {
            rotuloActual = frente;
            const d = frente.rec.datos;
            rotulo.innerHTML = d.pronto ? "<strong>Próximamente</strong><span>Carnaval drop</span>"
                : "<strong>" + d.nombre + "</strong><span>" + (d.pre || "Carnaval drop") + "</span>";
        }
        renderer.render(escena, camara);
    }
    cuadro();
    $("cargando").remove();
}

/* =====================================================================
 * Vista de la camiseta: fotos reales
 * ===================================================================== */
let origenFoco = null, actual = null, tallaElegida = "";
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
    visor.mostrarCuadro = (k, suave = true) => {
        const n = visor.fotos.length;
        visor.i = ((k % n) + n) % n;
        pila.classList.toggle("sin-fundido", !suave);
        [...pila.children].forEach((img, j) => img.classList.toggle("is-activa", j === visor.i));
        const lado = n === 2 ? (visor.i === 0 ? "frente" : "espalda")
            : (Math.cos((visor.i / n) * Math.PI * 2) >= 0 ? "frente" : "espalda");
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
        $("visorAyuda").textContent = (visor.fotos.length > 2 ? "Arrastra para girar" : "Arrastra para ver el otro lado") + " · " + DOBLE + " para hacer zoom";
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
                // con dos fotos: la camiseta acompaña un poco el dedo y cambia de lado al pasar el umbral
                pila.style.transform = `translateX(${(e.clientX - g.ix) * 0.18}px)`;
                if (Math.abs(e.clientX - g.ix) > 70 && !g.cambio) {
                    g.cambio = true;
                    visor.mostrarCuadro(visor.i + 1);
                }
            }
        }
        g.x = e.clientX; g.y = e.clientY;
    });
    const fin = (e) => {
        const g = visor.gesto; if (!g.activo) return;
        g.activo = false;
        marco.classList.remove("arrastrando");
        capa.classList.remove("sin-transicion");
        pila.style.transform = "";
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
        visor.quitarZoom();
        visor.mostrarCuadro(lado === "espalda" ? (visor.fotos.length === 2 ? 1 : Math.round(visor.fotos.length / 2)) : 0, false);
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

function actualizarPedido() {
    const a = $("pedir"), txt = $("pedirTexto");
    if (!tallaElegida) {
        a.classList.add("is-inactivo"); a.setAttribute("aria-disabled", "true"); a.href = "#";
        txt.textContent = "Elige una talla"; return;
    }
    const msg = "Hola Armonic Maison 👋 Quiero la camiseta " + actual.nombre + " del Carnaval Drop en talla " + tallaElegida + ".";
    a.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
    a.classList.remove("is-inactivo"); a.removeAttribute("aria-disabled");
    txt.textContent = "Pedir talla " + tallaElegida + " por WhatsApp";
}

function abrirVista(c, lado) {
    actual = c; origenFoco = document.activeElement;
    $("vistaPre").textContent = (c.pre ? c.pre + " · " : "") + "Carnaval drop";
    $("vistaNombre").textContent = c.nombre;
    $("vistaFrase").textContent = c.frase || "";
    $("vistaPrecio").textContent = c.precio || "Precio por confirmar";
    pintarModelo(c); pintarTallas(c);
    visor.cargar(c, lado || "frente");
    const vista = $("vista");
    vista.hidden = false; estado.vistaAbierta = true;
    document.body.classList.add("sin-scroll");
    vista.querySelector(".vista__caja").scrollTop = 0;
    if (location.hash !== "#" + c.id) history.replaceState(null, "", "#" + c.id);
    vista.querySelector(".vista__cerrar").focus({ preventScroll: true });
}

function cerrarVista() {
    $("vista").hidden = true; estado.vistaAbierta = false;
    document.body.classList.remove("sin-scroll");
    const vid = $("vista").querySelector("video"); if (vid) vid.pause();
    history.replaceState(null, "", location.pathname);
    if (origenFoco && origenFoco.focus) origenFoco.focus({ preventScroll: true });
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
function sinWebGL() {
    const cont = $("perchero");
    cont.innerHTML = '<div class="respaldo"></div>';
    for (const c of CAMISETAS) {
        if (c.pronto) continue;
        const b = document.createElement("button");
        b.innerHTML = '<img src="' + c.frente + '" alt="Ver camiseta ' + c.nombre + '">';
        b.addEventListener("click", () => abrirVista(c, "frente"));
        cont.firstChild.appendChild(b);
    }
    $("percheroAyuda").textContent = "Toca la camiseta para verla";
}

function abrirDesdeEnlace() {
    const c = CAMISETAS.find((x) => !x.pronto && "#" + x.id === location.hash);
    if (c && !estado.vistaAbierta) abrirVista(c, "frente");
}

async function iniciar() {
    prepararVisor();
    addEventListener("hashchange", abrirDesdeEnlace);
    abrirDesdeEnlace(); // la vista funciona aunque el perchero aún esté cargando
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (err) { sinWebGL(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, tactil ? 1.75 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.domElement.setAttribute("aria-hidden", "true");
    $("perchero").appendChild(renderer.domElement);
    const recursos = await prepararRecursos(renderer);
    iniciarPerchero(recursos, renderer);
}

iniciar().catch((err) => { console.error(err); sinWebGL(); });
