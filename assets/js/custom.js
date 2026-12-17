(function () {
  "use strict";

  var tienda = window.TIENDA;
  var productos = window.PRODUCTOS.map(function (p, i) {
    p.id = i;
    if (p.colores) {
      p.colores = p.colores.map(function (c) {
        return typeof c === "string" ? { nombre: c } : c;
      });
    }
    return p;
  });

  var rejilla = document.getElementById("rejilla");
  var conteo = document.getElementById("conteo");
  var vacio = document.getElementById("vacio");
  var buscar = document.getElementById("buscar");
  var chipsPrecio = Array.prototype.slice.call(document.querySelectorAll(".chip[data-rango]"));
  var chipInmediata = document.getElementById("soloInmediata");
  var vacioTexto = document.getElementById("vacioTexto");
  var filtros = document.querySelector(".filtros");
  var panelFiltros = document.getElementById("panelFiltros");
  var verFiltros = document.getElementById("verFiltros");
  var filtrosCuenta = document.getElementById("filtrosCuenta");
  var cerrarFiltros = document.getElementById("cerrarFiltros");
  var cajaTalla = document.getElementById("filtroTalla");
  var cajaColor = document.getElementById("filtroColor");
  var estado = { texto: "", rango: "todos", inmediata: false, talla: null, color: null };

  /* Colores agrupados en familias para el filtro.
     Un modelo entra en una familia si alguno de sus colores (en productos.js) la menciona.
     Los modelos sin "colores" en productos.js no aparecen al filtrar por color. */
  var FAMILIAS = [
    { nombre: "Negro", busca: /negro/ },
    { nombre: "Blanco y crema", busca: /blanco|crema|beige|nude/ },
    { nombre: "Marrón y camel", busca: /marr|cafe|camel|miel|terracota/ },
    { nombre: "Vino y rojo", busca: /vino|rojo/ },
    { nombre: "Verde", busca: /verde/ },
    { nombre: "Rosado", busca: /rosado/ },
    { nombre: "Azul", busca: /azul/ },
    { nombre: "Dorado y plateado", busca: /dorado|plateado/ },
    { nombre: "Animal print", busca: /animal/ }
  ];

  function tieneInmediata(p) {
    return !p.agotado && (p.inmediata === true || (Array.isArray(p.inmediata) && p.inmediata.length > 0));
  }

  function tallaInmediata(p, talla) {
    return p.inmediata === true || (Array.isArray(p.inmediata) && p.inmediata.indexOf(talla) !== -1);
  }

  /* ---------- utilidades ---------- */

  function precio(n) {
    return "$" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function sinTildes(s) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function familiasDe(p) {
    if (!p.colores) return [];
    var nombres = p.colores.map(function (c) { return sinTildes(c.nombre); }).join(" ");
    return FAMILIAS.filter(function (f) { return f.busca.test(nombres); }).map(function (f) { return f.nombre; });
  }

  function enlaceWhatsApp(texto) {
    return "https://wa.me/" + tienda.whatsapp + "?text=" + encodeURIComponent(texto);
  }

  function enRango(p, rango) {
    if (rango === "bajo") return p.precio <= 85000;
    if (rango === "medio") return p.precio > 85000 && p.precio < 120000;
    if (rango === "alto") return p.precio >= 120000;
    return true;
  }

  var RUTA = "assets/img/productos/";

  /* Si falta una foto, se muestra el nombre del modelo en su lugar. */
  function imagen(archivo, alt, ancho, alto, caja, nombre) {
    var img = document.createElement("img");
    img.alt = alt;
    img.decoding = "async";
    if (ancho) { img.width = ancho; img.height = alto; }
    img.onerror = function () {
      caja.classList.add("sin-foto");
      caja.textContent = nombre;
    };
    img.src = RUTA + archivo;
    return img;
  }

  function miniatura(p) {
    var caja = document.createElement("div");
    caja.className = "producto__foto";
    var img = imagen(p.miniatura, "Zapatos " + p.nombre, 520, 520, caja, p.nombre);
    img.loading = "lazy";
    caja.appendChild(img);
    return caja;
  }

  /* ---------- catálogo ---------- */

  function tarjeta(p) {
    var col = document.createElement("div");
    col.className = "col-6 col-md-4 col-xl-3";

    var boton = document.createElement("button");
    boton.type = "button";
    boton.className = "producto" + (p.agotado ? " is-agotado" : "");
    boton.setAttribute("aria-label", "Ver " + p.nombre + ", " + precio(p.precio));
    boton.addEventListener("click", function () {
      abrirFicha(p);
    });

    boton.appendChild(miniatura(p));

    var nombre = document.createElement("span");
    nombre.className = "producto__nombre";
    nombre.textContent = p.nombre;
    boton.appendChild(nombre);

    var linea = document.createElement("span");
    linea.className = "producto__precio";
    linea.textContent = p.agotado ? "Agotado" : precio(p.precio);
    boton.appendChild(linea);

    if (!p.agotado && (estado.talla ? tallaInmediata(p, estado.talla) : tieneInmediata(p))) {
      var entregaLinea = document.createElement("span");
      entregaLinea.className = "producto__entrega";
      entregaLinea.textContent = "Entrega inmediata";
      boton.appendChild(entregaLinea);
    }

    if (p.colores) {
      var colores = document.createElement("span");
      colores.className = "producto__colores";
      colores.textContent = p.colores.length + " colores";
      boton.appendChild(colores);
    }

    col.appendChild(boton);
    return col;
  }

  function disponibleYa(p) {
    return !p.agotado && (estado.talla ? tallaInmediata(p, estado.talla) : tieneInmediata(p));
  }

  function pintar() {
    var texto = sinTildes(estado.texto.trim());
    var lista = productos.filter(function (p) {
      return enRango(p, estado.rango) &&
        (!estado.inmediata || disponibleYa(p)) &&
        (!estado.color || familiasDe(p).indexOf(estado.color) !== -1) &&
        (!texto || sinTildes(p.nombre).indexOf(texto) !== -1);
    });

    /* Con una talla elegida, primero los que tenemos ya en esa talla. */
    if (estado.talla) {
      lista = lista.slice().sort(function (a, b) {
        return (disponibleYa(b) ? 1 : 0) - (disponibleYa(a) ? 1 : 0) || a.id - b.id;
      });
    }

    rejilla.innerHTML = "";
    lista.forEach(function (p) {
      rejilla.appendChild(tarjeta(p));
    });

    vacio.hidden = lista.length > 0;
    if (!lista.length) {
      vacioTexto.textContent = estado.inmediata
        ? "No hay modelos para entrega inmediata con estos filtros. Todos se pueden pedir por encargo y llegan en 15 a 20 días hábiles."
        : "No hay modelos con estos filtros.";
    }

    var n = lista.length === 1 ? "1 modelo" : lista.length + " modelos";
    conteo.textContent = estado.talla ? n + " en talla " + estado.talla : n;
    if (cerrarFiltros) cerrarFiltros.textContent = lista.length === 1 ? "Ver 1 modelo" : "Ver " + lista.length + " modelos";

    var activos = (estado.talla ? 1 : 0) + (estado.inmediata ? 1 : 0) + (estado.rango !== "todos" ? 1 : 0) + (estado.color ? 1 : 0);
    filtrosCuenta.textContent = activos ? " (" + activos + ")" : "";
    verFiltros.classList.toggle("is-activo", activos > 0);
  }

  function marcar(boton, activo) {
    boton.classList.toggle("is-activo", activo);
    boton.setAttribute("aria-pressed", activo ? "true" : "false");
  }

  function chip(texto, alTocar) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = texto;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", alTocar);
    return b;
  }

  /* Talla: no esconde modelos (todos vienen del 34 al 41), los ordena y marca la talla en la ficha. */
  var chipsTalla = tienda.tallas.map(function (t) {
    var b = chip(String(t.talla), function () {
      estado.talla = estado.talla === t.talla ? null : t.talla;
      chipsTalla.forEach(function (c) { marcar(c, Number(c.textContent) === estado.talla); });
      pintar();
    });
    cajaTalla.appendChild(b);
    return b;
  });

  var presentes = FAMILIAS.filter(function (f) {
    return productos.some(function (p) { return familiasDe(p).indexOf(f.nombre) !== -1; });
  });
  var chipsColor = presentes.map(function (f) {
    var b = chip(f.nombre, function () {
      estado.color = estado.color === f.nombre ? null : f.nombre;
      chipsColor.forEach(function (c) { marcar(c, c.textContent === estado.color); });
      pintar();
    });
    cajaColor.appendChild(b);
    return b;
  });

  chipsPrecio.forEach(function (c) {
    c.addEventListener("click", function () {
      estado.rango = estado.rango === c.dataset.rango ? "todos" : c.dataset.rango;
      chipsPrecio.forEach(function (x) { marcar(x, x.dataset.rango === estado.rango); });
      pintar();
    });
  });

  chipInmediata.addEventListener("click", function () {
    estado.inmediata = !estado.inmediata;
    marcar(chipInmediata, estado.inmediata);
    pintar();
  });

  buscar.addEventListener("input", function () {
    estado.texto = buscar.value;
    pintar();
  });

  function quitarFiltros() {
    estado.talla = null;
    estado.color = null;
    estado.rango = "todos";
    estado.inmediata = false;
    chipsTalla.concat(chipsColor, chipsPrecio, [chipInmediata]).forEach(function (c) { marcar(c, false); });
  }

  document.getElementById("quitarFiltros").addEventListener("click", function () {
    quitarFiltros();
    pintar();
  });

  document.getElementById("limpiar").addEventListener("click", function () {
    buscar.value = "";
    estado.texto = "";
    quitarFiltros();
    pintar();
  });

  /* El botón "Filtros" abre y cierra el panel. */
  function abrirPanel(abrir) {
    panelFiltros.hidden = !abrir;
    filtros.classList.toggle("is-abierto", abrir);
    verFiltros.setAttribute("aria-expanded", abrir ? "true" : "false");
  }
  verFiltros.addEventListener("click", function () {
    abrirPanel(panelFiltros.hidden);
  });
  cerrarFiltros.addEventListener("click", function () {
    abrirPanel(false);
    document.getElementById("catalogo").scrollIntoView({ block: "start" });
  });

  /* ---------- ficha del producto ---------- */

  var fichaEl = document.getElementById("ficha");
  var ficha = new bootstrap.Modal(fichaEl);
  var actual = null;
  var eleccion = { talla: null, color: null };

  var pedir = document.getElementById("fichaPedir");
  var pedirTexto = document.getElementById("fichaPedirTexto");

  function opcion(grupo, valor, etiqueta, alElegir) {
    var id = grupo + "-" + String(valor).replace(/\s+/g, "-");
    var label = document.createElement("label");
    label.className = "opcion";
    label.setAttribute("for", id);

    var input = document.createElement("input");
    input.type = "radio";
    input.name = grupo;
    input.id = id;
    input.value = valor;
    input.addEventListener("change", function () {
      alElegir(valor);
    });

    var span = document.createElement("span");
    span.textContent = etiqueta;

    label.appendChild(input);
    label.appendChild(span);
    return label;
  }

  function actualizarPedido() {
    var faltaColor = actual.colores && !eleccion.color;
    var listo = eleccion.talla && !faltaColor && !actual.agotado;

    if (actual.agotado) {
      pedirTexto.textContent = "Agotado";
    } else if (!eleccion.talla) {
      pedirTexto.textContent = "Elige tu talla";
    } else if (faltaColor) {
      pedirTexto.textContent = "Elige un color";
    } else {
      pedirTexto.textContent = "Pedir talla " + eleccion.talla + " por WhatsApp";
    }

    pedir.classList.toggle("is-inactivo", !listo);
    pedir.setAttribute("aria-disabled", listo ? "false" : "true");

    if (listo) {
      var mensaje = tienda.mensaje + " " + eleccion.talla;
      if (eleccion.color) mensaje += ", color " + eleccion.color.toLowerCase();
      mensaje += ", referencia " + actual.nombre;
      if (tallaInmediata(actual, eleccion.talla)) mensaje += " (entrega inmediata)";
      pedir.href = enlaceWhatsApp(mensaje);
    } else {
      pedir.removeAttribute("href");
    }
  }

  function abrirFicha(p) {
    actual = p;
    eleccion = { talla: null, color: null };

    var cajaFoto = document.getElementById("fichaFoto");
    var cajaMinis = document.getElementById("fichaMinis");
    cajaFoto.innerHTML = "";
    cajaFoto.classList.remove("sin-foto");
    cajaMinis.innerHTML = "";
    cajaMinis.hidden = p.fotos.length < 2;

    function mostrar(i) {
      var f = p.fotos[i];
      cajaFoto.innerHTML = "";
      cajaFoto.appendChild(imagen(f.archivo, "Zapatos " + p.nombre + ", foto " + (i + 1), f.ancho, f.alto, cajaFoto, p.nombre));
      Array.prototype.forEach.call(cajaMinis.children, function (b, k) {
        b.classList.toggle("is-activo", k === i);
        b.setAttribute("aria-pressed", k === i ? "true" : "false");
      });
    }

    if (p.fotos.length > 1) {
      p.fotos.forEach(function (f, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ficha__mini";
        b.setAttribute("aria-label", "Ver foto " + (i + 1) + " de " + p.fotos.length);
        var im = document.createElement("img");
        im.src = RUTA + f.archivo;
        im.alt = "";
        b.appendChild(im);
        b.addEventListener("click", function () {
          mostrar(i);
          var suyos = (p.colores || []).filter(function (c) { return c.foto === i + 1; });
          if (suyos.length === 1) {
            var radio = document.getElementById("color-" + suyos[0].nombre.replace(/\s+/g, "-"));
            if (radio) radio.checked = true;
            eleccion.color = suyos[0].nombre;
            actualizarPedido();
          }
        });
        cajaMinis.appendChild(b);
      });
    }
    mostrar(0);

    document.getElementById("fichaNombre").textContent = p.nombre;
    document.getElementById("fichaPrecio").textContent = precio(p.precio);

    var nota = document.getElementById("fichaNota");
    nota.textContent = p.nota || "";
    nota.hidden = !p.nota;

    var grupoColores = document.getElementById("grupoColores");
    var colores = document.getElementById("fichaColores");
    colores.innerHTML = "";
    grupoColores.hidden = !p.colores;
    if (p.colores) {
      p.colores.forEach(function (c) {
        colores.appendChild(opcion("color", c.nombre, c.nombre, function (v) {
          eleccion.color = v;
          if (c.foto) mostrar(c.foto - 1);
          actualizarPedido();
        }));
      });
    }

    var tallas = document.getElementById("fichaTallas");
    tallas.innerHTML = "";
    tienda.tallas.forEach(function (t) {
      tallas.appendChild(opcion("talla", t.talla, t.talla, function (v) {
        eleccion.talla = v;
        actualizarPedido();
      }));
    });

    /* Si eligió su talla en los filtros, la ficha se abre con esa talla marcada. */
    if (estado.talla) {
      var elegida = document.getElementById("talla-" + estado.talla);
      if (elegida) { elegida.checked = true; eleccion.talla = estado.talla; }
    }

    var entrega = document.getElementById("fichaEntrega");
    if (tieneInmediata(p)) {
      entrega.hidden = false;
      entrega.textContent = p.inmediata === true
        ? "Disponible para entrega inmediata."
        : "Entrega inmediata en talla" + (p.inmediata.length > 1 ? "s " : " ") + p.inmediata.join(", ") + ". Las demás tallas se piden por encargo.";
    } else {
      entrega.hidden = true;
    }

    actualizarPedido();
    ficha.show();
  }

  pedir.addEventListener("click", function (e) {
    if (pedir.getAttribute("aria-disabled") === "true") e.preventDefault();
  });

  /* Guía de tallas y condiciones de encargo: ventanas emergentes sobre la ficha.
     Al cerrarlas se vuelve a la ficha con el modelo, la talla y el color elegidos. */
  function prepararPopup(id) {
    var dlg = document.getElementById(id);
    /* Escape cierra solo la ventana emergente, no la ficha de abajo. */
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "Escape") e.stopPropagation();
    });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.closest(".popup__cerrar, .popup__volver")) cerrarPopup(dlg);
    });
    return dlg;
  }
  function abrirPopup(dlg) {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }
  function cerrarPopup(dlg) {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  }

  var popupTallas = prepararPopup("popupTallas");
  var popupEncargo = prepararPopup("popupEncargo");

  document.getElementById("irTallas").addEventListener("click", function (e) {
    e.preventDefault();
    abrirPopup(popupTallas);
  });

  document.getElementById("irEncargo").addEventListener("click", function (e) {
    e.preventDefault();
    var cuerpo = document.getElementById("popupEncargoCuerpo");
    if (!cuerpo.firstChild) {
      /* Usa el mismo texto de la sección Condiciones, así solo hay un lugar que editar. */
      var origen = document.querySelector("#encargo .plegable__cuerpo");
      Array.prototype.forEach.call(origen.childNodes, function (n) {
        cuerpo.appendChild(n.cloneNode(true));
      });
    }
    abrirPopup(popupEncargo);
  });

  /* El logo (arriba y abajo) lleva al inicio de la página. */
  Array.prototype.forEach.call(document.querySelectorAll('.marca[href="#inicio"]'), function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo(0, 0);
    });
  });

  /* ---------- guía de tallas y enlaces de contacto ---------- */

  ["tablaTallas", "tablaTallasPopup"].forEach(function (idTabla) {
    var tabla = document.getElementById(idTabla);
    tienda.tallas.forEach(function (t) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<th scope=\"row\">" + t.talla + "</th><td>" + t.cm.replace(".", ",") + "</td>";
      tabla.appendChild(tr);
    });
  });

  var consulta = enlaceWhatsApp("Hola, tengo una pregunta sobre el catálogo.");
  ["waGeneral", "waFlotante", "waPie"].forEach(function (id) {
    document.getElementById(id).href = consulta;
  });
  document.getElementById("igPie").href = "https://www.instagram.com/" + tienda.instagram + "/";

  /* La portada se oculta sola mientras no exista assets/img/portada.jpg */
  var portada = document.querySelector(".portada__imagen");
  function sinPortada() {
    document.querySelector(".portada").classList.add("portada--sola");
  }
  if (portada.complete && portada.naturalWidth === 0) sinPortada();
  portada.addEventListener("error", sinPortada);

  pintar();

})();
