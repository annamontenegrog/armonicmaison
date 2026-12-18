/*
 * CARNAVAL DROP — lista de camisetas
 * Para agregar o cambiar un diseño, edita solo este archivo.
 *
 *  frente / espalda : fotos con fondo transparente (PNG o WEBP) en /carnaval/img/.
 *                     Ideal: 2400 x 2400 px, camiseta centrada, mismo encuadre en frente y espalda.
 *  giro (opcional)  : lista de fotos alrededor de la camiseta para verla en 360°,
 *                     empezando por el frente y girando la camiseta en el sentido del reloj
 *                     visto desde arriba (frente, 3/4 derecha, lado, 3/4 atrás, espalda, ...).
 *                     Si existe, se usa en lugar de frente/espalda para girar.
 *  video            : clip del modelo de 3-5 s (.mp4 recomendado, o .gif). "" mientras no exista.
 *  precios          : precio de cada gramaje, tal cual se muestra (ej. "$65.000").
 *                     "" = "Precio por confirmar". Si un diseño no viene en algún gramaje, quítalo de la lista.
 *  pronto: true     : aparece en el perchero como "Próximamente" y no se puede abrir.
 */
window.CAMISETAS = [
    {
        id: "315-vibes",
        nombre: "315 Vibes",
        pre: "Boceto 2",
        frase: "La mesa, las sillas plásticas y el sombrero vueltiao: el propio parche de Carnaval.",
        frente: "/carnaval/img/315-vibes-frente.webp",
        espalda: "/carnaval/img/315-vibes-espalda.webp",
        giro: [],
        video: "",
        precios: { "100": "", "150": "", "250": "" },
        tallas: ["S", "M", "L", "XL"]
    },
    { id: "pronto-azul", pronto: true, frente: "/carnaval/img/pronto-azul-frente.webp", espalda: "/carnaval/img/pronto-azul-espalda.webp" },
    { id: "pronto-verde", pronto: true, frente: "/carnaval/img/pronto-verde-frente.webp", espalda: "/carnaval/img/pronto-verde-espalda.webp" },
    { id: "pronto-amarillo", pronto: true, frente: "/carnaval/img/pronto-amarillo-frente.webp", espalda: "/carnaval/img/pronto-amarillo-espalda.webp" },
    { id: "pronto-rojo", pronto: true, frente: "/carnaval/img/pronto-rojo-frente.webp", espalda: "/carnaval/img/pronto-rojo-espalda.webp" },
    { id: "pronto-naranja", pronto: true, frente: "/carnaval/img/pronto-naranja-frente.webp", espalda: "/carnaval/img/pronto-naranja-espalda.webp" }
];

/*
 * Gramajes de la tela (gramos por metro cuadrado). El que tenga "inicial: true" viene marcado.
 */
window.GRAMAJES = [
    { g: "100", nombre: "Ligera", detalle: "Fresca, para el calor" },
    { g: "150", nombre: "Clásica", detalle: "La de siempre", inicial: true },
    { g: "250", nombre: "Gruesa", detalle: "Premium, cae mejor" }
];

window.WHATSAPP = "573337695189";
