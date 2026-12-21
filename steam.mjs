import {library,pick,price} from './camp.mjs'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

const ids={type:'array',items:{type:'integer',minimum:1}}
const tool=(name,description,properties={},required=[])=>({name,description,
  annotations:{readOnlyHint:true},inputSchema:{type:'object',properties,required,additionalProperties:false}})
const tools=[
  tool('steam_library','本机 Steam 清单与磁盘占用，不代表账户所有权'),
  tool('steam_prices','联网查询国区现价，单位分，null 为未知',{ids:{...ids,minItems:1,maxItems:20}},['ids']),
  tool('steam_party','按人数、偏好、每人预算（元）、每人已拥有 AppID 列表筛选。online=true 时向 Steam 查询候选价格。',{
    players:{type:'integer',minimum:2,maximum:16},genre:{enum:['全部','派对','生存'],type:'string'},
    lists:{type:'array',items:ids},budget:{type:'number',minimum:0},online:{type:'boolean'}})
]
async function run(name,a={}){
  const spec=tools.find(t=>t.name===name)
  if(!spec||!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!Object.hasOwn(spec.inputSchema.properties,k))) throw Error('未知工具或参数')
  if(name==='steam_library') return library()
  if(name==='steam_prices') return {cnyCents:await price(a.ids),at:new Date().toISOString()}
  const games=pick(a)
  const pending=games.filter(g=>g.status==='待核价').map(g=>g.id)
  if(a.online!==true||!pending.length) return {games}
  try{return {games:pick(a,await price(pending)),at:new Date().toISOString()}}
  catch{return {games,warning:'商店暂时不可用，未取得价格'}}
}
async function rpc(line){
  let q
  const send=body=>console.log(JSON.stringify({jsonrpc:'2.0',id:q?.id??null,...body}))
  try{q=JSON.parse(line)}catch{return send({error:{code:-32700,message:'Parse error'}})}
  if(q?.jsonrpc!=='2.0'||typeof q.method!=='string') return send({error:{code:-32600,message:'Invalid request'}})
  if(q.id===undefined)return
  if(q.method==='initialize'){
    const v=q.params?.protocolVersion
    return send({result:{protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(v)?v:'2025-11-25',
      capabilities:{tools:{}},serverInfo:{name:'steam-camp',version:'0.1.0'}}})
  }
  if(q.method==='ping')return send({result:{}})
  if(q.method==='tools/list')return send({result:{tools}})
  if(q.method!=='tools/call')return send({error:{code:-32601,message:'Method not found'}})
  try{
    const data=await run(q.params?.name,q.params?.arguments)
    send({result:{content:[{type:'text',text:JSON.stringify(data)}]}})
  }catch(e){send({result:{isError:true,content:[{type:'text',text:e.message}]}})}
}
const [, ,cmd='mcp',input='{}']=process.argv
if(cmd==='mcp'){
  for await(const line of createInterface({input:process.stdin})) await rpc(line)
}else{
  try{
    const config={command:process.execPath,args:[fileURLToPath(import.meta.url),'mcp']}
    console.log(JSON.stringify(cmd==='config'?{mcpServers:{'steam-camp':config}}:await run(cmd,JSON.parse(input)),null,2))
  }catch(e){console.error(e.message);process.exitCode=1}
}
