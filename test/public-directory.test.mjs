import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceBackedBusinesses, photonShopElements} from '../integrations/public-directory.mjs';
const real={source:'OpenStreetMap',osmUrl:'https://www.openstreetmap.org/node/123',lat:33.2,lon:-97.1,retailer:'Example shop',address:'Denton, TX'};
test('public results require source records and valid coordinates, never demo or manual leads',()=>{
 const impostors=[{...real,source:'Demo directory fallback'},{...real,source:'Manual lead'},{...real,osmUrl:'https://example.com/node/123'},{...real,osmUrl:''},{...real,lat:null},{...real,lat:NaN},{...real,lon:181},{...real,osmUrl:'javascript:alert(1)'}];
 assert.deepEqual(sourceBackedBusinesses([real,...impostors]),[real]);assert.deepEqual(sourceBackedBusinesses([real],'no match'),[]);assert.deepEqual(sourceBackedBusinesses([real],'Denton'),[real]);
});

test('place-search fallback accepts only actual US shops with an OSM identity and point coordinates', () => {
  const record = { properties:{name:'Public shop', osm_type:'N', osm_id:123, osm_key:'shop', osm_value:'books', countrycode:'US', city:'Denton'}, geometry:{type:'Point',coordinates:[-97.1,33.2]} };
  assert.equal(photonShopElements([record])[0].tags.name, 'Public shop');
  for (const patch of [{countrycode:'DE'},{osm_key:'highway'},{osm_id:'invented'},{name:''}]) {
    assert.deepEqual(photonShopElements([{...record,properties:{...record.properties,...patch}}]), []);
  }
  assert.deepEqual(photonShopElements([{...record,geometry:{type:'Point',coordinates:[null,null]}}]), []);
});
