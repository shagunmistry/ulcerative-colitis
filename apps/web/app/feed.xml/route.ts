import { buildFeedXml } from "@/lib/feed";
import { SITE_URL } from "../../lib";

export function GET() {
  const xml = buildFeedXml(SITE_URL, new Date().toISOString());

  return new Response(xml, {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
    },
  });
}
