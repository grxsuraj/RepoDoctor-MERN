import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRepository,manifestPaths,compareVersion,getLockedVersion,dependencyReport,scoreChecks,makeChecks,requestJson,scanRepository} from '../src/scan.js';

test('accepts exact public GitHub repository URLs',()=>assert.deepEqual(parseRepository('https://github.com/demo/project.git'),{owner:'demo',repo:'project'}));
test('rejects unsafe and non-repository URL forms',()=>{
  for(const url of ['https://evil.example/a/b','https://github.com.evil.example/a/b','http://github.com/a/b','https://github.com/a/b/issues','https://user@github.com/a/b','https://github.com:9999/a/b'])assert.throws(()=>parseRepository(url));
});
test('discovers nested manifests and excludes generated directories',()=>{
  const paths=['frontend/package.json','backend/package.json','node_modules/x/package.json','frontend/dist/package.json','build/package.json'];
  assert.deepEqual(manifestPaths(paths.map(path=>({type:'blob',path}))),['backend/package.json','frontend/package.json']);
});
test('compares numeric stable versions, rejects range and prerelease',()=>{
  assert.equal(compareVersion('1.9.0','1.10.0'),'outdated');
  assert.equal(compareVersion('2.0.0','1.10.0'),'current');
  assert.equal(compareVersion('^1.0.0','2.0.0'),'unavailable');
  assert.equal(compareVersion('1.0.0-beta.1','2.0.0'),'unavailable');
});
test('rejects leading-zero versions and compares large numeric components exactly',()=>{
  assert.equal(compareVersion('01.0.0','2.0.0'),'unavailable');
  assert.equal(compareVersion('1.2.3\n','2.0.0'),'unavailable');
  assert.equal(compareVersion('9007199254740992.0.0','9007199254740993.0.0'),'outdated');
  assert.equal(compareVersion('9007199254740993.0.0','9007199254740992.0.0'),'current');
});
test('uses exact lockfile versions and does not invent unresolved versions',()=>{
  assert.deepEqual(getLockedVersion({packages:{'node_modules/react':{version:'18.3.1'}}},'react','^18.0.0'),{version:'18.3.1',source:'lockfile'});
  assert.equal(getLockedVersion(null,'react','^18.0.0').version,null);
});
test('reads npm v1 and v2 lockfile dependency versions',()=>{
  assert.deepEqual(getLockedVersion({dependencies:{react:{version:'18.3.1'}}},'react','^18.0.0'),{version:'18.3.1',source:'lockfile'});
  assert.deepEqual(getLockedVersion({packages:{'node_modules/react':{version:'18.3.1'}},dependencies:{react:{version:'18.3.0'}}},'react','^18.0.0'),{version:'18.3.1',source:'lockfile'});
});
test('excludes not applicable and unavailable checks from score',()=>{
  assert.deepEqual(scoreChecks([{weight:10,status:'pass'},{weight:10,status:'warn'},{weight:40,status:'na'},{weight:40,status:'unavailable'}]),{earned:10,possible:20,score:50});
});
test('counts dependency freshness once when multiple dependencies are outdated',()=>{
  const project={path:'package.json',dir:'',lockPresent:true,manifest:{dependencies:{dotenv:'1.0.0',react:'18.0.0'},devDependencies:{vite:'6.0.0'},scripts:{start:'node index.js',build:'vite build',test:'node --test'}}};
  const checks=makeChecks({paths:['README.md','LICENSE','.gitignore','package.json','package-lock.json','.env.example'],projects:[project],discovered:1,complete:true,dependencies:{items:Array.from({length:5},()=>({status:'outdated'})),omitted:0}});
  assert.equal(checks.find(c=>c.id==='fresh').status,'warn');
  assert.deepEqual(scoreChecks(checks),{earned:90,possible:100,score:90});
});
test('frontend dev script passes launch validation',()=>{
  const checks=makeChecks({paths:['frontend/package.json','frontend/package-lock.json'],projects:[{path:'frontend/package.json',dir:'frontend',manifest:{scripts:{dev:'vite',build:'vite build'},dependencies:{react:'18.3.1'}},lockPresent:true}],discovered:1,complete:true,dependencies:{items:[],omitted:0}});
  assert.equal(checks.find(c=>c.id==='launch').status,'pass');
  assert.equal(checks.find(c=>c.id==='test').status,'warn');
});
test('dependency lookup failure is unavailable but other entries survive',async()=>{
  const result=await dependencyReport([{path:'package.json',manifest:{dependencies:{react:'18.3.1',express:'4.0.0'}}}],async n=>{if(n==='react')throw Error('timeout');return '5.0.0'});
  assert.deepEqual(result.items.map(d=>d.status),['unavailable','outdated']);
});
test('transient lookup retries once',async()=>{
  let calls=0;
  const data=await requestJson('https://registry.npmjs.org/react/latest',{retries:1,fetcher:async()=>++calls===1?new Response('',{status:503}):Response.json({version:'19.0.0'})});
  assert.equal(calls,2);assert.equal(data.version,'19.0.0');
});
test('permanent lookup failures do not retry',async()=>{
  let calls=0;
  await assert.rejects(requestJson('https://registry.npmjs.org/example/latest',{retries:1,fetcher:async()=>{calls++;return new Response('',{status:404})}}));
  assert.equal(calls,1);
});
test('a mocked complete scan checks nested manifest, lockfile, and versions',async()=>{
  const manifest={dependencies:{react:'^18.0.0'},scripts:{dev:'vite',build:'vite build'}};
  const lock={packages:{'node_modules/react':{version:'18.3.1'}}};
  const blob=value=>Response.json({encoding:'base64',content:Buffer.from(JSON.stringify(value)).toString('base64')});
  const fetcher=async url=>{
    if(url.includes('registry.npmjs.org'))return Response.json({version:'19.0.0'});
    if(url.endsWith('/git/blobs/m'))return blob(manifest);
    if(url.endsWith('/git/blobs/l'))return blob(lock);
    if(url.includes('/git/trees/'))return Response.json({truncated:false,tree:[{type:'blob',path:'README.md',sha:'r'},{type:'blob',path:'frontend/package.json',sha:'m'},{type:'blob',path:'frontend/package-lock.json',sha:'l'}]});
    return Response.json({full_name:'demo/project',default_branch:'main',private:false,stargazers_count:3,language:'JavaScript'});
  };
  const report=await scanRepository('https://github.com/demo/project',{fetcher});
  assert.deepEqual(report.projects,['frontend/package.json']);
  assert.equal(report.dependencies.items[0].status,'outdated');
  assert.equal(report.repository.stars,3);
  assert.equal(report.checks.find(c=>c.id==='launch').status,'pass');
  assert.ok(report.score>=0&&report.score<=100);
});
test('truncated tree missing root documentation is unavailable, not a false warning',()=>{
  const checks=makeChecks({paths:[],projects:[],discovered:0,complete:false,dependencies:{items:[],omitted:0}});
  assert.equal(checks.find(c=>c.id==='readme').status,'unavailable');
  assert.equal(scoreChecks(checks).score,null);
});
