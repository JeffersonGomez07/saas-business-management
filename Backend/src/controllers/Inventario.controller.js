import * as inventarioService from "../services/inventario.service.js"

// Traduce errores conocidos a respuestas HTTP correctas.
const responderError = (res, error, mensajeGenerico) => {
  console.error(error);

  if (error?.statusCode && error.statusCode < 500) {
    return res.status(error.statusCode).json({
      message: error.message,
      mensaje: error.message,
    });
  }

  if (error?.number === 2601 || error?.number === 2627) {
    const mensaje = "Ya existe un producto con ese SKU";
    return res.status(409).json({ message: mensaje, mensaje });
  }

  return res.status(500).json({ message: mensajeGenerico, mensaje: mensajeGenerico });
};

export const obtenerInventario = async (req, res) => {
  try{
    const obtenerInventarioResult = await inventarioService.obtenerInventario(req.user.companyId);
    res.json(obtenerInventarioResult);
  }catch(error){
    responderError(res, error, "Error al obtener inventario");
  }
}

export const listadoProductos = async (req, res) => {
  try{
    const listadoProductosResult = await inventarioService.listadoProductos(req.user.companyId);
    res.json(listadoProductosResult);
  }catch(error){
    responderError(res, error, "Error al obtener listado de productos");
  }
}

export const obtenerCategorias = async (req, res) => {
  try{
    const obtenerCategoriasResult = await inventarioService.obtenerCategorias(req.user.companyId);
    res.json(obtenerCategoriasResult);
  }catch(error){
    responderError(res, error, "Error al obtener las categorias");
  }
}

export const eliminarProducto = async (req, res) => {
  try{
    const eliminarProductoResult = await inventarioService.eliminarProducto(req.params.id, req.user.companyId);
    res.json(eliminarProductoResult);
  }catch(error){
    responderError(res, error, "Error al eliminar producto");
  }
}

export const actualizarProducto = async (req, res) => {
  try{
    const actualizarProductoResult = await inventarioService.actualizarProducto(req.params.id, req.body, req.user.companyId);
    res.json(actualizarProductoResult);
  }catch(error){
    responderError(res, error, "Error al actualizar producto");
  }
}

export const agregarProducto = async (req, res) => {
  try{
    const agregarProductoResult = await inventarioService.agregarProducto(req.body, req.user.companyId);
    res.status(201).json(agregarProductoResult);
  }catch(error){
    responderError(res, error, "Error al agregar producto");
  }
}

export const obtenerProveedores = async (req, res) => {
  try{
    const obtenerProveedoresResult = await inventarioService.obtenerProveedores(req.user.companyId);
    res.json(obtenerProveedoresResult);
  }catch(error){
    responderError(res, error, "Error al obtener proveedores");
  }
}