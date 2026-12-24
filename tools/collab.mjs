// Run from either checkout. No credential, student data or release state in Git.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repo = 'zhz050403-rgb/liora-study-hall-collab';
export const branch = 'feat/bilingual-video-config';
const ref = 'refs/heads/' + branch;
const tracking = 'refs/remotes/origin/' + branch;
const worker = 'liora-study-hall', domain = 'study.jiaweidong.com';
const namedTask = s => /^(mac|win)\/[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(s);
const uuid = s => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(s);
const sha = s => /^[0-9a-f]{40}$/.test(s);
const ensure = (condition, message) => { if (!condition) throw Error(message); };
const read = path => readFileSync(path, 'utf8');
const root = fileURLToPath(new URL('../', import.meta.url));

function run(cwd, cmd, args, options = {}) {
  const result = spawnSync(cmd, args, {
    cwd, encoding:'utf8', timeout:120000, maxBuffer:16*1024*1024, windowsHide:true,
    ...options
  });
  // CLI diagnostics can contain credentials, file contents, or account identifiers.
  ensure(result.status === 0, cmd+' '+args[0]+' 未成功，请核对网络、权限与实际状态，勿盲目重试');
  return result.stdout.trim();
}

// Only the shared branch is gated. The remote SHA advertised at push time must
// match the already checked tip. Git itself rejects a concurrent non-fast-forward.
const hook = `#!/bin/sh
while read -r local_ref local_sha remote_ref remote_sha
do
  if test "$remote_ref" = "${ref}"; then
    if test "$local_sha" != "$STUDY_CHECKED_SHA" || test "$remote_sha" != "$STUDY_CHECKED_BASE" || test "$local_sha" != "$(git rev-parse HEAD)"; then
      echo 'Shared branch blocked. Run node tools/collab.mjs check-push and use the checked push command.' >&2
      exit 1
    fi
  fi
done
exit 0
`;

export function checkout(cwd, allowed = [
  'https://github.com/'+repo+'.git', 'https://github.com/'+repo,
  'git@github.com:'+repo+'.git', 'ssh://git@github.com/'+repo+'.git'
]) {
  const git = (...args) => run(cwd, 'git', args);
  const head = () => git('rev-parse','--verify','HEAD');
  const current = () => git('branch','--show-current');
  const ancestor = (a,b) => spawnSync('git',['merge-base','--is-ancestor',a,b],{cwd,stdio:'ignore'}).status === 0;
  const pathInGit = name => resolve(cwd,git('rev-parse','--git-path',name));
  function identity() {
    ensure(realpathSync(cwd) === realpathSync(git('rev-parse','--show-toplevel')), '工作树不匹配');
    for (const flags of [[],['--push']]) {
      ensure(allowed.includes(git('remote','get-url',...flags,'--all','origin')), 'origin 地址不匹配或存在多个目标');
    }
  }
  function clean() {
    ensure(current(), '当前为分离 HEAD，请先核对分支');
    for (const name of ['MERGE_HEAD','REVERT_HEAD','CHERRY_PICK_HEAD','BISECT_START','rebase-merge','rebase-apply','sequencer','index.lock']) {
      ensure(!existsSync(pathInGit(name)), '检测到其他 Git 操作，请先核对 '+name);
    }
    ensure(!git('status','--porcelain=v1','--untracked-files=all','--ignore-submodules=none'), '工作树有改动，请保留现场并核对归属');
  }
  function tip() {
    identity();
    const lines = git('ls-remote','--exit-code','origin',ref).split(/\s+/);
    ensure(lines.length===2 && lines[1]===ref && sha(lines[0]), '无法确认共享分支');
    return lines[0];
  }
  function fetchBase() {
    identity();
    const old = spawnSync('git',['rev-parse','--verify',tracking],{cwd,encoding:'utf8'});
    git('fetch','--no-tags','--no-recurse-submodules','origin',ref+':'+tracking);
    const upstream = git('rev-parse','--verify',tracking);
    ensure(upstream===tip(), '同步中远端有变化，请重新获取');
    if (old.status===0) ensure(ancestor(old.stdout.trim(),upstream), '共享分支历史发生回退或分叉，请核实');
    return upstream;
  }
  function install() {
    identity();
    const local = resolve(cwd,git('rev-parse','--git-common-dir'),'hooks');
    const file = pathInGit('hooks/pre-push');
    ensure(file===join(local,'pre-push'), '已有独立 hooksPath，请保留原配置并人工合并检查');
    if (existsSync(file)) ensure(read(file)===hook,'已有 pre-push，未覆盖，请合并现有检查');
    else {
      mkdirSync(local,{recursive:true});
      writeFileSync(file,hook,{flag:'wx',mode:0o755});
    }
    return '本仓库 pre-push 已就绪';
  }
  function start(task) {
    ensure(namedTask(task),'使用 start mac/任务名 或 start win/任务名（名称用英文或数字）');
    git('check-ref-format','--branch',task);
    clean();
    const initial = head(), active = current(), base = fetchBase();
    clean();
    ensure(initial===head() && active===current(),'同步时本地版本发生变化');
    if (active!==task) {
      ensure(ancestor(initial,base),'当前分支有尚未整合的提交，请先保留并处理');
      ensure(!git('branch','--list',task),'同名任务已存在，请核实后切回或换新名');
      ensure(ancestor('refs/heads/'+branch,base),'本地共享分支有独立提交或缺失，不能安全快进');
      if (active!==branch) git('switch',branch);
      git('merge','--ff-only',base);
      git('switch','--no-track','-c',task,base);
    } else if (ancestor(initial,base)) {
      git('merge','--ff-only',base);
    } else {
      ensure(ancestor(base,initial),'任务已分叉，请合入 origin/'+branch+' 并复测');
    }
    clean();
    ensure(current()===task && ancestor(base,head()) && tip()===base,'开工时版本又有变化，请重新同步');
    return task+' 已包含远端 '+base;
  }
  function verify(target, upstream, publishing) {
    clean();
    ensure(sha(target) && target===head(),'HEAD 与已验证的完整提交号不一致');
    ensure(current()===branch || namedTask(current()), '请核对当前任务分支');
    ensure(ancestor(upstream,target),'未包含另一端的提交，请合入 origin/'+branch+'、核对冲突并重新测试');
    if (publishing) ensure(target===upstream,'部署要求已测提交、HEAD、远端共享分支三者一致');
  }
  function checkPush(target) {
    clean();
    const base = fetchBase();
    verify(target,base,false);
    ensure(namedTask(current()),'请从 mac/ 或 win/ 任务分支提交');
    ensure(base!==target,'远端已有此提交');
    git('diff','--check',base,target);
    return base;
  }
  function push(target) {
    const base = checkPush(target);
    ensure(tip()===base,'推送前远端有变化');
    verify(target,base,false);
    run(cwd,'git',['push','--no-follow-tags','--recurse-submodules=no','origin',target+':'+ref],
      {env:{...process.env,STUDY_CHECKED_SHA:target,STUDY_CHECKED_BASE:base}});
    ensure(fetchBase()===target,'推送后远端已变化，请核对最新版本，不要继续部署');
    return '已同步共享分支 '+target;
  }
  function liveCommit(short) {
    ensure(/^[a-f0-9]{7,40}$/.test(short),'部署缺少可信提交编号');
    return git('rev-parse','--verify',short+'^{commit}');
  }
  return {cwd, start, install, checkPush, push, head, verify, fetchBase, tip, liveCommit, ancestor};
}


function deploymentSettings(cwd) {
  const guide = read(join(cwd,'HANDOFF-CURRENT.md'));
  const account = guide.match(/Account ID[^a-z0-9]*([a-f0-9]{32})/)?.[1];
  const kv = guide.match(/Namespace ID[^a-z0-9]*([a-f0-9]{32})/)?.[1];
  ensure(account && kv,'无法核实部署账户或存储绑定');
  ensure(!process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID===account,'当前 Cloudflare 账户与项目不符');
  return {account,kv};
}

function cloud(cwd, args, account, token) {
  const env = {...process.env, CLOUDFLARE_ACCOUNT_ID:account};
  if (token) env.CLOUDFLARE_API_TOKEN=token;
  // Windows installs cf as cf.cmd. Pass only program-defined words and validated IDs.
  ensure(args.every(a=>/^[a-zA-Z0-9-]+$/.test(a)),'无效的 Cloudflare 参数');
  const windows = process.platform==='win32';
  return run(cwd,windows?'cmd.exe':'cf',windows?['/d','/c','cf.cmd',...args]:args,{env,timeout:600000});
}
function json(output) {
  try { const data = JSON.parse(output.slice(output.search(/[\[{]/))); return data.result || data; }
  catch { throw Error('无法解析 Cloudflare 结果'); }
}
export function releaseInfo(deployment,message,health) {
  ensure(deployment?.versions?.length===1 && deployment.versions[0].percentage===100,'正式站流量未集中到一个版本');
  const id = deployment.id, version = deployment.versions[0].version_id;
  ensure([id,version].every(uuid),'无法确认正式部署编号');
  const match = /^Study[ -]Hall[ -](\d{8}-v\d+)[ -]([0-9a-f]{7,40})(?: |$)/.exec(message);
  ensure(match && health.ok && health.runtime==='cloudflare-workers' && health.release===match[1],
    '正式站健康版本与部署记录无法互证，请人工核对，未授权覆盖');
  return {id,version,release:match[1],short:match[2]};
}
// With cf 0.15.0 even an unchanged domains list requests a zone-level write.
// Validate the expected host, then omit domain management in the isolated bundle.
// The custom domain stays attached and is verified by live() before and after.
export function workerOnly(config) {
  ensure(config.name===worker && Array.isArray(config.domains) && config.domains.length===1 &&
    config.domains[0]===domain && !('routes' in config) && !('route' in config) &&
    config.workersDev===true && config.previewUrls===false,'域名或预览配置异常，请核对现有访问入口');
  const {domains,...bundle}=config;
  return bundle;
}

export function production(cwd, token) {
  const {account,kv} = deploymentSettings(cwd);
  async function checkSchedule(migrate=false) {
    ensure(token,'缺少专用凭据');
    const url='https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/scripts/'+worker+'/schedules';
    const result=await fetch(url,{
      headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)
    }).then(r=>r.ok ? r.json() : null).catch(()=>null);
    const schedules=result?.result?.schedules;
    ensure(result?.success && Array.isArray(schedules) && schedules.length===1 &&
      (schedules[0].cron==='30 1 * * *' || (migrate && schedules[0].cron==='0 23 * * *')),'无法确认每日简报定时任务，先核实线上状态');
  }
  function live() {
    const api = (...args)=>json(cloud(cwd,args,account,token));
    const script = api('workers','get',worker);
    ensure(script.name===worker && script.subdomain?.enabled===true && script.subdomain.previews_enabled===false &&
      script.subdomain.url,'现有 Worker 访问入口或预览设置不符');
    const history = api('workers','deployments','list','--worker',worker,'--per-page','2');
    const current = (history.deployments || history)[0];
    const version = current?.versions?.[0]?.version_id;
    ensure(uuid(version),'未查到当前生效版本');
    const detail = api('workers','versions','get',version,'--worker-id',worker);
    const bindings = new Map((detail.bindings || []).map(b=>[b.name,b]));
    ensure(bindings.get('STUDY_KV')?.namespace_id===kv && bindings.get('ASSETS')?.type==='assets' &&
      ['AUTH_USER','AUTH_PASS_HASH','SESSION_SECRET'].every(k=>bindings.get(k)?.type==='secret_text'),
      '正式站存储或登录绑定与当前项目不一致');
    const health = json(run(cwd,'curl',['-q','-fsS','--max-time','15','https://'+domain+'/__health']));
    return releaseInfo(current,detail.annotations?.['workers/message'],health);
  }
  function build(dir,target,release) {
    // Export only committed deployment inputs. Ignore any old .cloudflare directory
    // and generated or ignored files in public/. Never reset the developer checkout.
    const paths = run(cwd,'git',['ls-tree','-r','--name-only','-z',target,'--','线上版/public',
      '线上版/cloudflare/worker.js','线上版/scripts/build-cf-output.mjs','线上版/scripts/week-packs.mjs']);
    const prefix = dir.split(sep).join('/')+'/';
    const env = {...process.env,GIT_INDEX_FILE:join(dir,'build.index')};
    run(cwd,'git',['read-tree',target],{env});
    run(cwd,'git',['checkout-index','--prefix='+prefix,'--stdin','-z'],{env,input:paths});
    const site = join(dir,'线上版');
    run(site,process.execPath,['scripts/build-cf-output.mjs'],{
      env:{...process.env,CLOUDFLARE_ACCOUNT_ID:account,CF_STUDY_KV_ID:kv,CF_CUSTOM_DOMAIN:domain,CF_BRIEF_CRON:'30 1 * * *'}
    });
    const out = join(site,'.cloudflare/output/v0/workers/default');
    const path = join(out,'worker.config.json');
    const config = workerOnly(json(read(path)));
    ensure(config.env?.STUDY_KV?.id===kv && config.env.STUDY_KV.type==='kv' &&
      ['AUTH_USER','AUTH_PASS_HASH','SESSION_SECRET'].every(k=>config.env[k]?.type==='secret') &&
      config.triggers?.length===1 && config.triggers[0].schedule==='30 1 * * *' &&
      read(join(out,'bundle/index.js')).includes("release: '"+release+"'"),'部署包与正式站配置不符');
    writeFileSync(path,JSON.stringify(config));
    cloud(site,['deploy','--prebuilt','--dry-run'],account,token);
    return () => {
      const result = cloud(site,['deploy','--prebuilt','--message','Study-Hall-'+release+'-'+target],account,token);
      ensure(result.includes(kv) && result.includes('30 1 * * *'),
        '部署请求已发出，回执未确认存储与定时任务，请先核实，不可直接重发');
      console.log('部署回执已核对 STUDY_KV 和每日简报 30 1 * * *');
    };
  }
  return {live,build,checkSchedule};
}

export function checkLive(tree, service, target) {
  tree.verify(target,tree.fetchBase(),true);
  const active = service.live();
  const deployed = tree.liveCommit(active.short);
  ensure(tree.ancestor(deployed,target),'当前提交未包含线上版本，请先整合另一端的发布');
  return {...active,deployed};
}

function checkedBuild(tree, service, target, before, inspectOnly, complete) {
  const code = read(join(tree.cwd,'线上版/cloudflare/worker.js'));
  const label = code.match(/release: '(\d{8}-v\d+)'/)?.[1];
  ensure(label && (inspectOnly || Number(label.split('-v')[1])>Number(before.release.split('-v')[1])),
    '缺少递增的发布版本。协作文档和工具变更无需部署');
  const tmp = mkdtempSync(join(tmpdir(),'study-release-'));
  try {
    const publish = service.build(tmp,target,label);
    const active = service.live();
    ensure(active.id===before.id && active.version===before.version && active.short===before.short,
      '构建期间正式站已变化，停止发布');
    tree.verify(target,tree.tip(),true);
    if (inspectOnly) return '正式站 '+before.release+' · 候选 '+label+' 构建和只读检查通过，未部署';
    return complete(publish,label);
  } finally { rmSync(tmp,{recursive:true,force:true}); }
}

export function inspectBuild(tree, service, target) {
  return checkedBuild(tree,service,target,checkLive(tree,service,target),true);
}

export function release(tree, service, target, expected) {
  const before = checkLive(tree,service,target);
  ensure(!expected || expected===before.id,'正式站已变化，请重新确认并复测');
  return checkedBuild(tree,service,target,before,false,(publish,label)=>{
    if (!expected) return '预检通过，正式部署前须再核对 '+before.id;
    publish();
    const after = service.live();
    ensure(after.release===label && after.short===target && tree.tip()===target,
      '上线后版本有变化，请核实线上流量，禁止自动回滚或重发');
    return '已核实正式站 '+label+' '+target+' '+after.id;
  });
}

function main([action,arg,expected,...more]) {
  const tree = checkout(root);
  ensure(!more.length && (!expected || action==='deploy'),'请检查命令参数');
  if (action==='install' && !arg) return tree.install();
  if (action==='start') return tree.start(arg || '');
  if (action==='check-push' && !arg) {
    const target = tree.head();
    return '已核对远端 '+tree.checkPush(target)+'\n待验证提交 '+target;
  }
  if (action==='push' && sha(arg)) return tree.push(arg);
  if (action==='check-live' && !arg) {
    const active = checkLive(tree,production(root),tree.head());
    return '正式站 '+active.release+' '+active.deployed+'\n当前部署 '+active.id;
  }
  if (action==='check-deploy' && sha(arg)) return release(tree,production(root),arg);
  if (action==='deploy' && sha(arg) && uuid(expected)) return release(tree,production(root),arg,expected);
  throw Error('用法见 HANDOFF-CURRENT.md 第 4 节，push 和 deploy 需提供已测试的完整提交号');
}

if (process.argv[1] && realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))) {
  try { console.log(main(process.argv.slice(2))); }
  catch (error) { console.error('操作中止：'+error.message); process.exitCode=1; }
}
