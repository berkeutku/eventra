import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const eventCategory = pgEnum("event_category", [
  "concert",
  "match",
  "theatre", "festival", "standup", "university", "other",
  "party",
  "workshop",
  "kids",
]);

export const userRole = pgEnum("user_role", ["driver", "passenger"]);

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    category: eventCategory("category").notNull(),
    city: text("city").notNull(),
    venue: text("venue").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    description: text("description").notNull(),
    // biletimGO entegrasyonu için eklenen alanlar (hepsi geriye uyumlu)
    source: text("source").notNull().default("demo"),
    externalId: text("external_id"),
    ticketUrl: text("ticket_url"),
    imageUrl: text("image_url"),
    address: text("address"),
    organizer: text("organizer"),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    priceText: text("price_text"),
    sourceCategory: text("source_category"),
    cityKey: text("city_key"),
    isActive: boolean("is_active").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    missedRuns: integer("missed_runs").notNull().default(0),
  },
  (table) => [
    unique("events_source_external_unique").on(table.source, table.externalId),
    index("events_active_starts_idx").on(table.isActive, table.startsAt),
    index("events_city_key_idx").on(table.cityKey),
    index("events_category_idx").on(table.category),
    check("events_source_check", sql`${table.source} in ('demo', 'biletimgo')`),
  ],
);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("passenger"),
  // Kullanıcının kendi beyanı ("female" | "male"). Eski hesaplarda boştur, kayıtta zorunludur.
  gender: text("gender"),
  // Profil: kısa tanıtım, şehir, kapak teması ve ilgi alanları (etkinlik kategorisi anahtarları).
  bio: text("bio"),
  city: text("city"),
  theme: text("theme").notNull().default("violet"),
  interests: text("interests")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  // Parola kurtarma kodu: kodun kendisi değil, parola gibi tuzlanmış özeti tutulur. Tek kullanımlıktır.
  recoveryCodeHash: text("recovery_code_hash"),
  recoveryCodeCreatedAt: timestamp("recovery_code_created_at", { withTimezone: true }),
}, (table) => [
  check(
    "users_gender_check",
    sql`${table.gender} is null or ${table.gender} in ('female', 'male')`,
  ),
  check("users_bio_check", sql`${table.bio} is null or char_length(${table.bio}) <= 280`),
  check("users_city_check", sql`${table.city} is null or char_length(${table.city}) <= 40`),
  check(
    "users_theme_check",
    sql`${table.theme} in ('violet', 'sunset', 'mint', 'ocean', 'berry', 'gold')`,
  ),
  check("users_interests_check", sql`cardinality(${table.interests}) <= 5`),
]);

// Profil fotoğrafı: tarayıcıda 320x320 JPEG'e küçültülmüş kopya (base64). Ayrı tabloda tutulur ki
// kullanıcı sorguları hiç görsel verisi taşımasın. Hesap silinince birlikte silinir.
export const userAvatars = pgTable(
  "user_avatars",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    contentType: text("content_type").notNull().default("image/jpeg"),
    data: text("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("user_avatars_size_check", sql`char_length(${table.data}) <= 140000`),
  ],
);

export const rides = pgTable(
  "rides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "restrict" }),
    driverId: uuid("driver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    origin: text("origin").notNull(),
    destination: text("destination").notNull(),
    meetingPoint: text("meeting_point").notNull(),
    departureTime: time("departure_time").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    seats: integer("seats").notNull(),
    totalCost: integer("total_cost").notNull(),
    vehicle: text("vehicle"),
    // Kimlerin katılabileceği: karma, yalnızca kadınlar ya da yalnızca erkekler.
    genderPolicy: text("gender_policy").notNull().default("mixed"),
    status: text("status").notNull().default("planned"),
    departedAt: timestamp("departed_at", { withTimezone: true }),
    arrivedAt: timestamp("arrived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("rides_event_id_idx").on(table.eventId),
    index("rides_driver_id_idx").on(table.driverId),
    check("rides_seats_check", sql`${table.seats} between 1 and 6`),
    check(
      "rides_duration_check",
      sql`${table.durationMinutes} between 5 and 600`,
    ),
    check("rides_cost_check", sql`${table.totalCost} between 0 and 5000`),
    check("rides_status_check", sql`${table.status} in ('planned', 'departed', 'arrived')`),
    check(
      "rides_gender_policy_check",
      sql`${table.genderPolicy} in ('mixed', 'women_only', 'men_only')`,
    ),
  ],
);

export const ridePassengers = pgTable(
  "ride_passengers",
  {
    rideId: uuid("ride_id")
      .notNull()
      .references(() => rides.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.rideId, table.userId] })],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

// DEMO: Gerçek bir bilet sağlayıcısı yoktur. Yalnızca simüle edilen
// doğrulamanın sonucunu ve kodun özetini (hash) saklarız, kodun kendisini değil.
export const ticketVerifications = pgTable(
  "ticket_verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "restrict" }),
    codeHash: text("code_hash").notNull().unique(),
    // code: demo bilet kodu, self_declared: kullanıcının "biletim var" beyanı (doğrulanmadı),
    // provider: biletimGO PNR doğrulaması (ileride).
    method: text("method").notNull().default("code"),
    verifiedAt: timestamp("verified_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("ticket_verifications_user_event_unique").on(
      table.userId,
      table.eventId,
    ),
    index("ticket_verifications_event_id_idx").on(table.eventId),
  ],
);


// Hatalı giriş denemeleri: giriş deneme sınırı için kullanılır.
export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("login_attempts_email_time_idx").on(table.email, table.attemptedAt),
  ],
);

export const notificationType = pgEnum("notification_type", [
  "ride_joined",
  "ride_left",
  "ride_cancelled",
  "ride_updated",
  "ride_message",
  "ride_request_match",
  "ride_status",
  "profile_moderated",
  "event_new_ride",
  "ticket_revoked",
  "ride_reminder",
]);

// Uygulama içi bildirimler. Her bildirimin tek bir alıcısı vardır.
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationType("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    // Yalnızca site içi yol (sunucuda üretilir), örn. /events/ornek-etkinlik
    link: text("link").notNull(),
    // Aynı olay için mükerrer bildirimi önlemek için isteğe bağlı anahtar.
    dedupeKey: text("dedupe_key"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("notifications_user_created_idx").on(table.userId, table.createdAt),
    unique("notifications_user_dedupe_unique").on(
      table.userId,
      table.dedupeKey,
    ),
  ],
);


// Telefon ve tarayıcı push abonelikleri. Her cihaz uç noktası (endpoint) benzersizdir.
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("push_subscriptions_user_idx").on(table.userId)],
);

// Hangi bildirimin push için "alındığını" tutar. Aynı bildirimin iki kez gönderilmesini engeller.
export const pushDeliveries = pgTable("push_deliveries", {
  notificationId: uuid("notification_id")
    .primaryKey()
    .references(() => notifications.id, { onDelete: "cascade" }),
  claimedAt: timestamp("claimed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});


// Başarılı kayıtların kaydı: kayıt sınırı için. IP adresi ham olarak değil, özet (hash) olarak saklanır.
export const signupAttempts = pgTable(
  "signup_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("signup_attempts_created_idx").on(table.createdAt),
    index("signup_attempts_ip_idx").on(table.ipHash, table.createdAt),
  ],
);

// Senkronizasyon çalışmalarının kaydı. Aynı anda iki çalışmayı engellemek için de kullanılır.
export const syncRuns = pgTable(
  "sync_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source").notNull(),
    status: text("status").notNull(), // running | success | failed | suspicious
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    fetchedCount: integer("fetched_count"),
    insertedCount: integer("inserted_count"),
    updatedCount: integer("updated_count"),
    skippedCount: integer("skipped_count"),
    deactivatedCount: integer("deactivated_count"),
    errorCode: text("error_code"),
  },
  (table) => [index("sync_runs_started_idx").on(table.source, table.startedAt)],
);

// Kullanıcıların favori etkinlikleri. Yalnızca sahibi görür, hesap silinince birlikte silinir.
export const eventFavorites = pgTable(
  "event_favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.eventId] }),
    index("event_favorites_user_created_idx").on(table.userId, table.createdAt),
  ],
);


// Yolculuk sonrası karşılıklı puanlama (1-5). Yolculuk silinse bile puan kalır (rideId boşalır),
// böylece kötü puan alan biri yolculuğunu silerek puanını temizleyemez.
export const rideRatings = pgTable(
  "ride_ratings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    rideId: uuid("ride_id").references(() => rides.id, { onDelete: "set null" }),
    raterId: uuid("rater_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rateeId: uuid("ratee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("ride_ratings_unique").on(table.rideId, table.raterId, table.rateeId),
    index("ride_ratings_ratee_idx").on(table.rateeId),
    check("ride_ratings_score_check", sql`${table.score} between 1 and 5`),
    check("ride_ratings_not_self_check", sql`${table.raterId} <> ${table.rateeId}`),
  ],
);

// Kullanıcı şikâyetleri. Şu an incelemek için bir yönetici paneli yok, kayıtlar elle okunur.
export const userReports = pgTable(
  "user_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reportedId: uuid("reported_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rideId: uuid("ride_id").references(() => rides.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("user_reports_unique").on(
      table.reporterId,
      table.reportedId,
      table.rideId,
    ),
    index("user_reports_reported_idx").on(table.reportedId),
    index("user_reports_reporter_time_idx").on(table.reporterId, table.createdAt),
    check(
      "user_reports_reason_check",
      sql`${table.reason} in ('no_show', 'unsafe', 'harassment', 'wrong_info', 'other', 'profile')`,
    ),
    check(
      "user_reports_status_check",
      sql`${table.status} in ('open', 'reviewed', 'dismissed')`,
    ),
    check("user_reports_not_self_check", sql`${table.reporterId} <> ${table.reportedId}`),
  ],
);

// Bildirim tercihleri: hangi bildirim türlerinin telefona GÖNDERİLMEYECEĞİ. Uygulama içi bildirimler her zaman kaydedilir.
export const notificationPreferences = pgTable("notification_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  mutedPushTypes: text("muted_push_types")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Sıklık sınırları için kısa ömürlü işlem günlüğü (örn. yolculuğa katılma denemeleri).
export const actionLog = pgTable(
  "action_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("action_log_user_kind_time_idx").on(
      table.userId,
      table.kind,
      table.createdAt,
    ),
    index("action_log_created_idx").on(table.createdAt),
  ],
);

// Yolculuğun harita bilgisi. Koordinatlar 1.000.000 ile çarpılmış tam sayıdır (mikro derece).
// Başlangıç ve varış yaklaşık (~1 km) saklanır, buluşma noktası tamdır.
export const rideGeo = pgTable("ride_geo", {
  rideId: uuid("ride_id")
    .primaryKey()
    .references(() => rides.id, { onDelete: "cascade" }),
  originLat: integer("origin_lat").notNull(),
  originLng: integer("origin_lng").notNull(),
  meetingLat: integer("meeting_lat").notNull(),
  meetingLng: integer("meeting_lng").notNull(),
  destLat: integer("dest_lat").notNull(),
  destLng: integer("dest_lng").notNull(),
  distanceMeters: integer("distance_meters"),
  durationSeconds: integer("duration_seconds"),
  routePath: text("route_path"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Adres arama ve rota sonuçlarının önbelleği (dış hizmetlere az istek göndermek için).
export const geoCache = pgTable(
  "geo_cache",
  {
    key: text("key").primaryKey(),
    payload: text("payload").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("geo_cache_created_idx").on(table.createdAt)],
);

// Dış hizmetlere (Nominatim, OSRM...) giden isteklerin ortak hız sınırı.
export const apiThrottle = pgTable("api_throttle", {
  provider: text("provider").primaryKey(),
  lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
});

// Yolcu talepleri: "şu etkinlikten şuraya gitmek istiyorum" ilanı. Kişi başına etkinlik başına tek talep.
export const rideRequests = pgTable(
  "ride_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "restrict" }),
    passengerId: uuid("passenger_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    destination: text("destination").notNull(),
    preferredTime: time("preferred_time"),
    seats: integer("seats").notNull().default(1),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("ride_requests_user_event_unique").on(
      table.passengerId,
      table.eventId,
    ),
    index("ride_requests_event_idx").on(table.eventId, table.createdAt),
    check("ride_requests_seats_check", sql`${table.seats} between 1 and 4`),
  ],
);

// Yolculuk sohbeti: yalnızca yolculuğun sürücüsü ve katılan yolcular okur ve yazar.
// Yolculuk ya da gönderen hesap silinince mesajlar da silinir.
export const rideMessages = pgTable(
  "ride_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    rideId: uuid("ride_id")
      .notNull()
      .references(() => rides.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("ride_messages_ride_time_idx").on(table.rideId, table.createdAt),
    index("ride_messages_created_idx").on(table.createdAt),
    check(
      "ride_messages_body_check",
      sql`char_length(${table.body}) between 1 and 500`,
    ),
  ],
);
// Safe share links for a ride. Only the hash of the token is stored.
export const rideShares = pgTable(
  "ride_shares",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    rideId: uuid("ride_id")
      .notNull()
      .references(() => rides.id, { onDelete: "cascade" }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("ride_shares_ride_idx").on(table.rideId),
    index("ride_shares_expires_idx").on(table.expiresAt),
  ],
);

// Yönetici panelinden değiştirilebilen basit anahtar-değer ayarları (örn. gerçek etkinlikleri gösterme).
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// bilet.com aktiviteleri (tema park, müze, atölye, tur...). Tarihleri yoktur; bu yüzden
// etkinliklerden (events) ayrı tutulur ve yolculuklara bağlanmaz. Yalnızca listelenir;
// bilet satışı bilet.com üzerinden yapılır. Organizatör iletişim bilgileri SAKLANMAZ.
export const activities = pgTable(
  "activities",
  {
    id: text("id").primaryKey(),
    source: text("source").notNull().default("biletcom"),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    slug: text("slug"),
    description: text("description").notNull().default(""),
    city: text("city").notNull(),
    cityKey: text("city_key").notNull(),
    venue: text("venue"),
    categories: text("categories").notNull().default(""),
    imageUrl: text("image_url"),
    ticketUrl: text("ticket_url").notNull(),
    minPrice: integer("min_price"),
    isActive: boolean("is_active").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("activities_source_external_unique").on(table.source, table.externalId),
    index("activities_active_city_idx").on(table.isActive, table.cityKey),
    check("activities_source_check", sql`${table.source} in ('biletcom')`),
  ],
);
