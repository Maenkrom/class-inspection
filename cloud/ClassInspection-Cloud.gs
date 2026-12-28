/**
 * Class Inspection — Cloud (Google Apps Script)  v1.15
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
 *                  v1.7: για την ενημέρωση από QR ο λογαριασμός του script χρειάζεται δικαίωμα ΕΠΕΞΕΡΓΑΣΙΑΣ στον φάκελο.
 *                  v1.7.1: QR από το Inventory (χωρίς έλεγχο ενημερώσεων)· δεν γράφει πάνω σε νεότερη καταγραφή.
 *   PCKEY          (προαιρετικό, v1.15) δεύτερο κλειδί για Inventory / MyTools στους υπολογιστές: επιτρέπει ΜΟΝΟ
 *                  ανάγνωση της κοινής κάρτας ΗΥ/αίθουσας και αποστολή κατάστασης/QR (όχι συγχρονισμό όλων των δεδομένων).
 *                  v1.15: κοινό cloud — εντολές card (κάρτα ΗΥ), cards (όλοι οι ΗΥ), room (κάρτα αίθουσας), invget (καταγραφή Inventory).
 *                  v1.8: RustDesk ID του ΗΥ (από MyTools, QR και Inventory) για απομακρυσμένη σύνδεση από το tablet.
 */
var ROOT_NAME = 'ClassInspection-Cloud';
var KEEP_BACKUPS = 15;
var INV_DEFAULT = '1UlMzz5_6MGEI-fTigWlpU69huXX4iJ3H';
var PC_OPS = ['ping', 'pcstatus', 'pcqr', 'card', 'cards', 'room', 'invget', 'update', 'download'];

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
      : '✗ Λείπει η ιδιότητα KEY (Project Settings → Script properties)',
  );
  try {
    msg.push('✓ Φάκελος δεδομένων: ' + root_().getUrl());
  } catch (e) {
    msg.push('✗ Drive: ' + e.message);
  }
  try {
    var f = DriveApp.getFolderById(P.getProperty('INV_ID') || INV_DEFAULT);
    msg.push('✓ Φάκελος Inventory: ' + f.getName());
    var acc = '';
    try {
      acc = String(f.getAccess(Session.getEffectiveUser().getEmail()));
    } catch (e2) {}
    msg.push(
      /OWNER|EDIT|ORGANIZER/.test(acc)
        ? '✓ Inventory: δικαίωμα επεξεργασίας (ενημέρωση από QR)'
        : '⚠ Inventory: μόνο ανάγνωση — για την ενημέρωση από QR δώσε δικαίωμα «Επεξεργαστή» στον λογαριασμό του script',
    );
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
    time: new Date().toISOString(),
  });
}

function doPost(e) {
  if (!e || !e.postData)
    return out_({
      ok: false,
      error:
        'Το doPost καλείται μόνο από την εφαρμογή. Για έλεγχο τρέξε τη συνάρτηση setup.',
    });
  try {
    var q = JSON.parse(e.postData.contents);
    var P = PropertiesService.getScriptProperties(),
      full = !!P.getProperty('KEY') && q.key === P.getProperty('KEY'),
      pck = !full && !!P.getProperty('PCKEY') && q.key === P.getProperty('PCKEY');
    if (!full && !pck) return out_({ ok: false, error: 'Λάθος κλειδί πρόσβασης' });
    if (pck && PC_OPS.indexOf(q.op) < 0)
      return out_({ ok: false, error: 'Το κλειδί υπολογιστών δεν επιτρέπει αυτή την εντολή' });
    switch (q.op) {
      case 'ping':
        return out_({ ok: true, name: 'ClassInspection-Cloud v1.15', role: full ? 'full' : 'pc' });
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
      case 'pcqr':
        return out_(pcQr_(q));
      case 'card':
        return out_(card_(q));
      case 'cards':
        return out_(cards_(q));
      case 'room':
        return out_(roomCard_(q));
      case 'invget':
        return out_(invGet_(q));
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
    ContentService.MimeType.JSON,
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
        settings: null,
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
      Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name),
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
    d: 'data:image/jpeg;base64,' + Utilities.base64Encode(it.next().getBlob().getBytes()),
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
      programs: q.programs ? q.programs.length : null,
      rd: rdNorm_(q.rd) || (prev && prev.rd) || '',
      ip: ipOk_(q.ip) || (prev && prev.ip) || '',
      vy: q.vy || (prev && prev.vy) || null,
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
            mt: now,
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
                src: 'mytools',
              });
          });
          room.mt = now;
        }
        // v1.8: RustDesk ID του ΗΥ στα στοιχεία της αίθουσας
        var rdv = rdNorm_(q.rd);
        if (rdv && room.inv && room.inv.pcs)
          room.inv.pcs.forEach(function (p) {
            if (String(p.pc).toUpperCase() === K && p.rd !== rdv) {
              p.rd = rdv;
              room.mt = now;
            }
          });
        // v1.10: IP (με την προηγούμενη) και Veyon
        var ipv = ipOk_(q.ip);
        if (room.inv && room.inv.pcs)
          room.inv.pcs.forEach(function (p) {
            if (String(p.pc).toUpperCase() !== K) return;
            if (ipv && p.ip !== ipv) {
              if (p.ip) {
                p.ipOld = p.ip;
                p.ipAt = now;
              }
              p.ip = ipv;
              room.mt = now;
            }
            if (q.vy && JSON.stringify(q.vy) !== JSON.stringify(p.vy || null)) {
              p.vy = q.vy;
              room.mt = now;
            }
          });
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
      error: 'Δεν βρέθηκε ο φάκελος Inventory (INV_ID) ή δεν υπάρχει πρόσβαση',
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
              .replace(/^\uFEFF+/, ''),
          ),
        ),
      );
    } catch (e) {}
    if (new Date() - started > 240000) break; // όριο χρόνου Apps Script
  }
  return {
    ok: true,
    time: started.toISOString(),
    files: n,
    recs: recs,
    folder: folder.getName(),
  };
}
// ---------- v1.7: στοιχεία ΗΥ από QR (MyTools → tablet → εδώ) ----------
// 1) κατάσταση ενημερώσεων/προγραμμάτων όπως το pcstatus, 2) συγχώνευση στο <ΗΥ>_Pc.info του Inventory
// (αλλάζουν μόνο τα πεδία που ήρθαν· Κτίριο/Αίθουσα/Θέση και τα υπόλοιπα μένουν ως έχουν).
function pcQr_(q) {
  var d = q.data || {};
  if (!d.pc) return { ok: false, error: 'Χωρίς όνομα ΗΥ' };
  var st = { ok: false };
  // v1.7.1: ενημερώσεις μόνο όταν ελέγχθηκαν (MyTools)· το Inventory δεν στέλνει wu
  if (d.wu)
    try {
      st = pcStatus_({
        pc: d.pc,
        src: 'QR · ' + (d.src || ''),
        rd: d.rd,
        ip: d.net && d.net.ip,
        vy: d.vy,
        updates: ((d.wu && d.wu.it) || []).map(function (u) {
          return { title: u.t, kb: u.kb, kind: u.k };
        }),
        programs: (d.sw || []).map(function (p) {
          return { name: p.n, ver: p.v };
        }),
      });
    } catch (e) {}
  var inv;
  try {
    inv = invMerge_(d, q.room || {});
  } catch (e) {
    inv = { ok: false, error: String((e && e.message) || e) };
  }
  return { ok: true, room: st.room || null, inv: inv };
}
var QR_ISSUE =
  /^(Συσκευές με πρόβλημα|Σφάλματα δίσκου|Λίγος ελεύθερος χώρος|Διαδραστική οθόνη χωρίς λειτουργία αφής|Εκκρεμεί επανεκκίνηση)/;
function invMerge_(d, room) {
  var id = PropertiesService.getScriptProperties().getProperty('INV_ID') || INV_DEFAULT;
  var folder = DriveApp.getFolderById(id);
  var name = d.pc + '_Pc.info',
    it = folder.getFilesByName(name),
    file = it.hasNext() ? it.next() : null,
    x,
    bom = true,
    created = false;
  var BN = { N: 'Νηπιαγωγείο', D: 'Δημοτικό', G: 'Γυμνάσιο', L: 'Λύκειο' };
  if (file) {
    var t = file.getBlob().getDataAsString('UTF-8');
    bom = /^﻿/.test(t);
    x = JSON.parse(t.replace(/^﻿+/, ''));
    // v1.7.1: μην γράφεις παλιότερα στοιχεία πάνω σε νεότερη καταγραφή
    if (x.CollectedAt && d.t && String(x.CollectedAt) >= String(d.t))
      return {
        ok: true,
        skipped: true,
        file: name,
        note: 'Το Inventory έχει ήδη ίδια ή νεότερη καταγραφή',
      };
  } else {
    created = true;
    x = {
      SchemaVersion: 1,
      Name: d.pc,
      Group: BN[room.b] || '',
      Type: 'Desktop',
      CollectedAt: '',
      AppVersion: 'ClassInspection-QR',
      Manual: {
        Building: BN[room.b] || '',
        Floor: room.floor || '',
        Room: room.code || '',
        Seat: '',
        AssetTag: '',
        Notes: '',
      },
    };
  }
  var ch = [];
  function set(o, k, v, label) {
    if (v === undefined || v === null || v === '') return;
    if (String(o[k]) === String(v)) return;
    if (label && o[k] !== undefined && o[k] !== null && o[k] !== '')
      ch.push(label + ': ' + o[k] + ' → ' + v);
    o[k] = v;
  }
  function obj(k) {
    if (!x[k] || typeof x[k] !== 'object' || Array.isArray(x[k])) x[k] = {};
    return x[k];
  }
  if (d.sys) {
    set(obj('System'), 'Manufacturer', d.sys.man);
    set(obj('System'), 'Model', d.sys.mod, 'Μοντέλο');
  }
  set(obj('CPU'), 'Name', d.cpu, 'CPU');
  set(obj('Memory'), 'TotalGB', d.ram, 'RAM (GB)');
  if (d.os) {
    var OS = obj('OS');
    var before = [OS.Caption, OS.DisplayVersion].join(' ').trim();
    set(OS, 'Caption', d.os.cap);
    set(OS, 'DisplayVersion', d.os.dv);
    set(OS, 'Version', d.os.ver);
    set(OS, 'Build', d.os.bld);
    var after = [OS.Caption, OS.DisplayVersion].join(' ').trim();
    if (before && before !== after) ch.push('Windows: ' + before + ' → ' + after);
  }
  if (d.upd) {
    var U = obj('Updates');
    set(U, 'LastHotfix', d.upd.kb, 'Τελευταία ενημέρωση');
    set(U, 'LastHotfixDate', d.upd.d);
    U.PendingReboot = !!d.upd.rb;
    if (d.upd.d)
      U.DaysSince =
        Math.max(0, Math.floor((new Date(d.t) - new Date(d.upd.d)) / 864e5)) || 0;
  }
  if (d.w11) set(obj('Win11'), 'Verdict', d.w11);
  if (rdNorm_(d.rd)) {
    var RD = obj('RustDesk');
    RD.Installed = true;
    set(RD, 'Id', rdNorm_(d.rd), 'RustDesk ID');
    set(RD, 'IdSource', 'Class Inspection QR');
  }
  if (d.vy) {
    var VY = obj('Veyon');
    VY.Installed = true;
    set(VY, 'Version', d.vy.v, 'Veyon');
    set(VY, 'Service', d.vy.s ? 'Running' : 'Stopped');
    VY.Master = !!d.vy.m;
    if (d.vy.k) VY.Keys = String(d.vy.k).split(',');
    set(VY, 'Location', d.vy.loc || '');
    set(VY, 'Host', d.vy.h || '');
  }
  if (d.boot) {
    set(obj('Boot'), 'MedianSec', d.boot, 'Εκκίνηση (δευτ.)');
    set(obj('Boot'), 'LastSec', d.boot);
  }
  if (d.net) {
    var N = obj('Network');
    set(N, 'GatewayPing', d.net.gw);
    set(N, 'InternetDNS', d.net.dns);
    set(N, 'PrimaryIPv4', d.net.ip, 'IPv4');
  }
  if (d.mon && d.mon.length) {
    if (!Array.isArray(x.Monitors)) x.Monitors = [];
    d.mon.forEach(function (m) {
      var e = null;
      x.Monitors.forEach(function (o) {
        if (
          o &&
          String(o.Model || '').toUpperCase() === String(m.mod || '').toUpperCase()
        )
          e = o;
      });
      if (e) {
        e.Interactive = !!m.int;
        if (!e.SizeInch && m.in) e.SizeInch = m.in;
      } else {
        x.Monitors.push({
          Manufacturer: m.man,
          Model: m.mod,
          SizeInch: m.in || null,
          Interactive: !!m.int,
          Active: true,
        });
        ch.push('Νέα οθόνη: ' + [m.man, m.mod].join(' ').trim());
      }
    });
  }
  if (d.tch !== undefined) {
    var T = obj('Touch');
    set(T, 'Present', d.tch > 0, 'Αφή');
    if (d.tch > 0) T.MaxTouches = d.tch;
  }
  if (d.c && Array.isArray(x.Volumes)) {
    x.Volumes.forEach(function (v) {
      if (v && v.Drive === 'C:') {
        v.FreeGB = d.c.free;
        v.FreePct = d.c.pct;
      }
    });
  } else if (d.c)
    x.Volumes = [
      { Drive: 'C:', SizeGB: d.c.gb, FreeGB: d.c.free, FreePct: d.c.pct, IsSystem: true },
    ];
  if (d.dsk && Array.isArray(x.Disks)) {
    d.dsk.forEach(function (k) {
      x.Disks.forEach(function (o) {
        if (o && String(o.Model || '').trim() === k.mod)
          set(o, 'Health', k.h, 'Υγεία δίσκου');
      });
    });
  }
  if (d.sw && d.sw.length) {
    if (!Array.isArray(x.Software)) x.Software = [];
    var map = {},
      add = 0,
      upd = 0;
    x.Software.forEach(function (s) {
      if (s && s.Name) map[String(s.Name).toLowerCase()] = s;
    });
    d.sw.forEach(function (p) {
      var e = map[String(p.n).toLowerCase()];
      if (e) {
        if (p.v && String(e.Version || '') !== p.v) {
          e.Version = p.v;
          upd++;
        }
      } else {
        x.Software.push({ Name: p.n, Version: p.v });
        add++;
      }
    });
    if (add || upd) ch.push('Προγράμματα: +' + add + ' νέα, ' + upd + ' νέες εκδόσεις');
  }
  if (d.is) {
    x.Issues = (Array.isArray(x.Issues) ? x.Issues : [])
      .filter(function (i) {
        return !(i && QR_ISSUE.test(String(i.Text || '')));
      })
      .concat(
        d.is.map(function (i) {
          return { Level: i.l, Text: i.t };
        }),
      );
  }
  var M = obj('Manual');
  if (!M.Room && room.code) {
    M.Room = room.code;
    if (!M.Building) M.Building = BN[room.b] || '';
    if (!M.Floor) M.Floor = room.floor || '';
  }
  x.CollectedAt = d.t || new Date().toISOString().slice(0, 19);
  x.ClassInspectionQR = { Date: d.t, Source: d.src || '' };
  if (!Array.isArray(x.History)) x.History = [];
  x.History.unshift({
    Date: x.CollectedAt,
    Changes: ch.length ? ch : ['Ενημέρωση από Class Inspection (QR) χωρίς αλλαγές'],
    Source: 'Class Inspection QR',
  });
  if (x.History.length > 40) x.History = x.History.slice(0, 40);
  var content = (bom ? '﻿' : '') + JSON.stringify(x, null, 1);
  if (file) file.setContent(content);
  else folder.createFile(name, content, MimeType.PLAIN_TEXT);
  return { ok: true, created: created, changes: ch.length };
}
// v1.10: έγκυρη IPv4
function ipOk_(v) {
  v = String(v == null ? '' : v).trim();
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(v) && !/^(127|169\.254)\./.test(v) ? v : '';
}
// v1.8: έγκυρο RustDesk ID (ψηφία ή λατινικοί χαρακτήρες, 6–16)
function rdNorm_(v) {
  var t = String(v == null ? '' : v).replace(/\s/g,'');
  return /^[A-Za-z0-9_-]{6,16}$/.test(t) ? t : '';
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
    RustDesk: pick(x.RustDesk, ['Id']),
    Veyon: pick(x.Veyon, ['Installed', 'Version', 'Service', 'Master', 'Keys', 'Location', 'Host', 'Uid']),
    Boot: pick(x.Boot, ['MedianSec']),
    Network: pick(x.Network, ['GatewayPing', 'InternetDNS', 'PrimaryIPv4']),
    Updates: pick(x.Updates, [
      'LastHotfix',
      'LastHotfixDate',
      'DaysSince',
      'PendingReboot',
    ]),
    Issues: (x.Issues || []).map(function (i) {
      return pick(i, ['Level', 'Text']);
    }),
    Software: (x.Software || []).map(function (s) {
      return { Name: s.Name, Version: s.Version };
    }),
  };
}

// ---------- ενημερώσεις εφαρμογής από GitHub Releases ----------
function gh_(path, accept) {
  var P = PropertiesService.getScriptProperties();
  var res = UrlFetchApp.fetch('https://api.github.com/' + path, {
    headers: {
      Authorization: 'Bearer ' + P.getProperty('GH_TOKEN'),
      Accept: accept || 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    muteHttpExceptions: true,
    followRedirects: true,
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
    }),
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
  // v1.13.3: το αντίγραφο στο Drive γίνεται μία φορά ανά έκδοση (όχι σε κάθε έλεγχο), ώστε η απάντηση να είναι γρήγορη
  var mk = 'mir:' + rel.version,
    cc = CacheService.getScriptCache();
  if (!cc.get(mk))
    try {
      mirror_(rel);
      cc.put(mk, '1', 21600);
    } catch (e) {}
  return {
    ok: true,
    version: rel.version,
    notes: rel.notes,
    hasAsset: !!assetFor_(rel, q.platform),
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
    'application/octet-stream',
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
      'application/octet-stream',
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

// ---------- v1.15: ΚΟΙΝΟ CLOUD — κάρτα ΗΥ / αίθουσας για Class Inspection, Inventory, MyTools ----------
// Κάθε στοιχείο έχει μία πηγή: υλικό/θέση ΗΥ = Inventory, ενημερώσεις/IP/RustDesk/Veyon = MyTools,
// αίθουσες/φθορές/εργασίες/επιθεωρήσεις = Class Inspection. Εδώ μόνο διαβάζονται και ενώνονται.
function ckey_(c) {
  var M = { D: 'Δ', G: 'Γ', L: 'Λ', N: 'Ν' };
  c = String(c || '').trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^[DGLN]\d/.test(c)) c = M[c.charAt(0)] + c.slice(1);
  return c;
}
function cen_() {
  return readJson_(root_(), 'classinspection-KENTRIKO.json', { rooms: [], visits: [], tasks: [], issues: [] });
}
function liveRooms_(cen) {
  return (cen.rooms || []).filter(function (r) {
    return !r.merged && r.active !== false;
  });
}
function pcRoom_(cen, K) {
  var f = null,
    seat = null;
  liveRooms_(cen).forEach(function (r) {
    if (f) return;
    if (r.pc && String(r.pc).toUpperCase() === K) f = r;
    else
      ((r.inv && r.inv.pcs) || []).forEach(function (p) {
        if (!f && String(p.pc).toUpperCase() === K) {
          f = r;
          seat = p.seat || null;
        }
      });
  });
  if (!f)
    (cen.visits || []).forEach(function (v) {
      (v.seats || []).forEach(function (x) {
        if (!f && x.pc && String(x.pc).toUpperCase() === K) {
          f = liveRooms_(cen).filter(function (r) {
            return r.id === v.roomId;
          })[0] || null;
          seat = x.n;
        }
      });
    });
  return { room: f, seat: seat };
}
function roomInfo_(r) {
  return r
    ? { id: r.id, code: r.code, name: r.name || '', b: r.b, floor: r.floor || '', lab: r.lab || '', seats: r.seats || 0, pc: r.pc || '' }
    : null;
}
function issSlim_(i) {
  var last = (i.hist || []).slice(-1)[0] || {};
  return {
    id: i.id,
    title: i.title,
    equip: i.equip || '',
    seat: i.seat || null,
    status: i.status,
    prio: i.prio || 'normal',
    created: i.created,
    closed: i.closed || '',
    waitUntil: i.waitUntil || '',
    last: last.n || '',
  };
}
function lastVisit_(cen, rid) {
  var v = null;
  (cen.visits || []).forEach(function (x) {
    if (x.roomId === rid && !x.open && (!v || String(x.date) > String(v.date))) v = x;
  });
  return v;
}
function invFile_(K) {
  var id = PropertiesService.getScriptProperties().getProperty('INV_ID') || INV_DEFAULT,
    folder = DriveApp.getFolderById(id),
    names = [K + '_Pc.info', K + '_Lap.Info', K + '_Lap.info', K + '_PC.info'];
  for (var i = 0; i < names.length; i++) {
    var it = folder.getFilesByName(names[i]);
    if (it.hasNext()) return it.next();
  }
  return null;
}
function invRead_(K) {
  try {
    var f = invFile_(K);
    if (!f) return null;
    return JSON.parse(f.getBlob().getDataAsString('UTF-8').replace(/^\uFEFF+/, ''));
  } catch (e) {
    return null;
  }
}
// κάρτα ΗΥ: q.pc
function card_(q) {
  var K = String(q.pc || '').trim().toUpperCase();
  if (!K) return { ok: false, error: 'Χωρίς όνομα ΗΥ' };
  var cen = cen_(),
    st = readJson_(root_(), 'pcstatus.json', {})[K] || null,
    inv = invRead_(K),
    pr = pcRoom_(cen, K),
    r = pr.room,
    seat = pr.seat;
  if (!r && inv && inv.Manual && inv.Manual.Room) {
    var want = ckey_(inv.Manual.Room);
    liveRooms_(cen).forEach(function (x) {
      if (!r && ckey_(x.code) === want) r = x;
    });
  }
  var out = { ok: true, pc: K, time: new Date().toISOString(), inv: inv ? invSlim_(inv) : null, status: st, room: roomInfo_(r), seat: seat, issues: [], lastVisit: null, tasks: [] };
  if (r) {
    out.issues = (cen.issues || [])
      .filter(function (i) {
        if (i.roomId !== r.id || i.status === 'closed') return false;
        var e = String(i.equip || '').toUpperCase();
        return !i.seat || (seat != null && String(i.seat) === String(seat)) || e === K || !e;
      })
      .map(issSlim_);
    var v = lastVisit_(cen, r.id);
    if (v) {
      var sx = null;
      (v.seats || []).forEach(function (x) {
        if ((x.pc && String(x.pc).toUpperCase() === K) || (seat && x.n === seat)) sx = x;
      });
      out.lastVisit = {
        date: v.date,
        kind: v.kind,
        bad: (v.items || []).filter(function (i) { return i.s === 'bad'; }).length,
        seat: sx ? { n: sx.n, c: sx.c || {}, found: sx.found || '', done: sx.done || '' } : null,
      };
    }
    out.tasks = (cen.tasks || [])
      .filter(function (t) { return t.roomId === r.id && t.type !== 'chk'; })
      .sort(function (a, b) { return String(b.date) > String(a.date) ? 1 : -1; })
      .slice(0, 8)
      .map(function (t) { return { date: t.date, type: t.type, title: t.title || '', details: String(t.details || '').slice(0, 300) }; });
  }
  return out;
}
// όλοι οι ΗΥ που ξέρει το κοινό cloud (για λίστες / λήψη στο Inventory)
function cards_(q) {
  var cen = cen_(),
    sts = readJson_(root_(), 'pcstatus.json', {}),
    m = {};
  function add(K, o) {
    K = String(K || '').trim().toUpperCase();
    if (!K) return;
    var x = m[K] || (m[K] = { pc: K, room: '', seat: null, open: 0, inv: '', status: '' });
    for (var k in o) if (o[k] !== undefined && o[k] !== null && o[k] !== '') x[k] = o[k];
  }
  liveRooms_(cen).forEach(function (r) {
    var op = (cen.issues || []).filter(function (i) { return i.roomId === r.id && i.status !== 'closed'; }).length;
    if (r.pc && !/LAB/i.test(r.code)) add(r.pc, { room: r.code, open: op });
    ((r.inv && r.inv.pcs) || []).forEach(function (p) { add(p.pc, { room: r.code, seat: p.seat || null, open: op, inv: p.date || '' }); });
  });
  Object.keys(sts).forEach(function (K) { add(K, { status: sts[K].date || '' }); });
  if (q.withInv) {
    try {
      var it = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('INV_ID') || INV_DEFAULT).getFiles();
      while (it.hasNext()) {
        var f = it.next(), nm = f.getName(), mm = /^(.+?)_(pc|lap)\.info$/i.exec(nm);
        if (mm) add(mm[1], { inv: f.getLastUpdated().toISOString(), type: /lap/i.test(mm[2]) ? 'Laptop' : 'Desktop' });
      }
    } catch (e) {}
  }
  var room = q.room ? ckey_(q.room) : '';
  return {
    ok: true,
    time: new Date().toISOString(),
    pcs: Object.keys(m).sort().map(function (k) { return m[k]; }).filter(function (x) { return !room || ckey_(x.room) === room; }),
  };
}
// κάρτα αίθουσας: q.code
function roomCard_(q) {
  var cen = cen_(),
    want = ckey_(q.code),
    r = null;
  liveRooms_(cen).forEach(function (x) {
    if (!r && (ckey_(x.code) === want || (x.lab && String(x.lab).toUpperCase() === String(q.code || '').toUpperCase()))) r = x;
  });
  if (!r) return { ok: false, error: 'Δεν βρέθηκε η αίθουσα ' + q.code };
  var sts = readJson_(root_(), 'pcstatus.json', {}),
    v = lastVisit_(cen, r.id);
  return {
    ok: true,
    room: roomInfo_(r),
    sys: r.sys || null,
    fw: r.fw || '',
    equipment: { iiyama: r.iiyama || '', kb: r.kb || '', mouse: r.mouse || '', speakers: r.speakers || '', camera: r.camera || '', other: r.other || '' },
    pcs: ((r.inv && r.inv.pcs) || []).map(function (p) {
      var s = sts[String(p.pc).toUpperCase()];
      return { pc: p.pc, seat: p.seat || null, inv: p.date || '', updates: s ? (s.updates || []).length : null, status: s ? s.date : '' };
    }),
    issues: (cen.issues || []).filter(function (i) { return i.roomId === r.id && i.status !== 'closed'; }).map(issSlim_),
    lastVisit: v ? { date: v.date, kind: v.kind, bad: (v.items || []).filter(function (i) { return i.s === 'bad'; }).length } : null,
    programs: (r.programs || []).map(function (p) { return { name: p.name, ver: p.ver || '' }; }),
  };
}
// ολόκληρη η καταγραφή Inventory ενός ΗΥ (για «Λήψη» στο Inventory άλλου υπολογιστή)
function invGet_(q) {
  var K = String(q.pc || '').trim().toUpperCase();
  if (!K) return { ok: false, error: 'Χωρίς όνομα ΗΥ' };
  var f = invFile_(K);
  if (!f) return { ok: false, error: 'Δεν υπάρχει καταγραφή Inventory για ' + K };
  return { ok: true, name: f.getName(), updated: f.getLastUpdated().toISOString(), text: f.getBlob().getDataAsString('UTF-8').replace(/^\uFEFF+/, '') };
}

