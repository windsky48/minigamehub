import { randomBytes } from 'node:crypto';
import { withDatabase } from './database.mjs';

const token = () => randomBytes(18).toString('hex');
class RequestError extends Error {}

export async function roomOperation(db, {op, id, key, invite, version, state}) {
  if (!['new','host','read','push','turn','join'].includes(op)) throw new RequestError('请求无效');
  const create = op === 'new' || op === 'host';
  const update = op === 'push' || op === 'turn';
  if ((create || update) && (!Array.isArray(state?.tiles) || state.tiles.length > 784 || /[<>&]/.test(JSON.stringify(state)))) {
    throw new RequestError('存档无效，种子请避免使用 < > &');
  }
  await db.query('BEGIN');
  try {
    let row;
    if (create) {
      id = token();
      key = token();
      row = {keys:[key], version:0, turn:0, state};
      if (op === 'host') row.invite = token();
      await db.query('INSERT INTO public.skyports_saves (id,body) VALUES ($1,$2)', [id,row]);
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
          row.turn = 1 - seat;
        } else if (row.invite || row.keys.length !== 1) throw new RequestError('房间不能覆盖');
        row.state = state;
        row.version++;
      }
      if (op !== 'read') await db.query('UPDATE public.skyports_saves SET body=$2 WHERE id=$1', [id,row]);
    }
    await db.query('COMMIT');
    return {id,key,seat:row.keys.indexOf(key),multiplayer:!!row.invite || row.keys.length === 2,
      version:row.version,turn:row.turn,invite:row.invite,state:['read','join'].includes(op) ? row.state : undefined};
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

export async function roomResponse(env, raw) {
  if (Buffer.byteLength(raw) > 1500000) return {status:413, body:{error:'存档过大'}};
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') throw new RequestError('请求无效');
    return {status:200, body:await withDatabase(env, db => roomOperation(db, data))};
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof RequestError) return {status:400, body:{error:error instanceof SyntaxError ? '请求无效' : error.message}};
    return {status:503, body:{error:'浮空航纪数据库暂不可用'}};
  }
}
