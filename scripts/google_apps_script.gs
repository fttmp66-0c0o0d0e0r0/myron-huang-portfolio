/**
 * Google Apps Script — CGU Christmas Tree Photo Contest & Portfolio Ask Me Backend
 * 100% Free, runs on Google Cloud, Zero 500 Errors!
 *
 * Features:
 * 1. Christmas Photo Contest: Saves uploaded artwork (and optional original photo) to Google Drive,
 *    logs participant info to Google Sheets, and sends an email notification to fttmp66@gmail.com.
 * 2. Portfolio "Ask Me" Chat Box: Sends visitor questions straight to fttmp66@gmail.com.
 */

const HOST_EMAIL = 'fttmp66@gmail.com';
const DRIVE_FOLDER_NAME = '長庚聖誕樹攝影比賽_參賽作品';
const SHEET_NAME = '長庚聖誕樹攝影比賽_報名名單';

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

    // Append row to Google Sheets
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
      data.cloudLink || ''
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
      data.cloudLink ? `備用雲端連結：${data.cloudLink}` : ''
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
    return SpreadsheetApp.open(iter.next()).getActiveSheet();
  }
  const ss = SpreadsheetApp.create(name);
  const sheet = ss.getActiveSheet();
  sheet.appendRow([
    '投稿時間', '參賽組別', '參加姓名+學號', '聯絡方式',
    '作品名稱', '拍攝設備', '手動修圖 / AI 說明',
    'Google Drive 作品連結', 'Google Drive 原圖連結', '備用雲端連結'
  ]);
  sheet.setFrozenRows(1);
  return sheet;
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
