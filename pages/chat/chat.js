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
    const images = this.matchProductImages(content);
    const messages = this.data.messages.concat({ role: 'assistant', content, images });
    this.setData({ messages, loading: false });
    this.scrollToBottom();
  },

  matchProductImages(text) {
    const images = [];
    products.forEach((p) => {
      if (!p.image) return;
      if (p.keywords.some((kw) => text.includes(kw)) && images.indexOf(p.image) === -1) images.push(p.image);
    });
    return images;
  },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({ current: src, urls: [src] });
  },

  onImgError(e) {
    const msgIndex = e.currentTarget.dataset.msg;
    const src = e.currentTarget.dataset.src;
    const msg = this.data.messages[msgIndex];
    if (!msg || !msg.images) return;
    const imgs = msg.images.filter((i) => i !== src);
    this.setData({ ['messages[' + msgIndex + '].images']: imgs });
  },

  scrollToBottom() {
    setTimeout(() => { this.setData({ scrollToView: 'bottom-anchor' }); }, 100);
  }
});
