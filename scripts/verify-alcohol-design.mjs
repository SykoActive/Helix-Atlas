import assert from 'node:assert/strict';
import {generateAlcoholCandidates as search,searchAlcohols} from '../src/alcohol-design.mjs';
import {exploreCandidates} from '../src/chemistry.mjs';
import server from '../dist/server/index.js';

const oldInput={targetMass:100,tolerance:10,limit:5};
assert.deepEqual(searchAlcohols(oldInput),exploreCandidates(oldInput));
assert.deepEqual(searchAlcohols({mode:'linear',...oldInput}),exploreCandidates(oldInput));
assert.throws(()=>searchAlcohols({budget:3}));
for(const input of [{targetBranches:-1},{targetBranches:1.1},{branchWeight:Infinity},{budget:0},{budget:201},{limit:11},{targetMass:NaN}]) assert.throws(()=>search(input));
const small=search({targetMass:74.123,targetBranches:1,budget:1});
assert.equal(small.expanded,1);assert.equal(small.totalCandidates,2);assert.equal(small.exhaustive,false);
const full=search({targetMass:74.123,targetBranches:1,budget:200,limit:10});
assert.equal(full.exhaustive,true);assert.equal(full.totalCandidates,161);
assert.equal(full.best.branchPoints,1);assert.equal(full.best.formula,'C4H10O');
const butanols=search({targetMass:74.123,branchWeight:0,budget:200,limit:10}).candidates.filter(r=>r.carbonCount===4);
assert.equal(new Set(butanols.map(r=>r.smiles)).size,4);
assert.deepEqual(butanols.map(r=>r.branchPoints).sort(),[0,0,1,1]);
assert.equal(search({targetMass:74.123,targetBranches:0,budget:200}).best.branchPoints,0);
assert.equal(search({targetMass:102.177,targetBranches:2,branchWeight:5,budget:200}).best.branchPoints,2);
assert.equal(full.iterations[0].smiles,'OC');assert.equal(full.iterations.at(-1).smiles,full.best.smiles);
assert.ok(full.iterations.every((r,i)=>r.carbonCount===i+1));
for(const [i,atom] of full.best.atoms.entries()){
  const degree=full.best.bonds.filter(b=>b.from===i||b.to===i).length;
  assert.ok(Number.isFinite(atom.x)&&Number.isFinite(atom.y));
  assert.ok(degree>=1&&degree<=(atom.element==='O'?1:4));
}
const input={mode:'branched',targetMass:74.123,targetBranches:1,branchWeight:2,budget:22,limit:3};
const rpc=await server.fetch(new Request('http://localhost/mcp',{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'explore_molecular_candidates',arguments:input}})}));
assert.deepEqual((await rpc.json()).result.structuredContent,searchAlcohols(input));
assert.deepEqual(search(input),search(input));
console.log('Passed branched alcohol search: 161 unique isomers, independent four-butanol check, graph valence, objective sensitivity, old defaults and Worker replay.');
