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
 * Homepage cartoon, the big picture of the Editorial & Opinion row: the
 * current cartoon shown whole on a paper background (never cropped), a caption
 * line with the date and arrows, and a row of recent cartoons to switch between.
 */
export default function CartoonCard({ cartoons }: { cartoons: Post[] }) {
  const [idx, setIdx] = useState(0);
  if (!cartoons || cartoons.length === 0) return null;

  const c = cartoons[idx];
  const prev = () => setIdx((i) => (i === 0 ? cartoons.length - 1 : i - 1));
  const next = () => setIdx((i) => (i === cartoons.length - 1 ? 0 : i + 1));

  const arrow =
    "flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-gray-300 transition-colors hover:border-[#fbd203] hover:bg-[#fbd203] hover:text-black";

  return (
    <div>
      <Link
        href={`/blog/${c.uid}`}
        className="group relative block aspect-[16/10] overflow-hidden bg-[#f4f0eb]"
        aria-label={c.data.title}
      >
        {c.data.featured_image?.url ? (
          <Image
            src={c.data.featured_image.url}
            alt={c.data.featured_image.alt || c.data.title}
            fill
            className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.02]"
            sizes="(max-width: 1024px) 100vw, 45vw"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-xs uppercase tracking-widest text-gray-400 font-roboto">
            No image
          </span>
        )}
      </Link>

      {/* Caption line */}
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="min-w-0 truncate text-[11px] uppercase tracking-[0.12em] text-gray-500 font-roboto">
          <span className="font-bold text-[#fbd203]">Cartoon</span>
          <span className="mx-1.5">·</span>
          {formatDate(c.data.published_date)}
          {cartoons.length > 1 && (
            <>
              <span className="mx-1.5">·</span>
              {idx + 1} of {cartoons.length}
            </>
          )}
        </p>
        {cartoons.length > 1 && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={prev} className={arrow} aria-label="Previous cartoon">
              <ChevronLeft size={16} />
            </button>
            <button type="button" onClick={next} className={arrow} aria-label="Next cartoon">
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {cartoons.length > 1 && (
        <div
          className="mt-4 grid gap-2"
          style={{ gridTemplateColumns: `repeat(${Math.min(cartoons.length, 8)}, minmax(0, 1fr))` }}
        >
          {cartoons.slice(0, 8).map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Show cartoon: ${t.data.title}`}
              aria-current={i === idx ? "true" : undefined}
              className={`relative aspect-square overflow-hidden bg-[#f4f0eb] transition-all ${
                i === idx ? "ring-2 ring-[#fbd203]" : "opacity-50 hover:opacity-100"
              }`}
            >
              {t.data.featured_image?.url && (
                <Image
                  src={t.data.featured_image.url}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
