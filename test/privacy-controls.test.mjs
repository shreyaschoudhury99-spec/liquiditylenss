import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDemoRequest,minimizePlanningRow,transactionalEmail} from '../integrations/privacy-controls.mjs';
test('demo requests require scoped contact consent and only essential fields',()=>{
 assert.equal(validateDemoRequest({email:'a@example.com',goal:'Inventory demo',contactConsent:true}).data.company,'');
 assert.equal(validateDemoRequest({email:'a@example.com',goal:'Demo'}).code,'CONTACT_CONSENT_REQUIRED');
 assert.equal(validateDemoRequest({email:'bad',goal:'Demo',contactConsent:true}).code,'INVALID_EMAIL');
 assert.equal(validateDemoRequest({email:'a@example.com',goal:'x'.repeat(2001),contactConsent:true}).code,'INVALID_GOAL');
});
test('planning previews discard unrelated customer and credential columns',()=>{
 assert.deepEqual(minimizePlanningRow({sku:'A',quantity:2,date:'2026-12-24',customer_email:'private@example.com',customer_name:'Private',token:'secret',nested:{email:'private'}}),{sku:'A',date:'2026-12-24',quantity:2});
 assert.deepEqual(minimizePlanningRow(null),{});
});
test('transactional mail disables open and click tracking',()=>{
 const message=transactionalEmail({to:'a@example.com',subject:'Code',trackingSettings:{openTracking:{enable:true}}});
 assert.equal(message.trackingSettings.openTracking.enable,false);
 assert.equal(message.trackingSettings.clickTracking.enable,false);
 assert.equal(message.trackingSettings.clickTracking.enableText,false);
});
