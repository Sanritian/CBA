const initAscify = () => {
  const root = document.querySelector('.asc-page');
  if (!root || root.dataset.ready === 'true') return;
  root.dataset.ready = 'true';

  const fileInput = root.querySelector('[data-asc-file]');
  const drop = root.querySelector('[data-asc-drop]');
  const fileName = root.querySelector('[data-asc-file-name]');
  const sourceState = root.querySelector('[data-asc-source-state]');
  const format = root.querySelector('[data-asc-format]');
  const language = root.querySelector('[data-asc-language]');
  const columns = root.querySelector('[data-asc-columns]');
  const columnsOut = root.querySelector('[data-asc-columns-out]');
  const mode = root.querySelector('[data-asc-mode]');
  const color = root.querySelector('[data-asc-color]');
  const invert = root.querySelector('[data-asc-invert]');
  const renderButton = root.querySelector('[data-asc-render]');
  const renderLabel = renderButton.querySelector('span');
  const status = root.querySelector('[data-asc-status]');
  const preview = root.querySelector('[data-asc-preview]');
  const empty = preview.querySelector('.asc-empty');
  const image = root.querySelector('[data-asc-image]');
  const text = root.querySelector('[data-asc-text]');
  const meta = root.querySelector('[data-asc-meta]');
  const resultNote = root.querySelector('[data-asc-result-note]');
  const copy = root.querySelector('[data-asc-copy]');
  const copyLabel = copy.querySelector('[data-asc-copy-label]');
  const download = root.querySelector('[data-asc-download]');
  const reset = root.querySelector('[data-asc-reset]');
  const listeners = new AbortController();
  let resultText = '';
  let resultUrl = '';
  let request = null;
  let copyTimer = 0;

  const listen = { signal: listeners.signal };
  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle('is-error', error);
  };
  const releaseResult = () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = '';
  };
  const clearResult = () => {
    releaseResult();
    resultText = '';
    resultNote.textContent = '支持文本复制与图片下载';
    image.hidden = true;
    image.removeAttribute('src');
    text.hidden = true;
    text.textContent = '';
    empty.hidden = false;
    meta.textContent = '等待生成';
    copy.disabled = true;
    copyLabel.textContent = '复制文本';
    copy.removeAttribute('data-copied');
    download.classList.add('is-disabled');
    download.setAttribute('aria-disabled', 'true');
    download.removeAttribute('href');
  };
  const stopRequest = () => {
    if (!request) return;
    request.abort();
    request = null;
    renderButton.disabled = false;
    renderLabel.textContent = '生成字符画';
    preview.classList.remove('is-rendering');
  };
  const setFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus('请选择有效的图片文件。', true);
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setStatus('文件超过 12 MB，请选择较小的图片。', true);
      return;
    }
    stopRequest();
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    fileName.textContent = file.name;
    sourceState.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;
    drop.classList.add('has-file');
    clearResult();
    setStatus('图片已就绪，可以生成字符画。');
  };

  fileInput.addEventListener('change', () => setFile(fileInput.files?.[0]), listen);
  columns.addEventListener('input', () => { columnsOut.value = columns.value; columnsOut.textContent = columns.value; }, listen);
  for (const eventName of ['dragenter', 'dragover']) {
    drop.addEventListener(eventName, (event) => { event.preventDefault(); drop.classList.add('is-over'); }, listen);
  }
  for (const eventName of ['dragleave', 'drop']) {
    drop.addEventListener(eventName, (event) => { event.preventDefault(); drop.classList.remove('is-over'); }, listen);
  }
  drop.addEventListener('drop', (event) => setFile(event.dataTransfer?.files?.[0]), listen);

  renderButton.addEventListener('click', async () => {
    const file = fileInput.files?.[0];
    if (!file) { setStatus('请先选择一张图片。', true); fileInput.focus(); return; }
    stopRequest();
    const currentRequest = new AbortController();
    request = currentRequest;
    const body = new FormData();
    body.set('file', file);
    body.set('format', format.value);
    body.set('language', language.value);
    body.set('columns', columns.value);
    body.set('mode', mode.value);
    body.set('color', String(color.checked));
    body.set('invert', String(invert.checked));
    renderButton.disabled = true;
    renderLabel.textContent = '正在生成…';
    preview.classList.add('is-rendering');
    empty.hidden = true;
    image.hidden = true;
    text.hidden = true;
    setStatus('正在把像素翻译成字符…');
    try {
      const response = await fetch(root.dataset.api, { method: 'POST', body, signal: currentRequest.signal });
      if (!response.ok) {
        let message = `转换失败（HTTP ${response.status}）。`;
        try { message = (await response.json()).error || message; } catch {}
        throw new Error(message);
      }
      const blob = await response.blob();
      if (request !== currentRequest || !root.isConnected) return;
      clearResult();
      resultUrl = URL.createObjectURL(blob);
      empty.hidden = true;
      const extension = format.value;
      const disposition = response.headers.get('content-disposition') || '';
      const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || `ascify.${extension}`;
      download.href = resultUrl;
      download.download = filename;
      download.classList.remove('is-disabled');
      download.removeAttribute('aria-disabled');
      meta.textContent = `${response.headers.get('x-ascify-columns') || columns.value} 列 · ${response.headers.get('x-ascify-ms') || '?'} ms`;
      if (extension === 'txt' || extension === 'svg') {
        resultText = await blob.text();
        if (request !== currentRequest || !root.isConnected) return;
        if (extension === 'txt') {
          text.textContent = resultText;
          text.hidden = false;
        } else {
          image.src = resultUrl;
          image.hidden = false;
        }
        copy.disabled = false;
      } else {
        image.src = resultUrl;
        image.hidden = false;
        copy.disabled = extension !== 'gif' && extension !== 'webp';
      }
      setStatus('字符画已生成，可以复制或下载。');
      resultNote.textContent = blob.size ? `${(blob.size / 1024).toFixed(1)} KB · ${extension.toUpperCase()}` : '转换完成';
    } catch (error) {
      if (error.name === 'AbortError' || request !== currentRequest) return;
      empty.hidden = false;
      const corsOrNetwork = error instanceof TypeError;
      setStatus(corsOrNetwork ? '无法连接转换接口。请检查网络或到 Ascify 服务页使用完整工作台。' : error.message, true);
    } finally {
      if (request === currentRequest) {
        request = null;
        renderButton.disabled = false;
        renderLabel.textContent = '生成字符画';
        preview.classList.remove('is-rendering');
      }
    }
  }, listen);

  copy.addEventListener('click', async () => {
    if (!resultText) return;
    try {
      await navigator.clipboard.writeText(resultText);
      copyLabel.textContent = '✓ 已复制';
      copy.setAttribute('data-copied', 'true');
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        if (!root.isConnected) return;
        copyLabel.textContent = '复制文本';
        copy.removeAttribute('data-copied');
      }, 1400);
    } catch { setStatus('复制失败，请选择预览中的文本手动复制。', true); }
  }, listen);
  reset.addEventListener('click', () => {
    stopRequest();
    fileInput.value = '';
    fileName.textContent = 'JPG、PNG、GIF、WebP';
    sourceState.textContent = '等待图片';
    drop.classList.remove('has-file');
    format.value = 'txt'; language.value = 'english'; columns.value = '100';
    columnsOut.value = '100'; columnsOut.textContent = '100'; mode.value = 'complex';
    color.checked = false; invert.checked = false;
    clearResult();
    setStatus('选择图片后即可开始转换。');
  }, listen);

  document.addEventListener('astro:before-swap', () => {
    stopRequest();
    clearTimeout(copyTimer);
    releaseResult();
    listeners.abort();
    root.dataset.ready = 'false';
  }, { once: true });
};

const handleAscifyPaste = (event) => {
  const root = document.querySelector('.asc-page');
  if (!root) return;
  const pasted = [...(event.clipboardData?.items || [])].find((item) => item.type.startsWith('image/'));
  if (pasted) {
    const input = root.querySelector('[data-asc-file]');
    const file = pasted.getAsFile();
    if (!input || !file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

document.addEventListener('paste', handleAscifyPaste);
document.addEventListener('astro:page-load', initAscify);
initAscify();
