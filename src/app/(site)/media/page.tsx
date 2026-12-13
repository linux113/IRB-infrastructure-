import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import MediaExplorer from "@/components/MediaExplorer";
import { listNews } from "@/lib/repo";

export const metadata: Metadata = { title: "Media & News", description: "Latest news, press releases, media coverage, awards, photo gallery and corporate videos." };

export default function Media() {
  return (
    <>
      <PageHero title="Media & News" headline="Stay Connected With Us" image="/images/project-hills.jpg" text="Company announcements, press releases, awards and stories from our projects." />
      <section className="section pt-2"><div className="container-x"><MediaExplorer news={listNews(100)} /></div></section>
    </>
  );
}
