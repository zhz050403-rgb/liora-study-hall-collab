// Run the official workflow remotely. The developer only needs GitHub access.
import { spawnSync } from 'node:child_process';
import { appendFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { branch, repo, checkout, checkLive, inspectBuild, production, release } from './collab.mjs';

const workflow = 'study-hall.yml';
const root = fileURLToPath(new URL('../', import.meta.url));
const ensure = (ok, reason) => { if (!ok) throw Error(reason); };
const operation = mode => ensure(['check','deploy'].includes(mode),'请选择 check 或 deploy');
const valid = sha => /^[0-9a-f]{40}$/.test(sha);

export function request(tree, mode) {
  operation(mode);
  const commit = tree.head();
  ensure(valid(commit),'未找到完整的提交号');
  tree.verify(commit,tree.fetchBase(),true);
  return {ref:branch,inputs:{operation:mode,commit}};
}

export function job(env) {
  ensure(env.GITHUB_ACTIONS==='true' && env.GITHUB_EVENT_NAME==='workflow_dispatch' &&
    env.GITHUB_RUN_ATTEMPT==='1' && env.GITHUB_REPOSITORY===repo &&
    env.GITHUB_REPOSITORY_ID==='1450905994' && env.GITHUB_REPOSITORY_OWNER_ID==='255896455' &&
    ['255896455','191439069'].includes(env.GITHUB_ACTOR_ID) && env.GITHUB_ACTOR &&
    env.GITHUB_TRIGGERING_ACTOR===env.GITHUB_ACTOR, '运行来源或发起人不符合发布规则');
  const mode=env.STUDY_OPERATION, commit=env.GITHUB_SHA;
  operation(mode);
  ensure(env.GITHUB_REF==='refs/heads/'+branch && valid(commit) &&
    (env.STUDY_COMMIT==='' || env.STUDY_COMMIT===commit),'分支或提交与发起时不符');
  return {mode,commit};
}

export function execute(tree, service, {mode,commit}) {
  operation(mode);
  if (mode==='check') return inspectBuild(tree,service,commit);
  // Use the fresh production deployment ID, then re-check before and after the build.
  const before=checkLive(tree,service,commit);
  ensure(before.id,'未查到生效的正式部署');
  release(tree,service,commit,before.id);
  return '已发布并验证正式站，提交 '+commit;
}

async function runJob() {
  const task=job(process.env);
  const token=process.env.STUDY_HALL_WORKER_TOKEN;
  delete process.env.STUDY_HALL_WORKER_TOKEN;
  delete process.env.CLOUDFLARE_API_TOKEN;
  ensure(token,'缺少学习小屋专用 Actions secret');
  // Only the scoped Cloudflare calls use this credential, never git, tests or build scripts.
  const service=production(root,token);
  await service.checkSchedule(task.mode==="deploy");
  const result=execute(checkout(root),service,task);
  if (task.mode==='deploy') await service.checkSchedule();
  console.log(result);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## 学习小屋\n\n'+result+'\n\n[正式站健康检查](https://study.jiaweidong.com/__health)\n');
}

function api(path, body) {
  const args=['api','--hostname','github.com','-H','X-GitHub-Api-Version: 2026-03-10',
    'repos/'+repo+'/actions/'+path];
  if (body) args.push('--method','POST','--input','-');
  const r=spawnSync('gh',args,{cwd:root,encoding:'utf8',timeout:30000,input:body && JSON.stringify(body)});
  const hint=body?'请检查 GitHub CLI 登录及 Actions 运行记录，未确认前不要重复发起':'请在上方链接确认运行结果';
  ensure(r.status===0,hint);
  try { return JSON.parse(r.stdout); } catch { throw Error(hint); }
}

async function dispatch(mode) {
  const body=request(checkout(root),mode);
  const {workflow_run_id:id}=api('workflows/'+workflow+'/dispatches',body);
  ensure(Number.isSafeInteger(id) && id>0, '没有返回运行编号，请核对 Actions 记录，切勿重复发起');
  console.log('https://github.com/'+repo+'/actions/runs/'+id);
  let last='';
  for (let n=0;n<420;n++) {
    await delay(5000);
    const run=api('runs/'+id);
    ensure(run.id===id && run.head_sha===body.inputs.commit && run.head_branch===branch &&
      run.event==='workflow_dispatch' && run.run_attempt===1,'运行版本或来源已变化，请复查 Actions');
    if (run.status==='completed') {
      ensure(run.conclusion==='success','未通过，请在上方链接检查结果，不要直接重发');
      console.log(mode==='check'?'只读检查通过，未部署':'正式站发布及回读检查通过');
      return;
    }
    if (run.status!==last) {console.log('GitHub Actions · '+run.status);last=run.status;}
  }
  throw Error('等待超时，请查看上方链接。不会自动再次提交。');
}

if (process.argv[1] && realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))) {
  try {
    if (process.env.GITHUB_ACTIONS==='true') await runJob();
    else {
      ensure(process.argv.length===3,'请选择 check 或 deploy');
      await dispatch(process.argv[2]);
    }
  } catch (e) { console.error('已停止。'+e.message); process.exitCode=1; }
}
