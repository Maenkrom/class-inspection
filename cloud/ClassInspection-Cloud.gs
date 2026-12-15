/**
 * Class Inspection — Cloud (Google Apps Script)  v1.3.2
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
 *   INV_ID         (προαιρετικό) id του φακέλου Drive με τα αρχεία *_Pc.info του Inventory (προεπιλογή: ο φάκελος του anagennisi.it)
 */
var ROOT_NAME = 'ClassInspection-Cloud';
var KEEP_BACKUPS = 15;
var INV_DEFAULT = '1UlMzz5_6MGEI-fTigWlpU69huXX4iJ3H';

/**
 * ΤΡΕΞΕ ΑΥΤΗ από τον editor (επιλογή «setup» → Εκτέλεση) μία φορά μετά από κάθε αλλαγή κώδικα.
 * Δίνει τις άδειες και ελέγχει ρυθμίσεις. ΜΗΝ τρέχεις το doPost από τον editor: καλείται μόνο από την εφαρμογή.
 */
function setup() {
  var P = PropertiesService.getScriptProperties(),
    msg = [];
  msg.push(
    P.getProperty('KEY')
      ? '✓ KEY υπάρχει'
      : '✗ Λείπει η ιδιότητα KEY (Project Settings → Script properties)'
  );
  try {
    msg.push('✓ Φάκελος δεδομένων: ' + root_().getUrl());
  } catch (e) {
    msg.push('✗ Drive: ' + e.message);
  }
  try {
    var f = DriveApp.getFolderById(P.getProperty('INV_ID') || INV_DEFAULT);
    msg.push('✓ Φάκελος Inventory: ' + f.getName());
  } catch (e) {
    msg.push('⚠ Inventory: δεν υπάρχει πρόσβαση στον φάκελο (' + e.message + ')');
  }
  if (!P.getProperty('GH_TOKEN')) {
    msg.push('⚠ Λείπει το GH_TOKEN (χρειάζεται μόνο για αυτόματες ενημερώσεις)');
  } else {
    try {
      msg.push('✓ GitHub: τελευταία έκδοση ' + latest_().version);
    } catch (e) {
      msg.push('⚠ GitHub: ' + e.message);
    }
  }
  Logger.log(msg.join('\n'));
  return msg.join('\n');
}

function doGet() {
  return out_({
    ok: true,
    name: 'ClassInspection-Cloud',
    time: new Date().toISOString()
  });
}

function doPost(e) {
  if (!e || !e.postData)
    return out_({
      ok: false,
      error:
        'Το doPost καλείται μόνο από την εφαρμογή. Για έλεγχο τρέξε τη συνάρτηση setup.'
    });
  try {
    var q = JSON.parse(e.postData.contents);
    var P = PropertiesService.getScriptProperties();
    if (!P.getProperty('KEY') || q.key !== P.getProperty('KEY'))
      return out_({ ok: false, error: 'Λάθος κλειδί πρόσβασης' });
    switch (q.op) {
      case 'ping':
        return out_({ ok: true, name: 'ClassInspection-Cloud v1.3.2' });
      case 'sync':
        return out_(sync_(q.data || {}));
      case 'photo':
        return out_(photoPut_(q));
      case 'getphoto':
        return out_(photoGet_(q.id));
      case 'pcstatus':
        return out_(pcStatus_(q));
      case 'inventory':
        return out_(inventory_(q));
      case 'update':
        return out_(update_(q));
      case 'download':
        return out_(download_(q));
      default:
        return out_({ ok: false, error: 'Άγνωστη εντολή' });
    }
  } catch (err) {
    return out_({ ok: false, error: String((err && err.message) || err) });
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(
    ContentService.MimeType.JSON
  );
}
function root_() {
  var it = DriveApp.getRootFolder().getFoldersByName(ROOT_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME);
}
function sub_(name) {
  var r = root_(),
    it = r.getFoldersByName(name);
  return it.hasNext() ? it.next() : r.createFolder(name);
}
function readJson_(folder, name, def) {
  var it = folder.getFilesByName(name);
  if (!it.hasNext()) return def;
  try {
    return JSON.parse(it.next().getBlob().getDataAsString('UTF-8'));
  } catch (e) {
    return def;
  }
}
function writeJson_(folder, name, obj) {
  var s = JSON.stringify(obj),
    it = folder.getFilesByName(name);
  if (it.hasNext()) {
    it.next().setContent(s);
  } else {
    folder.createFile(name, s, 'application/json');
  }
}

// ---------- συγχώνευση (ίδια λογική με την εφαρμογή) ----------
function mergeArr_(a, b, del) {
  var m = {};
  (a || []).concat(b || []).forEach(function (x) {
    if (!x || !x.id) return;
    var o = m[x.id];
    if (!o || String(x.mt || '') > String(o.mt || '')) m[x.id] = x;
  });
  return Object.keys(m)
    .filter(function (id) {
      return !del[id] || String(del[id]) < String(m[id].mt || '');
    })
    .map(function (id) {
      return m[id];
    });
}
function sync_(inc) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var r = root_(),
      cen = readJson_(r, 'classinspection-KENTRIKO.json', {
        rooms: [],
        visits: [],
        tasks: [],
        issues: [],
        del: {},
        settings: null
      });
    var del = cen.del || {};
    Object.keys(inc.del || {}).forEach(function (k) {
      if (!del[k] || inc.del[k] > del[k]) del[k] = inc.del[k];
    });
    ['rooms', 'visits', 'tasks', 'issues'].forEach(function (k) {
      cen[k] = mergeArr_(cen[k], inc[k], del);
    });
    cen.del = del;
    if (
      inc.settings &&
      (!cen.settings || String(inc.settings.mt || '') > String(cen.settings.mt || ''))
    )
      cen.settings = inc.settings;
    cen.updated = new Date().toISOString();
    writeJson_(r, 'classinspection-KENTRIKO.json', cen);
    backup_(cen);
    var pcs = readJson_(r, 'pcstatus.json', {});
    return { ok: true, data: cen, pcstatus: pcs };
  } finally {
    lock.releaseLock();
  }
}
function backup_(cen) {
  // ένα αντίγραφο ανά ώρα, κρατά τα 15 τελευταία
  var f = sub_('Αντίγραφα'),
    tz = Session.getScriptTimeZone();
  var name =
    'classinspection-' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd_HH') + '.json';
  if (f.getFilesByName(name).hasNext()) return;
  f.createFile(name, JSON.stringify(cen), 'application/json');
  var all = [],
    it = f.getFiles();
  while (it.hasNext()) all.push(it.next());
  all.sort(function (a, b) {
    return b.getDateCreated() - a.getDateCreated();
  });
  all.slice(KEEP_BACKUPS).forEach(function (x) {
    x.setTrashed(true);
  });
}

// ---------- φωτογραφίες ----------
function photoPut_(q) {
  if (!q.id || !q.d) return { ok: false, error: 'Χωρίς φωτογραφία' };
  var f = sub_('Φωτογραφίες'),
    name = q.id + '.jpg';
  if (!f.getFilesByName(name).hasNext()) {
    var b64 = String(q.d).replace(/^data:image\/\w+;base64,/, '');
    var file = f.createFile(
      Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name)
    );
    file.setDescription((q.roomId || '') + ' ' + (q.date || ''));
  }
  return { ok: true };
}
function photoGet_(id) {
  var it = sub_('Φωτογραφίες').getFilesByName(id + '.jpg');
  if (!it.hasNext()) return { ok: true, d: null };
  return {
    ok: true,
    d: 'data:image/jpeg;base64,' + Utilities.base64Encode(it.next().getBlob().getBytes())
  };
}

// ---------- κατάσταση ενημερώσεων ΗΥ (MyTools / Inventory) ----------
// q: { pc:'Γ101', src:'MyTools 3.1', updates:[{title,kb,kind}], programs:[{name,ver}] }
// Γράφει την κατάσταση και, όταν αλλάζει, καταχωρεί αυτόματη εγγραφή στο ημερολόγιο της αίθουσας.
function pcStatus_(q) {
  if (!q.pc) return { ok: false, error: 'Χωρίς όνομα ΗΥ' };
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var r = root_(),
      all = readJson_(r, 'pcstatus.json', {}),
      K = String(q.pc).toUpperCase(),
      now = new Date().toISOString();
    var ups = q.updates || [],
      prev = all[K],
      sig = ups
        .map(function (u) {
          return u.kb || u.title;
        })
        .sort()
        .join('|');
    all[K] = {
      pc: q.pc,
      src: q.src || '',
      date: now,
      updates: ups,
      sig: sig,
      programs: q.programs ? q.programs.length : null
    };
    writeJson_(r, 'pcstatus.json', all);
    var cen = readJson_(r, 'classinspection-KENTRIKO.json', null),
      logged = false,
      room = null;
    if (cen && cen.rooms) {
      cen.rooms.forEach(function (x) {
        if (
          !room &&
          ((x.pc && String(x.pc).toUpperCase() === K) ||
            String(x.code).toUpperCase() === K)
        )
          room = x;
      });
      if (!room)
        cen.rooms.forEach(function (x) {
          if (
            !room &&
            x.inv &&
            (x.inv.pcs || []).some(function (p) {
              return String(p.pc).toUpperCase() === K;
            })
          )
            room = x;
        });
      if (room) {
        if (!prev || prev.sig !== sig) {
          var det = ups.length
            ? ups
                .map(function (u) {
                  return '• ' + u.title + (u.kind ? ' [' + u.kind + ']' : '');
                })
                .join('\n')
            : 'Ο υπολογιστής είναι ενημερωμένος — καμία σημαντική ενημέρωση σε εκκρεμότητα.';
          cen.tasks = cen.tasks || [];
          cen.tasks.push({
            id: 'auto' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            roomId: room.id,
            type: 'chk',
            date: now,
            title:
              (ups.length
                ? ups.length + ' σημαντικές ενημερώσεις διαθέσιμες'
                : 'Ενημερωμένος') +
              ' (' +
              q.pc +
              ')',
            details: det,
            programs: [],
            cons: [],
            photos: [],
            auto: q.src || 'auto',
            mt: now
          });
          logged = true;
        }
        if (q.programs && q.programs.length) {
          room.programs = room.programs || [];
          var idx = {};
          room.programs.forEach(function (p) {
            idx[String(p.name).toLowerCase()] = p;
          });
          q.programs.forEach(function (p) {
            if (!p || !p.name) return;
            var o = idx[String(p.name).toLowerCase()];
            if (o) {
              if (p.ver && o.ver !== p.ver) {
                o.ver = p.ver;
                o.date = now;
              }
              o.src = o.src === 'manual' || o.src === 'task' ? o.src : 'mytools';
            } else
              room.programs.push({
                name: p.name,
                ver: p.ver || '',
                date: now,
                src: 'mytools'
              });
          });
          room.mt = now;
        }
        cen.updated = now;
        writeJson_(r, 'classinspection-KENTRIKO.json', cen);
      }
    }
    return { ok: true, room: room ? room.code : null, logged: logged };
  } finally {
    lock.releaseLock();
  }
}

// ---------- Inventory (v1.2) ----------
// Διαβάζει τα <ΗΥ>_Pc.info του Inventory (μόνο επιτραπέζιοι, όχι λάπτοπ) και επιστρέφει τα πεδία που χρειάζεται η εφαρμογή.
function inventory_(q) {
  var id = PropertiesService.getScriptProperties().getProperty('INV_ID') || INV_DEFAULT;
  var folder;
  try {
    folder = DriveApp.getFolderById(id);
  } catch (e) {
    return {
      ok: false,
      error: 'Δεν βρέθηκε ο φάκελος Inventory (INV_ID) ή δεν υπάρχει πρόσβαση'
    };
  }
  var since = String(q.since || ''),
    started = new Date(),
    it = folder.getFiles(),
    recs = [],
    n = 0;
  while (it.hasNext()) {
    var f = it.next(),
      nm = f.getName();
    if (!/_pc\.info$/i.test(nm)) continue;
    n++;
    if (since && f.getLastUpdated().toISOString() <= since) continue;
    try {
      recs.push(
        invSlim_(
          JSON.parse(
            f
              .getBlob()
              .getDataAsString('UTF-8')
              .replace(/^\uFEFF+/, '')
          )
        )
      );
    } catch (e) {}
    if (new Date() - started > 240000) break; // όριο χρόνου Apps Script
  }
  return {
    ok: true,
    time: started.toISOString(),
    files: n,
    recs: recs,
    folder: folder.getName()
  };
}
function invSlim_(x) {
  function pick(o, keys) {
    var r = {};
    o = o || {};
    keys.forEach(function (k) {
      if (o[k] !== undefined) r[k] = o[k];
    });
    return r;
  }
  return {
    SchemaVersion: x.SchemaVersion || 1,
    Name: x.Name,
    Type: x.Type,
    Group: x.Group,
    CollectedAt: x.CollectedAt,
    Manual: pick(x.Manual, ['Building', 'Floor', 'Room', 'Seat', 'Notes']),
    System: pick(x.System, ['Manufacturer', 'Model', 'BaseBoard']),
    CPU: pick(x.CPU, ['Name']),
    Memory: pick(x.Memory, ['TotalGB']),
    OS: pick(x.OS, ['Caption', 'DisplayVersion']),
    Win11: pick(x.Win11, ['Verdict']),
    Monitors: (x.Monitors || []).map(function (m) {
      return pick(m, ['Manufacturer', 'Model', 'SizeInch', 'Interactive']);
    }),
    Touch: pick(x.Touch, ['Present']),
    Boot: pick(x.Boot, ['MedianSec']),
    Network: pick(x.Network, ['GatewayPing', 'InternetDNS']),
    Updates: pick(x.Updates, [
      'LastHotfix',
      'LastHotfixDate',
      'DaysSince',
      'PendingReboot'
    ]),
    Issues: (x.Issues || []).map(function (i) {
      return pick(i, ['Level', 'Text']);
    }),
    Software: (x.Software || []).map(function (s) {
      return { Name: s.Name, Version: s.Version };
    })
  };
}

// ---------- ενημερώσεις εφαρμογής από GitHub Releases ----------
function gh_(path, accept) {
  var P = PropertiesService.getScriptProperties();
  var res = UrlFetchApp.fetch('https://api.github.com/' + path, {
    headers: {
      Authorization: 'Bearer ' + P.getProperty('GH_TOKEN'),
      Accept: accept || 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    muteHttpExceptions: true,
    followRedirects: true
  });
  if (res.getResponseCode() >= 300) throw new Error('GitHub ' + res.getResponseCode());
  return res;
}
function latest_() {
  var cache = CacheService.getScriptCache(),
    c = cache.get('latest');
  if (c) return JSON.parse(c);
  var repo =
    PropertiesService.getScriptProperties().getProperty('GH_REPO') ||
    'Maenkrom/class-inspection';
  var j = JSON.parse(gh_('repos/' + repo + '/releases/latest').getContentText());
  var rel = {
    version: String(j.tag_name || '').replace(/^v/i, ''),
    notes: j.body || '',
    assets: (j.assets || []).map(function (a) {
      return { id: a.id, name: a.name, url: a.url };
    })
  };
  cache.put('latest', JSON.stringify(rel), 900);
  return rel;
}
function assetFor_(rel, platform) {
  var want = platform === 'android' ? /\.apk$/i : /^ClassInspection_v[\d.]+\.html$/i;
  for (var i = 0; i < rel.assets.length; i++)
    if (want.test(rel.assets[i].name)) return rel.assets[i];
  return null;
}
function update_(q) {
  var rel = latest_();
  try {
    mirror_(rel);
  } catch (e) {}
  return {
    ok: true,
    version: rel.version,
    notes: rel.notes,
    hasAsset: !!assetFor_(rel, q.platform)
  };
}
function download_(q) {
  var rel = latest_(),
    a = assetFor_(rel, q.platform);
  if (!a) return { ok: false, error: 'Δεν βρέθηκε αρχείο για ' + q.platform };
  var bytes = gh_(
    'repos/' +
      (PropertiesService.getScriptProperties().getProperty('GH_REPO') ||
        'Maenkrom/class-inspection') +
      '/releases/assets/' +
      a.id,
    'application/octet-stream'
  ).getContent();
  return { ok: true, name: a.name, b64: Utilities.base64Encode(bytes) };
}
// Κάθε νέα έκδοση αντιγράφεται αυτόματα στον φάκελο εκδόσεων του Drive.
function mirror_(rel) {
  var id = PropertiesService.getScriptProperties().getProperty('VERSIONS_ID');
  if (!id) return;
  var f = DriveApp.getFolderById(id),
    repo =
      PropertiesService.getScriptProperties().getProperty('GH_REPO') ||
      'Maenkrom/class-inspection';
  rel.assets.forEach(function (a) {
    if (f.getFilesByName(a.name).hasNext()) return;
    var bytes = gh_(
      'repos/' + repo + '/releases/assets/' + a.id,
      'application/octet-stream'
    ).getContent();
    f.createFile(Utilities.newBlob(bytes, 'application/octet-stream', a.name));
  });
}
/** Τρέξε το μία φορά από τον editor για έλεγχο ρυθμίσεων. */
function test() {
  return setup();
}
/** Προαιρετικό: χρονικό trigger (π.χ. ημερήσιο) για αντιγραφή νέων εκδόσεων στο Drive. */
function mirrorDaily() {
  CacheService.getScriptCache().remove('latest');
  mirror_(latest_());
}
