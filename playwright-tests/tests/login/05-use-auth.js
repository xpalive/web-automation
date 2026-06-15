/**
 * 步骤 2: 用保存的登录态做无头测试
 *
 * 用法: node playwright-tests/tests/login/05-use-auth.js
 * 自动加载 auth/auth.json，直接以登录状态访问页面，全程无头
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const AUTH_FILE = path.join(__dirname, '../../auth/auth.json');
const SCREENSHOT_DIR = path.join(__dirname, '../../output/screenshots');
const TARGET_URL = 'http://192.168.12.52/index';   // 登录后想访问的页面

(async () => {
  // 检查 auth.json 是否存在
  if (!fs.existsSync(AUTH_FILE)) {
    console.log(`❌ auth.json 不存在！`);
    console.log(`   请先运行: node playwright-tests/tests/login/04-save-auth.js`);
    return;
  }
  console.log(`📂 加载登录态: ${AUTH_FILE}`);

  console.log('🚀 启动浏览器（无头模式）...');
  const browser = await chromium.launch({ headless: true });

  // 关键：用 storageState 加载之前保存的登录态
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
    storageState: AUTH_FILE,    // ← 复用登录态的关键
  });
  const page = await context.newPage();

  console.log(`📄 直接访问目标页（已是登录状态）: ${TARGET_URL}`);
  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  const finalUrl = page.url();
  const title = await page.title();
  console.log(`📋 页面标题: ${title}`);
  console.log(`🔗 当前 URL: ${finalUrl}`);

  // 验证是否真的登录成功（如果跳转到 /login 说明登录态已过期）
  if (finalUrl.includes('/login')) {
    console.log(`\n❌ 登录态已过期，被重定向回登录页`);
    console.log(`   请重新运行: node playwright-tests/tests/login/04-save-auth.js`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-auth-expired.png'), fullPage: true });
    await browser.close();
    return;
  }

  console.log(`\n✅ 登录态有效！已成功访问内部页面`);

  // 截图
  const shotPath = path.join(SCREENSHOT_DIR, '05-authed-page.png');
  await page.screenshot({ path: shotPath, fullPage: true });
  console.log(`📸 截图保存: ${shotPath}`);

  // 这里可以继续做你想做的测试，比如：
  // - 检查页面元素
  // - 点击菜单
  // - 进入子页面
  // - 截图各个功能页

  console.log('\n🎉 测试完成！');
  await browser.close();
})();
