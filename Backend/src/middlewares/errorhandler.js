export const errorHandler = (err, req, res, next) => {
  console.error(err);

  const status = err.statusCode ?? err.status ?? 500;

  res.status(status).json({
    message: status >= 500 ? "Error interno del servidor" : err.message,
  });
};