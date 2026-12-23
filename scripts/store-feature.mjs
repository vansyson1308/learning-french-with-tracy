#!/usr/bin/env node
/**
 * Google Play's feature graphic (1024 x 500): the app mark and one line, in both languages.
 * No app name in it: the name waits for the owner (D-3).   node scripts/store-feature.mjs
 */
import { readFileSync } from "fs";

import { chromium } from "playwright-core";

const icon = readFileSync("assets/brand/icon.svg", "utf8");
const LINES = {
  vi: ["Học 9 ngoại ngữ", "bằng tiếng Việt", "Miễn phí · Không quảng cáo · Dùng được khi mất mạng"],
  en: ["Nine languages,", "explained in Vietnamese", "Free · No ads · Works offline"],
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium" });
for (const [ui, [first, second, small]] of Object.entries(LINES)) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.setContent(`<body style="margin:0;width:1024px;height:500px;box-sizing:border-box;display:flex;align-items:center;gap:56px;padding:0 72px;background:#1D4ED8;color:#fff;font-family:'Noto Sans','DejaVu Sans',sans-serif">
    <div style="flex:none;width:216px;height:216px;border-radius:48px;overflow:hidden;box-shadow:0 0 0 6px #fff">${icon.replace('width="1024" height="1024"', 'width="216" height="216"')}</div>
    <div><div style="font-size:56px;font-weight:700;line-height:1.2">${first}<br>${second}</div><div style="font-size:23px;margin-top:20px;white-space:nowrap">${small}</div></div>`);
  await page.screenshot({ path: `store/android/feature-${ui}.png`, omitBackground: false });
}
await browser.close();
