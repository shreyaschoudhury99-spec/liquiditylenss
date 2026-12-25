import test from 'node:test';
import assert from 'node:assert/strict';
import { integrationReturnDestination } from '../integrations/app-routing.mjs';

const migration = {
  appOrigin: 'https://liquiditylink-app.onrender.com',
  callbackOrigin: 'https://legacy.example',
  hasSession: false,
};

test('legacy provider returns preserve query data at the fixed new app origin', () => {
  for (const provider of ['shopify', 'clover', 'social/instagram']) {
    const requestUrl = `/api/integrations/${provider}/callback?code=example&state=example&shop=store.myshopify.com`;
    assert.equal(integrationReturnDestination({ ...migration, requestUrl }),
      `https://liquiditylink-app.onrender.com/api/integrations/${provider}/callback/complete?code=example&state=example&shop=store.myshopify.com`);
  }
});

test('returns already carrying the signed session remain on the existing handler', () => {
  assert.equal(integrationReturnDestination({ ...migration, hasSession: true,
    requestUrl: '/api/integrations/shopify/callback?code=example' }), null);
});

test('completion paths cannot redirect again, and unrelated paths are ignored', () => {
  for (const requestUrl of ['/api/integrations/shopify/callback/complete', '/login', '/api/auth/oauth/google/callback']) {
    assert.equal(integrationReturnDestination({ ...migration, requestUrl }), null);
  }
  assert.equal(integrationReturnDestination({ ...migration, callbackOrigin: migration.appOrigin,
    requestUrl: '/api/integrations/shopify/callback' }), null);
});
