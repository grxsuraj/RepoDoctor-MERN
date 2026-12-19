import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import dns from 'node:dns';
import { isIP } from 'node:net';
import {scanRepository, ScanError, parseRepository} from './scan.js';
const scrypt=promisify(scryptCallback);
const secret=process.env.JWT_SECRET;
if(!secret || secret.length<32 || secret.startsWith('replace-')) throw new Error('Set a random JWT_SECRET of at least 32 characters in server/.env.');
if(!process.env.MONGO_URI) throw new Error('Set MONGO_URI in server/.env.');
const User=mongoose.model('User',new mongoose.Schema({email:{type:String,required:true,unique:true},salt:{type:String,required:true},hash:{type:String,required:true}},{timestamps:true}));
const Report=mongoose.model('Report',new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,required:true,index:true},report:{type:mongoose.Schema.Types.Mixed,required:true}},{timestamps:true}));
// Optional per-process DNS override only for networks that block Atlas SRV resolution.
if(process.env.MONGO_DNS_SERVERS){
  const servers=process.env.MONGO_DNS_SERVERS.split(',').map(s=>s.trim());
  if(servers.some(s=>!isIP(s))) throw new Error('MONGO_DNS_SERVERS must contain only IP addresses.');
  dns.setServers(servers);
}
await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:15000});
await User.init();
console.log('MongoDB connected');
const app=express();
app.use(helmet(),cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'}),express.json({limit:'16kb'}));
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
const authLimit=rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:true,legacyHeaders:false,message:{error:'Too many authentication attempts. Try again later.'}});
const scanLimit=rateLimit({windowMs:60*1000,limit:4,standardHeaders:true,legacyHeaders:false,message:{error:'Too many scans. Wait one minute.'}});
const emailOk=e=>typeof e==='string'&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const passwordOk=p=>typeof p==='string'&&p.length>=8&&p.length<=128;
const tokenFor=user=>jwt.sign({sub:String(user._id),email:user.email},secret,{algorithm:'HS256',expiresIn:'2h'});
function auth(req,res,next){
  try{
    const token=req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
    const payload=jwt.verify(token,secret,{algorithms:['HS256']});
    if(!mongoose.isValidObjectId(payload.sub)) throw new Error();
    req.userId=payload.sub;
    next();
  }catch{res.status(401).json({error:'Sign in again to continue.'});}
}
app.get('/api/health',(_req,res)=>res.json({status:'ok',database:mongoose.connection.readyState===1?'connected':'unavailable'}));
app.post('/api/auth/register',authLimit,wrap(async(req,res)=>{
  const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'';
  const password=req.body?.password;
  if(!emailOk(email)||!passwordOk(password)) return res.status(400).json({error:'Enter a valid email and a password of 8–128 characters.'});
  const salt=randomBytes(16).toString('hex');
  const hash=(await scrypt(password,salt,64)).toString('hex');
  let user;
  try{user=await User.create({email,salt,hash});}catch(error){if(error.code===11000)return res.status(409).json({error:'Email already registered.'});throw error;}
  res.status(201).json({token:tokenFor(user),email});
}));
app.post('/api/auth/login',authLimit,wrap(async(req,res)=>{
  const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'';
  const password=req.body?.password;
  if(!emailOk(email)||!passwordOk(password))return res.status(401).json({error:'Incorrect email or password.'});
  const user=await User.findOne({email});
  const candidate=await scrypt(password,user?.salt||'dummy-salt-for-timing',64);
  if(!user||!timingSafeEqual(candidate,Buffer.from(user.hash,'hex')))return res.status(401).json({error:'Incorrect email or password.'});
  res.json({token:tokenFor(user),email});
}));
app.post('/api/scans',auth,scanLimit,wrap(async(req,res)=>{
  if(typeof req.body?.url!=='string'||req.body.url.length>350)throw new ScanError('Enter a public GitHub repository URL.',400);
  parseRepository(req.body.url);
  const report=await scanRepository(req.body.url,{token:process.env.GITHUB_TOKEN});
  const doc=await Report.create({user:req.userId,report});
  res.status(201).json({id:doc.id,...report});
}));
app.get('/api/scans',auth,wrap(async(req,res)=>{
  const docs=await Report.find({user:req.userId}).sort({createdAt:-1}).limit(50).select('report.repository report.score report.scannedAt').lean();
  res.json(docs.map(d=>({id:String(d._id),...d.report})));
}));
app.get('/api/scans/:id',auth,wrap(async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))return res.status(404).json({error:'Report not found.'});
  const found=await Report.findOne({_id:req.params.id,user:req.userId}).lean();
  if(!found)return res.status(404).json({error:'Report not found.'});
  res.json({id:String(found._id),...found.report});
}));
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found.'}));
app.use((error,_req,res,_next)=>{
  if(error instanceof ScanError)return res.status(error.status).json({error:error.message});
  if(error.type==='entity.parse.failed')return res.status(400).json({error:'Invalid JSON.'});
  if(error.type==='entity.too.large')return res.status(413).json({error:'Request is too large.'});
  console.error('Request failed:',error.name);
  res.status(500).json({error:'Unexpected server error. Please try again.'});
});
app.listen(Number(process.env.PORT||5000),()=>console.log('RepoDoctor API listening on port '+(process.env.PORT||5000)));
