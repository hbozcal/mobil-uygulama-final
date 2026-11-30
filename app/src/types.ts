export type ListingType = 'need' | 'offer';
export type ListingStatus = 'open' | 'closed';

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
