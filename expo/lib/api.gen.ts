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

export interface DeleteMyAccountInput {
  confirm: "DELETE";
}
export interface DeleteMyAccountOutput {
  deleted: true | "__unknown__";
}
export function deleteMyAccount(input: DeleteMyAccountInput): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/me` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface GetAppLinksOutput {
  privacy: string;
  terms: string;
  deleteAccount: string;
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
  phoneVerified: boolean;
  idVerified: boolean;
  businessVerified: boolean;
  roles: string[];
}
export function getMyProfile(): Promise<GetMyProfileOutput> {
  return api.get<GetMyProfileOutput>(`/api/public/me`);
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
