import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AnimatePresence,motion,useReducedMotion,useSpring,useTransform} from 'framer-motion';
import {Activity,AlertCircle,ArrowDownRight,ArrowRight,ArrowUpRight,Check,ChevronDown,ChevronRight,Clock3,Eye,EyeOff,ExternalLink,FileCode2,Filter,GitBranch,History,LayoutDashboard,LoaderCircle,LockKeyhole,LogOut,Package,Search,ShieldCheck,Sparkles,Terminal,UserRound,X} from 'lucide-react';
import './style.css';

const API=import.meta.env.VITE_API_URL||'/api';
async function request(path,{token,method='GET',body}={}){
  const response=await fetch(API+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  let data;try{data=await response.json();}catch{throw new Error('API returned an unexpected response. Check that the backend is running.');}
  if(!response.ok){const e=new Error(data.error||'Request failed.');e.status=response.status;throw e;}
  return data;
}
function getSession(){try{return JSON.parse(sessionStorage.getItem('repodoctor-session'))||null;}catch{return null;}}
const statuses={pass:'Passed',warn:'Needs attention',na:'Not applicable',unavailable:'Unavailable',outdated:'Outdated',current:'Current'};
const transition={duration:.35,ease:[.22,1,.36,1]};
const listMotion={hidden:{opacity:0,y:12},show:{opacity:1,y:0,transition}};
function Status({value}){return <span className={'status '+value}><span className="status-dot"/>{statuses[value]||value}</span>}
function Brand(){return <div className="brand"><span className="brand-mark"><Activity size={19} strokeWidth={2.5}/></span><span>repo<span className="brand-accent">doctor</span></span></div>}
function ErrorNotice({children}){return <motion.div initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} className="error" role="alert"><AlertCircle size={18}/><span>{children}</span></motion.div>}

function SpotlightCard({as:Component='div',className='',children,...props}){
  const reduced=useReducedMotion();
  function move(e){if(reduced||e.pointerType==='touch')return;const rect=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--spot-x',`${e.clientX-rect.left}px`);e.currentTarget.style.setProperty('--spot-y',`${e.clientY-rect.top}px`);}
  return <Component {...props} className={`spotlight-card ${className}`} onPointerMove={move} onPointerLeave={e=>{e.currentTarget.style.removeProperty('--spot-x');e.currentTarget.style.removeProperty('--spot-y');}}>{children}</Component>;
}

function Auth({onLogin}){
  const reduced=useReducedMotion();
  const [register,setRegister]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[showPassword,setShowPassword]=useState(false),[showConfirmPassword,setShowConfirmPassword]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();if(register&&password!==confirmPassword){setError('Passwords do not match');return;}setBusy(true);setError('');try{onLogin(await request('/auth/'+(register?'register':'login'),{method:'POST',body:{email,password}}));}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <main className="auth-page">
    <motion.section className="auth-showcase" initial={reduced?false:{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={transition}>
      <Brand/><div className="showcase-copy"><span className="eyebrow"><Sparkles size={14}/> Repository intelligence</span><h1>Know what’s inside before you <span>run it.</span></h1><p>Get a clear picture of setup readiness, project structure, and dependency freshness — without executing untrusted code.</p>
        <div className="showcase-proof"><div className="proof-icon"><ShieldCheck size={18}/></div><div><strong>Static by design</strong><small>Repository code is never executed</small></div></div>
      </div><div className="auth-orbit orbit-one"/><div className="auth-orbit orbit-two"/>
    </motion.section>
    <motion.section className="auth-card glass-card" initial={reduced?false:{opacity:0,y:16,scale:.98}} animate={{opacity:1,y:0,scale:1}} transition={{...transition,delay:.08}}>
      <div className="auth-card-heading"><div className="auth-icon"><LockKeyhole size={19}/></div><span className="eyebrow">Your workspace</span><h2>{register?'Create your account':'Welcome back'}</h2><p>{register?'Save inspections and revisit reports anytime.':'Sign in to pick up where you left off.'}</p></div>
      <form onSubmit={submit} className="auth-form">
        <label>Email address<span className="input-wrap"><UserRound size={17}/><input autoComplete="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"/></span></label>
        <label>Password<span className="input-wrap"><LockKeyhole size={17}/><input autoComplete={register?'new-password':'current-password'} type={showPassword?'text':'password'} required minLength={8} maxLength={128} value={password} onChange={e=>{setPassword(e.target.value);setError('');}} placeholder="At least 8 characters"/><button className="password-toggle" type="button" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <AnimatePresence initial={false}>{register&&<motion.label className="confirm-password-field" key="confirm-password" initial={reduced?false:{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={reduced?undefined:{opacity:0,height:0}} transition={reduced?{duration:0}:transition}>Confirm password<span className="input-wrap"><LockKeyhole size={17}/><input autoComplete="new-password" type={showConfirmPassword?'text':'password'} required minLength={8} maxLength={128} value={confirmPassword} onChange={e=>{setConfirmPassword(e.target.value);setError('');}} placeholder="Enter your password again"/><button className="password-toggle" type="button" aria-label={showConfirmPassword?'Hide confirm password':'Show confirm password'} aria-pressed={showConfirmPassword} onClick={()=>setShowConfirmPassword(!showConfirmPassword)}>{showConfirmPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></motion.label>}</AnimatePresence>
        {error&&<ErrorNotice>{error}</ErrorNotice>}
        <motion.button whileHover={reduced?undefined:{y:-1}} whileTap={reduced?undefined:{scale:.99}} disabled={busy} className="button-primary auth-submit">{busy?<><LoaderCircle className="spin" size={17}/> Please wait</>:<>{register?'Create account':'Sign in'}<ArrowRight size={17}/></>}</motion.button>
      </form>
      <div className="auth-switch">{register?'Already have an account?':'New to RepoDoctor?'} <button onClick={()=>{setRegister(!register);setError('');setConfirmPassword('');setShowConfirmPassword(false);}}>{register?'Sign in':'Create account'}</button></div>
      <div className="auth-foot"><ShieldCheck size={14}/> Your account credentials are protected</div>
    </motion.section>
    <div className="auth-footer">RepoDoctor <span>·</span> Repository readiness, clearly explained</div>
  </main>;
}

function ScoreRing({score}){
  const reduced=useReducedMotion();
  const numeric=typeof score==='number'&&Number.isFinite(score);
  const value=numeric?Math.max(0,Math.min(100,score)):0;
  const spring=useSpring(0,{stiffness:reduced?1000:70,damping:reduced?100:18});
  const rounded=useTransform(spring,v=>Math.round(v));
  const [display,setDisplay]=useState(numeric?(reduced?value:0):null);
  useEffect(()=>{if(!numeric){setDisplay(null);return;} if(reduced){spring.set(value);setDisplay(value);return;} spring.set(value);const unsub=rounded.on('change',setDisplay);return unsub;},[numeric,value,reduced,spring,rounded]);
  return <div className="score-ring" aria-label={numeric?`Readiness score ${value} out of 100`:'Readiness score unavailable'}>
    <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="ring-track" cx="60" cy="60" r="52"/><motion.circle className="ring-progress" cx="60" cy="60" r="52" initial={false} animate={{pathLength:numeric?value/100:0}} transition={reduced?{duration:0}:transition}/></svg>
    <div className="ring-label"><strong>{numeric?(display??0):'—'}</strong><span>out of 100</span></div>
  </div>;
}

function AnimatedNumber({value}){
  const reduced=useReducedMotion();
  const numeric=typeof value==='number'&&Number.isFinite(value);
  const spring=useSpring(numeric&&!reduced?0:(numeric?value:0),{stiffness:reduced?1000:85,damping:reduced?100:22});
  const rounded=useTransform(spring,v=>Math.round(v));
  const [display,setDisplay]=useState(numeric?(reduced?value:0):null);
  useEffect(()=>{if(!numeric){setDisplay(null);return;}if(reduced){spring.set(value);setDisplay(value);return;}spring.set(value);return rounded.on('change',setDisplay);},[numeric,value,reduced,spring,rounded]);
  return <>{numeric?(display??0):'—'}</>;
}

function StatCard({icon:Icon,label,value,detail,tone='violet',delay=0}){
  const reduced=useReducedMotion();
  return <SpotlightCard as={motion.div} className="stat-card glass-card" variants={listMotion} whileHover={reduced?undefined:{y:-3}} transition={{...transition,delay}}>
    <div className={'stat-icon '+tone}><Icon size={18}/></div><span className="stat-label">{label}</span><strong className="stat-value"><AnimatedNumber value={value}/></strong><small>{detail}</small>
  </SpotlightCard>;
}

function Result({report}){
  const reduced=useReducedMotion();
  const ds=report.dependencies?.items||[];
  const outdated=ds.filter(d=>d.status==='outdated').length, unavailable=ds.filter(d=>d.status==='unavailable').length;
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[expandedCheck,setExpandedCheck]=useState(null);
  const filtered=ds.filter(d=>(filter==='all'||d.status===filter)&&`${d.name} ${d.project} ${d.version||d.declared} ${d.latest||''}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <motion.section className="result" key={report.id||report.scannedAt} initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={transition}>
    <div className="section-heading report-heading"><div><span className="eyebrow"><span className="live-dot"/> Inspection complete</span><h2>{report.repository.name}</h2><a className="external-link" href={report.repository.url} target="_blank" rel="noreferrer"><GitBranch size={15}/> View repository <ExternalLink size={13}/></a></div><div className="scan-date"><Clock3 size={14}/>{new Date(report.scannedAt).toLocaleString()}</div></div>
    <motion.div className="stats-grid" variants={{hidden:{},show:{transition:{staggerChildren:reduced?0:.07}}}} initial="hidden" animate="show">
      <SpotlightCard as={motion.div} className="score-card glass-card" variants={listMotion}><ScoreRing score={report.score}/><div className="score-copy"><span className="eyebrow">Setup readiness</span><h3>{typeof report.score==='number'?'Your repository snapshot':'Not enough evidence'}</h3><p><AnimatedNumber value={report.earned}/> earned <span>/</span> <AnimatedNumber value={report.possible}/> applicable points</p><small>Setup assessment, not a security or runtime audit</small></div></SpotlightCard>
      <StatCard icon={FileCode2} label="Files inspected" value={report.fileCount} detail={`${report.projects.length} npm ${report.projects.length===1?'project':'projects'}`} delay={.06}/>
      <StatCard icon={ArrowUpRight} label="Outdated dependencies" value={outdated} detail={`${unavailable} unavailable · ${ds.length} assessed`} tone={outdated?'amber':'green'} delay={.12}/>
    </motion.div>
    {report.notes?.length>0&&<div className="notice glass-card"><div className="notice-title"><AlertCircle size={17}/> Coverage notes</div><ul>{report.notes.map((n,i)=><li key={i}>{n}</li>)}</ul></div>}
    <div className="report-grid">
      <SpotlightCard as="section" className="panel glass-card"><div className="panel-heading"><div><span className="eyebrow">Readiness</span><h3>Setup checks</h3></div><span className="panel-count">{report.checks.length} checks</span></div>
        <motion.div className="checks-list" variants={{hidden:{},show:{transition:{staggerChildren:reduced?0:.045}}}} initial="hidden" animate="show">
          {report.checks.map(c=><motion.div className={`check-row ${expandedCheck===c.id?'expanded':''}`} key={c.id} variants={listMotion} layout><div className="check-indicator">{c.status==='pass'?<Check size={15}/>:c.status==='warn'?<AlertCircle size={15}/>:<span/>}</div><div className="check-copy"><button className="check-toggle" aria-expanded={expandedCheck===c.id} aria-controls={`check-detail-${c.id}`} onClick={()=>setExpandedCheck(expandedCheck===c.id?null:c.id)}><strong>{c.label}</strong><ChevronDown size={15}/></button><AnimatePresence initial={false}>{expandedCheck===c.id&&<motion.div id={`check-detail-${c.id}`} className="check-detail" initial={reduced?false:{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={reduced?undefined:{height:0,opacity:0}} transition={reduced?{duration:0}:transition}><p>{c.evidence}</p>{c.recommendation&&<span>{c.recommendation}</span>}</motion.div>}</AnimatePresence></div><div className="check-meta"><Status value={c.status}/><small>{c.weight} pts</small></div></motion.div>)}
        </motion.div>
      </SpotlightCard>
      <aside className="side-stack">
        <section className="panel glass-card"><div className="panel-heading"><div><span className="eyebrow">Next steps</span><h3>Recommendations</h3></div><div className="panel-icon"><Sparkles size={17}/></div></div>
          {report.checks.some(c=>c.recommendation)?<ol className="actions">{report.checks.filter(c=>c.recommendation).map((c,i)=><li key={c.id}><span>{String(i+1).padStart(2,'0')}</span>{c.recommendation}</li>)}</ol>:<div className="inline-empty"><Check size={17}/><p>No warnings in assessed checks.</p></div>}
        </section>
        <section className="panel glass-card"><div className="panel-heading"><div><span className="eyebrow">Discovered</span><h3>npm projects</h3></div><Package size={17} className="subtle-icon"/></div>
          {report.projects.length?report.projects.map(p=><code className="project-path" key={p}><Terminal size={14}/>{p}</code>):<div className="inline-empty"><FileCode2 size={16}/><p>No readable npm manifests found.</p></div>}
        </section>
      </aside>
    </div>
    <SpotlightCard as="section" className="panel glass-card dependency-panel"><div className="panel-heading dependency-heading"><div><span className="eyebrow">Package intelligence</span><h3>Direct dependencies</h3><p>Exact locked or declared versions compared with the npm registry. Nothing is installed or updated.</p></div><span className="panel-count">{ds.length} packages</span></div>
      {ds.length>0&&<div className="dependency-tools"><label className="search-field"><Search size={16}/><input aria-label="Search dependencies" placeholder="Search packages or projects" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}</label><label className="filter-field"><Filter size={15}/><select aria-label="Filter dependency status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="current">Current</option><option value="outdated">Outdated</option><option value="unavailable">Unavailable</option></select></label></div>}
      {ds.length===0?<div className="empty-state compact"><div className="empty-icon"><Package size={20}/></div><strong>No dependency data</strong><p>No direct npm dependency entries were available for this report.</p></div>:filtered.length===0?<div className="empty-state compact"><div className="empty-icon"><Search size={20}/></div><strong>No matching dependencies</strong><p>Try a different search or status filter.</p><button className="button-quiet" onClick={()=>{setQuery('');setFilter('all');}}>Clear filters</button></div>:<div className="table-scroll"><table><thead><tr><th>Package / project</th><th>Installed version</th><th>Latest</th><th>Status</th></tr></thead><motion.tbody initial="hidden" animate="show" variants={{hidden:{},show:{transition:{staggerChildren:reduced?0:.025}}}}>{filtered.map(d=><motion.tr key={d.project+'|'+d.name} variants={listMotion}><td><strong className="package-name">{d.name}</strong><small>{d.project}</small></td><td>{d.version||d.declared}<small>{d.source}</small></td><td>{d.latest||'—'}</td><td><Status value={d.status}/>{d.reason&&<small className="reason">{d.reason}</small>}</td></motion.tr>)}</motion.tbody></table></div>}
    </SpotlightCard>
  </motion.section>;
}

function ScanLoader({reduced}){
  return <motion.div className="scan-loader" role="status" aria-live="polite" initial={reduced?false:{opacity:0,y:6}} animate={{opacity:1,y:0}}><div className="loader-orb"><motion.span animate={reduced?undefined:{rotate:360}} transition={{duration:2.4,repeat:Infinity,ease:'linear'}}><Activity size={23}/></motion.span></div><div><strong>Inspecting repository</strong><p>Gathering repository evidence and checking dependencies…</p></div><LoaderCircle className={reduced?'':'spin'} size={18}/></motion.div>;
}

function ReportSkeleton(){
  return <motion.section className="report-skeleton" aria-label="Loading scan report" initial={{opacity:0}} animate={{opacity:1}} transition={transition}>
    <div className="skeleton-stats"><div className="skeleton-card glass-card"/><div className="skeleton-card glass-card"/><div className="skeleton-card glass-card"/></div>
    <div className="skeleton-panels"><div className="skeleton-panel glass-card"><i/><i/><i/><i/><i/></div><div className="skeleton-panel glass-card"><i/><i/><i/></div></div>
    <div className="skeleton-table glass-card"><div className="skeleton-table-head"/>{[1,2,3,4].map(n=><div className="skeleton-table-row" key={n}><i/><i/><i/><i/></div>)}</div>
  </motion.section>;
}

function ScanSuccess(){
  const reduced=useReducedMotion();
  return <motion.div className="scan-success" role="status" initial={reduced?false:{opacity:0,y:8,scale:.98}} animate={{opacity:1,y:0,scale:1}} transition={transition}>
    <motion.span className="success-icon" initial={reduced?false:{scale:.65}} animate={{scale:1}} transition={reduced?{duration:0}:{type:'spring',stiffness:300,damping:18}}><motion.svg viewBox="0 0 24 24" aria-hidden="true"><motion.path d="m6 12 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" initial={reduced?false:{pathLength:0}} animate={{pathLength:1}} transition={reduced?{duration:0}:{duration:.35,delay:.08}}/></motion.svg></motion.span>
    <span><strong>Scan complete</strong><small>Report generated from repository evidence.</small></span><Check className="success-trailing" size={16}/>
  </motion.div>;
}

function HistoryView({history,busy,error,onOpen,onInspect}){
  const reduced=useReducedMotion();
  return <motion.section key="history" className="history-view" initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:-8}} transition={transition}>
    <div className="section-heading"><div><span className="eyebrow">Your workspace</span><h1>Scan history</h1><p>Pick up where you left off with your saved repository reports.</p></div><span className="history-total"><History size={15}/>{history.length} saved</span></div>
    {error&&<ErrorNotice>{error}</ErrorNotice>}
    {busy?<div className="history-list" aria-label="Loading scan history">{[1,2,3].map(n=><div className="history-skeleton glass-card" key={n}><div className="skeleton-icon"/><div className="skeleton-lines"><i/><i/></div><i className="skeleton-score"/></div>)}</div>:history.length?<motion.div className="history-list" variants={{hidden:{},show:{transition:{staggerChildren:reduced?0:.06}}}} initial="hidden" animate="show">
      {history.map(r=><motion.button className="history-row glass-card" key={r.id} variants={listMotion} whileHover={reduced?undefined:{x:3}} onClick={()=>onOpen(r.id)}><div className="history-repo-icon"><GitBranch size={18}/></div><div className="history-info"><strong>{r.repository.name}</strong><small><Clock3 size={13}/>{new Date(r.scannedAt).toLocaleString()}<span>·</span>{r.repository.language||'Repository'}</small></div><div className="history-score"><span>{r.score??'—'}<small>/100</small></span><ChevronRight size={17}/></div></motion.button>)}
    </motion.div>:<div className="empty-state glass-card"><div className="empty-icon"><History size={23}/></div><span className="eyebrow">A clean slate</span><h3>No saved scans yet</h3><p>Inspect a public GitHub repository and its report will appear here.</p><button className="button-primary" onClick={onInspect}>Inspect a repository<ArrowRight size={16}/></button></div>}
  </motion.section>;
}

function App(){
  const reduced=useReducedMotion();
  const [session,setSession]=useState(getSession),[view,setView]=useState('scan'),[url,setUrl]=useState(''),[report,setReport]=useState(null),[history,setHistory]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[scanSuccess,setScanSuccess]=useState(false);
  function login(data){sessionStorage.setItem('repodoctor-session',JSON.stringify(data));setSession(data);}
  function logout(){sessionStorage.removeItem('repodoctor-session');setSession(null);setReport(null);setHistory([]);setView('scan');setError('');setUrl('');}
  async function authorized(path,opts){try{return await request(path,{...opts,token:session.token});}catch(e){if(e.status===401)logout();throw e;}}
  async function loadHistory(){setBusy(true);setError('');try{setHistory(await authorized('/scans'));}catch(e){setError(e.message);}finally{setBusy(false);}}
  useEffect(()=>{if(session&&view==='history')loadHistory();},[view,session]);
  async function scan(e){e.preventDefault();setBusy(true);setError('');setScanSuccess(false);setReport(null);try{setReport(await authorized('/scans',{method:'POST',body:{url}}));setScanSuccess(true);}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function open(id){setBusy(true);setError('');setScanSuccess(false);try{setReport(await authorized('/scans/'+id));setView('scan');}catch(e){setError(e.message);}finally{setBusy(false);}}
  if(!session)return <Auth onLogin={login}/>;
  return <div className="app-shell">
    <aside className="sidebar"><Brand/><div className="side-label">Workspace</div><nav className="side-nav" aria-label="Main navigation">
      <button className={view==='scan'?'active':''} disabled={busy} onClick={()=>{setView('scan');setError('');}}>{view==='scan'&&<motion.span className="nav-layout-indicator" layoutId="nav-layout-indicator" transition={transition}/>}<LayoutDashboard size={17}/>Inspector<span className="nav-indicator"/></button>
      <button className={view==='history'?'active':''} disabled={busy} onClick={()=>setView('history')}>{view==='history'&&<motion.span className="nav-layout-indicator" layoutId="nav-layout-indicator" transition={transition}/>}<History size={17}/>Scan history</button>
    </nav><div className="sidebar-bottom"><div className="safety-card"><div><ShieldCheck size={16}/><strong>Safe by design</strong></div><p>Static analysis. No repository code is executed.</p></div><div className="sidebar-version"><span className="online-dot"/>Repository analysis</div></div></aside>
    <div className="app-main"><header className="topbar"><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><strong>{view==='history'?'Scan history':'Inspector'}</strong></div><div className="topbar-account"><div className="avatar">{(session.email||'U').slice(0,1).toUpperCase()}</div><span>{session.email}</span><button className="icon-button signout" title="Sign out" aria-label="Sign out" disabled={busy} onClick={logout}><LogOut size={17}/></button></div></header>
      <main className="content"><AnimatePresence mode="wait" initial={false}>
        {view==='scan'?<motion.div key="scan" className="scan-view" initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:-6}} transition={transition}>
          <div className="section-heading"><div><span className="eyebrow">Repository intelligence</span><h1>Repository inspector</h1><p>Understand setup readiness before you clone, install, or run.</p></div><div className="privacy-chip"><ShieldCheck size={15}/> Read-only analysis</div></div>
          <SpotlightCard as="section" className={`scanner-card glass-card ${busy?'scanning':''}`}><div className="scanner-decoration"><div className="scanner-glow"/><div className="scanner-icon"><GitBranch size={24}/></div></div><div className="scanner-copy"><span className="eyebrow">Start an inspection</span><h2>What are we looking at today?</h2><p>Enter a public GitHub repository URL. We’ll review its setup files and direct npm dependencies — without running its code.</p>
            <form onSubmit={scan} className="scan-form"><div className="url-input"><GitBranch size={18}/><input aria-label="Public GitHub repository URL" type="url" required placeholder="https://github.com/owner/repository" value={url} onChange={e=>setUrl(e.target.value)}/></div><motion.button whileHover={reduced?undefined:{y:-1}} whileTap={reduced?undefined:{scale:.99}} className="button-primary" disabled={busy}>{busy?<><LoaderCircle className="spin" size={17}/>Inspecting</>:<>Inspect repository<ArrowRight size={17}/></>}</motion.button></form>
            <div className="scanner-trust"><span><Check size={13}/> Public repositories</span><span><Check size={13}/> No code execution</span><span><Check size={13}/> Evidence-based results</span></div>
          </div>{busy&&<motion.div className="scan-beam" aria-hidden="true" initial={{y:'-105%'}} animate={{y:'350%'}} transition={reduced?{duration:0}:{duration:1.9,repeat:Infinity,ease:'linear'}}/>}</SpotlightCard>
          {busy&&<ScanLoader reduced={reduced}/>}
          {busy&&<ReportSkeleton/>}
          {scanSuccess&&!busy&&report&&<ScanSuccess/>}
          {error&&<ErrorNotice>{error}</ErrorNotice>}
          {!report&&!busy&&!error&&<div className="welcome-strip"><div className="welcome-mark"><Sparkles size={17}/></div><div><strong>Clear signals, not guesswork.</strong><p>Each finding includes its evidence. Missing data stays unavailable instead of being inferred.</p></div><ArrowDownRight size={17}/></div>}
          {report&&<Result report={report}/>}
        </motion.div>:<HistoryView history={history} busy={busy} error={error} onOpen={open} onInspect={()=>{setView('scan');setError('');}}/>}
      </AnimatePresence></main><footer className="app-footer"><span>RepoDoctor</span><span>·</span><span>Static repository analysis</span><span className="footer-spacer"/><span><ShieldCheck size={13}/> Your code stays yours</span></footer>
    </div>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
