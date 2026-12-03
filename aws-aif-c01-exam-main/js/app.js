/**
 * app.js - 主控制器
 * 管理题目数据、渲染、答题逻辑
 */

const App = {
  questions: [],
  filteredIds: [],  // 当前筛选模式下的题号列表
  currentIdx: 0,    // 当前题在 filteredIds 中的索引
  lang: 'zh',
  filter: 'all',
  selected: new Set(),  // 当前题选中的选项

  async init() {
    // 加载数据
    try {
      const res = await fetch('data/questions.json');
      this.questions = await res.json();
    } catch (e) {
      console.error('Failed to load questions:', e);
      alert('Failed to load questions. Please run via HTTP server.');
      return;
    }

    // 初始化状态
    this.lang = Storage.getLang();
    this.filter = Storage.getFilter();
    I18n.init(this.lang);
    I18n.apply();

    // 设置总数
    document.getElementById('stat-total').textContent = this.questions.length;
    document.getElementById('total-num').textContent = this.questions.length;

    // 应用筛选
    this.applyFilter();

    // 恢复上次位置
    const lastQ = Storage.getLastQuestion();
    this.goToQuestion(lastQ);

    // 绑定事件
    this.bindEvents();

    // 更新统计
    this.updateStats();
    this.renderNav();

    console.log(`Loaded ${this.questions.length} questions`);
  },

  // ===== 筛选 =====
  applyFilter() {
    if (this.filter === 'all') {
      this.filteredIds = this.questions.map(q => q.id);
    } else if (this.filter === 'fav') {
      const favs = Storage.getFavorites();
      this.filteredIds = this.questions.filter(q => favs.includes(q.id)).map(q => q.id);
    } else if (this.filter === 'wrong') {
      const answers = Storage.getAnswers();
      this.filteredIds = this.questions
        .filter(q => answers[q.id] && !answers[q.id].correct)
        .map(q => q.id);
    }

    // 如果筛选结果为空，回退到全部
    if (this.filteredIds.length === 0 && this.filter !== 'all') {
      alert(this.lang === 'zh' ? '没有符合条件的题目' : 'No questions match the filter');
      this.filter = 'all';
      Storage.setFilter('all');
      this.filteredIds = this.questions.map(q => q.id);
    }

    // 更新筛选按钮
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.id === 'filter-' + this.filter);
    });

    Storage.setFilter(this.filter);
  },

  // ===== 导航 =====
  goToQuestion(qid) {
    // 找到 qid 在 filteredIds 中的位置
    let idx = this.filteredIds.indexOf(qid);
    if (idx < 0) {
      // 不在筛选结果中，切回全部
      idx = 0;
      this.filter = 'all';
      this.applyFilter();
      // 找到离 qid 最近的
      idx = Math.min(qid - 1, this.filteredIds.length - 1);
      if (idx < 0) idx = 0;
    }
    this.currentIdx = idx;
    this.selected.clear();
    this.render();
    Storage.setLastQuestion(this.getCurrentId());
  },

  goToIndex(idx) {
    if (idx < 0 || idx >= this.filteredIds.length) return;
    this.currentIdx = idx;
    this.selected.clear();
    this.render();
    Storage.setLastQuestion(this.getCurrentId());
  },

  next() {
    if (this.currentIdx < this.filteredIds.length - 1) {
      this.goToIndex(this.currentIdx + 1);
    }
  },

  prev() {
    if (this.currentIdx > 0) {
      this.goToIndex(this.currentIdx - 1);
    }
  },

  getCurrentId() {
    return this.filteredIds[this.currentIdx];
  },

  getCurrentQuestion() {
    const qid = this.getCurrentId();
    return this.questions.find(q => q.id === qid);
  },

  // ===== 渲染 =====
  render() {
    const q = this.getCurrentQuestion();
    if (!q) return;

    // 题号
    document.getElementById('current-num').textContent = q.id;

    // 题型标签
    const metaEl = document.getElementById('question-meta');
    const typeMap = {
      single: this.lang === 'zh' ? '单选题' : 'Single Choice',
      multiple: this.lang === 'zh' ? '多选题' : 'Multiple Choice'
    };
    const typeClass = q.type === 'multiple' ? 'type-multiple' : 'type-single';
    const typeLabel = typeMap[q.type] || typeMap.single;
    const sectionText = q.section[this.lang] && q.section[this.lang] !== '(none)' && q.section[this.lang] !== '（无）'
      ? q.section[this.lang]
      : I18n.t('noSection');

    metaEl.innerHTML = `
      <span class="tag ${typeClass}">${typeLabel}</span>
      <span class="tag section">${sectionText}</span>
    `;

    // 题干
    document.getElementById('question-text').textContent = q.question[this.lang];

    // 选项
    this.renderOptions(q);

    // 收藏按钮
    const favBtn = document.getElementById('fav-btn');
    const isFav = Storage.isFavorite(q.id);
    favBtn.classList.toggle('active', isFav);
    favBtn.firstChild.textContent = isFav ? '★ ' : '☆ ';

    // 检查是否已答过
    const savedAnswer = Storage.getAnswer(q.id);
    if (savedAnswer) {
      // 恢复选中状态
      savedAnswer.selected.split('').forEach(l => this.selected.add(l));
      this.renderOptions(q);
      this.showResult(q, savedAnswer.selected, savedAnswer.correct);
    } else {
      // 隐藏解析
      document.getElementById('explanation').classList.remove('show');
      document.getElementById('submit-btn').disabled = false;
      document.getElementById('submit-btn').textContent = I18n.t('submit');
    }

    // 导航按钮状态
    document.getElementById('prev-btn').disabled = this.currentIdx === 0;
    document.getElementById('next-btn').disabled = this.currentIdx === this.filteredIds.length - 1;

    // 更新导航高亮
    this.renderNav();
  },

  renderOptions(q) {
    const optionsEl = document.getElementById('options');
    const inputType = q.type === 'multiple' ? 'checkbox' : 'radio';
    const name = `q${q.id}`;

    optionsEl.innerHTML = Object.entries(q.options).map(([letter, text]) => `
      <label class="option" data-letter="${letter}">
        <input type="${inputType}" name="${name}" value="${letter}"
          ${this.selected.has(letter) ? 'checked' : ''}
          ${Storage.getAnswer(q.id) ? 'disabled' : ''}>
        <span class="option-label">
          <span class="option-letter">${letter}.</span>
          ${text[this.lang] || text.en || text.zh}
        </span>
      </label>
    `).join('');

    // 绑定选项点击
    optionsEl.querySelectorAll('input').forEach(input => {
      input.addEventListener('change', (e) => {
        const letter = e.target.value;
        if (inputType === 'radio') {
          this.selected.clear();
          this.selected.add(letter);
        } else {
          if (e.target.checked) {
            this.selected.add(letter);
          } else {
            this.selected.delete(letter);
          }
        }
      });
    });
  },

  // ===== 提交答案 =====
  submitAnswer() {
    const q = this.getCurrentQuestion();

    if (this.selected.size === 0) {
      alert(this.lang === 'zh' ? '请选择答案' : 'Please select an answer');
      return;
    }

    const selectedStr = Array.from(this.selected).sort().join('');
    const correctStr = q.answer;
    const isCorrect = selectedStr === correctStr;

    // 保存
    Storage.saveAnswer(q.id, selectedStr, isCorrect);

    // 显示结果
    this.showResult(q, selectedStr, isCorrect);

    // 更新统计和导航
    this.updateStats();
    this.renderNav();
  },

  showResult(q, selected, isCorrect) {
    // 禁用提交，显示重置
    document.getElementById('submit-btn').disabled = true;

    // 标记选项
    const optionsEl = document.getElementById('options');
    const correctLetters = q.answer.split('');

    optionsEl.querySelectorAll('.option').forEach(opt => {
      const letter = opt.dataset.letter;
      opt.classList.remove('correct', 'incorrect', 'dimmed');

      if (correctLetters.includes(letter)) {
        opt.classList.add('correct');
      } else if (selected.includes(letter)) {
        opt.classList.add('incorrect');
      } else {
        opt.classList.add('dimmed');
      }

      // 禁用输入
      const input = opt.querySelector('input');
      if (input) input.disabled = true;
    });

    // 显示解析
    const explEl = document.getElementById('explanation');
    const ansEl = document.getElementById('explanation-answer');
    const textEl = document.getElementById('explanation-text');

    const correctLabel = I18n.t('correctAnswer');
    const yourLabel = I18n.t('yourAnswer');
    const statusText = isCorrect ? I18n.t('correct') : I18n.t('wrong');

    ansEl.className = 'explanation-answer ' + (isCorrect ? 'correct' : 'wrong');
    ansEl.innerHTML = `
      <div><strong>${statusText}</strong></div>
      <div>${yourLabel}: <strong>${selected || I18n.t('notAnswered')}</strong></div>
      <div>${correctLabel}: <strong>${q.answer}</strong></div>
    `;

    textEl.textContent = q.explanation[this.lang] || q.explanation.en || q.explanation.zh || '';

    explEl.classList.add('show');
  },

  // ===== 重置当前题 =====
  resetCurrent() {
    const q = this.getCurrentQuestion();
    if (!confirm(I18n.t('confirmReset'))) return;

    Storage.removeAnswer(q.id);
    this.selected.clear();
    this.render();
    this.updateStats();
    this.renderNav();
  },

  // ===== 收藏 =====
  toggleFavorite() {
    const qid = this.getCurrentId();
    const isFav = Storage.toggleFavorite(qid);

    const favBtn = document.getElementById('fav-btn');
    favBtn.classList.toggle('active', isFav);
    favBtn.firstChild.textContent = isFav ? '★ ' : '☆ ';

    this.updateStats();
    this.renderNav();
  },

  // ===== 切换语言 =====
  switchLang(lang) {
    this.lang = lang;
    Storage.setLang(lang);
    I18n.setLang(lang);
    this.render();
  },

  // ===== 统计 =====
  updateStats() {
    const stats = Storage.getStats();
    document.getElementById('stat-answered').textContent = stats.answered;
    document.getElementById('stat-rate').textContent = stats.rate + '%';
    document.getElementById('stat-fav').textContent = stats.favorites;

    const pct = (stats.answered / this.questions.length * 100).toFixed(1);
    document.getElementById('progress-fill').style.width = pct + '%';
  },

  // ===== 导航面板 =====
  renderNav() {
    const navGrid = document.getElementById('nav-grid');
    const answers = Storage.getAnswers();
    const favs = Storage.getFavorites();
    const currentId = this.getCurrentId();

    navGrid.innerHTML = this.questions.map(q => {
      const answered = answers[q.id];
      const isFav = favs.includes(q.id);
      const isCurrent = q.id === currentId;

      let classes = 'nav-item';
      if (isCurrent) classes += ' current';
      if (answered) classes += ' answered';
      if (isFav) classes += ' favorited';

      return `<button class="${classes}" data-qid="${q.id}" title="Q${q.id}">${q.id}</button>`;
    }).join('');

    // 绑定点击
    navGrid.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = parseInt(btn.dataset.qid);
        // 如果不在当前筛选范围，切回全部
        if (this.filteredIds.indexOf(qid) < 0) {
          this.filter = 'all';
          this.applyFilter();
        }
        this.goToQuestion(qid);
        // 滚动到顶部
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // 移动端关闭侧边栏
        document.getElementById('sidebar').classList.remove('open');
      });
    });

    // 滚动到当前题
    const currentBtn = navGrid.querySelector('.nav-item.current');
    if (currentBtn) {
      currentBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  },

  // ===== 事件绑定 =====
  bindEvents() {
    // 语言切换
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchLang(btn.dataset.lang));
    });

    // 提交
    document.getElementById('submit-btn').addEventListener('click', () => this.submitAnswer());

    // 重置
    document.getElementById('reset-btn').addEventListener('click', () => this.resetCurrent());

    // 收藏
    document.getElementById('fav-btn').addEventListener('click', () => this.toggleFavorite());

    // 上下题
    document.getElementById('prev-btn').addEventListener('click', () => this.prev());
    document.getElementById('next-btn').addEventListener('click', () => this.next());

    // 筛选
    document.getElementById('filter-all').addEventListener('click', () => {
      this.filter = 'all';
      this.applyFilter();
      this.goToIndex(0);
    });
    document.getElementById('filter-fav').addEventListener('click', () => {
      this.filter = 'fav';
      this.applyFilter();
      this.goToIndex(0);
    });
    document.getElementById('filter-wrong').addEventListener('click', () => {
      this.filter = 'wrong';
      this.applyFilter();
      this.goToIndex(0);
    });

    // 移动端菜单
    document.getElementById('menu-btn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });
  }
};

// 启动
document.addEventListener('DOMContentLoaded', () => App.init());
