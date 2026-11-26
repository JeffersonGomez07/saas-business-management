import * as ventasService from "../services/ventas.service.js"
import { ValidationError } from "../utils/errors.js";

export const ventas = async (req, res) => {
  try{
    const ventasResult = await ventasService.ventas(req.user.companyId);
    res.json(ventasResult);

  }catch(error){
    console.error(error);
    res.status(500).json({
      mensaje:"Error interno del servidor"
    });
  }
}

export const listadoVentas = async (req, res) => {
  try{
    const listadoVentasResult = await ventasService.listadoVentas(req.user.companyId);
    res.json(listadoVentasResult);

  }catch(error){
    console.error(error);
    res.status(500).json({
      mensaje:"Error interno del servidor"
    });
  }
}

export const registrarVenta = async (req, res) => {
  try {
    const resultado = await ventasService.registrarVenta(req.body, req.user.companyId);
    res.status(201).json(resultado);
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error(error);
    res.status(500).json({ message: "No se pudo registrar la venta" });
  }
};

export const obtenerClientes = async (req, res) => {
  try{
    const clientes = await ventasService.obtenerClientes(req.user.companyId);
    res.json(clientes);

  }catch(error){
    console.error(error);
    res.status(500).json({
      mensaje:"Error interno del servidor"
    });
  }
}

export const obtenerProductos = async (req, res) => {
  try{
    const obtenerProductosResult = await ventasService.obtenerProductos(req.user.companyId);
    res.json(obtenerProductosResult);

  }catch(error){
    console.error(error);
    res.status(500).json({
      mensaje:"Error interno del servidor"
    });
  }
}
