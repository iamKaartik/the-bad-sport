/**
 * Out of Office Club — writes seat requests into the club spreadsheet.
 *
 * Spreadsheet (keep this private):
 * https://docs.google.com/spreadsheets/d/10XLmdwMBrrBqunFQ4IxjsCanKNhu_JRZbFTU63nOnNg/edit
 *
 * One-time setup, from that sheet:
 * 1. Extensions → Apps Script. Replace the sample with this file. Save.
 * 2. Deploy → New deployment → type: Web app.
 * 3. Execute as: Me. Who has access: Anyone. Deploy, and allow the permission prompt.
 * 4. Copy the URL that ends in /exec into static/config.js (sheetUrl).
 *
 * Visitors never open the sheet. This script runs as you and only appends a row.
 */

var SPREADSHEET_ID = '10XLmdwMBrrBqunFQ4IxjsCanKNhu_JRZbFTU63nOnNg';

var HEADERS = [
  'submitted_at', 'gamertag', 'full_name', 'email', 'city', 'company',
  'linkedin', 'instagram', 'player_type', 'experience', 'fav_games', 'email_about_nights'
];

var PLAYER_TYPES = {
  'strategist': true,
  'chaos-goblin': true,
  'cozy-gamer': true,
  'party-starter': true,
  'rules-lawyer': true
};

var EXPERIENCE = {
  'newbie': true,
  'casual': true,
  'veteran': true,
  'final-boss': true
};

var GAMES = {
  'Catan': true, 'Wingspan': true, 'Codenames': true, 'Azul': true, 'Ticket to Ride': true,
  'Cascadia': true, 'Root': true, 'Splendor': true, 'Dixit': true, 'Wavelength': true,
  'Everdell': true, 'The Crew': true, 'Gloomhaven': true, 'Pandemic': true, 'Spirit Island': true,
  'Heat': true, 'Exploding Kittens': true, 'Just One': true, 'Coup': true, 'Chess': true,
  'Uno': true, 'Patchwork': true, 'Sky Team': true, 'Betrayal': true, 'Carcassonne': true,
  'Monopoly': true
};

function doGet() {
  var sheet = getSheet_();
  return json_({ ok: true, players: playerCount_(sheet) });
}

function doPost(e) {
  try {
    var raw = JSON.parse((e.postData && e.postData.contents) || '{}');
    var clean = {};
    var errors = validate_(raw, clean);
    if (Object.keys(errors).length) return json_({ ok: false, errors: errors });

    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var sheet = getSheet_();
      if (emailTaken_(sheet, clean.email)) {
        return json_({ ok: false, errors: { email: 'Already in the squad. Try another email.' } });
      }
      sheet.appendRow([
        Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'),
        clean.gamertag,
        clean.full_name,
        clean.email,
        clean.city,
        clean.company,
        clean.linkedin,
        clean.instagram,
        clean.player_type,
        clean.experience,
        clean.fav_games.join(', '),
        clean.game_night ? 'yes' : 'no'
      ]);
      return json_({
        ok: true,
        player_number: playerCount_(sheet),
        gamertag: clean.gamertag
      });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json_({ ok: false, errors: { form: 'Could not save that seat. Try again.' } });
  }
}

function spreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet_() {
  var ss = spreadsheet_();
  var sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function playerCount_(sheet) {
  return Math.max(sheet.getLastRow() - 1, 0);
}

function emailTaken_(sheet, email) {
  var last = sheet.getLastRow();
  if (last < 2) return false;
  var values = sheet.getRange(2, 4, last - 1, 1).getValues();
  var want = String(email).toLowerCase();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === want) return true;
  }
  return false;
}

function validate_(data, clean) {
  var errors = {};
  var gamertag = text_(data.gamertag);
  var fullName = text_(data.full_name);
  var email = text_(data.email).toLowerCase();
  var city = text_(data.city);
  var company = text_(data.company);
  var linkedin = text_(data.linkedin);
  var instagram = text_(data.instagram);
  var playerType = text_(data.player_type);
  var experience = text_(data.experience);
  var fav = data.fav_games;
  var kept = [];

  if (!/^[A-Za-z0-9_.\-]{3,20}$/.test(gamertag)) {
    errors.gamertag = '3-20 chars: letters, numbers, _ . - only.';
  }
  if (fullName.length < 2 || fullName.length > 80) errors.full_name = 'Tell us your name.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) errors.email = 'That email looks off.';
  if (city.length > 60) errors.city = 'City name is too long.';
  if (company.length < 2 || company.length > 80) errors.company = 'Tell us where you work.';
  if (!/^(https?:\/\/)?(www\.)?linkedin\.com\/(in|company)\/[A-Za-z0-9_\-%]+\/?$/i.test(linkedin) || linkedin.length > 200) {
    errors.linkedin = 'Use a profile link, like linkedin.com/in/yourname.';
  }
  if (instagram && (!/^(@[A-Za-z0-9._]{1,30}|(https?:\/\/)?(www\.)?instagram\.com\/[A-Za-z0-9._]{1,30}\/?)$/i.test(instagram) || instagram.length > 120)) {
    errors.instagram = 'Use @handle or an Instagram link.';
  }
  if (!PLAYER_TYPES[playerType]) errors.player_type = 'Pick your player type.';
  if (!EXPERIENCE[experience]) errors.experience = 'Pick your experience level.';

  if (Object.prototype.toString.call(fav) === '[object Array]') {
    for (var i = 0; i < fav.length && kept.length < 12; i++) {
      if (GAMES[fav[i]]) kept.push(fav[i]);
    }
  }

  clean.gamertag = gamertag;
  clean.full_name = fullName;
  clean.email = email;
  clean.city = city;
  clean.company = company;
  clean.linkedin = linkedin;
  clean.instagram = instagram;
  clean.player_type = playerType;
  clean.experience = experience;
  clean.fav_games = kept;
  clean.game_night = !!data.game_night;
  return errors;
}

function text_(value) {
  return String(value == null ? '' : value).trim();
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
