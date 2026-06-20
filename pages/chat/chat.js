// chat.js —— 对话逻辑（通用，一般不用改）
const config = require('../../config.js');
const products = require('../../products.js');

Page({
  data: {
    messages: [],
    inputValue: '',
    loading: false,
    scrollToView: '',
    quickQuestions: config.QUICK_QUESTIONS
  },

  onInput(e) { this.setData({ inputValue: e.detail.value }); },

  onQuickTap(e) {
    if (this.data.loading) return;
    this.setData({ inputValue: e.currentTarget.dataset.q });
    this.sendMessage();
  },

  sendMessage() {
    const text = this.data.inputValue.trim();
    if (!text || this.data.loading) return;
    const messages = this.data.messages.concat({ role: 'user', content: text });
    this.setData({ messages, inputValue: '', loading: true });
    this.scrollToBottom();
    this.callDeepSeek(messages);
  },

  callDeepSeek(messages) {
    const apiMessages = [{ role: 'system', content: config.SYSTEM_PROMPT }, ...messages];
    wx.request({
      url: config.DEEPSEEK_API_URL,
      method: 'POST',
      header: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + config.DEEPSEEK_API_KEY },
      data: { model: config.MODEL, messages: apiMessages, stream: false },
      success: (res) => {
        if (res.statusCode === 200 && res.data.choices && res.data.choices.length) {
          this.appendAiReply(res.data.choices[0].message.content);
        } else {
          console.error('接口异常：', res.statusCode, res.data);
          this.appendAiReply('哎呀，我刚刚走神了一下，能麻烦您再发一次吗？😊');
        }
      },
      fail: (err) => {
        console.error('请求失败：', err);
        this.appendAiReply('网络好像开小差了，请检查网络后再发一次哦～');
      }
    });
  },

  appendAiReply(content) {
    // 按段落拆分，每段紧跟它提到的那个产品图（无产品时就是纯文字段落）
    const segments = this.buildSegments(content);
    const messages = this.data.messages.concat({ role: 'assistant', content, segments });
    this.setData({ messages, loading: false });
    this.scrollToBottom();
  },

  // 把回复按行拆成段落，给每段配上它提到的产品图（同一张图只出现一次）
  buildSegments(text) {
    const used = {};
    const segments = [];
    text.split('\n').forEach((line) => {
      if (line.trim() === '') return; // 跳过空行
      let image = '';
      for (let i = 0; i < products.length; i++) {
        const p = products[i];
        if (!p.image || used[p.image]) continue;
        if (p.keywords.some((kw) => line.includes(kw))) {
          image = p.image;
          used[p.image] = true;
          break;
        }
      }
      segments.push({ text: line, image });
    });
    return segments;
  },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({ current: src, urls: [src] });
  },

  // 某段的图加载失败（照片还没放），就把那段的图去掉，避免空白框
  onSegImgError(e) {
    const mi = e.currentTarget.dataset.msg;
    const si = e.currentTarget.dataset.seg;
    this.setData({ ['messages[' + mi + '].segments[' + si + '].image']: '' });
  },

  scrollToBottom() {
    setTimeout(() => { this.setData({ scrollToView: 'bottom-anchor' }); }, 100);
  }
});
