import fs from 'node:fs'
import {join,isAbsolute} from 'node:path'
import {homedir} from 'node:os'

export function library(root=process.env.STEAM_ROOT){
  const home=homedir()
  const roots=root?[root]:process.platform==='win32'?
    [join(process.env['ProgramFiles(x86)']||'C:/Program Files (x86)','Steam')]:
    [join(home,'Library/Application Support/Steam'),join(home,'.local/share/Steam'),join(home,'.steam/steam'),join(home,'.var/app/com.valvesoftware.Steam/.local/share/Steam')]
  const dirs=new Set(roots), games=new Map()
  let skipped=0, scanned=0
  for(const dir of roots){
    try{
      const data=fs.readFileSync(join(dir,'steamapps/libraryfolders.vdf'),'utf8')
      for(const [,raw] of data.matchAll(/"path"\s+"([^"]+)"/gi)){
        const path=raw.replaceAll('\\\\','\\')
        if(isAbsolute(path)&&!/^[/\\]{2}/.test(path)) dirs.add(path)
      }
    }catch{}
  }
  for(const dir of dirs){
    const path=join(dir,'steamapps')
    let files
    try{files=fs.readdirSync(path);scanned++}catch{continue}
    for(const file of files){
      const id=Number(/^appmanifest_(\d+)\.acf$/i.exec(file)?.[1])
      if(!id||id===228980) continue
      try{
        const data=fs.readFileSync(join(path,file),'utf8')
        const get=k=>new RegExp('"'+k+'"\\s+"([^"]*)"','i').exec(data)?.[1]
        if(Number(get('appid'))!==id||!get('name')) throw Error()
        games.set(id,{id,name:get('name'),installed:!!(Number(get('StateFlags'))&4),bytes:Number(get('SizeOnDisk'))||0})
      }catch{skipped++}
    }
  }
  return {scanned,skipped,games:[...games.values()].sort((a,b)=>b.bytes-a.bytes)}
}

const catalog=[
 [1326470,'森林之子',8,'生存','野外扎营、洞穴探险'],
 [892970,'英灵神殿',10,'生存','造船出海、围炉建家'],
 [1203620,'雾锁王国',16,'生存','奇幻远征、建造城堡'],
 [648800,'木筏求生',4,'生存','漂流、分工扩建木筏'],
 [3527290,'PEAK',4,'派对','合作登山、相互救援'],
 [3241660,'R.E.P.O.',6,'派对','恐怖搬运、物理协作'],
 [1966720,'致命公司',4,'派对','语音配合、回收废料']
]
export function pick({players=4,genre='全部',lists=[],budget}={},prices={}){
  if(!Number.isInteger(players)||players<2||players>16||!['全部','生存','派对'].includes(genre)
    ||!Array.isArray(lists)||lists.length>players||lists.some(l=>!Array.isArray(l)||!l.every(Number.isSafeInteger))
    ||budget!==undefined&&(!Number.isFinite(budget)||budget<0)) throw Error('请核对人数、类型、预算和每人一份的 AppID 数组')
  return catalog.filter(([, ,n,g])=>n>=players&&(genre==='全部'||genre===g)).map(([id,name,group,genre,why])=>{
    const have=lists.filter(l=>l.includes(id)).length
    const cents=have===players?0:prices[id]??null
    return {id,name,group,genre,why,have,unreported:players-lists.length,
      perNewCopy:cents===null?null:cents/100,
      teamUpperEstimate:cents===null?null:cents*(players-have)/100,
      status:have===players?'全员已有':cents===null?'待核价':budget===undefined||cents<=Math.round(budget*100)?'可选':'超预算',
      url:'https://store.steampowered.com/app/'+id+'/'}
  }).sort((a,b)=>(a.teamUpperEstimate??Infinity)-(b.teamUpperEstimate??Infinity)||b.have-a.have)
}

export async function price(ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>20||ids.some(i=>!Number.isSafeInteger(i)||i<=0)) throw Error('需要 1–20 个有效 AppID')
  const url='https://store.steampowered.com/api/appdetails?cc=cn&l=schinese&filters=price_overview&appids='+ids.join(',')
  const res=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:'error'})
  if(!res.ok) throw Error('Steam HTTP '+res.status)
  const data=await res.json()
  return Object.fromEntries(ids.map(id=>{
    const p=data[id]?.data?.price_overview
    return [id,p?.currency==='CNY'&&Number.isSafeInteger(p.final)&&p.final>=0?p.final:null]
  }))
}
