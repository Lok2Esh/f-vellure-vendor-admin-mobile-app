import type { Category, Listing, ServiceRequest, ServiceType, WeddingFunctionId } from '../../vellure-backend/local-pilot/models';
export type { Category, Listing, ListingDraft, ServiceRequest, Session, ChatMessage, ApiResult, VendorSession, VendorCredentials, VendorRegistration, ServiceType, WeddingFunctionId } from '../../vellure-backend/local-pilot/models';
export type Section = 'listings' | 'inbox';
export interface ListingForm { title: string; description: string; city: string; categoryId: string; price: string; photos: string[]; serviceType:ServiceType|'';functionIds:WeddingFunctionId[] }
export type Status = Listing['status'] | ServiceRequest['status'];
export interface ChoiceOption { id: string; label: string; detail?: string }
export const emptyListing = (): ListingForm => ({ title: '', description: '', city: '', categoryId: '', price: '', photos: [], serviceType:'',functionIds:[] });
export const serviceLabels: Record<ServiceType,string> = {venue:'Venue',catering:'Catering',decor:'Decor',photography:'Photography',transport:'Transport',mehndi:'Mehndi artist',music:'Music'};
export const functionLabels: Record<WeddingFunctionId,string> = {mehndi:'Mehndi','ladies-sangeet':'Ladies Sangeet',wedding:'Wedding Ceremony',reception:'Reception',engagement:'Engagement'};
export const serviceOptions = Object.keys(serviceLabels).filter((id):id is ServiceType=>Object.prototype.hasOwnProperty.call(serviceLabels,id)).map(id=>({id,label:serviceLabels[id]}));
export const functionOptions = Object.keys(functionLabels).filter((id):id is WeddingFunctionId=>Object.prototype.hasOwnProperty.call(functionLabels,id)).map(id=>({id,label:functionLabels[id]}));
const titles: Record<Status, string> = {pending: 'Pending', approved: 'Live', rejected: 'Rejected', accepted: 'Accepted', declined: 'Declined', booked: 'Booked'};
export const labelStatus = (status: Status): string => titles[status];
export function categoryPath(category: Category, categories: Category[]): string {
  const parent = categories.find((entry) => entry.id === category.parentId);
  return parent ? categoryPath(parent, categories) + ' / ' + category.name : category.name;
}
export function formatPrice(paise: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(paise / 100);
}
export function parsePrice(value: string): number | null {
  const clean = value.trim().replaceAll(',', '');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(clean)) return null;
  const [rupee, fraction=''] = clean.split('.');
  const price = Number(rupee) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(price) && price > 0 ? price : null;
}
export const describeError = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';
export function dateLabel(value: string): string {
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat('en-IN',{dateStyle:'medium'}).format(date);
}
