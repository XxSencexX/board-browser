(() => {
  const ROOT_ID = 'board-browser-extension-root';
  if (document.getElementById(ROOT_ID)) return;

  const root = document.createElement('div');
  root.id = ROOT_ID;
  const shadow = root.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; }
      .toggle { position: fixed; z-index: 2147483647; right: 18px; bottom: 18px; border: 0; border-radius: 999px; padding: 12px 16px; background: #81b64c; color: #fff; font: 700 14px system-ui,sans-serif; cursor: pointer; box-shadow: 0 4px 18px #0005; }
      .panel { position: fixed; z-index: 2147483646; right: 18px; bottom: 72px; width: min(440px, calc(100vw - 28px)); height: min(620px, calc(100vh - 110px)); min-width: 290px; min-height: 240px; display: none; flex-direction: column; overflow: hidden; resize: both; border: 1px solid #353a3f; border-radius: 12px; background: #1f2225; color: #f4f4f4; box-shadow: 0 12px 40px #0008; font: 13px system-ui,sans-serif; }
      .panel.open { display: flex; }
      .bar { min-height: 48px; display: flex; gap: 7px; align-items: center; padding: 8px; background: #292d31; cursor: move; }
      button { border: 0; border-radius: 7px; padding: 8px 10px; background: #3b4046; color: white; font: inherit; cursor: pointer; white-space: nowrap; }
      button:hover { background: #4a5057; }
      .address { flex: 1; min-width: 0; height: 34px; padding: 0 10px; border: 1px solid #444a50; border-radius: 7px; outline: none; background: #17191b; color: #f4f4f4; font: inherit; }
      .address:focus { border-color: #81b64c; }
      iframe { flex: 1; width: 100%; border: 0; background: white; }
      .hint { padding: 5px 9px; color: #c4c8cc; background: #292d31; font-size: 11px; }
    </style>
    <button class="toggle" type="button" aria-expanded="false">▣ Browser</button>
    <section class="panel" aria-label="Board Browser">
      <div class="bar"><button class="back" title="Back">←</button><button class="forward" title="Forward">→</button><button class="reload" title="Reload">↻</button><input class="address" aria-label="Web address" placeholder="Search or enter a URL"><button class="go">Go</button><button class="pop" title="Open in a new tab">↗</button></div>
      <iframe title="Web page" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads"></iframe>
      <div class="hint">Some sites block embedded views. Use ↗ to open them in a new tab.</div>
    </section>`;
  document.documentElement.append(root);

  const q = (selector) => shadow.querySelector(selector);
  const panel = q('.panel'), toggle = q('.toggle'), address = q('.address'), frame = q('iframe');
  const normalize = (value) => {
    const text = value.trim();
    if (!text) return null;
    if (text.startsWith('https://') || text.startsWith('http://')) return text;
    try { const candidate = new URL(`https://${text}`); if (candidate.hostname.includes('.')) return candidate.href; } catch {}
    return `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  };
  const navigate = (value) => {
    const url = normalize(value);
    if (!url) return;
    address.value = url;
    frame.src = url;
    chrome.storage.local.set({ boardBrowserUrl: url });
  };
  toggle.addEventListener('click', () => {
    const open = !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open && !frame.src) chrome.storage.local.get('boardBrowserUrl', ({ boardBrowserUrl }) => navigate(boardBrowserUrl || 'https://www.wikipedia.org'));
  });
  q('.go').addEventListener('click', () => navigate(address.value));
  address.addEventListener('keydown', (event) => { if (event.key === 'Enter') navigate(address.value); });
  q('.reload').addEventListener('click', () => { try { frame.contentWindow.location.reload(); } catch { navigate(address.value); } });
  q('.back').addEventListener('click', () => { try { frame.contentWindow.history.back(); } catch {} });
  q('.forward').addEventListener('click', () => { try { frame.contentWindow.history.forward(); } catch {} });
  q('.pop').addEventListener('click', () => { const url = normalize(address.value); if (url) window.open(url, '_blank', 'noopener'); });

  let drag = null;
  q('.bar').addEventListener('pointerdown', (event) => {
    if (event.target.closest('button,input')) return;
    const rect = panel.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    q('.bar').setPointerCapture(event.pointerId);
  });
  q('.bar').addEventListener('pointermove', (event) => {
    if (!drag) return;
    panel.style.left = `${Math.max(0, event.clientX - drag.x)}px`;
    panel.style.top = `${Math.max(0, event.clientY - drag.y)}px`;
    panel.style.right = 'auto'; panel.style.bottom = 'auto';
  });
  q('.bar').addEventListener('pointerup', () => { drag = null; });
})();