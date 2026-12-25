export const CONTACT_NOTICE_VERSION = 'contact-v1';
export function validateDemoRequest(body = {}) {
  const data = {email:String(body.email || '').trim().toLowerCase(),company:String(body.company || '').trim(),stores:String(body.stores || '').trim(),goal:String(body.goal || '').trim()};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 254) return {error:'Enter a valid work email.',code:'INVALID_EMAIL'};
  if (!data.goal || data.goal.length > 2000) return {error:'Describe your request in 1 to 2,000 characters.',code:'INVALID_GOAL'};
  if (data.company.length > 200 || data.stores.length > 100) return {error:'Shorten the company name or store range.',code:'INVALID_DEMO_DETAILS'};
  if (body.contactConsent !== true && body.contactConsent !== 'on') return {error:'Confirm that we may reply about this demo request.',code:'CONTACT_CONSENT_REQUIRED'};
  return {data};
}
const fields = ['sku','product','product_name','name','title','category','date','sale_date','quantity','units_sold','location','location_id','on_hand','current_quantity','available','unit_cost','unit_price','price','cost','revenue','gross_revenue','lead_time_days'];
export function minimizePlanningRow(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return {};
  return Object.fromEntries(fields.filter(key => Object.hasOwn(row,key) && ['string','number','boolean'].includes(typeof row[key])).map(key=>[key,typeof row[key]==='string'?row[key].slice(0,500):row[key]]));
}
export function transactionalEmail(payload) {
  return {...payload,trackingSettings:{clickTracking:{enable:false,enableText:false},openTracking:{enable:false},subscriptionTracking:{enable:false}}};
}
