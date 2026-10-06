import MarketsPage from "@/components/markets-page"

/**
 * The gallery is edited at /admin, and saving there calls `revalidateTag` so
 * this page updates immediately. This interval is only a backstop: if a tag
 * purge is ever missed, the page still self-heals within five minutes rather
 * than serving a stale build until the next deploy.
 */
export const revalidate = 300

export default function Markets() {
  return <MarketsPage />
}
