// lib/wordpress.ts
// WordPress REST API integration for Daily Guardian
// API base: https://dailyguardian.com.ph/wp-json/wp/v2

const WP_API_BASE = process.env.WORDPRESS_API_URL ?? "https://old.dailyguardian.com.ph/wp-json/wp/v2";

// ─── Raw WordPress API Types ──────────────────────────────────────────────────

export interface WPPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string; protected: boolean };
  excerpt: { rendered: string; protected: boolean };
  author: number;
  featured_media: number;
  sticky: boolean;
  categories: number[];
  tags: number[];
  _embedded?: {
    author?: Array<{
      id: number;
      name: string;
      description: string;
      slug: string;
    }>;
    "wp:featuredmedia"?: Array<{
      id: number;
      source_url: string;
      alt_text: string;
      media_details?: { width: number; height: number };
    }>;
    "wp:term"?: Array<
      Array<{ id: number; name: string; slug: string; taxonomy: string }>
    >;
  };
  // Yoast SEO fallback — used when /wp-json/wp/v2/media/{id} returns rest_forbidden
  // for newly uploaded attachments, which empties wp:featuredmedia in _embed.
  yoast_head_json?: {
    og_image?: Array<{ url: string; width?: number; height?: number; type?: string }>;
  };
  // Newspaper theme's "Subtitle" field. It lives in the td_post_theme_settings
  // meta, which core REST doesn't expose; the old site registers this field.
  td_subtitle?: string;
}

export interface WPUser {
  id: number;
  name: string;
  slug: string;
  description: string;
  link: string;
  avatar_urls: Record<string, string>;
}

export interface WPCategory {
  id: number;
  name: string;
  slug: string;
  parent: number;
  count: number;
}

// ─── Unified App Types ────────────────────────────────────────────────────────

export interface Post {
  id: number;
  uid: string;
  data: {
    title: string;
    subtitle: string;
    summary: string;
    content: string;
    category: string;
    subcategory: string;
    locality: string; // specific WV province for local news (e.g. "Negros", "Capiz"); "" otherwise
    is_featured: boolean;
    is_breaking_news: boolean;
    editors_pick: boolean;
    featured_image: { url: string | null; alt: string; width?: number; height?: number } | null;
    author: string;
    published_date: string;
    updated_date: string;
    reading_time: number;
    tags: string[];
    meta_description: string;
    original_link: string;
  };
}

export interface Author {
  id: number;
  uid: string;
  data: {
    name: string;
    title: string;
    bio: string;
    email: string;
    avatar: { url: string | null; alt: string };
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rewriteMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.replace("https://dailyguardian.com.ph/", "https://old.dailyguardian.com.ph/");
}

// Named entities WordPress (and editors pasting from Word) actually emit.
// Numeric ones (&#8211; &#215; &#x2013;) are decoded generally below.
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  hellip: "…", ndash: "–", mdash: "—", minus: "−",
  lsquo: "‘", rsquo: "’", sbquo: "‚",
  ldquo: "“", rdquo: "”", bdquo: "„",
  laquo: "«", raquo: "»", bull: "•", middot: "·",
  times: "×", divide: "÷", deg: "°", plusmn: "±",
  copy: "©", reg: "®", trade: "™", euro: "€",
  pound: "£", yen: "¥", cent: "¢", sect: "§", para: "¶",
  frac12: "½", frac14: "¼", frac34: "¾",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü",
  ouml: "ö", euml: "ë", iuml: "ï", auml: "ä",
};

/**
 * Decode HTML entities in one pass, so "&amp;#8211;" becomes "&#8211;" rather
 * than being decoded twice. Unknown names are left as written. The old
 * hand-picked list missed most numeric entities, so titles and excerpts showed
 * "&#8211;" and "3&#215;3" on the homepage and in search.
 */
export function decodeEntities(s: string): string {
  return s.replace(/&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const hex = code[1] === "x" || code[1] === "X";
      const n = hex ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code] ?? match;
  });
}

export function stripHtml(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ""))
    .replace(/\s*\[…\]\s*$/, "")
    .trim();
}

// Add target="_blank" (dofollow) to all external <a> tags in WordPress article
// HTML so outbound citations open in a new tab without losing SEO authority.
export function addTargetBlankToExternalLinks(html: string): string {
  if (!html) return html;
  return html.replace(/<a\s([^>]*)href=["']((https?:)?\/\/(?!(?:www\.)?dailyguardian\.com\.ph)[^"']+)["']([^>]*)>/gi, (_match, before, href, _proto, after) => {
    const combined = (before + " " + after).replace(/\s*(rel|target)=["'][^"']*["']/gi, "").trim();
    return `<a ${combined} href="${href}" rel="noopener noreferrer" target="_blank">`;
  });
}

// Drop a "By <author>" line from the top of the article body when it just
// repeats the post's own byline.
//
// Many stories are typed with the byline as the first line of the body, so the
// article page rendered it twice: once in the styled header block built from
// the WordPress author field, then again in plain text at the start of the
// text. Editorial flagged the duplication, and also noted it appears on some
// stories and not others — which is exactly right, since it depends on whether
// that particular story happens to carry the line in its body.
//
// Only the first block is examined, and only removed when its text matches this
// post's author, so a story that opens by quoting someone else is untouched.
export function stripLeadingByline(html: string, author: string): string {
  if (!html || !author) return html;

  const normalise = (s: string) =>
    s
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/[.,]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  const target = normalise(author);
  if (!target) return html;

  // The byline is rarely the very first block: stories open with the lead
  // image, and the byline follows it. So walk the leading blocks, stepping over
  // media, and stop at the first that carries real prose.
  //
  // `figure` matters as much as `p` here. A plain image is wrapped in <p>, but
  // a *captioned* one becomes <figure class="wp-caption">, and matching only
  // <p> meant the scan hit the figure, failed, and gave up before ever seeing
  // the byline — so the duplicate survived on exactly those stories. Editorial
  // spotted the pattern from the outside: it duplicated whenever a story had an
  // embedded photo.
  //
  // Media blocks are skipped on the strength of containing an image, not on
  // being textless — a <figure> carries its <figcaption>, so the old
  // "no text means skip" test would have treated the caption as the first real
  // block and stopped there.
  const BLOCK = /^\s*<(p|h[1-6]|figure)\b[^>]*>([\s\S]*?)<\/\1>\s*/i;
  const MEDIA = /<(img|figure|iframe|video|picture)\b/i;
  const MAX_BLOCKS_TO_SCAN = 4;

  let offset = 0;
  for (let i = 0; i < MAX_BLOCKS_TO_SCAN; i++) {
    const rest = html.slice(offset);
    const match = BLOCK.exec(rest);
    if (!match) return html;

    const text = normalise(match[2]);
    if (MEDIA.test(match[0]) || !text) {
      // Lead image, captioned or not — keep it and look at the next block.
      offset += match[0].length;
      continue;
    }

    const withoutPrefix = text.replace(/^by\s+/, "");
    // Require a "By " prefix, and that what follows names this post's author —
    // so a story that opens by quoting somebody else is left alone.
    if (text !== withoutPrefix && withoutPrefix === target) {
      return html.slice(0, offset) + rest.slice(match[0].length);
    }
    // First block with real text isn't the byline; nothing to strip.
    return html;
  }
  return html;
}

// Remove the inline <style> block injected by the td-gallery plugin into content.rendered.
// That block sets thumbnail CSS keyed on #tdi_N IDs — useless without the slider JS.
export function stripGalleryStyles(html: string): string {
  if (!html) return html;
  return html.replace(/<style[^>]*>[\s\S]*?#tdi_[\s\S]*?<\/style>\s*/gi, "");
}

export interface GalleryImage {
  url: string;
  caption: string;
}

// Stands in for a gallery inside the article HTML so the page can render the
// slider where the editor placed it. Plain text, not a comment, because
// sanitize-html drops comments.
export const GALLERY_MARKER_RE = /\[\[dg-gallery:(\d+)\]\]/;

// Find the end of the <div> that opens at `divStart` by counting nested
// <div> opens and </div> closes.
function findDivEnd(html: string, divStart: number): number {
  let depth = 0;
  let pos = divStart;
  while (pos < html.length) {
    const nextOpen = html.indexOf("<div", pos);
    const nextClose = html.indexOf("</div>", pos);
    if (nextClose === -1) return html.length;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      // Only count if it's actually a div tag (not e.g. <divider>)
      const ch = html[nextOpen + 4];
      if (ch === " " || ch === ">" || ch === "\n" || ch === "\t" || ch === "\r") {
        depth++;
      }
      pos = nextOpen + 4;
    } else {
      depth--;
      pos = nextClose + 6;
      if (depth <= 0) return pos;
    }
  }
  return pos;
}

// Extract every td-gallery slider from WP content. Each one is replaced by a
// [[dg-gallery:N]] marker (see GALLERY_MARKER_RE) so it can be rendered in
// place — a post can carry several sliders between paragraphs, and merging
// them into one gallery at the top loses the editor's layout.
export function extractGalleries(html: string): {
  galleries: GalleryImage[][];
  html: string;
} {
  if (!html || !html.includes("td-gallery")) return { galleries: [], html };

  const galleries: GalleryImage[][] = [];
  const divRe = /<div[^>]*class="[^"]*\btd-gallery\b[^"]*"/gi;
  let out = "";
  let cursor = 0;
  let m;
  while ((m = divRe.exec(html)) !== null) {
    const divStart = m.index;
    if (divStart < cursor) continue;
    const divEnd = findDivEnd(html, divStart);
    const block = html.slice(divStart, divEnd);

    // Each slide has: <a class="slide-gallery-image-link" href="FULL_URL" data-caption="TEXT">
    const images: GalleryImage[] = [];
    const linkRe = /<a\s[^>]*class="[^"]*slide-gallery-image-link[^"]*"[^>]*>/gi;
    let l;
    while ((l = linkRe.exec(block)) !== null) {
      const url = l[0].match(/\bhref="([^"]+)"/i)?.[1];
      const caption = l[0].match(/\bdata-caption="([^"]*)"/i)?.[1] ?? "";
      if (url) images.push({ url, caption });
    }

    // Take the preceding <style> block too (thumbnail CSS keyed to #tdi_N).
    const before = html.slice(cursor, divStart);
    const styleMatch = before.match(/<style[^>]*>[\s\S]*?#tdi_[\s\S]*?<\/style>\s*$/i);
    const blockStart = styleMatch ? divStart - styleMatch[0].length : divStart;

    out += html.slice(cursor, blockStart).trimEnd() + "\n";
    if (images.length > 0) {
      out += `[[dg-gallery:${galleries.length}]]\n`;
      galleries.push(images);
    }
    cursor = divEnd;
    divRe.lastIndex = divEnd;
  }
  out += html.slice(cursor).trimStart();

  return { galleries, html: out };
}

function estimateReadingTime(htmlContent: string): number {
  const text = stripHtml(htmlContent);
  const wordCount = text.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(wordCount / 250));
}

// ─── Category Mapping ─────────────────────────────────────────────────────────
// Map WordPress category slugs to app category/subcategory values.
// Update these slugs to match the actual categories on dailyguardian.com.ph.

const CATEGORY_MAP: Record<string, string> = {
  news: "news",
  "banner-news": "news",
  "banner news": "news",
  sports: "sports",
  business: "business",
  features: "feature",
  feature: "feature",
  // Both spellings: WordPress's category slug is the singular "initiative"
  // (id 175), while this app's route and section are "initiatives". Without the
  // singular key, mapCategory fell through to its "news" default and every
  // initiative post was labelled NEWS — the same failure the editorial mapping
  // above had. The substring fallback can't save it either, since "initiative"
  // does not contain "initiatives".
  initiative: "initiatives",
  initiatives: "initiatives",
  opinion: "opinion",
  voices: "voices",
  visons: "voices",
  // Editorial is opinion, not news. Mapping it to "news" put an OPINION label
  // of "NEWS" on every editorial, and (via the `category === "news"` branch in
  // transformPost) also gave editorials a locality tag they should never have.
  editorial: "opinion",
  entertainment: "feature",
  lifestyle: "feature",
  health: "feature",
  technology: "feature",
  // Add more as needed after inspecting /wp-json/wp/v2/categories
};

const SUBCATEGORY_MAP: Record<string, string> = {
  local: "local",
  "local-news": "local",
  iloilo: "local",
  "western-visayas": "local",
  negros: "negros",
  "negros-news": "negros",
  bacolod: "negros",
  national: "national-news",
  "national-news": "national-news",
  editorial: "editorial",
  "the-dg-view": "editorial",
  // Add more as needed after inspecting /wp-json/wp/v2/categories
};

// Specific WV provinces/cities → display name. Used to label local news by its
// actual locality (NEGROS, CAPIZ, …) instead of the umbrella "LOCAL". Iloilo is
// deliberately excluded so home-province posts stay "Local".
const LOCALITY_BY_SLUG: Record<string, string> = {
  negros: "Negros",
  "negros-news": "Negros",
  "negros-occidental": "Negros",
  "negros-oriental": "Negros",
  bacolod: "Bacolod",
  capiz: "Capiz",
  roxas: "Capiz",
  antique: "Antique",
  aklan: "Aklan",
  kalibo: "Aklan",
  boracay: "Aklan",
  guimaras: "Guimaras",
};

// Best-effort province from a headline, used only when a news post has no
// province category. Word-boundary matched to avoid false hits; "Roxas" must be
// "Roxas City" (the place) so it doesn't catch the surname. Iloilo is omitted so
// home-province stories stay "Local".
function localityFromTitle(title: string): string {
  const t = title.toLowerCase();
  const checks: Array<[RegExp, string]> = [
    [/\bguimaras\b/, "Guimaras"],
    [/\bbacolod\b/, "Bacolod"],
    [/\bnegros\b/, "Negros"],
    [/\bcapiz\b/, "Capiz"],
    [/\broxas city\b/, "Capiz"],
    [/\bantique\b/, "Antique"],
    [/\b(?:aklan|kalibo|boracay)\b/, "Aklan"],
  ];
  for (const [re, name] of checks) if (re.test(t)) return name;
  return "";
}

function mapCategory(slugs: string[]): string {
  for (const slug of slugs) {
    if (CATEGORY_MAP[slug]) return CATEGORY_MAP[slug];
    for (const [key, val] of Object.entries(CATEGORY_MAP)) {
      if (slug.includes(key)) return val;
    }
  }
  return "news";
}

function mapSubcategory(slugs: string[]): string {
  for (const slug of slugs) {
    if (SUBCATEGORY_MAP[slug]) return SUBCATEGORY_MAP[slug];
    for (const [key, val] of Object.entries(SUBCATEGORY_MAP)) {
      if (slug.includes(key)) return val;
    }
  }
  return "";
}

// ─── Transform Functions ──────────────────────────────────────────────────────

export function transformPost(wpPost: WPPost): Post {
  const embedded = wpPost._embedded;
  const media = embedded?.["wp:featuredmedia"]?.[0];
  const authorItem = embedded?.author?.[0];
  const terms = embedded?.["wp:term"] ?? [];

  const categoryTerms =
    terms.find((group) => group.some((t) => t.taxonomy === "category")) ?? [];
  const tagTerms =
    terms.find((group) => group.some((t) => t.taxonomy === "post_tag")) ?? [];

  // WP post_tag is always empty for DG posts — use category names as tags instead.
  // Filter out the generic top-level section slugs so only meaningful labels remain
  // (e.g. "IMPULSES", "LOCAL NEWS", "ABOVE THE BELT", not "OPINION" / "NEWS").
  const TOP_LEVEL_SLUGS = new Set([
    ...Object.keys(CATEGORY_MAP),
    ...Object.keys(SUBCATEGORY_MAP),
    "uncategorized",
    "general",
  ]);
  const derivedTags =
    tagTerms.length > 0
      ? tagTerms.map((t) => t.name)
      : categoryTerms.reduce<string[]>((names, t) => {
          if (!TOP_LEVEL_SLUGS.has(t.slug)) names.push(t.name);
          return names;
        }, []);

  const categorySlugs = categoryTerms.map((c) => c.slug);
  const category = mapCategory(categorySlugs);
  const subcategoryMapped = mapSubcategory(categorySlugs);

  // Column / series name: the secondary category that isn't a top-level section slug.
  // e.g. opinion post → "IMPULSES", "ABOVE THE BELT", "MAAYONG AGA, ILOILO!"
  // e.g. local news   → already handled by subcategoryMapped ("local", "negros", etc.)
  const SECTION_SLUGS = new Set([
    ...Object.keys(CATEGORY_MAP),
    ...Object.keys(SUBCATEGORY_MAP),
    "uncategorized",
    "general",
  ]);
  const columnTerm = categoryTerms.find((t) => !SECTION_SLUGS.has(t.slug));
  const subcategory = subcategoryMapped || columnTerm?.name || "";

  // Specific Western Visayas locality shown in hero/top-story labels in place of
  // the generic "LOCAL" (e.g. NEGROS, CAPIZ). Only for news posts. Prefer a
  // province category; otherwise fall back to a province named in the headline
  // ("…ferry shortage in Guimaras" → Guimaras). Iloilo is intentionally omitted —
  // it's the home bucket and stays "Local". Region-wide/place-less headlines
  // (e.g. "Western Visayas opens…") also stay "Local".
  let locality = "";
  if (category === "news") {
    const localityTerm = categorySlugs.find((s) => LOCALITY_BY_SLUG[s]);
    locality = localityTerm
      ? LOCALITY_BY_SLUG[localityTerm]
      : localityFromTitle(stripHtml(wpPost.title?.rendered ?? ""));
  }

  const rawContent = wpPost.content?.rendered ?? "";
  const rawExcerpt = stripHtml(wpPost.excerpt?.rendered ?? "");

  // Extract real columnist name from the content's first paragraph.
  // DG marks the byline as: <p>By <em>Author Name</em></p>
  // This is unambiguous — the <em> tag wraps exactly the name, nothing else.
  const bylineEmMatch = rawContent.match(
    /<p[^>]*>\s*By\s+<em>([^<]+)<\/em>\s*<\/p>/i,
  );
  const bylineName = bylineEmMatch?.[1]?.trim() ?? null;

  const wpAuthorName = authorItem?.name ?? "";
  const isGenericUser =
    !wpAuthorName ||
    wpAuthorName.toLowerCase().includes("daily guardian") ||
    wpAuthorName.toLowerCase() === "staff writer";
  const author = (!isGenericUser ? wpAuthorName : null) ?? bylineName ?? "";

  // Strip "By [Name]" from the excerpt so article summaries start cleanly.
  const excerpt = bylineName
    ? rawExcerpt
        .replace(
          new RegExp(
            `^By\\s+${bylineName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`,
            "i",
          ),
          "",
        )
        .trim()
    : rawExcerpt;

  return {
    id: wpPost.id,
    uid: wpPost.slug,
    data: {
      title: stripHtml(wpPost.title?.rendered ?? ""),
      subtitle: stripHtml(wpPost.td_subtitle ?? "").trim(),
      summary: excerpt,
      content: rawContent,
      category,
      subcategory,
      locality,
      is_featured: wpPost.sticky,
      is_breaking_news: false,
      editors_pick: false,
      featured_image: (() => {
        if (media?.source_url) {
          return {
            url: rewriteMediaUrl(media.source_url) ?? media.source_url,
            alt: media.alt_text || stripHtml(wpPost.title?.rendered ?? ""),
            width: media.media_details?.width,
            height: media.media_details?.height,
          };
        }
        const og = wpPost.yoast_head_json?.og_image?.[0];
        if (og?.url) {
          return {
            url: rewriteMediaUrl(og.url) ?? og.url,
            alt: stripHtml(wpPost.title?.rendered ?? ""),
            width: og.width,
            height: og.height,
          };
        }
        return null;
      })(),
      author,
      published_date: wpPost.date,
      updated_date: wpPost.modified,
      reading_time: estimateReadingTime(rawContent),
      tags: derivedTags,
      meta_description: excerpt.substring(0, 160),
      original_link: wpPost.link ?? "",
    },
  };
}

// ─── API Fetch ────────────────────────────────────────────────────────────────

// WP server can be slow — 15 s gives enough headroom without hanging the page.
const DEFAULT_TIMEOUT_MS = 15_000;

// AbortController properly cancels the in-flight HTTP request when the timeout
// fires, freeing server connections. The old Promise.race approach left the
// underlying fetch running even after the race resolved.
function timedAbort(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

async function wpFetch<T>(
  endpoint: string,
  params: Record<string, string | number | boolean> = {},
  revalidate = 300,
): Promise<T> {
  const url = new URL(`${WP_API_BASE}${endpoint}`);
  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.set(key, String(value)),
  );

  const { signal, clear } = timedAbort(DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(url.toString(), {
      signal,
      next: { revalidate },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`WordPress API error ${res.status}: ${url.pathname}${url.search}`);
    }
    return res.json() as Promise<T>;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`WP API timeout: ${url.pathname}`);
    }
    throw err;
  } finally {
    clear();
  }
}

async function wpFetchPaginated<T>(
  endpoint: string,
  params: Record<string, string | number | boolean> = {},
  revalidate = 300,
): Promise<{ data: T; totalPages: number; total: number }> {
  const url = new URL(`${WP_API_BASE}${endpoint}`);
  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.set(key, String(value)),
  );

  const { signal, clear } = timedAbort(DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(url.toString(), {
      signal,
      next: { revalidate },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`WordPress API error ${res.status}: ${url.pathname}${url.search}`);
    }
    const totalPages = parseInt(res.headers.get("X-WP-TotalPages") ?? "1", 10);
    const total = parseInt(res.headers.get("X-WP-Total") ?? "0", 10);
    const data = (await res.json()) as T;
    return { data, totalPages, total };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`WP API timeout: ${url.pathname}`);
    }
    throw err;
  } finally {
    clear();
  }
}

// Batch-resolve multiple category slugs → IDs in ONE request instead of N.
// Uses PHP array syntax (slug[]=a&slug[]=b) which WP REST API parses natively.
// Categories rarely change → cache for 24 hours to nearly eliminate this call.
async function resolveCategoryIds(slugs: string[]): Promise<number[]> {
  if (slugs.length === 0) return [];

  const url = new URL(`${WP_API_BASE}/categories`);
  slugs.forEach((s) => url.searchParams.append("slug[]", s));
  url.searchParams.set("per_page", "100");
  url.searchParams.set("_fields", "id,slug");

  const { signal, clear } = timedAbort(DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(url.toString(), {
      signal,
      next: { revalidate: 86_400 }, // 24 h — categories are stable
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];
    const categories = (await res.json()) as Array<{ id: number; slug: string }>;
    const wanted = new Set(slugs);
    return categories.reduce<number[]>((ids, c) => {
      if (wanted.has(c.slug)) ids.push(c.id);
      return ids;
    }, []);
  } catch {
    return [];
  } finally {
    clear();
  }
}

// ─── App category/subcategory → WP category slug(s) ──────────────────────────
// Used to resolve paginated queries from the category/subcategory pages.

const APP_CATEGORY_WP_SLUGS: Record<string, string[]> = {
  news: ["news"],
  sports: ["sports"],
  business: ["business"],
  feature: [
    "features",
    "entertainment",
    "lifestyle",
    "health",
    "technology",
    "education",
    "environment",
    "arts-and-culture",
    "travel",
    "tourism",
    "society",
  ],
  initiatives: ["initiative"],
  opinion: ["opinion"],
  voices: ["opinion"],
};

const APP_SUBCATEGORY_WP_SLUGS: Record<string, string[]> = {
  local: ["local-news"],
  nation: ["nation"],
  negros: ["negros"],
  "national-news": ["nation"],
  editorial: ["editorial"],
  capiz: ["capiz"],
  "facts-first-ph": ["facts-first-ph"],
  community: ["community"],
  motoring: ["motoring"],
  "tech-talk": ["tecktalk"],
  health: ["health"],
  travel: ["travel"],
  entertainment: ["entertainment"],
  lifestyle: ["lifestyle"],
  "arts-and-culture": ["arts-and-culture"],
  education: ["education"],
  environment: ["environment"],
  "fashion-fridays": ["fashion-fridays"],
  empower: ["empower"],
  "global-shapers-iloilo": ["global-shapers-iloilo"],
  "zero-day": ["zero-day"],
};

export function getWPSlugsForCategory(appSlug: string): string[] {
  return APP_CATEGORY_WP_SLUGS[appSlug] ?? [appSlug];
}

// App-level category slugs (news, sports, business, ...) — used to prebuild
// /[catagory] at deploy time instead of relying on force-dynamic rendering.
// Excludes "opinion": that path is owned by the dedicated app/opinion/page.tsx
// route (columnist directory), not the generic category template. Including
// it here made generateStaticParams prebuild /opinion a second time via
// [catagory], colliding with the dedicated route's build output and
// corrupting its ISR/RSC-prefetch manifest entry (its background
// revalidation started failing with "Cannot find module .../app/opinion/page.js").
export function getAppCategorySlugs(): string[] {
  return Object.keys(APP_CATEGORY_WP_SLUGS).filter((slug) => slug !== "opinion");
}

export function getWPSlugsForSubcategory(appSlug: string): string[] {
  return APP_SUBCATEGORY_WP_SLUGS[appSlug] ?? [appSlug];
}

// The section each subcategory belongs under, so /[catagory]/[subcategory] can
// prebuild its real URLs and reject everything else.
//
// The route previously returned [] from generateStaticParams, which meant every
// two-segment path rendered on demand and got its own cache entry — including
// the footer's /subcategory/* links, which pointed at a literal "subcategory"
// segment and so cached a second copy of every section page.
const SUBCATEGORY_PARENT: Record<string, string> = {
  local: "news",
  nation: "news",
  negros: "news",
  capiz: "news",
  "facts-first-ph": "news",
  "national-news": "news",
  health: "feature",
  travel: "feature",
  entertainment: "feature",
  lifestyle: "feature",
  "arts-and-culture": "feature",
  education: "feature",
  environment: "feature",
  community: "feature",
  motoring: "business",
  "tech-talk": "business",
  "fashion-fridays": "initiatives",
  empower: "initiatives",
  "global-shapers-iloilo": "initiatives",
  "zero-day": "initiatives",
  editorial: "opinion",
};

// Every real /[catagory]/[subcategory] URL on the site.
export function getSubcategoryRoutes(): { catagory: string; subcategory: string }[] {
  return Object.entries(SUBCATEGORY_PARENT).map(([subcategory, catagory]) => ({
    catagory,
    subcategory,
  }));
}

export function isKnownSubcategorySlug(appSlug: string): boolean {
  return appSlug in APP_SUBCATEGORY_WP_SLUGS;
}

// ─── Public API Functions ─────────────────────────────────────────────────────

// Lightweight fetch for layout/header — no _embed, fewer posts, essential fields only.
// Much faster than getAllPosts; use this in the root layout to avoid timeouts.
export async function getLayoutPosts(
  perPage = 10,
  revalidateSeconds = 300,
): Promise<Post[]> {
  const wpPosts = await wpFetch<WPPost[]>(
    "/posts",
    {
      per_page: perPage,
      status: "publish",
      orderby: "date",
      order: "desc",
      _fields: "id,slug,title,excerpt,sticky",
    },
    revalidateSeconds,
  ).catch(() => [] as WPPost[]);
  return wpPosts.map(transformPost);
}

// Minimal fetch for sitemap generation — no _embed so it's fast.
export async function getPostSlugsForSitemap(
  page: number,
): Promise<Array<{ slug: string; date: string; modified: string }>> {
  return wpFetch<Array<{ slug: string; date: string; modified: string }>>(
    "/posts",
    {
      per_page: 100,
      page,
      status: "publish",
      orderby: "date",
      order: "desc",
      _fields: "slug,date,modified",
    },
    86_400, // 24 h — sitemap data doesn't need to be fresh every 5 min
  );
}

// Full-archive search, backing /api/search.
//
// The header search used to score an in-memory array of whatever posts the
// layout happened to have — ten of them — so a reader searching a 75,000-post
// archive got "No Results Found" for almost anything, including columns
// published the same day. WordPress already indexes the whole archive
// (`?search=` reports 903 matches for "Boracay" alone); this just asks it.
//
// Throws when WordPress fails or times out. Returning [] here made a slow
// origin look like "no results", and /api/search then cached that for minutes.
export async function searchPosts(
  query: string,
  perPage = 10,
): Promise<Post[]> {
  const wpPosts = await wpFetch<WPPost[]>(
    "/posts",
    {
      search: query,
      per_page: perPage,
      status: "publish",
      orderby: "relevance",
      _embed: 1,
    },
    300,
  );
  return wpPosts.map(transformPost);
}

// Most-recently-edited posts, newest first. Backs the /api/revalidate-recent
// cron: instead of every article page expiring on a timer and rebuilding on
// the next crawler hit, we ask WordPress once per run which posts actually
// changed, and invalidate only those.
//
// Ordering by `modified` rather than `date` is the point — an edit to a 2019
// story has to surface here, and ordering by publish date would bury it.
// `modified_gmt` is requested rather than `modified` because the latter is in
// site local time (Asia/Manila) while the cron's cutoff is computed in UTC.
export async function getRecentlyModifiedPosts(
  perPage = 20,
): Promise<Array<{ slug: string; modified_gmt: string }>> {
  return wpFetch<Array<{ slug: string; modified_gmt: string }>>(
    "/posts",
    {
      per_page: perPage,
      status: "publish",
      orderby: "modified",
      order: "desc",
      _fields: "slug,modified_gmt",
    },
    0, // never cached — the entire job is detecting what just changed
  );
}

// The other half of what the cron has to catch: scheduled posts. WordPress
// publishes a scheduled post by flipping its status when `date` arrives, and
// that does NOT touch `modified` — it stays at whenever the editor last saved
// the draft, usually hours earlier. If anything requested the article URL in
// between (a pre-shared link, a crawler), the "not found" render is cached
// for the page's 24h backstop, and getRecentlyModifiedPosts never sees the
// post go live. Ordering by publish date surfaces exactly those.
export async function getRecentlyPublishedPosts(
  perPage = 20,
): Promise<Array<{ slug: string; date_gmt: string }>> {
  return wpFetch<Array<{ slug: string; date_gmt: string }>>(
    "/posts",
    {
      per_page: perPage,
      status: "publish",
      orderby: "date",
      order: "desc",
      _fields: "slug,date_gmt",
    },
    0,
  );
}

export async function getAllPosts(
  perPage = 40,
  revalidateSeconds = 300,
): Promise<Post[]> {
  const wpPosts = await wpFetch<WPPost[]>(
    "/posts",
    {
      per_page: perPage,
      _embed: 1,
      status: "publish",
      orderby: "date",
      order: "desc",
    },
    revalidateSeconds,
  );
  return wpPosts.map(transformPost);
}

export async function getPostBySlug(
  slug: string,
  revalidateSeconds = 300,
): Promise<Post | null> {
  const wpPosts = await wpFetch<WPPost[]>(
    "/posts",
    { slug, _embed: 1 },
    revalidateSeconds,
  );
  if (!wpPosts[0]) return null;
  return transformPost(wpPosts[0]);
}

export async function getRelatedPosts(
  currentSlug: string,
  category: string,
  limit = 3,
  revalidateSeconds = 300,
): Promise<Post[]> {
  // Re-uses the same cached fetch as getAllPosts — no extra network call within the same revalidation window
  const allPosts = await getAllPosts(30, revalidateSeconds);
  return allPosts
    .filter((p) => p.uid !== currentSlug && p.data.category === category)
    .slice(0, limit);
}

// Fetch banner-news posts and group them by subcategory/category
// Used to populate section heroes with banner news relevant to each section
export async function getBannerNewsBySubcategory(
  perPage = 30,
): Promise<Record<string, Post[]>> {
  const { posts } = await getPostsByCategorySlugs(
    ["banner-news", "banner news"],
    perPage,
  );

  const grouped: Record<string, Post[]> = {};
  for (const post of posts) {
    const key = post.data.subcategory || post.data.category || "news";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(post);
  }
  return grouped;
}

// Resolve multiple WP category slugs → IDs in ONE batched request, then fetch posts.
// Previously made N separate /categories calls (one per slug). Now a single request
// handles all slugs, cached for 24 hours since categories rarely change.
export async function getPostsByCategorySlugs(
  slugs: string[],
  perPage = 20,
  page = 1,
  revalidateSeconds = 300,
): Promise<{ posts: Post[]; totalPages: number; total: number }> {
  const ids = await resolveCategoryIds(slugs).catch(() => [] as number[]);

  if (ids.length === 0) {
    return { posts: [], totalPages: 1, total: 0 };
  }

  try {
    const { data, totalPages, total } = await wpFetchPaginated<WPPost[]>(
      "/posts",
      {
        categories: ids.join(","),
        per_page: perPage,
        page,
        _embed: 1,
        orderby: "date",
        order: "desc",
      },
      revalidateSeconds,
    );
    return { posts: data.map(transformPost), totalPages, total };
  } catch (err) {
    console.error("Failed to fetch posts for category IDs:", ids, err);
    return { posts: [], totalPages: 1, total: 0 };
  }
}

// Normalize a name for loose comparison (remove dots, lowercase, collapse spaces)
function normalizeName(name: string): string {
  return name.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
}

// Fetch opinion posts by a specific columnist, matched via WP full-text search
// then filtered to only posts where the extracted byline matches the author.
export async function getOpinionPostsByAuthor(
  authorName: string,
  perPage = 12,
  page = 1,
): Promise<{ posts: Post[]; totalPages: number; total: number }> {
  const cats = await wpFetch<WPCategory[]>("/categories", {
    slug: "opinion",
  }).catch(() => []);
  const catId = cats[0]?.id;
  if (!catId) return { posts: [], totalPages: 1, total: 0 };

  const { data, totalPages, total } = await wpFetchPaginated<WPPost[]>(
    "/posts",
    {
      categories: catId,
      search: authorName,
      per_page: perPage,
      page,
      _embed: 1,
      orderby: "date",
      order: "desc",
    },
  );

  const target = normalizeName(authorName);
  const posts = data.reduce<Post[]>((acc, wpPost) => {
    const p = transformPost(wpPost);
    if (normalizeName(p.data.author) === target) acc.push(p);
    return acc;
  }, []);

  return { posts, totalPages, total };
}

// One entry per columnist for the Opinion directory.
export interface ColumnistSummary {
  column: string; // the column's display title, e.g. "PROMETHEUS"
  author: string; // the columnist's name, e.g. "Lcid Crescent Fernandez"
  slug: string; // WP category slug — links to the column's archive
  image: { url: string; alt: string } | null;
}

// Curated columnist roster — mirrors the old site's Opinion landing page.
// Each column is a WP category; deriving this list from post bylines proved
// unreliable (bylines come in several formats and the WP author is generic),
// so the roster is fixed here. `headshot` is the columnist's portrait pulled
// from the old site's media library (the column/author banner, face on the
// left — see ColumnistCard's object-left crop). When set, it's used directly;
// otherwise we fall back to the column's latest post banner (fetchColumnImage).
// To add/remove a columnist, edit this list. Slugs are real opinion categories.
const OPINION_ROSTER: ReadonlyArray<{
  column: string;
  slug: string;
  author: string;
  headshot?: string;
}> = [
  { column: "EDUCATION UPDATES", slug: "education-updates", author: "Dr. Rex Casiple", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/01/EDUCATION-UPDATES.png" },
  { column: "REFLECTIONS", slug: "reflections", author: "Fr. Roy Cimagala", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/01/REFLECTIONS.png" },
  { column: "HOT & SPICY", slug: "hot-spicy", author: "Artchil Fernandez", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/01/HOT-SPICY-1-1.png" },
  { column: "PROMETHEUS", slug: "prometheus", author: "Lcid Crescent Fernandez", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/prometheus-x-Lcid-Crescent-Fernandez-VP-Externalnew.jpg" },
  { column: "BARE FACTS", slug: "bare-facts", author: "Engr. Edgar Mana-ay", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/bare-facts2023.jpg" },
  { column: "FOCUS", slug: "focus", author: "Modesto P. Sa-onoy", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/01/focus-x-Modesto-Sa-onoy-23.jpg" },
  { column: "BEYOND THE NUMBERS", slug: "beyond-the-numbers", author: "John Carlo Tria", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/beyond-the-numbers1.jpg" },
  { column: "ABOVE THE BELT", slug: "above-the-belt", author: "Alex P. Vidal", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/01/ABOVE-THE-BELT.png" },
  { column: "ON WHITSUN WINGS", slug: "on-whitsun-wings", author: "Lucell Larawan", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/on-whitsun1.jpg" },
  { column: "COFFEEBREAK", slug: "coffeebreak", author: 'Manuel "Boy" Mejorada', headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/coffeebreak1.jpg" },
  { column: "MIDDLE CLASS ICONOCLAST", slug: "middle-class-iconoclast", author: "Reyshimar Arguelles", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/01/middle-class-iconoclast.jpg" },
  { column: "POST AND LINTEL", slug: "post-and-lintel", author: "Arch. Eric L. Demingoy", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/post-and-lintel1.jpg" },
  { column: "SHOUT OUT", slug: "shout-out", author: "Francis Allan L. Angelo", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/shout-out1.jpg" },
  { column: "COLUMNY", slug: "columny", author: "Limuel S. Celebria", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2025/07/Lemonade-xLimuel-S-Celebria.jpg" },
  { column: "LEGAL HARBINGER", slug: "legal-harbinger", author: "Atty. Eduardo Reyes III", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/01/Atty-Eduardo-Reyes-III-x-Legal-Harbinger-23.jpg" },
  { column: "CRUISING BY", slug: "cruising-by", author: "Terri Amador", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/cruising-by-TERRI-AMADOR-a.jpg" },
  { column: "ZOOMER THOUGHTS", slug: "zoomer-thoughts", author: "Joshua Corcuera", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/04/Zoomer-Thoughts.png" },
  { column: "BUSINESS OBSERVER", slug: "business-observer", author: "Art Jimenez", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/02/business-observer-x-Art-Jimenez.jpg" },
  { column: "PEOPLE POWWOW", slug: "people-powwow", author: "Herbert Vego", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2022/10/PEOPLE-POWWOW-x-Herbert-Vego-1-new.jpg" },
  { column: "IMPULSES", slug: "impulses", author: "Dr. Herman M. Lagon", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2025/05/Herman-M-Lagon-x-Impulses.jpg" },
  { column: "AMICUS CURIOUS", slug: "amicus-curious", author: "Jose Mari BFU Tirol", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/07/Amicus-Curious-x-Jose-Mari-BFU-Tirol.jpg" },
  { column: "ILONGGO ENGINEER", slug: "ilonggo-engineer", author: "Engr. Ray Adrian Macalalag", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2025/01/Ilonggo-Engineer-x-Ray-Adrian-Macalalag-24.jpg" },
  { column: "LAYLA", slug: "layla", author: "Hera Barrameda", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/01/layla-x-hera-barrameda-23.jpg" },
  { column: "SO TO SAY", slug: "so-to-say", author: "Klaus Doring", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/01/So-To-Say-x-Klaus-Doring-23.jpg" },
  { column: "THE RATIONAL DECIDENDI", slug: "the-rational-decidendi", author: "Atty. Anfred P. Panes, LL.M.", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/07/The-Rational-Decidendi.jpg" },
  { column: "ON THE SPOT", slug: "on-the-spot", author: "PSMS Francisco Lindero", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/07/on-the-spot.jpg" },
  { column: "GENDER MATTERS", slug: "gender-matters", author: "Mary Barby P. Badayos-Jover, PhD", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/01/gender-matters-x-Badayos-Jover1.jpg" },
  { column: "NORTH STAR", slug: "north-star", author: "Engr. Carlos V. Cornejo", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/North-Star-Engr-Carlos-V-Cornejo.jpg" },
  { column: "FACTUALITY", slug: "factuality", author: "Ted Aldwin Ong", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/Ted-Aldwin-Ong-x-Factuality.jpg" },
  { column: "DURA LEX, SED LEX", slug: "dura-lex-sed-lex", author: "Atty. Rolex T. Suplico", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2026/03/5th-District-Board-Member-Rolex-T-Suplico.jpg" },
  { column: "CIGARETTES", slug: "cigarettes", author: "Raoul Suarez", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/01/RAOUL-SUAREZ-X-CIGARETTES-1-23.jpg" },
  { column: "BALINTATAW", slug: "balintataw", author: "Jaime Babiera", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/balintataw-1.jpg" },
  { column: "RANT AND RAVE", slug: "rant-and-rave", author: "Joseph B.A Marzan", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/04/RANT-AND-RAVE-JOSEPH-MARZAN1.jpg" },
  { column: "CONTEMPLATIONS", slug: "contemplations", author: "Shay Cullen", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2023/01/Shay-Cullen-x-Contemplations-23.jpg" },
  { column: "BEYOND THE BEND", slug: "beyond-the-bend", author: "Michael Henry Yusingco, LL.M", headshot: "https://old.dailyguardian.com.ph/wp-content/uploads/2021/12/Michael-Henry-Yusingco-x-beyond-the-bend.jpg" },
  // The paper's own editorial — no byline and no face, so the masthead stands in
  // for a portrait. It points at dg-mark.png, the D-mark cropped square out of
  // dg-logo.png, rather than the logo itself: the full lockup is 3.65:1, and a
  // square crop of something that wide arrives too short for the circle however
  // generous ColumnistCard's `sizes` is. Without a headshot at all it would
  // inherit whatever banner the latest editorial happened to carry.
  { column: "EDITORIAL", slug: "editorial", author: "Daily Guardian", headshot: "/dg-mark.png" },
];

// WP category slug of the Opinion section; every column is a child of it.
const OPINION_CATEGORY_SLUG = "opinion";

// Resolve category slugs → a slug→id map in ONE request (vs N).
async function resolveCategoryIdMap(
  slugs: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (slugs.length === 0) return map;

  const url = new URL(`${WP_API_BASE}/categories`);
  slugs.forEach((s) => url.searchParams.append("slug[]", s));
  url.searchParams.set("per_page", "100");
  url.searchParams.set("_fields", "id,slug");

  const { signal, clear } = timedAbort(DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(url.toString(), {
      signal,
      next: { revalidate: 86_400 }, // 24 h — categories are stable
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return map;
    const cats = (await res.json()) as Array<{ id: number; slug: string }>;
    for (const c of cats) map.set(c.slug, c.id);
    return map;
  } catch {
    return map;
  } finally {
    clear();
  }
}

// Pull the latest banner image for a single column category. Opinion posts often
// have a rest_forbidden featured_media (empty wp:featuredmedia), so we lean on
// transformPost, which falls back to the Yoast og_image when needed.
async function fetchColumnImage(
  catId: number,
  fallbackAlt: string,
): Promise<{ url: string; alt: string } | null> {
  try {
    const posts = await wpFetch<WPPost[]>("/posts", {
      categories: catId,
      per_page: 1,
      _embed: 1,
      orderby: "date",
      order: "desc",
    });
    const img = posts[0] ? transformPost(posts[0]).data.featured_image : null;
    if (!img?.url) return null;
    return { url: img.url, alt: img.alt || fallbackAlt };
  } catch {
    return null;
  }
}

// Build the FULL columnist directory from the curated roster, attaching each
// column's latest banner image (fetched live per category, in parallel). Returns
// every columnist regardless of image availability — the UI falls back to a
// monogram tile when a column has no usable image.
export async function getOpinionColumnists(): Promise<ColumnistSummary[]> {
  // Only columns without a curated headshot need a live banner lookup.
  const needsImage = OPINION_ROSTER.filter((r) => !r.headshot);
  const idMap = await resolveCategoryIdMap(
    needsImage.map((r) => r.slug),
  ).catch(() => new Map<string, number>());

  const fetched = await Promise.all(
    needsImage.map((r) => {
      const catId = idMap.get(r.slug);
      return catId ? fetchColumnImage(catId, r.column) : Promise.resolve(null);
    }),
  );
  const fetchedBySlug = new Map(
    needsImage.map((r, i) => [r.slug, fetched[i]]),
  );

  return OPINION_ROSTER.map((r) => ({
    column: r.column,
    author: r.author,
    slug: r.slug,
    image: r.headshot
      ? { url: r.headshot, alt: r.author }
      : fetchedBySlug.get(r.slug) ?? null,
  }));
}

export interface OpinionColumn {
  name: string; // display title, e.g. "CITY THAT READS"
  slug: string;
  count: number; // published posts, for ordering the directory
}

// Every Opinion column that is NOT on the curated roster above — the "OTHERS"
// group on /opinion.
//
// The roster is hand-maintained and carries a headshot per columnist, so it
// only ever covers the regulars: WordPress has ~85 columns under Opinion and
// the roster names 36 of them. The remaining ~50 (2,400-odd posts, including
// VOICEBOX, COMMENTARY, CITY THAT READS and IN DEPTH) had no route onto the
// site at all — they were invisible on /opinion and their archives 404'd.
// Rather than grow the roster with columnists who have no portrait, they are
// listed from WordPress here, so a column added in WP shows up on its own.
export async function getOtherOpinionColumns(): Promise<OpinionColumn[]> {
  const idMap = await resolveCategoryIdMap([OPINION_CATEGORY_SLUG]).catch(
    () => new Map<string, number>(),
  );
  const parent = idMap.get(OPINION_CATEGORY_SLUG);
  if (!parent) return [];

  const rostered = new Set(OPINION_ROSTER.map((r) => r.slug));
  const columns: OpinionColumn[] = [];

  // Paged rather than a single per_page=100 call: the section is already at 85
  // children, so one more editorial whim would silently truncate the list.
  for (let page = 1; page <= 5; page++) {
    let batch: Array<{ name: string; slug: string; count: number }>;
    try {
      batch = await wpFetch<Array<{ name: string; slug: string; count: number }>>(
        "/categories",
        {
          parent,
          per_page: 100,
          page,
          _fields: "name,slug,count",
          orderby: "count",
          order: "desc",
        },
        86_400, // 24 h — the column list is stable
      );
    } catch {
      break;
    }
    for (const c of batch) {
      if (rostered.has(c.slug)) continue;
      // Empty categories are editorial scaffolding, not a column to link to.
      if (c.count < 1) continue;
      columns.push({ name: stripHtml(c.name), slug: c.slug, count: c.count });
    }
    if (batch.length < 100) break;
  }
  return columns;
}

// Display title for any Opinion column, rostered or not. Used by the column
// archive so an uncurated column gets its real name rather than its slug.
export async function getOpinionColumnName(slug: string): Promise<string | null> {
  try {
    const cats = await wpFetch<Array<{ name: string; slug: string }>>(
      "/categories",
      { slug, per_page: 1, _fields: "name,slug" },
      86_400,
    );
    return cats[0] ? stripHtml(cats[0].name) : null;
  } catch {
    return null;
  }
}

// Look up a curated columnist by their column's category slug (e.g. "prometheus").
export function findColumnistBySlug(
  slug: string,
): { column: string; author: string; slug: string; headshot?: string } | null {
  return OPINION_ROSTER.find((r) => r.slug === slug) ?? null;
}

// Fetch a column's posts by its category slug — reliable for the columnist pages
// where byline-based lookup fails (e.g. plain "By Name" posts resolve no author).
export async function getOpinionPostsByColumnSlug(
  slug: string,
  perPage = 12,
  page = 1,
): Promise<{ posts: Post[]; totalPages: number; total: number }> {
  const idMap = await resolveCategoryIdMap([slug]).catch(
    () => new Map<string, number>(),
  );
  const catId = idMap.get(slug);
  if (!catId) return { posts: [], totalPages: 1, total: 0 };

  try {
    const { data, totalPages, total } = await wpFetchPaginated<WPPost[]>(
      "/posts",
      {
        categories: catId,
        per_page: perPage,
        page,
        _embed: 1,
        orderby: "date",
        order: "desc",
      },
    );
    return { posts: data.map(transformPost), totalPages, total };
  } catch {
    return { posts: [], totalPages: 1, total: 0 };
  }
}

interface WPPage {
  link: string;
  content: { rendered: string };
  _embedded?: {
    "wp:featuredmedia"?: Array<{ source_url: string; alt_text: string }>;
  };
}

export interface Publication {
  imageUrl: string | null;
  link: string;
  title: string;
  /** Raw HTML content from the WP page — may contain iframe embeds (Issuu, PDF, etc.) */
  content: string;
  /** Extracted src from the first iframe in content, if any */
  embedSrc: string | null;
  /** Extracted PDF URL from content links, if any */
  pdfUrl: string | null;
}

function extractIframeSrc(html: string): string | null {
  const match = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  return match?.[1] ?? null;
}

function extractPdfUrl(html: string, pageLink: string): string | null {
  // ── 3D FlipBook plugin (FB3D_CLIENT_DATA) ──────────────────────────────────
  // The plugin stores PDF data as a base64-encoded JSON pushed into FB3D_CLIENT_DATA.
  // Decode it and pull the `guid` field which is the direct PDF URL.
  const fb3dMatch = html.match(/FB3D_CLIENT_DATA\.push\('([^']+)'\)/);
  if (fb3dMatch?.[1]) {
    try {
      const json = JSON.parse(
        Buffer.from(fb3dMatch[1], "base64").toString("utf-8"),
      );
      const posts: Record<string, { data?: { guid?: string } }> =
        json?.posts ?? {};
      const firstPost = Object.values(posts)[0];
      const guid = firstPost?.data?.guid;
      if (guid && guid.toLowerCase().endsWith(".pdf")) {
        return guid.replace(/\\\//g, "/"); // unescape WP JSON slashes
      }
    } catch {
      // malformed base64 — fall through
    }
  }

  // ── Plain PDF link in content ──────────────────────────────────────────────
  const hrefMatch = html.match(/href=["']([^"']+\.pdf[^"']*)["']/i);
  if (hrefMatch?.[1]) return hrefMatch[1];

  // ── Page link is itself a PDF ──────────────────────────────────────────────
  if (pageLink.toLowerCase().endsWith(".pdf")) return pageLink;

  return null;
}

async function fetchPublicationByPageSlug(
  slug: string,
  fallbackLink: string,
  fallbackTitle: string,
): Promise<Publication> {
  try {
    const pages = await wpFetch<WPPage[]>("/pages", { slug, _embed: 1 });
    const page = pages[0];
    if (page) {
      const content = page.content?.rendered ?? "";
      return {
        imageUrl: rewriteMediaUrl(page._embedded?.["wp:featuredmedia"]?.[0]?.source_url),
        link: page.link,
        title: fallbackTitle,
        content,
        embedSrc: extractIframeSrc(content),
        pdfUrl: extractPdfUrl(content, page.link),
      };
    }
  } catch {
    // fall through to post search
  }

  // Try as a post instead
  try {
    const posts = await wpFetch<WPPost[]>("/posts", {
      slug,
      _embed: 1,
      per_page: 1,
    });
    if (posts[0]) {
      const p = transformPost(posts[0]);
      const content = posts[0].content?.rendered ?? "";
      return {
        imageUrl: p.data.featured_image?.url ?? null,
        link: p.data.original_link,
        title: p.data.title || fallbackTitle,
        content,
        embedSrc: extractIframeSrc(content),
        pdfUrl: extractPdfUrl(content, p.data.original_link),
      };
    }
  } catch {
    // fall through to fallback
  }

  return {
    imageUrl: null,
    link: fallbackLink,
    title: fallbackTitle,
    content: "",
    embedSrc: null,
    pdfUrl: null,
  };
}

export async function getTodaysPaper(): Promise<Publication> {
  const FLIPBOOK_URL = "https://old.dailyguardian.com.ph/3d-flip-book/todays-paper/";

  // Try WP REST API first (slug may vary)
  const slugsToTry = ["todays-paper", "today-paper", "today-s-paper", "daily-paper"];
  let imageOnlyResult: Publication | null = null;

  for (const slug of slugsToTry) {
    const pub = await fetchPublicationByPageSlug(slug, FLIPBOOK_URL, "Today's Paper");
    if (pub.pdfUrl || pub.embedSrc) return pub;
    if (pub.imageUrl && !imageOnlyResult) imageOnlyResult = pub;
  }

  // Direct HTML scrape of the 3D FlipBook page — FB3D_CLIENT_DATA is injected
  // via wp_localize_script and only appears in a full page render, not the REST API.
  try {
    const { signal, clear: clearFlipbook } = timedAbort(DEFAULT_TIMEOUT_MS);
    const res = await fetch(FLIPBOOK_URL, {
      signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; DGReader/1.0)" },
    }).finally(() => clearFlipbook());
    if (res.ok) {
      const html = await res.text();
      const pdfUrl = extractPdfUrl(html, FLIPBOOK_URL);
      if (pdfUrl) {
        return {
          ...(imageOnlyResult ?? {
            imageUrl: null,
            title: "Today's Paper",
            content: "",
            embedSrc: null,
          }),
          link: FLIPBOOK_URL,
          pdfUrl,
        };
      }
    }
  } catch {
    // fall through
  }

  return (
    imageOnlyResult ?? {
      imageUrl: null,
      link: FLIPBOOK_URL,
      title: "Today's Paper",
      content: "",
      embedSrc: null,
      pdfUrl: null,
    }
  );
}

export async function getSupplement(): Promise<Publication> {
  const SUPPLEMENT_URL =
    "https://old.dailyguardian.com.ph/3d-flip-book/supplement/";
  const slugsToTry = [
    "supplement",
    "e-supplement",
    "dg-supplement",
    "weekly-supplement",
  ];

  let imageOnlyResult: Publication | null = null;

  for (const slug of slugsToTry) {
    const pub = await fetchPublicationByPageSlug(
      slug,
      SUPPLEMENT_URL,
      "Supplement",
    );
    if (pub.pdfUrl || pub.embedSrc) return pub; // ideal — has something to render
    if (pub.imageUrl && !imageOnlyResult) imageOnlyResult = pub; // save thumbnail as fallback
  }

  // The 3D FlipBook plugin injects FB3D_CLIENT_DATA via wp_localize_script which
  // only runs during a full page render — it never appears in content.rendered from
  // the REST API. Fetch the actual HTML page so extractPdfUrl can parse it.
  try {
    const { signal, clear: clearSupplement } = timedAbort(DEFAULT_TIMEOUT_MS);
    const res = await fetch(SUPPLEMENT_URL, {
      signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; DGReader/1.0)" },
    }).finally(() => clearSupplement());
    if (res.ok) {
      const html = await res.text();
      const pdfUrl = extractPdfUrl(html, SUPPLEMENT_URL);
      if (pdfUrl) {
        return {
          ...(imageOnlyResult ?? {
            imageUrl: null,
            title: "Supplement",
            content: "",
            embedSrc: null,
          }),
          link: SUPPLEMENT_URL,
          pdfUrl,
        };
      }
    }
  } catch {
    // fall through
  }

  return (
    imageOnlyResult ?? {
      imageUrl: null,
      link: SUPPLEMENT_URL,
      title: "Supplement",
      content: "",
      embedSrc: null,
      pdfUrl: null,
    }
  );
}

export interface PaperEdition {
  id: number;
  date: string;
  label: string;
  pdfUrl: string;
}

interface WPMediaItem {
  id: number;
  date: string;
  title: { rendered: string };
  source_url: string;
}

// Fetch daily paper editions from the WP media library.
// Daily papers are named "PDF-[Month]-[Day]-[Year]".
export async function getPaperEditions(limit = 30): Promise<PaperEdition[]> {
  try {
    const items = await wpFetch<WPMediaItem[]>("/media", {
      mime_type: "application/pdf",
      per_page: limit,
      orderby: "date",
      order: "desc",
      _fields: "id,date,title,source_url",
    });
    return items.reduce<PaperEdition[]>((editions, m) => {
      if (
        /^PDF-[A-Za-z]+-\d+-\d+$/.test(m.title.rendered.replace(/\.pdf$/i, ""))
      ) {
        editions.push({
          id: m.id,
          date: m.date,
          label: m.title.rendered.replace(/^PDF-/, "").replace(/-/g, " "),
          pdfUrl: m.source_url,
        });
      }
      return editions;
    }, []);
  } catch {
    return [];
  }
}

// Fetch past supplement editions (special issues) from the WP media library.
export async function getSupplementEditions(
  limit = 20,
): Promise<PaperEdition[]> {
  try {
    const items = await wpFetch<WPMediaItem[]>("/media", {
      mime_type: "application/pdf",
      per_page: limit,
      orderby: "date",
      order: "desc",
      search: "supplement",
      _fields: "id,date,title,source_url",
    });
    return items.map((m) => ({
      id: m.id,
      date: m.date,
      label: m.title.rendered.replace(/[-_]/g, " ").replace(/\.pdf$/i, ""),
      pdfUrl: m.source_url,
    }));
  } catch {
    return [];
  }
}

// ─── Comments ─────────────────────────────────────────────────────────────────

export interface WPComment {
  id: number;
  post: number;
  parent: number;
  author_name: string;
  date: string;
  content: { rendered: string };
  status: string;
}

export async function getCommentsByPostId(
  postId: number,
  revalidateSeconds = 300,
): Promise<WPComment[]> {
  return wpFetch<WPComment[]>(
    "/comments",
    {
      post: postId,
      per_page: 100,
      status: "approve",
      orderby: "date",
      order: "asc",
    },
    revalidateSeconds,
  ).catch(() => []);
}

export async function submitWPComment(
  postId: number,
  authorName: string,
  authorEmail: string,
  content: string,
  parent = 0,
): Promise<WPComment> {
  const url = `${WP_API_BASE}/comments`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      post: postId,
      author_name: authorName,
      author_email: authorEmail,
      content,
      parent,
    }),
  });
  if (!res.ok) throw new Error(`Failed to submit comment: ${res.status}`);
  return res.json();
}
