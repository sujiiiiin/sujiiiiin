import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const cfg=JSON.parse(read('neofetch.json'))
const username='sujiiiiin'
async function api(path){
 const url='https://api.github.com/users/'+username+path
 const headers={
  'Accept':'application/vnd.github+json',
  'User-Agent':'github-profile-card',
  'X-GitHub-Api-Version':'2022-11-28'
 }
 if(process.env.GITHUB_TOKEN) headers.Authorization='Bearer '+process.env.GITHUB_TOKEN
 const res=await fetch(url,{headers})
 if(!res.ok){
  const body=await res.json().catch(()=>({}))
  const reset=res.headers.get('x-ratelimit-reset')
  const resetAt=reset?new Date(Number(reset)*1000).toISOString():'unknown'
  throw Error('GitHub API '+res.status+' for '+url+': '+(body.message||res.statusText)+'; remaining='+res.headers.get('x-ratelimit-remaining')+'; reset='+resetAt)
 }
 return res.json()
}
async function stats(){
 const user=await api('')
 let stars=0
 for(let page=1;;page++){
  const list=await api('/repos?per_page=100&page='+page)
  stars+=list.reduce((s,r)=>s+r.stargazers_count,0)
  if(list.length<100)break
 }
 const start=new Date(user.created_at), now=new Date()
 let m=(now.getUTCFullYear()-start.getUTCFullYear())*12+now.getUTCMonth()-start.getUTCMonth()
 if(now.getUTCDate()<start.getUTCDate())m--
 const mark=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+m,start.getUTCDate()))
 return {repos:user.public_repos,followers:user.followers,stars,uptime:Math.floor(m/12)+' years, '+m%12+' months, '+Math.floor((now-mark)/86400000)+' days'}
}
const data=process.argv[2]?JSON.parse(read(process.argv[2])):await stats()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="985" height="530" viewBox="0 0 985 530" font-family="DejaVu Sans Mono,monospace" font-size="15.5" fill="#cdd6f4"><rect width="985" height="530" rx="15" fill="#1e1e2e"/>']
const label=(x,y,s,c='#cdd6f4',anchor='start')=>svg.push('<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+anchor+'">'+esc(s)+'</text>')
svg.push('<g font-size="5.22" fill="#cdd6f4" xml:space="preserve">')
read('portrait.txt').split('\n').forEach((line,i)=>{Array.from(line).forEach((ch,j)=>{if(ch!==' ')svg.push('<text x="'+(14+j*3.14).toFixed(2)+'" y="'+(22+i*6.56).toFixed(2)+'">'+esc(ch)+'</text>')})})
svg.push('</g>')
let y=31
function title(t){label(390,y,t);svg.push('<path d="M'+(402+t.length*9.4)+' '+(y-5)+'H966" stroke="#585b70"/>');y+=20}
function field(k,v,x=390,end=966){
 const a=x+30+k.length*9.35,b=end-String(v).length*9.35-9
 label(x,y,'·','#585b70');label(x+17,y,k+':','#cba6f7');label(end,y,v,'#a6e3a1','end')
 if(b>a)svg.push('<path d="M'+a+' '+(y-3)+'H'+b+'" stroke="#585b70" stroke-width="2" stroke-dasharray="2 7"/>')
}
for(const section of cfg.sections){
 if(section.title)title(section.title)
 for(const f of section.fields){field(f.key,f.value.replace('{{uptime}}',data.uptime));y+=20}
 y+=20
}
title('- GitHub Stats')
field('Repos',data.repos,390,685);field('Stars',data.stars,708);y+=20
field('Commits (est.)',data.repos*50,390,685);field('Followers',data.followers,708);y+=20
field('Lines of Code (est.)',(data.repos*2000+data.stars*100).toLocaleString('en-US'))
if(y>520)throw Error('Card overflow')
writeFileSync('dark_mode.svg',svg.join('\n')+'\n</svg>\n')
