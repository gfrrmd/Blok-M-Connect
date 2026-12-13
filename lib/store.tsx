"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  demoCircles, demoEvents, demoModerationActions, demoNotifications, demoPosts, demoProfiles, demoReports, demoStories,
  spots as seedSpots,
  type AccountStatus, type AppNotification, type Category, type Circle, type CommunityEvent, type ContentStatus,
  type ModerationAction, type Post, type Profile, type Report, type ReportStatus, type ReportTargetType, type Spot,
  type Story, type UserRole,
} from "./data";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { musicFromRow, musicToRow, sanitizeMusicTrack, type MusicTrack } from "./music";
import { deleteCloudinaryAsset, isCloudinaryConfigured, uploadToCloudinary } from "./cloudinary";

interface ProfileMod { role?: UserRole; status?: AccountStatus; verified?: boolean }

interface Persisted {
  liked: string[];
  saved: string[];
  following: string[];
  rsvps: string[];
  localPosts: Post[];
  extraComments: Record<string, Post["comments"]>;
  likedComments: Record<string, boolean>;
  profile: Profile;
  readNotifications: string[];
  joinedCircles: string[];
  onboarded: boolean;
  // Moderasi dan admin (mode demo lokal)
  demoAdmin: boolean;
  reports: Report[];
  moderationActions: ModerationAction[];
  postStatus: Record<string, ContentStatus>;
  commentStatus: Record<string, ContentStatus>;
  storyStatus: Record<string, ContentStatus>;
  profileMods: Record<string, ProfileMod>;
  localSpots: Spot[] | null;
  localEvents: CommunityEvent[] | null;
  localCircles: Circle[] | null;
  // Story (mode demo lokal)
  localStories: Story[];
  viewedStories: string[];
  likedStories: string[];
}

export interface SpotInput { name: string; area: string; description: string; hours: string; imageFile?: File | null; imagePreviewUrl?: string }
export interface EventInput { title: string; description: string; spotSlug: string; dateLabel: string; timeLabel: string; startsAt?: string }
export interface CircleInput { name: string; interest: string; description: string; category: Category; spotSlug: string }

interface Store {
  ready: boolean;
  isDemoMode: boolean;
  // Mode live (Supabase terkonfigurasi) tanpa sesi login: hanya preview,
  // semua aksi interaktif diarahkan ke /login.
  isGuest: boolean;
  // Sesi login sudah selesai dicek (supaya guard halaman tidak memantul
  // sebelum tahu user sebenarnya sudah login).
  authReady: boolean;
  supabaseConnected: boolean;
  cloudinaryConfigured: boolean;
  userEmail: string | null;
  userId: string | null;
  dataError: string | null;
  retryLoad: () => void;
  refreshData: () => Promise<void>;
  posts: Post[];
  allPosts: Post[];
  spots: Spot[];
  events: CommunityEvent[];
  circles: Circle[];
  joinedCircles: Set<string>;
  onboarded: boolean;
  toggleCircle: (slug: string) => void;
  completeOnboarding: (input: { displayName: string; username: string; bio: string; interests: string[]; favoriteSpotSlug: string }) => Promise<void>;
  profiles: Profile[];
  notifications: AppNotification[];
  unreadCount: number;
  profile: Profile;
  liked: Set<string>;
  saved: Set<string>;
  following: Set<string>;
  rsvps: Set<string>;
  toast: string | null;
  showToast: (msg: string) => void;
  toggleLike: (post: Post) => void;
  toggleSave: (post: Post) => void;
  likedComments: Record<string, boolean>;
  addComment: (postId: string, text: string, parentId?: string | null) => Promise<void>;
  toggleCommentLike: (post: Post, comment: Post["comments"][number]) => void;
  deleteComment: (post: Post, comment: Post["comments"][number]) => Promise<void>;
  toggleFollow: (username: string) => void;
  toggleRsvp: (eventId: string) => void;
  createPost: (input: { caption: string; spotSlug: string; category: Category; image: string; file?: File | null; mentions?: string[]; aspectRatio?: number; music?: MusicTrack | null; videoDurationSeconds?: number; videoTrimStartSeconds?: number; videoTrimEndSeconds?: number; videoFocusX?: number; videoFocusY?: number; videoZoom?: number }) => Promise<void>;
  deleteOwnPost: (post: Post) => Promise<void>;
  updateProfile: (input: { displayName: string; username: string; bio: string; interests?: string[]; favoriteSpotSlug?: string }) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  deleteAvatar: () => Promise<void>;
  markAllNotificationsRead: () => void;
  signOut: () => Promise<void>;
  // Admin dan moderasi
  isAdmin: boolean;
  isSuspended: boolean;
  demoAdminAvailable: boolean;
  enterDemoAdmin: () => void;
  exitDemoAdmin: () => void;
  reports: Report[];
  moderationActions: ModerationAction[];
  submitReport: (input: { targetType: ReportTargetType; targetId: string; targetLabel: string; reason: string; note: string }) => Promise<void>;
  resolveReport: (report: Report, action: "hide" | "delete" | "dismiss" | "done") => Promise<void>;
  adminSetPostStatus: (post: Post, status: ContentStatus) => Promise<void>;
  adminSetCommentStatus: (postId: string, commentId: string, status: ContentStatus) => Promise<void>;
  adminSetUserRole: (person: Profile, role: UserRole) => Promise<void>;
  adminSetUserVerified: (person: Profile, verified: boolean) => Promise<void>;
  adminSetUserStatus: (person: Profile, status: AccountStatus) => Promise<void>;
  adminSaveSpot: (input: SpotInput, existing?: Spot) => Promise<void>;
  adminDeleteSpot: (spot: Spot) => Promise<void>;
  adminSaveEvent: (input: EventInput, existing?: CommunityEvent) => Promise<void>;
  adminDeleteEvent: (event: CommunityEvent) => Promise<void>;
  adminSaveCircle: (input: CircleInput, existing?: Circle) => Promise<void>;
  adminDeleteCircle: (circle: Circle) => Promise<void>;
  submitEvent: (input: EventInput) => Promise<void>;
  submitCircle: (input: CircleInput) => Promise<void>;
  adminReviewEvent: (event: CommunityEvent, approve: boolean) => Promise<void>;
  adminReviewCircle: (circle: Circle, approve: boolean) => Promise<void>;
  pendingApprovals: number;
  // Story 24 jam
  stories: Story[];
  allStories: Story[];
  viewedStories: Set<string>;
  likedStories: Set<string>;
  createStory: (input: { file?: File | null; previewUrl: string; mediaType: "image" | "video"; caption: string; spotSlug?: string; music?: MusicTrack | null; videoDurationSeconds?: number; videoTrimStartSeconds?: number; videoTrimEndSeconds?: number; videoFocusX?: number; videoFocusY?: number; videoZoom?: number }) => Promise<void>;
  viewStory: (story: Story) => void;
  toggleStoryLike: (story: Story) => void;
  deleteStory: (story: Story) => Promise<void>;
  adminSetStoryStatus: (story: Story, status: ContentStatus) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);
const STORAGE_KEY = "blok-m-connect-v2";

const defaultPersisted: Persisted = {
  liked: [], saved: [], following: ["rani.makan", "bimo.jalan", "sinta.thrift"], rsvps: [],
  localPosts: [], extraComments: {}, likedComments: {}, profile: demoProfiles[3], readNotifications: [],
  joinedCircles: ["kopi-sore"], onboarded: false,
  demoAdmin: false, reports: demoReports, moderationActions: demoModerationActions,
  postStatus: {}, commentStatus: {}, storyStatus: {}, profileMods: {},
  localSpots: null, localEvents: null, localCircles: null,
  localStories: [], viewedStories: [], likedStories: [],
};

const slugify = (text: string) =>
  text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || `item-${Date.now()}`;

const nowLabel = () => new Date().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const relativeTimeLabel = (iso: string) => {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return "baru saja";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(then).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [persisted, setPersisted] = useState<Persisted>(defaultPersisted);
  const [remotePosts, setRemotePosts] = useState<Post[] | null>(null);
  const [remoteSpots, setRemoteSpots] = useState<Spot[] | null>(null);
  const [remoteEvents, setRemoteEvents] = useState<CommunityEvent[] | null>(null);
  const [remoteProfiles, setRemoteProfiles] = useState<Profile[] | null>(null);
  const [remoteFollows, setRemoteFollows] = useState<{ followerId: string; followingId: string }[] | null>(null);
  const [remoteCircles, setRemoteCircles] = useState<Circle[] | null>(null);
  const [remoteStories, setRemoteStories] = useState<Story[] | null>(null);
  const [remoteNotifications, setRemoteNotifications] = useState<AppNotification[] | null>(null);
  const [remoteReports, setRemoteReports] = useState<Report[] | null>(null);
  const [remoteActions, setRemoteActions] = useState<ModerationAction[] | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("blok-m-connect-v1");
      if (raw) setPersisted({ ...defaultPersisted, ...(JSON.parse(raw) as Partial<Persisted>) });
    } catch {
      setPersisted(defaultPersisted);
    }
    const t = setTimeout(() => setReady(true), 650);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (ready) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted)); } catch { /* penyimpanan penuh, abaikan */ }
    }
  }, [persisted, ready]);

  const loadRemote = useCallback(async (): Promise<{ postImages: Set<string>; storyMediaUrls: Set<string> } | null> => {
    const supabase = getSupabase();
    if (!supabase) { setAuthReady(true); return null; }
    let loadedPostImages = new Set<string>();
    let loadedStoryMediaUrls = new Set<string>();
    setDataError(null);
    try {
      const sessionRes = await supabase.auth.getSession();
      const session = sessionRes.data.session;
      setUserEmail(session?.user.email ?? null);
      setUserId(session?.user.id ?? null);
      setAuthReady(true);

      const [spotsRes, postsRes, eventsRes, profilesRes, circlesRes, storiesRes, followsRes] = await Promise.all([
        supabase.from("spots").select("*").order("name"),
        supabase.from("posts").select("*, profiles:profiles!posts_author_id_fkey(username, display_name, role, verified), spots(slug), likes(count), comments(id, parent_id, body, status, created_at, user_id, profiles:profiles!comments_user_id_fkey(username, display_name, avatar_url, role, verified), comment_likes(user_id))").order("created_at", { ascending: false }).limit(80),
        supabase.from("events").select("*, spots(slug), circles(slug), organizer:profiles!events_organizer_id_fkey(username), event_rsvps(profiles(username))").order("starts_at").limit(40),
        supabase.from("profiles").select("*").limit(120),
        supabase.from("circles").select("*, spots(slug), creator:profiles!circles_created_by_fkey(username), circle_members(profiles(username))").order("name"),
        supabase.from("stories").select("*, profiles:profiles!stories_user_id_fkey(username, display_name, role, verified), spots(slug), story_likes(count)").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(80),
        supabase.from("follows").select("follower_id, following_id"),
      ]);
      if (spotsRes.error) throw spotsRes.error;
      if (postsRes.error) throw postsRes.error;
      if (eventsRes.error) throw eventsRes.error;
      if (profilesRes.error) throw profilesRes.error;
      if (followsRes.error) throw followsRes.error;

      const followRows = (followsRes.data ?? []).map((f: Record<string, unknown>) => ({
        followerId: String(f.follower_id), followingId: String(f.following_id),
      }));
      setRemoteFollows(followRows);
      const followerCounts = new Map<string, number>();
      const followingCounts = new Map<string, number>();
      for (const f of followRows) {
        followerCounts.set(f.followingId, (followerCounts.get(f.followingId) ?? 0) + 1);
        followingCounts.set(f.followerId, (followingCounts.get(f.followerId) ?? 0) + 1);
      }

      const spotList: Spot[] = (spotsRes.data ?? []).map((s: Record<string, unknown>) => ({
        id: String(s.id), slug: String(s.slug), name: String(s.name), area: String(s.area ?? ""),
        description: String(s.description ?? ""), hours: String(s.hours ?? ""),
        image: String(s.image_url ?? seedSpots[0].image), imageAlt: String(s.image_alt ?? s.name),
        tags: Array.isArray(s.tags) ? (s.tags as string[]) : [],
        mapsUrl: String(s.maps_url ?? "https://www.google.com/maps/search/?api=1&query=Blok+M+Jakarta"),
      }));
      setRemoteSpots(spotList);

      if (profilesRes.data) {
        const mapped: Profile[] = profilesRes.data.map((p: Record<string, unknown>) => ({
          id: String(p.id), username: String(p.username), displayName: String(p.display_name ?? p.username),
          bio: String(p.bio ?? ""), badge: p.badge && p.badge !== "Anak M" ? String(p.badge) : "",
          followers: followerCounts.get(String(p.id)) ?? 0, following: followingCounts.get(String(p.id)) ?? 0,
          interests: Array.isArray(p.interests) ? (p.interests as string[]) : [],
          favoriteSpotSlug: spotList.find((s) => s.id === p.favorite_spot_id)?.slug ?? "taman-literasi",
          role: p.role === "admin" ? "admin" : "member",
          verified: Boolean(p.verified),
          status: p.status === "suspended" ? "suspended" : "active",
          avatarUrl: p.avatar_url ? String(p.avatar_url) : undefined,
          avatarPublicId: p.avatar_public_id ? String(p.avatar_public_id) : undefined,
        }));
        setRemoteProfiles(mapped);
        const mine = mapped.find((p) => p.id === session?.user.id);
        // Daftar mengikuti milik user login sumbernya database, bukan
        // localStorage, supaya benar setelah refresh/ganti perangkat.
        const myFollowing = session?.user.id
          ? followRows
              .filter((f) => f.followerId === session.user.id)
              .map((f) => mapped.find((person) => person.id === f.followingId)?.username)
              .filter((username): username is string => Boolean(username))
          : [];
        setPersisted((prev) => ({
          ...prev,
          following: myFollowing,
          ...(mine ? { profile: mine } : {}),
        }));
      }
      if (postsRes.data) {
        loadedPostImages = new Set(postsRes.data.map((p: Record<string, any>) => String(p.image_url ?? "")));
        setRemotePosts(postsRes.data.map((p: Record<string, any>) => ({
          id: String(p.id), authorId: String(p.author_id),
          username: p.profiles?.username ?? "pengguna",
          displayName: p.profiles?.display_name ?? p.profiles?.username ?? "Pengguna",
          authorRole: p.profiles?.role === "admin" ? "admin" : "member",
          authorVerified: Boolean(p.profiles?.verified),
          image: String(p.image_url ?? seedSpots[0].image),
          imageAlt: String(p.image_alt ?? "Foto postingan Blok M Connect"),
          caption: String(p.caption ?? ""), spotSlug: p.spots?.slug ?? "terminal-blok-m",
          category: (p.category ?? "Nongkrong") as Category,
          likes: p.likes?.[0]?.count ?? 0,
          timeLabel: new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
          comments: (p.comments ?? []).map((c: Record<string, any>) => ({
            id: String(c.id), username: c.profiles?.username ?? "pengguna",
            displayName: c.profiles?.display_name ?? c.profiles?.username ?? "Pengguna",
            avatarUrl: c.profiles?.avatar_url ? String(c.profiles.avatar_url) : undefined,
            authorRole: c.profiles?.role === "admin" ? "admin" : "member",
            authorVerified: Boolean(c.profiles?.verified),
            text: String(c.body), parentId: c.parent_id ? String(c.parent_id) : null,
            createdAt: c.created_at ? new Date(c.created_at).getTime() : undefined,
            likes: Array.isArray(c.comment_likes) ? c.comment_likes.length : 0,
            likedByMe: Array.isArray(c.comment_likes) && Boolean(session?.user.id) && c.comment_likes.some((like: Record<string, any>) => like.user_id === session?.user.id),
            status: (c.status ?? "visible") as ContentStatus,
          })),
          status: (p.status ?? "visible") as ContentStatus,
          mediaType: p.media_type === "video" ? "video" : "image",
          cloudinaryPublicId: p.cloudinary_public_id ? String(p.cloudinary_public_id) : undefined, music: musicFromRow(p), aspectRatio: typeof p.aspect_ratio === "number" ? p.aspect_ratio : undefined,
          videoDurationSeconds: typeof p.video_duration_seconds === "number" ? p.video_duration_seconds : undefined,
          videoTrimStartSeconds: typeof p.video_trim_start_seconds === "number" ? p.video_trim_start_seconds : undefined,
          videoTrimEndSeconds: typeof p.video_trim_end_seconds === "number" ? p.video_trim_end_seconds : undefined,
          videoFocusX: typeof p.video_focus_x === "number" ? p.video_focus_x : undefined,
          videoFocusY: typeof p.video_focus_y === "number" ? p.video_focus_y : undefined,
          videoZoom: typeof p.video_zoom === "number" ? p.video_zoom : undefined,
        })));
      }
      if (eventsRes.data) {
        setRemoteEvents(eventsRes.data.map((e: Record<string, any>) => ({
          id: String(e.id), title: String(e.title), spotSlug: e.spots?.slug ?? "terminal-blok-m",
          dateLabel: new Date(e.starts_at).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }),
          timeLabel: new Date(e.starts_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
          description: String(e.description ?? ""),
          image: String(e.image_url ?? seedSpots[0].image), imageAlt: String(e.image_alt ?? e.title),
          attendees: e.event_rsvps?.[0]?.count ?? (e.event_rsvps?.length ?? 0),
          attendeeUsernames: (e.event_rsvps ?? []).map((r: Record<string, any>) => r.profiles?.username).filter(Boolean),
          circleSlug: e.circles?.slug, demo: Boolean(e.is_example),
          status: (e.status ?? "approved") as CommunityEvent["status"],
          organizerUsername: e.organizer?.username ? String(e.organizer.username) : undefined,
        })));
      }
      if (!circlesRes.error && circlesRes.data) {
        setRemoteCircles(circlesRes.data.map((c: Record<string, any>) => ({
          id: String(c.id), slug: String(c.slug), name: String(c.name), interest: String(c.interest),
          description: String(c.description ?? ""), category: (c.category ?? "Nongkrong") as Category,
          spotSlug: c.spots?.slug ?? "taman-literasi",
          memberUsernames: (c.circle_members ?? []).map((m: Record<string, any>) => m.profiles?.username).filter(Boolean),
          demo: Boolean(c.is_example),
          status: (c.status ?? "approved") as Circle["status"],
          createdByUsername: c.creator?.username ? String(c.creator.username) : undefined,
        })));
      }
      if (!storiesRes.error && storiesRes.data) {
        loadedStoryMediaUrls = new Set(storiesRes.data.map((s: Record<string, any>) => String(s.media_url ?? "")));
        setRemoteStories(storiesRes.data.map((s: Record<string, any>) => ({
          id: String(s.id), username: s.profiles?.username ?? "pengguna",
          displayName: s.profiles?.display_name ?? s.profiles?.username ?? "Pengguna",
          authorRole: s.profiles?.role === "admin" ? "admin" : "member",
          authorVerified: Boolean(s.profiles?.verified),
          mediaUrl: String(s.media_url), mediaType: s.media_type === "video" ? "video" : "image",
          caption: String(s.caption ?? ""), spotSlug: s.spots?.slug,
          createdAt: new Date(s.created_at).getTime(), expiresAt: new Date(s.expires_at).getTime(),
          likes: s.story_likes?.[0]?.count ?? 0,
          status: (s.status ?? "visible") as ContentStatus,
          cloudinaryPublicId: s.cloudinary_public_id ? String(s.cloudinary_public_id) : undefined,
          music: musicFromRow(s),
          videoDurationSeconds: typeof s.video_duration_seconds === "number" ? s.video_duration_seconds : undefined,
          videoTrimStartSeconds: typeof s.video_trim_start_seconds === "number" ? s.video_trim_start_seconds : undefined,
          videoTrimEndSeconds: typeof s.video_trim_end_seconds === "number" ? s.video_trim_end_seconds : undefined,
          videoFocusX: typeof s.video_focus_x === "number" ? s.video_focus_x : undefined,
          videoFocusY: typeof s.video_focus_y === "number" ? s.video_focus_y : undefined,
          videoZoom: typeof s.video_zoom === "number" ? s.video_zoom : undefined,
        })));
      }

      // Notifikasi milik user login. Hint FK aktor wajib: notifications
      // punya user_id dan actor_id yang sama-sama menunjuk profiles.
      // Error di sini tidak menggagalkan muatan data lain.
      if (session) {
        const notifRes = await supabase.from("notifications")
          .select("id, kind, body, post_id, event_id, is_read, created_at, actor:profiles!notifications_actor_id_fkey(username, display_name, avatar_url, role, verified)")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(60);
        if (notifRes.error) setRemoteNotifications(null);
        if (!notifRes.error && notifRes.data) {
          setRemoteNotifications(notifRes.data.map((n: Record<string, any>) => {
            const kind = (["like", "comment", "follow", "event"].includes(n.kind) ? n.kind : "event") as AppNotification["kind"];
            const actorUsername = n.actor?.username ? String(n.actor.username) : undefined;
            const body = String(n.body ?? "");
            const href = kind === "follow" && actorUsername
              ? `/profile/${encodeURIComponent(actorUsername)}`
              : (kind === "like" || kind === "comment") && n.post_id
                ? `/post/${encodeURIComponent(String(n.post_id))}`
                : kind === "event"
                  ? "/community?tab=events"
                  : actorUsername ? `/profile/${encodeURIComponent(actorUsername)}` : "/";
            return {
              id: String(n.id),
              kind,
              text: actorUsername ? `@${actorUsername} ${body}`.trim() : body,
              body,
              timeLabel: relativeTimeLabel(String(n.created_at)),
              href,
              isRead: Boolean(n.is_read),
              actorUsername,
              actorDisplayName: n.actor?.display_name ? String(n.actor.display_name) : actorUsername,
              actorAvatarUrl: n.actor?.avatar_url ? String(n.actor.avatar_url) : undefined,
              actorRole: n.actor?.role === "admin" ? "admin" as UserRole : "member" as UserRole,
              actorVerified: Boolean(n.actor?.verified),
            };
          }));
        }
      } else {
        setRemoteNotifications(null);
      }

      // Laporan dan log hanya terbaca admin karena RLS. Non-admin menerima daftar kosong.
      if (session) {
        const [reportsRes, actionsRes] = await Promise.all([
          supabase.from("reports").select("*, reporter:profiles!reports_reporter_id_fkey(username), reviewer:profiles!reports_reviewed_by_fkey(username)").order("created_at", { ascending: false }).limit(120),
          supabase.from("moderation_actions").select("*, profiles:profiles!moderation_actions_admin_id_fkey(username)").order("created_at", { ascending: false }).limit(120),
        ]);
        if (!reportsRes.error && reportsRes.data) {
          setRemoteReports(reportsRes.data.map((r: Record<string, any>) => ({
            id: String(r.id), reporterUsername: r.reporter?.username ?? "pengguna",
            targetType: r.target_type as ReportTargetType, targetId: String(r.target_id),
            targetLabel: String(r.target_label ?? ""), reason: String(r.reason), note: String(r.note ?? ""),
            status: r.status as ReportStatus,
            createdLabel: new Date(r.created_at).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
            reviewedBy: r.reviewer?.username,
          })));
        }
        if (!actionsRes.error && actionsRes.data) {
          setRemoteActions(actionsRes.data.map((a: Record<string, any>) => ({
            id: String(a.id), adminUsername: a.profiles?.username ?? "admin", action: String(a.action),
            targetType: String(a.target_type), targetId: String(a.target_id), targetLabel: String(a.target_label ?? ""),
            reason: String(a.reason ?? ""),
            createdLabel: new Date(a.created_at).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
          })));
        }
      }
      return { postImages: loadedPostImages, storyMediaUrls: loadedStoryMediaUrls };
    } catch {
      setDataError("Data belum bisa dimuat. Coba lagi sebentar.");
      setAuthReady(true);
      return null;
    }
  }, []);

  useEffect(() => {
    void loadRemote();
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
      setUserId(session?.user.id ?? null);
      void loadRemote();
    });
    return () => data.subscription.unsubscribe();
  }, [loadRemote]);

  const profile: Profile = useMemo(() => {
    const mod = persisted.profileMods[persisted.profile.username];
    const base = { ...persisted.profile, badge: persisted.profile.badge === "Anak M" ? "" : persisted.profile.badge, role: mod?.role ?? persisted.profile.role ?? "member", verified: mod?.verified ?? persisted.profile.verified ?? false, status: mod?.status ?? persisted.profile.status ?? "active" };
    if (isSupabaseConfigured && userId && remoteFollows) {
      return {
        ...base,
        followers: remoteFollows.filter((f) => f.followingId === userId).length,
        following: remoteFollows.filter((f) => f.followerId === userId).length,
      };
    }
    return base;
  }, [persisted.profile, persisted.profileMods, userId, remoteFollows]);

  const demoAdminAvailable = !isSupabaseConfigured;
  const isAdmin = profile.role === "admin" || (demoAdminAvailable && persisted.demoAdmin);
  const isSuspended = profile.status === "suspended";
  const liveAdmin = isSupabaseConfigured && Boolean(userId) && profile.role === "admin";
  // Mode live: Supabase terkonfigurasi. Di mode ini tidak ada data dummy
  // sama sekali dan guest (belum login) hanya bisa melihat-lihat.
  const isLive = isSupabaseConfigured;
  const isGuest = isLive && !userId;
  const requireLogin = useCallback(() => {
    if (!isLive || userId) return false;
    if (typeof window !== "undefined") window.location.assign("/login");
    return true;
  }, [isLive, userId]);

  const applyProfileMods = useCallback((list: Profile[]): Profile[] =>
    list.map((p) => {
      const mod = persisted.profileMods[p.username];
      const badge = p.badge === "Anak M" ? "" : p.badge;
      if (!mod) return { role: "member" as UserRole, status: "active" as AccountStatus, ...p, badge };
      return { ...p, badge, role: mod.role ?? p.role ?? "member", verified: mod.verified ?? p.verified ?? false, status: mod.status ?? p.status ?? "active" };
    }), [persisted.profileMods]);

  const profiles = useMemo(() => applyProfileMods(remoteProfiles ?? (isLive ? [] : demoProfiles)).filter((person) => !isLive || !person.demo).map((person) => {
    const counted = isLive && remoteFollows
      ? {
          ...person,
          followers: remoteFollows.filter((f) => f.followingId === person.id).length,
          following: remoteFollows.filter((f) => f.followerId === person.id).length,
        }
      : person;
    return counted.username === profile.username || counted.id === profile.id
      ? { ...counted, displayName: profile.displayName, avatarUrl: profile.avatarUrl, avatarPublicId: profile.avatarPublicId }
      : counted;
  }), [remoteProfiles, applyProfileMods, profile, isLive, remoteFollows]);

  // Username yang diikuti user login, dari relasi follows database.
  const followingUsernames = useMemo(() => {
    if (!isLive) return persisted.following;
    if (!userId) return [];
    if (!remoteFollows) return persisted.following.filter((username) => profiles.some((person) => person.username === username));
    return remoteFollows
      .filter((f) => f.followerId === userId)
      .map((f) => profiles.find((person) => person.id === f.followingId)?.username)
      .filter((username): username is string => Boolean(username));
  }, [isLive, userId, remoteFollows, persisted.following, profiles]);

  const allPosts = useMemo(() => {
    const base = (remotePosts ?? (isLive ? [] : demoPosts)).filter((p) => !isLive || !p.demo);
    const remoteImages = new Set(base.map((p) => p.image));
    // Di mode live, salinan lokal hanya postingan optimistis milik user
    // yang sedang login; sisa era demo (demo:true / tanpa authorId) dibuang.
    const local = isLive
      ? persisted.localPosts.filter((p) => !p.demo && p.authorId === userId && !remoteImages.has(p.image))
      : remotePosts ? persisted.localPosts.filter((p) => !remoteImages.has(p.image)) : persisted.localPosts;
    return [...local, ...base].map((p) => ({
      ...p,
      status: persisted.postStatus[p.id] ?? p.status ?? "visible",
      comments: Array.from(new Map([...p.comments, ...(persisted.extraComments[p.id] ?? [])].map((c) => [c.id, c])).values()).map((c) => ({
        ...c, status: persisted.commentStatus[c.id] ?? c.status ?? "visible",
      })),
    }));
  }, [remotePosts, persisted.localPosts, persisted.extraComments, persisted.postStatus, persisted.commentStatus, isLive, userId]);

  const posts = useMemo(
    () => allPosts
      .filter((p) => p.status === "visible")
      .map((p) => ({ ...p, comments: p.comments.filter((c) => c.status === "visible") })),
    [allPosts],
  );

  const spots = isLive ? (remoteSpots ?? []) : (persisted.localSpots ?? remoteSpots ?? seedSpots);
  const events = isLive
    ? (remoteEvents ?? []).filter((e) => !e.demo)
    : (persisted.localEvents ?? remoteEvents ?? demoEvents);
  const circles = isLive
    ? (remoteCircles ?? []).filter((c) => !c.demo)
    : (persisted.localCircles ?? remoteCircles ?? demoCircles);

  const allStories = useMemo(() => {
    const base = (remoteStories ?? (isLive ? [] : demoStories)).filter((s) => !isLive || !s.demo);
    const remoteMedia = new Set(base.map((s) => s.mediaUrl));
    const local = isLive
      ? persisted.localStories.filter((s) => !s.demo && s.username === profile.username && !remoteMedia.has(s.mediaUrl))
      : remoteStories ? persisted.localStories.filter((s) => !remoteMedia.has(s.mediaUrl)) : persisted.localStories;
    return [...local, ...base]
      .map((s) => ({ ...s, status: persisted.storyStatus[s.id] ?? s.status ?? "visible" }))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [remoteStories, persisted.localStories, persisted.storyStatus, isLive, profile.username]);

  const stories = useMemo(
    () => allStories.filter((s) => s.status === "visible" && s.expiresAt > Date.now()),
    [allStories],
  );

  const reports = isLive ? (remoteReports ?? []) : (remoteReports ?? persisted.reports);
  const moderationActions = isLive ? (remoteActions ?? []) : (remoteActions ?? persisted.moderationActions);
  // Mode live: notifikasi asli dari database (guest selalu kosong).
  // Mode demo lokal tetap menampilkan contoh, status dibaca dari localStorage.
  const notifications: AppNotification[] = isLive
    ? (userId ? remoteNotifications ?? [] : [])
    : demoNotifications.map((n) => ({ ...n, isRead: persisted.readNotifications.includes(n.id) }));

  const toggleIn = (key: "liked" | "saved" | "following" | "rsvps" | "joinedCircles" | "viewedStories" | "likedStories", value: string) => {
    let nowActive = false;
    setPersisted((prev) => {
      const has = prev[key].includes(value);
      nowActive = !has;
      return { ...prev, [key]: has ? prev[key].filter((v) => v !== value) : [...prev[key], value] };
    });
    return nowActive;
  };

  const remoteWrite = async (fn: (supabase: NonNullable<ReturnType<typeof getSupabase>>, uid: string) => PromiseLike<unknown>) => {
    const supabase = getSupabase();
    if (!supabase || !userId) return;
    try { await fn(supabase, userId); } catch { showToast("Perubahan belum tersimpan. Coba lagi nanti."); }
  };

  const logAction = async (action: string, targetType: string, targetId: string, targetLabel: string, reason = "") => {
    const entry: ModerationAction = {
      id: `mod-${Date.now()}`, adminUsername: profile.username, action, targetType, targetId, targetLabel,
      reason, createdLabel: nowLabel(), demo: !liveAdmin,
    };
    if (liveAdmin) {
      const supabase = getSupabase();
      if (supabase && userId) {
        await supabase.from("moderation_actions").insert({
          admin_id: userId, action, target_type: targetType, target_id: targetId, target_label: targetLabel, reason,
        });
      }
    } else {
      setPersisted((prev) => ({ ...prev, moderationActions: [entry, ...prev.moderationActions] }));
    }
  };

  const guardSuspended = (what: string) => {
    if (!isSuspended) return false;
    showToast(`Akun kamu sedang dibatasi admin, jadi belum bisa ${what}. Hubungi admin komunitas kalau ini keliru.`);
    return true;
  };

  const value: Store = {
    ready,
    isDemoMode: !isSupabaseConfigured,
    isGuest, authReady,
    supabaseConnected: isSupabaseConfigured && !dataError,
    cloudinaryConfigured: isCloudinaryConfigured,
    userEmail, userId, dataError,
    retryLoad: () => void loadRemote(),
    refreshData: async () => { await loadRemote(); },
    posts, allPosts, spots, events, circles,
    joinedCircles: new Set(isLive ? persisted.joinedCircles.filter((slug) => circles.some((c) => c.slug === slug)) : persisted.joinedCircles),
    onboarded: persisted.onboarded,
    toggleCircle: (slug) => {
      if (requireLogin()) return;
      const active = toggleIn("joinedCircles", slug);
      showToast(active ? "Kamu gabung circle ini. Kenalan lewat postingan dan eventnya ya." : "Kamu keluar dari circle ini.");
      const circle = circles.find((c) => c.slug === slug);
      if (circle && !circle.demo) void remoteWrite((s, uid) => active
        ? s.from("circle_members").insert({ circle_id: circle.id, user_id: uid })
        : s.from("circle_members").delete().eq("circle_id", circle.id).eq("user_id", uid));
    },
    completeOnboarding: async ({ displayName, username, bio, interests, favoriteSpotSlug }) => {
      if (requireLogin()) return;
      setPersisted((prev) => ({
        ...prev, onboarded: true,
        profile: { ...prev.profile, displayName, username, bio, interests, favoriteSpotSlug },
      }));
      const spot = spots.find((s) => s.slug === favoriteSpotSlug);
      await remoteWrite((supabase, uid) => supabase.from("profiles")
        .update({ display_name: displayName, username, bio, interests, favorite_spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null })
        .eq("id", uid));
    },
    profiles,
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
    profile,
    liked: new Set(isLive ? persisted.liked.filter((id) => allPosts.some((post) => post.id === id)) : persisted.liked),
    saved: new Set(isLive ? persisted.saved.filter((id) => allPosts.some((post) => post.id === id)) : persisted.saved),
    following: new Set(followingUsernames),
    rsvps: new Set(isLive ? persisted.rsvps.filter((id) => events.some((event) => event.id === id)) : persisted.rsvps),
    toast, showToast,
    toggleLike: (post) => {
      if (requireLogin()) return;
      const active = toggleIn("liked", post.id);
      if (!post.demo) void remoteWrite((s, uid) => active
        ? s.from("likes").insert({ post_id: post.id, user_id: uid })
        : s.from("likes").delete().eq("post_id", post.id).eq("user_id", uid));
    },
    toggleSave: (post) => {
      if (requireLogin()) return;
      const active = toggleIn("saved", post.id);
      showToast(active ? "Tersimpan di tab Saved profilmu." : "Dihapus dari Saved.");
      if (!post.demo) void remoteWrite((s, uid) => active
        ? s.from("saves").insert({ post_id: post.id, user_id: uid })
        : s.from("saves").delete().eq("post_id", post.id).eq("user_id", uid));
    },
    likedComments: persisted.likedComments,
    addComment: async (postId, text, parentId = null) => {
      if (requireLogin()) throw new Error("Login dulu untuk berkomentar.");
      if (guardSuspended("berkomentar")) throw new Error("Akun kamu sedang dibatasi.");
      const post = allPosts.find((p) => p.id === postId);
      const livePost = isSupabaseConfigured && post && !post.demo;
      if (livePost && !userId) {
        showToast("Login dulu untuk berkomentar.");
        throw new Error("Login dulu untuk berkomentar.");
      }
      if (livePost && parentId?.startsWith("local-")) {
        showToast("Tunggu komentar sebelumnya terkirim.");
        throw new Error("Komentar sebelumnya belum terkirim.");
      }
      const comment: Post["comments"][number] = {
        id: `local-${Date.now()}`, username: profile.username, displayName: profile.displayName,
        avatarUrl: profile.avatarUrl, authorRole: profile.role, authorVerified: profile.verified, text, parentId: parentId ?? null,
        createdAt: Date.now(), likes: 0, likedByMe: false, status: "visible",
      };
      setPersisted((prev) => ({
        ...prev,
        extraComments: { ...prev.extraComments, [postId]: [...(prev.extraComments[postId] ?? []), comment] },
      }));
      if (!livePost) return;
      const supabase = getSupabase();
      if (!supabase || !userId) return;
      const { data, error } = await supabase.from("comments")
        .insert({ post_id: postId, user_id: userId, body: text, parent_id: parentId ?? null })
        .select("id, parent_id, body, status, created_at, profiles:profiles!comments_user_id_fkey(username, display_name, avatar_url, role, verified)")
        .single();
      if (error || !data) {
        setPersisted((prev) => ({
          ...prev,
          extraComments: {
            ...prev.extraComments,
            [postId]: (prev.extraComments[postId] ?? []).filter((item) => item.id !== comment.id),
          },
        }));
        showToast("Komentar belum terkirim. Coba lagi nanti.");
        throw new Error("Komentar belum terkirim.");
      }
      const saved: Post["comments"][number] = {
        ...comment,
        id: String(data.id),
        parentId: data.parent_id ? String(data.parent_id) : null,
        createdAt: data.created_at ? new Date(data.created_at).getTime() : comment.createdAt,
        username: (data as Record<string, any>).profiles?.username ?? comment.username,
        displayName: (data as Record<string, any>).profiles?.display_name ?? comment.displayName,
        avatarUrl: (data as Record<string, any>).profiles?.avatar_url ?? comment.avatarUrl,
        authorRole: (data as Record<string, any>).profiles?.role === "admin" ? "admin" : comment.authorRole,
        authorVerified: Boolean((data as Record<string, any>).profiles?.verified) || comment.authorVerified,
      };
      setPersisted((prev) => ({
        ...prev,
        extraComments: {
          ...prev.extraComments,
          [postId]: (prev.extraComments[postId] ?? []).map((item) => item.id === comment.id ? saved : item),
        },
      }));
    },
    toggleCommentLike: (post, comment) => {
      if (requireLogin()) return;
      const current = persisted.likedComments[comment.id] ?? comment.likedByMe ?? false;
      const next = !current;
      setPersisted((prev) => ({ ...prev, likedComments: { ...prev.likedComments, [comment.id]: next } }));
      if (isSupabaseConfigured && !post.demo && !comment.id.startsWith("local-")) {
        if (!userId) {
          showToast("Login dulu untuk menyukai komentar.");
          setPersisted((prev) => ({ ...prev, likedComments: { ...prev.likedComments, [comment.id]: current } }));
          return;
        }
        void remoteWrite((s, uid) => next
          ? s.from("comment_likes").insert({ comment_id: comment.id, user_id: uid })
          : s.from("comment_likes").delete().eq("comment_id", comment.id).eq("user_id", uid));
      }
    },
    deleteComment: async (post, comment) => {
      if (requireLogin()) throw new Error("Login dulu untuk menghapus komentar.");
      const descendants = post.comments.filter((item) => item.parentId === comment.id).map((item) => item.id);
      if (isSupabaseConfigured && !post.demo && !comment.id.startsWith("local-")) {
        if (!userId) throw new Error("Login dulu untuk menghapus komentar.");
        const supabase = getSupabase();
        if (!supabase) throw new Error("Komentar belum bisa dihapus.");
        const { error } = await supabase.from("comments").delete().eq("id", comment.id);
        if (error) {
          showToast("Komentar gagal dihapus. Coba lagi nanti.");
          throw new Error("Komentar gagal dihapus.");
        }
      }
      setPersisted((prev) => ({
        ...prev,
        commentStatus: {
          ...prev.commentStatus,
          [comment.id]: "removed",
          ...Object.fromEntries(descendants.map((id) => [id, "removed" as ContentStatus])),
        },
        extraComments: {
          ...prev.extraComments,
          [post.id]: (prev.extraComments[post.id] ?? []).filter((item) => item.id !== comment.id && item.parentId !== comment.id),
        },
      }));
      showToast("Komentar dihapus.");
    },
    toggleFollow: (username) => {
      if (requireLogin()) return;
      const target = profiles.find((p) => p.username === username);
      if (!isLive || !userId || !target || target.demo) {
        const active = toggleIn("following", username);
        showToast(active ? `Sekarang mengikuti @${username}.` : `Berhenti mengikuti @${username}.`);
        return;
      }
      const active = !followingUsernames.includes(username);
      // Optimistis: tombol + angka followers/following berubah seketika.
      setRemoteFollows((prev) => {
        const rows = prev ?? [];
        return active
          ? [...rows.filter((f) => !(f.followerId === userId && f.followingId === target.id)), { followerId: userId, followingId: target.id }]
          : rows.filter((f) => !(f.followerId === userId && f.followingId === target.id));
      });
      setPersisted((prev) => ({
        ...prev,
        following: active
          ? [...prev.following.filter((u) => u !== username), username]
          : prev.following.filter((u) => u !== username),
      }));
      showToast(active ? `Sekarang mengikuti @${username}.` : `Berhenti mengikuti @${username}.`);
      void (async () => {
        const supabase = getSupabase();
        const rollback = () => {
          setRemoteFollows((prev) => {
            const rows = prev ?? [];
            return active
              ? rows.filter((f) => !(f.followerId === userId && f.followingId === target.id))
              : [...rows.filter((f) => !(f.followerId === userId && f.followingId === target.id)), { followerId: userId, followingId: target.id }];
          });
          setPersisted((prev) => ({
            ...prev,
            following: active
              ? prev.following.filter((u) => u !== username)
              : [...prev.following.filter((u) => u !== username), username],
          }));
          showToast(active ? `Gagal mengikuti @${username}. Coba lagi nanti.` : `Gagal berhenti mengikuti @${username}. Coba lagi nanti.`);
        };
        if (!supabase) { rollback(); return; }
        try {
          const { error } = active
            ? await supabase.from("follows").insert({ follower_id: userId, following_id: target.id })
            : await supabase.from("follows").delete().eq("follower_id", userId).eq("following_id", target.id);
          if (error) rollback();
        } catch {
          rollback();
        }
      })();
    },
    toggleRsvp: (eventId) => {
      if (requireLogin()) return;
      const active = toggleIn("rsvps", eventId);
      showToast(active ? "RSVP tercatat. Sampai ketemu di Blok M." : "RSVP dibatalkan.");
      const event = events.find((e) => e.id === eventId);
      if (event && !event.demo) void remoteWrite((s, uid) => active
        ? s.from("event_rsvps").insert({ event_id: eventId, user_id: uid })
        : s.from("event_rsvps").delete().eq("event_id", eventId).eq("user_id", uid));
    },
    createPost: async ({ caption, spotSlug, category, image, file, mentions, aspectRatio, music, videoDurationSeconds, videoTrimStartSeconds, videoTrimEndSeconds, videoFocusX, videoFocusY, videoZoom }) => {
      if (requireLogin()) throw new Error("Login dulu untuk posting.");
      if (isSuspended) throw new Error("Akun kamu sedang dibatasi admin, jadi belum bisa posting. Hubungi admin komunitas kalau ini keliru.");
      const supabase = getSupabase();
      if (supabase && userId) {
        let imageUrl = image;
        let publicId: string | undefined;
        let mediaType: "image" | "video" = file?.type.startsWith("video/") ? "video" : "image";
        if (file && isCloudinaryConfigured) {
          const uploaded = await uploadToCloudinary(file, "posts");
          imageUrl = uploaded.url;
          publicId = uploaded.publicId;
          mediaType = uploaded.resourceType;
        } else if (file) {
          const path = `${userId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "-")}`;
          const upload = await supabase.storage.from("post-media").upload(path, file);
          if (upload.error) throw new Error("Upload media gagal. Coba lagi nanti.");
          imageUrl = supabase.storage.from("post-media").getPublicUrl(path).data.publicUrl;
        }
        const spot = spots.find((s) => s.slug === spotSlug);
        // Tampilkan seketika di feed/profil; salinan lokal ini dibersihkan
        // setelah refresh data membuktikan baris remote sudah terbaca.
        const optimistic: Post = {
          id: `local-post-${Date.now()}`, authorId: userId, username: profile.username,
          displayName: profile.displayName, authorRole: profile.role, authorVerified: profile.verified, image: imageUrl,
          imageAlt: "Media postingan yang baru kamu buat", caption, spotSlug, category,
          likes: 0, timeLabel: "Baru saja", comments: [], mentions: mentions ?? [],
          mediaType, status: "visible", aspectRatio: aspectRatio ?? 3 / 4,
          cloudinaryPublicId: publicId,
          music: music ? sanitizeMusicTrack(music) : null,
          videoDurationSeconds, videoTrimStartSeconds, videoTrimEndSeconds, videoFocusX, videoFocusY, videoZoom,
        };
        setPersisted((prev) => ({ ...prev, localPosts: [optimistic, ...prev.localPosts.filter((p) => p.image !== imageUrl)] }));
        const { error } = await supabase.from("posts").insert({
          author_id: userId, caption, category, image_url: imageUrl,
          image_alt: "Media postingan Blok M Connect", spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null,
          media_type: mediaType, cloudinary_public_id: publicId ?? null, aspect_ratio: aspectRatio ?? null, ...musicToRow(music),
          video_duration_seconds: mediaType === "video" ? videoDurationSeconds ?? null : null,
          video_trim_start_seconds: mediaType === "video" ? videoTrimStartSeconds ?? 0 : null,
          video_trim_end_seconds: mediaType === "video" ? videoTrimEndSeconds ?? videoDurationSeconds ?? null : null,
          video_focus_x: mediaType === "video" ? videoFocusX ?? 50 : null,
          video_focus_y: mediaType === "video" ? videoFocusY ?? 50 : null,
          video_zoom: mediaType === "video" ? videoZoom ?? 1 : null,
        });
        if (error) {
          setPersisted((prev) => ({ ...prev, localPosts: prev.localPosts.filter((p) => p.id !== optimistic.id) }));
          throw new Error("Postingan belum terkirim. Coba lagi nanti atau cek status akunmu.");
        }
        const refreshed = await loadRemote();
        if (refreshed?.postImages.has(imageUrl)) {
          setPersisted((prev) => ({ ...prev, localPosts: prev.localPosts.filter((p) => p.id !== optimistic.id) }));
        }
        return;
      }
      const post: Post = {
        id: `local-post-${Date.now()}`, username: profile.username,
        displayName: profile.displayName, authorRole: profile.role, authorVerified: profile.verified, image,
        imageAlt: "Media postingan yang baru kamu buat", caption, spotSlug, category,
        likes: 0, timeLabel: "Baru saja", comments: [], mentions: mentions ?? [], demo: true,
        mediaType: file?.type.startsWith("video/") ? "video" : "image", status: "visible", aspectRatio: aspectRatio ?? 3 / 4,
        music: music ? sanitizeMusicTrack(music) : null,
        videoDurationSeconds, videoTrimStartSeconds, videoTrimEndSeconds, videoFocusX, videoFocusY, videoZoom,
      };
      setPersisted((prev) => ({ ...prev, localPosts: [post, ...prev.localPosts] }));
    },
    deleteOwnPost: async (post) => {
      if (requireLogin()) return;
      if (post.id.startsWith("local-post-")) {
        setPersisted((prev) => ({ ...prev, localPosts: prev.localPosts.filter((p) => p.id !== post.id) }));
      } else if (liveAdmin || (isSupabaseConfigured && userId && !post.demo)) {
        const supabase = getSupabase();
        if (supabase) {
          await deleteCloudinaryAsset(post.cloudinaryPublicId, post.mediaType ?? "image");
          const { error } = await supabase.from("posts").delete().eq("id", post.id);
          if (error) { showToast("Postingan gagal dihapus. Coba lagi nanti."); return; }
          await loadRemote();
        }
      } else {
        setPersisted((prev) => ({
          ...prev,
          localPosts: prev.localPosts.filter((p) => p.id !== post.id),
          postStatus: { ...prev.postStatus, [post.id]: "removed" },
        }));
      }
      showToast("Postingan dihapus.");
    },
    updateProfile: async ({ displayName, username, bio, interests, favoriteSpotSlug }) => {
      if (requireLogin()) return;
      setPersisted((prev) => ({
        ...prev,
        profile: {
          ...prev.profile, displayName, username, bio,
          interests: interests ?? prev.profile.interests,
          favoriteSpotSlug: favoriteSpotSlug ?? prev.profile.favoriteSpotSlug,
        },
      }));
      const spot = favoriteSpotSlug ? spots.find((s) => s.slug === favoriteSpotSlug) : undefined;
      await remoteWrite((s, uid) => s.from("profiles").update({
        display_name: displayName, username, bio,
        ...(interests ? { interests } : {}),
        ...(favoriteSpotSlug ? { favorite_spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null } : {}),
      }).eq("id", uid));
    },
    uploadAvatar: async (file) => {
      if (requireLogin()) throw new Error("Login dulu untuk mengganti foto profil.");
      if (isSupabaseConfigured && userId && isCloudinaryConfigured) {
        const uploaded = await uploadToCloudinary(file, "avatars");
        const supabase = getSupabase();
        if (supabase) {
          await supabase.from("profiles").update({ avatar_url: uploaded.url, avatar_public_id: uploaded.publicId }).eq("id", userId);
        }
        setPersisted((prev) => ({ ...prev, profile: { ...prev.profile, avatarUrl: uploaded.url, avatarPublicId: uploaded.publicId } }));
        showToast("Foto profil berhasil diperbarui.");
        return;
      }
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Foto gagal dibaca."));
        reader.readAsDataURL(file);
      });
      setPersisted((prev) => ({ ...prev, profile: { ...prev.profile, avatarUrl: dataUrl, avatarPublicId: undefined } }));
      showToast(isSupabaseConfigured
        ? "Foto profil berhasil diperbarui."
        : "Foto profil berhasil diperbarui.");
    },
    deleteAvatar: async () => {
      if (requireLogin()) return;
      if (!profile.avatarUrl) return;
      if (isSupabaseConfigured && userId) {
        const supabase = getSupabase();
        if (!supabase) throw new Error("Foto profil belum bisa dihapus. Coba lagi nanti.");
        // Hapus aset saat baris profil masih menunjuk kepadanya agar
        // pemeriksaan kepemilikan di server tetap bisa memverifikasi pemilik.
        await deleteCloudinaryAsset(profile.avatarPublicId, "image");
        const { error } = await supabase
          .from("profiles")
          .update({ avatar_url: null, avatar_public_id: null })
          .eq("id", userId);
        if (error) throw new Error("Foto profil belum bisa dihapus. Coba lagi nanti.");
        setRemoteProfiles((prev) => prev?.map((person) =>
          person.id === userId ? { ...person, avatarUrl: undefined, avatarPublicId: undefined } : person,
        ) ?? prev);
      }
      setPersisted((prev) => ({
        ...prev,
        profile: { ...prev.profile, avatarUrl: undefined, avatarPublicId: undefined },
      }));
      showToast("Foto profil dihapus.");
    },
    markAllNotificationsRead: () => {
      if (!isLive) {
        setPersisted((prev) => ({ ...prev, readNotifications: notifications.map((n) => n.id) }));
        return;
      }
      if (!userId || !remoteNotifications?.some((n) => !n.isRead)) return;
      const previous = remoteNotifications;
      setRemoteNotifications(previous.map((n) => ({ ...n, isRead: true })));
      void (async () => {
        const supabase = getSupabase();
        const { error } = supabase
          ? await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false)
          : { error: new Error("no client") };
        if (error) {
          setRemoteNotifications(previous);
          showToast("Notifikasi belum bisa ditandai dibaca. Coba lagi nanti.");
        }
      })();
    },
    signOut: async () => {
      const supabase = getSupabase();
      if (supabase) await supabase.auth.signOut();
      setUserEmail(null);
      setUserId(null);
      setRemoteReports(null);
      setRemoteActions(null);
      setRemoteFollows(null);
      setRemoteNotifications(null);
      showToast("Sudah logout. Sampai ketemu lagi.");
    },

    // Admin dan moderasi
    isAdmin, isSuspended, demoAdminAvailable,
    enterDemoAdmin: () => {
      setPersisted((prev) => ({ ...prev, demoAdmin: true }));
      showToast("Mode admin demo aktif.");
    },
    exitDemoAdmin: () => {
      setPersisted((prev) => ({ ...prev, demoAdmin: false }));
      showToast("Keluar dari mode admin demo.");
    },
    reports, moderationActions,
    submitReport: async ({ targetType, targetId, targetLabel, reason, note }) => {
      if (requireLogin()) throw new Error("Login dulu untuk mengirim laporan.");
      if (isSupabaseConfigured && userId) {
        const supabase = getSupabase();
        if (!supabase) throw new Error("Layanan belum tersedia. Coba lagi nanti.");
        const { error } = await supabase.from("reports").insert({
          reporter_id: userId, target_type: targetType, target_id: targetId,
          target_label: targetLabel, reason, note,
        });
        if (error) throw new Error("Laporan gagal terkirim. Coba lagi sebentar.");
        return;
      }
      if (isSupabaseConfigured && !userId) throw new Error("Login dulu untuk mengirim laporan.");
      const report: Report = {
        id: `report-${Date.now()}`, reporterUsername: profile.username, targetType, targetId, targetLabel,
        reason, note, status: "open", createdLabel: "Baru saja (demo)", demo: true,
      };
      setPersisted((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
    },
    resolveReport: async (report, action) => {
      const nextStatus: ReportStatus = action === "dismiss" ? "dismissed" : action === "done" ? "reviewed" : "actioned";
      if (action === "hide" || action === "delete") {
        const status: ContentStatus = action === "hide" ? "hidden" : "removed";
        if (report.targetType === "post") {
          const post = allPosts.find((p) => p.id === report.targetId);
          if (post) await value.adminSetPostStatus(post, status);
        } else if (report.targetType === "comment") {
          const owner = allPosts.find((p) => p.comments.some((c) => c.id === report.targetId));
          if (owner) await value.adminSetCommentStatus(owner.id, report.targetId, status);
        } else if (report.targetType === "story") {
          const story = allStories.find((s) => s.id === report.targetId);
          if (story) await value.adminSetStoryStatus(story, status);
        } else if (report.targetType === "profile") {
          const person = profiles.find((p) => p.id === report.targetId || p.username === report.targetId);
          if (person && action === "delete") await value.adminSetUserStatus(person, "suspended");
        }
      }
      if (liveAdmin) {
        const supabase = getSupabase();
        if (supabase && userId) {
          await supabase.from("reports").update({ status: nextStatus, reviewed_by: userId, reviewed_at: new Date().toISOString() }).eq("id", report.id);
        }
        await logAction(
          action === "dismiss" ? "Mengabaikan laporan" : action === "done" ? "Menandai laporan selesai" : action === "hide" ? "Menyembunyikan konten dari laporan" : "Menghapus konten dari laporan",
          "report", report.id, report.targetLabel, report.reason,
        );
        await loadRemote();
      } else {
        setPersisted((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => r.id === report.id ? { ...r, status: nextStatus, reviewedBy: profile.username } : r),
        }));
        await logAction(
          action === "dismiss" ? "Mengabaikan laporan" : action === "done" ? "Menandai laporan selesai" : action === "hide" ? "Menyembunyikan konten dari laporan" : "Menghapus konten dari laporan",
          "report", report.id, report.targetLabel, report.reason,
        );
      }
      showToast("Laporan sudah ditindaklanjuti.");
    },
    adminSetPostStatus: async (post, status) => {
      if (liveAdmin && !post.demo) {
        const supabase = getSupabase();
        if (supabase) {
          if (status === "removed") await deleteCloudinaryAsset(post.cloudinaryPublicId, post.mediaType ?? "image");
          const { error } = await supabase.from("posts").update({ status }).eq("id", post.id);
          if (error) { showToast("Status postingan gagal diubah. Coba lagi nanti."); return; }
        }
        await logAction(status === "visible" ? "Menampilkan lagi postingan" : status === "hidden" ? "Menyembunyikan postingan" : "Menghapus postingan", "post", post.id, `@${post.username}: ${post.caption.slice(0, 60)}`);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, postStatus: { ...prev.postStatus, [post.id]: status } }));
        await logAction(status === "visible" ? "Menampilkan lagi postingan" : status === "hidden" ? "Menyembunyikan postingan" : "Menghapus postingan", "post", post.id, `@${post.username}: ${post.caption.slice(0, 60)}`);
      }
      showToast(status === "visible" ? "Postingan tampil lagi." : status === "hidden" ? "Postingan disembunyikan dari publik." : "Postingan dihapus.");
    },
    adminSetCommentStatus: async (postId, commentId, status) => {
      const comment = allPosts.find((p) => p.id === postId)?.comments.find((c) => c.id === commentId);
      if (liveAdmin && comment && !commentId.startsWith("local-")) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.from("comments").update({ status }).eq("id", commentId);
          if (error) { showToast("Status komentar gagal diubah. Coba lagi nanti."); return; }
        }
        await logAction(status === "visible" ? "Menampilkan lagi komentar" : status === "hidden" ? "Menyembunyikan komentar" : "Menghapus komentar", "comment", commentId, `@${comment.username}: ${comment.text.slice(0, 60)}`);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, commentStatus: { ...prev.commentStatus, [commentId]: status } }));
        await logAction(status === "visible" ? "Menampilkan lagi komentar" : status === "hidden" ? "Menyembunyikan komentar" : "Menghapus komentar", "comment", commentId, comment ? `@${comment.username}: ${comment.text.slice(0, 60)}` : commentId);
      }
      showToast(status === "visible" ? "Komentar tampil lagi." : status === "hidden" ? "Komentar disembunyikan." : "Komentar dihapus.");
    },
    adminSetUserRole: async (person, role) => {
      if (person.username === profile.username && role !== "admin") {
        showToast("Kamu tidak bisa mencabut admin diri sendiri.");
        return;
      }
      if (liveAdmin && !person.demo) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.from("profiles").update({ role }).eq("id", person.id);
          if (error) { showToast("Role pengguna gagal diubah. Coba lagi nanti."); return; }
        }
        await logAction(role === "admin" ? "Menjadikan admin" : "Mencabut admin", "profile", person.id, `@${person.username}`);
        await loadRemote();
      } else {
        setPersisted((prev) => ({
          ...prev,
          profileMods: { ...prev.profileMods, [person.username]: { ...prev.profileMods[person.username], role } },
        }));
        await logAction(role === "admin" ? "Menjadikan admin" : "Mencabut admin", "profile", person.id, `@${person.username}`);
      }
      showToast(role === "admin" ? `@${person.username} sekarang admin.` : `@${person.username} kembali jadi member.`);
    },
    adminSetUserVerified: async (person, verified) => {
      if (liveAdmin && !person.demo) {
        const supabase = getSupabase();
        if (!supabase) { showToast("Verified gagal diubah. Coba lagi nanti."); return; }
        // Optimistis: badge langsung berubah, rollback bila tulis gagal.
        const previous = remoteProfiles;
        setRemoteProfiles((prev) => prev?.map((p) => (p.id === person.id ? { ...p, verified } : p)) ?? prev);
        try {
          const { error } = await supabase.from("profiles").update({ verified }).eq("id", person.id);
          if (error) throw error;
        } catch {
          setRemoteProfiles(previous);
          showToast("Verified gagal diubah. Coba lagi nanti.");
          return;
        }
        await logAction(verified ? "Memberi verified" : "Mencabut verified", "profile", person.id, `@${person.username}`);
      } else {
        setPersisted((prev) => ({
          ...prev,
          profileMods: { ...prev.profileMods, [person.username]: { ...prev.profileMods[person.username], verified } },
        }));
        await logAction(verified ? "Memberi verified" : "Mencabut verified", "profile", person.id, `@${person.username}`);
      }
      showToast(verified ? `@${person.username} sekarang verified.` : `Verified @${person.username} dicabut.`);
    },
    adminSetUserStatus: async (person, status) => {
      if (person.username === profile.username && status === "suspended") {
        showToast("Kamu tidak bisa membatasi akun sendiri.");
        return;
      }
      if (liveAdmin && !person.demo) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.from("profiles").update({ status }).eq("id", person.id);
          if (error) { showToast("Status pengguna gagal diubah. Coba lagi nanti."); return; }
        }
        await logAction(status === "suspended" ? "Membatasi akun user" : "Mengaktifkan lagi akun user", "profile", person.id, `@${person.username}`);
        await loadRemote();
      } else {
        setPersisted((prev) => ({
          ...prev,
          profileMods: { ...prev.profileMods, [person.username]: { ...prev.profileMods[person.username], status } },
        }));
        await logAction(status === "suspended" ? "Membatasi akun user" : "Mengaktifkan lagi akun user", "profile", person.id, `@${person.username}`);
      }
      showToast(status === "suspended" ? `@${person.username} dibatasi, tidak bisa posting dan komentar.` : `@${person.username} aktif lagi.`);
    },
    adminSaveSpot: async (input, existing) => {
      if (liveAdmin) {
        const supabase = getSupabase();
        if (!supabase) return;
        const payload: Record<string, unknown> = { name: input.name, area: input.area, description: input.description, hours: input.hours };
        // Foto baru diupload ke Cloudinary lalu disimpan ke image_url.
        // Tanpa foto baru, image_url tidak disentuh: foto lama dipertahankan.
        if (input.imageFile) {
          if (!isCloudinaryConfigured) throw new Error("Upload foto belum tersedia saat ini.");
          const uploaded = await uploadToCloudinary(input.imageFile, "spots");
          payload.image_url = uploaded.url;
          payload.image_alt = `Foto ${input.name}`;
        }
        const res = existing
          ? await supabase.from("spots").update(payload).eq("id", existing.id)
          : await supabase.from("spots").insert({ ...payload, slug: slugify(input.name), tags: [], maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${input.name} Blok M Jakarta`)}` });
        if (res.error) throw new Error("Spot gagal disimpan. Coba lagi nanti.");
        await logAction(existing ? "Mengedit spot" : "Menambah spot", "spot", existing?.id ?? input.name, input.name);
        await loadRemote();
      } else {
        const { imageFile: _imageFile, imagePreviewUrl, ...fields } = input;
        const next: Spot[] = existing
          ? spots.map((s) => s.id === existing.id
              ? { ...s, ...fields, image: imagePreviewUrl ?? s.image, imageAlt: imagePreviewUrl ? `Foto ${input.name}` : s.imageAlt }
              : s)
          : [...spots, {
              id: `spot-local-${Date.now()}`, slug: slugify(input.name), ...fields,
              image: imagePreviewUrl ?? seedSpots[0].image, imageAlt: `Foto ${input.name}`, tags: [],
              mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${input.name} Blok M Jakarta`)}`,
            }];
        setPersisted((prev) => ({ ...prev, localSpots: next }));
        await logAction(existing ? "Mengedit spot" : "Menambah spot", "spot", existing?.id ?? input.name, input.name);
      }
      showToast(existing ? "Spot tersimpan." : "Spot baru ditambahkan.");
    },
    adminDeleteSpot: async (spot) => {
      if (liveAdmin) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.from("spots").delete().eq("id", spot.id);
          if (error) { showToast("Spot gagal dihapus. Coba lagi nanti."); return; }
        }
        await logAction("Menghapus spot", "spot", spot.id, spot.name);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, localSpots: spots.filter((s) => s.id !== spot.id) }));
        await logAction("Menghapus spot", "spot", spot.id, spot.name);
      }
      showToast("Spot dihapus.");
    },
    adminSaveEvent: async (input, existing) => {
      if (liveAdmin) {
        const supabase = getSupabase();
        if (!supabase) return;
        const spot = spots.find((s) => s.slug === input.spotSlug);
        const payload = {
          title: input.title, description: input.description,
          spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null,
          starts_at: input.startsAt ? new Date(input.startsAt).toISOString() : new Date(Date.now() + 7 * 86400_000).toISOString(),
          is_example: false,
        };
        const res = existing
          ? await supabase.from("events").update(payload).eq("id", existing.id)
          : await supabase.from("events").insert({ ...payload, organizer_id: userId, status: "approved" });
        if (res.error) { showToast("Event gagal disimpan. Coba lagi nanti."); return; }
        await logAction(existing ? "Mengedit event" : "Menambah event", "event", existing?.id ?? input.title, input.title);
        await loadRemote();
      } else {
        const next: CommunityEvent[] = existing
          ? events.map((e) => e.id === existing.id ? { ...e, title: input.title, description: input.description, spotSlug: input.spotSlug, dateLabel: input.dateLabel, timeLabel: input.timeLabel, demo: false } : e)
          : [...events, {
              id: `event-local-${Date.now()}`, title: input.title, description: input.description, spotSlug: input.spotSlug,
              dateLabel: input.dateLabel, timeLabel: input.timeLabel, image: seedSpots[0].image,
              imageAlt: `Foto event ${input.title} (contoh)`, attendees: 0, attendeeUsernames: [],
              status: "approved", organizerUsername: profile.username,
            }];
        setPersisted((prev) => ({ ...prev, localEvents: next }));
        await logAction(existing ? "Mengedit event" : "Menambah event", "event", existing?.id ?? input.title, input.title);
      }
      showToast(existing ? "Event tersimpan." : "Event baru ditambahkan.");
    },
    adminDeleteEvent: async (event) => {
      if (liveAdmin) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.from("events").delete().eq("id", event.id);
          if (error) { showToast("Event gagal dihapus. Coba lagi nanti."); return; }
        }
        await logAction("Menghapus event", "event", event.id, event.title);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, localEvents: events.filter((e) => e.id !== event.id) }));
        await logAction("Menghapus event", "event", event.id, event.title);
      }
      showToast("Event dihapus.");
    },
    adminSaveCircle: async (input, existing) => {
      if (liveAdmin) {
        const supabase = getSupabase();
        if (!supabase) return;
        const spot = spots.find((s) => s.slug === input.spotSlug);
        const payload = {
          name: input.name, interest: input.interest, description: input.description, category: input.category,
          spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null, is_example: false,
        };
        const res = existing
          ? await supabase.from("circles").update(payload).eq("id", existing.id)
          : await supabase.from("circles").insert({ ...payload, slug: slugify(input.name), created_by: userId, status: "approved" });
        if (res.error) { showToast("Circle gagal disimpan. Coba lagi nanti."); return; }
        await logAction(existing ? "Mengedit circle" : "Menambah circle", "circle", existing?.id ?? input.name, input.name);
        await loadRemote();
      } else {
        const next: Circle[] = existing
          ? circles.map((c) => c.id === existing.id ? { ...c, ...input, demo: false } : c)
          : [...circles, { id: `circle-local-${Date.now()}`, slug: slugify(input.name), ...input, memberUsernames: [profile.username], status: "approved" as const, createdByUsername: profile.username }];
        setPersisted((prev) => ({ ...prev, localCircles: next }));
        await logAction(existing ? "Mengedit circle" : "Menambah circle", "circle", existing?.id ?? input.name, input.name);
      }
      showToast(existing ? "Circle tersimpan." : "Circle baru ditambahkan.");
    },
    adminDeleteCircle: async (circle) => {
      if (liveAdmin) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.from("circles").delete().eq("id", circle.id);
          if (error) { showToast("Circle gagal dihapus. Coba lagi nanti."); return; }
        }
        await logAction("Menghapus circle", "circle", circle.id, circle.name);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, localCircles: circles.filter((c) => c.id !== circle.id) }));
        await logAction("Menghapus circle", "circle", circle.id, circle.name);
      }
      showToast("Circle dihapus.");
    },

    submitEvent: async (input) => {
      if (requireLogin()) throw new Error("Login dulu untuk mengajukan event.");
      if (isSuspended) throw new Error("Akun kamu sedang dibatasi admin, jadi belum bisa mengajukan event.");
      if (isLive) {
        const supabase = getSupabase();
        if (!supabase || !userId) throw new Error("Login dulu untuk mengajukan event.");
        const spot = spots.find((item) => item.slug === input.spotSlug);
        const { error } = await supabase.from("events").insert({
          title: input.title, description: input.description,
          spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null,
          starts_at: input.startsAt ? new Date(input.startsAt).toISOString() : new Date(Date.now() + 7 * 86400_000).toISOString(),
          organizer_id: userId, status: "pending", is_example: false,
        });
        if (error) throw new Error("Pengajuan event gagal terkirim. Coba lagi nanti.");
        await loadRemote();
      } else {
        const next: CommunityEvent[] = [...events, {
          id: `event-local-${Date.now()}`, title: input.title, description: input.description, spotSlug: input.spotSlug,
          dateLabel: input.dateLabel, timeLabel: input.timeLabel, image: seedSpots[0].image,
          imageAlt: `Foto event ${input.title}`, attendees: 0, attendeeUsernames: [],
          status: "pending", organizerUsername: profile.username,
        }];
        setPersisted((prev) => ({ ...prev, localEvents: next }));
      }
      showToast("Terkirim. Menunggu persetujuan admin, nanti tampil setelah disetujui.");
    },
    submitCircle: async (input) => {
      if (requireLogin()) throw new Error("Login dulu untuk mengajukan circle.");
      if (isSuspended) throw new Error("Akun kamu sedang dibatasi admin, jadi belum bisa mengajukan circle.");
      if (isLive) {
        const supabase = getSupabase();
        if (!supabase || !userId) throw new Error("Login dulu untuk mengajukan circle.");
        const spot = spots.find((item) => item.slug === input.spotSlug);
        const slug = `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`;
        const { data, error } = await supabase.from("circles").insert({
          name: input.name, interest: input.interest, description: input.description, category: input.category,
          spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null,
          slug, created_by: userId, status: "pending", is_example: false,
        }).select("id").single();
        if (error || !data) throw new Error("Pengajuan circle gagal terkirim. Coba lagi nanti.");
        await supabase.from("circle_members").insert({ circle_id: data.id, user_id: userId });
        await loadRemote();
      } else {
        const next: Circle[] = [...circles, {
          id: `circle-local-${Date.now()}`, slug: slugify(input.name), ...input,
          memberUsernames: [profile.username], status: "pending", createdByUsername: profile.username,
        }];
        setPersisted((prev) => ({ ...prev, localCircles: next }));
      }
      showToast("Terkirim. Menunggu persetujuan admin, nanti tampil setelah disetujui.");
    },
    adminReviewEvent: async (event, approve) => {
      const status = approve ? "approved" : "rejected";
      if (liveAdmin) {
        const supabase = getSupabase();
        if (!supabase) return;
        const { error } = await supabase.from("events").update({ status }).eq("id", event.id);
        if (error) { showToast("Persetujuan gagal disimpan. Coba lagi nanti."); return; }
        await logAction(approve ? "Menyetujui event" : "Menolak event", "event", event.id, event.title);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, localEvents: events.map((e) => e.id === event.id ? { ...e, status } : e) }));
        await logAction(approve ? "Menyetujui event" : "Menolak event", "event", event.id, event.title);
      }
      showToast(approve ? "Event disetujui dan sudah tampil untuk semua orang." : "Event ditolak.");
    },
    adminReviewCircle: async (circle, approve) => {
      const status = approve ? "approved" : "rejected";
      if (liveAdmin) {
        const supabase = getSupabase();
        if (!supabase) return;
        const { error } = await supabase.from("circles").update({ status }).eq("id", circle.id);
        if (error) { showToast("Persetujuan gagal disimpan. Coba lagi nanti."); return; }
        await logAction(approve ? "Menyetujui circle" : "Menolak circle", "circle", circle.id, circle.name);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, localCircles: circles.map((c) => c.id === circle.id ? { ...c, status } : c) }));
        await logAction(approve ? "Menyetujui circle" : "Menolak circle", "circle", circle.id, circle.name);
      }
      showToast(approve ? "Circle disetujui dan sudah tampil untuk semua orang." : "Circle ditolak.");
    },
    pendingApprovals: isAdmin
      ? events.filter((e) => e.status === "pending").length + circles.filter((c) => c.status === "pending").length
      : 0,

    // Story 24 jam
    stories, allStories,
    viewedStories: new Set(isLive ? persisted.viewedStories.filter((id) => allStories.some((story) => story.id === id)) : persisted.viewedStories),
    likedStories: new Set(isLive ? persisted.likedStories.filter((id) => allStories.some((story) => story.id === id)) : persisted.likedStories),
    createStory: async ({ file, previewUrl, mediaType, caption, spotSlug, music, videoDurationSeconds, videoTrimStartSeconds, videoTrimEndSeconds, videoFocusX, videoFocusY, videoZoom }) => {
      if (requireLogin()) throw new Error("Login dulu untuk membuat story.");
      if (isSuspended) throw new Error("Akun kamu sedang dibatasi admin, jadi belum bisa membuat story.");
      const supabase = getSupabase();
      if (supabase && userId) {
        if (!file) throw new Error("Pilih foto atau video dulu untuk story.");
        if (!isCloudinaryConfigured) {
          throw new Error("Story belum tersedia saat ini.");
        }
        const uploaded = await uploadToCloudinary(file, "stories");
        const spot = spotSlug ? spots.find((s) => s.slug === spotSlug) : undefined;
        const optimistic: Story = {
          id: `story-local-${Date.now()}`, username: profile.username, displayName: profile.displayName, authorRole: profile.role, authorVerified: profile.verified,
          mediaUrl: uploaded.url, mediaType: uploaded.resourceType, caption, spotSlug,
          createdAt: Date.now(), expiresAt: Date.now() + 24 * 3600_000, likes: 0, status: "visible",
          cloudinaryPublicId: uploaded.publicId,
          music: music ? sanitizeMusicTrack(music) : null,
          videoDurationSeconds, videoTrimStartSeconds, videoTrimEndSeconds, videoFocusX, videoFocusY, videoZoom,
        };
        setPersisted((prev) => ({ ...prev, localStories: [optimistic, ...prev.localStories.filter((s) => s.mediaUrl !== uploaded.url)] }));
        const { error } = await supabase.from("stories").insert({
          user_id: userId, media_url: uploaded.url, cloudinary_public_id: uploaded.publicId,
          media_type: uploaded.resourceType, caption,
          spot_id: spot && !spot.id.startsWith("spot-") ? spot.id : null, ...musicToRow(music),
          video_duration_seconds: mediaType === "video" ? videoDurationSeconds ?? null : null,
          video_trim_start_seconds: mediaType === "video" ? videoTrimStartSeconds ?? 0 : null,
          video_trim_end_seconds: mediaType === "video" ? videoTrimEndSeconds ?? videoDurationSeconds ?? null : null,
          video_focus_x: mediaType === "video" ? videoFocusX ?? 50 : null,
          video_focus_y: mediaType === "video" ? videoFocusY ?? 50 : null,
          video_zoom: mediaType === "video" ? videoZoom ?? 1 : null,
        });
        if (error) {
          setPersisted((prev) => ({ ...prev, localStories: prev.localStories.filter((s) => s.id !== optimistic.id) }));
          throw new Error("Story belum terkirim. Coba lagi nanti.");
        }
        const refreshed = await loadRemote();
        if (refreshed?.storyMediaUrls.has(uploaded.url)) {
          setPersisted((prev) => ({ ...prev, localStories: prev.localStories.filter((s) => s.id !== optimistic.id) }));
        }
        return;
      }
      if (isSupabaseConfigured && !userId) throw new Error("Login dulu untuk membuat story.");
      const story: Story = {
        id: `story-local-${Date.now()}`, username: profile.username, displayName: profile.displayName, authorRole: profile.role, authorVerified: profile.verified,
        mediaUrl: previewUrl, mediaType, caption, spotSlug,
        createdAt: Date.now(), expiresAt: Date.now() + 24 * 3600_000, likes: 0, status: "visible", demo: true,
        music: music ? sanitizeMusicTrack(music) : null,
        videoDurationSeconds, videoTrimStartSeconds, videoTrimEndSeconds, videoFocusX, videoFocusY, videoZoom,
      };
      setPersisted((prev) => ({ ...prev, localStories: [story, ...prev.localStories] }));
    },
    viewStory: (story) => {
      if (!persisted.viewedStories.includes(story.id)) toggleIn("viewedStories", story.id);
      if (!story.demo) void remoteWrite((s, uid) => s.from("story_views").upsert({ story_id: story.id, viewer_id: uid }));
    },
    toggleStoryLike: (story) => {
      if (requireLogin()) return;
      const active = toggleIn("likedStories", story.id);
      if (!story.demo) void remoteWrite((s, uid) => active
        ? s.from("story_likes").insert({ story_id: story.id, user_id: uid })
        : s.from("story_likes").delete().eq("story_id", story.id).eq("user_id", uid));
    },
    deleteStory: async (story) => {
      if (requireLogin()) return;
      if (story.id.startsWith("story-local-")) {
        setPersisted((prev) => ({ ...prev, localStories: prev.localStories.filter((s) => s.id !== story.id) }));
      } else if (isSupabaseConfigured && userId && !story.demo) {
        const supabase = getSupabase();
        if (supabase) {
          await deleteCloudinaryAsset(story.cloudinaryPublicId, story.mediaType);
          const { error } = await supabase.from("stories").delete().eq("id", story.id);
          if (error) { showToast("Story gagal dihapus. Coba lagi nanti."); return; }
          await loadRemote();
        }
      } else {
        setPersisted((prev) => ({
          ...prev,
          localStories: prev.localStories.filter((s) => s.id !== story.id),
          storyStatus: { ...prev.storyStatus, [story.id]: "removed" },
        }));
      }
      showToast("Story dihapus.");
    },
    adminSetStoryStatus: async (story, status) => {
      if (liveAdmin && !story.demo) {
        const supabase = getSupabase();
        if (supabase) {
          if (status === "removed") await deleteCloudinaryAsset(story.cloudinaryPublicId, story.mediaType);
          const { error } = await supabase.from("stories").update({ status }).eq("id", story.id);
          if (error) { showToast("Status story gagal diubah. Coba lagi nanti."); return; }
        }
        await logAction(status === "visible" ? "Menampilkan lagi story" : status === "hidden" ? "Menyembunyikan story" : "Menghapus story", "story", story.id, `@${story.username}: ${story.caption.slice(0, 60)}`);
        await loadRemote();
      } else {
        setPersisted((prev) => ({ ...prev, storyStatus: { ...prev.storyStatus, [story.id]: status } }));
        await logAction(status === "visible" ? "Menampilkan lagi story" : status === "hidden" ? "Menyembunyikan story" : "Menghapus story", "story", story.id, `@${story.username}: ${story.caption.slice(0, 60)}`);
      }
      showToast(status === "visible" ? "Story tampil lagi." : status === "hidden" ? "Story disembunyikan." : "Story dihapus.");
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore harus dipakai di dalam StoreProvider");
  return ctx;
}
