// PREVIEW render (720x1280). Not the final export.
// Usage: node scripts/render-preview.mjs [compId ...]
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import {normalise} from './loudnorm.mjs';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['KekPisang', 'RotiDohFrozen', 'SundriedTomato', 'ChocCoinSoalan'];
const browserExecutable = process.env.CHROME_PATH;
const serveUrl = process.env.BUNDLE || (await bundle({entryPoint: path.resolve('src/index.ts')}));
for (const id of ids) {
  const composition = await selectComposition({serveUrl, id, browserExecutable});
  const outputLocation = `out/preview/${id}-PREVIEW.mp4`;
  const t0 = Date.now();
  await renderMedia({
    serveUrl, composition, codec: 'h264', outputLocation, browserExecutable,
    scale: 2 / 3, crf: 21, jpegQuality: 92, /* 720x1280: the cook judges sharpness on the preview */ concurrency: Number(process.env.CONCURRENCY || 4),
    audioBitrate: '128k', chromiumOptions: {gl: 'swangle'},
    onProgress: ({progress}) => { if (Math.round(progress * 100) % 10 === 0) process.stdout.write(`\r${id} ${Math.round(progress * 100)}%   `); },
  });
  const m = normalise(outputLocation);
  console.log(`\nloudness ${m.input_i} LUFS -> -14 LUFS`);
  console.log(`${outputLocation} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
