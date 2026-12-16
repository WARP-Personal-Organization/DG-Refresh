import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { Post } from "../../../lib/wordpress";
import CartoonCard from "../CartoonCard";
import SectionPager from "../SectionPager";
import { chunk } from "../../../lib/chunk";

// Magazine-style row (editorial asked for the NYT section-front layout): the
// editorial as a text-led lead on the left, the cartoon as the big picture in
// the middle, and opinion columns stacked on the right with photos beside them.

// Opinion columns per page in the right rail.
const OPINION_PER_PAGE = 3;
// Earlier editorials listed under the lead one.
const EDITORIAL_LIST = 2;

interface Props {
  editorialPosts: Post[];
  cartoons: Post[];
  opinionPosts: Post[];
}

// Pinned to Asia/Manila like the other homepage rails — the functions run in
// iad1, so an unpinned date renders a day behind for a PH newsroom.
const formatDate = (s: string) =>
  s
    ? new Date(s).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila",
      })
    : "";

// Byline and date on one line, with the separator drawn only when there are two
// values to separate — an unbylined column would otherwise lead with a stray "·".
const Meta: React.FC<{ author?: string; date: string; className?: string }> = ({
  author,
  date,
  className = "",
}) =>
  author || date ? (
    <p className={`text-xs text-gray-500 font-roboto ${className}`}>
      {author && <span className="text-gray-300">{author}</span>}
      {author && date && <span className="mx-1.5">·</span>}
      {date}
    </p>
  ) : null;

const Kicker: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#fbd203] font-roboto">
    {children}
  </p>
);

/** An opinion column in the right rail: text on the left, square photo on the right. */
const OpinionItem: React.FC<{ post: Post }> = ({ post }) => (
  <Link
    href={`/blog/${post.uid}`}
    className="group flex gap-4 border-b border-[#fbd203] py-5 first:pt-0 last:border-b-0"
  >
    <div className="min-w-0 flex-1">
      <h3 className="text-[1.05rem] font-playfair font-bold leading-snug text-white transition-colors group-hover:text-[#fbd203]">
        {post.data.title}
      </h3>
      {post.data.summary && (
        <p className="mt-1.5 text-sm leading-relaxed text-gray-400 line-clamp-2 font-open-sans">
          {post.data.summary}
        </p>
      )}
      <Meta author={post.data.author} date={formatDate(post.data.published_date)} className="mt-2" />
    </div>
    <div className="relative h-24 w-24 shrink-0 overflow-hidden bg-[#262526] xl:h-28 xl:w-28">
      {post.data.featured_image?.url && (
        <Image
          src={post.data.featured_image.url}
          alt=""
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="112px"
        />
      )}
    </div>
  </Link>
);

export default function EditorialCartoonOpinion({
  editorialPosts,
  cartoons,
  opinionPosts,
}: Props) {
  const lead = editorialPosts[0];
  const earlierEditorials = editorialPosts.slice(1, 1 + EDITORIAL_LIST);

  if (!lead && cartoons.length === 0 && opinionPosts.length === 0) return null;

  return (
    <section className="bg-background py-14 border-t border-default">
      <div className="max-w-7xl mx-auto px-4">
        {/* Same heading style as the other homepage sections. */}
        <div className="mb-8 pb-2 border-b-2 border-[#fbd203]">
          <h2 className="text-2xl lg:text-3xl font-playfair font-bold text-[#fbd203] uppercase tracking-widest">
            Editorial &amp; Opinion
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.75fr_1.2fr] lg:gap-8">
          {/* LEFT — Editorial lead, text only */}
          <div className="flex flex-col justify-center lg:border-r lg:border-[#fbd203] lg:pr-8">
            {lead ? (
              <>
                <Link href={`/blog/${lead.uid}`} className="group block">
                  <Kicker>Editorial</Kicker>
                  <h3 className="text-3xl xl:text-[2.4rem] font-playfair font-bold leading-[1.15] text-white transition-colors group-hover:text-[#fbd203]">
                    {lead.data.title}
                  </h3>
                  {lead.data.summary && (
                    <p className="mt-4 text-[15px] leading-relaxed text-gray-300 line-clamp-5 font-open-sans">
                      {lead.data.summary}
                    </p>
                  )}
                  <Meta date={formatDate(lead.data.published_date)} className="mt-3" />
                </Link>
                {earlierEditorials.length > 0 && (
                  <div className="mt-8 border-t border-[#fbd203]">
                    {earlierEditorials.map((p) => (
                      <Link
                        key={p.id}
                        href={`/blog/${p.uid}`}
                        className="group block border-b border-[#fbd203] py-3"
                      >
                        <span className="block text-[15px] font-playfair font-bold leading-snug text-gray-100 transition-colors group-hover:text-[#fbd203]">
                          {p.data.title}
                        </span>
                        <Meta date={formatDate(p.data.published_date)} className="mt-1" />
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-500">No editorial available.</p>
            )}
          </div>

          {/* MIDDLE — Cartoon, the big picture */}
          <div>
            {cartoons.length > 0 ? (
              <CartoonCard cartoons={cartoons} />
            ) : (
              <p className="text-sm text-gray-500">No cartoons yet.</p>
            )}
          </div>

          {/* RIGHT — Opinion columns */}
          <div className="lg:border-l lg:border-[#fbd203] lg:pl-8">
            <Kicker>Opinion</Kicker>
            {/* Editorial asked for paging here instead of "View All Opinion →",
                so the latest columns can be stepped through in place. */}
            {opinionPosts.length > 0 ? (
              <SectionPager label="opinion columns">
                {chunk(opinionPosts, OPINION_PER_PAGE).map((group, i) => (
                  <div key={i}>
                    {group.map((p) => (
                      <OpinionItem key={p.id} post={p} />
                    ))}
                  </div>
                ))}
              </SectionPager>
            ) : (
              <p className="text-sm text-gray-500">No opinion columns yet.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
