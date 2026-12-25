import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceBackedBusinesses} from '../integrations/public-directory.mjs';
const real={source:'OpenStreetMap',osmUrl:'https://www.openstreetmap.org/node/123',lat:33.2,lon:-97.1,retailer:'Example shop',address:'Denton, TX'};
test('public results require source records and valid coordinates, never demo or manual leads',()=>{
 const impostors=[{...real,source:'Demo directory fallback'},{...real,source:'Manual lead'},{...real,osmUrl:'https://example.com/node/123'},{...real,osmUrl:''},{...real,lat:null},{...real,lat:NaN},{...real,lon:181},{...real,osmUrl:'javascript:alert(1)'}];
 assert.deepEqual(sourceBackedBusinesses([real,...impostors]),[real]);assert.deepEqual(sourceBackedBusinesses([real],'no match'),[]);assert.deepEqual(sourceBackedBusinesses([real],'Denton'),[real]);
});
