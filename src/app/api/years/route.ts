import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { addYearFolder } from "@/lib/store";

export async function POST(request: Request) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { year?: number };
    const year = Number(body.year);

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json(
        { error: "Year must be an integer between 2000 and 2100." },
        { status: 400 }
      );
    }

    const years = await addYearFolder(year);
    return NextResponse.json({ years });
  } catch {
    return NextResponse.json({ error: "Failed to create year." }, { status: 500 });
  }
}
