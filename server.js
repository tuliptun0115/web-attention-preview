require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const express = require('express');

const app = express();
const port = process.env.PORT || 3000;
const projectRoot = __dirname;
const publicRoot = path.join(projectRoot, 'public');
const skillRoot = path.join(projectRoot, 'skills', 'web-attention-preview');
const runtimeDir = path.join(skillRoot, 'runtime');
const analyzerPath = path.join(runtimeDir, 'analyze_attention.js');
const latestDir = path.join(skillRoot, 'report', 'latest');
const runsDir = path.join(skillRoot, 'report', 'runs');

app.use(express.json({ limit: '2mb' }));
app.use(express.static(publicRoot));
app.use('/skill-report', express.static(path.join(skillRoot, 'report')));

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send('User-agent: *\nDisallow: /\n');
});

app.use((_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

app.get('/', (_req, res) => res.sendFile(path.join(publicRoot, 'index.html')));
app.get('/guide', (_req, res) => res.sendFile(path.join(publicRoot, 'guide.html')));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'Web Attention Preview',
    skillReady: fs.existsSync(analyzerPath)
  });
});

app.post('/api/analyze', async (req, res) => {
  const { url, device = 'desktop', context = '', withLlm = false } = req.body || {};

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ success: false, error: '請輸入網址。' });
  }

  if (!['desktop', 'mobile'].includes(device)) {
    return res.status(400).json({ success: false, error: 'device 只支援 desktop 或 mobile。' });
  }

  if (!fs.existsSync(analyzerPath)) {
    return res.status(500).json({ success: false, error: '找不到 skill runtime，請確認 skills/web-attention-preview 是否存在。' });
  }

  const args = [analyzerPath, '--url', url, '--device', device];
  if (context) args.push('--context', String(context));
  if (withLlm) args.push('--with-llm');

  try {
    const output = await runNode(args, runtimeDir);
    const resultPath = path.join(latestDir, 'result.json');
    if (!fs.existsSync(resultPath)) {
      throw new Error('分析完成但找不到 latest/result.json。');
    }

    const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
    res.json({
      success: true,
      data: result,
      links: {
        report: '/skill-report/latest/report.html',
        heatmap: '/skill-report/latest/heatmap.png',
        result: '/skill-report/latest/result.json'
      },
      log: output.trim()
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/latest', (_req, res) => {
  const resultPath = path.join(latestDir, 'result.json');
  if (!fs.existsSync(resultPath)) {
    return res.status(404).json({ success: false, error: '目前沒有最新分析結果。' });
  }

  const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
  res.json({
    success: true,
    data: result,
    links: {
      report: '/skill-report/latest/report.html',
      heatmap: '/skill-report/latest/heatmap.png',
      result: '/skill-report/latest/result.json'
    }
  });
});

app.get('/api/history', (_req, res) => {
  if (!fs.existsSync(runsDir)) return res.json([]);

  const rows = fs.readdirSync(runsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const resultPath = path.join(runsDir, entry.name, 'result.json');
      if (!fs.existsSync(resultPath)) return null;
      try {
        const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
        return {
          runId: result.runId || entry.name,
          url: result.url,
          device: result.device,
          confidence: result.pageState?.confidence,
          report: `/skill-report/runs/${entry.name}/report.html`
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => String(b.runId).localeCompare(String(a.runId)));

  res.json(rows);
});

function runNode(args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd,
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error((stderr || stdout || `Analyzer exited with code ${code}`).trim()));
    });
  });
}

app.listen(port, '127.0.0.1', () => {
  console.log(`Web Attention Preview local UI: http://127.0.0.1:${port}`);
});
