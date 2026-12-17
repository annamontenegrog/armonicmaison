/*
 * CARNAVAL DROP — lista de camisetas
 * Para agregar o cambiar un diseño, edita solo este archivo.
 *
 *  frente / espalda : fotos con fondo transparente (PNG o WEBP) en /carnaval/img/
 *  video            : clip del modelo de 3-5 s (.mp4 recomendado, o .gif). Déjalo en "" mientras no exista.
 *  precio           : texto tal cual se muestra. "" = "Precio por confirmar".
 *  pronto: true     : se muestra en el perchero como "Próximamente" y no se puede abrir.
 */
window.CAMISETAS = [
    {
        id: "315-vibes",
        nombre: "315 Vibes",
        pre: "Boceto 2",
        frase: "La mesa, las sillas plásticas y el sombrero vueltiao: el propio parche de Carnaval.",
        frente: "/carnaval/img/315-vibes-frente.webp",
        espalda: "/carnaval/img/315-vibes-espalda.webp",
        video: "",
        precio: "",
        tallas: ["S", "M", "L", "XL"]
    },
    { id: "pronto-1", pronto: true, color: "#B8363C" },
    { id: "pronto-2", pronto: true, color: "#C99A2E" },
    { id: "pronto-3", pronto: true, color: "#2F7A56" },
    { id: "pronto-4", pronto: true, color: "#3A5F9E" },
    { id: "pronto-5", pronto: true, color: "#B8642A" }
];

window.WHATSAPP = "573337695189";
