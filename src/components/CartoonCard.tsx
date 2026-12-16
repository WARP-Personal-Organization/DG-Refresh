"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Post } from "../../lib/wordpress";

const formatDate = (s: string) =>
  s
    ? new Date(s).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila",
      })
    : "";

/**
 * Homepage cartoon: the current cartoon in a 16:10 frame (same size as the
 * Editorial and Opinion pictures beside it), shown whole on a paper
 * background rather than cropped, with arrows and a strip of thumbnails for
 * the other recent cartoons.
 */
export default function CartoonCard({ cartoons }: { cartoons: Post[] }) {
  const [idx, setIdx] = useState(0);
  if (!cartoons || cartoons.length === 0) return null;

  const c = cartoons[idx];
  const prev = () => setIdx((i) => (i === 0 ? cartoons.length - 1 : i - 1));
  const next = () => setIdx((i) => (i === cartoons.length - 1 ? 0 : i + 1));

  const arrow =
    "flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-[#fbd203] hover:text-black";

  return (
    <div>
      <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-lg bg-[#f4f0eb] ring-1 ring-white/5">
        <Link href={`/blog/${c.uid}`} className="group absolute inset-0 block">
          {c.data.featured_image?.url ? (
            <Image
              src={c.data.featured_image.url}
              alt={c.data.featured_image.alt || c.data.title}
              fill
              className="object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
              sizes="(max-width: 1024px) 100vw, 45vw"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xs uppercase tracking-widest text-gray-400 font-roboto">
              No image
            </span>
          )}
        </Link>
        <span className="pointer-events-none absolute left-3 top-3 rounded-sm bg-[#fbd203] px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-black font-roboto">
          Cartoon
        </span>
        {cartoons.length > 1 && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
            <button type="button" onClick={prev} className={arrow} aria-label="Previous cartoon">
              <ChevronLeft size={16} />
            </button>
            <button type="button" onClick={next} className={arrow} aria-label="Next cartoon">
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <Link href={`/blog/${c.uid}`} className="group block">
        <h3 className="text-xl lg:text-[1.35rem] font-playfair font-bold leading-snug text-white transition-colors group-hover:text-[#fbd203] line-clamp-2">
          {c.data.title}
        </h3>
      </Link>
      <p className="mt-2 text-xs text-gray-500 font-open-sans">
        {formatDate(c.data.published_date)}
        {cartoons.length > 1 && (
          <>
            <span className="mx-1.5">·</span>
            {idx + 1} of {cartoons.length}
          </>
        )}
      </p>

      {cartoons.length > 1 && (
        <div className="mt-6">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500 font-roboto">
            Recent cartoons
          </p>
          <div className="grid grid-cols-4 gap-2">
            {cartoons.map((t, i) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Show cartoon: ${t.data.title}`}
                aria-current={i === idx ? "true" : undefined}
                className={`relative aspect-[4/3] overflow-hidden rounded bg-[#f4f0eb] transition-all ${
                  i === idx
                    ? "ring-2 ring-[#fbd203]"
                    : "opacity-50 ring-1 ring-white/10 hover:opacity-100"
                }`}
              >
                {t.data.featured_image?.url && (
                  <Image
                    src={t.data.featured_image.url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="160px"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
