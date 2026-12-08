export type ListingType = 'need' | 'offer';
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
  updatedAt: number;
};

export type ListingResponse = {
  id: string;
  listingId: string;
  fromUserId: string;
  fromUserName: string;
  message: string;
  kind: 'reply' | 'accept' | 'complete';
  createdAt: number;
  updatedAt: number;
};

export type Neighborhood = {
  id: string;
  name: string;
  city: string;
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

export type Session = {
  uid: string;
  displayName: string;
  mahalleId: string | null;
};

export type MahalleSnapshot = {
  mahalleId: string;
  listings: Listing[];
  responses: ListingResponse[];
  revisedAt: number;
};

export type OutboxOp = {
  id: string;
  op: 'create_listing' | 'create_response' | 'patch_status';
  payloadJson: string;
  createdAt: number;
  synced: number;
};
