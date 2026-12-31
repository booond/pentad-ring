import test from 'node:test';
import assert from 'node:assert/strict';
import * as Interaction from '../shell/logic/interaction-v1.mjs';
import * as Host from '../shell/logic/ring.mjs';

test('host exports the same geometry and hit-test implementation', () => {
  for (const key of ['SLOTS','MAX_GROUP','GEOMETRY','slotAngle','subAngle','piecePath','slotPath','subPath','rimPath','pick','chosen','centreFor','labelPlace','keyboardBack'])
    assert.equal(Host[key], Interaction[key], key);
  for (let i=0;i<Interaction.SLOTS;i++) {
    const a=Interaction.slotAngle(i);
    assert.equal(Interaction.placeAt(100*Math.cos(a),100*Math.sin(a)),i);
  }
  assert.equal(Interaction.placeAt(0,0),-1);
});

test('host supplies readiness, independent of geometry or action kind', () => {
  const items = [{kind:'action',id:'shell-only'},null,{kind:'group',items:[{kind:'action',id:'missing'},{kind:'action',id:'shell-child'}]}];
  const none={slot:-1,sub:-1,group:-1};
  const ready=item=>item.id!=='missing';
  assert.deepEqual(Interaction.keyboardStep(none,items,1,ready),{slot:0,sub:-1,group:-1});
  assert.deepEqual(Interaction.keyboardStep(none,items,-1,ready),{slot:2,sub:-1,group:2});
  assert.deepEqual(Interaction.keyboardEnterGroup({slot:2,sub:-1,group:2},items,ready),{slot:2,sub:1,group:2});
  assert.deepEqual(Interaction.keyboardStep(none,items,1,()=>false),none);
});
