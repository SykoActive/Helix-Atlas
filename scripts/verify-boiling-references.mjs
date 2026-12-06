import assert from 'node:assert/strict';
import { listCompounds, describeCompound, convertCompound, prepareDataset, predictProperty } from '../src/chemistry.mjs';

// Independent transcription of section 9.3, "Boiling Point at 1 atm", in the ten
// U.S. Coast Guard CHRIS sheets. Use the reported kelvin values as printed.
const sheets = [
  ['methanol', 'MAL', 337.7], ['ethanol', 'EAL', 351.5], ['1-propanol', 'PAL', 370.4],
  ['1-butanol', 'BAN', 390.9], ['1-pentanol', 'AAN', 411.1], ['1-hexanol', 'HXN', 430.3],
  ['1-heptanol', 'HTN', 449], ['1-octanol', 'OTA', 468], ['1-nonanol', 'NNN', 486],
  ['1-decanol', 'DAN', 503],
];

assert.equal(listCompounds().length, 14);
assert.equal(listCompounds().filter(row => row.modelEligible).length, 10);
const rows = prepareDataset(sheets.map(([id]) => id).join('\n'));
assert.equal(rows.summary.accepted, 10);
for (const [id, code, kelvin] of sheets) {
  const sheet = `https://cameochemicals.noaa.gov/chris/${code}.pdf`;
  const row = describeCompound(id);
  assert.equal(row.boilingPointK, kelvin);
  assert.equal(row.referenceSpreadK, null);
  assert.equal(row.sourceUrl, sheet);
  const csv = rows.csv.split('\n').find(line => line.startsWith(id + ','));
  assert.ok(csv.endsWith(`,${kelvin},,${sheet}`));
  assert.ok(convertCompound(id, 'sdf').includes(sheet));
  const json = JSON.parse(convertCompound(id, 'json'));
  assert.equal(json.sourceUrl, sheet);
  assert.equal(json.referenceSpreadK, null);
  const prediction = predictProperty(id);
  assert.equal(prediction.measured, kelvin);
  assert.equal(prediction.referenceSpreadK, null);
  assert.equal(prediction.sourceUrl, sheet);
  assert.equal(prediction.validation.count, 10);
  assert.ok(!prediction.trainingIds.includes(id));
  assert.equal(prediction.trainingIds.length, 9);
  assert.equal(prediction.validation.mae, 1.79);
  assert.equal(prediction.validation.rmse, 2.15);
  assert.equal(prediction.validation.baselineMae, 52.74);
}
assert.deepEqual(prepareDataset(rows.csv).rows, rows.rows);
assert.equal(predictProperty('1-hexanol').predicted, 429.09);
assert.equal(predictProperty('ethanol').predicted, 354.57);
const subset = predictProperty('1-pentanol', ['ethanol', '1-propanol', '1-butanol', '1-hexanol']);
assert.equal(subset.trainingIds.length, 4);
assert.equal(subset.validation.count, 4);
for (const id of ['aspirin', 'acetaminophen', 'glycine', 'glycerol']) {
  assert.match(describeCompound(id).sourceUrl, /^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\/compound\/\d+$/);
  assert.equal(predictProperty(id).status, 'outside-domain');
}
console.log('Passed ten CHRIS references, null uncertainties, held-out fits, CSV and structure exports, and four out-of-domain compounds.');
