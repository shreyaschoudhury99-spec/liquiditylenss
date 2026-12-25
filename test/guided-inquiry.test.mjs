import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {validateDemoRequest,validateGuidedInquiry,CONTACT_NOTICE_VERSION,transactionalEmail} from '../integrations/privacy-controls.mjs';
const valid={inquiryVersion:'guided-v1',topic:'pricing',platform:'shopify',priority:'stockouts',contactMethod:'email',contactValue:'  demo@example.invalid ',contactConsent:true};
test('three guided answers and chosen reply channel are validated and minimized',()=>{
 const result=validateGuidedInquiry({...valid,extra:'discard me'});assert.equal(result.data.email,'demo@example.invalid');assert.equal(result.data.extra,undefined);assert.deepEqual(result.data.answers,{topic:'pricing',platform:'shopify',priority:'stockouts'});
 for(const change of [{topic:'forged'},{platform:''},{priority:'anything'},{contactMethod:'sms'},{contactValue:'not-email'},{contactConsent:false}])assert.ok(validateGuidedInquiry({...valid,...change}).error);
 const phone=validateGuidedInquiry({...valid,contactMethod:'phone',contactValue:'+1 (202) 555-0123'});assert.equal(phone.data.email,'');assert.equal(phone.data.contactValue,'+1 (202) 555-0123');
 for(const contactValue of ['1111111111','+44 20 1234 5678','2025550123<script>','123','0000000000'])assert.ok(validateGuidedInquiry({...valid,contactMethod:'phone',contactValue}).error);
});
test('phone enquiry persists contact channel, all choices and scoped consent without sending test mail',async()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');const start=server.indexOf('app.post("/api/demo-request"');const end=server.indexOf('// Public copy',start);let handler;const calls=[];
 const context={app:{post(_path,_limit,fn){handler=fn;}},demoLimiter:{},asyncRoute:fn=>fn,validateDemoRequest,validateGuidedInquiry,CONTACT_NOTICE_VERSION,transactionalEmail,process:{env:{}},console:{warn(){}},Date,JSON,demoRequestInbox:'owner@example.invalid',pool:{async query(sql,args){calls.push({sql,args});return {rows:[{id:'local-test'}]};}},error(res,status,error,code){res.statusCode=status;res.body={error,code};return res;},sendTransactionalMail(){throw new Error('No mail should send in this test.');}};
 vm.runInNewContext(server.slice(start,end),context);const res={json(body){this.body=body;return this;}};
 await handler({body:{...valid,contactMethod:'phone',contactValue:'2025550123'}},res);
 const insert=calls.find(call=>call.sql.includes('INSERT INTO demo_requests'));
 assert.equal(insert.args[0],'');assert.equal(insert.args[6],'phone');assert.equal(insert.args[7],'2025550123');assert.deepEqual(JSON.parse(insert.args[8]),{topic:'pricing',platform:'shopify',priority:'stockouts'});assert.equal(insert.args[5],'guided-v1');assert.equal(res.body.ok,true);
 const before=calls.length;await handler({body:{...valid,contactConsent:false}},res);assert.equal(calls.length,before);assert.equal(res.statusCode,400);
});
