import { notFound } from "next/navigation";
import { DirectorsPage } from "@/components/LeaderViews";
import { LEADERS, SHOW_LEADERSHIP } from "@/data/site";
import { pageMetadata } from "@/lib/seo";

// While every leader is hidden (HIDDEN_LEADERS in src/data/site.ts) this page is a 404.
export const metadata = SHOW_LEADERSHIP
  ? pageMetadata({
      title: "Our Directors — Leadership of Axis Agro International",
      description: `Meet the leadership of Axis Agro International: ${LEADERS.map((l) => `${l.name} (${l.short})`).join(" and ")}.`,
      path: "/company/directors",
      image: "/images/uganda-hills.webp",
    })
  : { title: "Page not found", robots: { index: false } };

export default function Page() {
  if (!SHOW_LEADERSHIP) notFound();
  return <DirectorsPage />;
}
