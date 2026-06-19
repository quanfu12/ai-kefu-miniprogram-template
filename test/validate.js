// test/validate.js —— 模板自检：node test/validate.js
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const root = path.resolve(__dirname, '..');
const failures = [];
const ok = (m) => console.log('  ✓ ' + m);
const bad = (m) => { failures.push(m); console.log('  ✗ ' + m); };
const section = (t) => console.log('\n=== ' + t + ' ===');

// 1. 结构
section('1. 文件结构 & app.json');
const appJson = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
appJson.pages.forEach((p) => ['js', 'wxml', 'wxss', 'json'].forEach((ext) => {
  fs.existsSync(path.join(root, p + '.' + ext)) ? ok(`${p}.${ext}`) : bad(`缺少 ${p}.${ext}`);
}));

// 2. JSON / JS
section('2. JSON & JS 语法');
function walk(dir, list) {
  fs.readdirSync(dir).forEach((n) => {
    if (n === 'node_modules' || n === '.git') return;
    const f = path.join(dir, n);
    fs.statSync(f).isDirectory() ? walk(f, list) : list.push(f);
  });
}
const files = []; walk(root, files);
files.filter((f) => f.endsWith('.json')).forEach((f) => {
  try { JSON.parse(fs.readFileSync(f, 'utf8')); ok(path.relative(root, f)); }
  catch (e) { bad('JSON ' + path.relative(root, f) + ': ' + e.message); }
});
files.filter((f) => f.endsWith('.js') && !f.includes(path.sep + 'test' + path.sep)).forEach((f) => {
  const r = cp.spawnSync('node', ['--check', f], { encoding: 'utf8' });
  r.status === 0 ? ok(path.relative(root, f)) : bad('语法 ' + path.relative(root, f) + ': ' + (r.stderr || '').split('\n')[0]);
});

// 3. 逻辑
section('3. 配置 & 客服逻辑');
global.getApp = () => ({ globalData: {} });
global.App = () => {};
let lastPageCfg = null;
global.Page = (cfg) => { lastPageCfg = cfg; };
global.wx = { request: () => {}, previewImage: () => {} };
function instantiate() {
  const cfg = lastPageCfg;
  const inst = Object.assign({}, cfg);
  inst.data = JSON.parse(JSON.stringify(cfg.data || {}));
  inst.setData = function (patch) { Object.keys(patch).forEach((k) => { inst.data[k] = patch[k]; }); };
  return inst;
}
try {
  const config = require(path.join(root, 'config.js'));
  config.SYSTEM_PROMPT && config.SYSTEM_PROMPT.length > 0 ? ok('SYSTEM_PROMPT 已生成') : bad('SYSTEM_PROMPT 为空');
  config.SYSTEM_PROMPT.indexOf('纯文本') !== -1 ? ok('含禁 Markdown 规则') : bad('缺禁 Markdown 规则');
  Array.isArray(config.QUICK_QUESTIONS) ? ok('快捷提问已配置') : bad('快捷提问缺失');
  const products = require(path.join(root, 'products.js'));
  Array.isArray(products) ? ok('products 是数组（可为空）') : bad('products 结构错误');

  require(path.join(root, 'pages', 'chat', 'chat.js'));
  const chat = instantiate();
  Array.isArray(chat.matchProductImages('随便一句话')) ? ok('配图匹配可运行（无图返回空）') : bad('配图匹配异常');
  chat.appendAiReply('你好，这里是客服');
  const last = chat.data.messages[chat.data.messages.length - 1];
  (last && last.role === 'assistant') ? ok('appendAiReply 正常') : bad('appendAiReply 异常');
} catch (e) {
  bad('运行期异常: ' + e.message);
}

section('结果');
if (failures.length === 0) { console.log('\n✅ 模板自检通过！'); process.exit(0); }
else { console.log('\n❌ 失败 ' + failures.length + ' 项'); failures.forEach((f) => console.log('   - ' + f)); process.exit(1); }
