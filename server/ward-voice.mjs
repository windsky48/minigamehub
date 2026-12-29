import agora from 'agora-token';
import { createHash } from 'node:crypto';

const tokenLifetime = 15 * 60;
const hexCredential = /^[a-f\d]{32}$/i;
const providerPrefix = {agora:'AGORA',shengwang:'SHENGWANG'};

function credentials(env,provider){
 const prefix=Object.hasOwn(providerPrefix,provider)?providerPrefix[provider]:null;
 if(!prefix)return null;
 const appId=env[prefix+'_APP_ID']?.trim();
 const certificate=env[prefix+'_APP_CERTIFICATE']?.trim();
 if(!hexCredential.test(appId)||!hexCredential.test(certificate))return null;
 return {appId,certificate};
}

export const isWardVoiceConfigured=(env,provider)=>Boolean(credentials(env,provider));

export function issueWardVoice(env,provider,channel,uid){
 const config=credentials(env,provider);
 if(!config)return null;
 const {appId,certificate}=config;
 const token=agora.RtcTokenBuilder.buildTokenWithUserAccount(
  appId,certificate,channel,uid,agora.RtcRole.PUBLISHER,tokenLifetime,tokenLifetime
 );
 return {appId,provider,channel,uid,token,expiresAt:Date.now()+tokenLifetime*1000};
}

export const availableVoiceProviders=env=>Object.keys(providerPrefix).filter(provider=>isWardVoiceConfigured(env,provider));

export function voiceCredentials(env,{provider,epoch,code,account}){
 const channel=`ward-${code}-${epoch}`;
 const uid=createHash('sha256').update(code+':'+account).digest('hex').slice(0,48);
 const credentials=issueWardVoice(env,provider,channel,uid);
 return credentials&&{...credentials,epoch};
}
