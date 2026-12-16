// Preview-only state; never a real achievement or ranking submission.
export function prepareHardcorePreview(game){
  game.completedKeywords=game.keywordCounts.map((_,index)=>index);
  game.keywordCounts=game.keywordCounts.map(letters=>letters.map(()=>1));
  game.level=10;game.ideaCaught=640;game.allKeywordsScore=0;
  game.stageKeywordStartCount=100;game.keywordPool=[];game.activeKeyword=null;
  game.inventory=['red','magnet'];game.preview=true;
  return game;
}
