import { notFound } from "next/navigation";
import { getArchiveData } from "@/lib/store";
import { isOwnerAuthenticated } from "@/lib/auth";
import { YearArchiveView } from "@/components/YearArchiveView";

export const dynamic = "force-dynamic";

export default async function YearPage({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  const { year: yearParam } = await params;
  const parsedYear = Number.parseInt(yearParam, 10);

  if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
    notFound();
  }

  const [{ years, posts }, isOwner] = await Promise.all([
    getArchiveData(),
    isOwnerAuthenticated(),
  ]);

  if (!years.includes(parsedYear)) {
    notFound();
  }

  return (
    <YearArchiveView
      year={parsedYear}
      initialYears={years}
      initialPosts={posts}
      initialIsOwner={isOwner}
    />
  );
}
