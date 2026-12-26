const initReimg = () => {
  const root = document.querySelector('.rim-page');
  if (!root || root.dataset.ready === 'true') return;
  root.dataset.ready = 'true';

  const api = (root.dataset.rimApi || '').replace(/\/+$/, '');
  const fileInput = root.querySelector('[data-rim-file]');
  const drop = root.querySelector('[data-rim-drop]');
  const fileName = root.querySelector('[data-rim-file-name]');
  const sourceState = root.querySelector('[data-rim-source-state]');
  const format = root.querySelector('[data-rim-format]');
  const edge = root.querySelector('[data-rim-edge]');
  const edgeField = root.querySelector('[data-rim-edge-field]');
  const icoField = root.querySelector('[data-rim-ico-field]');
  const icoSize = root.querySelector('[data-rim-ico-size]');
  const quality = root.querySelector('[data-rim-quality]');
  const qualityOut = root.querySelector('[data-rim-quality-out]');
  const metadata = root.querySelector('[data-rim-metadata]');
  const renderButton = root.querySelector('[data-rim-render]');
  const renderLabel = renderButton.querySelector('span');
  const status = root.querySelector('[data-rim-status]');
  const empty = root.querySelector('.rim-empty');
  const image = root.querySelector('[data-rim-image]');
  const compare = root.querySelector('[data-rim-compare]');
  const resultImage = root.querySelector('[data-rim-result-image]');
  const originalImage = root.querySelector('[data-rim-original-image]');
  const cmpRange = root.querySelector('[data-rim-cmp-range]');
  const fallback = root.querySelector('[data-rim-fallback]');
  const progress = root.querySelector('[data-rim-progress]');
  const meta = root.querySelector('[data-rim-meta]');
  const resultNote = root.querySelector('[data-rim-result-note]');
  const download = root.querySelector('[data-rim-download]');
  const reset = root.querySelector('[data-rim-reset]');
  const cap = root.querySelector('[data-rim-cap]');
  const listeners = new AbortController();
  const listen = { signal: listeners.signal };

  const LOSSY = new Set(['jpeg', 'webp', 'avif', 'jxl', 'pdf']);
  const MAX_MB = 25;
  const MAX_BYTES = MAX_MB * 1024 * 1024;
  const validExt = /\.(jpe?g|jfif|png|webp|avif|gif|tiff?|bmp|jxl|heic|heif|hif)$/i;
  const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'image/bmp': 'bmp', 'image/tiff': 'tif' };

  let request = null;
  let activeJob = null;
  let originalUrl = '';
  let resultUrl = '';

  const fmtBytes = (bytes) => {
    if (!Number.isFinite(bytes)) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle('is-error', error);
  };

  const releaseUrl = (name) => {
    const url = name === 'original' ? originalUrl : resultUrl;
    if (url) URL.revokeObjectURL(url);
    if (name === 'original') originalUrl = '';
    else resultUrl = '';
  };

  const clearResult = () => {
    releaseUrl('result');
    compare.hidden = true;
    fallback.hidden = true;
    resultImage.removeAttribute('src');
    originalImage.removeAttribute('src');
    resultNote.textContent = '支持预览与下载结果';
    download.classList.add('is-disabled');
    download.setAttribute('aria-disabled', 'true');
    download.removeAttribute('href');
    download.removeAttribute('download');
  };

  const clearPreview = () => {
    clearResult();
    releaseUrl('original');
    image.hidden = true;
    image.removeAttribute('src');
    empty.hidden = false;
    meta.textContent = '等待处理';
  };

  const setCompare = (value) => {
    const pos = Math.min(100, Math.max(0, Number(value)));
    compare.style.setProperty('--pos', `${pos}%`);
  };

  const syncFormat = () => {
    const targetFormat = format.value;
    const isIco = targetFormat === 'ico';
    edgeField.hidden = isIco;
    icoField.hidden = !isIco;
    const enabled = LOSSY.has(targetFormat);
    quality.disabled = !enabled;
    qualityOut.textContent = enabled ? quality.value : '—';
  };

  const cancelJob = () => {
    if (!activeJob) return;
    const { id, token } = activeJob;
    activeJob = null;
    fetch(`${api}/jobs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const stopRequest = () => {
    if (request) {
      request.abort();
      request = null;
    }
    renderButton.disabled = false;
    renderLabel.textContent = '开始处理';
    progress.hidden = true;
  };

  const showOriginal = (file) => {
    releaseUrl('original');
    originalUrl = URL.createObjectURL(file);
    empty.hidden = true;
    compare.hidden = true;
    fallback.hidden = true;
    image.src = originalUrl;
    image.alt = '原图预览';
    image.hidden = false;
    meta.textContent = `原图 · ${fmtBytes(file.size)}`;
    const probe = new Image();
    probe.onload = () => {
      if (root.isConnected && fileInput.files?.[0] === file) {
        meta.textContent = `原图 · ${probe.naturalWidth}×${probe.naturalHeight} · ${fmtBytes(file.size)}`;
      }
    };
    probe.src = originalUrl;
  };

  const setFile = (rawFile) => {
    if (!rawFile) return;
    let file = rawFile;
    if (!validExt.test(file.name)) {
      const ext = MIME_EXT[file.type];
      if (ext) file = new File([file], `image.${ext}`, { type: file.type });
    }
    if (!validExt.test(file.name)) {
      setStatus('请选择支持的图片文件（JPG、PNG、WebP、AVIF、GIF、TIFF、BMP、JPEG XL、HEIC）。', true);
      return;
    }
    if (file.size > MAX_BYTES) {
      setStatus(`文件超过 ${MAX_MB} MB，请选择较小的图片。`, true);
      return;
    }
    stopRequest();
    cancelJob();
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    fileName.textContent = file.name;
    sourceState.textContent = fmtBytes(file.size);
    drop.classList.add('has-file');
    clearResult();
    showOriginal(file);
    setStatus('图片已就绪，可以开始处理。');
  };

  const readError = async (response) => {
    const text = await response.text().catch(() => '');
    if (!text) return `请求失败（HTTP ${response.status}）。`;
    try {
      const data = JSON.parse(text);
      return data.detail || data.title || data.errors?.[0]?.message || data.code || `请求失败（HTTP ${response.status}）。`;
    } catch {
      return text.slice(0, 180);
    }
  };

  const buildPipeline = () => {
    const steps = [{ op: 'autoOrient' }];
    const targetFormat = format.value;
    if (targetFormat === 'ico') {
      const largest = Number(icoSize.value);
      if (largest > 0) {
        steps.push({ op: 'resize', params: { longestEdge: largest, mode: 'fit', enlarge: true } });
      }
    } else {
      const longestEdge = Number(edge.value);
      if (longestEdge > 0) {
        steps.push({ op: 'resize', params: { longestEdge } });
      }
    }
    if (targetFormat !== 'keep') {
      const params = { format: targetFormat };
      if (LOSSY.has(targetFormat)) params.quality = Number(quality.value);
      steps.push({ op: 'convert', params });
    }
    const pipeline = { version: 1, steps };
    if (metadata.checked) pipeline.metadata = { keep: true };
    return pipeline;
  };

  const sleep = (ms, signal) => new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });

  renderButton.addEventListener('click', async () => {
    const file = fileInput.files?.[0];
    if (!file) {
      setStatus('请先选择一张图片。', true);
      fileInput.focus();
      return;
    }
    stopRequest();
    cancelJob();
    clearResult();
    const currentRequest = new AbortController();
    request = currentRequest;
    const { signal } = currentRequest;
    renderButton.disabled = true;
    renderLabel.textContent = '正在处理…';
    progress.hidden = false;
    empty.hidden = true;
    image.hidden = true;
    compare.hidden = true;
    fallback.hidden = true;
    setStatus('正在创建处理任务…');

    try {
      const createResponse = await fetch(`${api}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pipeline: buildPipeline(), expectedFiles: 1 }),
        signal,
      });
      if (!createResponse.ok) throw new Error(await readError(createResponse));
      const created = await createResponse.json();
      const jobId = created?.job?.id;
      const token = created?.token;
      if (!jobId || !token) throw new Error('服务返回的任务信息不完整。');
      const job = { id: jobId, token };
      activeJob = job;
      if (request !== currentRequest || !root.isConnected) return;

      setStatus('正在上传图片…');
      const form = new FormData();
      form.append('file', file, file.name);
      const uploadResponse = await fetch(`${api}/jobs/${encodeURIComponent(jobId)}/files`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
        signal,
      });
      if (!uploadResponse.ok) throw new Error(await readError(uploadResponse));
      if (request !== currentRequest || !root.isConnected) return;

      setStatus('正在转换与优化…');
      let jobData = null;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const response = await fetch(`${api}/jobs/${encodeURIComponent(jobId)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });
        if (!response.ok) throw new Error(await readError(response));
        jobData = await response.json();
        if (request !== currentRequest || !root.isConnected) return;
        const failed = (jobData.files || []).find((item) => item.status === 'failed');
        if (failed) {
          throw new Error(failed.error?.detail || failed.error?.code || '图片处理失败。');
        }
        if (jobData.status === 'done') break;
        if (jobData.status === 'canceled') throw new Error('任务已取消。');
        await sleep(600, signal);
      }
      if (!jobData || jobData.status !== 'done') throw new Error('处理超时，请稍后重试。');
      const output = jobData.files?.[0]?.output || {};

      setStatus('正在取回结果…');
      const downloadResponse = await fetch(`${api}/jobs/${encodeURIComponent(jobId)}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      if (!downloadResponse.ok) throw new Error(await readError(downloadResponse));
      const blob = await downloadResponse.blob();
      if (request !== currentRequest || !root.isConnected) return;
      activeJob = null;

      let outName = output.name;
      if (!outName) {
        const base = file.name.replace(/\.[^.]+$/, '');
        const ext = output.format === 'jpeg' ? 'jpg' : (output.format || format.value || 'img');
        outName = `${base}.${ext}`;
      }

      releaseUrl('result');
      resultUrl = URL.createObjectURL(blob);
      empty.hidden = true;
      fallback.hidden = true;
      image.hidden = true;
      compare.hidden = false;
      resultImage.src = resultUrl;
      originalImage.src = originalUrl || resultUrl;
      cmpRange.value = '50';
      setCompare(50);

      download.href = resultUrl;
      download.download = outName;
      download.classList.remove('is-disabled');
      download.removeAttribute('aria-disabled');

      const outFormat = (output.format || format.value || 'image').toUpperCase();
      const dims = output.width && output.height ? `${output.width}×${output.height}` : '';
      const metaParts = [outFormat, dims].filter(Boolean);
      meta.textContent = metaParts.join(' · ') || '处理完成';
      const before = jobData.files?.[0]?.input?.bytes || file.size;
      const after = output.bytes || blob.size;
      const delta = before > 0 ? Math.round((1 - after / before) * 100) : 0;
      const change = after <= before ? `-${Math.max(0, delta)}%` : `+${Math.abs(delta)}%`;
      resultNote.textContent = `${fmtBytes(before)} → ${fmtBytes(after)} (${change}) · 拖动滑块对比`;
      setStatus('处理完成，可以拖动对比并下载结果。');
    } catch (error) {
      if (error?.name === 'AbortError' || request !== currentRequest) return;
      cancelJob();
      compare.hidden = true;
      fallback.hidden = true;
      if (originalUrl) {
        empty.hidden = true;
        image.src = originalUrl;
        image.alt = '原图预览';
        image.hidden = false;
      } else {
        empty.hidden = false;
        image.hidden = true;
      }
      const networkError = error instanceof TypeError;
      setStatus(networkError ? '无法连接图片处理接口。请检查网络，或前往 Reimg 工作台使用完整能力。' : `处理失败：${error.message}`, true);
    } finally {
      if (request === currentRequest) {
        request = null;
        renderButton.disabled = false;
        renderLabel.textContent = '开始处理';
        progress.hidden = true;
      }
    }
  }, listen);

  fileInput.addEventListener('change', () => setFile(fileInput.files?.[0]), listen);
  format.addEventListener('change', syncFormat, listen);
  cmpRange.addEventListener('input', () => setCompare(cmpRange.value), listen);
  resultImage.addEventListener('error', () => {
    if (!resultImage.getAttribute('src') || compare.hidden) return;
    compare.hidden = true;
    fallback.hidden = false;
    resultNote.textContent = resultNote.textContent.replace(/ · 拖动滑块对比$/, ' · 可直接下载');
    setStatus('处理完成，当前浏览器无法预览该格式，可直接下载。');
  }, listen);
  quality.addEventListener('input', () => {
    qualityOut.textContent = quality.value;
  }, listen);
  for (const eventName of ['dragenter', 'dragover']) {
    drop.addEventListener(eventName, (event) => { event.preventDefault(); drop.classList.add('is-over'); }, listen);
  }
  for (const eventName of ['dragleave', 'drop']) {
    drop.addEventListener(eventName, (event) => { event.preventDefault(); drop.classList.remove('is-over'); }, listen);
  }
  drop.addEventListener('drop', (event) => setFile(event.dataTransfer?.files?.[0]), listen);

  reset.addEventListener('click', () => {
    stopRequest();
    cancelJob();
    fileInput.value = '';
    fileName.textContent = '也可以直接粘贴图片';
    sourceState.textContent = '等待图片';
    drop.classList.remove('has-file');
    format.value = 'keep';
    edge.value = '0';
    icoSize.value = '0';
    quality.value = '82';
    metadata.checked = false;
    syncFormat();
    clearPreview();
    setStatus('选择图片后即可转换与压缩。');
  }, listen);

  syncFormat();

  if (api) {
    fetch(`${api}/capabilities`, { signal: listeners.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data || !root.isConnected) return;
        const maxMb = data.limits?.maxUploadBytes ? Math.round(data.limits.maxUploadBytes / 1024 / 1024) : MAX_MB;
        cap.textContent = `PIPELINE V${data.pipelineVersion || 1} · 最大 ${maxMb} MB`;
      })
      .catch(() => {});
  }

  document.addEventListener('astro:before-swap', () => {
    stopRequest();
    cancelJob();
    releaseUrl('original');
    releaseUrl('result');
    listeners.abort();
    root.dataset.ready = 'false';
  }, { once: true });
};

const handleReimgPaste = (event) => {
  const root = document.querySelector('.rim-page');
  if (!root) return;
  const pasted = [...(event.clipboardData?.items || [])].find((item) => item.type.startsWith('image/'));
  if (pasted) {
    const input = root.querySelector('[data-rim-file]');
    const file = pasted.getAsFile();
    if (!input || !file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

document.addEventListener('paste', handleReimgPaste);
document.addEventListener('astro:page-load', initReimg);
initReimg();
