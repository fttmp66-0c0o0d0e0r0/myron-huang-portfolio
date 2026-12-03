/**
 * Google Apps Script — CGU Christmas Tree Photo Contest & Portfolio Ask Me Backend (v2)
 * 100% Free, runs on Google Cloud, Zero 500 Errors!
 *
 * Features:
 * 1. POST (type='ask_me'): Sends Portfolio "Ask Me" visitor questions straight to fttmp66@gmail.com.
 * 2. POST (type='christmas_contest'): Saves uploaded artwork to Google Drive, logs entry to Google Sheets
 *    (with default status '待審核'), and sends an email notification to fttmp66@gmail.com.
 * 3. GET: Returns all rows marked '通過' (or 'OK'/'approved') in Google Sheets to christmas-gallery.html,
 *    automatically enabling public view-only access on approved Drive images (never exposing contact info!).
 */

const HOST_EMAIL = 'fttmp66@gmail.com';
const DRIVE_FOLDER_NAME = '長庚聖誕樹攝影比賽_參賽作品';
const SHEET_NAME = '長庚聖誕樹攝影比賽_報名名單';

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

      // Make approved image viewable by anyone with link so gallery <img> loads cleanly
      try {
        const f = DriveApp.getFileById(fileId);
        if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
          f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
      } catch (_) {}

      // Protect student ID: display name portion only (e.g. "王小明 M1234567" -> "王小明")
      const displayAuthor = nameRaw.split(/\s+/)[0] || nameRaw;

      // Fix: "一般攝影組 (...禁用AI修圖)" contains "AI", so explicitly distinguish Standard vs AI Award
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

    // Show newest approved entries first (or awards first)
    entries.reverse();
    entries.sort((a, b) => (b.award ? 1 : 0) - (a.award ? 1 : 0));

    return jsonResponse({ success: true, entries: entries });
  } catch (err) {
    return jsonResponse({ success: false, entries: [], message: String(err) });
  }
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // Route 1: Portfolio "Ask Me" Chat Box
    if (data.type === 'ask_me') {
      const sender = data.sender || 'Portfolio Visitor';
      const msg = data.message || '';
      const subject = `💬 [Portfolio Ask Me] New Question from ${sender}`;
      const body = `訪客稱呼/信箱：${sender}\n來源頁面：${data.page || ''}\n時間：${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}\n\n提問內容：\n${msg}`;
      const mailOpts = {};
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) {
        mailOpts.replyTo = sender;
      }
      MailApp.sendEmail(HOST_EMAIL, subject, body, mailOpts);
      return jsonResponse({ success: true, message: 'Sent via Google Cloud' });
    }

    // Route 2: CGU Christmas Tree Photo Contest Entry
    const folder = getOrCreateFolder_(DRIVE_FOLDER_NAME);
    const sheet = getOrCreateSheet_(SHEET_NAME);

    const timestamp = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');
    const safePrefix = `${data.categoryShort || 'photo'}_${(data.name || 'anon').replace(/[\\/:*?"<>|]/g, '_')}_${(data.title || 'work').replace(/[\\/:*?"<>|]/g, '_')}`;

    let mainFileUrl = '';
    const attachments = [];

    if (data.mainImageBase64) {
      const mainBlob = base64ToBlob_(data.mainImageBase64, data.mainImageMime || 'image/jpeg', `${safePrefix}.jpg`);
      const mainFile = folder.createFile(mainBlob);
      mainFileUrl = mainFile.getUrl();
      attachments.push(mainBlob);
    }

    let origFileUrl = '';
    if (data.origImageBase64) {
      const origBlob = base64ToBlob_(data.origImageBase64, data.origImageMime || 'image/jpeg', `${safePrefix}_原圖.jpg`);
      const origFile = folder.createFile(origBlob);
      origFileUrl = origFile.getUrl();
      attachments.push(origBlob);
    }

    // Append row to Google Sheets (Column K = '待審核', Column L = 得獎名次)
    sheet.appendRow([
      timestamp,
      data.category || '',
      data.name || '',
      data.contact || '',
      data.title || '',
      data.device || '',
      data.notes || '',
      mainFileUrl,
      origFileUrl,
      data.cloudLink || '',
      '待審核',
      ''
    ]);

    // Send notification email with attachments to host
    const subject = `🎄 [長庚聖誕樹攝影比賽投稿] ${data.title || ''} - ${data.name || ''}`;
    const body = [
      `投稿時間：${timestamp}`,
      `參賽組別：${data.category || ''}`,
      `參加姓名 + 學號：${data.name || ''}`,
      `聯絡方式：${data.contact || ''}`,
      `作品名稱：${data.title || ''}`,
      `拍攝設備：${data.device || ''}`,
      `修圖 / AI 說明：${data.notes || ''}`,
      `Drive 作品連結：${mainFileUrl}`,
      origFileUrl ? `Drive 原圖連結：${origFileUrl}` : '',
      data.cloudLink ? `備用雲端連結：${data.cloudLink}` : '',
      `\n👉 審核通過請至 Google Sheets「${SHEET_NAME}」將該列「審核狀態」改為「通過」，展示牆即會自動公開顯示！`
    ].filter(Boolean).join('\n');

    const mailOpts = { attachments: attachments };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact || '')) {
      mailOpts.replyTo = data.contact;
    }
    MailApp.sendEmail(HOST_EMAIL, subject, body, mailOpts);

    return jsonResponse({ success: true, fileUrl: mainFileUrl });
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

function base64ToBlob_(base64Data, mimeType, fileName) {
  const clean = base64Data.indexOf(',') > -1 ? base64Data.split(',')[1] : base64Data;
  return Utilities.newBlob(Utilities.base64Decode(clean), mimeType, fileName);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
