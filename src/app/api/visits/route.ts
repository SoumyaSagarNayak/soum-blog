import { NextResponse } from "next/server";
import { getSiteVisits, incrementSiteVisits } from "@/lib/store";

export async function GET() {
  try {
    const visits = await getSiteVisits();
    return NextResponse.json({ visits });
  } catch {
    return NextResponse.json({ visits: 0 });
  }
}

export async function POST() {
  try {
    const visits = await incrementSiteVisits();
    return NextResponse.json({ visits });
  } catch {
    return NextResponse.json(
      { error: "Failed to record visit." },
      { status: 500 }
    );
  }
}
