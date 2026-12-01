// Автоскрытие flash-сообщений через 5 секунд
const flash = document.getElementById('flashMsg');
if (flash) {
  setTimeout(() => flash.remove(), 5000);
}

// Подтверждение опасных действий
document.querySelectorAll('form[data-confirm]').forEach(function(form) {
  form.addEventListener('submit', function(e) {
    if (!confirm(form.dataset.confirm)) e.preventDefault();
  });
});
