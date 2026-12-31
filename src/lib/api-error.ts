import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

/** Short public id so support can match a user report to server logs. */
export function newErrorId(): string {
  return randomBytes(4).toString("hex");
}

/**
 * Safe JSON error for API routes. Logs full detail server-side; client only gets message + errorId.
 * Never put secrets, tokens, or SQL in `publicMessage`.
 */
export function apiError(
  status: number,
  publicMessage: string,
  detail?: unknown
): NextResponse {
  const errorId = newErrorId();
  const logLine = {
    errorId,
    status,
    publicMessage,
    detail:
      detail instanceof Error
        ? { name: detail.name, message: detail.message, stack: detail.stack }
        : detail,
  };
  console.error("[api-error]", JSON.stringify(logLine));

  return NextResponse.json(
    {
      error: publicMessage,
      errorId,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Error-Id": errorId,
      },
    }
  );
}

export function validationError(
  fieldErrors: Record<string, string[] | undefined>
): NextResponse {
  return NextResponse.json(
    {
      error: "Validation failed",
      fields: fieldErrors,
    },
    { status: 400, headers: { "Cache-Control": "no-store" } }
  );
}
