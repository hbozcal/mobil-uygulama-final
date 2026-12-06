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
  op: 'upsert_listing' | 'upsert_response' | 'set_status';
  payloadJson: string;
  createdAt: number;
  synced: number;
};

export type Neighborhood = {
  id: string;
  name: string;
  city: string;
};

export type Session = {
  uid: string;
  displayName: string;
  mahalleId: string | null;
};

/** Mahalle bulutu anlık görüntüsü (cihazlar arası senkron). */
export type MahalleSnapshot = {
  mahalleId: string;
  listings: Listing[];
  responses: ListingResponse[];
  revisedAt: number;
};
