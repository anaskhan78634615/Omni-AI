(() => {
  const button = document.getElementById('installApp');
  let promptEvent = null;
  const standalone = matchMedia('(display-mode: standalone)');
  function refresh() { button.style.display = standalone.matches || navigator.standalone === true ? 'none' : ''; }
  refresh();
  standalone.addEventListener?.('change', refresh);
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; });
  window.addEventListener('appinstalled', () => { promptEvent = null; button.style.display = 'none'; });
  button.addEventListener('click', async () => {
    if (promptEvent) {
      const event = promptEvent; promptEvent = null;
      try { await event.prompt(); const result = await event.userChoice; if (result.outcome === 'accepted') button.style.display = 'none'; } catch { alert('Use your browser menu to install Omni AI.'); }
    } else {
      alert('To install Omni AI: Chrome/Edge: open the browser menu and choose Install app or Add to Home screen. On iPhone/iPad: open in Safari, tap Share, then Add to Home Screen. Availability depends on your browser.');
    }
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(error => console.warn('PWA registration failed:', error));
})();
