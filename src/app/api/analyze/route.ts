import { NextResponse } from "next/server";
import { analyzeWithProviderFallback } from "@/lib/ai-provider";
import { AnalyzeRequestPayloadSchema } from "@/lib/schemas";

/**
 * Server-side analysis endpoint.
 * Privacy & security guarantees:
 * - Never logs pasted client messages.
 * - Keeps any AI credentials strictly server-side.
 * - Validates request and AI responses via Zod + Deterministic Quote Verification.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload. Maximum 10,000 characters allowed." },
        { status: 400 }
      );
    }

    const { rawRequest, mode, strictQuoteVerification } = parsed.data;
    const result = await analyzeWithProviderFallback(
      rawRequest,
      mode,
      strictQuoteVerification
    );

    return NextResponse.json({
      ...result,
      aiConfigured: Boolean(
        process.env.AI_API_KEY &&
          (process.env.AI_PROVIDER || "deterministic").toLowerCase() !== "deterministic"
      ),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process analysis request." },
      { status: 400 }
    );
  }
}
