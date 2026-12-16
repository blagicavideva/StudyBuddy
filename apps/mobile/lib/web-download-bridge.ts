// Download within the existing page so its login cookies never leave WebView.
export function downloadBridge(origin: string) {
  return `(() => {
    if (location.origin !== ${JSON.stringify(origin)} || window.__studybuddyDownloads) return;
    window.__studybuddyDownloads = true;
    document.addEventListener('click', async (event) => {
      const link = event.target instanceof Element && event.target.closest('a[href]');
      if (!link) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !/^\\/api\\/materials\\/[a-f0-9-]{36}\\/file$/.test(url.pathname) || url.searchParams.get('download') !== '1') return;
      event.preventDefault();
      try {
        const response = await fetch(url.href, { credentials: 'same-origin' });
        if (!response.ok) throw new Error('Prenos ni uspel (' + response.status + ').');
        const blob = await response.blob();
        if (blob.size > 10 * 1024 * 1024) throw new Error('Datoteka je prevelika.');
        const disposition = response.headers.get('content-disposition') || '';
        const name = disposition.match(/filename\\*=UTF-8''([^;]+)/i);
        const reader = new FileReader();
        reader.onload = () => window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'file', name: name ? decodeURIComponent(name[1]) : 'gradivo', mime: blob.type, base64: String(reader.result).split(',')[1] }));
        reader.onerror = () => window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'file-error', message: 'Datoteke ni mogoče prebrati.' }));
        reader.readAsDataURL(blob);
      } catch (error) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'file-error', message: error.message || 'Prenos ni uspel.' }));
      }
    }, true);
  })(); true;`;
}
