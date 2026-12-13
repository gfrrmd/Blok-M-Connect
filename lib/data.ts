import type { MusicTrack } from "./music";

export type { MusicTrack };
export type Category = "Kuliner" | "Kopi" | "Thrift" | "Konser" | "Foto" | "Nongkrong";

export type UserRole = "member" | "admin";
export type AccountStatus = "active" | "suspended";
export type ContentStatus = "visible" | "hidden" | "removed";

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  badge: string;
  followers: number;
  following: number;
  interests: string[];
  favoriteSpotSlug: string;
  role?: UserRole;
  // Verified custom pemberian admin; admin selalu tampil verified.
  verified?: boolean;
  status?: AccountStatus;
  avatarUrl?: string;
  avatarPublicId?: string;
  demo?: boolean;
}

export interface Story {
  id: string;
  username: string;
  displayName: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  caption: string;
  spotSlug?: string;
  createdAt: number;
  expiresAt: number;
  likes: number;
  status?: ContentStatus;
  cloudinaryPublicId?: string;
  music?: MusicTrack | null;
  videoDurationSeconds?: number;
  videoTrimStartSeconds?: number;
  videoTrimEndSeconds?: number;
  videoFocusX?: number;
  videoFocusY?: number;
  videoZoom?: number;
  demo?: boolean;
  authorRole?: UserRole;
  authorVerified?: boolean;
}

export type ReportTargetType = "post" | "comment" | "profile" | "story";
export type ReportStatus = "open" | "reviewed" | "dismissed" | "actioned";

export const reportReasons = ["Spam", "Konten tidak pantas", "Pelecehan", "Penipuan", "Lainnya"] as const;

export interface Report {
  id: string;
  reporterUsername: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  note: string;
  status: ReportStatus;
  createdLabel: string;
  reviewedBy?: string;
  demo?: boolean;
}

export interface ModerationAction {
  id: string;
  adminUsername: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  reason: string;
  createdLabel: string;
  demo?: boolean;
}

export const interestOptions = ["Kopi", "Kuliner", "Thrift", "Foto", "Konser", "Buku", "Lari pagi", "Musik", "Film", "Kerja santai"];

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Circle {
  id: string;
  slug: string;
  name: string;
  interest: string;
  description: string;
  category: Category;
  spotSlug: string;
  memberUsernames: string[];
  demo?: boolean;
  status?: ApprovalStatus;
  createdByUsername?: string;
}

export interface Spot {
  id: string;
  slug: string;
  name: string;
  area: string;
  description: string;
  hours: string;
  image: string;
  imageAlt: string;
  tags: string[];
  mapsUrl: string;
}

export interface PostComment {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  text: string;
  parentId?: string | null;
  createdAt?: number;
  likes?: number;
  likedByMe?: boolean;
  status?: ContentStatus;
  authorRole?: UserRole;
  authorVerified?: boolean;
}

export interface Post {
  id: string;
  username: string;
  displayName: string;
  image: string;
  imageAlt: string;
  caption: string;
  spotSlug: string;
  category: Category;
  likes: number;
  timeLabel: string;
  comments: PostComment[];
  mentions?: string[];
  status?: ContentStatus;
  authorId?: string;
  mediaType?: "image" | "video";
  aspectRatio?: number;
  cloudinaryPublicId?: string;
  music?: MusicTrack | null;
  videoDurationSeconds?: number;
  videoTrimStartSeconds?: number;
  videoTrimEndSeconds?: number;
  videoFocusX?: number;
  videoFocusY?: number;
  videoZoom?: number;
  demo?: boolean;
  authorRole?: UserRole;
  authorVerified?: boolean;
}

export interface CommunityEvent {
  id: string;
  title: string;
  spotSlug: string;
  dateLabel: string;
  timeLabel: string;
  description: string;
  image: string;
  imageAlt: string;
  attendees: number;
  attendeeUsernames: string[];
  circleSlug?: string;
  demo?: boolean;
  status?: ApprovalStatus;
  organizerUsername?: string;
}

export interface AppNotification {
  id: string;
  kind: "like" | "comment" | "follow" | "event";
  text: string;
  timeLabel: string;
  href: string;
  demo?: boolean;
  // Notifikasi live dari database:
  isRead?: boolean;
  body?: string;
  actorUsername?: string;
  actorDisplayName?: string;
  actorAvatarUrl?: string;
  actorRole?: UserRole;
  actorVerified?: boolean;
}

const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=1080&q=80&auto=format&fit=crop`;

export const categories: Category[] = ["Kuliner", "Kopi", "Thrift", "Konser", "Foto", "Nongkrong"];

export const demoProfiles: Profile[] = [
  { id: "demo-rani", username: "rani.makan", displayName: "Rani (contoh)", bio: "Pemburu sate dan kopi susu di sekitar Melawai. Akun contoh untuk preview.", badge: "Food hunter", followers: 128, following: 86, interests: ["Kuliner", "Kopi", "Film"], favoriteSpotSlug: "melawai-little-tokyo", demo: true },
  { id: "demo-bimo", username: "bimo.jalan", displayName: "Bimo (contoh)", bio: "Sering foto signage lama dan sudut terminal. Akun contoh untuk preview.", badge: "", followers: 342, following: 119, interests: ["Foto", "Kopi", "Lari pagi"], favoriteSpotSlug: "terminal-blok-m", demo: true },
  { id: "demo-sinta", username: "sinta.thrift", displayName: "Sinta (contoh)", bio: "Thrift, kaset, dan konser kecil. Akun contoh untuk preview.", badge: "Thrift hunter", followers: 517, following: 204, interests: ["Thrift", "Konser", "Musik", "Buku"], favoriteSpotSlug: "blok-m-square", demo: true },
  { id: "demo-you", username: "kamu", displayName: "Kamu", bio: "Profil demo. Login untuk memakai profil kamu.", badge: "Baru gabung", followers: 0, following: 3, interests: ["Kopi", "Kuliner"], favoriteSpotSlug: "taman-literasi", demo: true },
];

demoProfiles.push(
  { id: "demo-dimas", username: "dimas.lari", displayName: "Dimas (contoh)", bio: "Lari pagi keliling Blok M, finish kopi. Akun contoh.", badge: "Runner", followers: 203, following: 141, interests: ["Lari pagi", "Kopi", "Foto"], favoriteSpotSlug: "taman-literasi", demo: true },
  { id: "demo-ayu", username: "ayu.baca", displayName: "Ayu (contoh)", bio: "Baca bareng tiap Jumat, berburu buku bekas tiap Minggu. Akun contoh.", badge: "Book club", followers: 389, following: 176, interests: ["Buku", "Kopi", "Film"], favoriteSpotSlug: "blok-m-square", demo: true },
  { id: "demo-fajar", username: "fajar.konser", displayName: "Fajar (contoh)", bio: "Konser kecil dan kaset langka. Akun contoh.", badge: "Konser hunter", followers: 456, following: 98, interests: ["Konser", "Musik", "Thrift"], favoriteSpotSlug: "m-bloc-space", demo: true },
);

export const demoCircles: Circle[] = [
  { id: "circle-kopi", slug: "kopi-sore", name: "Kopi Sore Blok M", interest: "Kopi", description: "Tukar rekomendasi kedai, meja kerja favorit, dan kopi susu yang tidak kemanisan.", category: "Kopi", spotSlug: "taman-literasi", memberUsernames: ["rani.makan", "bimo.jalan", "ayu.baca", "dimas.lari"], demo: true },
  { id: "circle-kuliner", slug: "kuliner-malam", name: "Kuliner Malam Melawai", interest: "Kuliner", description: "Rute makan malam dari sate sampai ramen, plus antrean mana yang layak ditunggu.", category: "Kuliner", spotSlug: "melawai-little-tokyo", memberUsernames: ["rani.makan", "sinta.thrift", "fajar.konser"], demo: true },
  { id: "circle-thrift", slug: "thrift-kaset", name: "Thrift dan Kaset", interest: "Thrift", description: "Berburu jaket, kaset, buku bekas, dan barang hobi di Blok M Square dan Pasaraya.", category: "Thrift", spotSlug: "blok-m-square", memberUsernames: ["sinta.thrift", "ayu.baca", "fajar.konser"], demo: true },
  { id: "circle-foto", slug: "foto-jalanan", name: "Foto Jalanan Blok M", interest: "Foto", description: "Signage lama, lampu terminal, dan sudut Melawai yang fotogenik tanpa filter berlebihan.", category: "Foto", spotSlug: "terminal-blok-m", memberUsernames: ["bimo.jalan", "dimas.lari", "sinta.thrift"], demo: true },
  { id: "circle-konser", slug: "konser-kecil", name: "Konser Kecil M Bloc", interest: "Konser", description: "Info konser intim, tiket yang cepat habis, dan band lokal yang layak ditonton langsung.", category: "Konser", spotSlug: "m-bloc-space", memberUsernames: ["fajar.konser", "sinta.thrift", "rani.makan"], demo: true },
  { id: "circle-baca", slug: "baca-bareng", name: "Baca Bareng Taman Literasi", interest: "Buku", description: "Baca diam bareng, tukar rekomendasi, lalu kopi. Bawa buku apa saja.", category: "Nongkrong", spotSlug: "taman-literasi", memberUsernames: ["ayu.baca", "bimo.jalan", "rani.makan"], demo: true },
  { id: "circle-lari", slug: "lari-pagi", name: "Lari Pagi Blok M", interest: "Lari pagi", description: "Lari santai sebelum kawasan ramai, finish di kopi. Pace berapa pun boleh ikut.", category: "Nongkrong", spotSlug: "taman-literasi", memberUsernames: ["dimas.lari", "bimo.jalan"], demo: true },
];

export const spots: Spot[] = [
  {
    id: "spot-mbloc", slug: "m-bloc-space", name: "M Bloc Space", area: "Jl. Panglima Polim No. 37, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Ruang kreatif di bekas kompleks Peruri: konser dan pertunjukan musik, pameran, toko produk lokal, kafe, dan museum mini Peruri dalam satu kawasan.",
    hours: "Senin–Kamis 07.00–23.00, Jumat–Minggu 07.00–24.00",
    image: "/spots/m-bloc-space.jpg", imageAlt: "Pintu masuk M Bloc Space dengan papan nama m bloc merah di atapnya",
    tags: ["Konser", "Pameran", "Toko lokal"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=M+Bloc+Space+Jakarta",
  },
  {
    id: "spot-taman", slug: "taman-literasi", name: "Taman Literasi Martha Christina Tiahahu", area: "Jl. Sisingamangaraja, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Taman kota di samping Stasiun MRT Blok M BCA dengan perpustakaan dan ruang baca. Enak buat baca, nugas, atau janjian sebelum jalan keliling Blok M.",
    hours: "Taman buka 24 jam; perpustakaan setiap hari 08.00–21.00",
    image: "/spots/taman-literasi.jpg", imageAlt: "Kolam refleksi Taman Literasi Martha Christina Tiahahu pada malam hari, Stasiun MRT Blok M BCA di latar belakang",
    tags: ["Baca", "Kerja santai", "MRT"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Taman+Literasi+Martha+Christina+Tiahahu",
  },
  {
    id: "spot-pasaraya", slug: "pasaraya-blok-m", name: "Pasaraya Blok M", area: "Jl. Iskandarsyah II No. 2, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Pusat belanja legendaris Blok M yang hidup lagi lewat kuliner viral, bazar, dan acara komunitas di gedungnya.",
    hours: "Setiap hari 10.00–22.00",
    image: "/spots/pasaraya-blok-m.jpg", imageAlt: "Gedung Pasaraya Blok M dilihat dari arah terminal, pintu masuk Mal Blok M di depannya",
    tags: ["Kuliner", "Belanja", "Event"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Pasaraya+Blok+M",
  },
  {
    id: "spot-melawai", slug: "melawai-little-tokyo", name: "Melawai / Little Tokyo", area: "Kawasan Jl. Melawai VI, VII, IX, dan Melawai Raya, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Kawasan restoran Jepang, izakaya, bar kecil, dan supermarket Jepang di gang-gang Melawai. Paling terasa hidupnya sore sampai malam.",
    hours: "Restoran umumnya 11.30–22.00; izakaya dan bar buka sore sampai tengah malam",
    image: "/spots/melawai-little-tokyo.jpg", imageAlt: "Lampion bertuliskan Little Tokyo di atas jalan kawasan Melawai pada malam hari",
    tags: ["Kuliner malam", "Restoran Jepang", "Jalan kaki"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Little+Tokyo+Melawai+Jakarta",
  },
  {
    id: "spot-square", slug: "blok-m-square", name: "Blok M Square", area: "Jl. Melawai V, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Pusat perbelanjaan di depan Terminal Blok M, terkenal dengan lapak buku bekas dan barang hobi di basement, plus fashion, kuliner, dan bioskop.",
    hours: "Setiap hari 10.00–22.00",
    image: "/spots/blok-m-square.jpg", imageAlt: "Lapak buku bekas di basement Blok M Square",
    tags: ["Buku bekas", "Kaset", "Hobi"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Blok+M+Square",
  },
  {
    id: "spot-plaza", slug: "blok-m-plaza", name: "Blok M Plaza", area: "Jl. Bulungan No. 76, Kramat Pela, Kebayoran Baru, Jakarta Selatan 12130",
    description: "Mal klasik di jantung Blok M yang terhubung ke Stasiun MRT Blok M BCA. Titik janjian yang gampang, sekalian belanja dan kulineran.",
    hours: "Setiap hari 10.00–22.00",
    image: "/spots/blok-m-plaza.jpg", imageAlt: "Atrium Blok M Plaza dengan ramp melingkar antarlantai",
    tags: ["Belanja", "Kuliner", "Titik temu"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Blok+M+Plaza+Jakarta",
  },
  {
    id: "spot-terminal", slug: "terminal-blok-m", name: "Terminal Blok M", area: "Jl. Sultan Hasanuddin, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Terminal bus tipe B dan terminus TransJakarta Koridor 1, juga melayani bus kota, Mikrotrans, Transjabodetabek, dan bus bandara. Titik temu paling gampang disebut di Blok M.",
    hours: "TransJakarta Koridor 1 beroperasi 24 jam; rute lain mengikuti jadwal masing-masing",
    image: "/spots/terminal-blok-m.jpg", imageAlt: "Bus TransJakarta di Jalur 5 Terminal Blok M dengan menara pengawas terminal",
    tags: ["Transit", "Titik temu", "TransJakarta"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Terminal+Blok+M",
  },
  {
    id: "spot-hub", slug: "blok-m-hub", name: "Blok M Hub", area: "Jl. Sultan Hasanuddin Dalam, Melawai, Kebayoran Baru, Jakarta Selatan 12160",
    description: "Bekas Mal Blok M di basement Terminal Blok M yang direvitalisasi jadi pusat kuliner dan UMKM, menghubungkan terminal dengan arah Stasiun MRT Blok M BCA. Ratusan kios makanan viral ada di sini.",
    hours: "Setiap hari 10.00–22.00, jam tenant bisa berbeda",
    image: "/spots/blok-m-hub.jpg", imageAlt: "Interior Blok M Hub di basement Terminal Blok M dengan mural warna-warni di langit-langit",
    tags: ["Kuliner viral", "UMKM", "Transit"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Blok+M+Hub+Jakarta",
  },
];

// Preview iTunes asli untuk data contoh, supaya autoplay dan mute bisa diuji.
export const demoMusic = {
  birds: {
    trackId: 1739659142, title: "BIRDS OF A FEATHER", artist: "Billie Eilish", album: "HIT ME HARD AND SOFT",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/100x100bb.jpg",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/34/31/d3/3431d34e-847f-5d66-df83-0bce688d997e/mzaf_18106743962423782018.plus.aac.p.m4a",
    durationMs: 210373, explicit: false,
  },
  superlove: {
    trackId: 1133320582, title: "Superlove", artist: "Tinashe", album: "Superlove - Single",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/6d/b1/9f/6db19fe7-6950-75bc-1021-f1267001d79e/dj.pvqenvpg.jpg/100x100bb.jpg",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/58/bd/62/58bd625b-08ed-e35b-4ed9-dabb5f757047/mzaf_740543846473004662.plus.aac.p.m4a",
    durationMs: 183791, explicit: false,
  },
  secukupnya: {
    trackId: 1461737327, title: "Secukupnya", artist: "Hindia", album: "Secukupnya - Single",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/78/40/1b/78401b33-86a4-8d5b-5cc4-b2a965d8cb28/cover.jpg/100x100bb.jpg",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6c/0a/69/6c0a69ee-2ee3-71a5-6309-856cd8df3dbc/mzaf_12077485430227741710.plus.aac.p.m4a",
    durationMs: 208824, explicit: false,
  },
  satuBulan: {
    trackId: 1692125490, title: "Satu Bulan", artist: "Bernadya", album: "Terlintas - EP",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d8/bb/8c/d8bb8c81-ddb9-e427-a18b-c385afae12c2/23UMGIM65225.rgb.jpg/100x100bb.jpg",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/12/9a/78/129a78bb-9c6f-75dc-fc5d-877a19e8c0bf/mzaf_8421330473577576783.plus.aac.p.m4a",
    durationMs: 200476, explicit: false,
  },
  nina: {
    trackId: 1749943602, title: "Nina", artist: ".Feast", album: "Nina - Single",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f1/28/34/f12834cb-932f-cca6-58d7-3b5a790d83c2/cover.jpg/100x100bb.jpg",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/06/80/1c/06801c98-6d91-292c-52c6-93104dc0553a/mzaf_9433716051835362604.plus.aac.p.m4a",
    durationMs: 277944, explicit: false,
  },
} satisfies Record<string, MusicTrack>;

const commentHoursAgo = (hours: number) => Date.now() - hours * 60 * 60 * 1000;

export const demoPosts: Post[] = [
  {
    id: "post-1", username: "rani.makan", displayName: "Rani (contoh)",
    image: img("photo-1555939594-58d7cb561ad1"), imageAlt: "Sate dibakar di atas arang dengan asap tipis",
    caption: "Sate malam ini, tutup es teh.",
    spotSlug: "melawai-little-tokyo", category: "Kuliner", likes: 48, music: demoMusic.birds, timeLabel: "2 jam lalu (contoh)", aspectRatio: 0.7500, demo: true,
    comments: [
      { id: "c1", username: "bimo.jalan", text: "Setuju, tapi jangan lupa sisain ruang buat dessert.", createdAt: commentHoursAgo(23), likes: 12 },
      { id: "c1-r1", username: "sinta.thrift", text: "@bimo.jalan dessertnya wajib yang dekat terminal itu.", parentId: "c1", createdAt: commentHoursAgo(19), likes: 3 },
      { id: "c1-r2", username: "rani.makan", text: "@sinta.thrift iya, yang antreannya selalu panjang.", parentId: "c1", createdAt: commentHoursAgo(14), likes: 1 },
      { id: "c1-r3", username: "ayu.baca", text: "@rani.makan next time kabarin kalau mau ke sana.", parentId: "c1", createdAt: commentHoursAgo(9), likes: 0 },
      { id: "c1-r4", username: "dimas.lari", text: "@bimo.jalan habis lari pagi paling pas.", parentId: "c1", createdAt: commentHoursAgo(5), likes: 2 },
      { id: "c1-b", username: "ayu.baca", text: "Satenya kelihatan enak banget.", createdAt: commentHoursAgo(7), likes: 8 },
      { id: "c1-b-r1", username: "fajar.konser", text: "@ayu.baca bumbunya juara sih.", parentId: "c1-b", createdAt: commentHoursAgo(6), likes: 1 },
    ],
  },
  {
    id: "post-2", username: "bimo.jalan", displayName: "Bimo (contoh)",
    image: img("photo-1509042239860-f550ce710b93"), imageAlt: "Secangkir kopi latte art di meja kayu",
    caption: "Kerja sebentar, ngobrol lama.",
    spotSlug: "taman-literasi", category: "Kopi", likes: 73, music: demoMusic.secukupnya, timeLabel: "4 jam lalu (contoh)", aspectRatio: 1.0000, demo: true,
    comments: [{ id: "c2", username: "sinta.thrift", text: "Meja dekat jendela itu rebutan terus.", createdAt: commentHoursAgo(3), likes: 5 }],
  },
  {
    id: "post-3", username: "sinta.thrift", displayName: "Sinta (contoh)",
    image: img("photo-1441986300917-64674bd600d8"), imageAlt: "Rak pakaian thrift dengan warna beragam",
    caption: "Dapat jaket bagus hari ini.",
    spotSlug: "pasaraya-blok-m", category: "Thrift", likes: 96, timeLabel: "Kemarin (contoh)", aspectRatio: 1.3333, demo: true,
    comments: [],
  },
  {
    id: "post-4", username: "bimo.jalan", displayName: "Bimo (contoh)",
    image: img("photo-1470229722913-7c0e2dbbafd3"), imageAlt: "Panggung konser kecil dilihat dari kerumunan penonton",
    caption: "Konser kecil, pulang jalan ke MRT.",
    spotSlug: "m-bloc-space", category: "Konser", likes: 121, music: demoMusic.nina, timeLabel: "Kemarin (contoh)", aspectRatio: 1.7778, demo: true,
    comments: [{ id: "c3", username: "rani.makan", text: "Next time kabarin sebelum tiket habis dong.", createdAt: commentHoursAgo(20), likes: 9 }],
  },
  {
    id: "post-5", username: "rani.makan", displayName: "Rani (contoh)",
    image: img("photo-1495474472287-4d71bcdd2085"), imageAlt: "Kopi dan biji kopi di atas meja",
    caption: "Kopi kedua.",
    spotSlug: "blok-m-square", category: "Kopi", likes: 35, timeLabel: "2 hari lalu (contoh)", aspectRatio: 0.7500, demo: true,
    comments: [],
  },
  {
    id: "post-6", username: "sinta.thrift", displayName: "Sinta (contoh)",
    image: img("photo-1514933651103-005eec06c04b"), imageAlt: "Interior bar kecil dengan lampu gantung hangat",
    caption: "Melawai sore ini.",
    spotSlug: "melawai-little-tokyo", category: "Foto", likes: 88, music: demoMusic.superlove, timeLabel: "2 hari lalu (contoh)", aspectRatio: 1.0000, demo: true,
    comments: [],
  },
  {
    id: "post-7", username: "bimo.jalan", displayName: "Bimo (contoh)",
    image: img("photo-1477959858617-67f85cf4f1df"), imageAlt: "Lampu jalan dan kendaraan di kota pada malam hari",
    caption: "Pulang paling akhir.",
    spotSlug: "terminal-blok-m", category: "Nongkrong", likes: 64, timeLabel: "3 hari lalu (contoh)", aspectRatio: 1.3333, demo: true,
    comments: [],
  },
  {
    id: "post-8", username: "rani.makan", displayName: "Rani (contoh)",
    image: img("photo-1445116572660-236099ec97a0"), imageAlt: "Meja kafe dekat jendela dengan secangkir kopi",
    caption: "Spot nunggu teman.",
    spotSlug: "taman-literasi", category: "Nongkrong", likes: 52, timeLabel: "3 hari lalu (contoh)", aspectRatio: 0.7500, demo: true,
    comments: [],
  },
];

export const demoEvents: CommunityEvent[] = [
  {
    id: "event-1", title: "Jalan sore Melawai (contoh)", spotSlug: "melawai-little-tokyo",
    dateLabel: "Sabtu ini (contoh)", timeLabel: "16.30 sampai selesai",
    description: "Contoh event komunitas: jalan santai, foto signage, lalu makan bareng.",
    image: img("photo-1555396273-367ea4eb4db5"), imageAlt: "Hidangan restoran di meja bersama", attendees: 18, attendeeUsernames: ["rani.makan", "bimo.jalan", "sinta.thrift"], circleSlug: "kuliner-malam", demo: true,
  },
  {
    id: "event-2", title: "Bongkar kaset dan buku bekas (contoh)", spotSlug: "blok-m-square",
    dateLabel: "Minggu depan (contoh)", timeLabel: "13.00 sampai 16.00",
    description: "Contoh event komunitas untuk berburu kaset, buku, dan cerita di baliknya.",
    image: img("photo-1511671782779-c97d3d27a1d4"), imageAlt: "Mikrofon studio dengan latar gelap", attendees: 11, attendeeUsernames: ["sinta.thrift", "ayu.baca", "fajar.konser"], circleSlug: "thrift-kaset", demo: true,
  },
  {
    id: "event-3", title: "Baca bareng di taman (contoh)", spotSlug: "taman-literasi",
    dateLabel: "Jumat depan (contoh)", timeLabel: "19.00 sampai 20.30",
    description: "Contoh event komunitas: bawa buku masing-masing, baca diam 45 menit, lalu tukar rekomendasi.",
    image: img("photo-1521017432531-fbd92d768814"), imageAlt: "Suasana kafe terang untuk membaca dan bekerja", attendees: 24, attendeeUsernames: ["ayu.baca", "rani.makan", "dimas.lari"], circleSlug: "baca-bareng", demo: true,
  },
];

export const demoNotifications: AppNotification[] = [
  { id: "n1", kind: "like", text: "rani.makan menyukai postingan contohmu.", timeLabel: "Baru saja (contoh)", href: "/", demo: true },
  { id: "n2", kind: "comment", text: "bimo.jalan mengomentari postinganmu", timeLabel: "1 jam lalu (contoh)", href: "/", demo: true },
  { id: "n3", kind: "event", text: "Jalan sore Melawai mulai 16.30", timeLabel: "Hari ini (contoh)", href: "/community?tab=events", demo: true },
  { id: "n4", kind: "follow", text: "sinta.thrift mulai mengikuti kamu", timeLabel: "Kemarin (contoh)", href: "/profile/sinta.thrift", demo: true },
];

const storyNow = Date.now();
export const demoStories: Story[] = [
  { id: "story-demo-1", username: "rani.makan", displayName: "Rani (contoh)", mediaUrl: img("photo-1555939594-58d7cb561ad1"), mediaType: "image", caption: "Antre sate malam ini", spotSlug: "melawai-little-tokyo", createdAt: storyNow - 2 * 3600_000, expiresAt: storyNow + 22 * 3600_000, likes: 14, music: demoMusic.satuBulan, demo: true },
  { id: "story-demo-2", username: "bimo.jalan", displayName: "Bimo (contoh)", mediaUrl: img("photo-1477959858617-67f85cf4f1df"), mediaType: "image", caption: "Terminal jam pulang", spotSlug: "terminal-blok-m", createdAt: storyNow - 5 * 3600_000, expiresAt: storyNow + 19 * 3600_000, likes: 9, demo: true },
  { id: "story-demo-3", username: "sinta.thrift", displayName: "Sinta (contoh)", mediaUrl: img("photo-1441986300917-64674bd600d8"), mediaType: "image", caption: "Rak thrift hari ini", spotSlug: "blok-m-square", createdAt: storyNow - 9 * 3600_000, expiresAt: storyNow + 15 * 3600_000, likes: 21, music: demoMusic.birds, demo: true },
  { id: "story-demo-4", username: "ayu.baca", displayName: "Ayu (contoh)", mediaUrl: img("photo-1521017432531-fbd92d768814"), mediaType: "image", caption: "Baca bareng sebentar lagi", spotSlug: "taman-literasi", createdAt: storyNow - 12 * 3600_000, expiresAt: storyNow + 12 * 3600_000, likes: 7, demo: true },
];

export const demoReports: Report[] = [
  {
    id: "report-demo-1", reporterUsername: "ayu.baca", targetType: "comment", targetId: "c3",
    targetLabel: "Komentar @rani.makan di postingan konser contoh", reason: "Spam",
    note: "Contoh laporan untuk mencoba antrean admin. Bukan laporan asli.",
    status: "open", createdLabel: "1 jam lalu (contoh)", demo: true,
  },
  {
    id: "report-demo-2", reporterUsername: "dimas.lari", targetType: "post", targetId: "post-5",
    targetLabel: "Postingan kopi contoh oleh @rani.makan", reason: "Lainnya",
    note: "Contoh laporan kedua. Coba sembunyikan lalu tampilkan lagi dari panel admin.",
    status: "open", createdLabel: "Kemarin (contoh)", demo: true,
  },
];

export const demoModerationActions: ModerationAction[] = [
  {
    id: "mod-demo-1", adminUsername: "admin (contoh)", action: "Menandai laporan selesai",
    targetType: "report", targetId: "report-demo-lama", targetLabel: "Laporan contoh lama",
    reason: "Sudah dicek, tidak ada pelanggaran. Ini log contoh.",
    createdLabel: "2 hari lalu (contoh)", demo: true,
  },
];

export const spotName = (slug: string) => spots.find((s) => s.slug === slug)?.name ?? slug;
