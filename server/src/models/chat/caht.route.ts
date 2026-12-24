import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  cancelPendingAction,
  confirmPendingAction,
  generateGeneralGeminiText,
  runAgentChat,
} from "../../services/aiAgent.service.js";
import { AppError, asyncHandler, getParam, sendSuccess } from "../../utils/http.js";

export const chatRouter = Router();

const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
const CONFIRMATION_ID_PATTERN = /^cfm_[a-f0-9-]{36}$/i;

function getConfirmationId(value: unknown): string {
  const id = typeof value === "string" ? value.trim() : "";
  if (!CONFIRMATION_ID_PATTERN.test(id)) {
    throw new AppError(400, "Invalid confirmation ID");
  }
  return id;
}

chatRouter.get("/general", async (_req, res) => {
  try {
    const text = await generateGeneralGeminiText();
    return res.json({ message: text });
  } catch (error) {
    console.error("Gemini API error:", error);
    const statusCode = error instanceof AppError ? error.statusCode : 502;
    const message = error instanceof AppError ? error.message : "Gemini API request failed";
    return res.status(statusCode).json({ success: false, message });
  }
});

chatRouter.post(
  "/chat",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body =
      req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const question =
      typeof body.question === "string" ? body.question.trim().slice(0, 500) : "";

    if (!question) {
      throw new AppError(400, "Question is required");
    }

    // Identity and role come exclusively from the verified JWT/session user.
    // Any role or userId fields sent in the request body are ignored.
    const rawConversationId =
      typeof body.conversationId === "string" ? body.conversationId.trim() : "";
    const conversationId = CONVERSATION_ID_PATTERN.test(rawConversationId)
      ? rawConversationId
      : undefined;

    const result = await runAgentChat({
      user: req.user!,
      question,
      conversationId,
    });

    return sendSuccess(res, result);
  }),
);

chatRouter.post(
  "/actions/:confirmationId/confirm",
  requireAuth,
  asyncHandler(async (req, res) => {
    const confirmationId = getConfirmationId(getParam(req, "confirmationId"));
    const result = await confirmPendingAction(req.user!, confirmationId);
    return sendSuccess(res, result.data, { message: result.message });
  }),
);

chatRouter.post(
  "/actions/:confirmationId/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {
    const confirmationId = getConfirmationId(getParam(req, "confirmationId"));
    const result = await cancelPendingAction(req.user!, confirmationId);
    return sendSuccess(
      res,
      { confirmationId, cancelled: true },
      { message: result.message },
    );
  }),
);
