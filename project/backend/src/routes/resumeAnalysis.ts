import express from "express";
import multer from "multer";
import { runModel } from "../utils/resumeModel";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() }); // keeps file in memory

// POST /api/resume-analysis
router.post("/", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const result = await runModel(req.file.buffer);
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to analyze resume" });
  }
});

export default router;