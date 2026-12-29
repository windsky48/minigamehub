import { getStore } from '@edgeone/pages-blob';
import { json, read } from '../../server/account.mjs';
import { withDatabase } from '../../server/database.mjs';
import { readLimitedText } from '../../server/request-body.mjs';
import games from '../../shared/save-games.json' with {type:'json'};

const heartbeat = `
INSERT INTO public.hub_play_time AS activity (player,game,session,last_seen)
VALUES ($1,$2,$3,clock_timestamp())
ON CONFLICT (player) DO UPDATE SET
  milliseconds_by_game=CASE WHEN activity.game=EXCLUDED.game
    AND activity.session=EXCLUDED.session
    AND EXCLUDED.last_seen-activity.last_seen<=interval '35 seconds'
    THEN jsonb_set(activity.milliseconds_by_game,ARRAY[EXCLUDED.game],
      to_jsonb(COALESCE((activity.milliseconds_by_game->>EXCLUDED.game)::bigint,0)
        + FLOOR(EXTRACT(EPOCH FROM (EXCLUDED.last_seen-activity.last_seen))*1000)::bigint))
    ELSE activity.milliseconds_by_game END,
  game=EXCLUDED.game, session=EXCLUDED.session, last_seen=EXCLUDED.last_seen
WHERE EXCLUDED.last_seen>=activity.last_seen+interval '10 seconds'`;

export async function onRequest(context) {
  let operation='session';
  try {
    const {request,env}=context;
    const player=await read(context,'player');
    if(!player) return json(null,401);
    if(request.headers.get('x-player')!==player.sub) return json(null,403);
    const game=new URL(request.url).searchParams.get('game');
    if(!games.includes(game)) return json(null,400);
    if(request.method==='GET'){
      operation='legacy-time-blob';
      const store=getStore({name:'player-library',consistency:'strong'});
      const prefix=player.sub+'/'+game+'/minutes/';
      operation='time-read';
      const [{blobs},{rows}]=await Promise.all([
        store.list({prefix}).catch(error=>{throw new Error('legacy-time-blob',{cause:error});}),
        withDatabase(env,db=>db.query('SELECT milliseconds_by_game->>($2::text) AS milliseconds FROM public.hub_play_time WHERE player=$1',[player.sub,game]))
          .catch(error=>{throw new Error('time-database',{cause:error});})
      ]);
      return json(blobs.length+Math.floor(Number(rows[0]?.milliseconds ?? 0)/60000));
    }
    if(request.method!=='PUT' || request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json(null,403);
    operation='request-body';
    const raw=await readLimitedText(request,256);
    if(raw===null) return json(null,413);
    let body;
    try { body=JSON.parse(raw); } catch { return json(null,400); }
    if(typeof body?.session!=='string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(body.session)) return json(null,400);
    operation='time-database';
    await withDatabase(env,db=>db.query(heartbeat,[player.sub,game,body.session]));
    return json(true);
  } catch(error) {
    const phase=operation==='time-read'&&['legacy-time-blob','time-database'].includes(error?.message)?error.message:operation;
    const failure=phase===operation?error:error.cause;
    console.error('time request failed',phase,failure?.code ?? failure?.statusCode ?? failure?.name);
    return json({error:'计时服务暂不可用'},503);
  }
}
