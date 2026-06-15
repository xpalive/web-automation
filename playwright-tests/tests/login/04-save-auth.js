/**
 * 步骤 1: 人工登录并保存登录态 (有头模式)
 *
 * 用法: node playwright-tests/tests/login/04-save-auth.js
 * 浏览器会弹出，请手动完成验证码 + 点击登录
 * 登录成功后会自动保存 cookies 到 auth/auth.json
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = 'http://192.168.12.52/login?redirect=%2Findex';
const AUTH_FILE = path.join(__dirname, '../../auth/auth.json');
const SCREENSHOT_DIR = path.join(__dirname, '../../output/screenshots');

(async () => {
  console.log('🚀 启动浏览器（有头模式，你会看到浏览器窗口）...');
  const browser = await chromium.launch({
    headless: false,    // 关键：有头模式，让你看到浏览器
    slowMo: 100,        // 操作慢一点，方便观察
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();

  console.log(`📄 打开登录页: ${URL}`);
  await page.goto(URL);

  // 自动填写账号密码（验证码留给你）
  console.log('\n✍️  自动填入账号密码...');
  try {
    await page.fill('input[placeholder*="账号"]', 'admin');
    await page.fill('input[type="password"]', 'gfzx@123');
    console.log('   ✅ 已填入 admin / gfzx@123');
  } catch (e) {
    console.log('   ⚠️  自动填写失败，请手动输入');
  }

  console.log('\n' + '='.repeat(60));
  console.log('👉 请在浏览器中完成以下操作：');
  console.log('   1. 输入验证码');
  console.log('   2. 点击"登录"按钮');
  console.log('   3. 等待跳转到主页');
  console.log('='.repeat(60));
  console.log('\n⏳ 正在等待登录成功（最长 3 分钟）...');

  // 等待 URL 跳转走 login 页（即登录成功）
  try {
    await page.waitForURL(url => !url.toString().includes('/login'), {
      timeout: 180000,  // 3 分钟
    });
    console.log(`\n✅ 检测到登录成功！当前 URL: ${page.url()}`);
  } catch (e) {
    console.log('\n❌ 超时未检测到登录成功，请检查是否已登录');
    await browser.close();
    return;
  }

  // 等待页面稳定
  await page.waitForTimeout(2000);

  // 保存登录态
  await context.storageState({ path: AUTH_FILE });
  console.log(`\n💾 登录态已保存到: ${AUTH_FILE}`);
  console.log(`   文件大小: ${fs.statSync(AUTH_FILE).size} 字节`);

  // 截图首页留念
  const homeShot = path.join(SCREENSHOT_DIR, '04-login-success-home.png');
  await page.screenshot({ path: homeShot, fullPage: true });
  console.log(`📸 主页截图: ${homeShot}`);

  console.log('\n' + '='.repeat(60));
  console.log('🎉 完成！下次跑测试请用 05-use-auth.js');
  console.log('   它会自动加载 auth.json，不用再登录');
  console.log('='.repeat(60));

  await browser.close();
})();
