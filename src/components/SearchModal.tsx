// components/SearchModal.tsx
"use client";

import { ArrowRight, Calendar, Clock, Search, Tag, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Post } from "../../lib/wordpress";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchResult extends Post {
  relevanceScore: number;
  matchedFields: string[];
}

const formatDate = (dateString: string) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
};

// Which fields contain the query — used only for the "Matched: …" label under
// each result. WordPress decides what matches and in what order; this just
// explains the hit to the reader.
const matchedFieldsFor = (post: Post, query: string): string[] => {
  const q = query.toLowerCase();
  const has = (v?: string) => !!v && v.toLowerCase().includes(q);
  const fields: string[] = [];
  if (has(post.data.title)) fields.push("title");
  if (has(post.data.summary)) fields.push("summary");
  if (has(post.data.author)) fields.push("author");
  if (has(post.data.category) || has(post.data.subcategory)) fields.push("category");
  if (post.data.tags?.some((t) => t.toLowerCase().includes(q))) fields.push("tags");
  return fields;
};

const SearchModal = ({ isOpen, onClose }: SearchModalProps) => {
  const [query, setQuery] = useState("");
  // The last search that finished, and which query it was for. Anything typed
  // since then is still loading, so "No Results" only shows for a real answer.
  const [finished, setFinished] = useState<{
    query: string;
    results: SearchResult[];
    failed: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const trimmedQuery = query.trim();
  const isLoading = finished?.query !== trimmedQuery;
  const results = finished?.results ?? [];
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const saved = localStorage.getItem("recent_searches:v1");
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);


  // Searches WordPress rather than the handful of posts this component happens
  // to have been handed. The old behaviour scored an in-memory array of ten
  // layout posts, so a reader searching a 75,000-article archive got "No
  // Results Found" for nearly everything — including columns published that
  // same morning.
  useEffect(() => {
    if (trimmedQuery.length < 2) return;

    let cancelled = false;
    const controller = new AbortController();

    const timeoutId = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data: { posts: Post[] } = await res.json();
        if (cancelled) return;
        const scored = data.posts.map((post, i) => ({
          ...post,
          // WordPress returns these in relevance order; keep that order rather
          // than re-ranking client-side on a partial view of the archive.
          relevanceScore: data.posts.length - i,
          matchedFields: matchedFieldsFor(post, trimmedQuery),
        }));
        setFinished({ query: trimmedQuery, results: scored, failed: false });
      } catch {
        // `cancelled` means a newer keystroke aborted this one; ignore it.
        if (!cancelled) {
          setFinished({ query: trimmedQuery, results: [], failed: true });
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [trimmedQuery, attempt]);

  const retry = () => {
    setFinished(null);
    setAttempt((n) => n + 1);
  };

  const saveSearch = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    const updated = [
      searchQuery,
      ...recentSearches.filter((s) => s !== searchQuery),
    ].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem("recent_searches:v1", JSON.stringify(updated));
  };

  const handleResultClick = () => {
    saveSearch(query);
    onClose();
  };

  const handleRecentSearchClick = (searchTerm: string) => {
    setQuery(searchTerm);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("recent_searches:v1");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative flex items-start justify-center min-h-screen pt-16 px-4">
        <div className="w-full max-w-2xl bg-[#1b1a1b] rounded-xl border border-default shadow-2xl">
          <div className="flex items-center gap-4 p-6 border-b border-default">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search articles, authors, categories..."
                className="w-full pl-12 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-[#fcee16] focus:outline-none font-open-sans"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-gray-800"
            >
              <X size={20} />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {trimmedQuery.length < 2 ? (
              <div className="p-6">
                {recentSearches.length > 0 ? (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-gray-400 font-roboto">
                        Recent Searches
                      </h3>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="space-y-2">
                      {recentSearches.map((search) => (
                        <button
                          type="button"
                          key={search}
                          onClick={() => handleRecentSearchClick(search)}
                          className="flex items-center gap-3 w-full p-3 text-left rounded-lg hover:bg-gray-800 transition-colors group"
                        >
                          <Clock
                            size={16}
                            className="text-gray-500 group-hover:text-[#fcee16]"
                          />
                          <span className="text-gray-300 font-open-sans">
                            {search}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Search size={48} className="mx-auto text-gray-600 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-400 mb-2 font-roboto">
                      Search Articles
                    </h3>
                    <p className="text-gray-500 font-open-sans">
                      Find articles by title, content, author, or category
                    </p>
                  </div>
                )}
              </div>
            ) : isLoading ? (
              <div className="p-6" role="status">
                <div className="flex flex-col items-center justify-center gap-4 py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#fcee16]"></div>
                  <p className="text-sm text-gray-400 font-open-sans">
                    Searching for &quot;{trimmedQuery}&quot;…
                  </p>
                </div>
              </div>
            ) : finished?.failed ? (
              <div className="p-6 text-center py-12">
                <h3 className="text-lg font-semibold text-gray-400 mb-2 font-roboto">
                  Search is taking too long
                </h3>
                <button
                  type="button"
                  onClick={retry}
                  className="mt-2 rounded-lg bg-[#fcee16] px-5 py-2 text-sm font-semibold text-black"
                >
                  Try again
                </button>
              </div>
            ) : results.length > 0 ? (
              <div className="p-6">
                <div className="mb-4">
                  <p className="text-sm text-gray-400 font-open-sans">
                    {results.length} result{results.length !== 1 ? "s" : ""} for
                    &quot;{query}&quot;
                  </p>
                </div>
                <div className="space-y-4">
                  {results.map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.uid}`}
                      onClick={handleResultClick}
                      className="block p-4 rounded-lg border border-default hover:border-[#fcee16]/50 hover:bg-gray-800/50 transition-all duration-200 group"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-white group-hover:text-[#fcee16] transition-colors line-clamp-2 font-roboto">
                            {post.data.title}
                          </h4>
                          {post.data.summary && (
                            <p className="mt-1 text-sm text-gray-400 line-clamp-2 font-open-sans">
                              {post.data.summary}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <Calendar size={12} />
                              <span className="font-open-sans">
                                {formatDate(post.data.published_date)}
                              </span>
                            </div>
                            {post.data.category && (
                              <div className="flex items-center gap-1">
                                <Tag size={12} />
                                <span className="capitalize font-open-sans">
                                  {post.data.category}
                                </span>
                              </div>
                            )}
                            {post.matchedFields.length > 0 && (
                              <div className="text-[#fcee16]">
                                Matched: {post.matchedFields.join(", ")}
                              </div>
                            )}
                          </div>
                        </div>
                        <ArrowRight
                          size={16}
                          className="text-gray-500 group-hover:text-[#fcee16] transition-colors flex-shrink-0"
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-6">
                <div className="text-center py-12">
                  <Search size={48} className="mx-auto text-gray-600 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2 font-roboto">
                    No Results Found
                  </h3>
                  <p className="text-gray-500 font-open-sans">
                    Try different keywords or check your spelling
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchModal;
