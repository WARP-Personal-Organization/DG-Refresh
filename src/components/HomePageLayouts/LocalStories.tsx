import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { Post } from "../../../lib/wordpress";
import { fullPages } from "../../../lib/chunk";
import AnimatedHeadline from "../AnimatedHeadline";
import SectionPager from "../SectionPager";

const STORIES_PER_PAGE = 4;

interface LocalStoriesProps {
  stories: Post[];
  title: string;
}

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

// One page: a lead story with its photo, and the rest listed beside it.
const StoriesPage: React.FC<{ stories: Post[] }> = ({ stories }) => {
  const [mainStory, ...otherStories] = stories;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-x-8">
      {/* Main Story Area (Left Side) */}
      <div className="lg:col-span-8 mb-8 lg:mb-0">
        <article className="group h-full">
          <Link href={`/blog/${mainStory.uid}`} className="block h-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
              {/* Text Content */}
              <div className="flex flex-col">
                <div className="flex-grow">
                  <AnimatedHeadline
                    as="h3"
                    extraClassName="text-3xl text-accent font-playfair font-bold -mt-4"
                  >
                    {mainStory.data.title || "Untitled Article"}
                  </AnimatedHeadline>
                  {mainStory.data.summary && (
                    <p className="text-gray-300 mt-4 text-sm leading-relaxed font-sans">
                      {mainStory.data.summary}
                    </p>
                  )}
                </div>
                {/* No "Staff" placeholder — editorial asked that a story with
                    no byline simply show nothing. The divider goes with it,
                    but the publish date stands on its own. */}
                {(mainStory.data.author ||
                  formatDate(mainStory.data.published_date)) && (
                  <div className="mt-4 pt-2 border-t border-default flex items-center gap-2">
                    {mainStory.data.author && (
                      <span className="text-xs font-medium text-gray-400 font-sans">
                        {mainStory.data.author}
                      </span>
                    )}
                    {mainStory.data.author &&
                      formatDate(mainStory.data.published_date) && (
                        <span className="text-xs text-gray-600">•</span>
                      )}
                    {formatDate(mainStory.data.published_date) && (
                      <span className="text-xs text-gray-400 font-open-sans">
                        {formatDate(mainStory.data.published_date)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Image */}
              {mainStory.data.featured_image?.url && (
                <div className="relative w-full h-full min-h-[350px]">
                  <Image
                    src={mainStory.data.featured_image.url}
                    alt={mainStory.data.featured_image.alt || "Story image"}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
          </Link>
        </article>
      </div>

      {/* Secondary Stories List (Right Side) */}
      <div className="lg:col-span-4 lg:border-l lg:border-default lg:pl-8">
        <div className="space-y-6">
          {otherStories.map((story) => (
            <article key={story.id} className="group">
              <Link href={`/blog/${story.uid}`} className="block">
                <h4 className="text-base font-playfair font-bold text-foreground uppercase transition-colors duration-200 group-hover:text-accent">
                  {story.data.title || "Untitled Article"}
                </h4>
                {(story.data.author ||
                  formatDate(story.data.published_date)) && (
                  <div className="mt-2 pt-2 border-t border-default flex items-center gap-2">
                    {story.data.author && (
                      <span className="text-xs font-medium text-gray-400 font-sans">
                        By {story.data.author}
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
          ))}
        </div>
      </div>
    </div>
  );
};

const LocalStories: React.FC<LocalStoriesProps> = ({ stories, title }) => {
  if (!stories || stories.length === 0) {
    return null;
  }

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8 pb-3 border-b-2 border-[#fbd203]">
        <h2 className="text-4xl font-playfair font-bold text-[#fbd203] uppercase tracking-widest">
          {title}
        </h2>
      </div>

      <SectionPager label={`${title.toLowerCase()} stories`}>
        {fullPages(stories, STORIES_PER_PAGE).map((page) => (
          <StoriesPage key={page[0].id} stories={page} />
        ))}
      </SectionPager>
    </section>
  );
};

export default LocalStories;
