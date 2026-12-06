import assert from 'node:assert/strict';
import {predictProteinFlexibility} from '../src/flexibility.mjs';
import labels from '../src/flexibility-data.mjs';

const cases={CA1:{heldOut:'1AZM',n:258,mae:0.5121,r:0.712},CA2:{heldOut:'3HS4',n:257,mae:0.4123,r:0.7907}};
for(const [target,expected] of Object.entries(cases)){
  const r=predictProteinFlexibility({target,mode:'consensus'});
  const single=predictProteinFlexibility({target,mode:'single'});
  assert.notDeepEqual(single.profile,r.profile);
  assert.deepEqual(r.fit.trainingPdbIds,['3D0N','3MDZ']);
  assert.equal(r.fit.trainingResidues,520);
  assert.equal(r.validation.heldOutPdb,expected.heldOut);
  assert.equal(r.validation.matchedResidues,expected.n);
  assert.equal(r.validation.maeZ,expected.mae);
  assert.equal(r.validation.pearsonR,expected.r);
  assert(r.validation.maeZ<r.validation.baselineMaeZ);
  assert(r.profile.every(p=>Number.isFinite(p.predictedZ)));
  const table=labels[expected.heldOut].factors,original={...table};
  try {
    for(const key of Object.keys(table)) table[key]=-table[key];
    const altered=predictProteinFlexibility({target});
    assert.deepEqual(altered.fit,r.fit);
    assert.deepEqual(altered.profile.map(p=>p.predictedZ),r.profile.map(p=>p.predictedZ));
    assert(altered.validation.pearsonR<0);
  } finally {Object.assign(table,original);}
}
assert.throws(()=>predictProteinFlexibility({target:'arbitrary'}));
assert.throws(()=>predictProteinFlexibility({mode:'unsupported'}));
console.log('Passed two protein-level holdouts, reproducible fits, baseline comparisons, and held-out-label isolation.');
