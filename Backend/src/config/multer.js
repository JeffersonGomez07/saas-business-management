import multer from "multer";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { ValidationError } from "../utils/errors.js";

const EXTENSIONES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const carpeta = "uploads/profiles";
fs.mkdirSync(carpeta, { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, carpeta);
  },
  filename(req, file, cb) {
    cb(null, `${randomUUID()}${EXTENSIONES[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (EXTENSIONES[file.mimetype]) return cb(null, true);
    cb(new ValidationError("Solo se permiten imágenes JPG, PNG o WEBP"));
  },
});

export default upload;