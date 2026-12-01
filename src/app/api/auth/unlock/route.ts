import { NextResponse } from "next/server";
import {
  createSessionToken,
  OWNER_COOKIE_NAME,
  verifyPassphrase,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { passphrase?: string };
    const passphrase = body.passphrase ?? "";

    if (!verifyPassphrase(passphrase)) {
      return NextResponse.json(
        { error: "Invalid passphrase." },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    if (!token) {
      return NextResponse.json(
        { error: "OWNER_PASSPHRASE is not configured on the server." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({ unlocked: true });
    response.cookies.set(OWNER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
