# AI 客服小程序模板（接 DeepSeek）

一个开箱即用的纯 AI 客服骨架：知识库驱动，只答本业务问题、无关礼貌拒绝、支持产品配图。
新项目复制本文件夹即可快速起步。

## 🚀 起一个新项目（5 步）
1. **复制整个文件夹**，改成你的项目名
2. 改 [config.js](config.js)：填 `BUSINESS_NAME`（店名）、`DEEPSEEK_API_KEY`、`QUICK_QUESTIONS`
3. 填 [knowledge.js](knowledge.js)：把方括号换成真实信息（地址/电话/价格/常见问答）
4. （可选）配图：图片放 [images/](images/)，在 [products.js](products.js) 加一条
5. 用微信开发者工具「导入项目」，填你的 AppID（没有就点测试号）

## ▶️ 跑起来
- 开发者工具右上「详情→本地设置」勾选「不校验合法域名」（本模板已默认关，失败再手勾）
- 模拟器发消息测试

## ✅ 自检
改完执行：`node test/validate.js`，全绿再上手。

## 📁 结构
```
config.js        ⭐ 店名/Key/快捷提问/提示词
knowledge.js     ⭐ 知识库（客服只答这里写的）
products.js      配图配置（可选）
pages/chat/      对话页（通用，一般不改）
images/          产品图片
test/validate.js 自检脚本
```

## ⚠️ 上线前
- Key 改云函数隐藏（前端 Key 会被抓包）
- 用自有 AppID，后台 request 合法域名加 `https://api.deepseek.com`
- 知识库填真实信息
