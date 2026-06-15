/**
 * 直接登录测试 (未处理验证码，会因验证码失败)
 *
 * 用法: node playwright-tests/tests/login/02-direct-login.js
 */
const { chromium } = require('playwright');
const path = require('path');

const SCREENSHOT_DIR = path.join(__dirname, '../../output/screenshots');

(async () => {
  const url = 'http://192.168.12.52/login?redirect=%2Findex';
  const username = 'admin';
  const password = 'gfzx@123';

  console.log('🚀 启动浏览器...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();

  // ===== 步骤 1: 打开登录页 =====
  console.log(`\n📄 步骤 1: 访问登录页`);
  console.log(`   URL: ${url}`);
  try {
    const response = await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });
    console.log(`   ✅ HTTP 状态: ${response.status()}`);
  } catch (e) {
    console.log(`   ❌ 页面加载失败: ${e.message}`);
    await browser.close();
    return;
  }

  await page.waitForTimeout(1500);
  const loginPageTitle = await page.title();
  console.log(`   📋 页面标题: ${loginPageTitle}`);

  // 截图：登录前
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-step1-before.png'), fullPage: true });
  console.log(`   📸 截图: 02-step1-before.png`);

  // ===== 步骤 2: 定位输入框 =====
  console.log(`\n🔍 步骤 2: 定位登录表单元素`);
  const formInfo = await page.evaluate(() => {
    const inputs = Array.from(document.querySelectorAll('input'));
    return inputs.map(input => ({
      type: input.type,
      name: input.name,
      placeholder: input.placeholder,
      id: input.id,
    }));
  });
  console.log(`   找到 ${formInfo.length} 个输入框:`);
  formInfo.forEach((f, i) => {
    console.log(`   [${i}] type=${f.type}, name=${f.name}, placeholder="${f.placeholder}", id=${f.id}`);
  });

  // ===== 步骤 3: 填写账号密码 =====
  console.log(`\n✍️  步骤 3: 填写账号密码`);

  // 尝试多种选择器找到用户名输入框
  let usernameSelector = null;
  const usernameTries = [
    'input[name="username"]',
    'input[placeholder*="账号"]',
    'input[placeholder*="用户"]',
    'input[type="text"]:visible',
    'input[type="text"]',
  ];
  for (const sel of usernameTries) {
    try {
      const el = await page.$(sel);
      if (el) {
        usernameSelector = sel;
        break;
      }
    } catch (e) {}
  }

  if (!usernameSelector) {
    console.log('   ❌ 未找到用户名输入框');
    await browser.close();
    return;
  }
  console.log(`   ✅ 用户名选择器: ${usernameSelector}`);

  const passwordSelector = 'input[type="password"]';
  const passEl = await page.$(passwordSelector);
  if (!passEl) {
    console.log('   ❌ 未找到密码输入框');
    await browser.close();
    return;
  }
  console.log(`   ✅ 密码选择器: ${passwordSelector}`);

  // 清空再输入
  await page.fill(usernameSelector, '');
  await page.fill(usernameSelector, username);
  await page.fill(passwordSelector, '');
  await page.fill(passwordSelector, password);
  console.log(`   ✅ 已填入账号: ${username}`);
  console.log(`   ✅ 已填入密码: ${'*'.repeat(password.length)}`);

  // 截图：填表后
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-step2-filled.png'), fullPage: true });
  console.log(`   📸 截图: 02-step2-filled.png`);

  // ===== 步骤 4: 检查是否有验证码 =====
  console.log(`\n🔐 步骤 4: 检查验证码`);
  const hasCaptcha = await page.evaluate(() => {
    // 找到所有可见的图片和验证码相关输入
    const imgs = Array.from(document.querySelectorAll('img'));
    const captchaImg = imgs.find(img => {
      const src = (img.src || '').toLowerCase();
      const alt = (img.alt || '').toLowerCase();
      return src.includes('captcha') || src.includes('verify') || src.includes('code') ||
             alt.includes('验证') || alt.includes('captcha');
    });
    const captchaInput = document.querySelector('input[placeholder*="验证"], input[name*="captcha"], input[name*="code"]');
    return {
      hasCaptchaImg: !!captchaImg,
      captchaImgSrc: captchaImg ? captchaImg.src : null,
      hasCaptchaInput: !!captchaInput,
      captchaPlaceholder: captchaInput ? captchaInput.placeholder : null,
    };
  });

  if (hasCaptcha.hasCaptchaImg || hasCaptcha.hasCaptchaInput) {
    console.log(`   ⚠️  检测到验证码！`);
    if (hasCaptcha.hasCaptchaImg) console.log(`      验证码图片: ${hasCaptcha.captchaImgSrc}`);
    if (hasCaptcha.hasCaptchaInput) console.log(`      验证码输入框: placeholder="${hasCaptcha.captchaPlaceholder}"`);
    console.log(`   💡 验证码无法自动识别，登录可能失败。已截图保留现场。`);
  } else {
    console.log(`   ✅ 未检测到验证码`);
  }

  // ===== 步骤 5: 点击登录 =====
  console.log(`\n👆 步骤 5: 点击登录按钮`);

  // 查找登录按钮
  const loginBtnSelectors = [
    'button:has-text("登录")',
    'button:has-text("立即登录")',
    'button[type="submit"]',
    '.login-btn',
    'button',
  ];
  let clicked = false;
  for (const sel of loginBtnSelectors) {
    try {
      const btn = await page.$(sel);
      if (btn) {
        await btn.click();
        console.log(`   ✅ 已点击 (选择器: ${sel})`);
        clicked = true;
        break;
      }
    } catch (e) {}
  }
  if (!clicked) {
    // 兜底：按回车
    await page.keyboard.press('Enter');
    console.log(`   ⏎  按 Enter 提交`);
  }

  // 等待响应
  console.log(`\n⏳ 等待登录响应...`);
  await page.waitForTimeout(4000);

  // ===== 步骤 6: 验证登录结果 =====
  console.log(`\n🔎 步骤 6: 验证登录结果`);
  const finalUrl = page.url();
  const finalTitle = await page.title();
  console.log(`   📋 最终页面标题: ${finalTitle}`);
  console.log(`   🔗 最终 URL: ${finalUrl}`);

  // 检查页面是否变化（是否跳转走 login）
  const stillOnLogin = finalUrl.includes('/login');
  // 检查是否有错误提示
  const errorMsg = await page.evaluate(() => {
    const selectors = [
      '.el-message__content',
      '.el-message',
      '.ant-message',
      '.error',
      '.error-msg',
      '[class*="error"]',
      '[class*="message"]',
    ];
    for (const sel of selectors) {
      const els = document.querySelectorAll(sel);
      for (const el of els) {
        const text = el.innerText && el.innerText.trim();
        if (text && text.length < 100) return text;
      }
    }
    return null;
  });

  if (errorMsg) {
    console.log(`   ⚠️  页面提示信息: ${errorMsg}`);
  }

  // 截图：登录后
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-step3-after.png'), fullPage: true });
  console.log(`   📸 截图: 02-step3-after.png`);

  // ===== 总结 =====
  console.log(`\n${'='.repeat(50)}`);
  console.log(`📊 测试结论:`);
  if (!stillOnLogin) {
    console.log(`   ✅ 登录成功！已跳转至: ${finalUrl}`);
  } else {
    console.log(`   ❌ 登录失败！仍停留在登录页`);
    if (errorMsg) console.log(`   💬 错误信息: ${errorMsg}`);
    if (hasCaptcha.hasCaptchaImg || hasCaptcha.hasCaptchaInput) {
      console.log(`   💡 原因可能：存在验证码，自动化无法识别`);
    }
  }
  console.log(`${'='.repeat(50)}`);

  await browser.close();
  console.log(`\n🎉 测试完成！`);
})();
