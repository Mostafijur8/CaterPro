import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import Package from "../package.model.js";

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

chatRouter.post("/chat", async (req, res) => {
  try {
    const question = typeof req.body?.question === "string"
      ? req.body.question.trim().slice(0, 500)
      : "";

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "GEMINI_API_KEY is missing from server environment",
      });
    }

    if (!question) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

    const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const words = question
      .split(/\s+/)
      .map((word: string) => escapeRegex(word))
      .filter((word: string) => word.length > 2)
      .slice(0, 8);

    const searchFilter: Record<string, unknown> = { isActive: true };

    if (words.length > 0) {
      const patterns = words.map((word: string) => new RegExp(word, "i"));
      searchFilter.$or = [
        { name: { $in: patterns } },
        { description: { $in: patterns } },
        { category: { $in: patterns } },
        { menuItems: { $in: patterns } },
      ];
    }

    let packages = await Package.find(searchFilter)
      .sort({ createdAt: -1 })
      .limit(12)
      .select("name description category pricePerPerson minGuests menuItems additionalInfo")
      .lean();

    if (packages.length === 0) {
      packages = await Package.find({ isActive: true })
        .sort({ createdAt: -1 })
        .limit(12)
        .select("name description category pricePerPerson minGuests menuItems additionalInfo")
        .lean();
    }

    const packageContext = packages.length
      ? packages.map((item, index) => (
          `${index + 1}. ${item.name} | Category: ${item.category} | ` +
          `Price: ৳${item.pricePerPerson} per person | Minimum guests: ${item.minGuests} | ` +
          `Description: ${item.description} | Menu: ${Array.isArray(item.menuItems) ? item.menuItems.join(", ") : "Not specified"} | ` +
          `Additional info: ${item.additionalInfo || "None"}`
        )).join("\n")
      : "No active catering packages are currently available.";

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
      contents: [
        "You are CaterPro's catering assistant.",
        "Recommend only from the real active packages provided below.",
        "If no package matches the question, say that clearly and suggest the closest available option.",
        "Be concise, helpful, and mention price per person and minimum guests.",
        "Do not invent packages, prices, menu items, or availability.",
        "",
        "Available package context:",
        packageContext,
        "",
        `Customer question: ${question}`,
      ].join("\n"),
    });

    return res.json({
      success: true,
      data: {
        reply: response.text,
        packages,
      },
    });
  } catch (error) {
    console.error("Gemini chat error:", error);
    return res.status(502).json({
      success: false,
      message: "Gemini API request failed",
    });
  }
});
