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

export const INQUIRY_OPTIONS = {
  topic: ['demo','pricing','integration','other'],
  platform: ['shopify','clover','csv','other'],
  priority: ['stockouts','excess','forecasting','unsure'],
};
export function validateGuidedInquiry(body = {}) {
  for (const [key, values] of Object.entries(INQUIRY_OPTIONS)) {
    if (!values.includes(body[key])) return {error:'Choose an answer for each of the three questions.',code:'INQUIRY_ANSWER_REQUIRED'};
  }
  const contactMethod = body.contactMethod;
  const contactValue = String(body.contactValue || '').trim();
  if (!['email','phone'].includes(contactMethod)) return {error:'Choose email or phone for your reply.',code:'CONTACT_METHOD_REQUIRED'};
  if (contactMethod === 'email' && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue) || contactValue.length > 254)) return {error:'Enter a valid email address.',code:'INVALID_EMAIL'};
  const digits = contactValue.replace(/\D/g,'');
  if (contactMethod === 'phone' && (!/^\+?[\d\s().-]+$/.test(contactValue) || contactValue.length>32 || !/^[2-9]\d{2}[2-9]\d{6}$/.test(digits.length===11&&digits.startsWith('1')?digits.slice(1):digits))) return {error:'Enter a U.S. phone number with 10 digits, or +1 followed by 10 digits.',code:'INVALID_PHONE'};
  if (body.contactConsent !== true && body.contactConsent !== 'on') return {error:'Confirm that we may reply about your request.',code:'CONTACT_CONSENT_REQUIRED'};
  const labels = {demo:'Book a demo',pricing:'Pricing and subscriptions',integration:'Store connection help',other:'Another question',shopify:'Shopify',clover:'Clover',csv:'CSV / spreadsheet',stockouts:'Prevent stockouts',excess:'Reduce excess stock',forecasting:'Understand demand',unsure:'Not sure yet'};
  const answers = Object.fromEntries(Object.keys(INQUIRY_OPTIONS).map(key=>[key,body[key]]));
  return {data:{email:contactMethod==='email'?contactValue.toLowerCase():'',company:'',stores:'',goal:`Topic: ${labels[body.topic]}. Platform: ${labels[body.platform] || 'Other / not connected'}. Priority: ${labels[body.priority]}.`,contactMethod,contactValue:contactMethod==='email'?contactValue.toLowerCase():contactValue,answers}};
}
