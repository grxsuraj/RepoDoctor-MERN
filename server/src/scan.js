export const LIMITS = { manifests: 12, dependencies: 80, fileBytes: 1_500_000 };
const ignored = new Set(['node_modules','dist','build','vendor','.git','coverage','.next']);
export const isIgnored = path => path.split('/').some(segment => ignored.has(segment));
export class ScanError extends Error {
  constructor(message, status = 502) { super(message); this.status = status; }
}

export function parseRepository(input) {
  let url;
  try { url = new URL(String(input).trim()); } catch { throw new ScanError('Enter a valid GitHub repository URL.', 400); }
  const parts = url.pathname.split('/').filter(Boolean);
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port || url.username || url.password || parts.length !== 2 || !parts.every(p => /^[a-zA-Z0-9_.-]+$/.test(p) && p !== '.' && p !== '..')) {
    throw new ScanError('Use https://github.com/owner/repository (a public repository).', 400);
  }
  const repo = parts[1].replace(/\.git$/, '');
  if (!repo) throw new ScanError('Repository name is missing.', 400);
  return { owner: parts[0], repo };
}

export async function requestJson(url, { headers = {}, retries = 0, fetcher = fetch } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetcher(url, {headers, signal: AbortSignal.timeout(10000), redirect: 'error'});
      if (response.ok) return await response.json();
      const error = new Error('HTTP ' + response.status);
      error.httpStatus = response.status;
      const transient = [408, 429].includes(response.status) || response.status >= 500;
      if (attempt < retries && transient) {
        const retryAfter = response.headers?.get('retry-after');
        // Do not retry early if a server requests a long delay.
        if (!retryAfter || (Number.isFinite(Number(retryAfter)) && Number(retryAfter) <= 2)) {
          await new Promise(r => setTimeout(r, Math.max(300, Number(retryAfter || 0) * 1000)));
          continue;
        }
      }
      throw error;
    } catch (error) {
      if (attempt < retries && !error.httpStatus) { await new Promise(r => setTimeout(r, 300)); continue; }
      throw error;
    }
  }
}

export async function pool(items, size, task) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({length: Math.min(size,items.length)}, async () => {
    while (next < items.length) { const i = next++; results[i] = await task(items[i],i); }
  }));
  return results;
}

export function manifestPaths(tree) {
  return tree.filter(x => x.type === 'blob' && x.path.split('/').at(-1) === 'package.json' && !isIgnored(x.path)).map(x => x.path).sort((a,b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
}

const stableVersion = value => typeof value === 'string' && value.trim() === value && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);
export function compareVersion(current, latest) {
  if (!stableVersion(current) || !stableVersion(latest)) return 'unavailable';
  const a = current.split('.'), b = latest.split('.');
  for (let i=0; i<3; i++) {
    if (a[i].length !== b[i].length) return a[i].length < b[i].length ? 'outdated' : 'current';
    if (a[i] !== b[i]) return a[i] < b[i] ? 'outdated' : 'current';
  }
  return 'current';
}
export function getLockedVersion(lock, name, declared) {
  const locked = lock?.packages?.['node_modules/' + name]?.version || lock?.dependencies?.[name]?.version;
  return stableVersion(locked) ? {version:locked,source:'lockfile'} : stableVersion(declared) ? {version:declared,source:'exact manifest'} : {version:null,source:'unresolved range'};
}
const validObject = value => value && typeof value === 'object' && !Array.isArray(value);
const validPackage = name => /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name);
export async function dependencyReport(projects, lookup) {
  const all = [];
  for (const p of projects) {
    for (const [name,declared] of Object.entries({...p.manifest.devDependencies,...p.manifest.dependencies})) {
      all.push({project:p.path,name,declared:String(declared),...getLockedVersion(p.lock,name,declared)});
    }
  }
  const rows = all.slice(0,LIMITS.dependencies);
  const unique = [...new Set(rows.filter(r => validPackage(r.name) && r.version && !/^(npm:|file:|workspace:|git|https?:)/.test(r.declared)).map(r=>r.name))];
  const pairs = await pool(unique,5,async name => {
    try { return [name,await lookup(name)]; } catch { return [name,null]; }
  });
  const versions = new Map(pairs);
  return { total:all.length, omitted:Math.max(0,all.length-rows.length), items:rows.map(r => {
    const latest = versions.get(r.name) || null;
    const status = compareVersion(r.version,latest);
    return {...r,latest,status,reason:status==='unavailable' ? (!r.version ? 'No exact version from a readable npm lockfile or manifest' : 'Registry version unavailable or unsupported') : null};
  })};
}

export function scoreChecks(checks) {
  const assessed = checks.filter(c => ['pass','warn'].includes(c.status));
  const possible = assessed.reduce((sum,c)=>sum+c.weight,0);
  const earned = assessed.filter(c=>c.status==='pass').reduce((sum,c)=>sum+c.weight,0);
  return {earned,possible,score:possible ? Math.round(earned/possible*100) : null};
}

export function makeChecks({paths,projects,discovered,complete,dependencies}) {
  const root = test => paths.some(p=>!p.includes('/') && test(p));
  const checks=[];
  function add(id,label,weight,status,evidence,recommendation) { checks.push({id,label,weight,status,evidence,recommendation: status==='warn'?recommendation:null}); }
  const existence = (found) => found?'pass':complete?'warn':'unavailable';
  add('readme','README',10,existence(root(p=>/^readme(?:\.|$)/i.test(p))),'Root documentation file check','Add a README with install and run instructions.');
  add('license','License',8,existence(root(p=>/^(license|licence|copying)(?:\.|$)/i.test(p))),'Root license file check','Choose an appropriate license if you have the rights to do so.');
  add('ignore','Git ignore rules',8,existence(paths.includes('.gitignore')),'Root .gitignore file check','Ignore generated files and private configuration.');
  const has = discovered > 0;
  const coverage = complete && discovered === projects.length;
  const noProject = complete ? 'na' : 'unavailable';
  const allStatus = predicate => !has ? noProject : projects.some(p=>!predicate(p))?'warn':coverage?'pass':'unavailable';
  add('manifest','npm manifests',12,!has?noProject:coverage?'pass':'unavailable',projects.length+' readable manifests out of '+discovered+' detected','');
  add('lock','Lockfiles',12,!complete && projects.some(p=>!p.lockPresent)?'unavailable':allStatus(p=>p.lockPresent),projects.map(p=>p.path+': '+(p.lockPresent?'found':'missing')).join('; ')||'No assessed npm projects','Commit a matching dependency lockfile for reproducible installs.');
  const hasScript = (p,...names) => names.some(n=>typeof p.manifest.scripts?.[n]==='string' && p.manifest.scripts[n].trim());
  add('launch','Launch commands',12,allStatus(p=>hasScript(p,'start','dev')),projects.map(p=>p.path+': '+(hasScript(p,'start','dev')?'defined':'missing')).join('; ')||'No assessed npm projects','Document a start or dev command.');
  const buildTargets=projects.filter(p=>hasScript(p,'build') || p.manifest.dependencies?.react || p.manifest.devDependencies?.vite);
  add('build','Frontend build',10,!buildTargets.length?(coverage?'na':'unavailable'):buildTargets.some(p=>!hasScript(p,'build'))?'warn':coverage?'pass':'unavailable',buildTargets.length+' likely build-based projects','Define a build script for frontend projects that need one.');
  add('test','Test commands',10,allStatus(p=>hasScript(p,'test')),projects.map(p=>p.path+': '+(hasScript(p,'test')?'defined':'missing')).join('; ')||'No assessed npm projects','Add a meaningful test command for each npm application.');
  const envTargets = projects.filter(p=>p.manifest.dependencies?.dotenv || p.manifest.devDependencies?.dotenv);
  const template = p => paths.some(path => path===(p.dir?p.dir+'/':'')+'.env.example' || path==='.env.example');
  add('env','Environment template',8,!envTargets.length?(coverage?'na':'unavailable'):envTargets.some(p=>!template(p))?(complete?'warn':'unavailable'):coverage?'pass':'unavailable',envTargets.length+' projects declaring dotenv','Add a .env.example containing placeholders only.');
  const d=dependencies.items, outdated=d.filter(x=>x.status==='outdated').length, unknown=d.filter(x=>x.status==='unavailable').length;
  const fresh = outdated?'warn':!coverage || unknown || dependencies.omitted?'unavailable':d.length?'pass':'na';
  add('fresh','Dependency freshness',10,fresh,outdated+' outdated; '+unknown+' unavailable; '+dependencies.omitted+' omitted','Review newer versions and compatibility before updating.');
  return checks;
}

export async function scanRepository(input,{token='',fetcher=fetch}={}) {
  const {owner,repo}=parseRepository(input);
  const base='https://api.github.com/repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repo);
  const headers={'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(token?{Authorization:'Bearer '+token}:{})};
  const github=path=>requestJson(base+path,{headers,fetcher});
  let metadata,tree;
  try {
    metadata=await github('');
    if(metadata.private) throw new ScanError('Only public repositories are supported.',400);
    tree=await github('/git/trees/'+encodeURIComponent(metadata.default_branch)+'?recursive=1');
  } catch(error) {
    if(error instanceof ScanError) throw error;
    if(error.httpStatus===404) throw new ScanError('Public repository not found.',404);
    if([403,429].includes(error.httpStatus)) throw new ScanError('GitHub rate limit or access restriction. Try later or configure a token.',429);
    throw new ScanError('GitHub could not return the repository tree. Try again.',502);
  }
  if(!Array.isArray(tree.tree)) throw new ScanError('GitHub returned no readable file tree.');
  const entries=tree.tree.filter(x=>x.type==='blob'&&!isIgnored(x.path));
  const byPath=new Map(entries.map(x=>[x.path,x]));
  const paths=[...byPath.keys()];
  const found=manifestPaths(entries);
  const notes=[];
  if(tree.truncated) notes.push('GitHub returned a truncated tree; missing files cannot always be established.');
  if(found.length>LIMITS.manifests) notes.push('Only the first '+LIMITS.manifests+' npm manifests were examined.');
  async function readJson(path) {
    const entry=byPath.get(path);
    if(!entry || entry.size>LIMITS.fileBytes) return null;
    try {
      const data=await github('/git/blobs/'+encodeURIComponent(entry.sha));
      if(data.encoding!=='base64') return null;
      const parsed=JSON.parse(Buffer.from(data.content,'base64').toString('utf8'));
      return validObject(parsed)?parsed:null;
    } catch { return null; }
  }
  const attempted=await pool(found.slice(0,LIMITS.manifests),3,async path=>{
    const manifest=await readJson(path);
    if(!manifest) return null;
    const dir=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';
    const prefix=dir?dir+'/':'';
    const lockPath=['package-lock.json','npm-shrinkwrap.json'].map(x=>prefix+x).find(x=>byPath.has(x));
    const lockPresent=['package-lock.json','npm-shrinkwrap.json','yarn.lock','pnpm-lock.yaml'].some(x=>byPath.has(prefix+x));
    const lock=lockPath?await readJson(lockPath):null;
    return {path,dir,manifest,lock,lockPresent};
  });
  const projects=attempted.filter(Boolean);
  if(projects.length<Math.min(found.length,LIMITS.manifests)) notes.push('Some manifests were invalid, too large, or inaccessible.');
  const dependencies=await dependencyReport(projects,async name=>{
    const body=await requestJson('https://registry.npmjs.org/'+encodeURIComponent(name)+'/latest',{fetcher,retries:1});
    return body.version;
  });
  if(dependencies.omitted) notes.push('Dependency results are limited to '+LIMITS.dependencies+' direct entries.');
  if(dependencies.items.some(x=>x.status==='unavailable')) notes.push('Some versions could not be compared; no install was performed.');
  const checks=makeChecks({paths,projects,discovered:found.length,complete:!tree.truncated,dependencies});
  return {repository:{name:metadata.full_name,url:'https://github.com/'+owner+'/'+repo,branch:metadata.default_branch,stars:metadata.stargazers_count??0,language:metadata.language||null}, scannedAt:new Date().toISOString(), fileCount:paths.length, projects:projects.map(p=>p.path), checks, ...scoreChecks(checks), dependencies, notes};
}
