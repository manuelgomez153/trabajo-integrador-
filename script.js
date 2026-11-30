"use strict";

/* Limpia y valida los textos obligatorios antes de almacenarlos. */
function textoObligatorio(valor, nombreCampo) {
  if (typeof valor !== "string" || valor.trim() === "") {
    throw new Error(`${nombreCampo} no puede estar vacío.`);
  }

  return valor.trim();
}

/* Genera identificadores únicos para libros y socios. */
function crearId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/*
 * Libro representa un ejemplar de la biblioteca.
 * Sus propiedades privadas solo se consultan o cambian mediante getters y setters.
 */
class Libro {
  #id;
  #titulo;
  #autor;
  #disponible;
  #socioId;

  constructor({
    id = crearId(),
    titulo,
    autor,
    disponible = true,
    socioId = null
  }) {
    this.id = id;
    this.titulo = titulo;
    this.autor = autor;
    this.disponible = disponible;
    this.socioId = socioId;
    this.validarEstado();
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    this.#id = textoObligatorio(valor, "El identificador del libro");
  }

  get titulo() {
    return this.#titulo;
  }

  set titulo(valor) {
    this.#titulo = textoObligatorio(valor, "El título");
  }

  get autor() {
    return this.#autor;
  }

  set autor(valor) {
    this.#autor = textoObligatorio(valor, "El autor");
  }

  get disponible() {
    return this.#disponible;
  }

  set disponible(valor) {
    if (typeof valor !== "boolean") {
      throw new Error("La disponibilidad debe ser verdadera o falsa.");
    }

    this.#disponible = valor;
  }

  get socioId() {
    return this.#socioId;
  }

  set socioId(valor) {
    if (valor !== null && (typeof valor !== "string" || valor.trim() === "")) {
      throw new Error("El socio asociado al libro no es válido.");
    }

    this.#socioId = valor;
  }

  /* Comprueba que el estado de disponibilidad coincida con el socio asignado. */
  validarEstado() {
    if (this.disponible && this.socioId !== null) {
      throw new Error("Un libro disponible no puede tener un socio asignado.");
    }

    if (!this.disponible && this.socioId === null) {
      throw new Error("Un libro prestado debe tener un socio asignado.");
    }
  }

  /* Asigna este libro a un socio, si todavía está disponible. */
  prestarA(socio) {
    if (!(socio instanceof Socio)) {
      throw new Error("El préstamo debe asignarse a un socio válido.");
    }

    if (!this.disponible) {
      throw new Error("Ese libro ya está prestado.");
    }

    this.socioId = socio.id;
    this.disponible = false;
  }

  /* Quita la asociación al socio y deja el libro disponible. */
  devolver() {
    if (this.disponible) {
      throw new Error("Ese libro ya figura como disponible.");
    }

    this.socioId = null;
    this.disponible = true;
  }

  /* Devuelve un objeto simple que puede convertirse a JSON. */
  serializar() {
    return {
      id: this.id,
      titulo: this.titulo,
      autor: this.autor,
      disponible: this.disponible,
      socioId: this.socioId
    };
  }
}

/*
 * Socio representa a un alumno que puede pedir prestados libros.
 * Mantiene los identificadores de sus préstamos activos.
 */
class Socio {
  #id;
  #nombre;
  #curso;
  #librosPrestados;

  constructor({
    id = crearId(),
    nombre,
    curso,
    librosPrestados = []
  }) {
    this.id = id;
    this.nombre = nombre;
    this.curso = curso;
    this.librosPrestados = librosPrestados;
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    this.#id = textoObligatorio(valor, "El identificador del socio");
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    this.#nombre = textoObligatorio(valor, "El nombre");
  }

  set curso(valor) {
    this.#curso = textoObligatorio(valor, "El curso");
  }

  get curso() {
    return this.#curso;
  }

  get librosPrestados() {
    // Devuelve una copia para proteger la lista interna.
    return [...this.#librosPrestados];
  }

  set librosPrestados(identificadores) {
    if (
      !Array.isArray(identificadores) ||
      identificadores.some((id) => typeof id !== "string" || id.trim() === "")
    ) {
      throw new Error("La lista de préstamos del socio no es válida.");
    }

    this.#librosPrestados = [...new Set(identificadores)];
  }

  /* Agrega un libro al registro del socio sin duplicarlo. */
  agregarPrestamo(idLibro) {
    const idValidado = textoObligatorio(idLibro, "El identificador del libro");

    if (!this.#librosPrestados.includes(idValidado)) {
      this.#librosPrestados = [...this.#librosPrestados, idValidado];
    }
  }

  /* Quita un libro devuelto de la lista del socio. */
  quitarPrestamo(idLibro) {
    this.#librosPrestados = this.#librosPrestados.filter(
      (id) => id !== idLibro
    );
  }

  /* Prepara los datos del socio para guardarlos como JSON. */
  serializar() {
    return {
      id: this.id,
      nombre: this.nombre,
      curso: this.curso,
      librosPrestados: this.librosPrestados
    };
  }
}

/*
 * Biblioteca administra las colecciones y aplica las reglas del sistema.
 * Es la clase que coordina los objetos Libro y Socio.
 */
class Biblioteca {
  #libros;
  #socios;
  #maximoPrestamos;

  constructor({
    libros = [],
    socios = [],
    maximoPrestamos = 3
  } = {}) {
    if (!Number.isInteger(maximoPrestamos) || maximoPrestamos < 1) {
      throw new Error("El máximo de préstamos debe ser un entero positivo.");
    }

    this.#libros = [...libros];
    this.#socios = [...socios];
    this.#maximoPrestamos = maximoPrestamos;
    this.validarRelaciones();
  }

  get libros() {
    return [...this.#libros];
  }

  get socios() {
    return [...this.#socios];
  }

  get maximoPrestamos() {
    return this.#maximoPrestamos;
  }

  /*
   * Confirma que cada libro prestado figure también en el socio correspondiente,
   * y que los datos guardados no tengan identificadores repetidos.
   */
  validarRelaciones() {
    const idsLibros = this.#libros.map((libro) => libro.id);
    const idsSocios = this.#socios.map((socio) => socio.id);

    if (new Set(idsLibros).size !== idsLibros.length) {
      throw new Error("Hay identificadores de libros repetidos.");
    }

    if (new Set(idsSocios).size !== idsSocios.length) {
      throw new Error("Hay identificadores de socios repetidos.");
    }

    for (const libro of this.#libros) {
      libro.validarEstado();

      if (!libro.disponible) {
        const socio = this.#socios.find((item) => item.id === libro.socioId);

        if (!socio || !socio.librosPrestados.includes(libro.id)) {
          throw new Error("Hay un préstamo sin un socio válido.");
        }
      }
    }

    for (const socio of this.#socios) {
      if (socio.librosPrestados.length > this.#maximoPrestamos) {
        throw new Error("Un socio supera el máximo de préstamos permitidos.");
      }

      for (const idLibro of socio.librosPrestados) {
        const libro = this.#libros.find((item) => item.id === idLibro);

        if (!libro || libro.disponible || libro.socioId !== socio.id) {
          throw new Error("Los datos guardados tienen un préstamo inconsistente.");
        }
      }
    }
  }

  /* Agrega un libro nuevo y evita que se repita su identificador. */
  agregarLibro(datos) {
    const libro = datos instanceof Libro ? datos : new Libro(datos);

    if (this.#libros.some((item) => item.id === libro.id)) {
      throw new Error("Ya existe un libro con ese identificador.");
    }

    this.#libros.push(libro);
    return libro;
  }

  /* Modifica el título y el autor de un libro existente. */
  modificarLibro(idLibro, cambios) {
    const libro = this.buscarLibro(idLibro);
    const titulo = textoObligatorio(cambios.titulo, "El título");
    const autor = textoObligatorio(cambios.autor, "El autor");

    libro.titulo = titulo;
    libro.autor = autor;
    return libro;
  }

  /* Elimina un libro solamente si está disponible. */
  eliminarLibro(idLibro) {
    const indice = this.#libros.findIndex((libro) => libro.id === idLibro);

    if (indice < 0) {
      throw new Error("No se encontró el libro seleccionado.");
    }

    if (!this.#libros[indice].disponible) {
      throw new Error("No se puede eliminar un libro que está prestado.");
    }

    return this.#libros.splice(indice, 1)[0];
  }

  /* Registra un socio nuevo. */
  agregarSocio(datos) {
    const socio = datos instanceof Socio ? datos : new Socio(datos);

    if (this.#socios.some((item) => item.id === socio.id)) {
      throw new Error("Ya existe un socio con ese identificador.");
    }

    this.#socios.push(socio);
    return socio;
  }

  /* Modifica el nombre y el curso de un socio existente. */
  modificarSocio(idSocio, cambios) {
    const socio = this.buscarSocio(idSocio);
    const nombre = textoObligatorio(cambios.nombre, "El nombre");
    const curso = textoObligatorio(cambios.curso, "El curso");

    socio.nombre = nombre;
    socio.curso = curso;
    return socio;
  }

  /* No permite eliminar socios que todavía tengan libros a su cargo. */
  eliminarSocio(idSocio) {
    const socio = this.buscarSocio(idSocio);

    if (socio.librosPrestados.length > 0) {
      throw new Error("No se puede eliminar un socio con préstamos activos.");
    }

    this.#socios = this.#socios.filter((item) => item.id !== socio.id);
    return socio;
  }

  /* Busca un libro por su identificador o informa si no existe. */
  buscarLibro(idLibro) {
    const libro = this.#libros.find((item) => item.id === idLibro);

    if (!libro) {
      throw new Error("No se encontró el libro seleccionado.");
    }

    return libro;
  }

  /* Busca un socio por su identificador o informa si no existe. */
  buscarSocio(idSocio) {
    const socio = this.#socios.find((item) => item.id === idSocio);

    if (!socio) {
      throw new Error("No se encontró el socio seleccionado.");
    }

    return socio;
  }

  /* Filtra libros por título, autor y estado de disponibilidad. */
  buscarLibros({ texto = "", estado = "todos" } = {}) {
    const consulta = texto.trim().toLocaleLowerCase("es");

    return this.#libros.filter((libro) => {
      const coincideTexto =
        libro.titulo.toLocaleLowerCase("es").includes(consulta) ||
        libro.autor.toLocaleLowerCase("es").includes(consulta);

      const coincideEstado =
        estado === "todos" ||
        (estado === "disponible" && libro.disponible) ||
        (estado === "prestado" && !libro.disponible);

      return coincideTexto && coincideEstado;
    });
  }

  /* Presta un libro y sincroniza los datos del libro y del socio. */
  prestarLibro(idLibro, idSocio) {
    const libro = this.buscarLibro(idLibro);
    const socio = this.buscarSocio(idSocio);

    if (!libro.disponible) {
      throw new Error("Ese libro ya está prestado.");
    }

    if (this.cantidadPrestamosDeSocio(socio.id) >= this.#maximoPrestamos) {
      throw new Error(
        `Cada socio puede tener como máximo ${this.#maximoPrestamos} libros.`
      );
    }

    libro.prestarA(socio);
    socio.agregarPrestamo(libro.id);

    return { libro, socio };
  }

  /* Registra la devolución y actualiza el libro y el socio. */
  devolverLibro(idLibro) {
    const libro = this.buscarLibro(idLibro);

    if (libro.disponible) {
      throw new Error("Ese libro ya está disponible.");
    }

    const socio = this.buscarSocio(libro.socioId);
    socio.quitarPrestamo(libro.id);
    libro.devolver();

    return { libro, socio };
  }

  /* Informa cuántos libros tiene prestados un socio. */
  cantidadPrestamosDeSocio(idSocio) {
    return this.buscarSocio(idSocio).librosPrestados.length;
  }

  /* Calcula los totales para mostrarlos en la interfaz. */
  calcularResumen() {
    return {
      total: this.#libros.length,
      disponibles: this.#libros.filter((libro) => libro.disponible).length,
      prestados: this.#libros.filter((libro) => !libro.disponible).length,
      socios: this.#socios.length
    };
  }

  /* Convierte las instancias en objetos que JSON puede guardar. */
  serializar() {
    return {
      libros: this.#libros.map((libro) => libro.serializar()),
      socios: this.#socios.map((socio) => socio.serializar())
    };
  }

  /* Reconstruye las instancias de clase a partir de los datos guardados. */
  static reconstruir(datos) {
    if (
      !datos ||
      !Array.isArray(datos.libros) ||
      !Array.isArray(datos.socios)
    ) {
      throw new Error("El formato de los datos guardados no es válido.");
    }

    const libros = datos.libros.map((datosLibro) => new Libro(datosLibro));
    const socios = datos.socios.map((datosSocio) => new Socio(datosSocio));

    return new Biblioteca({ libros, socios });
  }
}

/* Clave utilizada por localStorage para guardar los datos de la biblioteca. */
const CLAVE_ALMACENAMIENTO = "biblioteca-escolar-v1";

/* Referencias a los elementos HTML que JavaScript necesita actualizar. */
const elementos = {
  formLibro: document.querySelector("#form-libro"),
  formSocio: document.querySelector("#form-socio"),
  formFiltros: document.querySelector("#form-filtros"),
  buscarLibro: document.querySelector("#buscar-libro"),
  filtroEstado: document.querySelector("#filtro-estado"),
  listaLibros: document.querySelector("#lista-libros"),
  tablaSocios: document.querySelector("#tabla-socios"),
  sinSocios: document.querySelector("#sin-socios"),
  listaPrestamos: document.querySelector("#lista-prestamos"),
  resumenLibros: document.querySelector("#resumen-libros"),
  resumenSocios: document.querySelector("#resumen-socios"),
  aviso: document.querySelector("#aviso"),
  dialogo: document.querySelector("#dialogo-edicion"),
  formEdicion: document.querySelector("#form-edicion")
};

let biblioteca = new Biblioteca();
let temporizadorAviso;

/* Muestra mensajes de éxito o error sin usar ventanas emergentes. */
function mostrarAviso(mensaje, esError = false) {
  window.clearTimeout(temporizadorAviso);
  elementos.aviso.textContent = mensaje;
  elementos.aviso.classList.toggle("error", esError);
  elementos.aviso.classList.add("visible");

  temporizadorAviso = window.setTimeout(() => {
    elementos.aviso.classList.remove("visible");
  }, 4000);
}

/* Guarda el estado actual. Si falla el navegador, el error se comunica. */
function guardarDatos() {
  try {
    const datos = JSON.stringify(biblioteca.serializar());
    window.localStorage.setItem(CLAVE_ALMACENAMIENTO, datos);
  } catch (error) {
    console.error("No se pudieron guardar los datos:", error);
    throw new Error(
      "No se pudieron guardar los datos en este navegador. Revisá sus permisos."
    );
  }
}

/* Recupera los datos y reconstruye los objetos al iniciar la aplicación. */
function cargarDatos() {
  try {
    const contenido = window.localStorage.getItem(CLAVE_ALMACENAMIENTO);

    if (contenido === null) {
      return;
    }

    biblioteca = Biblioteca.reconstruir(JSON.parse(contenido));
  } catch (error) {
    console.error("No se pudieron recuperar los datos:", error);
    biblioteca = new Biblioteca();
    mostrarAviso(
      "Los datos guardados no se pudieron leer; se inició una biblioteca vacía.",
      true
    );
  }
}

/* Crea botones y agrega datos para que los eventos puedan identificarlos. */
function crearBoton(texto, accion, id, clase = "") {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;

  if (clase) {
    boton.className = clase;
  }

  return boton;
}

/* Dibuja las tarjetas de los libros que coinciden con la búsqueda y el filtro. */
function renderizarLibros() {
  const libros = biblioteca.buscarLibros({
    texto: elementos.buscarLibro.value,
    estado: elementos.filtroEstado.value
  });

  const socios = biblioteca.socios;
  elementos.listaLibros.replaceChildren();

  if (libros.length === 0) {
    const mensaje = document.createElement("li");
    mensaje.className = "mensaje-vacio";
    mensaje.textContent = biblioteca.libros.length
      ? "No hay libros que coincidan con ese filtro."
      : "Todavía no hay libros. Podés cargar el primero desde el formulario.";
    elementos.listaLibros.append(mensaje);
  }

  for (const libro of libros) {
    const tarjeta = document.createElement("li");
    tarjeta.className = "libro";

    const encabezado = document.createElement("div");
    encabezado.className = "libro__encabezado";

    const titulo = document.createElement("h3");
    titulo.textContent = libro.titulo;

    const estado = document.createElement("span");
    estado.className = libro.disponible
      ? "estado"
      : "estado estado--prestado";
    estado.textContent = libro.disponible ? "Disponible" : "Prestado";

    encabezado.append(titulo, estado);

    const autor = document.createElement("p");
    autor.textContent = `Autor: ${libro.autor}`;
    tarjeta.append(encabezado, autor);

    if (libro.disponible) {
      const etiqueta = document.createElement("label");
      etiqueta.htmlFor = `socio-${libro.id}`;
      etiqueta.textContent = "Socio que recibe el libro";

      const selector = document.createElement("select");
      selector.id = `socio-${libro.id}`;
      selector.dataset.selectorSocio = "";

      const opcionInicial = document.createElement("option");
      opcionInicial.value = "";
      opcionInicial.textContent = socios.length
        ? "Elegí un socio"
        : "Primero registrá un socio";
      selector.append(opcionInicial);

      for (const socio of socios) {
        const opcion = document.createElement("option");
        opcion.value = socio.id;
        opcion.textContent = `${socio.nombre} · ${socio.curso}`;
        selector.append(opcion);
      }

      const botonPrestar = crearBoton(
        "Prestar",
        "prestar",
        libro.id,
        "boton--principal"
      );
      botonPrestar.disabled = socios.length === 0;

      tarjeta.append(etiqueta, selector, botonPrestar);
    } else {
      const socio = biblioteca.buscarSocio(libro.socioId);
      const detalle = document.createElement("p");
      detalle.textContent = `Lo tiene: ${socio.nombre} · ${socio.curso}`;

      tarjeta.append(
        detalle,
        crearBoton("Devolver", "devolver", libro.id)
      );
    }

    const acciones = document.createElement("div");
    acciones.className = "libro__acciones";
    acciones.append(
      crearBoton("Editar", "editar-libro", libro.id),
      crearBoton("Eliminar", "eliminar-libro", libro.id, "boton--peligro")
    );

    tarjeta.append(acciones);
    elementos.listaLibros.append(tarjeta);
  }

  const resumen = biblioteca.calcularResumen();
  elementos.resumenLibros.textContent =
    `${resumen.total} libros · ${resumen.disponibles} disponibles · ` +
    `${resumen.prestados} prestados`;
}

/* Dibuja la tabla de socios y la cantidad de préstamos que tiene cada uno. */
function renderizarSocios() {
  elementos.tablaSocios.replaceChildren();
  elementos.sinSocios.hidden = biblioteca.socios.length > 0;

  for (const socio of biblioteca.socios) {
    const fila = document.createElement("tr");

    const nombre = document.createElement("td");
    nombre.textContent = socio.nombre;

    const curso = document.createElement("td");
    curso.textContent = socio.curso;

    const cantidad = document.createElement("td");
    cantidad.textContent =
      `${biblioteca.cantidadPrestamosDeSocio(socio.id)} / ` +
      `${biblioteca.maximoPrestamos}`;

    const acciones = document.createElement("td");
    acciones.append(
      crearBoton("Editar", "editar-socio", socio.id),
      crearBoton("Eliminar", "eliminar-socio", socio.id, "boton--peligro")
    );

    fila.append(nombre, curso, cantidad, acciones);
    elementos.tablaSocios.append(fila);
  }

  elementos.resumenSocios.textContent = `${biblioteca.socios.length} socios`;
}

/* Muestra una lista resumida de todos los préstamos activos. */
function renderizarPrestamos() {
  elementos.listaPrestamos.replaceChildren();

  const prestamos = biblioteca.libros.filter((libro) => !libro.disponible);

  if (prestamos.length === 0) {
    const mensaje = document.createElement("li");
    mensaje.className = "mensaje-vacio";
    mensaje.textContent = "No hay préstamos activos.";
    elementos.listaPrestamos.append(mensaje);
    return;
  }

  for (const libro of prestamos) {
    const socio = biblioteca.buscarSocio(libro.socioId);
    const fila = document.createElement("li");
    fila.className = "prestamo";

    const detalle = document.createElement("p");
    detalle.textContent =
      `“${libro.titulo}” está con ${socio.nombre} (${socio.curso}).`;

    fila.append(
      detalle,
      crearBoton("Registrar devolución", "devolver", libro.id)
    );
    elementos.listaPrestamos.append(fila);
  }
}

/* Actualiza todas las vistas de la página. */
function renderizarTodo() {
  renderizarLibros();
  renderizarSocios();
  renderizarPrestamos();
}

/*
 * Ejecuta una acción y vuelve a dibujar la pantalla.
 * Los errores de lógica y de almacenamiento se muestran al usuario.
 */
function ejecutarAccion(accion, mensajeExito) {
  try {
    accion();
    renderizarTodo();

    try {
      guardarDatos();
      mostrarAviso(mensajeExito);
    } catch (error) {
      mostrarAviso(error.message, true);
    }
  } catch (error) {
    mostrarAviso(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al realizar la operación.",
      true
    );
  }
}

/* Completa y abre el diálogo para editar un libro o un socio. */
function abrirEdicion(tipo, id) {
  const esLibro = tipo === "libro";
  const objeto = esLibro
    ? biblioteca.buscarLibro(id)
    : biblioteca.buscarSocio(id);

  elementos.formEdicion.reset();
  document.querySelector("#edicion-id").value = id;
  document.querySelector("#edicion-tipo").value = tipo;
  document.querySelector("#campos-libro").hidden = !esLibro;
  document.querySelector("#campos-socio").hidden = esLibro;
  document.querySelector("#dialogo-titulo").textContent = esLibro
    ? "Editar libro"
    : "Editar socio";

  document.querySelector("#edicion-titulo").required = esLibro;
  document.querySelector("#edicion-autor").required = esLibro;
  document.querySelector("#edicion-nombre").required = !esLibro;
  document.querySelector("#edicion-curso").required = !esLibro;

  if (esLibro) {
    document.querySelector("#edicion-titulo").value = objeto.titulo;
    document.querySelector("#edicion-autor").value = objeto.autor;
  } else {
    document.querySelector("#edicion-nombre").value = objeto.nombre;
    document.querySelector("#edicion-curso").value = objeto.curso;
  }

  elementos.dialogo.showModal();
}

/* Procesa el formulario para agregar un libro. */
elementos.formLibro.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const datos = new FormData(elementos.formLibro);

  ejecutarAccion(() => {
    biblioteca.agregarLibro({
      titulo: datos.get("titulo"),
      autor: datos.get("autor")
    });
    elementos.formLibro.reset();
  }, "Libro agregado correctamente.");
});

/* Procesa el formulario para registrar un socio. */
elementos.formSocio.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const datos = new FormData(elementos.formSocio);

  ejecutarAccion(() => {
    biblioteca.agregarSocio({
      nombre: datos.get("nombre"),
      curso: datos.get("curso")
    });
    elementos.formSocio.reset();
  }, "Socio registrado correctamente.");
});

/* Actualiza los resultados mientras se escribe o cambia el filtro. */
elementos.formFiltros.addEventListener("input", renderizarLibros);
elementos.formFiltros.addEventListener("change", renderizarLibros);
elementos.formFiltros.addEventListener("submit", (evento) => {
  evento.preventDefault();
});

/* Gestiona las acciones de cada tarjeta de libro. */
elementos.listaLibros.addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-accion]");

  if (!boton) {
    return;
  }

  const { accion, id } = boton.dataset;

  if (accion === "editar-libro") {
    abrirEdicion("libro", id);
    return;
  }

  if (accion === "prestar") {
    const selector = boton.parentElement.querySelector(
      "[data-selector-socio]"
    );

    ejecutarAccion(() => {
      biblioteca.prestarLibro(id, selector.value);
    }, "Préstamo registrado correctamente.");
  } else if (accion === "devolver") {
    ejecutarAccion(() => {
      biblioteca.devolverLibro(id);
    }, "Devolución registrada. El libro ya está disponible.");
  } else if (accion === "eliminar-libro") {
    ejecutarAccion(() => {
      biblioteca.eliminarLibro(id);
    }, "Libro eliminado.");
  }
});

/* Gestiona las acciones disponibles para cada socio. */
elementos.tablaSocios.addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-accion]");

  if (!boton) {
    return;
  }

  const { accion, id } = boton.dataset;

  if (accion === "editar-socio") {
    abrirEdicion("socio", id);
  } else if (accion === "eliminar-socio") {
    ejecutarAccion(() => {
      biblioteca.eliminarSocio(id);
    }, "Socio eliminado.");
  }
});

/* También permite devolver un libro desde la lista de préstamos. */
elementos.listaPrestamos.addEventListener("click", (evento) => {
  const boton = evento.target.closest('button[data-accion="devolver"]');

  if (!boton) {
    return;
  }

  ejecutarAccion(() => {
    biblioteca.devolverLibro(boton.dataset.id);
  }, "Devolución registrada. El libro ya está disponible.");
});

/* Guarda los cambios del diálogo de edición. */
elementos.formEdicion.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const id = document.querySelector("#edicion-id").value;
  const tipo = document.querySelector("#edicion-tipo").value;

  ejecutarAccion(() => {
    if (tipo === "libro") {
      biblioteca.modificarLibro(id, {
        titulo: document.querySelector("#edicion-titulo").value,
        autor: document.querySelector("#edicion-autor").value
      });
    } else {
      biblioteca.modificarSocio(id, {
        nombre: document.querySelector("#edicion-nombre").value,
        curso: document.querySelector("#edicion-curso").value
      });
    }

    elementos.dialogo.close();
  }, "Cambios guardados correctamente.");
});

/* Cierra el diálogo sin guardar cambios. */
document.querySelector("#cancelar-edicion").addEventListener("click", () => {
  elementos.dialogo.close();
});

/* Inicia la aplicación: primero recupera los datos y luego dibuja la página. */
cargarDatos();
renderizarTodo();