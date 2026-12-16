import test from 'node:test';
import assert from 'node:assert/strict';
import {KEYWORDS} from '../src/keywords.js';
import {COMPANY_CLUSTERS,companyForKeyword,representativeIndices,REPRESENTATIVE_KEYWORD_INDICES} from '../src/company-clusters.js';
test('twelve company groups including AbTis cover all 100 keywords exactly once without changing keyword IDs',()=>{
  assert.equal(COMPANY_CLUSTERS.length,12);
  assert.equal(companyForKeyword(KEYWORDS.indexOf('ADC 위치특이적 접합기술')).id,'abtis');
  const indices=COMPANY_CLUSTERS.flatMap(company=>company.indices);
  assert.equal(indices.length,100);assert.equal(new Set(indices).size,100);
  assert.deepEqual([...indices].sort((a,b)=>a-b),KEYWORDS.map((_,index)=>index));
  for(const index of indices)assert.ok(companyForKeyword(index).indices.includes(index));
});
test('representative ideas belong to their company including the existing AbTis keyword',()=>{
  assert.equal(REPRESENTATIVE_KEYWORD_INDICES.length,23);assert.equal(new Set(REPRESENTATIVE_KEYWORD_INDICES).size,23);
  for(const company of COMPANY_CLUSTERS){
    assert.equal(representativeIndices(company).length,Math.min(2,company.indices.length));
    for(const index of representativeIndices(company))assert.ok(company.indices.includes(index));
  }
});
test('representative ideas match the supplied company business areas',()=>{
  for(const [keyword,company] of [['올리고 CDMO','에스티팜'],['기능성 더마코스메틱','동아제약'],['MASH 치료제','동아에스티'],['초저온 바이오 콜드체인','용마로지스'],['로봇 쇼트블라스트','한국신동공업']])assert.equal(companyForKeyword(KEYWORDS.indexOf(keyword)).name,company);
});
