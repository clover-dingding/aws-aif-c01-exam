/**
 * keyboard.js - 键盘导航
 * 左右键切换题目
 */

document.addEventListener('keydown', (e) => {
  // 如果焦点在输入框等，不处理
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  switch (e.key) {
    case 'ArrowLeft':
      e.preventDefault();
      App.prev();
      break;
    case 'ArrowRight':
      e.preventDefault();
      App.next();
      break;
    case ' ':
    case 'Enter':
      // 空格或回车提交（如果未提交）
      if (!document.getElementById('submit-btn').disabled) {
        e.preventDefault();
        App.submitAnswer();
      }
      break;
    case 'f':
    case 'F':
      // F 键收藏
      e.preventDefault();
      App.toggleFavorite();
      break;
    case 'r':
    case 'R':
      // R 键重置（需确认）
      e.preventDefault();
      App.resetCurrent();
      break;
  }
});
