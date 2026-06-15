/**
 * 登录页元素检查 (不实际登录)
 *
 * 用法: node playwright-tests/tests/login/01-page-check.js
 */
const { chromium } = require('playwright');
const path = require('path');

const SCREENSHOT_DIR = path.join(__dirname, '../../output/screenshots');

(async () => {
  console.log('🚀 启动浏览器...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();

  const url = 'http://2.46.44.68:8081/login?redirect=%2Findex';
  console.log(`📄 访问: ${url}`);

  try {
    const response = await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });
    console.log(`✅ HTTP 状态: ${response.status()}`);
  } catch (e) {
    console.log(`⚠️  页面加载提示: ${e.message}`);
  }

  // 等待页面渲染
  await page.waitForTimeout(2000);

  // 获取页面标题
  const title = await page.title();
  console.log(`📋 页面标题: ${title}`);

  // 获取页面 URL（看是否被重定向）
  console.log(`🔗 当前 URL: ${page.url()}`);

  // 检查页面主要元素
  const checkResult = await page.evaluate(() => {
    const result = {
      hasUsernameInput: !!document.querySelector('input[type="text"], input[name="username"], input[placeholder*="账号"], input[placeholder*="用户"]'),
      hasPasswordInput: !!document.querySelector('input[type="password"]'),
      hasLoginButton: !!document.querySelector('button[type="submit"], button.login, button'),
      bodyText: document.body ? document.body.innerText.substring(0, 200) : '',
      inputCount: document.querySelectorAll('input').length,
      buttonCount: document.querySelectorAll('button').length,
    };
    return result;
  });

  console.log('🔍 页面元素检查:');
  console.log(`   用户名输入框: ${checkResult.hasUsernameInput ? '✅' : '❌'}`);
  console.log(`   密码输入框:   ${checkResult.hasPasswordInput ? '✅' : '❌'}`);
  console.log(`   登录按钮:     ${checkResult.hasLoginButton ? '✅' : '❌'}`);
  console.log(`   输入框数量:   ${checkResult.inputCount}`);
  console.log(`   按钮数量:     ${checkResult.buttonCount}`);
  console.log(`   页面文本预览: ${checkResult.bodyText.replace(/\s+/g, ' ').trim()}`);

  // 截图（全页面）
  const screenshotPath = path.join(SCREENSHOT_DIR, '01-login-page-check.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`📸 截图已保存: ${screenshotPath}`);

  await browser.close();
  console.log('🎉 测试完成！');
})();
