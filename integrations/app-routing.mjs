// Route an existing provider callback to the app's new host without changing
// its registered redirect URI, session cookie, or callback validation.
export function integrationReturnDestination({ requestUrl, appOrigin, callbackOrigin, hasSession }) {
  const app = new URL(appOrigin);
  if (app.origin === new URL(callbackOrigin).origin || hasSession) return null;
  const request = new URL(requestUrl, app);
  if (!/^\/api\/integrations\/(?:shopify|clover|social\/[a-z]+)\/callback$/.test(request.pathname)) return null;
  return `${app.origin}${request.pathname}/complete${request.search}`;
}
