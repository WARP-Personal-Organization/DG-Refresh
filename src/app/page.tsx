// app/page.tsx
export const revalidate = 300;

import Header from "@/components/Header";
import EditorialCartoonOpinion from "@/components/HomePageLayouts/EditorialCartoonOpinion";
import FeaturesStories from "@/components/HomePageLayouts/FeaturesStories";
import InitiativeStories from "@/components/HomePageLayouts/InitiativeStories";
import LocalStories from "@/components/HomePageLayouts/LocalStories";
import NegrosAndSportsStories from "@/components/HomePageLayouts/NegrosAndSports";
import TopStories from "@/components/HomePageLayouts/TopStories";
import MainContent from "@/components/MainContent";
import NavigationBar from "@/components/Navigation";
import { PublicationCard } from "@/components/PublicationCard";
import EnhancedVideoSection from "@/components/VideosSection";
import { getChannelVideos, FALLBACK_VIDEOS } from "../../lib/youtube";
import {
  getAllPosts,
  getBannerNewsBySubcategory,
  getPostsByCategorySlugs,
  getTodaysPaper,
  getSupplement,
  getPaperEditions,
  getSupplementEditions,
  type Post,
} from "../../lib/wordpress";
import { withConcurrencyLimit } from "../../lib/concurrency";
import "./globals.css";

// Caps how many of the sections below hit the WordPress origin at once —
// each getPostsByCategorySlugs call is 2 requests, so running all 16 entries
// via Promise.all could burst 25-40+ simultaneous connections against
// shared cPanel hosting.
const WP_FETCH_CONCURRENCY = 5;

// Merge a section's pinned banner news with its date-ordered category posts,
// de-duplicate, and return newest first. Banner news does not reorder itself by
// date, so concatenating it ahead of the category posts left every section rail
// led by older pinned items — Editorial reported the homepage showing Sept 14-15
// stories while /news/local already had Sept 16.
const newestFirst = (...groups: Post[][]): Post[] =>
  groups
    .flat()
    .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i)
    .sort(
      (a, b) =>
        Date.parse(b.data.published_date) - Date.parse(a.data.published_date),
    );

export default async function Home() {
  try {
    // Fetch each section's data in parallel with targeted amounts
    const [
      recentPosts,
      bannerBySubcategory,
      localResult,
      negrosResult,
      sportsResult,
      featuresResult,
      initiativesResult,
      nationalResult,
      editorialResult,
      voicesResult,
      youtubeVideos,
      todaysPaper,
      supplement,
      cartoonResult,
      paperEditions,
      supplementEditions,
    ] = await withConcurrencyLimit(
      [
        () => getAllPosts(20),
        () => getBannerNewsBySubcategory(30), // banner news grouped by subcategory
        // 20: this pool feeds MainContent, Top Stories (four), and the LOCAL
        // section below, which pages through the rest four at a time.
        () => getPostsByCategorySlugs(["local", "local-news", "iloilo", "western-visayas"], 20),
        () => getPostsByCategorySlugs(["negros", "negros-news", "bacolod"], 12),
        () => getPostsByCategorySlugs(["sports"], 12),
        // 20, not 10: the Features grid pages through the tail of this pool
        // now rather than truncating it at six.
        () =>
          getPostsByCategorySlugs(
            ["feature", "features", "entertainment", "lifestyle", "health", "technology"],
            20,
          ),
        // "initiative", not "initiatives": that is the WordPress category slug
        // (id 175, 165 posts). The plural is this app's route name and matches
        // nothing in WordPress, so this section came back empty.
        () => getPostsByCategorySlugs(["initiative"], 5),
        // "nation" is the WordPress slug; "national"/"national-news" match nothing.
        () => getPostsByCategorySlugs(["nation"], 9),
        () => getPostsByCategorySlugs(["editorial", "the-dg-view"], 8),
        // 21, not 9: the Opinion rail now pages through these in place rather
        // than truncating at four and linking to /opinion, so a deeper pool
        // gives the pager something to page through.
        () => getPostsByCategorySlugs(["voices", "visons", "opinion"], 21),
        () => getChannelVideos("@dailyguardian782").catch(() => FALLBACK_VIDEOS),
        () => getTodaysPaper().catch(() => null),
        () => getSupplement().catch(() => null),
        // 8: the homepage cartoon strip shows two rows of four thumbnails.
        () => getPostsByCategorySlugs(["cartoon"], 8),
        () => getPaperEditions(30).catch(() => []),
        () => getSupplementEditions(10).catch(() => []),
      ],
      WP_FETCH_CONCURRENCY,
    );

    // Banner news per section — fall back to regular category posts if no banner news for that section
    const bannerPicks = [
      ...Object.values(bannerBySubcategory).flat(),
    ].filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i);

    // Newest first. Banner news is editorially pinned and does not reorder
    // itself by date, so merging it ahead of the date-ordered local posts meant
    // Top Stories and the LOCAL rail led with older pinned items — the homepage
    // was showing Sept 14-15 stories while /news/local already had Sept 16.
    // Editorial reported exactly that. Banner news still leads the hero and
    // featured slots, which are chosen from bannerPicks separately; these two
    // rails are "latest local", so they sort by date.
    const localPicks = newestFirst(
      bannerBySubcategory["local"] ?? [],
      localResult.posts,
    );

    const negrosPicks = newestFirst(
      bannerBySubcategory["negros"] ?? [],
      negrosResult.posts,
    );

    const sportsPicks = newestFirst(
      bannerBySubcategory["sports"] ?? [],
      sportsResult.posts,
    );
    const featuredPicksAsCategory = featuresResult.posts;
    const initiativesPicks = initiativesResult.posts;
    const nationalPicks = newestFirst(
      bannerBySubcategory["national-news"] ?? [],
      nationalResult.posts,
    );
    const editorialPicks = editorialResult.posts;

    // Editorials are filed under the WordPress "opinion" category as well as
    // "editorial", so they came back in both fetches and rendered twice in the
    // same block — once in the Editorial column, again in the Opinion list.
    // The Editorial column owns them; drop them from Opinion.
    const editorialIds = new Set(editorialPicks.map((p) => p.id));
    const voicesPicks = voicesResult.posts.filter((p) => !editorialIds.has(p.id));

    // Featured/sticky posts come from the recent posts pool
    const featuredPicks = recentPosts.filter((p) => p.data.is_featured);

    if (recentPosts.length === 0) {
      return (
        <div className="bg-black min-h-screen text-white">
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="text-center bg-black border-2 border-yellow-500/30 rounded-xl p-12">
              <h1 className="text-3xl font-bold mb-4 text-yellow-400">
                No Content Available
              </h1>
              <p className="text-gray-300">
                No posts found from the Daily Guardian API.
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Hero and featured use banner news; editorial and local use their own sources
    const heroPost = bannerPicks[0] || featuredPicks[0] || localPicks[0] || recentPosts[0];
    const featuredPost = bannerPicks[1] || bannerPicks[0] || recentPosts[1] || recentPosts[0];

    const usedIds = new Set([heroPost.id, featuredPost.id]);

    const localPost = localPicks.find((p) => !usedIds.has(p.id)) ?? undefined;
    if (localPost) usedIds.add(localPost.id);

    // A second story for MainContent's left column. That column lays its two
    // bottom slots out with `justify-between`, so with only one filled the lone
    // item was pushed to the bottom and left a large gap under the hero summary
    // — the column read as empty. Prefer another banner story, since the hero
    // and featured are both banner news and this sits alongside them; fall back
    // to local if banner news is exhausted.
    const secondaryPost =
      bannerPicks.find((p) => !usedIds.has(p.id)) ??
      localPicks.find((p) => !usedIds.has(p.id));
    if (secondaryPost) usedIds.add(secondaryPost.id);

    // Top Stories carries LOCAL news only.
    //
    // It used to draw from `recentPosts` (getAllPosts — the 20 newest posts in
    // any category), so publishing anything anywhere put it on the homepage's
    // Top Stories rail: an opinion column, a sports result, a business item.
    // Editorial reported this as the single biggest problem with the new site —
    // posts should stay in their own section. Sourcing from localPicks keeps
    // Top Stories to what it claims to be.
    const topStoriesPool = localPicks.filter((p) => !usedIds.has(p.id));

    // The LOCAL section takes what Top Stories didn't, so the two rails don't
    // show the same four stories. TopStories renders 4.
    const topStoriesIds = new Set(topStoriesPool.slice(0, 4).map((p) => p.id));
    // Capped at three pages: past that, only old pinned banner stories remain.
    const localStoriesData = localPicks
      .filter((p) => !usedIds.has(p.id) && !topStoriesIds.has(p.id))
      .slice(0, 12);

    return (
      <div className="bg-[#1b1a1b] min-h-screen text-white">
        <div className="max-w-7xl mx-auto px-4 py-8 pb">
          <div className="grid lg:grid-cols-4 gap-8 items-start">
            <MainContent
              heroPost={heroPost}
              featuredPost={featuredPost}
              secondaryPost={secondaryPost}
              localposts={localPost}
            />
            <div className="flex flex-col gap-6 self-start lg:sticky lg:top-4">
              <PublicationCard
                title="Today's Paper"
                imageUrl={todaysPaper?.imageUrl || "/todaysnewspaper.png"}
                link={todaysPaper?.link || "/"}
                embedSrc={todaysPaper?.embedSrc}
                pdfUrl={todaysPaper?.pdfUrl}
                content={todaysPaper?.content}
                editions={paperEditions}
                isToday
              />
            </div>
          </div>
        </div>
        <TopStories title={"Top Stories"} stories={topStoriesPool} />
        <LocalStories title={"LOCAL"} stories={localStoriesData} />
        <LocalStories title={"NEGROS"} stories={negrosPicks} />
        <NegrosAndSportsStories
          sportsStories={sportsPicks}
          nationStories={nationalPicks}
          supplement={supplement}
          supplementEditions={supplementEditions}
        />
        <FeaturesStories title={"FEATURES"} stories={featuredPicksAsCategory} />
        <InitiativeStories
          initiativeTitle={"INITIATIVES"}
          initiativeStories={initiativesPicks}
        />
        <EditorialCartoonOpinion
          editorialPosts={editorialPicks}
          cartoons={cartoonResult.posts}
          opinionPosts={voicesPicks}
        />
        {/* <EnhancedVideoSection
          videos={youtubeVideos.length > 0 ? youtubeVideos : FALLBACK_VIDEOS}
        /> */}
      </div>
    );
  } catch (err) {
    console.error("Error fetching posts from WordPress API:", err);
    return (
      <div className="bg-[#1b1a1b] min-h-screen text-white">
        <Header />
        <NavigationBar />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center text-red-400">
            <h1 className="text-2xl font-bold mb-4">Unable to load content</h1>
            <p>
              Could not reach the Daily Guardian API. Please try again later.
            </p>
          </div>
        </div>
      </div>
    );
  }
}
