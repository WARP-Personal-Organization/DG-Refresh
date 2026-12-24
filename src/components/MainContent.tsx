import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { Post } from "../../lib/wordpress";
import AnimatedHeadline from "./AnimatedHeadline";

interface MainContentProps {
  heroPost?: Post;
  featuredPost?: Post;
  /** Second story in the left column, under the hero. */
  secondaryPost?: Post;
  localposts?: Post;
}

// Hide the "NEWS" default pill — only show a section label when WP gives us
// something more specific than the generic news bucket.
const labelFor = (p: Post): string | null => {
  // Specific province (Negros, Capiz, …) beats the generic "local"/section.
  const candidate = p.data.locality || p.data.subcategory || p.data.category;
  if (!candidate || candidate.toLowerCase() === "news") return null;
  return candidate;
};

const ArticleSeparator: React.FC = () => {
  return (
    <div className="flex items-center justify-center py-2 my-3">
      <div className="flex-1 h-px bg-accent"></div>
      <div className="mx-2">
        <div className="w-1 h-1 bg-accent rounded-full"></div>
      </div>
      <div className="flex-1 h-px bg-accent"></div>
    </div>
  );
};

const MainContent: React.FC<MainContentProps> = ({
  heroPost,
  featuredPost,
  secondaryPost,
  localposts,
}) => {
  if (!heroPost || !featuredPost) {
    return (
      <div className="lg:col-span-3 w-full bg-background">
        <div className="text-center py-12 text-gray-400">Loading...</div>
      </div>
    );
  }

  const heroLabel = labelFor(heroPost);
  const featuredLabel = labelFor(featuredPost);

  return (
    <div className="lg:col-span-3 w-full p-0 m-0">
      {/* === MAIN GRID (40/60 split) === */}
      <div className="grid lg:grid-cols-5 gap-4 lg:gap-6 mt-8">
        {/* === LEFT COLUMN (MAIN HERO STORY - 2/5 width) === */}
        <div className="lg:col-span-2 flex flex-col justify-between h-full">
          <article>
            {heroLabel && (
              <p className="text-accent text-xs font-bold uppercase tracking-wider mb-1">
                {heroLabel}
              </p>
            )}
            <Link href={`/blog/${heroPost.uid}`} className="block group">
              <AnimatedHeadline
                as="h1"
                extraClassName="text-2xl lg:text-3xl font-playfair font-bold leading-snug"
              >
                {heroPost.data.title}
              </AnimatedHeadline>
            </Link>
            {/* Clamped so the column's height stays predictable. The story
                beside it is a fixed-aspect image, and an unusually long
                summary used to push this column past it. */}
            <p className="text-base text-gray-300 mt-2 leading-snug font-sans line-clamp-[8]">
              {heroPost.data.summary}
            </p>
          </article>

          {/* Bottom articles */}
          <div>
            {secondaryPost && (
              <>
                <ArticleSeparator />
                <article className="pt-4">
                  <Link href={`/blog/${secondaryPost.uid}`} className="block group">
                    <div className="flex-1">
                      <p className="text-accent text-xs font-bold uppercase tracking-wider mb-1">
                        {secondaryPost.data.locality || secondaryPost.data.subcategory || secondaryPost.data.category || "News"}
                      </p>
                      <p className="font-bold text-foreground text-base group-hover:text-accent transition-colors font-playfair leading-snug line-clamp-3">
                        {secondaryPost.data.title}
                      </p>
                      {secondaryPost.data.author && (
                        <p className="text-xs text-gray-500 mt-0.5">{secondaryPost.data.author}</p>
                      )}
                    </div>
                  </Link>
                </article>
              </>
            )}

            {localposts && (
              <>
                <ArticleSeparator />
                <article className="pt-4">
                  <Link href={`/blog/${localposts.uid}`} className="block group">
                    <div className="flex-1">
                      <p className="text-accent text-xs font-bold uppercase tracking-wider mb-1">
                        {localposts.data.locality || localposts.data.subcategory || localposts.data.category || "Local"}
                      </p>
                      <p className="font-bold text-foreground text-base group-hover:text-accent transition-colors font-playfair leading-snug line-clamp-3">
                        {localposts.data.title}
                      </p>
                      {localposts.data.author && (
                        <p className="text-xs text-gray-500 mt-0.5">{localposts.data.author}</p>
                      )}
                    </div>
                  </Link>
                </article>
              </>
            )}
          </div>
        </div>

        {/* === RIGHT COLUMN (FEATURED STORY - 3/5 width) === */}
        <div className="lg:col-span-3 relative border-l border-r border-accent lg:px-6">
          <article className="h-full">
            <Link
              href={`/blog/${featuredPost.uid}`}
              className="block group h-full"
            >
              {/* Featured Image */}
              {featuredPost.data.featured_image?.url && (
                <div className="relative w-full aspect-[4/3] mb-3 overflow-hidden rounded-lg">
                  <Image
                    src={featuredPost.data.featured_image.url}
                    alt={
                      featuredPost.data.featured_image.alt || "Featured Story"
                    }
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              )}

              {/* Center Separator */}
              <div className="w-full flex items-center justify-center my-6">
                <div className="flex-1 h-px bg-accent"></div>
                <div className="mx-4">
                  <div className="w-2 h-2 bg-accent transform rotate-45"></div>
                </div>
                <div className="flex-1 h-px bg-accent"></div>
              </div>

              {featuredLabel && (
                <p className="text-accent text-xs font-bold uppercase tracking-wider mb-1 font-sans text-center">
                  {featuredLabel}
                </p>
              )}

              <h2 className="relative pb-3 text-3xl lg:text-4xl font-playfair font-bold text-accent leading-tight max-w-2xl break-words text-center mx-auto group-hover:text-accent/80 transition-colors duration-300">
                {featuredPost.data.title}

                <span className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-0 h-px bg-accent group-hover:w-full transition-all duration-500 ease-out"></span>
                <span className="absolute bottom-[5px] left-1/2 transform -translate-x-1/2 w-0 h-px bg-accent/40 group-hover:w-3/4 transition-all duration-700 delay-100 ease-out"></span>
              </h2>
            </Link>
          </article>
        </div>
      </div>
    </div>
  );
};

export default MainContent;
