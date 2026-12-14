/**
 * Class Inspection — Cloud (Google Apps Script)  v1.0
 * © 2026 Nikos Koukounas. Με επιφύλαξη παντός δικαιώματος (ν.2121/1993).
 *
 * Συγχρονισμός δεδομένων, φωτογραφίες, αντίγραφα (15), κατάσταση ενημερώσεων ΗΥ
 * (από MyTools / Inventory) και αυτόματες ενημερώσεις της εφαρμογής από τα GitHub Releases.
 *
 * Ιδιότητες σεναρίου (Project Settings → Script properties):
 *   KEY            κλειδί πρόσβασης (το ίδιο μπαίνει στην εφαρμογή)
 *   GH_TOKEN       GitHub fine-grained token, μόνο ανάγνωση «Contents» στο Maenkrom/class-inspection
 *   GH_REPO        Maenkrom/class-inspection
 *   VERSIONS_ID    (προαιρετικό) id του φακέλου Drive «Εκδόσεις/Class Inspection» για αντίγραφο κάθε νέας έκδοσης
 */
var ROOT_NAME = 'ClassInspection-Cloud';
var KEEP_BACKUPS = 15;

function doGet() { return out_({ ok: true, name: 'ClassInspection-Cloud', time: new Date().toISOString() }); }

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    var P = PropertiesService.getScriptProperties();
    if (!P.getProperty('KEY') || q.key !== P.getProperty('KEY')) return out_({ ok: false, error: 'Λάθος κλειδί πρόσβασης' });
    switch (q.op) {
      case 'ping': return out_({ ok: true, name: 'ClassInspection-Cloud v1.0' });
      case 'sync': return out_(sync_(q.data || {}));
      case 'photo': return out_(photoPut_(q));
      case 'getphoto': return out_(photoGet_(q.id));
      case 'pcstatus': return out_(pcStatus_(q));
      case 'update': return out_(update_(q));
      case 'download': return out_(download_(q));
      default: return out_({ ok: false, error: 'Άγνωστη εντολή' });
    }
  } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function root_() { var it = DriveApp.getRootFolder().getFoldersByName(ROOT_NAME); return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME); }
function sub_(name) { var r = root_(), it = r.getFoldersByName(name); return it.hasNext() ? it.next() : r.createFolder(name); }
function readJson_(folder, name, def) { var it = folder.getFilesByName(name); if (!it.hasNext()) return def; try { return JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (e) { return def; } }
function writeJson_(folder, name, obj) { var s = JSON.stringify(obj), it = folder.getFilesByName(name); if (it.hasNext()) it.next().setContent(s); else folder.createFile(name, s, 'application/json'); }

// ---------- συγχώνευση (ίδια λογική με την εφαρμογή) ----------
function mergeArr_(a, b, del) {
  var m = {};
  (a || []).concat(b || []).forEach(function (x) { if (!x || !x.id) return; var o = m[x.id]; if (!o || String(x.mt || '') > String(o.mt || '')) m[x.id] = x; });
  return Object.keys(m).filter(function (id) { return !del[id] || String(del[id]) < String(m[id].mt || ''); }).map(function (id) { return m[id]; });
}
function sync_(inc) {
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var r = root_(), cen = readJson_(r, 'classinspection-KENTRIKO.json', { rooms: [], visits: [], tasks: [], issues: [], del: {}, settings: null });
    var del = cen.del || {};
    Object.keys(inc.del || {}).forEach(function (k) { if (!del[k] || inc.del[k] > del[k]) del[k] = inc.del[k]; });
    ['rooms', 'visits', 'tasks', 'issues'].forEach(function (k) { cen[k] = mergeArr_(cen[k], inc[k], del); });
    cen.del = del;
    if (inc.settings && (!cen.settings || String(inc.settings.mt || '') > String(cen.settings.mt || ''))) cen.settings = inc.settings;
    cen.updated = new Date().toISOString();
    writeJson_(r, 'classinspection-KENTRIKO.json', cen);
    backup_(cen);
    var pcs = readJson_(r, 'pcstatus.json', {});
    return { ok: true, data: cen, pcstatus: pcs };
  } finally { lock.releaseLock(); }
}
function backup_(cen) { // ένα αντίγραφο ανά ώρα, κρατά τα 15 τελευταία
  var f = sub_('Αντίγραφα'), tz = Session.getScriptTimeZone();
  var name = 'classinspection-' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd_HH') + '.json';
  if (f.getFilesByName(name).hasNext()) return;
  f.createFile(name, JSON.stringify(cen), 'application/json');
  var all = [], it = f.getFiles(); while (it.hasNext()) all.push(it.next());
  all.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  all.slice(KEEP_BACKUPS).forEach(function (x) { x.setTrashed(true); });
}

// ---------- φωτογραφίες ----------
function photoPut_(q) {
  if (!q.id || !q.d) return { ok: false, error: 'Χωρίς φωτογραφία' };
  var f = sub_('Φωτογραφίες'), name = q.id + '.jpg';
  if (!f.getFilesByName(name).hasNext()) {
    var b64 = String(q.d).replace(/^data:image\/\w+;base64,/, '');
    var file = f.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name));
    file.setDescription((q.roomId || '') + ' ' + (q.date || ''));
  }
  return { ok: true };
}
function photoGet_(id) {
  var it = sub_('Φωτογραφίες').getFilesByName(id + '.jpg');
  if (!it.hasNext()) return { ok: true, d: null };
  return { ok: true, d: 'data:image/jpeg;base64,' + Utilities.base64Encode(it.next().getBlob().getBytes()) };
}

// ---------- κατάσταση ενημερώσεων ΗΥ (MyTools / Inventory) ----------
// q: { pc:'Γ101', src:'MyTools 3.1', updates:[{title,kb,severity}], programs:[{name,ver}] }
function pcStatus_(q) {
  if (!q.pc) return { ok: false, error: 'Χωρίς όνομα ΗΥ' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var r = root_(), all = readJson_(r, 'pcstatus.json', {});
    all[String(q.pc).toUpperCase()] = { pc: q.pc, src: q.src || '', date: new Date().toISOString(), updates: q.updates || [], programs: q.programs || null };
    writeJson_(r, 'pcstatus.json', all);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

// ---------- ενημερώσεις εφαρμογής από GitHub Releases ----------
function gh_(path, accept) {
  var P = PropertiesService.getScriptProperties();
  var res = UrlFetchApp.fetch('https://api.github.com/' + path, { headers: { Authorization: 'Bearer ' + P.getProperty('GH_TOKEN'), Accept: accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, muteHttpExceptions: true, followRedirects: true });
  if (res.getResponseCode() >= 300) throw new Error('GitHub ' + res.getResponseCode());
  return res;
}
function latest_() {
  var cache = CacheService.getScriptCache(), c = cache.get('latest');
  if (c) return JSON.parse(c);
  var repo = PropertiesService.getScriptProperties().getProperty('GH_REPO') || 'Maenkrom/class-inspection';
  var j = JSON.parse(gh_('repos/' + repo + '/releases/latest').getContentText());
  var rel = { version: String(j.tag_name || '').replace(/^v/i, ''), notes: j.body || '', assets: (j.assets || []).map(function (a) { return { id: a.id, name: a.name, url: a.url }; }) };
  cache.put('latest', JSON.stringify(rel), 900);
  return rel;
}
function assetFor_(rel, platform) {
  var want = platform === 'android' ? /\.apk$/i : /^ClassInspection_v[\d.]+\.html$/i;
  for (var i = 0; i < rel.assets.length; i++) if (want.test(rel.assets[i].name)) return rel.assets[i];
  return null;
}
function update_(q) {
  var rel = latest_();
  try { mirror_(rel); } catch (e) { }
  return { ok: true, version: rel.version, notes: rel.notes, hasAsset: !!assetFor_(rel, q.platform) };
}
function download_(q) {
  var rel = latest_(), a = assetFor_(rel, q.platform);
  if (!a) return { ok: false, error: 'Δεν βρέθηκε αρχείο για ' + q.platform };
  var bytes = gh_('repos/' + (PropertiesService.getScriptProperties().getProperty('GH_REPO') || 'Maenkrom/class-inspection') + '/releases/assets/' + a.id, 'application/octet-stream').getContent();
  return { ok: true, name: a.name, b64: Utilities.base64Encode(bytes) };
}
// Κάθε νέα έκδοση αντιγράφεται αυτόματα στον φάκελο εκδόσεων του Drive.
function mirror_(rel) {
  var id = PropertiesService.getScriptProperties().getProperty('VERSIONS_ID'); if (!id) return;
  var f = DriveApp.getFolderById(id), repo = PropertiesService.getScriptProperties().getProperty('GH_REPO') || 'Maenkrom/class-inspection';
  rel.assets.forEach(function (a) {
    if (f.getFilesByName(a.name).hasNext()) return;
    var bytes = gh_('repos/' + repo + '/releases/assets/' + a.id, 'application/octet-stream').getContent();
    f.createFile(Utilities.newBlob(bytes, 'application/octet-stream', a.name));
  });
}
/** Τρέξε το μία φορά από τον editor για έλεγχο ρυθμίσεων. */
function test() { Logger.log(JSON.stringify(latest_())); Logger.log(root_().getUrl()); }
/** Προαιρετικό: χρονικό trigger (π.χ. ημερήσιο) για αντιγραφή νέων εκδόσεων στο Drive. */
function mirrorDaily() { CacheService.getScriptCache().remove('latest'); mirror_(latest_()); }
