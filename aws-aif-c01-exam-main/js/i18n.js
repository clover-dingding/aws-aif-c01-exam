/**
 * i18n.js - 界面文字国际化
 */

const I18n = {
  translations: {
    zh: {
      progress: '进度',
      correctRate: '正确率',
      favorites: '收藏',
      showAll: '显示全部',
      showFav: '只看收藏',
      showWrong: '只看错题',
      questionNav: '题号导航',
      of: ' / ',
      favorite: '收藏',
      submit: '提交答案',
      reset: '重置',
      analysis: '答案解析',
      prev: '上一题',
      next: '下一题',
      keyboardHint: '⌨ 使用 ← → 键切换题目',
      correctAnswer: '正确答案',
      yourAnswer: '你的答案',
      correct: '回答正确！',
      wrong: '回答错误',
      notAnswered: '未作答',
      singleChoice: '单选题',
      multipleChoice: '多选题',
      section: '部分',
      noSection: '无分类',
      answered: '已答',
      unanswered: '未答',
      confirmReset: '确定要清空本题答题记录吗？',
      confirmResetAll: '确定要清空所有答题记录和收藏吗？此操作不可撤销。'
    },
    en: {
      progress: 'Progress',
      correctRate: 'Accuracy',
      favorites: 'Starred',
      showAll: 'Show All',
      showFav: 'Starred Only',
      showWrong: 'Wrong Only',
      questionNav: 'Question Nav',
      of: ' / ',
      favorite: 'Star',
      submit: 'Submit',
      reset: 'Reset',
      analysis: 'Explanation',
      prev: 'Previous',
      next: 'Next',
      keyboardHint: '⌨ Use ← → keys to navigate',
      correctAnswer: 'Correct answer',
      yourAnswer: 'Your answer',
      correct: 'Correct!',
      wrong: 'Wrong answer',
      notAnswered: 'Not answered',
      singleChoice: 'Single Choice',
      multipleChoice: 'Multiple Choice',
      section: 'Section',
      noSection: 'N/A',
      answered: 'Answered',
      unanswered: 'Unanswered',
      confirmReset: 'Reset this question?',
      confirmResetAll: 'Clear ALL answers and favorites? This cannot be undone.'
    }
  },

  currentLang: 'zh',

  init(lang) {
    this.currentLang = lang || 'zh';
  },

  t(key) {
    return this.translations[this.currentLang][key] || key;
  },

  apply() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = this.t(key);
    });
  },

  setLang(lang) {
    this.currentLang = lang;
    this.apply();
    // 更新语言按钮
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
  }
};
