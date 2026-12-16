// Editorial grouping inferred from the business areas supplied by the user.
// This is an idea map, not a claim about approved company strategies.
export const COMPANY_CLUSTERS=[
  {id:'pharma',name:'동아제약',theme:'생활건강 · 더마 · 맞춤 영양',color:'#f0abc6',numbers:[8,18,28,38,48,58,68,78,89,97]},
  {id:'st',name:'동아에스티',theme:'혁신신약 · ADC · 대사질환',color:'#aebcf0',numbers:[7,9,19,29,49,59,65,74,83,88,93,99]},
  {id:'stpharm',name:'에스티팜',theme:'올리고 · RNA · 차세대 CDMO',color:'#bdacec',numbers:[1,10,20,30,40,50,60,70,80,84,90,100]},
  {id:'btgen',name:'비티젠',theme:'바이오 CDMO · 항체 · 바이오시밀러',color:'#a2d8d0',numbers:[17,27,37,47,55,66,69,79,98]},
  {id:'otsuka',name:'동아오츠카',theme:'기능성 음료 · 수분 · 스포츠',color:'#8dcef0',numbers:[2,15,25,35,44,53,64,77,87,92]},
  {id:'ecopack',name:'동아에코팩',theme:'친환경 용기 · 차세대 패키징',color:'#b8d794',numbers:[11,21,32,42,56,67,81,94]},
  {id:'logis',name:'용마로지스',theme:'바이오 콜드체인 · 스마트 물류',color:'#eac995',numbers:[16,26,36,46,57,71,82,96]},
  {id:'chammed',name:'동아참메드',theme:'진단 · 의료기기 · 감염관리',color:'#a0d8e2',numbers:[14,24,34,43,54,63,76,86]},
  {id:'dai',name:'디에이아이(DAI)',theme:'AI · GxP · 제약 디지털 전환',color:'#c2b7f4',numbers:[4,5,13,33,51,62,75,95]},
  {id:'aven',name:'아벤종합건설',theme:'바이오 플랜트 · 첨단 시설',color:'#e7b7a2',numbers:[6,23,41,52,73,91]},
  {id:'shindong',name:'한국신동공업',theme:'주조 · 표면처리 · 산업설비',color:'#b9c8d4',numbers:[3,12,22,31,45,61,72,85]},
  {id:'abtis',name:'앱티스',theme:'ADC 링커 · 위치특이적 접합',color:'#f0b27f',numbers:[39]},
].map(company=>({...company,indices:company.numbers.map(number=>number-1)}));
export function companyForKeyword(index){return COMPANY_CLUSTERS.find(company=>company.indices.includes(index));}
const featured={pharma:[48,78],st:[93,99],stpharm:[60,100],btgen:[69,98],otsuka:[87,77],ecopack:[67,94],logis:[96,82],chammed:[76,86],dai:[95,75],aven:[91,41],shindong:[85,61],abtis:[39]};
export const REPRESENTATIVE_KEYWORD_INDICES=COMPANY_CLUSTERS.flatMap(company=>featured[company.id].map(number=>number-1));
export function representativeIndices(company){return featured[company.id].map(number=>number-1);}
