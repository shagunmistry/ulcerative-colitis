import { buildFeedXml } from "@/lib/feed";
import { LAST_CHECKED } from "@uc/evidence";
import { SITE_URL } from "../../lib";

export function GET() {
  const xml = buildFeedXml(SITE_URL, `${LAST_CHECKED}T00:00:00Z`);

  return new Response(xml, {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
    },
  });
}
