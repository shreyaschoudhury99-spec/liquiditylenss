import test from 'node:test';
import assert from 'node:assert/strict';
import {validWebsiteDesign,websiteContentUpdates} from '../integrations/website-design.mjs';
const routes=['/','/pricing'];
const designKey='/::design::marketing-main:0.0.1';
test('accepts bounded appearance and paired text updates',()=>{
 const updates=[{key:designKey,value:{textScale:125,width:80,align:'center',weight:'500',color:'accent'}},{key:'/::marketing-main:0.0::Heading',value:'Heading'}];
 assert.deepEqual(websiteContentUpdates({updates},routes),updates);
});
test('rejects executable, network and unbounded CSS',()=>{
 for(const value of [{background:'url(https://example.com)'},{position:'fixed'},{textScale:10000},{width:-1},{imageHeight:900},{color:'#fff'},{weight:'900'},{align:'url(x)'},{textScale:'125'},{textScale:NaN},[]])assert.equal(validWebsiteDesign(value),false);
});
test('rejects unknown routes, malformed targets, duplicate keys and object text',()=>{
 for(const body of [
  {key:'/dashboard::design::marketing-main:0',value:{}},
  {key:'/::design::body',value:{width:80}},
  {key:'/::marketing-main:0::Heading',value:{textScale:120}},
  {updates:[{key:designKey,value:{}},{key:designKey,value:null}]},
  {updates:[]}, {updates:[1,2,3]},
 ])assert.equal(websiteContentUpdates(body,routes),null);
});
test('preserves legacy text updates and supports atomic resets',()=>{
 assert.deepEqual(websiteContentUpdates({key:'/::marketing-main:0::Old',value:'New'},routes),[{key:'/::marketing-main:0::Old',value:'New'}]);
 assert.deepEqual(websiteContentUpdates({updates:[{key:designKey,value:null},{key:'/::marketing-main:0::Old',value:null}]},routes),[{key:designKey,value:null},{key:'/::marketing-main:0::Old',value:null}]);
});
