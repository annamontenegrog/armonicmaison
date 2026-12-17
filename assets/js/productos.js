/*
  CATÁLOGO ARMONIC MAISON
  -----------------------
  Para cambiar un precio, un nombre o agregar un modelo, edita esta lista.

  nombre  : como aparece en la página y en el mensaje de WhatsApp
  precio  : en pesos, sin puntos (85000)
  colores : opcional. Si el modelo viene en varios colores, la clienta elige uno.
            Puede ser solo el nombre ("Negro") o el nombre con su foto:
            { nombre: "Negro", foto: 2 } muestra la foto 2 al elegir ese color
  nota    : opcional. Texto corto bajo el nombre (material, altura del tacón)
  miniatura : foto cuadrada que se ve en el catálogo (assets/img/productos/)
  fotos     : fotos grandes que se ven al abrir el modelo, con su tamaño en pixeles
  agotado : opcional. Pon true para marcarlo como agotado sin borrarlo
  inmediata : opcional. Marca el modelo como disponible para entrega inmediata.
              inmediata: true          -> todas las tallas
              inmediata: [36, 37, 38]  -> solo esas tallas
              Ejemplo: { nombre: "Odette", precio: 85000, inmediata: [36, 37], ... }
              Los modelos marcados aparecen en el filtro "Entrega inmediata".
*/
window.TIENDA = {
  whatsapp: "573337695189",
  mensaje: "Hola Armonic, quiero estos zapatos en talla",
  instagram: "armonic.maison",
  tallas: [
    { talla: 34, cm: "22.5" },
    { talla: 35, cm: "23" },
    { talla: 36, cm: "24" },
    { talla: 37, cm: "24.5" },
    { talla: 38, cm: "25" },
    { talla: 39, cm: "25.5" },
    { talla: 40, cm: "26" },
    { talla: 41, cm: "27" }
  ]
};

window.PRODUCTOS = [
  { nombre: "Odette", precio: 85000, miniatura: "odette-m.jpg", fotos: [{ archivo: "odette-1.jpg", ancho: 734, alto: 568 }, { archivo: "odette-2.jpg", ancho: 510, alto: 634 }] },
  { nombre: "Elaine", precio: 100000, miniatura: "elaine-m.jpg", fotos: [{ archivo: "elaine-1.jpg", ancho: 606, alto: 664 }, { archivo: "elaine-2.jpg", ancho: 542, alto: 544 }] },
  { nombre: "Belinda", precio: 120000, colores: ["Blanco", "Marrón", "Negro"], miniatura: "belinda-m.jpg", fotos: [{ archivo: "belinda-1.jpg", ancho: 652, alto: 528 }, { archivo: "belinda-2.jpg", ancho: 508, alto: 486 }] },
  { nombre: "Bonnie", precio: 100000, miniatura: "bonnie-m.jpg", fotos: [{ archivo: "bonnie-1.jpg", ancho: 600, alto: 512 }, { archivo: "bonnie-2.jpg", ancho: 502, alto: 550 }] },
  { nombre: "Cataleya", precio: 120000, colores: ["Blanco", "Negro", "Marrón", "Dorado"], miniatura: "cataleya-m.jpg", fotos: [{ archivo: "cataleya-1.jpg", ancho: 516, alto: 552 }, { archivo: "cataleya-2.jpg", ancho: 640, alto: 428 }] },
  { nombre: "Madison Terciopelo", precio: 130000, nota: "Terciopelo", inmediata: true, colores: [{ nombre: "Vino", foto: 1 }, "Negro", "Verde", "Marrón"], miniatura: "madison-terciopelo-m.jpg", fotos: [{ archivo: "madison-terciopelo-0.jpg", ancho: 540, alto: 469 }, { archivo: "madison-terciopelo-1.jpg", ancho: 675, alto: 900 }] },
  { nombre: "Lorena Terciopelo", precio: 120000, nota: "Terciopelo", inmediata: true, colores: [{ nombre: "Verde", foto: 1 }, "Negro", "Vino", "Marrón"], miniatura: "lorena-terciopelo-m.jpg", fotos: [{ archivo: "lorena-terciopelo-0.jpg", ancho: 1199, alto: 1312 }, { archivo: "lorena-terciopelo-1.jpg", ancho: 612, alto: 516 }] },
  { nombre: "Helen Terciopelo", precio: 140000, nota: "Terciopelo", inmediata: true, colores: [{ nombre: "Rosado", foto: 2 }, "Verde", "Azul", { nombre: "Vino", foto: 1 }, "Marrón", "Negro"], miniatura: "helen-terciopelo-m.jpg", fotos: [{ archivo: "helen-terciopelo-0.jpg", ancho: 675, alto: 900 }, { archivo: "helen-terciopelo-rosado.jpg", ancho: 540, alto: 469 }, { archivo: "helen-terciopelo-1.jpg", ancho: 900, alto: 820 }] },
  { nombre: "Cataleya 02", precio: 130000, colores: ["Beige", "Dorado", "Plateado", "Crema con café"], miniatura: "cataleya-02-m.jpg", fotos: [{ archivo: "cataleya-02-1.jpg", ancho: 483, alto: 1049 }] },
  { nombre: "Fiorella", precio: 100000, miniatura: "fiorella-m.jpg", fotos: [{ archivo: "fiorella-1.jpg", ancho: 510, alto: 502 }] },
  { nombre: "Abbie", precio: 100000, miniatura: "abbie-m.jpg", fotos: [{ archivo: "abbie-1.jpg", ancho: 550, alto: 490 }] },
  { nombre: "Gaia", precio: 100000, miniatura: "gaia-m.jpg", fotos: [{ archivo: "gaia-1.jpg", ancho: 796, alto: 726 }] },
  { nombre: "Manuela", precio: 120000, colores: ["Rojo", "Negro", "Marrón"], miniatura: "manuela-m.jpg", fotos: [{ archivo: "manuela-1.jpg", ancho: 508, alto: 538 }, { archivo: "manuela-2.jpg", ancho: 900, alto: 455 }] },
  { nombre: "Macarena", precio: 100000, miniatura: "macarena-m.jpg", fotos: [{ archivo: "macarena-1.jpg", ancho: 472, alto: 502 }, { archivo: "macarena-2.jpg", ancho: 900, alto: 464 }] },
  { nombre: "Eloise", precio: 110000, miniatura: "eloise-m.jpg", fotos: [{ archivo: "eloise-1.jpg", ancho: 614, alto: 532 }, { archivo: "eloise-2.jpg", ancho: 524, alto: 454 }, { archivo: "eloise-3.jpg", ancho: 454, alto: 516 }] },
  { nombre: "Marta", precio: 140000, nota: "Tacón de 7 cm", inmediata: true, colores: ["Blanco", "Vino", "Marrón"], miniatura: "marta-m.jpg", fotos: [{ archivo: "marta-0.jpg", ancho: 540, alto: 474 }, { archivo: "marta-1.jpg", ancho: 900, alto: 714 }] },
  { nombre: "Carmen", precio: 140000, nota: "Tacón de 5 cm", inmediata: true, colores: ["Negro", "Marrón"], miniatura: "carmen-m.jpg", fotos: [{ archivo: "carmen-0.jpg", ancho: 540, alto: 474 }, { archivo: "carmen-1.jpg", ancho: 708, alto: 672 }] },
  { nombre: "Lia", precio: 120000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Dorado", foto: 2 }], miniatura: "lia-m.jpg", fotos: [{ archivo: "lia-1.jpg", ancho: 676, alto: 670 }, { archivo: "lia-2.jpg", ancho: 562, alto: 560 }] },
  { nombre: "Ainoa", precio: 120000, miniatura: "ainoa-m.jpg", fotos: [{ archivo: "ainoa-1.jpg", ancho: 612, alto: 672 }, { archivo: "ainoa-2.jpg", ancho: 900, alto: 570 }] },
  { nombre: "Danielle", precio: 120000, colores: [{ nombre: "Negro", foto: 1 }, { nombre: "Verde oliva", foto: 2 }], miniatura: "danielle-m.jpg", fotos: [{ archivo: "danielle-1.jpg", ancho: 780, alto: 772 }, { archivo: "danielle-2.jpg", ancho: 548, alto: 540 }] },
  { nombre: "Denis", precio: 120000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Beige", foto: 2 }, { nombre: "Crema", foto: 2 }], miniatura: "denis-m.jpg", fotos: [{ archivo: "denis-1.jpg", ancho: 900, alto: 563 }, { archivo: "denis-2.jpg", ancho: 900, alto: 432 }] },
  { nombre: "Aida", precio: 110000, colores: [{ nombre: "Negro", foto: 1 }, { nombre: "Nude", foto: 2 }], miniatura: "aida-m.jpg", fotos: [{ archivo: "aida-1.jpg", ancho: 900, alto: 543 }, { archivo: "aida-2.jpg", ancho: 696, alto: 608 }] },
  { nombre: "Chanel", precio: 100000, colores: [{ nombre: "Camel", foto: 1 }, { nombre: "Blanco", foto: 2 }], miniatura: "chanel-m.jpg", fotos: [{ archivo: "chanel-1.jpg", ancho: 876, alto: 628 }, { archivo: "chanel-2.jpg", ancho: 614, alto: 632 }] },
  { nombre: "Margarita", precio: 110000, colores: [{ nombre: "Beige", foto: 1 }, { nombre: "Crema", foto: 2 }], miniatura: "margarita-m.jpg", fotos: [{ archivo: "margarita-1.jpg", ancho: 792, alto: 704 }, { archivo: "margarita-2.jpg", ancho: 654, alto: 672 }] },
  { nombre: "Roma", precio: 120000, inmediata: true, colores: [{ nombre: "Marrón Oscuro", foto: 1 }, { nombre: "Miel", foto: 2 }, { nombre: "Negro", foto: 3 }], miniatura: "roma-m.jpg", fotos: [{ archivo: "roma-1.jpg", ancho: 664, alto: 638 }, { archivo: "roma-2.jpg", ancho: 614, alto: 546 }, { archivo: "roma-3.jpg", ancho: 746, alto: 818 }] },
  { nombre: "Emma", precio: 120000, inmediata: true, miniatura: "emma-m.jpg", fotos: [{ archivo: "emma-1.jpg", ancho: 762, alto: 776 }] },
  { nombre: "Asia", precio: 120000, colores: [{ nombre: "Verde", foto: 1 }, { nombre: "Blanco", foto: 2 }], miniatura: "asia-m.jpg", fotos: [{ archivo: "asia-1.jpg", ancho: 616, alto: 656 }, { archivo: "asia-2.jpg", ancho: 698, alto: 680 }] },
  { nombre: "Taliana", precio: 120000, colores: ["Blanco", "Negro", "Verde", "Terracota"], miniatura: "taliana-m.jpg", fotos: [{ archivo: "taliana-1.jpg", ancho: 734, alto: 846 }] },
  { nombre: "Daphne", precio: 120000, miniatura: "daphne-m.jpg", fotos: [{ archivo: "daphne-1.jpg", ancho: 522, alto: 464 }] },
  { nombre: "Madison", precio: 120000, miniatura: "madison-m.jpg", fotos: [{ archivo: "madison-1.jpg", ancho: 512, alto: 480 }] },
  { nombre: "Genesis", precio: 120000, colores: ["Café", "Blanco", "Nude", "Negro"], miniatura: "genesis-m.jpg", fotos: [{ archivo: "genesis-1.jpg", ancho: 778, alto: 900 }] },
  { nombre: "Charlote", precio: 105000, colores: ["Negro", "Beige", "Animal print", "Blanco"], miniatura: "charlote-m.jpg", fotos: [{ archivo: "charlote-1.jpg", ancho: 734, alto: 846 }] },
  { nombre: "Alicia", precio: 85000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Camel", foto: 2 }], miniatura: "alicia-m.jpg", fotos: [{ archivo: "alicia-1.jpg", ancho: 607, alto: 900 }, { archivo: "alicia-2.jpg", ancho: 608, alto: 788 }] },
  { nombre: "Bruna", precio: 85000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Beige", foto: 2 }], miniatura: "bruna-m.jpg", fotos: [{ archivo: "bruna-1.jpg", ancho: 546, alto: 900 }, { archivo: "bruna-2.jpg", ancho: 644, alto: 702 }] },
  { nombre: "Aurora", precio: 85000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Beige", foto: 2 }], miniatura: "aurora-m.jpg", fotos: [{ archivo: "aurora-1.jpg", ancho: 585, alto: 900 }, { archivo: "aurora-2.jpg", ancho: 608, alto: 774 }] },
  { nombre: "Iris", precio: 85000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Nude", foto: 2 }], miniatura: "iris-m.jpg", fotos: [{ archivo: "iris-1.jpg", ancho: 614, alto: 734 }, { archivo: "iris-2.jpg", ancho: 575, alto: 900 }] },
  { nombre: "Maia", precio: 85000, colores: [{ nombre: "Marrón", foto: 1 }, { nombre: "Blanco", foto: 2 }, { nombre: "Negro", foto: 3 }], miniatura: "maia-m.jpg", fotos: [{ archivo: "maia-1.jpg", ancho: 602, alto: 804 }, { archivo: "maia-2.jpg", ancho: 476, alto: 768 }, { archivo: "maia-3.jpg", ancho: 514, alto: 812 }] },
  { nombre: "Cassie", precio: 85000, colores: ["Negro", "Marrón", "Vino"], miniatura: "cassie-m.jpg", fotos: [{ archivo: "cassie-1.jpg", ancho: 738, alto: 764 }] },
  { nombre: "Mariana", precio: 80000, colores: ["Dorado", "Camel", "Vino", "Negro", "Café"], miniatura: "mariana-m.jpg", fotos: [{ archivo: "mariana-1.jpg", ancho: 900, alto: 570 }] },
  { nombre: "Diana", precio: 75000, colores: ["Blanco", "Negro", "Marrón", "Camel"], miniatura: "diana-m.jpg", fotos: [{ archivo: "diana-1.jpg", ancho: 738, alto: 838 }] },
  { nombre: "Eva", precio: 75000, colores: ["Blanco", "Camel", "Negro", "Dorado", "Vino", "Plateado"], miniatura: "eva-m.jpg", fotos: [{ archivo: "eva-1.jpg", ancho: 612, alto: 900 }] },
  { nombre: "Heily", precio: 75000, inmediata: true, colores: ["Verde", "Animal print café", "Negro", "Vino", "Animal print negro", "Blanco"], miniatura: "heily-m.jpg", fotos: [{ archivo: "heily-1.jpg", ancho: 900, alto: 537 }, { archivo: "heily-grupo.jpg", ancho: 1086, alto: 1448 }] },
  { nombre: "Heily 02", precio: 75000, inmediata: true, colores: [{ nombre: "Blanco con negro", foto: 1 }, { nombre: "Blanco con camel", foto: 2 }], miniatura: "heily-02-m.jpg", fotos: [{ archivo: "heily-02-1.jpg", ancho: 646, alto: 640 }, { archivo: "heily-02-2.jpg", ancho: 540, alto: 548 }, { archivo: "heily-grupo.jpg", ancho: 1086, alto: 1448 }] },
  { nombre: "Selene", precio: 75000, miniatura: "selene-m.jpg", fotos: [{ archivo: "selene-1.jpg", ancho: 552, alto: 592 }] },
  { nombre: "Anahi", precio: 75000, miniatura: "anahi-m.jpg", fotos: [{ archivo: "anahi-1.jpg", ancho: 562, alto: 528 }] },
  { nombre: "Mariam", precio: 80000, miniatura: "mariam-m.jpg", fotos: [{ archivo: "mariam-1.jpg", ancho: 536, alto: 462 }] },
  { nombre: "Mila", precio: 80000, miniatura: "mila-m.jpg", fotos: [{ archivo: "mila-1.jpg", ancho: 532, alto: 500 }] }
];
