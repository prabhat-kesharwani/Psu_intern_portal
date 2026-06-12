import express from "express";
import { getBotResponse } from "../utils/chatbotLogic";

const router = express.Router();

router.post("/chat", (req, res) => {
  const { message } = req.body;

  const reply = getBotResponse(message);

  res.json({ reply });
});

export default router;