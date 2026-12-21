import type { GraphQLResolveInfo } from 'graphql';
import type { GraphQLContext } from '../context.js';
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
};

export type AreaKind =
  | 'city'
  | 'map_area'
  | 'municipality'
  | 'province'
  | 'suburb'
  | 'town';

/** Session credentials returned by register and login. */
export type AuthPayload = {
  expiresAt: Scalars['String']['output'];
  token: Scalars['String']['output'];
  user: User;
};

export type Dealbreaker = {
  code: Scalars['String']['output'];
  kind: DealbreakerKind;
  label: Scalars['String']['output'];
};

export type DealbreakerInput = {
  code: Scalars['String']['input'];
  kind: DealbreakerKind;
  label: Scalars['String']['input'];
};

export type DealbreakerKind =
  | 'concern'
  | 'custom'
  | 'feature'
  | 'rule';

export type DeleteProfileResult = {
  id: Scalars['ID']['output'];
  ok: Scalars['Boolean']['output'];
};

/** Traces a normalised listing field back to the source platform. */
export type FieldProvenance = {
  field: Scalars['String']['output'];
  note: Maybe<Scalars['String']['output']>;
  sourceField: Scalars['String']['output'];
  sourceUrl: Scalars['String']['output'];
  sourceValue: Maybe<Scalars['String']['output']>;
};

/** Health and readiness information for the API, database and AI provider. */
export type Health = {
  database: Scalars['String']['output'];
  llm: Scalars['String']['output'];
  status: Scalars['String']['output'];
  time: Scalars['String']['output'];
  version: Scalars['String']['output'];
};

export type IngestionSummary = {
  finishedAt: Scalars['String']['output'];
  runs: Array<SourceSyncRun>;
  startedAt: Scalars['String']['output'];
  status: Scalars['String']['output'];
  totalNew: Scalars['Int']['output'];
  totalRemoved: Scalars['Int']['output'];
  totalUnchanged: Scalars['Int']['output'];
  totalUpdated: Scalars['Int']['output'];
  trigger: Scalars['String']['output'];
};

/** A normalised listing collected from a listing source adapter. */
export type Listing = {
  adminFeeZar: Maybe<Scalars['Int']['output']>;
  advertisedAt: Maybe<Scalars['String']['output']>;
  agent: ListingAgent;
  amenities: Array<Scalars['String']['output']>;
  availableFrom: Maybe<Scalars['String']['output']>;
  bathrooms: Maybe<Scalars['Float']['output']>;
  bedrooms: Maybe<Scalars['Int']['output']>;
  depositZar: Maybe<Scalars['Int']['output']>;
  description: Scalars['String']['output'];
  firstSeenAt: Scalars['String']['output'];
  furnishing: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  images: Array<ListingImage>;
  isActive: Scalars['Boolean']['output'];
  lastCheckedAt: Scalars['String']['output'];
  lastSeenAt: Scalars['String']['output'];
  location: ListingLocation;
  otherRecurringFeesZar: Maybe<Scalars['Int']['output']>;
  parkingSpaces: Maybe<Scalars['Int']['output']>;
  priceZar: Scalars['Int']['output'];
  propertyType: Scalars['String']['output'];
  provenance: Array<FieldProvenance>;
  sizeSqm: Maybe<Scalars['Float']['output']>;
  source: Scalars['String']['output'];
  sourceListingId: Scalars['String']['output'];
  sourceUpdatedAt: Maybe<Scalars['String']['output']>;
  sourceUrl: Scalars['String']['output'];
  title: Scalars['String']['output'];
  videoUrl: Maybe<Scalars['String']['output']>;
};

export type ListingAgent = {
  agency: Maybe<Scalars['String']['output']>;
  email: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  phone: Maybe<Scalars['String']['output']>;
  whatsapp: Maybe<Scalars['String']['output']>;
};

export type ListingImage = {
  alt: Maybe<Scalars['String']['output']>;
  url: Scalars['String']['output'];
};

/** Normalised location for a collected listing, resolved against the SA dataset. */
export type ListingLocation = {
  city: Maybe<Scalars['String']['output']>;
  latitude: Maybe<Scalars['Float']['output']>;
  longitude: Maybe<Scalars['Float']['output']>;
  municipality: Maybe<Scalars['String']['output']>;
  notes: Array<Scalars['String']['output']>;
  province: Maybe<Scalars['String']['output']>;
  provinceCode: Maybe<Scalars['String']['output']>;
  resolution: Scalars['String']['output'];
  streetAddress: Maybe<Scalars['String']['output']>;
  suburb: Maybe<Scalars['String']['output']>;
};

export type ListingPage = {
  coverageNotes: Array<Scalars['String']['output']>;
  hasMore: Scalars['Boolean']['output'];
  listings: Array<Listing>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  sourcesIncluded: Array<Scalars['String']['output']>;
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type ListingSourceStatus = {
  activeListings: Scalars['Int']['output'];
  coverage: Maybe<SourceCoverageInfo>;
  displayName: Scalars['String']['output'];
  gaps: Array<Scalars['String']['output']>;
  kind: Scalars['String']['output'];
  lastRun: Maybe<SourceSyncRun>;
  lastSuccessfulRun: Maybe<SourceSyncRun>;
  source: Scalars['String']['output'];
};

export type ListingsQueryInput = {
  bedroomsMin?: InputMaybe<Scalars['Int']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  includeInactive?: InputMaybe<Scalars['Boolean']['input']>;
  maxPriceZar?: InputMaybe<Scalars['Int']['input']>;
  minPriceZar?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  /** When set, restrict results to the profile's areas and maximum budget. */
  profileId?: InputMaybe<Scalars['ID']['input']>;
  propertyTypes?: InputMaybe<Array<Scalars['String']['input']>>;
  provinceCode?: InputMaybe<Scalars['String']['input']>;
  query?: InputMaybe<Scalars['String']['input']>;
  suburb?: InputMaybe<Scalars['String']['input']>;
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type LogoutResult = {
  ok: Scalars['Boolean']['output'];
};

export type Mutation = {
  /** @deprecated Placeholder root field — use the service mutation fields instead. */
  _empty: Maybe<Scalars['String']['output']>;
  /** Create a search profile from a confirmed, validated input. */
  createSearchProfile: SearchProfile;
  /** Delete a search profile and its areas. */
  deleteSearchProfile: DeleteProfileResult;
  login: AuthPayload;
  logout: LogoutResult;
  /** Turn a natural-language rental brief into a validated draft (not persisted). */
  parseSearchDescription: ParseDescriptionResult;
  /** Trigger the listing collector. Individual source failures do not abort the others. */
  refreshListings: IngestionSummary;
  register: AuthPayload;
  /** Replace the criteria of an existing search profile. */
  updateSearchProfile: SearchProfile;
};


export type MutationCreateSearchProfileArgs = {
  input: SearchProfileInput;
};


export type MutationDeleteSearchProfileArgs = {
  id: Scalars['ID']['input'];
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationParseSearchDescriptionArgs = {
  description: Scalars['String']['input'];
};


export type MutationRefreshListingsArgs = {
  mode?: InputMaybe<Scalars['String']['input']>;
  sources?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type MutationRegisterArgs = {
  input: RegisterInput;
};


export type MutationUpdateSearchProfileArgs = {
  id: Scalars['ID']['input'];
  input: SearchProfileInput;
};

export type ParseDescriptionResult = {
  draft: ProfileDraft;
  meta: ParseMeta;
};

export type ParseMeta = {
  durationMs: Scalars['Float']['output'];
  model: Scalars['String']['output'];
  parsedAt: Scalars['String']['output'];
};

/** A validated but unsaved profile draft produced from a natural-language brief. */
export type ProfileDraft = {
  areas: Array<SearchArea>;
  assumptions: Array<Scalars['String']['output']>;
  bathroomsMax: Maybe<Scalars['Float']['output']>;
  bathroomsMin: Maybe<Scalars['Float']['output']>;
  bedroomsMax: Maybe<Scalars['Int']['output']>;
  bedroomsMin: Maybe<Scalars['Int']['output']>;
  budgetMaxZar: Maybe<Scalars['Int']['output']>;
  dealbreakers: Array<Dealbreaker>;
  missingRequiredFields: Array<Scalars['String']['output']>;
  moveInDate: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  preferredAmenities: Array<Scalars['String']['output']>;
  propertyTypes: Array<Scalars['String']['output']>;
  questions: Array<ProfileQuestion>;
  requiredAmenities: Array<Scalars['String']['output']>;
  summary: Scalars['String']['output'];
};

/** A clarifying question surfaced on the AI confirmation screen. */
export type ProfileQuestion = {
  field: Scalars['String']['output'];
  question: Scalars['String']['output'];
};

/**
 * Root operation types. Each service owns its own .graphql file and extends
 * Query and/or Mutation with the fields it provides.
 */
export type Query = {
  /** @deprecated Placeholder root field — use the service query fields instead. */
  _empty: Maybe<Scalars['String']['output']>;
  health: Health;
  /** A single collected listing by its RentLens id. */
  listing: Maybe<Listing>;
  /** Status, coverage and gaps for every configured listing source. */
  listingSources: Array<ListingSourceStatus>;
  /** Unified, paginated listing set collected from all sources. */
  listings: ListingPage;
  /** The currently authenticated user. */
  me: User;
  /** One search profile belonging to the current user. */
  searchProfile: Maybe<SearchProfile>;
  /** All search profiles belonging to the current user. */
  searchProfiles: Array<SearchProfile>;
  /** Recent collector runs (most recent first). */
  sourceSyncRuns: Array<SourceSyncRun>;
};


/**
 * Root operation types. Each service owns its own .graphql file and extends
 * Query and/or Mutation with the fields it provides.
 */
export type QueryListingArgs = {
  id: Scalars['ID']['input'];
};


/**
 * Root operation types. Each service owns its own .graphql file and extends
 * Query and/or Mutation with the fields it provides.
 */
export type QueryListingsArgs = {
  input?: InputMaybe<ListingsQueryInput>;
};


/**
 * Root operation types. Each service owns its own .graphql file and extends
 * Query and/or Mutation with the fields it provides.
 */
export type QuerySearchProfileArgs = {
  id: Scalars['ID']['input'];
};


/**
 * Root operation types. Each service owns its own .graphql file and extends
 * Query and/or Mutation with the fields it provides.
 */
export type QuerySourceSyncRunsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
};

export type RegisterInput = {
  email: Scalars['String']['input'];
  name: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

/** A South African search area: an administrative place or a radius around a map point. */
export type SearchArea = {
  city: Maybe<Scalars['String']['output']>;
  kind: AreaKind;
  label: Scalars['String']['output'];
  latitude: Maybe<Scalars['Float']['output']>;
  longitude: Maybe<Scalars['Float']['output']>;
  municipality: Maybe<Scalars['String']['output']>;
  provinceCode: Maybe<Scalars['String']['output']>;
  radiusKm: Maybe<Scalars['Float']['output']>;
  suburb: Maybe<Scalars['String']['output']>;
};

export type SearchAreaInput = {
  city?: InputMaybe<Scalars['String']['input']>;
  kind: AreaKind;
  label: Scalars['String']['input'];
  latitude?: InputMaybe<Scalars['Float']['input']>;
  longitude?: InputMaybe<Scalars['Float']['input']>;
  municipality?: InputMaybe<Scalars['String']['input']>;
  provinceCode?: InputMaybe<Scalars['String']['input']>;
  radiusKm?: InputMaybe<Scalars['Float']['input']>;
  suburb?: InputMaybe<Scalars['String']['input']>;
};

/** A persisted tenant search profile. Mandatory criteria and preferences are stored separately. */
export type SearchProfile = {
  areas: Array<SearchArea>;
  bathroomsMax: Maybe<Scalars['Float']['output']>;
  bathroomsMin: Scalars['Float']['output'];
  bedroomsMax: Maybe<Scalars['Int']['output']>;
  bedroomsMin: Scalars['Int']['output'];
  budgetMaxZar: Scalars['Int']['output'];
  createdAt: Scalars['String']['output'];
  dealbreakers: Array<Dealbreaker>;
  description: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  moveInDate: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  preferredAmenities: Array<Scalars['String']['output']>;
  propertyTypes: Array<Scalars['String']['output']>;
  requiredAmenities: Array<Scalars['String']['output']>;
  updatedAt: Scalars['String']['output'];
};

export type SearchProfileInput = {
  areas: Array<SearchAreaInput>;
  bathroomsMax?: InputMaybe<Scalars['Float']['input']>;
  bathroomsMin: Scalars['Float']['input'];
  bedroomsMax?: InputMaybe<Scalars['Int']['input']>;
  bedroomsMin: Scalars['Int']['input'];
  budgetMaxZar: Scalars['Int']['input'];
  dealbreakers: Array<DealbreakerInput>;
  description?: InputMaybe<Scalars['String']['input']>;
  moveInDate?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  preferredAmenities: Array<Scalars['String']['input']>;
  propertyTypes: Array<Scalars['String']['input']>;
  requiredAmenities: Array<Scalars['String']['input']>;
};

export type SourceCoverageInfo = {
  displayName: Scalars['String']['output'];
  fetchedAt: Scalars['String']['output'];
  gaps: Array<Scalars['String']['output']>;
  kind: Scalars['String']['output'];
  notes: Array<Scalars['String']['output']>;
  regions: Array<Scalars['String']['output']>;
  source: Scalars['String']['output'];
  totalListings: Scalars['Int']['output'];
};

/** One collector run against one listing source. */
export type SourceSyncRun = {
  coverage: Maybe<SourceCoverageInfo>;
  durationMs: Maybe<Scalars['Int']['output']>;
  errorMessage: Maybe<Scalars['String']['output']>;
  finishedAt: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  listingsFetched: Scalars['Int']['output'];
  listingsNew: Scalars['Int']['output'];
  listingsRemoved: Scalars['Int']['output'];
  listingsUnchanged: Scalars['Int']['output'];
  listingsUpdated: Scalars['Int']['output'];
  pagesFetched: Scalars['Int']['output'];
  source: Scalars['String']['output'];
  startedAt: Scalars['String']['output'];
  status: Scalars['String']['output'];
  trigger: Scalars['String']['output'];
};

/** A RentLens tenant account. */
export type User = {
  createdAt: Scalars['String']['output'];
  email: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
};



export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;





/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  AreaKind: AreaKind;
  AuthPayload: ResolverTypeWrapper<AuthPayload>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  Dealbreaker: ResolverTypeWrapper<Dealbreaker>;
  DealbreakerInput: DealbreakerInput;
  DealbreakerKind: DealbreakerKind;
  DeleteProfileResult: ResolverTypeWrapper<DeleteProfileResult>;
  FieldProvenance: ResolverTypeWrapper<FieldProvenance>;
  Float: ResolverTypeWrapper<Scalars['Float']['output']>;
  Health: ResolverTypeWrapper<Health>;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  IngestionSummary: ResolverTypeWrapper<IngestionSummary>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  Listing: ResolverTypeWrapper<Listing>;
  ListingAgent: ResolverTypeWrapper<ListingAgent>;
  ListingImage: ResolverTypeWrapper<ListingImage>;
  ListingLocation: ResolverTypeWrapper<ListingLocation>;
  ListingPage: ResolverTypeWrapper<ListingPage>;
  ListingSourceStatus: ResolverTypeWrapper<ListingSourceStatus>;
  ListingsQueryInput: ListingsQueryInput;
  LoginInput: LoginInput;
  LogoutResult: ResolverTypeWrapper<LogoutResult>;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  ParseDescriptionResult: ResolverTypeWrapper<ParseDescriptionResult>;
  ParseMeta: ResolverTypeWrapper<ParseMeta>;
  ProfileDraft: ResolverTypeWrapper<ProfileDraft>;
  ProfileQuestion: ResolverTypeWrapper<ProfileQuestion>;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  RegisterInput: RegisterInput;
  SearchArea: ResolverTypeWrapper<SearchArea>;
  SearchAreaInput: SearchAreaInput;
  SearchProfile: ResolverTypeWrapper<SearchProfile>;
  SearchProfileInput: SearchProfileInput;
  SourceCoverageInfo: ResolverTypeWrapper<SourceCoverageInfo>;
  SourceSyncRun: ResolverTypeWrapper<SourceSyncRun>;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  User: ResolverTypeWrapper<User>;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  AuthPayload: AuthPayload;
  Boolean: Scalars['Boolean']['output'];
  Dealbreaker: Dealbreaker;
  DealbreakerInput: DealbreakerInput;
  DeleteProfileResult: DeleteProfileResult;
  FieldProvenance: FieldProvenance;
  Float: Scalars['Float']['output'];
  Health: Health;
  ID: Scalars['ID']['output'];
  IngestionSummary: IngestionSummary;
  Int: Scalars['Int']['output'];
  Listing: Listing;
  ListingAgent: ListingAgent;
  ListingImage: ListingImage;
  ListingLocation: ListingLocation;
  ListingPage: ListingPage;
  ListingSourceStatus: ListingSourceStatus;
  ListingsQueryInput: ListingsQueryInput;
  LoginInput: LoginInput;
  LogoutResult: LogoutResult;
  Mutation: Record<PropertyKey, never>;
  ParseDescriptionResult: ParseDescriptionResult;
  ParseMeta: ParseMeta;
  ProfileDraft: ProfileDraft;
  ProfileQuestion: ProfileQuestion;
  Query: Record<PropertyKey, never>;
  RegisterInput: RegisterInput;
  SearchArea: SearchArea;
  SearchAreaInput: SearchAreaInput;
  SearchProfile: SearchProfile;
  SearchProfileInput: SearchProfileInput;
  SourceCoverageInfo: SourceCoverageInfo;
  SourceSyncRun: SourceSyncRun;
  String: Scalars['String']['output'];
  User: User;
};

export type AuthPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AuthPayload'] = ResolversParentTypes['AuthPayload']> = {
  expiresAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  token?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
};

export type DealbreakerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Dealbreaker'] = ResolversParentTypes['Dealbreaker']> = {
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['DealbreakerKind'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type DeleteProfileResultResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DeleteProfileResult'] = ResolversParentTypes['DeleteProfileResult']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  ok?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type FieldProvenanceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['FieldProvenance'] = ResolversParentTypes['FieldProvenance']> = {
  field?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  note?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  sourceField?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sourceUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sourceValue?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type HealthResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Health'] = ResolversParentTypes['Health']> = {
  database?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  llm?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  time?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  version?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type IngestionSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IngestionSummary'] = ResolversParentTypes['IngestionSummary']> = {
  finishedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  runs?: Resolver<Array<ResolversTypes['SourceSyncRun']>, ParentType, ContextType>;
  startedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalNew?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalRemoved?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalUnchanged?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalUpdated?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  trigger?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ListingResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Listing'] = ResolversParentTypes['Listing']> = {
  adminFeeZar?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  advertisedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  agent?: Resolver<ResolversTypes['ListingAgent'], ParentType, ContextType>;
  amenities?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  availableFrom?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  bathrooms?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  bedrooms?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  depositZar?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  description?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstSeenAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  furnishing?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  images?: Resolver<Array<ResolversTypes['ListingImage']>, ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  lastCheckedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  lastSeenAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  location?: Resolver<ResolversTypes['ListingLocation'], ParentType, ContextType>;
  otherRecurringFeesZar?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  parkingSpaces?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  priceZar?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  propertyType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  provenance?: Resolver<Array<ResolversTypes['FieldProvenance']>, ParentType, ContextType>;
  sizeSqm?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  source?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sourceListingId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sourceUpdatedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  sourceUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  videoUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type ListingAgentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ListingAgent'] = ResolversParentTypes['ListingAgent']> = {
  agency?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  email?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  phone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  whatsapp?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type ListingImageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ListingImage'] = ResolversParentTypes['ListingImage']> = {
  alt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  url?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ListingLocationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ListingLocation'] = ResolversParentTypes['ListingLocation']> = {
  city?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  latitude?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  longitude?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  municipality?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  notes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  province?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  provinceCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  resolution?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  streetAddress?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  suburb?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type ListingPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ListingPage'] = ResolversParentTypes['ListingPage']> = {
  coverageNotes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  hasMore?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  listings?: Resolver<Array<ResolversTypes['Listing']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  sourcesIncluded?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalPages?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type ListingSourceStatusResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ListingSourceStatus'] = ResolversParentTypes['ListingSourceStatus']> = {
  activeListings?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  coverage?: Resolver<Maybe<ResolversTypes['SourceCoverageInfo']>, ParentType, ContextType>;
  displayName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  gaps?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  lastRun?: Resolver<Maybe<ResolversTypes['SourceSyncRun']>, ParentType, ContextType>;
  lastSuccessfulRun?: Resolver<Maybe<ResolversTypes['SourceSyncRun']>, ParentType, ContextType>;
  source?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LogoutResultResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LogoutResult'] = ResolversParentTypes['LogoutResult']> = {
  ok?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type MutationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  _empty?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createSearchProfile?: Resolver<ResolversTypes['SearchProfile'], ParentType, ContextType, RequireFields<MutationCreateSearchProfileArgs, 'input'>>;
  deleteSearchProfile?: Resolver<ResolversTypes['DeleteProfileResult'], ParentType, ContextType, RequireFields<MutationDeleteSearchProfileArgs, 'id'>>;
  login?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'input'>>;
  logout?: Resolver<ResolversTypes['LogoutResult'], ParentType, ContextType>;
  parseSearchDescription?: Resolver<ResolversTypes['ParseDescriptionResult'], ParentType, ContextType, RequireFields<MutationParseSearchDescriptionArgs, 'description'>>;
  refreshListings?: Resolver<ResolversTypes['IngestionSummary'], ParentType, ContextType, Partial<MutationRefreshListingsArgs>>;
  register?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, RequireFields<MutationRegisterArgs, 'input'>>;
  updateSearchProfile?: Resolver<ResolversTypes['SearchProfile'], ParentType, ContextType, RequireFields<MutationUpdateSearchProfileArgs, 'id' | 'input'>>;
};

export type ParseDescriptionResultResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ParseDescriptionResult'] = ResolversParentTypes['ParseDescriptionResult']> = {
  draft?: Resolver<ResolversTypes['ProfileDraft'], ParentType, ContextType>;
  meta?: Resolver<ResolversTypes['ParseMeta'], ParentType, ContextType>;
};

export type ParseMetaResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ParseMeta'] = ResolversParentTypes['ParseMeta']> = {
  durationMs?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  model?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  parsedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ProfileDraftResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProfileDraft'] = ResolversParentTypes['ProfileDraft']> = {
  areas?: Resolver<Array<ResolversTypes['SearchArea']>, ParentType, ContextType>;
  assumptions?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  bathroomsMax?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  bathroomsMin?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  bedroomsMax?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  bedroomsMin?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  budgetMaxZar?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  dealbreakers?: Resolver<Array<ResolversTypes['Dealbreaker']>, ParentType, ContextType>;
  missingRequiredFields?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  moveInDate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  preferredAmenities?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  propertyTypes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  questions?: Resolver<Array<ResolversTypes['ProfileQuestion']>, ParentType, ContextType>;
  requiredAmenities?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  summary?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ProfileQuestionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProfileQuestion'] = ResolversParentTypes['ProfileQuestion']> = {
  field?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  question?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type QueryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  _empty?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  health?: Resolver<ResolversTypes['Health'], ParentType, ContextType>;
  listing?: Resolver<Maybe<ResolversTypes['Listing']>, ParentType, ContextType, RequireFields<QueryListingArgs, 'id'>>;
  listingSources?: Resolver<Array<ResolversTypes['ListingSourceStatus']>, ParentType, ContextType>;
  listings?: Resolver<ResolversTypes['ListingPage'], ParentType, ContextType, Partial<QueryListingsArgs>>;
  me?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  searchProfile?: Resolver<Maybe<ResolversTypes['SearchProfile']>, ParentType, ContextType, RequireFields<QuerySearchProfileArgs, 'id'>>;
  searchProfiles?: Resolver<Array<ResolversTypes['SearchProfile']>, ParentType, ContextType>;
  sourceSyncRuns?: Resolver<Array<ResolversTypes['SourceSyncRun']>, ParentType, ContextType, Partial<QuerySourceSyncRunsArgs>>;
};

export type SearchAreaResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SearchArea'] = ResolversParentTypes['SearchArea']> = {
  city?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['AreaKind'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  latitude?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  longitude?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  municipality?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  provinceCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  radiusKm?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  suburb?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type SearchProfileResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SearchProfile'] = ResolversParentTypes['SearchProfile']> = {
  areas?: Resolver<Array<ResolversTypes['SearchArea']>, ParentType, ContextType>;
  bathroomsMax?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  bathroomsMin?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  bedroomsMax?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  bedroomsMin?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  budgetMaxZar?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  dealbreakers?: Resolver<Array<ResolversTypes['Dealbreaker']>, ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  moveInDate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  preferredAmenities?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  propertyTypes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  requiredAmenities?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type SourceCoverageInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SourceCoverageInfo'] = ResolversParentTypes['SourceCoverageInfo']> = {
  displayName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fetchedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  gaps?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  notes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  regions?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  source?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalListings?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type SourceSyncRunResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SourceSyncRun'] = ResolversParentTypes['SourceSyncRun']> = {
  coverage?: Resolver<Maybe<ResolversTypes['SourceCoverageInfo']>, ParentType, ContextType>;
  durationMs?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  errorMessage?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  finishedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  listingsFetched?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  listingsNew?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  listingsRemoved?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  listingsUnchanged?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  listingsUpdated?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pagesFetched?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  source?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  startedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  trigger?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type UserResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['User'] = ResolversParentTypes['User']> = {
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type Resolvers<ContextType = GraphQLContext> = {
  AuthPayload?: AuthPayloadResolvers<ContextType>;
  Dealbreaker?: DealbreakerResolvers<ContextType>;
  DeleteProfileResult?: DeleteProfileResultResolvers<ContextType>;
  FieldProvenance?: FieldProvenanceResolvers<ContextType>;
  Health?: HealthResolvers<ContextType>;
  IngestionSummary?: IngestionSummaryResolvers<ContextType>;
  Listing?: ListingResolvers<ContextType>;
  ListingAgent?: ListingAgentResolvers<ContextType>;
  ListingImage?: ListingImageResolvers<ContextType>;
  ListingLocation?: ListingLocationResolvers<ContextType>;
  ListingPage?: ListingPageResolvers<ContextType>;
  ListingSourceStatus?: ListingSourceStatusResolvers<ContextType>;
  LogoutResult?: LogoutResultResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  ParseDescriptionResult?: ParseDescriptionResultResolvers<ContextType>;
  ParseMeta?: ParseMetaResolvers<ContextType>;
  ProfileDraft?: ProfileDraftResolvers<ContextType>;
  ProfileQuestion?: ProfileQuestionResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  SearchArea?: SearchAreaResolvers<ContextType>;
  SearchProfile?: SearchProfileResolvers<ContextType>;
  SourceCoverageInfo?: SourceCoverageInfoResolvers<ContextType>;
  SourceSyncRun?: SourceSyncRunResolvers<ContextType>;
  User?: UserResolvers<ContextType>;
};

