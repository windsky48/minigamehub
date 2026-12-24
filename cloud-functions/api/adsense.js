import {json,read,isAdmin} from '../../server/account.mjs';

// Future manual AdSense slots should request this before loading any ad scripts.
export async function onRequestGet(context){
  const {env}=context;
  const player=await read(context,'player');
  const publisher=env.ADSENSE_CLIENT, slot=env.ADSENSE_SLOT;
  if(isAdmin(env,player?.sub) || !/^ca-pub-\d{16}$/.test(publisher) || !/^\d{10}$/.test(slot))
    return json({enabled:false});
  return json({enabled:true,publisher,slot});
}
