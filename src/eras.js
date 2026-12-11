export function eraForLevel(level=0){
  const year=2026+Math.max(0,level);
  return {year,sunset:year>=2027 && year<2030,spotlights:year>=2030,
    stars:year>=2032,drones:year>2032,lasers:year>2032,
    weather:year===2027?'snow':[2026,2028,2029].includes(year)?'pollen':'none',
    bpm:Math.min(174,108+level*7)};
}
export function backgroundForLevel(level=0){
  const year=eraForLevel(level).year;
  return year<=2026?'stage':year>2032?'year2035':`year${year}`;
}
