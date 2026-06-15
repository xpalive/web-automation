/**
 * OCR 识别验证码登录 (实测 Tesseract 对此验证码识别率约 0%)
 *
 * 用法: node playwright-tests/tests/login/03-ocr-login.js
 * 注: 需要 tesseract.js 和 sharp 包，根目录执行
 */
const { chromium } = require('playwright');
const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const URL = 'http://192.168.12.52/login?redirect=%2Findex';
const USERNAME = 'admin';
const PASSWORD = 'gfzx@123';
const MAX_RETRY = 8;

const CAPTCHA_DIR = path.join(__dirname, '../../output/captchas');
const SCREENSHOT_DIR = path.join(__dirname, '../../output/screenshots');

(async () => {
  console.log('🚀 启动浏览器...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();

  console.log(`📄 访问: ${URL}`);
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500);

  let success = false;

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`🔄 第 ${attempt}/${MAX_RETRY} 次尝试`);
    console.log(`${'='.repeat(50)}`);

    // 1. 直接获取验证码图片的 base64 数据
    console.log(`📸 步骤 1: 提取验证码 base64`);
    const captchaBase64 = await page.evaluate(() => {
      const img = document.querySelector('img.login-code-img');
      return img ? img.src : null;
    });

    if (!captchaBase64) {
      console.log('   ❌ 未找到 .login-code-img 元素');
      break;
    }

    // 解析 base64
    const matches = captchaBase64.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      console.log('   ❌ 验证码不是 base64 格式');
      break;
    }
    const buffer = Buffer.from(matches[2], 'base64');

    // 通过 magic bytes 判断真实格式，前端的 mime 不可信
    let realExt = matches[1];
    const head = buffer.slice(0, 4).toString('hex');
    if (head.startsWith('ffd8ff')) realExt = 'jpg';
    else if (head.startsWith('89504e47')) realExt = 'png';
    else if (head.startsWith('47494638')) realExt = 'gif';
    else if (head.startsWith('424d')) realExt = 'bmp';

    const captchaPath = path.join(CAPTCHA_DIR, `captcha-${attempt}.${realExt}`);
    fs.writeFileSync(captchaPath, buffer);
    console.log(`   ✅ 验证码保存: ${captchaPath} (${buffer.length} 字节, 声明=${matches[1]}, 实际=${realExt})`);

    // 1.5 图像预处理：放大 4 倍 + 灰度 + 二值化（提高 OCR 识别率）
    const processedPath = path.join(CAPTCHA_DIR, `captcha-${attempt}-processed.png`);
    await sharp(captchaPath)
      .resize({ width: 600 })       // 放大到 600 宽（原本 133）
      .grayscale()                   // 灰度化
      .normalize()                   // 归一化对比度
      .threshold(140)                // 二值化（黑白）
      .toFile(processedPath);
    console.log(`   🎨 预处理后: ${processedPath}`);

    // 2. OCR 识别（用处理后的图片）
    console.log(`🤖 步骤 2: OCR 识别...`);
    const result = await Tesseract.recognize(processedPath, 'eng', {
      logger: () => {},
      tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    });
    let captchaText = result.data.text.trim().replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '');
    console.log(`   📝 OCR 原始: "${result.data.text.trim()}"`);
    console.log(`   ✨ 清洗后: "${captchaText}"  (置信度: ${result.data.confidence.toFixed(1)}%)`);

    if (captchaText.length < 3 || captchaText.length > 6) {
      console.log(`   ⚠️  长度异常，刷新重试`);
      // 点击图片刷新验证码
      await page.click('img.login-code-img');
      await page.waitForTimeout(1500);
      continue;
    }

    // 3. 填写表单
    console.log(`✍️  步骤 3: 填写表单`);
    await page.fill('input[placeholder*="账号"]', '');
    await page.fill('input[placeholder*="账号"]', USERNAME);
    await page.fill('input[type="password"]', '');
    await page.fill('input[type="password"]', PASSWORD);
    await page.fill('input[placeholder*="验证"]', '');
    await page.fill('input[placeholder*="验证"]', captchaText);
    console.log(`   ✅ 账号: ${USERNAME} / 密码: ******** / 验证码: ${captchaText}`);

    // 4. 点击登录
    console.log(`👆 步骤 4: 提交登录`);
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(3000);

    // 5. 检查结果
    const finalUrl = page.url();
    const errorMsg = await page.evaluate(() => {
      const els = document.querySelectorAll('.el-message__content, .el-message, [class*="error"], [class*="message"]');
      for (const el of els) {
        const text = el.innerText && el.innerText.trim();
        if (text && text.length < 100) return text;
      }
      return null;
    });

    console.log(`🔎 步骤 5: 验证结果`);
    console.log(`   🔗 URL: ${finalUrl}`);
    if (errorMsg) console.log(`   💬 系统提示: ${errorMsg}`);

    if (!finalUrl.includes('/login')) {
      console.log(`\n   🎉🎉🎉 ✅ 登录成功！`);
      // 截图主页
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-ocr-login-success.png'), fullPage: true });
      console.log(`   📸 主页截图: 03-ocr-login-success.png`);
      success = true;
      break;
    } else {
      console.log(`   ❌ 登录失败（验证码错误或OCR识别错），重试中...`);
      await page.waitForTimeout(2000);
      // 刷新验证码
      try {
        await page.click('img.login-code-img');
        await page.waitForTimeout(1500);
      } catch (e) {}
    }
  }

  if (!success) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-ocr-login-fail.png'), fullPage: true });
    console.log(`\n📸 最终失败截图: 03-ocr-login-fail.png`);
  }

  console.log(`\n${'='.repeat(50)}`);
  console.log(`📊 最终结果: ${success ? '✅ 登录成功' : `❌ ${MAX_RETRY} 次尝试均失败`}`);
  console.log(`${'='.repeat(50)}`);

  await browser.close();
})();
