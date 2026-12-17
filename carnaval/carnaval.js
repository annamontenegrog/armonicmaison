/*
 * Carnaval Drop — perchero de lavandería en 3D (Three.js / WebGL)
 * Los diseños se editan en camisetas.js; este archivo no necesita cambios para agregar camisetas.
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

/* =====================================================================
 * Recursos: texturas, máscara de la silueta y geometrías
 * ===================================================================== */

const N = 150; // resolución de la malla de la camiseta

function cargarImagen(src) {
    return new Promise((ok, mal) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => ok(img);
        img.onerror = mal;
        img.src = src;
    });
}

function siluetaPronto(color) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    g.scale(512 / 200, 512 / 200);
    const p = new Path2D("M64 14 L84 6 Q100 22 116 6 L136 14 L182 40 L166 82 L146 74 L146 196 L54 196 L54 74 L34 82 L18 40 Z");
    g.fillStyle = color; g.fill(p);
    g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 3; g.stroke(new Path2D("M84 6 Q100 22 116 6"));
    g.fillStyle = "rgba(255,255,255,.92)"; g.textAlign = "center";
    g.font = "700 54px Arial, sans-serif"; g.fillText("?", 100, 120);
    g.font = "700 14px Arial, sans-serif"; g.fillText("P R O N T O", 100, 152);
    return c;
}

// Distancia de cada celda al borde de la silueta (para darle volumen de "almohada" a la tela)
function mascara(fuente) {
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(fuente, 0, 0, N, N);
    const a = g.getImageData(0, 0, N, N).data;
    const d = new Float32Array(N * N);
    const INF = 1e9;
    for (let i = 0; i < N * N; i++) d[i] = a[i * 4 + 3] > 120 ? INF : 0;
    const D = 1, D2 = 1.414;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x; if (!d[i]) continue;
        let m = d[i];
        m = x > 0 ? Math.min(m, d[i - 1] + D) : Math.min(m, D);
        if (y > 0) { m = Math.min(m, d[i - N] + D); if (x > 0) m = Math.min(m, d[i - N - 1] + D2); if (x < N - 1) m = Math.min(m, d[i - N + 1] + D2); } else m = Math.min(m, D);
        d[i] = m;
    }
    for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) {
        const i = y * N + x; if (!d[i]) continue;
        let m = d[i];
        m = x < N - 1 ? Math.min(m, d[i + 1] + D) : Math.min(m, D);
        if (y < N - 1) { m = Math.min(m, d[i + N] + D); if (x < N - 1) m = Math.min(m, d[i + N + 1] + D2); if (x > 0) m = Math.min(m, d[i + N - 1] + D2); } else m = Math.min(m, D);
        d[i] = m;
    }
    // suavizado (2 pasadas de caja) para que el borde no quede escalonado
    const tmp = new Float32Array(N * N);
    for (let p = 0; p < 2; p++) {
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            let s = 0, c = 0;
            for (let k = -2; k <= 2; k++) { const xx = x + k; if (xx >= 0 && xx < N) { s += d[y * N + xx]; c++; } }
            tmp[y * N + x] = s / c;
        }
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            let s = 0, c = 0;
            for (let k = -2; k <= 2; k++) { const yy = y + k; if (yy >= 0 && yy < N) { s += tmp[yy * N + x]; c++; } }
            d[y * N + x] = s / c;
        }
    }
    return d;
}

// Una cara de la camiseta: plano con volumen según la distancia al borde, curvatura y ondas suaves de tela
function geometriaCara(dist, ancho, alto, profundidad, signoCurva, semilla) {
    const geo = new THREE.PlaneGeometry(ancho, alto, N - 1, N - 1);
    const pos = geo.attributes.position;
    const borde = N * 0.16;
    for (let i = 0; i < pos.count; i++) {
        const col = i % N, fila = (i / N) | 0;
        const x = pos.getX(i), y = pos.getY(i);
        const t = Math.min(1, dist[fila * N + col] / borde);
        const suave = t * t * (3 - 2 * t);
        let z = profundidad * (0.55 * suave + 0.45 * Math.sqrt(t));
        const abajo = Math.max(0, (-y / alto) + 0.1);
        z += t * ancho * 0.009 * abajo * Math.sin(x * 15 / ancho + semilla);
        z += t * ancho * 0.006 * Math.sin(x * 7 / ancho + y * 3 / alto + semilla * 2);
        z += t * ancho * 0.004 * Math.sin(x * 23 / ancho - y * 9 / alto + semilla * 3) * (1 - abajo);
        z -= signoCurva * 0.05 * ancho * Math.pow(x / (ancho / 2), 2);
        pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
}

function texturaDe(fuente, renderer) {
    const t = new THREE.Texture(fuente);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
}

async function prepararRecursos(renderer) {
    return Promise.all(CAMISETAS.map(async (c, i) => {
        let frente, espalda;
        if (c.pronto) frente = espalda = siluetaPronto(c.color);
        else [frente, espalda] = await Promise.all([cargarImagen(c.frente), cargarImagen(c.espalda)]);
        const mismo = frente === espalda;
        const texFrente = texturaDe(frente, renderer);
        const distFrente = mascara(frente);
        return {
            datos: c, indice: i, aspecto: frente.height / frente.width,
            texFrente, distFrente,
            texEspalda: mismo ? texFrente : texturaDe(espalda, renderer),
            distEspalda: mismo ? distFrente : mascara(espalda)
        };
    }));
}

const materialTela = (mapa) => new THREE.MeshStandardMaterial({
    map: mapa, color: 0xf1efec, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.45
});
const materialSombra = (mapa) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mapa, alphaTest: 0.5 });

// Camiseta con frente y espalda que se juntan en el borde (volumen real, no una lámina)
function crearCamiseta(rec, ancho = 1) {
    const alto = ancho * rec.aspecto;
    const grupo = new THREE.Group();
    const prof = ancho * 0.032;
    const fr = new THREE.Mesh(geometriaCara(rec.distFrente, ancho, alto, prof, 1, rec.indice * 1.7), materialTela(rec.texFrente));
    const es = new THREE.Mesh(geometriaCara(rec.distEspalda, ancho, alto, prof, -1, rec.indice * 1.7 + 0.5), materialTela(rec.texEspalda));
    es.rotation.y = Math.PI;
    for (const m of [fr, es]) {
        m.castShadow = true; m.receiveShadow = true;
        m.customDepthMaterial = materialSombra(m.material.map);
        m.userData.rec = rec;
        grupo.add(m);
    }
    fr.userData.lado = "frente"; es.userData.lado = "espalda";
    grupo.userData = { alto, ancho, caras: [fr, es] };
    return grupo;
}

/* --- metal --- */
const cromo = new THREE.MeshStandardMaterial({ color: 0xE9ECEF, metalness: 1, roughness: 0.16 });
const alambre = new THREE.MeshStandardMaterial({ color: 0xD6DADF, metalness: 1, roughness: 0.28 });
const rielOscuro = new THREE.MeshStandardMaterial({ color: 0x2A2C30, metalness: 0.7, roughness: 0.38 });

// Gancho de alambre de lavandería (unidades: ancho de camiseta = 1). El riel pasa por (0, 0.14s).
function crearGancho(s) {
    const g = new THREE.Group();
    const r = 0.0085 * s;
    const tri = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.43 * s, -0.150 * s, 0),
        new THREE.Vector3(-0.47 * s, -0.176 * s, 0),
        new THREE.Vector3(-0.44 * s, -0.188 * s, 0),
        new THREE.Vector3(0.44 * s, -0.188 * s, 0),
        new THREE.Vector3(0.47 * s, -0.176 * s, 0),
        new THREE.Vector3(0.43 * s, -0.150 * s, 0)
    ], true, "centripetal");
    const gancho = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.004 * s, 0.035 * s, 0),
        new THREE.Vector3(0.03 * s, 0.075 * s, 0),
        new THREE.Vector3(0.052 * s, 0.115 * s, 0),
        new THREE.Vector3(0.045 * s, 0.16 * s, 0),
        new THREE.Vector3(0.0, 0.185 * s, 0),
        new THREE.Vector3(-0.045 * s, 0.165 * s, 0),
        new THREE.Vector3(-0.055 * s, 0.125 * s, 0),
        new THREE.Vector3(-0.042 * s, 0.098 * s, 0)
    ], false, "centripetal");
    for (const curva of [tri, gancho]) {
        const m = new THREE.Mesh(new THREE.TubeGeometry(curva, curva === tri ? 140 : 48, r, 8, curva === tri), alambre);
        m.castShadow = true;
        g.add(m);
    }
    const nudo = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.045 * s, 10), alambre);
    nudo.position.y = 0.01 * s; nudo.castShadow = true;
    g.add(nudo);
    return g;
}

// Bolsa plástica de lavandería: un tubo aplanado que se cierra en el gancho
function crearBolsa(ancho, alto, semilla) {
    const perfil = [];
    const pasos = 26;
    for (let k = 0; k <= pasos; k++) {
        const f = k / pasos;
        const hombro = Math.min(1, f / 0.2);
        const rad = 0.012 + (0.535 - 0.012) * (1 - Math.pow(1 - hombro, 2.4));
        perfil.push(new THREE.Vector2(rad * ancho, -f * alto));
    }
    const geo = new THREE.LatheGeometry(perfil, 56);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const f = -y / alto;
        const ang = Math.atan2(z, x);
        const arruga = 1 + 0.025 * Math.sin(ang * 9 + y * 11 + semilla) * Math.min(1, f * 3) + 0.015 * Math.sin(y * 23 + ang * 4 + semilla * 3);
        x *= arruga * (1 + 0.05 * f * f);
        z *= arruga * 0.2;
        pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, transparent: true, opacity: 0.13, roughness: 0.12, metalness: 0,
        clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 2;
    return m;
}

function crearEntorno(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    pmrem.dispose();
    return env;
}

function crearRenderer(contenedor, alfa) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: alfa, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, tactil ? 1.75 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping; // respeta los colores del estampado
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    contenedor.appendChild(renderer.domElement);
    return renderer;
}

function luces(escena, radioSombra, mapa = 2048) {
    escena.add(new THREE.HemisphereLight(0xffffff, 0xd9cfbf, 0.55));
    const clave = new THREE.DirectionalLight(0xfff4e6, 2.3);
    clave.position.set(2.6, 6.5, 4.5);
    clave.castShadow = true;
    clave.shadow.mapSize.set(mapa, mapa);
    const sc = clave.shadow.camera;
    sc.left = -radioSombra; sc.right = radioSombra; sc.top = radioSombra; sc.bottom = -radioSombra; sc.near = 1; sc.far = 20;
    clave.shadow.bias = -0.0004;
    clave.shadow.normalBias = 0.02;
    escena.add(clave);
    const relleno = new THREE.DirectionalLight(0xe8eeff, 0.6);
    relleno.position.set(-4, 2, 3);
    escena.add(relleno);
    const contra = new THREE.DirectionalLight(0xffffff, 0.9);
    contra.position.set(0, 3, -5);
    escena.add(contra);
}

/* =====================================================================
 * Perchero
 * ===================================================================== */

const estado = { vistaAbierta: false };

function iniciarPerchero(recursos, renderer, entorno) {
    const cont = $("perchero");
    const escena = new THREE.Scene();
    escena.background = FONDO;
    escena.environment = entorno;
    escena.fog = new THREE.Fog(FONDO, 6.2, 11.5);

    const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    const mirar = new THREE.Vector3(0, -0.62, 0);

    luces(escena, 3.4);

    // sombra suave de contacto en el piso (estudio infinito, sin bordes)
    const cv = document.createElement("canvas"); cv.width = cv.height = 256;
    const gc = cv.getContext("2d");
    const gr = gc.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, "rgba(60,48,32,.13)"); gr.addColorStop(0.5, "rgba(60,48,32,.05)"); gr.addColorStop(1, "rgba(60,48,32,0)");
    gc.fillStyle = gr; gc.fillRect(0, 0, 256, 256);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    piso.rotation.x = -Math.PI / 2;
    piso.position.y = -2.1;
    escena.add(piso);

    const n = recursos.length;
    const R = Math.max(1.35, (n * 1.42) / (2 * Math.PI));

    /* estructura fija: riel cromado, riel oscuro donde cuelgan los ganchos, soportes y postes */
    const estructura = new THREE.Group();
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(R, 0.032, 20, 220), cromo);
    anillo.rotation.x = Math.PI / 2; anillo.position.y = 0.16;
    const riel = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 12, 220), rielOscuro);
    riel.rotation.x = Math.PI / 2;
    estructura.add(anillo, riel);
    for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2;
        const soporte = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.03), rielOscuro);
        soporte.position.set(Math.sin(a) * R, 0.08, Math.cos(a) * R);
        soporte.rotation.y = a;
        estructura.add(soporte);
    }
    for (const a of [Math.PI * 0.62, Math.PI, Math.PI * 1.38]) {
        const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 8, 16), cromo);
        poste.position.set(Math.sin(a) * (R + 0.02), 4.16, Math.cos(a) * (R + 0.02));
        const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.12), rielOscuro);
        brazo.position.set(Math.sin(a) * R, 0.2, Math.cos(a) * R); brazo.rotation.y = a;
        estructura.add(poste, brazo);
    }
    const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 8, 16), cromo);
    eje.position.set(0, 4.3, 0);
    estructura.add(eje);
    estructura.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    escena.add(estructura);
    piso.scale.set(R * 3.2, R * 2.4, 1);

    /* lo que gira: carros del riel con sus ganchos, camisetas y bolsas */
    const carrusel = new THREE.Group();
    escena.add(carrusel);
    const items = recursos.map((rec, i) => {
        const a = (i / n) * Math.PI * 2;
        const base = new THREE.Group();
        base.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
        base.rotation.y = a;
        const carro = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.04), rielOscuro);
        carro.position.y = 0.035; carro.castShadow = true;
        base.add(carro);

        const pendulo = new THREE.Group();
        base.add(pendulo);
        const giro = new THREE.Group();
        pendulo.add(giro);

        const gancho = crearGancho(1);
        gancho.position.y = -0.14;
        giro.add(gancho);

        const camiseta = crearCamiseta(rec, 1);
        camiseta.position.y = -0.14 + 0.012 - camiseta.userData.alto / 2; // el gancho queda dentro de la camiseta
        giro.add(camiseta);

        const bolsa = crearBolsa(1, camiseta.userData.alto + 0.24, i * 2.3);
        bolsa.position.y = -0.11;
        giro.add(bolsa);

        carrusel.add(base);
        return { rec, base, pendulo, giro, camiseta, ax: 0, vx: 0, az: 0, vz: 0, ay: 0, vy: 0, fase: Math.random() * 10, hover: 0 };
    });
    const caras = items.flatMap((it) => it.camiseta.userData.caras);

    function ajustar() {
        const w = cont.clientWidth, h = cont.clientHeight;
        renderer.setSize(w, h, false);
        camara.aspect = w / h;
        const estrecho = w / h < 0.9;
        camara.fov = estrecho ? 42 : 30;
        mirar.y = estrecho ? -0.42 : -0.62;
        const dist = estrecho ? R * 3.25 + 1.4 : R * 2.6 + 1.6;
        camara.position.set(0, estrecho ? 0.55 : 0.5, dist);
        camara.lookAt(mirar);
        camara.updateProjectionMatrix();
    }
    ajustar();
    new ResizeObserver(ajustar).observe(cont);

    let angulo = 0, omega = 0, omegaPrev = 0;
    const OMEGA_AUTO = reducido ? 0 : -0.22;
    let ultimoToque = -1e9, encima = false, hoverItem = null;
    const arr = { activo: false, x: 0, ix: 0, movido: false, t: 0, id: null };

    const rc = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    function tocar(ev) {
        const r = cont.getBoundingClientRect();
        ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        rc.setFromCamera(ndc, camara);
        return rc.intersectObjects(caras, false)[0] || null;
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
                const da = dx * 0.0065;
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
        if (performance.now() - arr.t > 90) omega *= 0.2; // soltó quieto: no lanzar
        if (!arr.movido) {
            const hit = tocar(e);
            if (hit) {
                const rec = hit.object.userData.rec;
                if (rec.datos.pronto) aviso("Este diseño se revela muy pronto 👀");
                else abrirVista(rec, hit.object.userData.lado);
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
            if (it && !it.rec.datos.pronto) abrirVista(it.rec, "frente");
        }
    });

    const vTmp = new THREE.Vector3();
    function alFrente() {
        let mejor = null, z = -1e9;
        for (const it of items) { it.base.getWorldPosition(vTmp); if (vTmp.z > z) { z = vTmp.z; mejor = it; } }
        return mejor;
    }

    const lista = $("lista");
    for (const rec of recursos) {
        if (rec.datos.pronto) continue;
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button"; b.className = "chip"; b.textContent = "Ver " + rec.datos.nombre;
        b.addEventListener("click", () => abrirVista(rec, "frente"));
        li.appendChild(b); lista.appendChild(li);
    }

    const rotulo = $("rotulo");
    let rotuloActual = null;

    let visible = true;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.01 }).observe(cont);
    const reloj = new THREE.Clock();
    const G = 3.2, K = 26, C = 2.6;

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
            // aceleración tangencial -> balanceo de lado; centrífuga -> la ropa se abre hacia afuera
            const aT = alfa * R, aC = omega * omega * R;
            const objZ = Math.atan2(aT, G) * 0.55;
            const objX = -Math.atan2(aC, G) * 0.6;
            const brisa = reducido ? 0 : 0.018 * Math.sin(t * 0.9 + it.fase) + 0.01 * Math.sin(t * 1.7 + it.fase * 2);
            it.vz += (-K * (it.az - objZ - brisa) - C * it.vz) * dt;
            it.vx += (-K * (it.ax - objX - brisa * 0.6) - C * it.vx) * dt;
            it.az += it.vz * dt; it.ax += it.vx * dt;
            const objY = reducido ? 0 : 0.06 * Math.sin(t * 0.5 + it.fase);
            it.vy += (-10 * (it.ay - objY) - 2 * it.vy) * dt;
            it.ay += it.vy * dt;
            it.pendulo.rotation.set(it.ax, 0, it.az);
            it.giro.rotation.y = it.ay;
            it.hover += ((it === hoverItem ? 1 : 0) - it.hover) * (1 - Math.exp(-dt * 10));
            it.giro.position.z = it.hover * 0.06;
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
 * Visor de la camiseta (modal)
 * ===================================================================== */

let visor = null;

function crearVisor() {
    const marco = $("visorMarco");
    const renderer = crearRenderer(marco, true);
    renderer.setClearColor(0x000000, 0);
    const escena = new THREE.Scene();
    escena.environment = crearEntorno(renderer);
    const camara = new THREE.PerspectiveCamera(28, 1, 0.05, 30);
    // luz de estudio: clave lateral para que se lean los volúmenes de la tela
    escena.add(new THREE.HemisphereLight(0xffffff, 0xd8cdbc, 0.35));
    const clave = new THREE.DirectionalLight(0xfff3e3, 1.55);
    clave.position.set(-3.2, 3.6, 2.6);
    const relleno = new THREE.DirectionalLight(0xeef2ff, 0.45);
    relleno.position.set(3.5, 0.8, 2.2);
    const contra = new THREE.DirectionalLight(0xffffff, 0.8);
    contra.position.set(1.5, 2.5, -4);
    escena.add(clave, relleno, contra);
    const cv = document.createElement("canvas"); cv.width = cv.height = 256;
    const gc = cv.getContext("2d");
    const gr = gc.createRadialGradient(128, 128, 4, 128, 128, 128);
    gr.addColorStop(0, "rgba(70,55,35,.28)"); gr.addColorStop(0.45, "rgba(70,55,35,.10)"); gr.addColorStop(1, "rgba(70,55,35,0)");
    gc.fillStyle = gr; gc.fillRect(0, 0, 256, 256);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    piso.rotation.x = -Math.PI / 2;
    escena.add(piso);

    const pivote = new THREE.Group();
    escena.add(pivote);

    const D0 = 2.9;
    const v = {
        camiseta: null, caras: [],
        rot: 0, rotX: 0, velRot: 0, objetivoRot: 0,
        zoom: 0, zoomObj: 0, foco: new THREE.Vector3(), focoObj: new THREE.Vector3(),
        gesto: { activo: false }, ultimoTap: { t: 0, x: 0, y: 0 }, cache: new Map()
    };

    function ajustar() {
        const w = marco.clientWidth, h = marco.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camara.aspect = w / h; camara.updateProjectionMatrix();
    }
    new ResizeObserver(ajustar).observe(marco);

    const rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function rayo(e) {
        const r = marco.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        rc.setFromCamera(ndc, camara);
        return rc.intersectObjects(v.caras, false)[0] || null;
    }

    v.ponerZoom = (punto) => {
        v.zoomObj = 1;
        v.focoObj.copy(punto || new THREE.Vector3(0, 0, 0));
        v.focoObj.z = 0;
        marco.classList.add("con-zoom");
        $("visorAyuda").textContent = "Arrastra para mover · " + DOBLE + " para alejar";
        $("btnZoom").innerHTML = '<i class="fas fa-search-minus" aria-hidden="true"></i>';
    };
    v.quitarZoom = () => {
        v.zoomObj = 0; v.focoObj.set(0, 0, 0);
        marco.classList.remove("con-zoom");
        $("visorAyuda").textContent = "Arrastra para girar · " + DOBLE + " para hacer zoom";
        $("btnZoom").innerHTML = '<i class="fas fa-search-plus" aria-hidden="true"></i>';
    };

    marco.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        v.gesto = { activo: true, x: e.clientX, y: e.clientY, ix: e.clientX, iy: e.clientY, movido: false };
        v.velRot = 0; v.objetivoRot = null;
        marco.setPointerCapture(e.pointerId);
        marco.classList.add("arrastrando");
    });
    marco.addEventListener("pointermove", (e) => {
        const g = v.gesto; if (!g.activo) return;
        const dx = e.clientX - g.x, dy = e.clientY - g.y;
        if (Math.hypot(e.clientX - g.ix, e.clientY - g.iy) > 5) g.movido = true;
        if (v.zoomObj > 0) {
            const escala = 1.0 / marco.clientHeight;
            v.focoObj.x = THREE.MathUtils.clamp(v.focoObj.x - dx * escala, -0.5, 0.5);
            v.focoObj.y = THREE.MathUtils.clamp(v.focoObj.y + dy * escala, -0.5, 0.5);
        } else {
            v.rot += dx * 0.011; v.velRot = dx * 0.011 * 60;
            v.rotX = THREE.MathUtils.clamp(v.rotX + dy * 0.004, -0.25, 0.25);
        }
        g.x = e.clientX; g.y = e.clientY;
    });
    function fin(e) {
        const g = v.gesto; if (!g.activo) return;
        g.activo = false;
        marco.classList.remove("arrastrando");
        if (v.zoomObj > 0) v.velRot = 0;
        if (!g.movido) {
            const ahora = performance.now();
            if (ahora - v.ultimoTap.t < 320 && Math.hypot(e.clientX - v.ultimoTap.x, e.clientY - v.ultimoTap.y) < 30) {
                if (v.zoomObj > 0) v.quitarZoom();
                else { const h = rayo(e); v.ponerZoom(h ? h.point : null); }
                v.ultimoTap.t = 0;
            } else v.ultimoTap = { t: ahora, x: e.clientX, y: e.clientY };
        }
    }
    marco.addEventListener("pointerup", fin);
    marco.addEventListener("pointercancel", fin);

    v.irA = (lado) => {
        const base = lado === "frente" ? 0 : Math.PI;
        v.objetivoRot = base + Math.round((v.rot - base) / (2 * Math.PI)) * 2 * Math.PI;
        v.velRot = 0;
        if (v.zoomObj > 0) v.quitarZoom();
    };
    document.querySelectorAll("[data-lado]").forEach((b) => b.addEventListener("click", () => v.irA(b.dataset.lado)));
    $("btnZoom").addEventListener("click", () => (v.zoomObj > 0 ? v.quitarZoom() : v.ponerZoom(new THREE.Vector3(0, 0.15, 0))));

    v.mostrar = (rec, lado) => {
        if (v.camiseta) pivote.remove(v.camiseta);
        let c = v.cache.get(rec);
        if (!c) { c = crearCamiseta(rec, 1); v.cache.set(rec, c); }
        v.camiseta = c; v.caras = c.userData.caras;
        pivote.add(c);
        piso.position.y = -c.userData.alto / 2 - 0.08;
        const base = lado === "espalda" ? Math.PI : 0;
        v.rot = base - 2.6; v.objetivoRot = base; v.velRot = 0; v.rotX = 0;
        v.quitarZoom(); v.zoom = 0; v.foco.set(0, 0, 0);
        ajustar();
    };

    const reloj = new THREE.Clock();
    const dir = new THREE.Vector3(0, 0.06, 1).normalize();
    function cuadro() {
        requestAnimationFrame(cuadro);
        const dt = Math.min(0.05, reloj.getDelta());
        if (!estado.vistaAbierta) return;
        if (!v.gesto.activo) {
            if (Math.abs(v.velRot) > 0.05) { v.rot += v.velRot * dt; v.velRot *= Math.exp(-dt * 3.2); }
            else if (v.objetivoRot === null) v.objetivoRot = Math.round(v.rot / Math.PI) * Math.PI;
            if (v.objetivoRot !== null && Math.abs(v.velRot) <= 0.05) v.rot += (v.objetivoRot - v.rot) * (1 - Math.exp(-dt * 6));
            v.rotX *= Math.exp(-dt * 5);
        }
        pivote.rotation.set(v.rotX, v.rot, 0);
        if (v.camiseta && !reducido) v.camiseta.rotation.z = 0.012 * Math.sin(reloj.elapsedTime * 1.1);

        v.zoom += (v.zoomObj - v.zoom) * (1 - Math.exp(-dt * 7));
        v.foco.lerp(v.focoObj, 1 - Math.exp(-dt * 8));
        camara.position.copy(v.foco).addScaledVector(dir, THREE.MathUtils.lerp(D0, 0.95, v.zoom));
        camara.lookAt(v.foco);

        const deFrente = Math.cos(v.rot) >= 0;
        document.querySelectorAll("[data-lado]").forEach((b) => b.classList.toggle("is-activo", (b.dataset.lado === "frente") === deFrente));
        renderer.render(escena, camara);
    }
    cuadro();
    return v;
}

/* =====================================================================
 * Modal: datos, talla y WhatsApp
 * ===================================================================== */

let origenFoco = null, actual = null, tallaElegida = "";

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

function abrirVista(rec, lado) {
    const c = rec.datos;
    actual = c; origenFoco = document.activeElement;
    $("vistaPre").textContent = (c.pre ? c.pre + " · " : "") + "Carnaval drop";
    $("vistaNombre").textContent = c.nombre;
    $("vistaFrase").textContent = c.frase || "";
    $("vistaPrecio").textContent = c.precio || "Precio por confirmar";
    pintarModelo(c); pintarTallas(c);

    const vista = $("vista");
    vista.hidden = false; estado.vistaAbierta = true;
    document.body.classList.add("sin-scroll");
    vista.querySelector(".vista__caja").scrollTop = 0;
    if (!visor) visor = crearVisor();
    visor.mostrar(rec, lado || "frente");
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
    if (visor && e.key === "ArrowLeft") { visor.velRot = -4; visor.objetivoRot = null; }
    if (visor && e.key === "ArrowRight") { visor.velRot = 4; visor.objetivoRot = null; }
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
        b.innerHTML = '<img src="' + c.espalda + '" alt="Camiseta ' + c.nombre + '">';
        b.addEventListener("click", () => {
            location.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Hola Armonic Maison 👋 Quiero la camiseta " + c.nombre + " del Carnaval Drop.");
        });
        cont.firstChild.appendChild(b);
    }
    $("percheroAyuda").textContent = "Toca la camiseta para pedirla por WhatsApp";
}

async function iniciar() {
    let renderer;
    try { renderer = crearRenderer($("perchero"), false); }
    catch (err) { sinWebGL(); return; }
    renderer.domElement.setAttribute("aria-hidden", "true");
    const entorno = crearEntorno(renderer);
    const recursos = await prepararRecursos(renderer);
    $("visorAyuda").textContent = "Arrastra para girar · " + DOBLE + " para hacer zoom";
    iniciarPerchero(recursos, renderer, entorno);

    const abrirDesdeEnlace = () => {
        const rec = recursos.find((r) => !r.datos.pronto && "#" + r.datos.id === location.hash);
        if (rec && !estado.vistaAbierta) abrirVista(rec, "frente");
    };
    addEventListener("hashchange", abrirDesdeEnlace);
    abrirDesdeEnlace();
}

iniciar().catch((err) => { console.error(err); sinWebGL(); });
