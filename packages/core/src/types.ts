export type ListingType = 'need' | 'offer';

/** Açık → Yanıtlandı → Tamamlandı (monoton; geriye gitmez). */
export type ListingStatus = 'open' | 'responded' | 'completed';

export type Listing = {
  id: string;
  type: ListingType;
  title: string;
  description: string;
  status: ListingStatus;
  authorId: string;
  authorName: string;
  mahalleId: string;
  imageUri?: string | null;
  createdAt: number;
  /** Çakışma / senkron için son güncelleme (ms). */
  updatedAt: number;
  /** İlan görünürlük yarıçapı (m); boşsa politika (2500→5000) */
  visibilityRadiusMeters?: number;
  /** Yayın anındaki H3 hücre */
  h3Index?: string;
};

export type ListingResponse = {
  id: string;
  listingId: string;
  fromUserId: string;
  fromUserName: string;
  message: string;
  /** accept = yanıt/kabul; complete = tamamlandı işareti */
  kind: 'reply' | 'accept' | 'complete';
  createdAt: number;
  updatedAt: number;
};

export type Draft = {
  localId: string;
  type: ListingType;
  title: string;
  description: string;
  photoLocalUri?: string | null;
  pendingPublish: number;
  updatedAt: number;
};

/** Çevrimdışı işlem kuyruğu — bağlantıda flush + merge. */
export type OutboxOp = {
  id: string;
  op:
    | 'upsert_listing'
    | 'upsert_response'
    | 'set_status'
    | 'patch_listing'
    | 'delete_listing'
    | 'accept_response';
  payloadJson: string;
  createdAt: number;
  synced: number;
  /** Aynı yayının çift kuyruğa girmesini engeller */
  idempotencyKey?: string | null;
  attempts?: number;
};

export type Neighborhood = {
  id: string;
  name: string;
  /** Sahibinden adımı 1 */
  city: string;
  /** Sahibinden adımı 2 */
  district: string;
  /** Yaklaşık merkez (tam adres değil) */
  lat?: number;
  lng?: number;
  /** Uber tarzı altıgen hücre (H3 / yerel hex) */
  h3Index?: string;
};

export type Session = {
  uid: string;
  displayName: string;
  mahalleId: string | null;
  /** API Bearer token (POST /v1/session). */
  token?: string;
  /** Kullanıcı görünen adı en az bir kez özellikle seçti. */
  displayNameSet?: boolean;
  /** Mahalle davet kodu ile doğrulandı (POST /v1/neighborhoods/verify). */
  mahalleVerified?: boolean;
  /** Bildirimler açık (push iskeleti / yerel bayrak). */
  pushEnabled?: boolean;
  /** Tarama yarıçapı (m): varsayılan 2500, yanıtsız genişlemede 5000 */
  browseRadiusMeters?: number;
  /** 1 = 2500 m, 2 = 5000 m */
  radiusTier?: 1 | 2;
  city?: string;
  district?: string;
  /** Seçilen mahallenin H3 hücresi */
  h3Index?: string;
  /** Hesap e-posta (doğrulama); ilan/yanıtta gösterilmez */
  email?: string;
  emailVerified?: boolean;
  /**
   * @deprecated Kalıcı depolanmaz (Faz 8). OTP ekranında geçici state kullan.
   * UI ve API yanıtlarında asla yayınlanmaz.
   */
  phonePrivate?: string;
  /** Doğrulandı bayrağı — numara saklanmadan yeterli */
  phoneVerified?: boolean;
  /** KVKK aydınlatma / gizlilik onayı (epoch ms) */
  kvkkAcceptedAt?: number;
  /** Faz 12 — mahalle afet / acil yardım modu (yerel) */
  disasterMode?: boolean;
};

/** Mahalle bulutu anlık görüntüsü (cihazlar arası senkron). */
export type MahalleSnapshot = {
  mahalleId: string;
  listings: Listing[];
  responses: ListingResponse[];
  revisedAt: number;
};
