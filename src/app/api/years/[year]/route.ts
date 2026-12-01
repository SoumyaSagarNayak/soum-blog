import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { removeYearFolder, renameYearFolder } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ year: string }> }
) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { year } = await context.params;
    const oldYear = Number.parseInt(year, 10);
    const body = (await request.json()) as { newYear?: number };
    const newYear = Number(body.newYear);

    if (
      !Number.isInteger(oldYear) ||
      !Number.isInteger(newYear) ||
      newYear < 2000 ||
      newYear > 2100
    ) {
      return NextResponse.json(
        { error: "Year must be an integer between 2000 and 2100." },
        { status: 400 }
      );
    }

    const result = await renameYearFolder(oldYear, newYear);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to rename year folder." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ year: string }> }
) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { year } = await context.params;
    const parsedYear = Number.parseInt(year, 10);
    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      return NextResponse.json({ error: "Invalid year." }, { status: 400 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      moveToYear?: number;
    };
    const moveToYear =
      body.moveToYear &&
      Number.isInteger(Number(body.moveToYear)) &&
      Number(body.moveToYear) !== parsedYear
        ? Number(body.moveToYear)
        : undefined;

    const result = await removeYearFolder(parsedYear, moveToYear);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to delete year folder." },
      { status: 500 }
    );
  }
}
