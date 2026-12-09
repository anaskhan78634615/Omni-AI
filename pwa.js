(() => {
  const button = document.getElementById('installApp');
  let promptEvent = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const refresh = () => { button.hidden = standalone(); button.style.display = standalone() ? 'none' : ''; };
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; refresh(); });
  window.addEventListener('appinstalled', () => { promptEvent = null; refresh(); });
  button.addEventListener('click', async () => {
    if (promptEvent) {
      const event = promptEvent; promptEvent = null;
      try { await event.prompt(); await event.userChoice; } catch (_) { instructions(); }
    } else instructions();
  });
  function instructions() { alert('Android Chrome: open the three-dot menu and select Install app or Add to Home screen. On iPhone/iPad Safari, use Share > Add to Home Screen. On desktop, look for Install in the browser menu. Availability depends on your browser.'); }
  refresh();
})();
