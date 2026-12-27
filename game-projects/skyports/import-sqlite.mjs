import { DatabaseSync } from 'node:sqlite';
import { withDatabase } from '../../server/database.mjs';

if (!process.argv[2]) throw Error('请提供旧 saves.sqlite 文件路径');
const source = new DatabaseSync(process.argv[2], {readOnly:true});
try {
  const count = await withDatabase(process.env, async db => {
    await db.query('BEGIN');
    try {
      let inserted = 0;
      for (const {id,body} of source.prepare('SELECT id,body FROM saves').iterate()) {
        const result = await db.query(
          'INSERT INTO public.skyports_saves(id,body) VALUES ($1,$2::jsonb) ON CONFLICT (id) DO NOTHING',
          [id,body]);
        if (!result.rowCount) {
          const same = await db.query('SELECT body=$2::jsonb AS matches FROM public.skyports_saves WHERE id=$1', [id,body]);
          if (!same.rows[0]?.matches) throw Error('检测到同编号不同内容的记录，已取消本次导入');
        }
        inserted += result.rowCount;
      }
      await db.query('COMMIT');
      return inserted;
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  });
  console.log('已导入记录数', count);
} finally { source.close(); }
