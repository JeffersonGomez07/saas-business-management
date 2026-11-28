import routes from "express";
import { obtenerInventario, listadoProductos, obtenerCategorias, eliminarProducto, actualizarProducto, agregarProducto, obtenerProveedores } from "../controllers/Inventario.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { requireRole, ROLES } from "../middlewares/roles.middleware.js";

const router = routes.Router();
router.use(verifyToken);

// Los roles que pueden modificar el catálogo y el inventario
const puedeGestionar = requireRole(ROLES.OWNER, ROLES.ADMIN);

// Lectura: cualquier usuario autenticado de la empresa
router.get("/inventario", obtenerInventario);
router.get("/categorias", obtenerCategorias);
router.get("/listado-productos", listadoProductos);
router.get("/proveedores", obtenerProveedores);

// Escritura: solo propietario y administrador
router.delete("/productos/:id", puedeGestionar, eliminarProducto);
router.put("/productos/:id", puedeGestionar, actualizarProducto);
router.post("/productos", puedeGestionar, agregarProducto);

export default router;