// Hardcoded DG Drive content. Placeholder copy until the real content is sent;
// everything the page shows lives here so swapping it in is a one-file change.

export const DG_YELLOW = "#FCD400";

export const HERO = {
  // Placeholder until the final tagline is decided.
  tagline: "Driven. Tested. Experienced.",
  cta: "Articles",
};

export const LATEST = {
  label: "LATEST",
  heading: "Built for What’s Next",
  blurbLines: [
    "Witness a vehicle built to adapt",
    "to different conditions. See why",
    "the sleek new 2026 MU-X is the",
    "modern car for modern days.",
  ],
  thumbnail: "/dg-drive/thumb-best-in-class.jpg",
  thumbnailAlt: "Best in Class? 2026 Isuzu MU-X — DG Drive",
  href: "/dg-drive/best-in-class",
};

export const SPOTLIGHT = {
  name: "2026 Isuzu MU-X",
  image: "/dg-drive/mux-black-cutout.png",
  shadow: "/dg-drive/car-shadow.png",
  features: [
    "3.0L 4-cylinder turbo-diesel",
    "140 kW and 450 Nm, 6-speed automatic",
    "4WD with high/low range and rear diff lock",
    "7 seats, 800mm wading depth",
  ],
};

export type DriveArticle = {
  id: string;
  title: string;
  subtitle: string;
  descriptionLines: string[];
  /** Large image shown when the article is the active carousel card. */
  image: string;
  /** Image used on the faded preview cards. */
  thumb: string;
  /**
   * Wide (2.5:1) image for the main Browse carousel card, for articles with no
   * clean photo: the thumbnail placed where the slanted frame never cuts it,
   * with the scene extended around it. Takes precedence over `image` there.
   */
  slide?: string;
  href: string;
  /** The car under review, in normal case (used in page titles). */
  name: string;
  /** Quick facts shown in the article sidebar and the spec card. */
  keyFacts: string[];
  /** Transparent cut-out of the car, for the spec card. */
  cutout: string;
  /** Dealer credit with logos, shown after the article body. */
  partner?: { text: string; logos: { src: string; alt: string; w: number; h: number }[] };
  /** Short-form clips of the episode on social platforms. */
  reels?: { platform: "Facebook" | "Instagram" | "TikTok"; href: string }[];
  /** Article page fields (placeholder until real content arrives). */
  category: string;
  author: string;
  date: string;
  readTime: string;
  dek: string;
  body: ArticleBlock[];
  /** Full video on YouTube; adds a play button over the article's hero photo. */
  video?: string;
};

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string; by: string }
  | { type: "image"; src: string; caption: string }
  | { type: "gallery"; images: { src: string; caption: string }[] }
  | { type: "list"; intro?: string; items: { label?: string; text: string }[] }
  | { type: "proscons"; pros: string[]; cons: string[] }
  | { type: "specs" };

/** Episode 1 copy, as supplied by the DG Drive team. */
const BEST_IN_CLASS_BODY: ArticleBlock[] = [
  {
    type: "p",
    text: "The 2026 Isuzu MU-X arrives as a significant update to one of the market’s most dependable 7-seater SUVs. Sharing its robust body-on-frame platform with the D-Max pickup, the MU-X has long built its reputation on durability, impressive towing capabilities, and genuine off-road performance. For 2026, Isuzu focused on modernizing the vehicle’s aesthetic, upgrading cabin technology, and refining safety systems to better compete with rivals like the Ford Everest, Mitsubishi Montero Sport, and Toyota Fortuner.",
  },
  { type: "h2", text: "Exterior Design" },
  {
    type: "p",
    text: "Isuzu’s design team has given the 2026 MU-X a sharper, more assertive front-end look. The updated front fascia features a bolder front grille flanked by sleeker LED headlights with revised daytime running light (DRL) signatures.",
  },
  {
    type: "image",
    src: "/dg-drive/mux/front-grass.jpg",
    caption: "A bolder grille and sleeker LED headlights give the 2026 MU-X a sharper face.",
  },
  {
    type: "list",
    intro: "Key exterior highlights include:",
    items: [
      { label: "Front Styling", text: "Redesigned bumper intakes and updated chrome/dark finish accents depending on the trim level." },
      { label: "Profile & Wheels", text: "New alloy wheel designs ranging from 18 to 20 inches, retaining practical roof rails across mid- and upper-tier trims." },
      { label: "Rear End", text: "Updated LED taillights with a unified lighting bar aesthetic and a reshaped rear bumper that improves departure angles slightly." },
    ],
  },
  {
    type: "image",
    src: "/dg-drive/mux/rear-three-quarter.jpg",
    caption: "Updated LED taillights and a reshaped rear bumper.",
  },
  { type: "h2", text: "Interior and Comfort" },
  {
    type: "p",
    text: "Step inside the 2026 MU-X, and the effort to elevate passenger comfort is immediately evident. While rugged plastics remain in high-wear areas—underscoring its utilitarian roots—the touchpoints feature premium soft-touch materials, contrast stitching, and upgraded upholstery choices.",
  },
  {
    type: "list",
    items: [
      { label: "Seating Layout", text: "Standard 7-seat configuration with flexible folding mechanisms." },
      { label: "First & Second Rows", text: "High seating position offering excellent visibility, supportive front bucket seats, and generous second-row legroom with reclining seatbacks." },
      { label: "Third Row", text: "Suitable for children on longer trips or adults on shorter commutes, featuring dedicated air vents and cup holders." },
      { label: "NVH Control", text: "Improved sound insulation reduces diesel engine chatter and highway wind noise compared to previous iterations." },
    ],
  },
  {
    type: "gallery",
    images: [
      { src: "/dg-drive/mux/steering-wide.jpg", caption: "Driver’s seat" },
      { src: "/dg-drive/mux/window-switches.jpg", caption: "Door controls" },
      { src: "/dg-drive/mux/start-button.jpg", caption: "Push-button start" },
    ],
  },
  { type: "h2", text: "Technology and Features" },
  {
    type: "p",
    text: "The most notable upgrades for 2026 reside in the infotainment and driver assistance suites, directly addressing previous customer feedback. The infotainment sports an updated 9.0-inch touchscreen with improved graphic resolution and faster response times. Connectivity is also great as Apple CarPlay and Android Auto are both available wirelessly, with multiple USB-C ports across all three rows.",
  },
  {
    type: "image",
    src: "/dg-drive/mux/dashboard.jpg",
    caption: "The updated 9.0-inch touchscreen with wireless Apple CarPlay and Android Auto.",
  },
  { type: "h2", text: "Performance and Driving Experience" },
  {
    type: "p",
    text: "Under the hood, the 2026 MU-X continues to rely on Isuzu’s proven turbo-diesel engine, engineered for longevity and heavy-duty performance rather than outright speed.",
  },
  {
    type: "p",
    text: "The 3.0-liter 4-cylinder turbo-diesel delivers 140 kW of power and 450 Nm of torque, paired with a smooth 6-speed automatic transmission, is ideal for transporting the family around and highway cruising. Coil-spring rear suspension delivers a significantly smoother ride than its pickup counterpart. Steering is light and easy for urban maneuvering, though body roll is present during enthusiastic cornering. The MU-X also has some off-road capability with its 4WD with high/low range selection, a locking rear differential, rough terrain mode, and an impressive 800mm wading depth.",
  },
  { type: "specs" },
  {
    type: "image",
    src: "/dg-drive/mux/gear-shifter.jpg",
    caption: "A smooth 6-speed automatic sends power from the 3.0-liter turbo-diesel.",
  },
  { type: "h2", text: "Practicality" },
  {
    type: "p",
    text: "Practicality remains the core strength of the MU-X platform. Ample room with all seats up, expanding dramatically to over 1,800 liters when the second and third rows are folded flat. Plentiful cabin storage including dual gloveboxes, deep door pockets, and a large central console bin.",
  },
  {
    type: "image",
    src: "/dg-drive/mux/center-console.jpg",
    caption: "Dual gloveboxes, deep door pockets, and a large central console bin.",
  },
  { type: "h2", text: "Strengths & Weaknesses" },
  {
    type: "proscons",
    pros: [
      "Isuzu’s proven track record of durability.",
      "Genuine off-road capability supported by low-range 4WD and rear diff lock.",
      "Upgraded infotainment system with wireless smartphone integration.",
      "Roomy, comfortable second row and versatile cabin storage solutions.",
    ],
    cons: [
      "3.0L turbo-diesel engine, while durable, lacks the top-end punch of twin-turbo V6 competitors.",
      "Steering feel remains overly light at higher highway speeds.",
      "Firm ride quality when unladen compared to softer road-focused SUVs.",
    ],
  },
  { type: "h2", text: "Final Verdict" },
  {
    type: "p",
    text: "The 2026 Isuzu MU-X strikes an effective balance between rugged capability and modern family convenience. While it does not aim to be the fastest or most luxurious vehicle in the 7-seat SUV segment, its updates to technology, interior comfort, and safety make it far more refined for daily driving. For buyers seeking a dependable, go-anywhere family tourer, the updated MU-X remains one of the most practical and sensible choices on the market.",
  },
];

/** Episode 2 copy, as supplied by the DG Drive team. */
const MG_HS_BODY: ArticleBlock[] = [
  {
    type: "p",
    text: "This review actually carries a bit more weight — our executive content producer, Dyl, is currently on the fence about purchasing one. So, depending on how this goes, we might just end up closing a deal for MG! A huge shoutout to our friends at MG Grand Canyon Iloilo for loaning us this test unit.",
  },
  { type: "h2", text: "Exterior Design & Visual Appeal" },
  {
    type: "p",
    text: "Starting with the aesthetics, the Lunar Gray paint finish looks fantastic, though buyers can also choose from Black Pearl, White, or a stunning Diamond Red. The overall compact crossover silhouette yields a sporty vibe right out of the gate.",
  },
  {
    type: "gallery",
    images: [
      { src: "/dg-drive/mg-hs/black-pearl.jpg", caption: "Black Pearl" },
      { src: "/dg-drive/mg-hs/white-pearl.jpg", caption: "White Pearl" },
      { src: "/dg-drive/mg-hs/dynamic-red.jpg", caption: "Dynamic Red" },
    ],
  },
  {
    type: "p",
    text: "Where the design really shines is along the side profile. It sports a set of all-black wheels. If you pair those blacked-out rims with the Black Pearl paint option, you get a remarkably sleek, stealthy look. Moving to the rear, the full-width light bar provides great visual flair—a popular modern design trend—and the bodywork retains subtle “Brit Dynamic” badging to pay homage to MG’s British lineage. The rear end is capped off with a convenient power tailgate.",
  },
  { type: "h2", text: "Interior Comfort, Cabin Space, and Practicality" },
  {
    type: "p",
    text: "Step inside, and you’ll find a cabin outfitted with plush, soft leather seats. One standout comfort feature is the “welcome” seat function. When you start the engine, the driver’s seat automatically slides forward into your preset driving position; shut the car off and open the door, and it glides back to let you get out easily. For those of us with questionable knees, that extra breathing room during entry and exit is an absolute blessing!",
  },
  {
    type: "p",
    text: "Cabin space is generous. Up front, driver legroom is plentiful—offering noticeably more lateral knee space and freedom of movement than something like a Mazda CX-9 console setup. Rear passengers enjoy ample legroom and headroom, excellent thigh support, and crucial rear air conditioning vents—a must-have for the hot Philippine climate.",
  },
  {
    type: "p",
    text: "As a five-seater without a cramped third row, cargo capacity is substantial. There is plenty of space in the back for family duties, whether hauling school bags, water bottles, and spare clothes, or gearing up for a weekend trip. For those who prioritize drink storage, the cabin features two cup holders in the front center console and two more in the fold-down rear armrest.",
  },
  {
    type: "p",
    text: "Though we did like the interior, some of its ergonomics are a bit of a mixed bag. I first noticed the front cup holders are positioned forward under the central headunit, while the wireless charging pad sits right next to the center console. Placing tall cups in the holders can cause them to bump up against the display screen. The cabin also uses a fair amount of high-gloss piano black trim, which comes down to personal taste—some may love the sleek look, while others may find it prone to smudges.",
  },
  { type: "h2", text: "Infotainment & Technology" },
  {
    type: "p",
    text: "Dominating the dashboard is a wide dual LED display housing both the digital instrument cluster and the central infotainment system. While it looks ultra-modern, the digital setup comes with a learning curve.",
  },
  {
    type: "list",
    items: [
      { label: "Touchscreen Usability", text: "Because tactile physical buttons are largely absent, adjusting basic controls like the climate control system requires navigating screen menus. Since the touchscreen lacks haptic feedback and can feel slightly hesitant to inputs, operating it on the move can be distracting." },
      { label: "System Settings", text: "Safety systems like the speed limit warning chime reset to ‘on’ every time you restart the car, forcing you to dive back into the screen menus to disable it for every drive." },
      { label: "Connectivity & Comfort Tech", text: "Apple CarPlay and Android Auto are available, though they require a wired USB connection rather than operating wirelessly. The climate control system felt a bit subpar during our hottest test drives. The large panoramic sunroof uses a light fabric shade, allowing heat to filter in under intense sunlight. Interestingly, the car comes equipped with front heated seats—a feature better suited for colder climates than the tropical Philippines, but a premium inclusion nonetheless." },
    ],
  },
  { type: "h2", text: "Performance, Handling, and Driving Experience" },
  {
    type: "p",
    text: "Underneath, the HS Hybrid Plus pairs a standard internal combustion engine with an electric motor. The hybrid powertrain seamlessly blends both power sources to optimize performance, range, and fuel economy—with MG claiming an impressive fuel efficiency figure of up to 21 km/L.",
  },
  { type: "specs" },
  {
    type: "list",
    items: [
      { label: "Startup & EV Mode", text: "Upon pressing the start button, the cabin remains dead silent as the vehicle boots up silently in EV mode. Operating in electric mode delivers instant throttle response and effortless power delivery, making highway overtaking and quick city maneuvers a breeze. When needed, the combustion engine engages smoothly to power the car or recharge the battery pack." },
      { label: "Driving Dynamics", text: "Drive modes allow you to tailor the experience. Engaging Sport mode sharpens both throttle sensitivity and steering weight, giving this crossover a surprisingly punchy and engaging feel during spirited driving. The flat-bottom steering wheel reinforces that sporty ambiance, offering good feedback and allowing for a tight turning radius through quick corners." },
      { label: "Ride Quality & Safety Systems", text: "Ride comfort is well-tuned. The suspension and plush seating work together to absorb road surface imperfections and minor potholes effectively. On the safety front, driver-assistance features like Autonomous Emergency Braking (Brake Assist) are active, though we found the system’s warning triggers to be a bit over-sensitive during casual traffic conditions." },
    ],
  },
  { type: "h2", text: "Strengths & Weaknesses" },
  {
    type: "proscons",
    pros: [
      "Unbeatable Price Value: At ₱1.4 million, it offers an incredible package of technology, hybrid efficiency, and features like a full panoramic sunroof.",
      "Punchy Hybrid Power: Instantaneous electric torque makes daily acceleration and passing effortless.",
      "Driver Convenience: The sliding “welcome” driver’s seat makes getting in and out effortless.",
      "Spacious Cabin: Ample legroom up front and in the rear, paired with generous cargo capacity.",
      "Aggressive Styling: Sleek proportions, sporty rear lighting, and attractive dark exterior accents.",
    ],
    cons: [
      "Touchscreen Ergonomics: Lack of physical HVAC controls and haptic feedback makes operating features on the fly somewhat clunky.",
      "Default Setting Memory: Speed limit alerts and select driver aids don’t retain preferred settings after engine power-down.",
      "Cup Holder Location: Tall drink containers can interfere with the central display screen.",
      "Air Conditioning Performance: The AC system can struggle slightly under harsh direct sunlight.",
    ],
  },
  { type: "h2", text: "Final Verdict" },
  {
    type: "p",
    text: "The 2026 MG HS Hybrid Plus makes a compelling case for itself in the growing crossover market. Priced competitively at ₱1.4 million, it delivers stylish design, punchy hybrid performance, impressive efficiency claims, and high-end features that are rarely seen at this price point.",
  },
];

export const ARTICLES: DriveArticle[] = [
  {
    id: "best-in-class",
    title: "BEST IN CLASS?",
    subtitle: "2026 ISUZU MU-X",
    descriptionLines: [
      "Hit the roads with a vehicle built to adapt to different",
      "conditions! See why the sleek new 2026 MU-X is",
      "the modern car for modern days.",
    ],
    image: "/dg-drive/photo-best-in-class-clean.jpg",
    thumb: "/dg-drive/thumb-best-in-class.jpg",
    href: "/dg-drive/best-in-class",
    name: SPOTLIGHT.name,
    keyFacts: SPOTLIGHT.features,
    cutout: SPOTLIGHT.image,
    category: "Review",
    author: "DG Drive Team",
    date: "November 17, 2026",
    readTime: "4 min read",
    dek: "Witness a vehicle built to adapt to different conditions. See why the sleek new 2026 MU-X is the modern car for modern days",
    body: BEST_IN_CLASS_BODY,
    video: "https://youtu.be/p8OnXcHF3Mk",
  },
  {
    id: "mg-hs-hybrid-plus",
    title: "BEST VALUE SUV?",
    subtitle: "2026 MG HS HYBRID PLUS",
    descriptionLines: [
      "Punchy hybrid power, a roomy cabin and a",
      "full panoramic sunroof for ₱1.4 million. Is the",
      "2026 MG HS Hybrid Plus the crossover to beat?",
    ],
    // No clean (text-free) photo yet, so the YouTube thumbnail is the main
    // photo and `slide` fits it to the carousel without cutting the text.
    image: "/dg-drive/mg-hs/thumb-best-value-suv.jpg",
    thumb: "/dg-drive/mg-hs/thumb-best-value-suv.jpg",
    slide: "/dg-drive/mg-hs/slide-best-value-suv.jpg",
    href: "/dg-drive/mg-hs-hybrid-plus",
    name: "2026 MG HS Hybrid Plus",
    keyFacts: [
      "Gas engine paired with an electric motor",
      "Up to 21 km/L (MG claim)",
      "5 seats, power tailgate, panoramic sunroof",
      "₱1.4 million",
    ],
    cutout: "/dg-drive/mg-hs/hs-cutout.png",
    partner: {
      text: "Test unit courtesy of MG Grand Canyon Iloilo",
      logos: [
        { src: "/dg-drive/mg-hs/logo-mg-iloilo-white.png", alt: "MG Iloilo", w: 639, h: 800 },
        { src: "/dg-drive/mg-hs/logo-grand-canyon-30-black.png", alt: "Grand Canyon, 30 years", w: 753, h: 800 },
      ],
    },
    reels: [
      { platform: "Facebook", href: "https://www.facebook.com/share/r/1AD6XWd1op/" },
      { platform: "Facebook", href: "https://www.facebook.com/share/v/1Dgb4Ce4WU/" },
      { platform: "Instagram", href: "https://www.instagram.com/reel/Dg9XnVOymRx/" },
      { platform: "Instagram", href: "https://www.instagram.com/reel/Dg9X5RmyPW0/" },
      { platform: "TikTok", href: "https://vt.tiktok.com/ZSGyForAG/" },
      { platform: "TikTok", href: "https://vt.tiktok.com/ZSGyYeRDc/" },
    ],
    category: "Review",
    author: "DG Drive Team",
    date: "December 15, 2026",
    readTime: "5 min read",
    dek: "Stylish design, punchy hybrid performance and high-end features rarely seen at ₱1.4 million. We put the 2026 MG HS Hybrid Plus to the test.",
    body: MG_HS_BODY,
    video: "https://youtu.be/fs0WXhxuH74",
  },
];

export const SOCIALS = [
  {
    name: "YouTube",
    href: "https://youtube.com/@dgdrive_ilo",
    icon: { src: "/dg-drive/youtube.png", w: 200, h: 141, displayW: 78 },
    button: { src: "/dg-drive/yt-subscribe.png", w: 800, h: 242, displayW: 107, alt: "Subscribe" },
    // Landing-page card (Canva page 1). YouTube/TikTok are still Canva
    // placeholders in the design, so they borrow article art for now.
    card: { image: "/dg-drive/thumb-best-in-class.jpg", position: "50% 50%", caption: "Subscribe" },
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/DGDrive",
    icon: { src: "/dg-drive/facebook.webp", w: 200, h: 200, displayW: 50 },
    button: { src: "/dg-drive/fb-follow.webp", w: 200, h: 64, displayW: 91, alt: "Follow" },
    card: { image: "/dg-drive/social-facebook.png", position: "30% 50%", caption: "Follow" },
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/dgdrive_ilo",
    icon: { src: "/dg-drive/instagram.webp", w: 200, h: 200, displayW: 52 },
    button: { src: "/dg-drive/ig-follow.png", w: 149, h: 72, displayW: 66, alt: "Follow" },
    card: { image: "/dg-drive/social-instagram.png", position: "0% 50%", caption: "Follow" },
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@dgdrive_ilo",
    icon: { src: "/dg-drive/tiktok.webp", w: 200, h: 200, displayW: 54 },
    button: { src: "/dg-drive/tt-follow.png", w: 800, h: 209, displayW: 124, alt: "Follow" },
    card: { image: "/dg-drive/thumb-still-the-best.jpg", position: "50% 50%", caption: "Follow" },
  },
] as const;

export const NEVER_MISS = {
  heading: "Never miss a story.",
  sub: "Subscribe & follow to get the latest automotive news, reviews, and exclusive content.",
  subLines: ["Subscribe & follow to get the latest automotive news,", "reviews, and exclusive content."],
};

export const COPYRIGHT = "© 2024 DG Drive. All rights reserved.";

/** Anything the Browse carousel can show: a released article or a teaser. */
export type CarouselItem = Pick<
  DriveArticle,
  "id" | "title" | "subtitle" | "descriptionLines" | "image" | "thumb" | "href" | "slide"
> & { comingSoon?: boolean };

/**
 * Unreleased episodes. They appear in the carousel and on the All Articles
 * page with a blurred photo and a "Coming Soon" badge, and link nowhere.
 * Move an entry into ARTICLES (with its full fields) once it is released.
 */
export const COMING_SOON: CarouselItem[] = [];

/** Released articles first, then the coming-soon teasers. */
export const CAROUSEL_ITEMS: CarouselItem[] = [...ARTICLES, ...COMING_SOON];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.id === slug);

/**
 * True when the article has a clean photo (no title art baked in). Thumbnails
 * include their own frame and text, so they must never be cropped or slanted.
 */
export const hasCleanPhoto = (a: Pick<DriveArticle, "image" | "thumb">) => a.image !== a.thumb;
