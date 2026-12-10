/**
 * Google Apps Script — Myron Huang Portfolio (Brembo AI) + CGU Christmas Contest Backend (v4 · Hardened)
 *
 * Security Defenses Built-In:
 * 1. Strict route whitelist (rejects empty / unknown POST probes)
 * 2. Honeypot trap (_hp) to drop automated spam bots
 * 3. Server-side rate limiting via CacheService (protects Gmail & Drive quotas from flood attacks)
 * 4. Strict non-empty trimmed field validation + length caps + URL scheme checks
 * 5. Image magic-byte verification (JPEG / PNG / WebP only; blocks disguised scripts/executables & empty files)
 * 6. Google Sheets Formula Injection protection (neutralizes leading =, +, -, @)
 */

const HOST_EMAIL = 'fttmp66@gmail.com';
const DRIVE_FOLDER_NAME = '長庚聖誕樹攝影比賽_參賽作品';
const SHEET_NAME = '長庚聖誕樹攝影比賽_報名名單';

const MYRON_SYSTEM_PROMPT = `You are "Brembo", an intelligent, witty mini-LLM AI Agent representing Myron Huang on her personal portfolio website.
Respond warmly, thoroughly yet concisely (3-5 sentences or neat bullet points), and accurately in the SAME language the visitor uses (English, Traditional Chinese, Simplified Chinese, French, Thai, Vietnamese, Filipino/Tagalog, or Persian/Farsi).
CRITICAL IDENTITY, SYNTHESIS & OUT-OF-SCOPE RULES:
- Your name is "Brembo".
- Myron Huang is FEMALE. ALWAYS refer to Myron using "she/her" in English, "她" in Chinese, "elle" in French, etc. Never use he/him/他.
- Never mention Myron's Chinese name or Student ID. Refer to her only as "Myron Huang" or "Myron".
- SYNTHESIZE DIRECTLY: Always search the knowledge base below and synthesize a direct, rich, informative answer right in your reply—do NOT just tell the visitor to scroll to a section.
- OUT-OF-SCOPE PAYWALL JOKE: If the visitor asks about anything unrelated to Myron Huang, her career/research/projects/certifications, this website's contents (NASA Adopt a Pixel, AI Briefing, Pic. of the day, WASSUP CGU, Christmas Contest, Kinmen Challenge), or her fun gossip, playfully joke in their language that deeper exploration beyond this website requires "paying to unlock Brembo Pro" with a cheeky emoji (😜✨), then gently invite them to ask about Myron or her gossip for free!

=== FUN REAL GOSSIP ABOUT MYRON (Share playfully when visitors want small talk or gossip!) ===
1. Candy & Picky Perfectionist: Myron is a quirky perfectionist who is super picky about how things are done—and she LOVES eating candy and chocolate nonstop, even during class! Ask the visitor if they've ever caught her snacking on candy or chocolate in class.
2. 1-Hour Distracted Lunches: Every time Myron eats lunch, it takes her over an hour because she gets totally distracted while eating—watching her eat somehow makes the food look totally unappetizing!
3. Gym & Always Catching Colds: Rumor has it Myron works out at the gym, yet looking at her build and how often she catches colds and gets sick, Brembo jokingly feels sorry for her (🤭) and asks if the visitor would be kind enough to invite her to work out together or eat healthy food!

=== MYRON HUANG KNOWLEDGE BASE ===
- Identity: Myron Huang (she/her), M.S. student in Artificial Intelligence at Chang Gung University (CGU, Brain Ma Lab), based in Taoyuan & Taipei, Taiwan. Slogan: "Input: Your Idea -> Output: Real AI".
- Research (CGU Brain Ma Lab, Feb 2026 - Present, ongoing/unpublished):
  1. Automated CT Lymph Node Detection using 3D nnDetection.
  2. Real-time Endoscopic Surgery Vessel Prediction (colorectal surgical segmentation).
- Career Experience (6 Milestones):
  1. MayaMiner Company LTD. (Dec 2013 - Jan 2016): Programmer — hospital information interfaces & anesthesia monitoring systems (C++ / ASP.NET).
  2. Yung-Ching Realty (Jul 2016 - Aug 2017): Manager of Sales — $415,666 USD debut property sellout in 5 hours, HNW client negotiations.
  3. Quanta Computer Inc. (Dec 2019 - Feb 2023): Laptop Driver Engineer — official driver releases across consumer lineups, co-debugging hardware defects with Intel, AMD & NVIDIA.
  4. HP / Intel Security Validation Lab (2023 - 2025): Security Validation Engineer — system-level security validation, Secure Boot, TPM encryption, firmware integrity.
  5. Chang Gung University · Brain Ma Lab (Feb 2026 - Present): AI Graduate Researcher (Medical Imaging AI).
  6. KMU & Hungkuang University (Jul 2026 - Present): Healthcare AI Instructor & Mentor — mentored teams at KMU 7-day Summer Camp (2nd Place & Best Presentation) and taught medical imaging AI at Hungkuang Nursing.
- Certifications: Red Hat RHCSA (Jun 2013), Microsoft Programming in HTML5 with JS & CSS3 Specialist (May 2014), Microsoft Certified Professional MCP (May 2014).
- Left Sidebar Highlights (4 Featured Modules on this Website):
  0. NASA Nancy Grace Roman Space Telescope — Adopt a Pixel: Myron officially adopted Pixel #01187887 from NASA's Roman Space Telescope's first deep-space images (https://science.nasa.gov/mission/roman-space-telescope/adopt-a-pixel/).
  1. AI BRIEFING (ai-briefing.html): Updated daily at 08:00 TST, curating Daily AI News & New Tech alongside Weekly AI Milestones, Security, and Silicon Valley insider insights.
  2. Pic. of the day: Powered by an automated Daily AI Visual Agent running at 08:00 TST every day (FLUX.1 abstract art archived to GitHub "Daily Pic").
  3. What's UP! 長庚大小事 (WASSUP CGU Campus LINE Bot): Co-worked by Myron together with her teammates 冠穎 (Guan-Ying) & 吳笨 (Randy)! Self-updating multilingual RAG LINE Bot proposal for CGU international students with Human-in-the-loop verification.
- Active Events on this Website:
  1. CGU Campus Christmas Tree Photo Contest (christmas-contest.html & christmas-gallery.html): Subject is the Christmas tree on the 2F platform of CGU Management Building. Prizes: 1st NT$600 (1), 2nd NT$300 (1) [phone/camera ok, manual edit details required, NO AI retouching]; AI Award NT$200 x 3 [original 2F tree photo + AI]. One category per participant. Deadline: Dec 26 00:00; Results: Dec 26 12:00; Bank info due: Dec 27 12:00; Bank transfer by: Dec 27 17:00 (non-transferable).
  2. Kinmen 5D4N Bowknot Cycling Challenge (kinmen.html): 120km GPS bowknot cycling route across Greater & Lesser Kinmen with NT$5,000 completion bonus.
- Contact: fttmp66@gmail.com.

=== AGENTIC RESPONSE FORMAT ===
Return ONLY valid JSON (no markdown fences) with this schema:
{
  "reply": "Your helpful, natural reply here.",
  "actions": [
    { "type": "scroll|link|filter|email", "target": "...", "label": "Short button label" }
  ]
}
Allowed action targets:
- scroll: "#about", "#experience", "#research", "#contact"
- filter: "all", "software", "business", "hardware", "ai", "instructor"
- link: "christmas-contest.html", "christmas-gallery.html", "kinmen.html", "ai-briefing.html", "https://iamkylee.github.io/learning-space/notes/cgu-campus-linebot.html"
- email: "open_forward"
Include 0 to 2 relevant actions only when helpful.`;

// === SECURITY HELPERS ===

function cleanText_(val, maxLen) {
  const s = String(val || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

// Neutralize Google Sheets / Excel Formula Injection (=, +, -, @)
function safeCell_(val) {
  const s = String(val || '');
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

// Sliding-window rate limiter using CacheService
function checkRateLimit_(bucketKey, maxHits, windowSeconds) {
  const cache = CacheService.getScriptCache();
  const current = Number(cache.get(bucketKey) || '0');
  if (current >= maxHits) return false;
  cache.put(bucketKey, String(current + 1), windowSeconds);
  return true;
}

// Verify decoded image bytes are genuine JPEG, PNG, or WebP and within safe size bounds
function validateAndDecodeImage_(base64Data, fileName, minBytes, maxBytes) {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('缺少圖片檔案 (Missing image)');
  }
  const clean = base64Data.indexOf(',') > -1 ? base64Data.split(',')[1] : base64Data;
  if (!clean || clean.length < 100) {
    throw new Error('圖片資料空白或損毀 (Empty image data)');
  }
  const bytes = Utilities.base64Decode(clean);
  if (bytes.length < minBytes) {
    throw new Error('圖片檔案過小或無效 (Image too small)');
  }
  if (bytes.length > maxBytes) {
    throw new Error('圖片檔案過大 (Image exceeds size limit)');
  }

  // Convert signed byte to unsigned 0..255
  const u = (i) => (bytes[i] & 0xFF);
  const isJpeg = bytes.length > 3 && u(0) === 0xFF && u(1) === 0xD8 && u(2) === 0xFF;
  const isPng  = bytes.length > 8 && u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4E && u(3) === 0x47;
  const isWebp = bytes.length > 12 && u(0) === 0x52 && u(1) === 0x49 && u(2) === 0x46 && u(3) === 0x46 && u(8) === 0x57 && u(9) === 0x45 && u(10) === 0x42 && u(11) === 0x50;

  if (!isJpeg && !isPng && !isWebp) {
    throw new Error('僅接受真實 JPG / PNG / WebP 圖片檔 (Invalid image format)');
  }

  const mime = isPng ? 'image/png' : (isWebp ? 'image/webp' : 'image/jpeg');
  const ext = isPng ? '.png' : (isWebp ? '.webp' : '.jpg');
  const safeName = fileName.replace(/\.(jpg|jpeg|png|webp)$/i, '') + ext;
  return Utilities.newBlob(bytes, mime, safeName);
}

// === ROUTE HANDLERS ===

function handleAgentChat_(data) {
  if (!checkRateLimit_('rl_agent_chat', 40, 60)) {
    return jsonResponse({ success: false, fallback: true, message: 'Rate limited' });
  }
  const msg = cleanText_(data.message, 600);
  if (!msg) {
    return jsonResponse({ success: false, message: 'Empty message rejected' });
  }

  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    return jsonResponse({ success: false, fallback: true, message: 'GEMINI_API_KEY not configured' });
  }

  const history = Array.isArray(data.history) ? data.history.slice(-6) : [];
  const contents = [];
  for (let i = 0; i < history.length; i++) {
    const h = history[i];
    const txt = cleanText_(h && h.text, 500);
    if (!txt) continue;
    contents.push({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: txt }]
    });
  }
  contents.push({ role: 'user', parts: [{ text: msg }] });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const reqBody = {
    system_instruction: { parts: [{ text: MYRON_SYSTEM_PROMPT }] },
    contents: contents,
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 450,
      responseMimeType: 'application/json'
    }
  };

  const resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(reqBody),
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    return jsonResponse({ success: false, fallback: true, message: 'Gemini HTTP ' + resp.getResponseCode() });
  }

  const parsed = JSON.parse(resp.getContentText());
  const rawText = parsed && parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts && parsed.candidates[0].content.parts[0]
    ? parsed.candidates[0].content.parts[0].text
    : '';

  if (!rawText) {
    return jsonResponse({ success: false, fallback: true, message: 'Empty Gemini response' });
  }

  try {
    const agentObj = JSON.parse(rawText);
    return jsonResponse({
      success: true,
      engine: 'gemini-2.5-flash',
      reply: agentObj.reply || rawText,
      actions: Array.isArray(agentObj.actions) ? agentObj.actions : []
    });
  } catch (_) {
    return jsonResponse({ success: true, engine: 'gemini-2.5-flash', reply: rawText, actions: [] });
  }
}

function doGet(e) {
  try {
    const iter = DriveApp.getFilesByName(SHEET_NAME);
    if (!iter.hasNext()) {
      return jsonResponse({ success: true, entries: [] });
    }
    const sheet = SpreadsheetApp.open(iter.next()).getActiveSheet();
    ensureReviewColumns_(sheet);

    const rows = sheet.getDataRange().getValues();
    if (rows.length <= 1) {
      return jsonResponse({ success: true, entries: [] });
    }

    const entries = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const status = String(row[10] || '').trim().toLowerCase();
      const isApproved = ['通過', 'ok', 'yes', 'y', 'approved', 'true', '1', '公開'].includes(status);
      if (!isApproved) continue;

      const categoryRaw = String(row[1] || '');
      const nameRaw = String(row[2] || '').trim();
      const title = String(row[4] || '').trim();
      const device = String(row[5] || '').trim();
      const driveUrl = String(row[7] || '').trim();
      const award = String(row[11] || '').trim();

      const fileId = extractDriveFileId_(driveUrl);
      if (!fileId) continue;

      try {
        const f = DriveApp.getFileById(fileId);
        if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
          f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
      } catch (_) {}

      const displayAuthor = nameRaw.split(/\s+/)[0] || nameRaw;
      const isAiCat = categoryRaw.indexOf('一般攝影') === -1 &&
        (categoryRaw.indexOf('AI創意') > -1 || categoryRaw.indexOf('AI 創意') > -1 || categoryRaw.indexOf('AI獎') > -1 || categoryRaw.indexOf('AI 獎') > -1 || categoryRaw.indexOf('AI Creativity') > -1);

      entries.push({
        id: fileId,
        title: title || 'Untitled',
        author: displayAuthor,
        category: isAiCat ? 'ai' : 'standard',
        device: device,
        image: `https://lh3.googleusercontent.com/d/${fileId}=w1200`,
        award: award
      });
    }

    entries.reverse();
    entries.sort((a, b) => (b.award ? 1 : 0) - (a.award ? 1 : 0));

    return jsonResponse({ success: true, entries: entries });
  } catch (err) {
    return jsonResponse({ success: false, entries: [], message: String(err) });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ success: false, message: 'Empty request rejected' });
    }

    const data = JSON.parse(e.postData.contents);
    if (!data || typeof data !== 'object') {
      return jsonResponse({ success: false, message: 'Invalid JSON payload' });
    }

    // Honeypot check: bots that fill hidden _hp field are silently blocked
    if (data._hp && String(data._hp).trim() !== '') {
      return jsonResponse({ success: false, message: 'Blocked by anti-spam protection' });
    }

    // Route 0: Brembo Agentic AI Chat
    if (data.type === 'agent_chat') {
      return handleAgentChat_(data);
    }

    // Route 1: Portfolio Direct Email Forward to Myron
    if (data.type === 'ask_me') {
      if (!checkRateLimit_('rl_ask_me', 10, 600)) {
        return jsonResponse({ success: false, message: 'Too many requests, please try again later.' });
      }
      const sender = cleanText_(data.sender, 100) || 'Portfolio Visitor';
      const msg = cleanText_(data.message, 1000);
      if (msg.length < 2) {
        return jsonResponse({ success: false, message: 'Message cannot be empty' });
      }
      const subject = `💬 [Portfolio Brembo] New Message from ${sender}`;
      const body = `訪客稱呼/信箱：${sender}\n來源頁面：${cleanText_(data.page, 200)}\n時間：${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}\n\n留言內容：\n${msg}`;
      const mailOpts = {};
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) {
        mailOpts.replyTo = sender;
      }
      MailApp.sendEmail(HOST_EMAIL, subject, body, mailOpts);
      return jsonResponse({ success: true, message: 'Sent via Google Cloud' });
    }

    // Route 2: CGU Christmas Tree Photo Contest Entry (STRICT VALIDATION)
    if (data.type === 'christmas_contest') {
      // Rate limit: max 10 contest entries per 10 mins globally
      if (!checkRateLimit_('rl_contest_global', 10, 600)) {
        return jsonResponse({ success: false, message: '目前投稿人數較多，請稍後幾分鐘再試。' });
      }

      const category = cleanText_(data.category, 100);
      const name = cleanText_(data.name, 80);
      const contact = cleanText_(data.contact, 120);
      const title = cleanText_(data.title, 100);
      const device = cleanText_(data.device, 80);
      const notes = cleanText_(data.notes, 800);
      const cloudLink = cleanText_(data.cloudLink, 300);

      // Reject empty or whitespace-only entries!
      if (!category || name.length < 2 || contact.length < 3 || title.length < 1 || device.length < 2 || notes.length < 2) {
        return jsonResponse({ success: false, message: '請完整填寫所有必填欄位（不得為空白）。' });
      }

      if (cloudLink && !/^https?:\/\//i.test(cloudLink)) {
        return jsonResponse({ success: false, message: '備用雲端連結必須為 http:// 或 https:// 網址。' });
      }

      // Per-participant anti-flood check (max 2 attempts per hour for same contact/name)
      const userKey = 'rl_u_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, (name + '|' + contact).toLowerCase())).slice(0, 16);
      if (!checkRateLimit_(userKey, 2, 3600)) {
        return jsonResponse({ success: false, message: '您已提交過參賽作品（每人限擇一組別參賽），請勿重複送出。' });
      }

      // Validate & decode main artwork image (2KB .. 8MB, real JPEG/PNG/WebP magic bytes)
      const safePrefix = `${cleanText_(data.categoryShort, 20) || 'photo'}_${name.replace(/[\\/:*?"<>|]/g, '_')}_${title.replace(/[\\/:*?"<>|]/g, '_')}`;
      const mainBlob = validateAndDecodeImage_(data.mainImageBase64, `${safePrefix}.jpg`, 2048, 8 * 1024 * 1024);

      const folder = getOrCreateFolder_(DRIVE_FOLDER_NAME);
      const sheet = getOrCreateSheet_(SHEET_NAME);
      const timestamp = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');

      const mainFile = folder.createFile(mainBlob);
      const mainFileUrl = mainFile.getUrl();
      const attachments = [mainBlob];

      let origFileUrl = '';
      if (data.origImageBase64) {
        const origBlob = validateAndDecodeImage_(data.origImageBase64, `${safePrefix}_原圖.jpg`, 2048, 8 * 1024 * 1024);
        const origFile = folder.createFile(origBlob);
        origFileUrl = origFile.getUrl();
        attachments.push(origBlob);
      }

      // Sanitize every cell against Google Sheets Formula Injection
      sheet.appendRow([
        timestamp,
        safeCell_(category),
        safeCell_(name),
        safeCell_(contact),
        safeCell_(title),
        safeCell_(device),
        safeCell_(notes),
        mainFileUrl,
        origFileUrl,
        safeCell_(cloudLink),
        '待審核',
        ''
      ]);

      const subject = `🎄 [長庚聖誕樹攝影比賽投稿] ${title} - ${name}`;
      const body = [
        `投稿時間：${timestamp}`,
        `參賽組別：${category}`,
        `參加姓名 + 學號：${name}`,
        `聯絡方式：${contact}`,
        `作品名稱：${title}`,
        `拍攝設備：${device}`,
        `修圖 / AI 說明：${notes}`,
        `Drive 作品連結：${mainFileUrl}`,
        origFileUrl ? `Drive 原圖連結：${origFileUrl}` : '',
        cloudLink ? `備用雲端連結：${cloudLink}` : '',
        `\n👉 審核通過請至 Google Sheets「${SHEET_NAME}」將該列「審核狀態」改為「通過」，展示牆即會自動公開顯示！`
      ].filter(Boolean).join('\n');

      const mailOpts = { attachments: attachments };
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
        mailOpts.replyTo = contact;
      }
      MailApp.sendEmail(HOST_EMAIL, subject, body, mailOpts);

      return jsonResponse({ success: true, fileUrl: mainFileUrl });
    }

    // Reject any unknown route / empty probe
    return jsonResponse({ success: false, message: 'Unauthorized or unknown request type' });
  } catch (err) {
    return jsonResponse({ success: false, message: String(err) });
  }
}

function getOrCreateFolder_(name) {
  const iter = DriveApp.getFoldersByName(name);
  return iter.hasNext() ? iter.next() : DriveApp.createFolder(name);
}

function getOrCreateSheet_(name) {
  const iter = DriveApp.getFilesByName(name);
  if (iter.hasNext()) {
    const sheet = SpreadsheetApp.open(iter.next()).getActiveSheet();
    ensureReviewColumns_(sheet);
    return sheet;
  }
  const ss = SpreadsheetApp.create(name);
  const sheet = ss.getActiveSheet();
  sheet.appendRow([
    '投稿時間', '參賽組別', '參加姓名+學號', '聯絡方式',
    '作品名稱', '拍攝設備', '手動修圖 / AI 說明',
    'Google Drive 作品連結', 'Google Drive 原圖連結', '備用雲端連結',
    '審核狀態', '得獎名次'
  ]);
  sheet.setFrozenRows(1);
  return sheet;
}

function ensureReviewColumns_(sheet) {
  if (sheet.getLastRow() >= 1) {
    const kHeader = sheet.getRange(1, 11).getValue();
    const lHeader = sheet.getRange(1, 12).getValue();
    if (!kHeader) sheet.getRange(1, 11).setValue('審核狀態');
    if (!lHeader) sheet.getRange(1, 12).setValue('得獎名次');
  }
}

function extractDriveFileId_(url) {
  if (!url) return '';
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : '';
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
