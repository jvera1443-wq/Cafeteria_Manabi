const express = require("express");
const fs = require("fs/promises");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const PRODUCTS_FILE = path.join(__dirname, "data", "productos.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

async function leerProductos() {
    const contenido = await fs.readFile(PRODUCTS_FILE, "utf8");
    return JSON.parse(contenido);
}

async function guardarProductos(productos) {
    await fs.writeFile(
        PRODUCTS_FILE,
        `${JSON.stringify(productos, null, 2)}\n`,
        "utf8"
    );
}

function validarProducto(datos) {
    if (!datos || typeof datos !== "object") {
        return {
            valido: false,
            mensaje: "Debes enviar un objeto JSON con nombre y precio."
        };
    }

    const nombre = typeof datos.nombre === "string"
        ? datos.nombre.trim()
        : "";
    // Solo acepta números o texto no vacío: Number(null) y Number("  ") dan 0.
    const esNumero = typeof datos.precio === "number" ||
        (typeof datos.precio === "string" && datos.precio.trim() !== "");
    const precio = esNumero ? Number(datos.precio) : NaN;

    if (!nombre || !Number.isFinite(precio) || precio < 0) {
        return {
            valido: false,
            mensaje: "El nombre es obligatorio y el precio debe ser un número mayor o igual a cero."
        };
    }

    return {
        valido: true,
        producto: { nombre, precio }
    };
}

app.get("/api/productos", async (request, response, next) => {
    try {
        const productos = await leerProductos();
        const textoBusqueda = request.query.buscar
            ? String(request.query.buscar).trim().toLowerCase()
            : "";

        if (!textoBusqueda) {
            return response.json(productos);
        }

        const coincidencias = productos.filter((producto) =>
            producto.nombre.toLowerCase().includes(textoBusqueda)
        );
        response.json(coincidencias);
    } catch (error) {
        next(error);
    }
});

app.get("/api/productos/:id", async (request, response, next) => {
    try {
        const productos = await leerProductos();
        const producto = productos.find(
            (item) => item.id === Number(request.params.id)
        );

        if (!producto) {
            return response.status(404).json({
                error: "Producto no encontrado."
            });
        }

        response.json(producto);
    } catch (error) {
        next(error);
    }
});

app.post("/api/productos", async (request, response, next) => {
    try {
        const validacion = validarProducto(request.body);

        if (!validacion.valido) {
            return response.status(400).json({
                error: validacion.mensaje
            });
        }

        const productos = await leerProductos();
        const nuevoId = productos.length
            ? Math.max(...productos.map((producto) => producto.id)) + 1
            : 1;
        const nuevoProducto = {
            id: nuevoId,
            ...validacion.producto
        };

        productos.push(nuevoProducto);
        await guardarProductos(productos);
        response.status(201).json(nuevoProducto);
    } catch (error) {
        next(error);
    }
});

app.put("/api/productos/:id", async (request, response, next) => {
    try {
        const validacion = validarProducto(request.body);

        if (!validacion.valido) {
            return response.status(400).json({
                error: validacion.mensaje
            });
        }

        const productos = await leerProductos();
        const indice = productos.findIndex(
            (producto) => producto.id === Number(request.params.id)
        );

        if (indice === -1) {
            return response.status(404).json({
                error: "Producto no encontrado."
            });
        }

        productos[indice] = {
            id: productos[indice].id,
            ...validacion.producto
        };
        await guardarProductos(productos);
        response.json(productos[indice]);
    } catch (error) {
        next(error);
    }
});

app.delete("/api/productos/:id", async (request, response, next) => {
    try {
        const productos = await leerProductos();
        const indice = productos.findIndex(
            (producto) => producto.id === Number(request.params.id)
        );

        if (indice === -1) {
            return response.status(404).json({
                error: "Producto no encontrado."
            });
        }

        productos.splice(indice, 1);
        await guardarProductos(productos);
        response.status(204).send();
    } catch (error) {
        next(error);
    }
});

app.use("/api", (request, response) => {
    response.status(404).json({
        error: "Ruta de API no encontrada."
    });
});

app.use((error, request, response, next) => {
    if (error instanceof SyntaxError && error.status === 400) {
        return response.status(400).json({
            error: "El cuerpo de la solicitud no contiene JSON válido."
        });
    }

    console.error(error);
    response.status(500).json({
        error: "Ocurrió un error interno en el servidor."
    });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Servidor disponible en http://localhost:${PORT}`);
    });
}

module.exports = app;

/* Ejemplo de producto
{
  "nombre": "Latte",
  "precio": 3.25
} */
