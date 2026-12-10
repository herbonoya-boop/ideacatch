import test from 'node:test';
import assert from 'node:assert/strict';
import {KEYWORDS} from '../src/keywords.js';
import {IDEA_COPY,IDEA_DESCRIPTIONS} from '../src/idea-descriptions.js';

test('all 100 original keyword IDs resolve to a unique short business explanation',()=>{
  assert.deepEqual(Object.keys(IDEA_COPY).sort(),[...KEYWORDS].sort());
  assert.equal(IDEA_DESCRIPTIONS.length,100);assert.equal(new Set(IDEA_DESCRIPTIONS).size,100);
  for(let index=0;index<100;index++){
    const description=IDEA_DESCRIPTIONS[index];
    assert.equal(description,IDEA_COPY[KEYWORDS[index]]);
    assert.ok(description.length>=15 && description.length<=85,KEYWORDS[index]);
    assert.ok(!description.includes('undefined'));assert.ok(!description.includes('\n'));
  }
});
