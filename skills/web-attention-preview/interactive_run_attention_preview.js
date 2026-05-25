#!/usr/bin/env node

const path = require('path');
const readline = require('readline/promises');
const { stdin, stdout } = require('process');
const { spawn } = require('child_process');

async function main() {
  const skillRoot = __dirname;
  const runtimeScript = path.join(skillRoot, 'runtime', 'analyze_attention.js');
  const latestReportHtml = path.join(skillRoot, 'report', 'latest', 'report.html');
  const runsRoot = path.join(skillRoot, 'report', 'runs');

  const rl = readline.createInterface({ input: stdin, output: stdout });

  try {
    console.log('Web Attention Preview - interactive mode');
    console.log('');

    const url = (await rl.question('URL: ')).trim();
    if (!url) {
      console.log('URL is required.');
      process.exit(1);
    }

    console.log('');
    console.log('Device:');
    console.log('1. desktop');
    console.log('2. mobile');
    const deviceChoice = (await rl.question('Choose 1 or 2 (default 1): ')).trim();
    const device = deviceChoice === '2' ? 'mobile' : 'desktop';

    console.log('');
    const context = (await rl.question('Optional context (press Enter to skip): ')).trim();

    console.log('');
    const llmChoice = (await rl.question('Use LLM suggestions? y/N: ')).trim().toLowerCase();
    const withLlm = llmChoice === 'y';
    let runtimeApiKey = '';
    if (withLlm) {
      runtimeApiKey = (await rl.question('Gemini API key (press Enter to use runtime/.env): ')).trim();
    }

    console.log('');
    const useLocalStorage = (await rl.question('Inject localStorage JSON? y/N: ')).trim().toLowerCase() === 'y';
    let localStorageKey = '';
    let localStorageFile = '';
    if (useLocalStorage) {
      localStorageKey = (await rl.question('localStorage key (default web_attention_preview_state): ')).trim() || 'web_attention_preview_state';
      localStorageFile = (await rl.question('localStorage JSON file path: ')).trim();
    }

    const args = [runtimeScript, '--url', url, '--device', device];
    if (context) args.push('--context', context);
    if (withLlm) args.push('--with-llm');
    if (localStorageKey && localStorageFile) {
      args.push('--local-storage-key', localStorageKey, '--local-storage-file', localStorageFile);
    }

    console.log('');
    console.log('Running analysis...');
    console.log('');

    const env = { ...process.env };
    if (runtimeApiKey) {
      env.GEMINI_API_KEY = runtimeApiKey;
    }

    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, {
        cwd: path.join(skillRoot, 'runtime'),
        env,
        stdio: 'inherit'
      });

      child.on('exit', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`analyzer exited with code ${code}`));
      });
      child.on('error', reject);
    });

    console.log('');
    console.log('Done.');
    console.log(`Latest report: ${latestReportHtml}`);
    console.log(`Run history: ${runsRoot}`);
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error('');
  console.error(`Analysis failed: ${error.message}`);
  process.exit(1);
});
