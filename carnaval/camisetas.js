/*
 * CARNAVAL DROP — lista de camisetas
 * Para agregar o cambiar un diseño, edita solo este archivo.
 *
 *  frente / espalda : fotos con fondo transparente (PNG o WEBP) en /carnaval/img/.
 *                     Mejor de 1600 px o más de ancho, para que el zoom se vea nítido.
 *  giro (opcional)  : lista de fotos alrededor de la camiseta para verla en 360°,
 *                     empezando por el frente y girando la camiseta en el sentido del reloj
 *                     visto desde arriba (frente, 3/4 derecha, lado, 3/4 atrás, espalda, ...).
 *                     Si existe, se usa en lugar de frente/espalda para girar.
 *  video            : clip del modelo de 3-5 s (.mp4 recomendado, o .gif). "" mientras no exista.
 *  precio           : texto tal cual se muestra. "" = "Precio por confirmar".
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
        precio: "",
        tallas: ["S", "M", "L", "XL"]
    },
    { id: "pronto-azul", pronto: true, frente: "/carnaval/img/pronto-azul-frente.webp", espalda: "/carnaval/img/pronto-azul-espalda.webp" },
    { id: "pronto-verde", pronto: true, frente: "/carnaval/img/pronto-verde-frente.webp", espalda: "/carnaval/img/pronto-verde-espalda.webp" },
    { id: "pronto-amarillo", pronto: true, frente: "/carnaval/img/pronto-amarillo-frente.webp", espalda: "/carnaval/img/pronto-amarillo-espalda.webp" },
    { id: "pronto-rojo", pronto: true, frente: "/carnaval/img/pronto-rojo-frente.webp", espalda: "/carnaval/img/pronto-rojo-espalda.webp" },
    { id: "pronto-naranja", pronto: true, frente: "/carnaval/img/pronto-naranja-frente.webp", espalda: "/carnaval/img/pronto-naranja-espalda.webp" }
];

window.WHATSAPP = "573337695189";
