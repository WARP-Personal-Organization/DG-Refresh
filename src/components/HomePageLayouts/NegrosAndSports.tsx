// Historically rendered both Negros and Sports together. Negros now lives in its
// own LocalStories-style block on the homepage to keep section layouts uniform;
// this component is the Sports + supplement + lotto sidebar combo, with the
// Nation row running full width underneath.
import { PublicationCard } from "@/components/PublicationCard";
import Image from "next/image";
import Link from "next/link";
import { fullPages } from "../../../lib/chunk";
import SectionPager from "../SectionPager";
import type { PaperEdition, Post, Publication } from "../../../lib/wordpress";

// Publish date on homepage cards, as on the old site. Pinned to Asia/Manila so
// it doesn't render a day off for a PH newsroom when the server is elsewhere —
// the functions run in iad1.
const formatDate = (s: string) =>
  s
    ? new Date(s).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila",
      })
    : "";

interface RegionalStoriesProps {
  sportsStories: Post[];
  nationStories: Post[];
  supplement?: Publication | null;
  supplementEditions?: PaperEdition[];
}

const EMPTY_EDITIONS: PaperEdition[] = [];

const SPORTS_PER_PAGE = 4;
const NATION_PER_PAGE = 3;

const StoryCard = ({ story, label }: { story: Post; label?: string }) => (
  <article className="group">
    <Link href={`/blog/${story.uid}`} className="block">
      {story.data.featured_image?.url && (
        <div className="relative aspect-[16/10] mb-4">
          <Image
            src={story.data.featured_image.url}
            alt={
              story.data.featured_image.alt || "Story image"
            }
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
      )}
      <p className="text-accent text-xs font-semibold uppercase mb-1 font-sans">
        {label ?? (story.data.subcategory || story.data.category || "Sports")}
      </p>
      <h4 className="text-lg font-playfair font-bold text-foreground leading-tight transition-colors duration-200 group-hover:text-accent">
        {story.data.title || "Untitled Article"}
      </h4>
      {/* Byline and date were missing here while every other
          homepage section had them — Editorial flagged it.
          The separator shows only between two values. */}
      {(story.data.author ||
        formatDate(story.data.published_date)) && (
        <div className="flex items-center gap-2 mt-1">
          {story.data.author && (
            <span className="text-xs font-medium text-gray-400 font-sans">
              {story.data.author}
            </span>
          )}
          {story.data.author &&
            formatDate(story.data.published_date) && (
              <span className="text-xs text-gray-600">•</span>
            )}
          {formatDate(story.data.published_date) && (
            <span className="text-xs text-gray-400 font-open-sans">
              {formatDate(story.data.published_date)}
            </span>
          )}
        </div>
      )}
    </Link>
  </article>
);

export default function NegrosAndSportsStories({
  sportsStories,
  nationStories,
  supplement,
  supplementEditions = EMPTY_EDITIONS,
}: RegionalStoriesProps) {
  if (sportsStories.length === 0 && nationStories.length === 0) {
    return null;
  }

  return (
    <section className="bg-background py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 lg:gap-x-12">
          {/* === LEFT COLUMN (MAIN CONTENT) === */}
          <div className="lg:col-span-2 mb-10 lg:mb-0">
            {/* --- Sports Section --- */}
            {sportsStories.length > 0 && (
              <div>
                <div className="mb-8 pb-3 border-b-2 border-[#fbd203]">
                  <h2 className="text-4xl font-playfair font-bold text-[#fbd203] uppercase tracking-widest">
                    SPORTS
                  </h2>
                </div>
                <SectionPager label="sports stories">
                  {fullPages(sportsStories, SPORTS_PER_PAGE).map((page) => (
                    <div
                      key={page[0].id}
                      className="grid grid-cols-1 md:grid-cols-2 gap-8"
                    >
                      {page.map((story) => (
                        <StoryCard key={story.id} story={story} />
                      ))}
                    </div>
                  ))}
                </SectionPager>
              </div>
            )}
          </div>

          {/* === RIGHT COLUMN (SIDEBAR) === */}
          <div className="lg:col-span-1">
            {/* Supplement card */}
            <div>
              <PublicationCard
                title="Supplement"
                imageUrl={supplement?.imageUrl || "/Supplement.PNG"}
                link={supplement?.link || "/"}
                embedSrc={supplement?.embedSrc}
                pdfUrl={supplement?.pdfUrl}
                content={supplement?.content}
                editions={supplementEditions}
              />
            </div>

            {/* Lotto banner */}
            <a
              href="https://www.pcso.gov.ph/"
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-4 block overflow-hidden rounded-lg transition-opacity hover:opacity-90"
              aria-label="PCSO Lotto Results"
            >
              <Image
                src="https://old.dailyguardian.com.ph/wp-content/uploads/2026/03/PCSO-lets-play-lottoxx.webp"
                alt="PCSO — Let's Play Lotto"
                width={700}
                height={180}
                className="w-full h-auto"
                sizes="(max-width: 1024px) 100vw, 33vw"
              />
            </a>

          </div>
        </div>

        {/* === NATION ROW === */}
        {nationStories.length > 0 && (
          <div className="mt-12">
            <div className="mb-8 pb-3 border-b-2 border-[#fbd203]">
              <h2 className="text-4xl font-playfair font-bold text-[#fbd203] uppercase tracking-widest">
                NATION
              </h2>
            </div>
            <SectionPager label="nation stories">
              {fullPages(nationStories, NATION_PER_PAGE).map((page) => (
                <div
                  key={page[0].id}
                  className="grid grid-cols-1 md:grid-cols-3 gap-8"
                >
                  {page.map((story) => (
                    <StoryCard key={story.id} story={story} label="Nation" />
                  ))}
                </div>
              ))}
            </SectionPager>
          </div>
        )}
      </div>
    </section>
  );
}
