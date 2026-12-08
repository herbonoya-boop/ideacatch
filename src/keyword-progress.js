import {KEYWORD_GLYPHS} from './keywords.js';
export function keywordProgress(game){
  const incomplete=index=>Number.isInteger(index) && !game.completedKeywords.includes(index);
  let index=incomplete(game.activeKeyword)?game.activeKeyword:game.keywordPool.find(incomplete);
  if(index===undefined || index===null)return null;
  const counts=game.keywordCounts[index];
  const collected=counts.filter(count=>count>0).length,total=KEYWORD_GLYPHS[index].length;
  return {index,collected,total,percent:Math.round(collected/total*100)};
}
