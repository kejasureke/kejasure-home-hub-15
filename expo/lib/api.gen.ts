// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddListingPhotoInput {
  id: string;
  base64: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
}
export interface AddListingPhotoOutput {
  photoId: string;
  count: number;
}
export function addListingPhoto(input: AddListingPhotoInput): Promise<AddListingPhotoOutput> {
  const { id, ...rest } = input;
  return api.post<AddListingPhotoOutput>(`/api/public/my-listings/${encodeURIComponent(String(id))}/photos`, rest);
}

export interface AnswerRequestInput {
  id: string;
  status: "accepted" | "declined" | "completed";
}
export interface AnswerRequestOutput {
  id: string;
  status: string;
}
export function answerRequest(input: AnswerRequestInput): Promise<AnswerRequestOutput> {
  const { id, ...rest } = input;
  return api.patch<AnswerRequestOutput>(`/api/public/requests/${encodeURIComponent(String(id))}`, rest);
}

export interface ApproveComputerLinkInput {
  id: string;
  scan: string;
}
export interface ApproveComputerLinkOutput {
  name: string;
}
export function approveComputerLink(input: ApproveComputerLinkInput): Promise<ApproveComputerLinkOutput> {
  return api.post<ApproveComputerLinkOutput>(`/api/public/linked-computers`, input);
}

export interface BlockListingOwnerInput {
  listingId: string;
}
export interface BlockListingOwnerOutput {
  blocked: true | "__unknown__";
}
export function blockListingOwner(input: BlockListingOwnerInput): Promise<BlockListingOwnerOutput> {
  return api.post<BlockListingOwnerOutput>(`/api/public/blocks`, input).then((data) => _knownEnums(data, {"props":{"blocked":{"enum":[true]}}}) as BlockListingOwnerOutput);
}

export interface CancelBookingInput {
  id: string;
}
export interface CancelBookingOutput {
  id: string;
  status: string;
}
export function cancelBooking(input: CancelBookingInput): Promise<CancelBookingOutput> {
  const { id, ...rest } = input;
  return api.patch<CancelBookingOutput>(`/api/public/bookings/${encodeURIComponent(String(id))}`, rest);
}

export interface CreateBookingInput {
  listingId: string;
  type: "viewing" | "short_stay" | "service";
  place?: string;
  checkIn: string;
  checkOut?: string;
  guests?: number;
  time?: string;
}
export interface CreateBookingOutput {
  id: string;
  status: string;
}
export function createBooking(input: CreateBookingInput): Promise<CreateBookingOutput> {
  return api.post<CreateBookingOutput>(`/api/public/bookings`, input);
}

export interface CreateListingAlertInput {
  segment: "rental" | "shortstay" | "commercial" | "corporate" | "any";
  county: string;
  estate: string;
  bedrooms: number;
  maxPrice: number;
}
export interface CreateListingAlertOutput {
  id: string;
  segment: string;
  county: string;
  estate: string;
  bedrooms: number;
  maxPrice: number;
  createdAt: string;
}
export function createListingAlert(input: CreateListingAlertInput): Promise<CreateListingAlertOutput> {
  return api.post<CreateListingAlertOutput>(`/api/public/alerts`, input);
}

export interface CreateListingReviewInput {
  listingId: string;
  rating: number;
  body: string;
}
export interface CreateListingReviewOutput {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  mine: boolean;
}
export function createListingReview(input: CreateListingReviewInput): Promise<CreateListingReviewOutput> {
  return api.post<CreateListingReviewOutput>(`/api/public/reviews`, input);
}

export interface CreateMyListingInput {
  segment: "rental" | "short_stay" | "commercial" | "corporate" | "service";
  title: string;
  description: string;
  priceKes: number;
  bedrooms: number;
  bathrooms: number;
  county: string;
  subcounty: string;
  estate: string;
  landmark: string | null;
  subcategory: string | null;
  /**
   * @maxItems 60
   */
  amenities: string[];
  furnished: boolean;
  petFriendly: boolean;
  shared: boolean;
  campus: string | null;
  lat: number | null;
  lng: number | null;
}
export interface CreateMyListingOutput {
  id: string;
}
export function createMyListing(input: CreateMyListingInput): Promise<CreateMyListingOutput> {
  return api.post<CreateMyListingOutput>(`/api/public/my-listings`, input);
}

export interface DeleteListingAlertInput {
  id: string;
}
export interface DeleteListingAlertOutput {
  deleted: true | "__unknown__";
}
export function deleteListingAlert(input: DeleteListingAlertInput): Promise<DeleteListingAlertOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteListingAlertOutput>(`/api/public/alerts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteListingAlertOutput);
}

export interface DeleteMyAccountInput {
  confirm: "DELETE";
}
export interface DeleteMyAccountOutput {
  deleted: true | "__unknown__";
}
export function deleteMyAccount(input: DeleteMyAccountInput): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/me` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface DeleteNotificationInput {
  id: string;
}
export interface DeleteNotificationOutput {
  deleted: true | "__unknown__";
}
export function deleteNotification(input: DeleteNotificationInput): Promise<DeleteNotificationOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteNotificationOutput>(`/api/public/notifications/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteNotificationOutput);
}

export interface GetAppLinksOutput {
  privacy: string;
  terms: string;
  deleteAccount: string;
  site: string;
}
export function getAppLinks(): Promise<GetAppLinksOutput> {
  return api.get<GetAppLinksOutput>(`/api/public/links`);
}

export interface GetConversationAccessInput {
  id: string;
}
export interface GetConversationAccessOutput {
  accepted: boolean;
}
export function getConversationAccess(input: GetConversationAccessInput): Promise<GetConversationAccessOutput> {
  const { id, ...rest } = input;
  return api.get<GetConversationAccessOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMyProfileOutput {
  fullName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  phoneVerified: boolean;
  idVerified: boolean;
  businessVerified: boolean;
  roles: string[];
}
export function getMyProfile(): Promise<GetMyProfileOutput> {
  return api.get<GetMyProfileOutput>(`/api/public/me`);
}

export interface GetMyVerificationOutput {
  idVerified: boolean;
  businessVerified: boolean;
  checks: {
    tier: string;
    status: string;
    reason: string | null;
    createdAt: string;
  }[];
}
export function getMyVerification(): Promise<GetMyVerificationOutput> {
  return api.get<GetMyVerificationOutput>(`/api/public/verification`);
}

export interface ListBlockedPeopleOutput {
  blocks: {
    id: string;
    blockedAt: string;
  }[];
}
export function listBlockedPeople(): Promise<ListBlockedPeopleOutput> {
  return api.get<ListBlockedPeopleOutput>(`/api/public/blocks`);
}

export interface ListConversationsOutput {
  conversations: {
    id: string;
    otherName: string;
    otherVerified: boolean;
    otherRole: string;
    listingTitle: string | null;
    lastBody: string | null;
    lastAt: string | null;
    unread: number;
  }[];
}
export function listConversations(): Promise<ListConversationsOutput> {
  return api.get<ListConversationsOutput>(`/api/public/conversations`);
}

export interface ListIncomingRequestsOutput {
  requests: {
    id: string;
    listingId: string;
    listingTitle: string;
    listingSegment: string;
    listingStatus: string;
    type: string;
    status: string;
    checkIn: string | null;
    checkOut: string | null;
    guests: number | null;
    slotAt: string | null;
    servicePlace: string | null;
    closeReason: string | null;
    createdAt: string;
    guestName: string;
  }[];
}
export function listIncomingRequests(): Promise<ListIncomingRequestsOutput> {
  return api.get<ListIncomingRequestsOutput>(`/api/public/requests`);
}

export interface ListLinkedComputersOutput {
  computers: {
    id: string;
    name: string;
    lastActiveAt: string | null;
  }[];
}
export function listLinkedComputers(): Promise<ListLinkedComputersOutput> {
  return api.get<ListLinkedComputersOutput>(`/api/public/linked-computers`);
}

export interface ListListingAlertsOutput {
  alerts: {
    id: string;
    segment: string;
    county: string;
    estate: string;
    bedrooms: number;
    maxPrice: number;
    createdAt: string;
  }[];
}
export function listListingAlerts(): Promise<ListListingAlertsOutput> {
  return api.get<ListListingAlertsOutput>(`/api/public/alerts`);
}

export interface ListListingReviewsInput {
  listingId: string;
}
export interface ListListingReviewsOutput {
  reviews: {
    id: string;
    rating: number;
    body: string;
    createdAt: string;
    mine: boolean;
  }[];
  average: number | null;
  canReview: boolean;
}
export function listListingReviews(input: ListListingReviewsInput): Promise<ListListingReviewsOutput> {
  return api.get<ListListingReviewsOutput>(`/api/public/reviews` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListLiveHomesOutput {
  homes: {
    id: string;
    title: string;
    segment: string;
    county: string;
    subcounty: string;
    estate: string;
    priceKes: number;
    priceUnit: string;
    bedrooms: number;
    bathrooms: number;
    images: string[];
    verified: boolean;
    boostKind: string | null;
    available: boolean;
    takenAt: string | null;
    amenities: string[];
    landmark: string | null;
    description: string;
    lat: number | null;
    lng: number | null;
    furnished: boolean;
    petFriendly: boolean;
    shared: boolean;
    campus: string | null;
  }[];
}
export function listLiveHomes(): Promise<ListLiveHomesOutput> {
  return api.get<ListLiveHomesOutput>(`/api/public/homes`);
}

export interface ListLiveServicesOutput {
  services: {
    id: string;
    name: string;
    category: string;
    areaServed: string;
    description: string;
    priceKes: number;
    busyNow: boolean;
    jobCapacity: number;
    verified: boolean;
    boostKind: string | null;
    subServices: string[];
    lat: number | null;
    lng: number | null;
  }[];
}
export function listLiveServices(): Promise<ListLiveServicesOutput> {
  return api.get<ListLiveServicesOutput>(`/api/public/services`);
}

export interface ListMessagesInput {
  id: string;
}
export interface ListMessagesOutput {
  messages: {
    id: string;
    body: string;
    mine: boolean;
    createdAt: string;
    flagged: boolean;
    hidden: boolean;
    read: boolean;
  }[];
}
export function listMessages(input: ListMessagesInput): Promise<ListMessagesOutput> {
  const { id, ...rest } = input;
  return api.get<ListMessagesOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/messages` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListMyBookingsOutput {
  bookings: {
    id: string;
    type: string;
    status: string;
    listingId: string;
    listingTitle: string | null;
    estate: string | null;
    county: string | null;
    image: string | null;
    checkIn: string | null;
    checkOut: string | null;
    guests: number | null;
    totalKes: number | null;
    time: string | null;
    place: string | null;
    closeReason: string | null;
    createdAt: string;
  }[];
}
export function listMyBookings(): Promise<ListMyBookingsOutput> {
  return api.get<ListMyBookingsOutput>(`/api/public/bookings`);
}

export interface ListMyDisputesOutput {
  disputes: {
    id: string;
    category: string;
    description: string | null;
    status: string;
    resolution: string | null;
    bookingType: string | null;
    listingTitle: string | null;
    estate: string | null;
    createdAt: string;
  }[];
}
export function listMyDisputes(): Promise<ListMyDisputesOutput> {
  return api.get<ListMyDisputesOutput>(`/api/public/disputes`);
}

export interface ListMyListingsOutput {
  listings: {
    segment: "rental" | "short_stay" | "commercial" | "corporate" | "service" | "__unknown__";
    title: string;
    description: string;
    priceKes: number;
    bedrooms: number;
    bathrooms: number;
    county: string;
    subcounty: string;
    estate: string;
    landmark: string | null;
    subcategory: string | null;
    /**
     * @maxItems 60
     */
    amenities: string[];
    furnished: boolean;
    petFriendly: boolean;
    shared: boolean;
    campus: string | null;
    lat: number | null;
    lng: number | null;
    id: string;
    status: string;
    takenAt: string | null;
    confirmedAt: string | null;
    busyUntil: string | null;
    jobCapacity: number;
    verified: boolean;
    views: number;
    photos: {
      id: string;
      url: string;
    }[];
  }[];
}
export function listMyListings(): Promise<ListMyListingsOutput> {
  return api.get<ListMyListingsOutput>(`/api/public/my-listings`).then((data) => _knownEnums(data, {"props":{"listings":{"items":{"props":{"segment":{"enum":["rental","short_stay","commercial","corporate","service"]}}}}}}) as ListMyListingsOutput);
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    type: string;
    title: string;
    body: string;
    createdAt: string;
    read: boolean;
    deepLink: string | null;
  }[];
  unread: number;
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
}

export interface MarkAllNotificationsReadOutput {
  unread: 0 | "__unknown__";
}
export function markAllNotificationsRead(): Promise<MarkAllNotificationsReadOutput> {
  return api.post<MarkAllNotificationsReadOutput>(`/api/public/notifications`).then((data) => _knownEnums(data, {"props":{"unread":{"enum":[0]}}}) as MarkAllNotificationsReadOutput);
}

export interface MarkConversationReadInput {
  id: string;
}
export interface MarkConversationReadOutput {
  ok: true | "__unknown__";
}
export function markConversationRead(input: MarkConversationReadInput): Promise<MarkConversationReadOutput> {
  const { id, ...rest } = input;
  return api.post<MarkConversationReadOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/read`, rest).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as MarkConversationReadOutput);
}

export interface MarkNotificationReadInput {
  id: string;
}
export interface MarkNotificationReadOutput {
  id: string;
  read: true | "__unknown__";
}
export function markNotificationRead(input: MarkNotificationReadInput): Promise<MarkNotificationReadOutput> {
  const { id, ...rest } = input;
  return api.patch<MarkNotificationReadOutput>(`/api/public/notifications/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"read":{"enum":[true]}}}) as MarkNotificationReadOutput);
}

export interface OpenDisputeInput {
  bookingId: string;
  category: string;
  description?: string;
}
export interface OpenDisputeOutput {
  id: string;
  status: string;
}
export function openDispute(input: OpenDisputeInput): Promise<OpenDisputeOutput> {
  return api.post<OpenDisputeOutput>(`/api/public/disputes`, input);
}

export interface RemoveListingPhotoInput {
  id: string;
  photoId: string;
}
export interface RemoveListingPhotoOutput {
  removed: true | "__unknown__";
}
export function removeListingPhoto(input: RemoveListingPhotoInput): Promise<RemoveListingPhotoOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveListingPhotoOutput>(`/api/public/my-listings/${encodeURIComponent(String(id))}/photos` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"removed":{"enum":[true]}}}) as RemoveListingPhotoOutput);
}

export interface RemoveMyPhotoOutput {
  removed: true | "__unknown__";
}
export function removeMyPhoto(): Promise<RemoveMyPhotoOutput> {
  return api.delete<RemoveMyPhotoOutput>(`/api/public/me/photo`).then((data) => _knownEnums(data, {"props":{"removed":{"enum":[true]}}}) as RemoveMyPhotoOutput);
}

export interface ReportListingInput {
  listingId: string;
  reason: string;
  notes?: string;
}
export interface ReportListingOutput {
  id: string;
}
export function reportListing(input: ReportListingInput): Promise<ReportListingOutput> {
  return api.post<ReportListingOutput>(`/api/public/reports`, input);
}

export interface ReportMessageInput {
  id: string;
  reason: string;
}
export interface ReportMessageOutput {
  ok: true | "__unknown__";
}
export function reportMessage(input: ReportMessageInput): Promise<ReportMessageOutput> {
  const { id, ...rest } = input;
  return api.post<ReportMessageOutput>(`/api/public/messages/${encodeURIComponent(String(id))}/report`, rest).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as ReportMessageOutput);
}

export interface RequestLoginCodeInput {
  phone: string;
}
export interface RequestLoginCodeOutput {
  cooldownSeconds: number;
}
export function requestLoginCode(input: RequestLoginCodeInput): Promise<RequestLoginCodeOutput> {
  return api.post<RequestLoginCodeOutput>(`/api/public/login-code`, input);
}

export interface RescheduleBookingInput {
  id: string;
  checkIn: string;
  checkOut?: string;
  time?: string;
}
export interface RescheduleBookingOutput {
  id: string;
  checkIn: string | null;
  checkOut: string | null;
  totalKes: number | null;
  time: string | null;
}
export function rescheduleBooking(input: RescheduleBookingInput): Promise<RescheduleBookingOutput> {
  const { id, ...rest } = input;
  return api.put<RescheduleBookingOutput>(`/api/public/bookings/${encodeURIComponent(String(id))}`, rest);
}

export interface RevealConversationPhoneInput {
  id: string;
}
export interface RevealConversationPhoneOutput {
  phone: string | null;
}
export function revealConversationPhone(input: RevealConversationPhoneInput): Promise<RevealConversationPhoneOutput> {
  const { id, ...rest } = input;
  return api.post<RevealConversationPhoneOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/phone`, rest);
}

export interface ScamCheckInput {
  phone?: string;
  listingId?: string;
}
export interface ScamCheckOutput {
  reports: number;
  topReason: string | null;
  removed: boolean;
}
export function scamCheck(input: ScamCheckInput = {}): Promise<ScamCheckOutput> {
  return api.get<ScamCheckOutput>(`/api/public/scam-check` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SendMessageInput {
  id: string;
  body: string;
}
export interface SendMessageOutput {
  id: string;
  body: string;
  mine: boolean;
  createdAt: string;
  flagged: boolean;
  hidden: boolean;
  read: boolean;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  const { id, ...rest } = input;
  return api.post<SendMessageOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/messages`, rest);
}

export interface SetMyPhotoInput {
  base64: string;
  contentType: "image/jpeg";
}
export interface SetMyPhotoOutput {
  avatarUrl: string | null;
}
export function setMyPhoto(input: SetMyPhotoInput): Promise<SetMyPhotoOutput> {
  return api.put<SetMyPhotoOutput>(`/api/public/me/photo`, input);
}

export interface SubmitVerificationInput {
  kind: "id" | "business";
  document: "national_id" | "passport" | "business_cert" | "cr12";
  idNumber?: string;
  firstName: string;
  lastName: string;
  selfie: string;
  front: string;
  back?: string;
}
export interface SubmitVerificationOutput {
  status: string;
}
export function submitVerification(input: SubmitVerificationInput): Promise<SubmitVerificationOutput> {
  return api.post<SubmitVerificationOutput>(`/api/public/verification`, input);
}

export interface UnblockPersonInput {
  id: string;
}
export interface UnblockPersonOutput {
  unblocked: true | "__unknown__";
}
export function unblockPerson(input: UnblockPersonInput): Promise<UnblockPersonOutput> {
  const { id, ...rest } = input;
  return api.delete<UnblockPersonOutput>(`/api/public/blocks/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"unblocked":{"enum":[true]}}}) as UnblockPersonOutput);
}

export interface UnlinkComputerInput {
  id: string;
}
export interface UnlinkComputerOutput {
  unlinked: true | "__unknown__";
}
export function unlinkComputer(input: UnlinkComputerInput): Promise<UnlinkComputerOutput> {
  const { id, ...rest } = input;
  return api.delete<UnlinkComputerOutput>(`/api/public/linked-computers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"unlinked":{"enum":[true]}}}) as UnlinkComputerOutput);
}

export interface UpdateMyListingInput {
  segment?: "rental" | "short_stay" | "commercial" | "corporate" | "service";
  title?: string;
  description?: string;
  priceKes?: number;
  bedrooms?: number;
  bathrooms?: number;
  county?: string;
  subcounty?: string;
  estate?: string;
  landmark?: string | null;
  subcategory?: string | null;
  /**
   * @maxItems 60
   */
  amenities?: string[];
  furnished?: boolean;
  petFriendly?: boolean;
  shared?: boolean;
  campus?: string | null;
  lat?: number | null;
  lng?: number | null;
  id: string;
  status?: "active" | "rented" | "archived";
  confirmAvailable?: boolean;
  busyUntil?: string | null;
  jobCapacity?: number;
}
export interface UpdateMyListingOutput {
  id: string;
  status: string;
}
export function updateMyListing(input: UpdateMyListingInput): Promise<UpdateMyListingOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateMyListingOutput>(`/api/public/my-listings/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateMyNameInput {
  fullName: string;
}
export interface UpdateMyNameOutput {
  fullName: string;
}
export function updateMyName(input: UpdateMyNameInput): Promise<UpdateMyNameOutput> {
  return api.patch<UpdateMyNameOutput>(`/api/public/me`, input);
}

export interface VerifyLoginCodeInput {
  phone: string;
  code: string;
}
export interface VerifyLoginCodeOutput {
  accessToken: string;
  refreshToken: string;
}
export function verifyLoginCode(input: VerifyLoginCodeInput): Promise<VerifyLoginCodeOutput> {
  return api.post<VerifyLoginCodeOutput>(`/api/public/login`, input);
}
