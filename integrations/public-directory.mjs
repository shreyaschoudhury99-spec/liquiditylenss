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
