# Café Manabí

Aplicación web estática con un servidor Express y una API REST para gestionar
productos.

## Ejecutar

```bash
npm install
npm start
```

Abrir `http://localhost:3000`.

## API

- `GET /api/productos`: obtiene todos los productos.
- `GET /api/productos?buscar=texto`: busca productos por nombre.
- `GET /api/productos/:id`: obtiene un producto.
- `POST /api/productos`: crea un producto.
- `PUT /api/productos/:id`: modifica un producto.
- `DELETE /api/productos/:id`: elimina un producto.

Las páginas, estilos y scripts están en `public/`. Los datos se guardan en `data/productos.json`. Las operaciones `POST` y `PUT`
validan que el nombre no esté vacío y que el precio sea un número mayor o igual
a cero.