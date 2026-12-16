import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { Post } from "../../../lib/wordpress";
import CartoonCard from "../CartoonCard";
import SectionPager from "../SectionPager";
import { chunk } from "../../../lib/chunk";

// Columns shown per page in the Opinion rail. Three, not four, so the Opinion
// column ends level with Editorial (featured + three earlier editorials) and
// Cartoon (cartoon + thumbnail strip) instead of running far below them.
const OPINION_PER_PAGE = 3;
// Earlier editorials listed under the featured one.
const EDITORIAL_LIST = 3;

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
// values to separate — an unbylined column would otherwise lead with a stray
// "·". Same shape as the Opinion cards on /opinion.
const Meta: React.FC<{ author?: string; date: string; className?: string }> = ({
  author,
  date,
  className = "",
}) =>
  author || date ? (
    <p className={`text-xs text-gray-500 font-open-sans ${className}`}>
      {author && <span className="text-gray-400">{author}</span>}
      {author && date && <span className="mx-1.5">·</span>}
      {date}
    </p>
  ) : null;

// Same heading style as the other homepage sections.
const SectionHeading: React.FC<{ label: string }> = ({ label }) => (
  <div className="mb-6 pb-2 border-b-2 border-[#fbd203]">
    <h2 className="text-2xl lg:text-3xl font-playfair font-bold text-[#fbd203] uppercase tracking-widest">
      {label}
    </h2>
  </div>
);

/**
 * The lead item of a column: a 16:10 picture and a headline, styled the same
 * in all three columns so their tops line up.
 */
const Featured: React.FC<{
  post: Post;
  kicker: string;
  meta: React.ReactNode;
  summary?: boolean;
}> = ({ post, kicker, meta, summary }) => (
  <Link href={`/blog/${post.uid}`} className="group block">
    <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-lg bg-[#262526] ring-1 ring-white/5">
      {post.data.featured_image?.url && (
        <Image
          src={post.data.featured_image.url}
          alt={post.data.featured_image.alt || post.data.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 1024px) 100vw, 33vw"
        />
      )}
      <span className="absolute left-3 top-3 rounded-sm bg-[#fbd203] px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-black font-roboto">
        {kicker}
      </span>
    </div>
    <h3 className="text-xl lg:text-[1.35rem] font-playfair font-bold leading-snug text-white transition-colors group-hover:text-[#fbd203]">
      {post.data.title}
    </h3>
    {meta}
    {summary && post.data.summary && (
      <p className="mt-2 text-sm leading-relaxed text-gray-400 line-clamp-2 font-open-sans">
        {post.data.summary}
      </p>
    )}
  </Link>
);

/** A row under the featured item: small picture, headline, byline. */
const ListItem: React.FC<{ post: Post; author?: string }> = ({ post, author }) => (
  <Link
    href={`/blog/${post.uid}`}
    className="group flex gap-3 border-t border-white/10 py-3"
  >
    <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-[#262526] ring-1 ring-white/5">
      {post.data.featured_image?.url && (
        <Image
          src={post.data.featured_image.url}
          alt=""
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="96px"
        />
      )}
    </span>
    <span className="min-w-0">
      <span className="block text-[15px] font-playfair font-bold leading-snug text-gray-100 transition-colors group-hover:text-[#fbd203] line-clamp-2">
        {post.data.title}
      </span>
      <Meta author={author} date={formatDate(post.data.published_date)} className="mt-1" />
    </span>
  </Link>
);

export default function EditorialCartoonOpinion({
  editorialPosts,
  cartoons,
  opinionPosts,
}: Props) {
  const banner = editorialPosts[0];
  const earlierEditorials = editorialPosts.slice(1, 1 + EDITORIAL_LIST);
  const opinionFeatured = opinionPosts[0];
  // Everything after the featured column, not just the next page — the pager
  // below turns the remainder into pages rather than truncating it.
  const opinionRest = opinionPosts.slice(1);

  if (!banner && cartoons.length === 0 && opinionPosts.length === 0)
    return null;

  return (
    <section className="bg-background py-14 border-t border-default">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.5fr_1fr] lg:gap-10">
          {/* LEFT — Editorial */}
          <div>
            <SectionHeading label="Editorial" />
            {banner ? (
              <>
                <Featured
                  post={banner}
                  kicker="The DG View"
                  summary
                  meta={
                    <Meta
                      date={formatDate(banner.data.published_date)}
                      className="mt-2 uppercase tracking-wider"
                    />
                  }
                />
                {earlierEditorials.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500 font-roboto">
                      Earlier editorials
                    </p>
                    {earlierEditorials.map((p) => (
                      <ListItem key={p.id} post={p} />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-gray-500 text-sm">
                No editorial available.
              </div>
            )}
          </div>

          {/* MIDDLE — Cartoon */}
          <div>
            <SectionHeading label="Cartoon" />
            {cartoons.length > 0 ? (
              <CartoonCard cartoons={cartoons} />
            ) : (
              <div className="text-gray-500 text-sm">No cartoons yet.</div>
            )}
          </div>

          {/* RIGHT — Opinion */}
          <div>
            <SectionHeading label="Opinion" />
            {opinionFeatured && (
              <Featured
                post={opinionFeatured}
                kicker="Opinion"
                meta={
                  <Meta
                    author={opinionFeatured.data.author}
                    date={formatDate(opinionFeatured.data.published_date)}
                    className="mt-2"
                  />
                }
              />
            )}
            {/* Editorial asked for paging here instead of "View All Opinion →",
                so the latest columns can be stepped through in place rather
                than sending the reader to /opinion. */}
            {opinionRest.length > 0 && (
              <div className="mt-6">
                <SectionPager label="opinion columns">
                  {chunk(opinionRest, OPINION_PER_PAGE).map((group, i) => (
                    <div key={i}>
                      {group.map((p) => (
                        <ListItem key={p.id} post={p} author={p.data.author} />
                      ))}
                    </div>
                  ))}
                </SectionPager>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
