import { getArchiveData, getSiteVisits } from "@/lib/store";
import { isOwnerAuthenticated } from "@/lib/auth";
import { BlogArchive } from "@/components/BlogArchive";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ years, posts }, isOwner, visits] = await Promise.all([
    getArchiveData(),
    isOwnerAuthenticated(),
    getSiteVisits(),
  ]);

  return (
    <BlogArchive
      initialYears={years}
      initialPosts={posts}
      initialIsOwner={isOwner}
      initialVisits={visits}
    />
  );
}
