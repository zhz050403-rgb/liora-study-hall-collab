// Article JSON arrives on stdin. Never pass a secret as a command-line argument.
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const site = 'https://study.jiaweidong.com';
const validId = /^\d{8}-[0-9a-f]{64}$/;
export async function submit(args, key, input, send = fetch) {
  if (!/^wr_[0-9a-f]{64}$/.test(key || '')) throw Error('未配置有效的长文专用凭据');
  if (args.length === 1 && args[0] === '--fingerprint') {
    return {digest:createHash('sha256').update(key).digest('hex')};
  }
  const preview = args[0] === '--preview' && args.length === 1;
  if (!preview && !(args[0] === '--publish' && args.length === 2 && validId.test(args[1]))) {
    throw Error('请选择 --fingerprint、--preview 或 --publish <预览编号>');
  }
  let text = '';
  for await (const part of input) {
    text += part;
    if (text.length > 512*1024) throw Error('长文请求过大');
  }
  let article;
  try { article=JSON.parse(text); } catch { throw Error('未读到单篇长文 JSON'); }
  const options = () => ({redirect:'error',signal:AbortSignal.timeout(25000)});
  const health = await send(site+'/__health',options());
  const info = await health.json();
  if (!health.ok || !info.ok || info.runtime !== 'cloudflare-workers' || info.weeklyReads !== 'append-v1') {
    throw Error('当前正式版本未确认支持长文追加');
  }
  const mode = preview ? 'preview' : 'publish';
  const res = await send(site+'/__api/weekly-reads/publish',{
    ...options(),method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({article,mode,confirm:args[1]})
  });
  if (!res.ok) throw Error('长文接口返回 HTTP '+res.status+'，请检查授权、字段与预览编号');
  const data = await res.json();
  if (data.ok !== true || !validId.test(data.id) || data.mode !== mode ||
      (preview ? data.article?.id !== data.id : data.id !== args[1] || typeof data.added !== 'boolean')) {
    throw Error('未收到可核实的长文回执，请用原内容再次预览');
  }
  return preview ? {mode,id:data.id,exists:data.exists} :
    {mode,id:data.id,added:data.added,url:site+'/weekly-reads.html#'+data.id};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.stdin.setEncoding('utf8');
    const result = await submit(process.argv.slice(2), process.env.STUDY_WEEKLY_TOKEN, process.stdin);
    console.log(JSON.stringify(result));
  } catch (e) {
    console.error(e.constructor === Error ? e.message : '连接或回执异常，未确认写入结果');
    process.exitCode = 1;
  }
}
