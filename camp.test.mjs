import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {library,pick,price} from './camp.mjs'

test('all own',()=>{
  const first=pick({players:2,lists:[[892970],[892970]],budget:0})[0]
  assert.equal(first.status,'全员已有')
  assert.equal(first.teamUpperEstimate,0)
})
test('partial list, price and budget',()=>{
  const a=pick({players:3,lists:[[892970]],budget:20},{892970:2099})
  assert.equal(a[0].teamUpperEstimate,41.98)
  assert.equal(a[0].status,'超预算')
  assert.equal(a[1].perNewCopy,null)
})
test('filter and invalid input',()=>{
  assert.deepEqual(pick({genre:'派对',players:7}),[])
  assert.throws(()=>pick({players:1}))
  assert.throws(()=>pick({players:2,lists:[[],[],[]]}))
})
test('CNY only',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({
    1:{data:{price_overview:{currency:'CNY',final:99}}},
    2:{data:{price_overview:{currency:'USD',final:99}}}
  })}))
  assert.deepEqual(await price([1,2,3]),{1:99,2:null,3:null})
  await assert.rejects(price(['abc']))
})
test('multi-library, no user or path fields',t=>{
  const root=fs.mkdtempSync(join(tmpdir(),'camp-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const other=join(root,'测试 库')
  for(const d of [root,other]) fs.mkdirSync(join(d,'steamapps'),{recursive:true})
  fs.writeFileSync(join(root,'steamapps/libraryfolders.vdf'),'"path" '+JSON.stringify(other))
  fs.writeFileSync(join(other,'steamapps/appmanifest_8.acf'),'"appid" "8" "name" "Test" "StateFlags" "4" "LastOwner" "secret"')
  fs.writeFileSync(join(other,'steamapps/appmanifest_9.acf'),'invalid')
  assert.deepEqual(library(root),{scanned:2,skipped:1,games:[{id:8,name:'Test',installed:true,bytes:0}]})
})
test('stdio handshake, discovery, call, validation',()=>{
  const input=[['initialize',{}],['tools/list'],['tools/call',{name:'steam_party'}],['tools/call',{name:'steam_library',arguments:{root:'x'}}]]
    .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')
  const proc=spawnSync(process.execPath,['steam.mjs'],{input,encoding:'utf8'})
  assert.equal(proc.status,0)
  const results=proc.stdout.trim().split('\n').map(l=>JSON.parse(l).result)
  assert.equal(results[0].serverInfo.name,'steam-camp')
  assert.equal(results[1].tools.length,3)
  assert.ok(JSON.parse(results[2].content[0].text).games.length)
  assert.ok(results[3].isError)
})
