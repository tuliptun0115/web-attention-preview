#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

require('dotenv').config();

process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || 'C:\\tmp\\ms-playwright';
process.env.TEMP = 'C:\\tmp';
process.env.TMP = 'C:\\tmp';
fs.mkdirSync(process.env.TEMP, { recursive: true });

const sharp = require('sharp');
const { chromium } = require('playwright');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const SKILL_ROOT = path.resolve(__dirname, '..');
const REPORT_ROOT = path.join(SKILL_ROOT, 'report');
const RUNS_DIR = path.join(REPORT_ROOT, 'runs');
const LATEST_DIR = path.join(REPORT_ROOT, 'latest');

const DEVICE_PRESETS = {
  desktop: { width: 1280, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
};

function parseArgs(argv) {
  const args = { device: 'desktop', withLlm: false, context: '' };
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--url') args.url = argv[++i];
    else if (token === '--device') args.device = argv[++i];
    else if (token === '--context') args.context = argv[++i];
    else if (token === '--output') args.output = argv[++i];
    else if (token === '--local-storage-key') args.localStorageKey = argv[++i];
    else if (token === '--local-storage-file') args.localStorageFile = argv[++i];
    else if (token === '--with-llm') args.withLlm = true;
    else if (token === '--skip-llm') args.withLlm = false;
    else if (token === '--help' || token === '-h') args.help = true;
  }
  return args;
}

function printHelp() {
  console.log([
    'Usage:',
    '  node analyze_attention.js --url <https://example.com> [--device desktop|mobile] [--context "focus on CTA"] [--with-llm]',
    '',
    'Outputs:',
    '  ../report/runs/<run-id>/heatmap.png',
    '  ../report/runs/<run-id>/result.json',
    '  ../report/runs/<run-id>/report.html',
    '',
    'Latest shortcut:',
    '  ../report/latest/heatmap.png',
    '  ../report/latest/result.json',
    '  ../report/latest/report.html'
  ].join('\n'));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanLabel(value, fallback) {
  const trimmed = (value || '').replace(/\s+/g, ' ').trim();
  return trimmed ? trimmed.slice(0, 80) : fallback;
}

function normalizeComparableUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = '';
    if (parsed.pathname !== '/' && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.replace(/\/+$/, '');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function buildRunId() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '_',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
    '_',
    String(now.getMilliseconds()).padStart(3, '0')
  ].join('');
}

function normalizeConfidence(risks) {
  const hasLargeOverlay = risks.some((risk) => risk.coverage >= 0.3);
  const hasRedirect = risks.some((risk) => risk.kind === 'redirect');
  const hasStateMismatch = risks.some((risk) => risk.kind === 'state');
  const hasCaptureFailure = risks.some((risk) => risk.kind === 'capture');

  if (hasLargeOverlay || hasRedirect || hasStateMismatch || hasCaptureFailure) return 'low';
  if (risks.length > 0) return 'medium';
  return 'high';
}

function baseScoreByType(type) {
  const table = {
    h1: 0.9,
    cta: 0.86,
    hero: 0.8,
    h2: 0.72,
    h3: 0.58,
    nav: 0.34,
    footer: 0.12
  };
  return table[type] || 0.2;
}

function scoreBlocks(blocks, viewport, captureHeight) {
  const scored = blocks.map((block) => {
    let raw = baseScoreByType(block.type);

    const xRatio = block.cx / viewport.width;
    if (xRatio >= 0.4 && xRatio <= 0.6) raw *= 1.2;
    else if (xRatio >= 0.3 && xRatio <= 0.7) raw *= 1.08;
    else if (xRatio <= 0.2 || xRatio >= 0.8) raw *= 0.86;

    const yRatio = block.cy / captureHeight;
    if (yRatio <= 0.25) raw *= 1.35;
    else if (yRatio <= 0.5) raw *= 1.1;
    else if (yRatio <= 0.7) raw *= 0.9;
    else if (yRatio >= 0.85) raw *= 0.5;

    const areaRatio = (block.w * block.h) / (viewport.width * viewport.height);
    raw *= 1 + Math.min(areaRatio * 0.6, 0.5);

    if (block.fontSize > 36) raw *= 1.3;
    else if (block.fontSize > 24) raw *= 1.18;
    else if (block.fontSize > 18) raw *= 1.08;

    if (block.fontWeight >= 700) raw *= 1.12;

    return { ...block, rawScore: raw };
  });

  const maxRaw = Math.max(...scored.map((item) => item.rawScore), 1);

  return scored
    .map((item) => ({ ...item, score: Math.max(0, Math.min(1, item.rawScore / maxRaw)) }))
    .filter((item) => item.score >= 0.08)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

function buildOverlaySvg(width, height, clusters) {
  const defs = [];
  const circles = [];

  clusters.forEach((cluster, index) => {
    const radius = Math.round(60 + cluster.score * 110);
    const id = `g${index}`;

    defs.push(
      `<radialGradient id="${id}" cx="50%" cy="50%" r="50%">` +
      `<stop offset="0%" stop-color="rgba(255,0,0,${(0.45 + cluster.score * 0.35).toFixed(3)})"/>` +
      `<stop offset="45%" stop-color="rgba(255,165,0,${(0.28 + cluster.score * 0.22).toFixed(3)})"/>` +
      `<stop offset="70%" stop-color="rgba(255,255,0,${(0.18 + cluster.score * 0.15).toFixed(3)})"/>` +
      '<stop offset="100%" stop-color="rgba(0,255,255,0)"/>' +
      '</radialGradient>'
    );

    circles.push(`<circle cx="${cluster.cx}" cy="${cluster.cy}" r="${radius}" fill="url(#${id})" />`);
  });

  return Buffer.from(
    `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">` +
    `<defs>${defs.join('')}</defs>` +
    `${circles.join('')}` +
    '</svg>'
  );
}

function confidenceLabel(confidence) {
  if (confidence === 'high') return '高';
  if (confidence === 'medium') return '中';
  return '低';
}

function buildHtmlReport(result) {
  const topItems = result.attention.clusters.slice(0, 5).map((cluster, index) =>
    `<li><strong>${index + 1}. ${escapeHtml(cluster.label)}</strong><span>${escapeHtml(cluster.type)} / ${Math.round(cluster.score * 100)}%</span></li>`
  ).join('');

  const risks = result.pageState.risks.length
    ? `<ul>${result.pageState.risks.map((risk) => `<li>${escapeHtml(risk.message)}</li>`).join('')}</ul>`
    : '<p>沒有偵測到明顯的 redirect、遮罩或狀態風險。</p>';

  const insights = result.insights.length
    ? `<ul>${result.insights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
    : '<p>本次未啟用 LLM，以下結果來自版面與 DOM heuristic。若要取得 PM 可直接討論的建議，可用 <code>--with-llm</code> 重新分析。</p>';

  return `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex, nofollow">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Web Attention Preview Report</title>
  <style>
    :root { color-scheme: light; --ink:#14213d; --muted:#5c6472; --line:#d9dee8; --panel:#ffffff; --bg:#f5f7fb; --brand:#0057ff; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:"Microsoft JhengHei", "Noto Sans TC", Arial, sans-serif; background:var(--bg); color:var(--ink); }
    main { max-width:1120px; margin:0 auto; padding:28px 20px 40px; }
    header { display:flex; justify-content:space-between; gap:20px; align-items:flex-start; margin-bottom:20px; }
    h1 { margin:0 0 8px; font-size:28px; letter-spacing:0; }
    h2 { margin:0 0 12px; font-size:18px; }
    p { line-height:1.7; color:var(--muted); }
    .meta { color:var(--muted); display:grid; gap:4px; font-size:14px; }
    .badge { display:inline-flex; align-items:center; justify-content:center; min-width:44px; padding:6px 10px; border-radius:8px; background:#eaf1ff; color:#073b9a; font-weight:700; }
    .hero { width:100%; border:1px solid var(--line); border-radius:8px; background:#fff; overflow:hidden; }
    img { display:block; width:100%; height:auto; }
    .grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(280px,0.65fr); gap:18px; margin-top:18px; }
    section { background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:18px; }
    ol, ul { margin:0; padding-left:20px; line-height:1.7; }
    li span { display:block; color:var(--muted); font-size:13px; }
    code { background:#edf2f7; padding:2px 5px; border-radius:4px; }
    @media (max-width: 820px) { header, .grid { display:block; } section { margin-top:14px; } }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <h1>Web Attention Preview</h1>
        <div class="meta">
          <div>輸入網址：${escapeHtml(result.url)}</div>
          <div>最終網址：${escapeHtml(result.pageState.finalUrl)}</div>
          <div>裝置：${escapeHtml(result.device)} / Run ID：${escapeHtml(result.runId)}</div>
        </div>
      </div>
      <div class="badge">信心 ${confidenceLabel(result.pageState.confidence)}</div>
    </header>
    <div class="hero"><img src="./heatmap.png" alt="attention heatmap preview"></div>
    <div class="grid">
      <section>
        <h2>Top 5 注意力區塊</h2>
        <ol>${topItems}</ol>
      </section>
      <section>
        <h2>風險與提醒</h2>
        ${risks}
      </section>
      <section>
        <h2>LLM 分析建議</h2>
        ${insights}
      </section>
      <section>
        <h2>方法說明</h2>
        <p>這是快速預覽工具，不等於真實 eye-tracking。它使用 DOM 結構、元素位置、尺寸、字級、權重與首屏視覺熱區估算注意力，適合用來抓頁面第一眼問題。</p>
      </section>
    </div>
  </main>
</body>
</html>`;
}

function syncLatestFiles(runFiles) {
  ensureDir(LATEST_DIR);
  fs.copyFileSync(runFiles.screenshotPath, path.join(LATEST_DIR, 'screenshot.png'));
  fs.copyFileSync(runFiles.heatmapPath, path.join(LATEST_DIR, 'heatmap.png'));
  fs.copyFileSync(runFiles.resultPath, path.join(LATEST_DIR, 'result.json'));
  fs.copyFileSync(runFiles.reportPath, path.join(LATEST_DIR, 'report.html'));
}

async function maybeGenerateInsights(result, context) {
  if (!result.withLlm || !process.env.GEMINI_API_KEY) {
    return { insights: [], usage: { totalTokens: 0, thoughtTokens: 0, estimatedTWD: 0 } };
  }

  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
      thinkingConfig: { thinkingBudget: 512 }
    }
  });

  const payload = {
    url: result.url,
    device: result.device,
    context: context || '',
    confidence: result.pageState.confidence,
    risks: result.pageState.risks.map((risk) => risk.message),
    clusters: result.attention.clusters.slice(0, 5).map((cluster) => ({
      label: cluster.label,
      type: cluster.type,
      score: Number(cluster.score.toFixed(3)),
      x: cluster.cx,
      y: cluster.cy
    }))
  };

  const prompt = [
    '你是資深 UX / PM 顧問。請根據 attention clusters、page state 與使用者 context，輸出 3 到 5 則可以直接拿去討論的觀察。',
    '限制：不要聲稱這是真實 eye-tracking；請明確說這是 layout heuristic preview。',
    '輸出只允許 JSON，格式為 {"insights":["...","..."]}。',
    JSON.stringify(payload)
  ].join('\n');

  const response = await model.generateContent(prompt);
  const text = response.response.text();
  const parsed = JSON.parse(text);
  const insights = Array.isArray(parsed.insights) ? parsed.insights.slice(0, 5) : [];
  const usageMetadata = response.response.usageMetadata || {};
  const totalTokens = Number(usageMetadata.totalTokenCount || 0);
  const thoughtTokens = Number(usageMetadata.thoughtTokenCount || 0);

  return {
    insights,
    usage: {
      totalTokens,
      thoughtTokens,
      estimatedTWD: Number((totalTokens * 0.000033).toFixed(4))
    }
  };
}

async function main() {
  const args = parseArgs(process.argv);

  if (args.help || !args.url) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  if (!DEVICE_PRESETS[args.device]) {
    console.error(`Unsupported device: ${args.device}`);
    process.exit(1);
  }

  ensureDir(RUNS_DIR);
  ensureDir(LATEST_DIR);

  const runId = buildRunId();
  const runDir = path.join(RUNS_DIR, runId);
  ensureDir(runDir);

  const preset = DEVICE_PRESETS[args.device];
  const rawScreenshotPath = path.join(runDir, 'screenshot.png');
  const heatmapPath = args.output ? path.resolve(args.output) : path.join(runDir, 'heatmap.png');
  const resultPath = path.join(runDir, 'result.json');
  const reportPath = path.join(runDir, 'report.html');

  const browser = await chromium.launch({ headless: true });

  try {
    const browserContext = await browser.newContext({
      viewport: { width: preset.width, height: preset.height },
      isMobile: preset.isMobile,
      hasTouch: preset.hasTouch,
      deviceScaleFactor: preset.deviceScaleFactor
    });

    if (args.localStorageKey && args.localStorageFile) {
      const localStorageValue = fs.readFileSync(path.resolve(args.localStorageFile), 'utf8');
      await browserContext.addInitScript(
        ({ key, value }) => {
          window.localStorage.setItem(key, value);
        },
        { key: args.localStorageKey, value: localStorageValue }
      );
    }

    const page = await browserContext.newPage();
    await page.goto(args.url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(1200);

    const state = await page.evaluate(() => {
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const selectors = [
        '[class*="cookie"]',
        '[class*="consent"]',
        '[class*="gdpr"]',
        '[class*="paywall"]',
        '[class*="modal"]',
        '[class*="overlay"]',
        '[class*="popup"]',
        '[id*="cookie"]',
        '[id*="consent"]'
      ];
      const risks = [];

      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach((el) => {
          const rect = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || rect.width < 50 || rect.height < 50) return;

          const coverage = Math.max(0, Math.min(rect.right, viewport.width) - Math.max(rect.left, 0)) *
            Math.max(0, Math.min(rect.bottom, viewport.height) - Math.max(rect.top, 0)) /
            (viewport.width * viewport.height);

          if (coverage > 0.1) {
            risks.push({
              kind: 'overlay',
              selector,
              coverage,
              message: `偵測到可能遮住首屏的元素 ${selector}，約覆蓋 ${Math.round(coverage * 100)}%。`
            });
          }
        });
      });

      return {
        viewport,
        finalUrl: window.location.href,
        risks
      };
    });

    if (normalizeComparableUrl(state.finalUrl) !== normalizeComparableUrl(args.url)) {
      state.risks.push({
        kind: 'redirect',
        coverage: 0,
        message: `頁面發生 redirect，最終網址是 ${state.finalUrl}。`
      });
    }

    state.confidence = normalizeConfidence(state.risks);

    const blocksData = await page.evaluate(() => {
      const blocks = [];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxY = vh * 2;

      function isVisible(rect, style) {
        return rect.width >= 20 &&
          rect.height >= 10 &&
          rect.top <= maxY &&
          rect.bottom >= -50 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          Number(style.opacity || 1) > 0.05;
      }

      function pushBlock(el, type) {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (!isVisible(rect, style)) return;

        blocks.push({
          type,
          label: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('alt') || type)
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80),
          cx: Math.round(rect.left + rect.width / 2),
          cy: Math.round(rect.top + rect.height / 2),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
          fontSize: parseFloat(style.fontSize) || 0,
          fontWeight: parseFloat(style.fontWeight) || 400
        });
      }

      document.querySelectorAll('h1').forEach((el) => pushBlock(el, 'h1'));
      document.querySelectorAll('h2').forEach((el) => pushBlock(el, 'h2'));
      document.querySelectorAll('h3').forEach((el) => pushBlock(el, 'h3'));

      const ctaRe = /btn|button|cta|buy|subscribe|join|get started|sign up|learn more|start|download|開始|立即|免費|註冊|訂閱|加入|了解更多|閱讀更多|立即體驗|下載|購買/i;
      document.querySelectorAll('button, a, [role="button"]').forEach((el) => {
        const merged = `${el.innerText || ''} ${el.className || ''} ${el.id || ''}`;
        if (ctaRe.test(merged)) pushBlock(el, 'cta');
      });

      let heroAdded = false;
      document.querySelectorAll('img, picture img, [class*="hero"], [class*="banner"], [class*="cover"]').forEach((el) => {
        if (heroAdded) return;
        const rect = el.getBoundingClientRect();
        if (rect.width * rect.height > vw * vh * 0.12) {
          pushBlock(el, 'hero');
          heroAdded = true;
        }
      });

      document.querySelectorAll('nav, header, [role="navigation"]').forEach((el) => pushBlock(el, 'nav'));
      document.querySelectorAll('footer, [class*="footer"]').forEach((el) => pushBlock(el, 'footer'));

      const deduped = [];
      blocks.forEach((block) => {
        const exists = deduped.find((item) =>
          item.type === block.type &&
          Math.abs(item.cx - block.cx) < 20 &&
          Math.abs(item.cy - block.cy) < 20
        );
        if (!exists) deduped.push(block);
      });

      return { vw, vh, blocks: deduped.slice(0, 40) };
    });

    const clusters = scoreBlocks(
      blocksData.blocks,
      { width: blocksData.vw, height: blocksData.vh },
      blocksData.vh * 2
    ).map((block) => ({
      type: block.type,
      label: cleanLabel(block.label, block.type),
      cx: block.cx,
      cy: block.cy,
      w: block.w,
      h: block.h,
      score: Number(block.score.toFixed(4))
    }));

    await page.screenshot({ path: rawScreenshotPath, fullPage: false });

    ensureDir(path.dirname(heatmapPath));
    const overlaySvg = buildOverlaySvg(blocksData.vw, blocksData.vh, clusters);

    await sharp(rawScreenshotPath)
      .composite([{ input: overlaySvg, blend: 'over' }])
      .png()
      .toFile(heatmapPath);

    const result = {
      tool: 'Web Attention Preview',
      skillName: 'web-attention-preview',
      runId,
      runDir: path.relative(SKILL_ROOT, runDir),
      url: args.url,
      device: args.device,
      context: args.context || '',
      withLlm: args.withLlm,
      pageState: {
        finalUrl: state.finalUrl,
        confidence: state.confidence,
        risks: state.risks
      },
      screenshot: {
        path: path.relative(SKILL_ROOT, rawScreenshotPath),
        width: blocksData.vw,
        height: blocksData.vh
      },
      outputs: {
        heatmap: path.relative(SKILL_ROOT, heatmapPath),
        report: path.relative(SKILL_ROOT, reportPath),
        result: path.relative(SKILL_ROOT, resultPath)
      },
      latestOutputs: {
        heatmap: path.relative(SKILL_ROOT, path.join(LATEST_DIR, 'heatmap.png')),
        report: path.relative(SKILL_ROOT, path.join(LATEST_DIR, 'report.html')),
        result: path.relative(SKILL_ROOT, path.join(LATEST_DIR, 'result.json'))
      },
      attention: {
        clusters
      },
      insights: [],
      usage: {
        totalTokens: 0,
        thoughtTokens: 0,
        estimatedTWD: 0
      }
    };

    if (args.withLlm && process.env.GEMINI_API_KEY) {
      try {
        const llmResult = await maybeGenerateInsights(result, args.context);
        result.insights = llmResult.insights;
        result.usage = llmResult.usage;
      } catch (error) {
        result.pageState.risks.push({
          kind: 'llm',
          coverage: 0,
          message: `LLM 分析失敗：${error.message}`
        });
        result.pageState.confidence = normalizeConfidence(result.pageState.risks);
      }
    }

    fs.writeFileSync(resultPath, JSON.stringify(result, null, 2), 'utf8');
    fs.writeFileSync(reportPath, buildHtmlReport(result), 'utf8');
    syncLatestFiles({ screenshotPath: rawScreenshotPath, heatmapPath, resultPath, reportPath });

    console.log('Web Attention Preview completed.');
    console.log(`URL: ${result.url} (${result.device})`);
    console.log(`Confidence: ${result.pageState.confidence}`);
    console.log(`Report: ${result.outputs.report}`);
    console.log(`Latest: ${result.latestOutputs.report}`);
    result.pageState.risks.forEach((risk) => console.log(`- ${risk.message}`));
    console.log('');
    console.log('Top 5 attention clusters:');
    result.attention.clusters.slice(0, 5).forEach((cluster, index) => {
      console.log(`${index + 1}. ${cluster.label} (${cluster.type}) - ${Math.round(cluster.score * 100)}%`);
    });
    console.log('');
    console.log(`heatmap: ${result.outputs.heatmap}`);
    console.log(`json: ${result.outputs.result}`);
    console.log(`report: ${result.outputs.report}`);
    console.log('');
    console.log('Note: this is a layout heuristic preview, not real eye-tracking.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`Analysis failed: ${error.message}`);
  process.exit(1);
});
