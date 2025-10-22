/**
 * FIREneXus API Stub — Node/Express
 * Endpoints: POST /auth/prepare, GET /sessions/me, POST /events
 * JWT: RS256 with Base64-encoded PEM keys from env
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import dotenv from 'dotenv';
dotenv.config();
const app = express();
app.use(helmet());
app.use(cors({ origin: [process.env.WEBSITE_BASE, process.env.CITY_BASE], credentials: false }));
app.use(express.json());
const CFG = {
  PORT: Number(process.env.PORT || 8080),
  API_BASE: process.env.API_BASE || 'http://localhost:8080',
  CITY_BASE: process.env.CITY_BASE || 'http://localhost:5173',
  WEBSITE_BASE: process.env.WEBSITE_BASE || 'http://localhost:5173',
  ISS: process.env.JWT_ISS || 'http://localhost:8080',
  AUD: process.env.JWT_AUD || 'http://localhost:5173',
  PREPARE_TTL: Number(process.env.JWT_TTL_SECONDS || 45),
  ACCESS_TTL: Number(process.env.JWT_ACCESS_SECONDS || 3600)
};
function readKey(b64, label){
  if(!b64){ throw new Error(`${label} missing`); }
  return Buffer.from(b64, 'base64').toString('utf8');
}
const PRIVATE_KEY = readKey(process.env.PRIVATE_KEY_B64, 'PRIVATE_KEY_B64');
const PUBLIC_KEY  = readKey(process.env.PUBLIC_KEY_B64, 'PUBLIC_KEY_B64');
const ROLES = new Set(['guest','consultant','admin']);
const SCENES = new Set(['Landing','WelcomePlaza','BizHub','InvestorLounge','SupportDesk','Marketplace','LearningHub','CommandCentre','CityHall','Onboarding']);
function safeRole(v){ return ROLES.has(v) ? v : 'guest'; }
function safeScene(v){ return SCENES.has(v) ? v : 'Landing'; }
function signJWT(payload, ttlSeconds){
  return jwt.sign(payload, PRIVATE_KEY, { algorithm: 'RS256', issuer: CFG.ISS, audience: CFG.AUD, expiresIn: ttlSeconds, keyid: 'kid-1' });
}
function verifyJWT(token){
  return jwt.verify(token, PUBLIC_KEY, { algorithms: ['RS256'], issuer: CFG.ISS, audience: CFG.AUD });
}
const buckets = new Map();
function rateLimit(windowMs=60_000, max=60){
  return (req,res,next)=>{
    const ip = (req.headers['x-forwarded-for']?.toString().split(',')[0] || req.socket.remoteAddress || 'ip').trim();
    const now = Date.now();
    const key = `${ip}`;
    const b = buckets.get(key) || { start: now, count: 0 };
    if(now - b.start > windowMs){ b.start = now; b.count = 0; }
    b.count++;
    buckets.set(key, b);
    if(b.count > max){ return res.status(429).json({ ok:false, error:'rate_limited' }); }
    next();
  };
}
app.use(rateLimit());
app.get('/health', (req,res)=> res.json({ ok:true, name:'FIREneXus Stub', ts:Date.now() }));
app.post('/auth/prepare', (req,res)=>{
  const { role:rawRole, scene:rawScene, client, nonce } = req.body || {};
  const role = safeRole(rawRole);
  const scene = safeScene(rawScene);
  const jti = nanoid(16);
  const n = nonce || nanoid(12);
  const now = Math.floor(Date.now()/1000);
  const token = signJWT({ sub:'anon', role, scene, nbf: now, jti, nonce: n }, CFG.PREPARE_TTL);
  const redirect = `${CFG.CITY_BASE}/?token=${encodeURIComponent(token)}&role=${role}&scene=${scene}&ts=${Date.now()}`;
  return res.json({ redirect, expires_in: CFG.PREPARE_TTL });
});
app.get('/sessions/me', (req,res)=>{
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : (req.query.token || '').toString();
  if(!token) return res.status(401).json({ ok:false, error:'missing_token' });
  try{
    const decoded = verifyJWT(token);
    const { sub='anon', role='guest', scene='Landing', jti, nonce, iat, exp } = decoded;
    return res.json({ ok:true, sub, role, scene, jti, nonce, iat, exp });
  }catch(e){
    return res.status(401).json({ ok:false, error:'invalid_token', detail: e.message });
  }
});
app.post('/events', (req,res)=>{
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  try{ verifyJWT(token); }catch(e){ return res.status(401).json({ ok:false, error:'invalid_token' }); }
  const { type, scene, ts, meta } = req.body || {};
  if(!type) return res.status(400).json({ ok:false, error:'missing_type' });
  return res.json({ ok:true, id:`evt_${nanoid(10)}`, type, scene, ts: ts || Date.now(), meta: meta || {} });
});
app.listen(CFG.PORT, ()=>{
  console.log(`FIREneXus API Stub running on :${CFG.PORT}`);
});
