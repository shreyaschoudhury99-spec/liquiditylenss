// Results must have an actual OSM source record and usable geographic coordinates.
export function sourceBackedBusinesses(rows, query = '') {
  const needle = String(query).trim().toLowerCase();
  return (Array.isArray(rows)?rows:[]).filter(row=>{
    if (!/^OpenStreetMap(?: Search)?$/.test(String(row.source||''))) return false;
    let source;try{source=new URL(row.osmUrl);}catch{return false;}
    if(source.protocol!=='https:'||source.hostname!=='www.openstreetmap.org'||!/^\/(node|way|relation)\/\d+$/.test(source.pathname))return false;
    if(row.lat==null||row.lon==null||String(row.lat).trim()===''||String(row.lon).trim()===''||!Number.isFinite(Number(row.lat))||!Number.isFinite(Number(row.lon))||Math.abs(Number(row.lat))>90||Math.abs(Number(row.lon))>180)return false;
    return !needle||`${row.retailer||''} ${row.address||''} ${row.brand||''}`.toLowerCase().includes(needle);
  });
}

export function photonShopElements(features) {
  return (Array.isArray(features) ? features : []).flatMap(feature => {
    const p = feature.properties || {};
    const type = { N:'node', W:'way', R:'relation' }[p.osm_type];
    const coordinates = feature.geometry?.coordinates;
    if (p.osm_key !== 'shop' || String(p.countrycode).toUpperCase() !== 'US' || !String(p.name || '').trim() || !type || !/^\d+$/.test(String(p.osm_id))) return [];
    if (feature.geometry?.type !== 'Point' || !Array.isArray(coordinates) || coordinates.length < 2 || !coordinates.slice(0,2).every(Number.isFinite) || Math.abs(coordinates[0]) > 180 || Math.abs(coordinates[1]) > 90) return [];
    return [{ type, id:p.osm_id, lat:coordinates[1], lon:coordinates[0], tags:{
      name:p.name, shop:p.osm_value, 'addr:housenumber':p.housenumber,
      'addr:street':p.street, 'addr:city':p.city, 'addr:state':p.state, 'addr:postcode':p.postcode,
    } }];
  });
}
