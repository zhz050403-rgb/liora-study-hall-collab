const crypto = require('node:crypto');
const assert = require('node:assert/strict');

// Only used with the in-memory store, including when testing a browser.
async function weeklyFixture(env, pageSize=100) {
  const kv = env.STUDY_KV;
  const meta = new Map();
  const put = kv.put;
  kv.put = async (key,value,opt) => {
    await put(key,value);
    if (opt?.metadata) {
      assert.ok(Buffer.byteLength(JSON.stringify(opt.metadata))<=1024);
      meta.set(key,opt.metadata);
    }
  };
  kv.list = async ({prefix,cursor,limit}) => {
    assert.equal(prefix,'weekly_reads:v1:article:');
    const start = Number(cursor || 0);
    const names = [...meta.keys()].filter(k=>k.startsWith(prefix)).sort();
    const end = start + Math.min(pageSize,limit);
    return {keys:names.slice(start,end).map(name=>({name,metadata:meta.get(name)})),list_complete:end>=names.length,cursor:String(end)};
  };
  const pass = crypto.randomUUID();
  const salt = crypto.randomBytes(16);
  env.AUTH_PASS_HASH = 'pbkdf2$'+salt.toString('hex')+'$'+crypto.pbkdf2Sync(pass,salt,100000,32,'sha256').toString('hex');
  return {user:env.AUTH_USER,pass};
}
module.exports={weeklyFixture};
