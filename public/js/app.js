document.addEventListener("DOMContentLoaded", function () {

    // Preguntas frecuentes
    const preguntas = document.querySelectorAll(".pregunta");

    document.querySelectorAll(".respuesta").forEach(function (respuesta) {
        respuesta.hidden = true;
    });

    preguntas.forEach(function (boton) {
        boton.addEventListener("click", function () {
            const id = boton.dataset.respuesta;
            const respuesta = document.getElementById(id);

            if (!respuesta) return;

            const estaAbierta =
                boton.getAttribute("aria-expanded") === "true";

            boton.setAttribute(
                "aria-expanded",
                String(!estaAbierta)
            );
            respuesta.hidden = estaAbierta;
        });
    });


    // Formulario de contacto
    const formulario = document.getElementById("form-contacto");

    if (formulario) {
        formulario.addEventListener("submit", function (evento) {
            evento.preventDefault();

            const nombreInput = document.getElementById("nombre");
            const correoInput = document.getElementById("correo");
            const resultado = document.getElementById("resultado");

            const nombreValido = nombreInput.value.trim() !== "";
            const correoValido =
                correoInput.value.trim() !== "" && correoInput.validity.valid;

            nombreInput.setAttribute("aria-invalid", String(!nombreValido));
            correoInput.setAttribute("aria-invalid", String(!correoValido));

            if (!nombreValido || !correoValido) {
                resultado.textContent =
                    "Error: revisa el nombre y escribe un correo válido.";
                resultado.className = "error";
                (nombreValido ? correoInput : nombreInput).focus();
            } else {
                resultado.textContent =
                    "Datos validados correctamente. Formulario de demostración.";
                resultado.className = "exito";
            }
        });
    }


    // Productos consumidos desde la API
    const listaProductos = document.getElementById("lista-productos");
    const formularioProducto = document.getElementById("form-producto");
    const formularioBuscar = document.getElementById("form-buscar");
    const botonLimpiarBusqueda =
        document.getElementById("limpiar-busqueda");
    const mensajeApi = document.getElementById("mensaje-api");

    function mostrarMensajeApi(mensaje, esError) {
        if (!mensajeApi) return;

        mensajeApi.textContent = mensaje;
        mensajeApi.className = esError ? "error" : "exito";
    }

    async function solicitarApi(url, opciones) {
        const respuesta = await fetch(url, opciones);
        let datos = null;

        if (respuesta.status !== 204) {
            datos = await respuesta.json();
        }

        if (!respuesta.ok) {
            throw new Error(datos?.error || "No se pudo completar la solicitud.");
        }

        return datos;
    }

    function crearCelda(texto) {
        const celda = document.createElement("td");
        celda.textContent = texto;
        return celda;
    }

    function crearBoton(texto, clase, accion) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.textContent = texto;
        boton.className = clase;
        boton.addEventListener("click", accion);
        return boton;
    }

    function renderizarProductos(productos) {
        listaProductos.replaceChildren();

        productos.forEach(function (producto) {
            const fila = document.createElement("tr");
            fila.appendChild(crearCelda(producto.nombre));
            fila.appendChild(crearCelda(`$${producto.precio.toFixed(2)}`));

            const acciones = document.createElement("td");
            acciones.appendChild(crearBoton(
                "Editar",
                "boton boton-pequeno",
                function () {
                    editarProducto(producto);
                }
            ));
            acciones.appendChild(crearBoton(
                "Eliminar",
                "boton boton-pequeno boton-peligro",
                function () {
                    eliminarProducto(producto);
                }
            ));
            fila.appendChild(acciones);
            listaProductos.appendChild(fila);
        });
    }

    async function cargarProductos(textoBusqueda) {
        if (!listaProductos) return;

        try {
            const parametros = textoBusqueda
                ? `?buscar=${encodeURIComponent(textoBusqueda)}`
                : "";
            const productos = await solicitarApi(
                `/api/productos${parametros}`
            );
            renderizarProductos(productos);

            if (productos.length === 0) {
                mostrarMensajeApi(
                    "No se encontraron productos con ese nombre.",
                    true
                );
            } else {
                mostrarMensajeApi(
                    textoBusqueda
                        ? `${productos.length} producto(s) encontrado(s).`
                        : "Productos cargados desde la API.",
                    false
                );
            }
        } catch (error) {
            mostrarMensajeApi(error.message, true);
        }
    }

    async function editarProducto(producto) {
        const nombre = window.prompt("Nuevo nombre:", producto.nombre);
        const precioTexto = window.prompt(
            "Nuevo precio:",
            String(producto.precio)
        );

        if (nombre === null || precioTexto === null) return;

        try {
            await solicitarApi(`/api/productos/${producto.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre: nombre,
                    precio: precioTexto
                })
            });
            await cargarProductos();
            mostrarMensajeApi("Producto actualizado.", false);
        } catch (error) {
            mostrarMensajeApi(error.message, true);
        }
    }

    async function eliminarProducto(producto) {
        if (!window.confirm(`¿Eliminar ${producto.nombre}?`)) return;

        try {
            await solicitarApi(`/api/productos/${producto.id}`, {
                method: "DELETE"
            });
            await cargarProductos();
            mostrarMensajeApi("Producto eliminado.", false);
        } catch (error) {
            mostrarMensajeApi(error.message, true);
        }
    }

    if (formularioProducto) {
        formularioProducto.addEventListener("submit", async function (evento) {
            evento.preventDefault();

            const nombre = document
                .getElementById("nombre-producto")
                .value.trim();
            const precio =
                document.getElementById("precio-producto").value;

            try {
                await solicitarApi("/api/productos", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ nombre, precio })
                });
                formularioProducto.reset();
                await cargarProductos();
                mostrarMensajeApi("Producto agregado.", false);
            } catch (error) {
                mostrarMensajeApi(error.message, true);
            }
        });
    }

    if (formularioBuscar) {
        formularioBuscar.addEventListener("submit", async function (evento) {
            evento.preventDefault();

            const textoBusqueda =
                document.getElementById("buscar-producto").value.trim();

            if (!textoBusqueda) {
                await cargarProductos();
                return;
            }

            await cargarProductos(textoBusqueda);
        });
    }

    if (botonLimpiarBusqueda) {
        botonLimpiarBusqueda.addEventListener("click", async function () {
            document.getElementById("buscar-producto").value = "";
            await cargarProductos();
        });
    }

    cargarProductos();

});
