// Klavye kısayollarını karşılar. Alt+S doğrudan açılır penceresini açar (_execute_action).
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'add-note') {
    await chrome.storage.session.set({ noteMode: true });
    try { await chrome.action.openPopup(); } catch (e) { /* pencere odakta değilse açılamaz */ }
  }
  if (command === 'open-panel') {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'toggle-panel' });
      if (res && res.ok) return;
    } catch (e) { /* açık yeni sekme sayfası yok */ }
    chrome.tabs.create({ url: 'newtab.html#panel' });
  }
  if (command === 'open-translate') {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'toggle-translate' });
      if (res && res.ok) return;
    } catch (e) { /* açık yeni sekme sayfası yok */ }
    chrome.tabs.create({ url: 'newtab.html#translate' });
  }
});
