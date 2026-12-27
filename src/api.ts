import type { ApiResult, Category, ChatMessage, Listing, ListingDraft, ServiceRequest, Session, VendorSession, VendorCredentials, VendorRegistration } from './models';
const api = 'http://127.0.0.1:4100/api';
async function call<T>(route: string, token?: string, body?: object): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const ctl = new AbortController();
  const timeout = setTimeout(() => ctl.abort(), 12000);
  try {
    const response = await fetch(api + route, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal });
    const data = await response.json() as ApiResult<T>;
    if ('error' in data) throw new Error(data.error);
    if (!response.ok || !('data' in data)) throw new Error('The local API returned an unexpected response.');
    return data.data;
  } catch (error: unknown) {
    if (error instanceof TypeError || (error instanceof Error && error.name === 'AbortError')) {
      throw new Error('Could not reach the local Vellure API on port 4100.');
    }
    throw error;
  } finally { clearTimeout(timeout); }
}
export function photoUri(relative: string): string {
  return relative.startsWith('/api/photos/') ? 'http://127.0.0.1:4100' + relative : '';
}
const path = (id: string) => '/requests/' + encodeURIComponent(id);
export const vendorApi = {
  demo: () => call<Session>('/session', undefined, {role: 'vendor'}),
  register: (body: VendorRegistration) => call<VendorSession>('/vendor/register', undefined, body),
  login: (body: VendorCredentials) => call<VendorSession>('/vendor/login', undefined, body),
  categories: () => call<Category[]>('/categories'),
  listings: (token: string) => call<Listing[]>('/vendor/listings', token),
  library: (token: string) => call<string[]>('/vendor/photo-library', token),
  photo: (token: string, dataUrl: string) => call<{url: string}>('/vendor/photos', token, {dataUrl}),
  submit: (token: string, body: ListingDraft) => call<Listing>('/vendor/listings', token, body),
  requests: (token: string) => call<ServiceRequest[]>('/requests', token),
  decide: (token: string, id: string, decision: 'accepted' | 'declined') => call<ServiceRequest>(path(id) + '/decision', token, {decision}),
  messages: (token: string, id: string) => call<ChatMessage[]>(path(id) + '/chat', token),
  chat: (token: string, id: string, text: string) => call<ChatMessage>(path(id) + '/chat', token, {text}),
  offer: (token: string, id: string, pricePaise: number) => call<ServiceRequest>(path(id) + '/offer', token, {pricePaise}),
};
