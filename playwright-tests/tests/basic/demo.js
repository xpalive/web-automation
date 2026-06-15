/**
 * Playwright 基础示例：打开网页 + 截图
 *
 * 用法: 在项目根目录 D:\xp\gaokao 下执行:
 *       node playwright-tests/tests/basic/demo.js
 */
const { chromium } = require('playwright');
const path = require('path');

// 路径相对于项目根目录
const SCREENSHOT_DIR = path.join(__dirname, '../../output/screenshots');

(async () => {
  console.log('🚀 启动浏览器...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('📄 打开百度首页...');
  await page.goto('https://www.baidu.com');

  const title = await page.title();
  console.log(`✅ 页面标题: ${title}`);

  const screenshotPath = path.join(SCREENSHOT_DIR, 'baidu-demo.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log(`📸 截图已保存: ${screenshotPath}`);

  await browser.close();
  console.log('🎉 测试完成！');
})();
