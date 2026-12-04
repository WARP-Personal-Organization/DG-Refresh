import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { Post } from "../../../lib/wordpress";

interface InitiativeStoriesProps {
  initiativeStories: Post[];
  initiativeTitle: string;
}

const StoryCard = ({ story }: { story: Post }) => (
  <article className="group">
    <Link href={`/blog/${story.uid}`} className="block">
      <div className="h-full">
        {story.data.featured_image?.url && (
          <div className="relative aspect-video mb-4 overflow-hidden">
            <Image
              src={story.data.featured_image.url}
              alt={story.data.featured_image.alt || "Story image"}
              fill
              sizes="(max-width: 1024px) 100vw, 25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}
        <h3 className="text-lg font-playfair font-bold text-foreground leading-tight mb-2 transition-colors duration-200 group-hover:text-accent">
          {story.data.title || "Untitled Article"}
        </h3>
        {story.data.summary && (
          <p className="text-gray-400 text-sm leading-relaxed font-sans">
            {story.data.summary.substring(0, 100)}...
          </p>
        )}
      </div>
    </Link>
  </article>
);

const InitiativeStories: React.FC<InitiativeStoriesProps> = ({
  initiativeStories,
  initiativeTitle,
}) => {
  const initiativeItems = initiativeStories.slice(0, 3);

  return (
    <section className="bg-background py-12">
      <div className="max-w-7xl mx-auto px-4 space-y-16">
        {/* === INITIATIVE STORIES ROW === */}
        {initiativeItems.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:pr-8">
              <div className="mb-4 pb-3 border-b-2 border-[#fbd203]">
                <h2 className="text-4xl font-playfair font-bold text-[#fbd203] uppercase tracking-widest">
                  {initiativeTitle}
                </h2>
              </div>
              <Link
                href={`/${initiativeTitle.toLowerCase()}`}
                className="text-accent font-semibold font-sans hover:underline transition-colors duration-200"
              >
                Explore all Initiatives
              </Link>
            </div>
            {initiativeItems.map((story) => (
              <div key={story.id} className="lg:col-span-1">
                <StoryCard story={story} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default InitiativeStories;
