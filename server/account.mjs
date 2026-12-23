import * as oidc from 'openid-client';
import { SignJWT, jwtVerify } from 'jose';
import { createHash } from 'node:crypto';

const options = { 'Cache-Control': 'private, no-store' };
export const json = (value, status = 200) => Response.json(value, {status, headers: options});
function secret(env) {
  if (!env.SESSION_SECRET || Buffer.byteLength(env.SESSION_SECRET) < 32) throw Error('Invalid session configuration');
  return Buffer.from(env.SESSION_SECRET);
}
async function cookie(env, purpose, claims, seconds) {
  const token = await new SignJWT(claims).setProtectedHeader({alg:'HS256'}).setAudience(purpose)
    .setExpirationTime(Math.floor(Date.now()/1000)+seconds).sign(secret(env));
  return '__Host-'+purpose+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds;
}
export async function read(context, purpose) {
  const prefix = '__Host-'+purpose+'=';
  const value = (context.request.headers.get('cookie') || '').split(/;\s*/).find(v=>v.startsWith(prefix));
  if (!value) return null;
  try { return (await jwtVerify(value.slice(prefix.length), secret(context.env), {audience:purpose, algorithms:['HS256']})).payload; }
  catch { return null; }
}
export async function auth(context) {
  const {request,env} = context;
  const url = new URL(request.url);
  const action = url.pathname.split('/').pop();
  if (action==='me') {
    const session = await read(context,'player');
    return json(session ? {name:session.name, id:session.sub} : null);
  }
  const site = new URL(env.SITE_URL).origin;
  if (action==='logout') {
    if(request.method!=='POST' || request.headers.get('origin')!==site) return json(null,403);
    return new Response(null,{status:303,headers:{...options,Location:'/', 'Set-Cookie':'__Host-player=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0'}});
  }
  const config = await oidc.discovery(new URL(env.CASDOOR_ENDPOINT),env.CASDOOR_CLIENT_ID,env.CASDOOR_CLIENT_SECRET);
  const redirect_uri = site+'/api/auth/callback';
  if(action==='login') {
    const verifier = oidc.randomPKCECodeVerifier(), state = oidc.randomState(), nonce = oidc.randomNonce();
    const back = new URL(url.searchParams.get('returnTo') || '/',site);
    const location = oidc.buildAuthorizationUrl(config,{redirect_uri,scope:'openid profile',response_type:'code',state,nonce,
      code_challenge_method:'S256',code_challenge:await oidc.calculatePKCECodeChallenge(verifier)});
    return new Response(null,{status:302,headers:{...options,Location:location.href,'Set-Cookie':await cookie(env,'login',{state,nonce,verifier,back:back.origin===site?back.href:site},600)}});
  }
  const flow = await read(context,'login');
  if(action!=='callback' || !flow) return json('登录已过期，请重新登录',400);
  const tokens = await oidc.authorizationCodeGrant(config,new URL(redirect_uri+url.search),{
    expectedState:flow.state,expectedNonce:flow.nonce,pkceCodeVerifier:flow.verifier,idTokenExpected:true});
  const claims = tokens.claims();
  if (env.CASDOOR_ORGANIZATION && claims.owner !== env.CASDOOR_ORGANIZATION) return json('账号组织不匹配',403);
  const sub = createHash('sha256').update(JSON.stringify([claims.iss,claims.sub])).digest('hex');
  const headers = new Headers({...options,Location:flow.back});
  headers.append('Set-Cookie',await cookie(env,'player',{sub,name:String(claims.name || claims.preferred_username || '玩家').slice(0,80)},604800));
  headers.append('Set-Cookie','__Host-login=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0');
  return new Response(null,{status:302,headers});
}
