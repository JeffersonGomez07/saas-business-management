import { Router } from "express";
import { chat } from "../controllers/ai.controller.js";

export const createAiRouter = (controller = chat) => {
  const router = Router();
  router.post("/chat", controller);
  return router;
};

export default createAiRouter();
