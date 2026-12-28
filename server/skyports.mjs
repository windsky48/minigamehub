import { randomBytes } from 'node:crypto';
import { resolveSkyportsTurn } from './skyports-rules.mjs';
import { withDatabase } from './database.mjs';

const token = () => randomBytes(18).toString('hex');
class RequestError extends Error {
  constructor(message,status=400) {
    super(message);
    this.status=status;
  }
}

function initialRoom(config) {
  const inRange=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  if (!config || typeof config.seed !== 'string' || !config.seed.trim() ||
      config.seed.length > 80 || /[<>&]/.test(config.seed) ||
      ![16,20,24,28].includes(config.size) || !inRange(config.tribe,0,14) ||
      !inRange(config.difficulty,0,3) || ![0,1].includes(config.fog) ||
      ![8,20,50,100].includes(config.crystals)) throw new RequestError('房间设置无效');
  return resolveSkyportsTurn({config});
}

export async function roomOperation(db, {op, id, key, invite, version, state, config, actions}, owner) {
  if (!['new','host','read','push','turn','join'].includes(op)) throw new RequestError('请求无效');
  const create = op === 'new' || op === 'host';
  const update = op === 'push' || op === 'turn';
  if ((op === 'new' || op === 'push') && (!Array.isArray(state?.tiles) || state.tiles.length > 784 || /[<>&]/.test(JSON.stringify(state)))) {
    throw new RequestError('存档无效，种子请避免使用 < > &');
  }
  await db.query('BEGIN');
  try {
    let row;
    if (create) {
      if (!owner) throw new RequestError('请先登录再创建云存档或房间',401);
      await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',['skyports:'+owner]);
      const {rows:[usage]}=await db.query(
        `SELECT count(*)::int AS total,
                count(*) FILTER (WHERE created_at > now()-interval '1 hour')::int AS recent
           FROM public.skyports_saves WHERE owner=$1`,[owner]);
      if (usage.total>=100 || usage.recent>=10) throw new RequestError('已达到创建配额',429);
      if (op === 'host') state=initialRoom(config);
      id = token();
      key = token();
      row = {keys:[key], version:0, turn:0, state};
      if (op === 'host') row.invite = token();
      await db.query('INSERT INTO public.skyports_saves (id,body,owner) VALUES ($1,$2,$3)', [id,row,owner]);
    } else {
      const sql = 'SELECT body FROM public.skyports_saves WHERE id=$1';
      const result = await db.query(op === 'read' ? sql : sql + ' FOR UPDATE', [id]);
      row = result.rows[0]?.body;
      if (!row) throw new RequestError('找不到记录');
      if (op === 'join') {
        if (!row.invite || invite !== row.invite) throw new RequestError('邀请码无效');
        key = token();
        row.keys.push(key);
        delete row.invite;
      }
      const seat = row.keys.indexOf(key);
      if (seat < 0) throw new RequestError('访问码无效');
      if (update) {
        if (version !== row.version) throw new RequestError('版本已变化，请重新读取');
        if (op === 'turn') {
          if (row.keys.length !== 2 || seat !== row.turn || row.state.over) throw new RequestError('暂时无法交接回合');
          if (!Array.isArray(actions) || actions.length>1024) throw new RequestError('回合操作无效');
          try { state=resolveSkyportsTurn({state:row.state,actions,seat}); }
          catch { throw new RequestError('回合包含无效操作'); }
          row.turn = 1 - seat;
        } else if (row.invite || row.keys.length !== 1) throw new RequestError('房间不能覆盖');
        row.state = state;
        row.version++;
      }
      if (op !== 'read') await db.query('UPDATE public.skyports_saves SET body=$2 WHERE id=$1', [id,row]);
    }
    await db.query('COMMIT');
    return {id,key,seat:row.keys.indexOf(key),multiplayer:!!row.invite || row.keys.length === 2,
      version:row.version,turn:row.turn,invite:row.invite,state:['read','join','host','turn'].includes(op) ? row.state : undefined};
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

export async function roomResponse(env, raw, authenticate) {
  if (Buffer.byteLength(raw) > 1500000) return {status:413, body:{error:'存档过大'}};
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') throw new RequestError('请求无效');
    const creates=['new','host'].includes(data.op);
    const owner=creates ? await authenticate?.() : undefined;
    if (creates && !owner) throw new RequestError('请先登录再创建云存档或房间',401);
    return {status:200, body:await withDatabase(env, db => roomOperation(db, data, owner))};
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof RequestError) return {status:error instanceof RequestError ? error.status : 400, body:{error:error instanceof SyntaxError ? '请求无效' : error.message}};
    return {status:503, body:{error:'浮空航纪数据库暂不可用'}};
  }
}
