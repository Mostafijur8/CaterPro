import { GoogleGenAI } from "@google/genai";
import { Router } from "express";

export const chatRouter = Router();


const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});





chatRouter.get("/general", async(req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "GEMINI_API_KEY is missing from server environment",
      });
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
      contents: 'how to make a cake',
    });

    return res.json({ message: response.text });
  } catch (error) {
    console.error("Gemini API error:", error);
    return res.status(502).json({
      success: false,
      message: "Gemini API request failed",
    });
  }
});
