# FIREneXus API — Easy Deploy Pack

What it does:
- `POST /auth/prepare` → short-lived entry link with JWT
- `GET /sessions/me` → verifies token and returns claims
- `POST /events` → logs in-world events

## A) Deploy on Render (quick)
1) Create a Web Service in Render.
2) Use Node 20; build: `npm ci`; start: `npm start`.
3) Add env vars from `.env.example`. Paste PRIVATE_KEY_B64 + PUBLIC_KEY_B64.
4) Deploy. Set your website config: `const CONFIG = { apiBase: 'https://<render-url>', demo: false }`.

## B) Docker
```
docker build -t finylenexus-api .
docker run -p 8080:8080 --env-file .env finylenexus-api
```

## C) cPanel Node (if supported)
- App Root: upload files here
- Start file: `server.js`
- Copy `.env.example` → `.env`
- Restart app

## Keys
```
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
# Linux
base64 -w 0 private.pem > private.b64.txt
base64 -w 0 public.pem  > public.b64.txt
# macOS
base64 private.pem > private.b64.txt
base64 public.pem  > public.b64.txt
```
Paste into `.env`.

## Test locally
```
npm install
cp .env.example .env   # fill keys
node server.js
curl -X POST http://localhost:8080/auth/prepare -H 'Content-Type: application/json' -d '{"role":"guest","scene":"BizHub"}'
```
