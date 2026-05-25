const urlInput = document.getElementById('url-input');
const contextInput = document.getElementById('context-input');
const analyzeBtn = document.getElementById('analyze-btn');
const statusBox = document.getElementById('status');
const resultPanel = document.getElementById('result-panel');
const heatmapImg = document.getElementById('heatmap-img');
const clusterList = document.getElementById('cluster-list');
const riskList = document.getElementById('risk-list');
const resultMeta = document.getElementById('result-meta');
const openReport = document.getElementById('open-report');
const openJson = document.getElementById('open-json');

analyzeBtn.addEventListener('click', analyze);

async function analyze() {
  const url = urlInput.value.trim();
  const device = document.querySelector('input[name="device"]:checked').value;
  const context = contextInput.value.trim();
  const withLlm = document.getElementById('with-llm').checked;

  if (!url) {
    setStatus('請先輸入網址。', true);
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = '分析中...';
  setStatus('正在開啟頁面、擷取首屏並產生 heatmap。', false);

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, device, context, withLlm })
    });
    const payload = await response.json();
    if (!response.ok || !payload.success) {
      throw new Error(payload.error || '分析失敗。');
    }
    renderResult(payload);
    setStatus('分析完成。', false);
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = '開始分析';
  }
}

function renderResult(payload) {
  const result = payload.data;
  const links = payload.links;
  resultPanel.hidden = false;

  heatmapImg.src = `${links.heatmap}?t=${Date.now()}`;
  openReport.href = links.report;
  openJson.href = links.result;

  resultMeta.textContent = `${result.device} / confidence: ${result.pageState.confidence} / run: ${result.runId}`;

  clusterList.innerHTML = '';
  result.attention.clusters.slice(0, 5).forEach((cluster) => {
    const item = document.createElement('li');
    item.textContent = `${cluster.label} (${cluster.type}) - ${Math.round(cluster.score * 100)}%`;
    clusterList.appendChild(item);
  });

  riskList.innerHTML = '';
  if (!result.pageState.risks.length) {
    const item = document.createElement('li');
    item.textContent = '沒有偵測到明顯風險。';
    riskList.appendChild(item);
  } else {
    result.pageState.risks.forEach((risk) => {
      const item = document.createElement('li');
      item.textContent = risk.message;
      riskList.appendChild(item);
    });
  }

  resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setStatus(message, isError) {
  statusBox.textContent = message;
  statusBox.classList.toggle('error', Boolean(isError));
}
