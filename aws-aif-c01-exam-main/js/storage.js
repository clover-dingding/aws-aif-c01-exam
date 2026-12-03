/**
 * storage.js - localStorage 封装
 * 管理：答题记录、收藏、语言偏好
 */

const Storage = {
  KEYS: {
    ANSWERS: 'aif_answers',      // {questionId: {selected: "A", correct: true, answeredAt: timestamp}}
    FAVORITES: 'aif_favorites',   // [questionId, ...]
    LANG: 'aif_lang',             // "zh" | "en"
    LAST_QUESTION: 'aif_last_q',  // 最后访问的题号
    FILTER: 'aif_filter'          // "all" | "fav" | "wrong"
  },

  get(key, defaultVal) {
    try {
      const val = localStorage.getItem(key);
      if (val === null) return defaultVal;
      return JSON.parse(val);
    } catch (e) {
      console.error('Storage.get error:', e);
      return defaultVal;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage.set error:', e);
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  // ===== 答题记录 =====
  getAnswers() {
    return this.get(this.KEYS.ANSWERS, {});
  },

  saveAnswer(questionId, selected, isCorrect) {
    const answers = this.getAnswers();
    answers[questionId] = {
      selected: selected,
      correct: isCorrect,
      answeredAt: Date.now()
    };
    this.set(this.KEYS.ANSWERS, answers);
  },

  removeAnswer(questionId) {
    const answers = this.getAnswers();
    delete answers[questionId];
    this.set(this.KEYS.ANSWERS, answers);
  },

  getAnswer(questionId) {
    const answers = this.getAnswers();
    return answers[questionId] || null;
  },

  // ===== 收藏 =====
  getFavorites() {
    return this.get(this.KEYS.FAVORITES, []);
  },

  toggleFavorite(questionId) {
    const favs = this.getFavorites();
    const idx = favs.indexOf(questionId);
    if (idx >= 0) {
      favs.splice(idx, 1);
    } else {
      favs.push(questionId);
    }
    this.set(this.KEYS.FAVORITES, favs);
    return idx < 0; // true=已收藏, false=已取消
  },

  isFavorite(questionId) {
    return this.getFavorites().includes(questionId);
  },

  // ===== 语言 =====
  getLang() {
    return this.get(this.KEYS.LANG, 'zh');
  },

  setLang(lang) {
    this.set(this.KEYS.LANG, lang);
  },

  // ===== 最后访问 =====
  getLastQuestion() {
    return this.get(this.KEYS.LAST_QUESTION, 1);
  },

  setLastQuestion(qid) {
    this.set(this.KEYS.LAST_QUESTION, qid);
  },

  // ===== 筛选 =====
  getFilter() {
    return this.get(this.KEYS.FILTER, 'all');
  },

  setFilter(filter) {
    this.set(this.KEYS.FILTER, filter);
  },

  // ===== 统计 =====
  getStats() {
    const answers = this.getAnswers();
    const favs = this.getFavorites();
    const answered = Object.keys(answers).length;
    const correct = Object.values(answers).filter(a => a.correct).length;
    const wrong = answered - correct;
    const rate = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return { answered, correct, wrong, rate, favorites: favs.length };
  },

  // ===== 清空所有 =====
  clearAll() {
    this.remove(this.KEYS.ANSWERS);
    this.remove(this.KEYS.FAVORITES);
    this.remove(this.KEYS.LAST_QUESTION);
    this.remove(this.KEYS.FILTER);
  }
};
