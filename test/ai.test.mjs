import test from 'node:test';
import assert from 'node:assert/strict';
import { askClaude } from '../ai.mjs';

// Náhrada za program claude: node -e "<skript>".
const fake = (js) => ({ cmd: [process.execPath, '-e', js, '--'], timeout: 3000 });
const q = { system: 'Jsi "komentátor" & žádný %PATH%', user: 'Gól! Příliš žluťoučký kůň' };

test('dotaz i parametry dorazí beze změny', async () => {
  const js = `let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.stringify({result:s+'|'+process.argv.at(-1)})))`;
  assert.equal(await askClaude(q, fake(js)), q.user + '|' + q.system);
});
test('chyba přihlášení se předá dál', async () => {
  await assert.rejects(askClaude(q, fake(`console.log(JSON.stringify({is_error:true,result:'zakázáno'}))`)), /zakázáno/);
});
test('zaseknutý program se ukončí a další dotaz projde', async () => {
  await assert.rejects(askClaude(q, { ...fake('setInterval(()=>{},1e3)'), timeout: 300 }), /včas/);
  assert.equal(await askClaude(q, fake(`console.log('{"result":"ok"}')`)), 'ok');
});
