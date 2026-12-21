"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  Compass,
  Heart,
  Home,
  Inbox,
  MessageCircle,
  Music2,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { VideoComment, VideoPost } from "@rentlens/mock-data";

function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(value);
}

function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N}\s|]/gu, " ")
    .split(/[\s|]+/)
    .filter(Boolean);
  if (parts.length === 0) return "RT";
  return `${parts[0]![0] ?? ""}${parts.length > 1 ? (parts[parts.length - 1]![0] ?? "") : ""}`.toUpperCase();
}

function Caption({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\s+)/).map((token, index) =>
        token.startsWith("#") ? (
          <span key={`${token}-${index}`} className="font-bold text-white">
            {token}
          </span>
        ) : (
          <span key={`${token}-${index}`}>{token}</span>
        ),
      )}
    </>
  );
}

const SIDEBAR_ITEMS = [
  { icon: Home, label: "Home", active: true },
  { icon: Compass, label: "Discover" },
  { icon: Plus, label: "Create" },
  { icon: Inbox, label: "Inbox" },
  { icon: UserRound, label: "Profile" },
];

export function VideoFeed({ initialPosts }: { initialPosts: VideoPost[] }) {
  const [posts] = useState(initialPosts);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [commentsOpen, setCommentsOpen] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"comments" | "creator">("comments");
  const [commentsByPost, setCommentsByPost] = useState<Record<string, VideoComment[]>>(() =>
    Object.fromEntries(initialPosts.map((post) => [post.id, post.comments])),
  );
  const [commentText, setCommentText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const pausedRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    Object.values(videoRefs.current).forEach((video) => {
      if (video) video.muted = muted;
    });
  }, [muted]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const slide = entry.target as HTMLElement;
          const id = slide.dataset.videoId ?? "";
          const index = Number(slide.dataset.index ?? "0");
          const video = videoRefs.current[id];
          if (!video) continue;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            setActiveIndex(index);
            if (!pausedRef.current[id]) {
              video.play().catch(() => {});
            } else {
              video.pause();
            }
          } else {
            video.pause();
          }
        }
      },
      { root, threshold: [0.25, 0.6, 0.9] },
    );
    root.querySelectorAll<HTMLElement>("[data-video-slide]").forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [posts]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const requested = new URLSearchParams(window.location.search).get("v");
    if (!requested) return;
    const index = posts.findIndex((post) => post.id === requested || post.slug === requested);
    if (index < 0) return;
    requestAnimationFrame(() => {
      root.scrollTo({ top: index * root.clientHeight });
    });
  }, [posts]);

  function togglePlay(id: string) {
    const video = videoRefs.current[id];
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPaused((current) => ({ ...current, [id]: false }));
    } else {
      video.pause();
      setPaused((current) => ({ ...current, [id]: true }));
    }
  }

  function toggleLike(id: string) {
    setLiked((current) => ({ ...current, [id]: !current[id] }));
  }

  function toggleSave(id: string) {
    setSaved((current) => ({ ...current, [id]: !current[id] }));
  }

  function openComments(id: string) {
    setCommentsOpen(id);
    setRightTab("comments");
    setCommentText("");
  }

  function submitComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    setCommentsByPost((current) => ({
      ...current,
      [postId]: [...(current[postId] ?? []), { username: "you", text, likes: 0 }],
    }));
    setCommentText("");
  }

  const activePost = posts[activeIndex] ?? posts[0];

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#08080b] text-white">
      {/* Top bar */}
      <header className="relative z-40 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#08080b]/95 px-3 backdrop-blur sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="RentTok home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#16161c] text-tok-cyan">
            <Music2 className="h-4 w-4" />
          </span>
          <span className="text-[19px] font-extrabold tracking-tight tok-logo-glitch">RentTok</span>
          <span className="hidden rounded-full border border-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white/55 sm:inline">
            Mock · RentLens
          </span>
        </Link>

        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-5 text-[13px] sm:text-sm">
          <button type="button" className="font-semibold text-white/50 transition hover:text-white/80">
            Following
          </button>
          <button type="button" className="relative font-bold text-white">
            For You
            <span className="absolute -bottom-2.5 left-1/2 h-[2px] w-7 -translate-x-1/2 rounded-full bg-white" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
            aria-label="Search (decorative in mock)"
          >
            <Search className="h-4 w-4" />
          </button>
          <a
            href="/api/videos"
            className="hidden h-9 items-center rounded-full border border-white/15 px-3 text-xs font-semibold text-white/70 transition hover:border-tok-cyan/50 hover:text-white md:inline-flex"
          >
            API
          </a>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-52 shrink-0 flex-col justify-between border-r border-white/5 px-3 py-5 lg:flex xl:w-60">
          <nav className="space-y-1" aria-label="RentTok navigation">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={
                  item.active
                    ? "flex w-full items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 text-left text-sm font-bold text-white"
                    : "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white/60 transition hover:bg-white/5 hover:text-white"
                }
              >
                <item.icon className={item.label === "Create" ? "h-5 w-5 text-tok-cyan" : "h-5 w-5"} />
                {item.label}
              </button>
            ))}
          </nav>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tok-cyan">Mock platform</p>
            <p className="mt-1.5 text-xs leading-relaxed text-white/55">
              Real-footage apartment tours built for RentLens Phase 2. 8 tours match Rental Property listings; 6 are
              video-only.
            </p>
            <a
              href="/api/videos"
              className="mt-2 inline-block text-xs font-bold text-white underline underline-offset-2"
            >
              GET /api/videos
            </a>
          </div>
        </aside>

        {/* Feed */}
        <main className="flex min-w-0 flex-1 justify-center lg:px-6 lg:py-4">
          <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-black lg:h-full lg:max-h-[860px] lg:rounded-2xl lg:border lg:border-white/10 lg:shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)]">
            <div
              ref={containerRef}
              className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
            >
              {posts.map((post, index) => {
                const isLiked = Boolean(liked[post.id]);
                const isSaved = Boolean(saved[post.id]);
                const isPaused = Boolean(paused[post.id]);
                const comments = commentsByPost[post.id] ?? [];
                const likeCount = post.stats.likes + (isLiked ? 1 : 0);
                return (
                  <section
                    key={post.id}
                    data-video-slide
                    data-video-id={post.id}
                    data-index={index}
                    className="relative h-full w-full shrink-0 snap-start overflow-hidden bg-black"
                    aria-label={`${post.author.displayName}: ${post.onScreenText.join(", ")}`}
                  >
                    <video
                      ref={(element) => {
                        videoRefs.current[post.id] = element;
                      }}
                      src={post.videoUrl}
                      poster={post.posterUrl}
                      loop
                      playsInline
                      muted
                      preload={index === 0 ? "auto" : "metadata"}
                      className="absolute inset-0 h-full w-full cursor-pointer object-cover"
                      onClick={() => togglePlay(post.id)}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/75" />

                    {/* Top chips */}
                    <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur">
                        <Home className="h-3 w-3 text-tok-cyan" /> Apartment tour
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMuted((value) => !value)}
                      className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
                      aria-label={muted ? "Unmute (mock audio)" : "Mute"}
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>

                    {isPaused ? (
                      <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
                        <span className="grid h-16 w-16 place-items-center rounded-full bg-black/45 text-white backdrop-blur">
                          <Play className="ml-1 h-8 w-8" fill="currentColor" />
                        </span>
                      </div>
                    ) : null}

                    {/* Right rail */}
                    <div className="absolute bottom-24 right-2.5 z-20 flex flex-col items-center gap-4 lg:bottom-6">
                      <div className="relative">
                        <span
                          className="grid h-11 w-11 place-items-center rounded-full border-2 border-white text-xs font-extrabold text-black"
                          style={{ backgroundColor: post.author.avatarColor }}
                        >
                          {initials(post.author.displayName)}
                        </span>
                        <span className="absolute -bottom-2 left-1/2 grid h-5 w-5 -translate-x-1/2 place-items-center rounded-full bg-tok-pink text-white">
                          <Plus className="h-3 w-3" strokeWidth={3} />
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className="flex flex-col items-center gap-1"
                        aria-pressed={isLiked}
                        aria-label={isLiked ? "Unlike" : "Like"}
                      >
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-black/30 backdrop-blur transition active:scale-90">
                          <Heart
                            className={isLiked ? "h-6 w-6 text-tok-pink" : "h-6 w-6 text-white"}
                            fill={isLiked ? "currentColor" : "none"}
                            strokeWidth={2}
                          />
                        </span>
                        <span className="tok-shadow-text text-[11px] font-bold">{formatCount(likeCount)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openComments(post.id)}
                        className="flex flex-col items-center gap-1"
                        aria-label={`Open ${post.stats.comments} comments`}
                      >
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-black/30 backdrop-blur transition active:scale-90">
                          <MessageCircle className="h-6 w-6 text-white" strokeWidth={2} />
                        </span>
                        <span className="tok-shadow-text text-[11px] font-bold">
                          {formatCount(post.stats.comments)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSave(post.id)}
                        className="flex flex-col items-center gap-1"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? "Remove from saved" : "Save video"}
                      >
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-black/30 backdrop-blur transition active:scale-90">
                          <Bookmark
                            className={isSaved ? "h-6 w-6 text-[#FACE15]" : "h-6 w-6 text-white"}
                            fill={isSaved ? "currentColor" : "none"}
                            strokeWidth={2}
                          />
                        </span>
                        <span className="tok-shadow-text text-[11px] font-bold">
                          {formatCount(post.stats.saves + (isSaved ? 1 : 0))}
                        </span>
                      </button>

                      <button type="button" className="flex flex-col items-center gap-1" aria-label="Share video">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-black/30 backdrop-blur transition active:scale-90">
                          <Share2 className="h-6 w-6 text-white" strokeWidth={2} />
                        </span>
                        <span className="tok-shadow-text text-[11px] font-bold">{formatCount(post.stats.shares)}</span>
                      </button>

                      <span
                        className="grid h-10 w-10 animate-disc place-items-center rounded-full border border-white/20 bg-gradient-to-br from-[#1d1d24] to-black"
                        aria-hidden="true"
                      >
                        <Music2 className="h-4 w-4 text-white/85" />
                      </span>
                    </div>

                    {/* Caption */}
                    <div className="absolute inset-x-0 bottom-0 z-20 pr-16 lg:pr-20">
                      <div className="bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3.5 pb-20 pt-10 lg:pb-5">
                        <p className="flex items-center gap-1.5 text-[15px] font-extrabold tok-shadow-text">
                          @{post.author.handle}
                          {post.author.verified ? (
                            <BadgeCheck className="h-4 w-4 text-tok-cyan" aria-label="Verified creator" />
                          ) : null}
                        </p>
                        <p className="mt-1 line-clamp-3 text-[13.5px] leading-snug text-white/95 tok-shadow-text">
                          <Caption text={post.caption} />
                        </p>
                        <p className="mt-2 flex items-center gap-1.5 overflow-hidden text-xs text-white/80">
                          <Music2 className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{post.music}</span>
                        </p>
                      </div>
                    </div>

                    {/* Mobile bottom nav */}
                    <nav
                      className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-black/85 px-2 pb-2 pt-1.5 text-[10px] font-semibold text-white/60 backdrop-blur lg:hidden"
                      aria-label="RentTok navigation"
                    >
                      <span className="flex flex-col items-center gap-0.5 text-white">
                        <Home className="h-5 w-5" /> Home
                      </span>
                      <span className="flex flex-col items-center gap-0.5">
                        <Compass className="h-5 w-5" /> Discover
                      </span>
                      <span className="grid h-8 w-11 place-items-center rounded-lg bg-white text-black">
                        <Plus className="h-5 w-5" strokeWidth={3} />
                      </span>
                      <span className="flex flex-col items-center gap-0.5">
                        <Inbox className="h-5 w-5" /> Inbox
                      </span>
                      <span className="flex flex-col items-center gap-0.5">
                        <UserRound className="h-5 w-5" /> Profile
                      </span>
                    </nav>

                    {/* Comments sheet (mobile / tablet — desktop shows the panel on the right) */}
                    {commentsOpen === post.id ? (
                      <div className="absolute inset-x-0 bottom-0 z-40 flex h-[68%] flex-col rounded-t-2xl bg-[#17171c] shadow-[0_-12px_40px_rgba(0,0,0,0.6)] xl:hidden">
                        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                          <p className="text-sm font-bold">{comments.length} comments</p>
                          <button
                            type="button"
                            onClick={() => setCommentsOpen(null)}
                            className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                            aria-label="Close comments"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-4">
                          {comments.map((comment, index) => (
                            <div key={`${comment.username}-${index}`} className="flex gap-3">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-bold text-white/80">
                                {comment.username.slice(0, 2).toUpperCase()}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-white/50">@{comment.username}</p>
                                <p className="mt-0.5 text-sm leading-snug text-white/95">{comment.text}</p>
                                <p className="mt-1 text-[11px] text-white/40">Reply · {comment.likes} likes</p>
                              </div>
                              <Heart className="mt-1 h-4 w-4 shrink-0 text-white/35" />
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={(event) => submitComment(event, post.id)}
                          className="flex items-center gap-2 border-t border-white/10 p-3"
                        >
                          <input
                            value={commentText}
                            onChange={(event) => setCommentText(event.target.value)}
                            placeholder="Add a comment… (mock)"
                            aria-label="Add a comment"
                            className="h-10 flex-1 rounded-full border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 focus:border-tok-cyan/50 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!commentText.trim()}
                            className="grid h-10 w-10 place-items-center rounded-full bg-tok-pink text-white transition disabled:opacity-40"
                            aria-label="Post comment"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                        </form>
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </div>
          </div>
        </main>

        {/* Desktop right panel — comments for the active tour, like the TikTok desktop viewer */}
        {activePost ? (
          <aside className="hidden w-[360px] shrink-0 flex-col border-l border-white/10 bg-[#121216] xl:flex">
            <div className="flex items-center gap-5 border-b border-white/10 px-5 pt-4">
              <button
                type="button"
                onClick={() => setRightTab("comments")}
                className={
                  rightTab === "comments"
                    ? "relative pb-3 text-sm font-bold text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-white"
                    : "pb-3 text-sm font-semibold text-white/45 transition hover:text-white/75"
                }
              >
                Comments
              </button>
              <button
                type="button"
                onClick={() => setRightTab("creator")}
                className={
                  rightTab === "creator"
                    ? "relative pb-3 text-sm font-bold text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-white"
                    : "pb-3 text-sm font-semibold text-white/45 transition hover:text-white/75"
                }
              >
                Creator videos
              </button>
              <span className="ml-auto pb-3 text-xs font-semibold text-white/40">
                {activeIndex + 1} / {posts.length}
              </span>
            </div>

            {rightTab === "comments" ? (
              <>
                <p className="px-5 pt-4 text-center text-sm font-bold">
                  {(commentsByPost[activePost.id] ?? []).length} comments
                </p>
                <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
                  {(commentsByPost[activePost.id] ?? []).map((comment, index) => (
                    <div key={`${comment.username}-${index}`} className="flex gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-bold text-white/80">
                        {comment.username.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white/55">@{comment.username}</p>
                        <p className="mt-0.5 text-sm leading-snug text-white/95">{comment.text}</p>
                        <p className="mt-1 flex items-center gap-3 text-[11px] text-white/40">
                          <span>{["2-6", "2-6", "1w", "2w"][index % 4]}</span>
                          <button type="button" className="font-semibold transition hover:text-white/70">
                            Reply
                          </button>
                        </p>
                      </div>
                      <span className="mt-4 flex shrink-0 items-center gap-1 text-[11px] text-white/45">
                        <Heart className="h-3.5 w-3.5" /> {comment.likes}
                      </span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(event) => submitComment(event, activePost.id)}
                  className="flex items-center gap-2 border-t border-white/10 p-3"
                >
                  <input
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    placeholder="Add a comment… (mock)"
                    aria-label="Add a comment"
                    className="h-10 flex-1 rounded-full border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 focus:border-tok-cyan/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="grid h-10 w-10 place-items-center rounded-full bg-tok-pink text-white transition disabled:opacity-40"
                    aria-label="Post comment"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-4">
                {posts
                  .filter((post) => post.author.handle === activePost.author.handle)
                  .map((post) => (
                    <div key={post.id} className="flex gap-3 rounded-xl p-2 transition hover:bg-white/5">
                      <img
                        src={post.posterUrl}
                        alt=""
                        className="h-20 w-14 shrink-0 rounded-lg object-cover"
                        loading="lazy"
                      />
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-xs leading-snug text-white/85">{post.caption}</p>
                        <p className="mt-1.5 text-[11px] text-white/40">{post.id}</p>
                      </div>
                    </div>
                  ))}
                {posts.filter((post) => post.author.handle === activePost.author.handle).length <= 1 ? (
                  <p className="px-2 pt-2 text-xs leading-relaxed text-white/45">
                    This creator has one tour in the mock feed. Browse For You for more apartments.
                  </p>
                ) : null}
                <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-white/55">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tok-cyan">For RentLens</p>
                  <p className="mt-2">
                    Every tour is available from{" "}
                    <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[11px] text-white/80">
                      /api/videos
                    </code>{" "}
                    with on-screen overlay text and captions so the listing collector can extract price, location and
                    features.
                  </p>
                  <p className="mt-2 text-white/40">
                    Mock platform — creators and engagement numbers are fictional; footage is licensed stock video.
                  </p>
                </div>
              </div>
            )}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
