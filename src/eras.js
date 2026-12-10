export function eraForLevel(level=0){
  const year=2026+Math.max(0,level);
  return {year,sunset:year>=2027 && year<2030,spotlights:year>=2030,
    stars:year>=2032,drones:year>2032,lasers:year>2032,
    bpm:Math.min(174,108+level*7)};
}
