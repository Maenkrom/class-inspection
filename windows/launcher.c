/*
 * Class Inspection για Windows - εκκινητής (.exe)
 * (c) 2026 Nikos Koukounas
 *
 * Τι κάνει:
 *  1. Γράφει στο %LOCALAPPDATA%\ClassInspection\bin τα ενσωματωμένα αρχεία
 *     (101 = ClassInspection-Launcher.ps1, 102 = builtin.html), μόνο όταν λείπουν ή διαφέρουν.
 *  2. Ξεκινά κρυφά το Windows PowerShell 5.1, που κάνει τον έλεγχο ενημέρωσης από το cloud
 *     και ανοίγει την εφαρμογή σε δικό της παράθυρο Edge (ή Chrome).
 *
 * Χωρίς δικαιώματα διαχειριστή (asInvoker), χωρίς C runtime και .NET. Windows 10 / 11 (x86 και x64).
 * Ίδιος τρόπος εκκίνησης με τον εκκινητή του Anagennisi Inventory (-File, -ExecutionPolicy Bypass).
 */
typedef unsigned short WCHAR;
typedef WCHAR *LPWSTR;
typedef const WCHAR *LPCWSTR;
typedef void *HANDLE;
typedef void *HMODULE;
typedef void *HRSRC;
typedef void *HGLOBAL;
typedef void *HWND;
typedef unsigned long DWORD;
typedef int BOOL;
typedef unsigned char BYTE;
typedef unsigned long ULONG_PTR;
#define WINAPI __stdcall
#define DECL __declspec(dllimport)
#define INVALID_HANDLE_VALUE ((HANDLE)(long)-1)
#define NULL ((void *)0)

typedef struct { DWORD cb; LPWSTR lpReserved, lpDesktop, lpTitle; DWORD dwX, dwY, dwXSize, dwYSize, dwXCountChars, dwYCountChars, dwFillAttribute, dwFlags; unsigned short wShowWindow, cbReserved2; BYTE *lpReserved2; HANDLE hStdInput, hStdOutput, hStdError; } STARTUPINFOW;
typedef struct { HANDLE hProcess, hThread; DWORD dwProcessId, dwThreadId; } PROCESS_INFORMATION;

DECL HMODULE WINAPI GetModuleHandleW(LPCWSTR);
DECL DWORD WINAPI GetModuleFileNameW(HMODULE, LPWSTR, DWORD);
DECL HRSRC WINAPI FindResourceW(HMODULE, LPCWSTR, LPCWSTR);
DECL HGLOBAL WINAPI LoadResource(HMODULE, HRSRC);
DECL void *WINAPI LockResource(HGLOBAL);
DECL DWORD WINAPI SizeofResource(HMODULE, HRSRC);
DECL HANDLE WINAPI CreateFileW(LPCWSTR, DWORD, DWORD, void *, DWORD, DWORD, HANDLE);
DECL BOOL WINAPI ReadFile(HANDLE, void *, DWORD, DWORD *, void *);
DECL BOOL WINAPI WriteFile(HANDLE, const void *, DWORD, DWORD *, void *);
DECL BOOL WINAPI CloseHandle(HANDLE);
DECL BOOL WINAPI DeleteFileW(LPCWSTR);
DECL BOOL WINAPI MoveFileExW(LPCWSTR, LPCWSTR, DWORD);
DECL DWORD WINAPI GetFileAttributesW(LPCWSTR);
DECL DWORD WINAPI GetFileSize(HANDLE, DWORD *);
DECL BOOL WINAPI CreateDirectoryW(LPCWSTR, void *);
DECL DWORD WINAPI GetLastError(void);
DECL DWORD WINAPI GetEnvironmentVariableW(LPCWSTR, LPWSTR, DWORD);
DECL BOOL WINAPI SetEnvironmentVariableW(LPCWSTR, LPCWSTR);
DECL LPWSTR WINAPI GetCommandLineW(void);
DECL HANDLE WINAPI GetCurrentProcess(void);
DECL DWORD WINAPI GetCurrentProcessId(void);
DECL BOOL WINAPI IsWow64Process(HANDLE, BOOL *);
DECL BOOL WINAPI CreateProcessW(LPCWSTR, LPWSTR, void *, void *, BOOL, DWORD, void *, LPCWSTR, STARTUPINFOW *, PROCESS_INFORMATION *);
DECL HANDLE WINAPI GetProcessHeap(void);
DECL void *WINAPI HeapAlloc(HANDLE, DWORD, ULONG_PTR);
DECL BOOL WINAPI HeapFree(HANDLE, DWORD, void *);
DECL void WINAPI ExitProcess(unsigned);
DECL int WINAPI MessageBoxW(HWND, LPCWSTR, LPCWSTR, unsigned);

#define BIG 32768
#define TITLE L"Class Inspection"

void *memset(void *d, int c, unsigned n) { BYTE *p = d; while (n--) *p++ = (BYTE)c; return d; }
void *memcpy(void *d, const void *s, unsigned n) { BYTE *p = d; const BYTE *q = s; while (n--) *p++ = *q++; return d; }

static WCHAR *walloc(DWORD n) { return (WCHAR *)HeapAlloc(GetProcessHeap(), 8 /* ZERO */, (ULONG_PTR)n * 2); }
static DWORD wlen(LPCWSTR s) { DWORD n = 0; while (s[n]) n++; return n; }
static void wcat(WCHAR *d, LPCWSTR s) { d += wlen(d); while (*s) *d++ = *s++; *d = 0; }
static void wcpy(WCHAR *d, LPCWSTR s) { d[0] = 0; wcat(d, s); }
static void wnum(WCHAR *d, DWORD x) { WCHAR t[12]; int n = 0; do { t[n++] = (WCHAR)('0' + x % 10); x /= 10; } while (x); while (n) *d++ = t[--n]; *d = 0; }

static void fail(LPCWSTR msg) { MessageBoxW(NULL, msg, TITLE, 0x10 /* MB_ICONERROR */); ExitProcess(1); }

/* 1 όταν το αρχείο υπάρχει ήδη με ακριβώς το ίδιο περιεχόμενο */
static int same_file(LPCWSTR path, const BYTE *data, DWORD size) {
    DWORD hi = 0, got = 0, i;
    BYTE *buf; int same = 0;
    HANDLE h = CreateFileW(path, 0x80000000 /* GENERIC_READ */, 7, NULL, 3 /* OPEN_EXISTING */, 0x80, NULL);
    if (h == INVALID_HANDLE_VALUE) return 0;
    if (GetFileSize(h, &hi) == size && hi == 0) {
        buf = (BYTE *)HeapAlloc(GetProcessHeap(), 0, size + 1);
        if (buf && ReadFile(h, buf, size, &got, NULL) && got == size) {
            same = 1;
            for (i = 0; i < size; i++) if (buf[i] != data[i]) { same = 0; break; }
        }
        if (buf) HeapFree(GetProcessHeap(), 0, buf);
    }
    CloseHandle(h);
    return same;
}

/* Γράφει πρώτα σε προσωρινό αρχείο και μετά αντικαθιστά (ασφαλές αν ανοίξουν δύο μαζί) */
static int put_resource(HMODULE self, int id, LPCWSTR path) {
    HRSRC r = FindResourceW(self, (LPCWSTR)(ULONG_PTR)id, (LPCWSTR)10 /* RT_RCDATA */);
    const BYTE *data; DWORD size, w = 0;
    WCHAR *tmp; HANDLE h;
    if (!r) return 0;
    data = (const BYTE *)LockResource(LoadResource(self, r));
    size = SizeofResource(self, r);
    if (!data || !size) return 0;
    if (same_file(path, data, size)) return 1;
    tmp = walloc(BIG);
    wcpy(tmp, path); wcat(tmp, L"."); wnum(tmp + wlen(tmp), GetCurrentProcessId()); wcat(tmp, L".tmp");
    h = CreateFileW(tmp, 0x40000000 /* GENERIC_WRITE */, 0, NULL, 2 /* CREATE_ALWAYS */, 0x80, NULL);
    if (h == INVALID_HANDLE_VALUE) return 0;
    if (!WriteFile(h, data, size, &w, NULL) || w != size) { CloseHandle(h); DeleteFileW(tmp); return 0; }
    CloseHandle(h);
    if (!MoveFileExW(tmp, path, 1 | 2 /* REPLACE_EXISTING | COPY_ALLOWED */)) {
        DeleteFileW(tmp);
        return GetFileAttributesW(path) != 0xFFFFFFFF; /* κρατάμε το υπάρχον */
    }
    return 1;
}

void __stdcall start(void) {
    HMODULE self = GetModuleHandleW(NULL);
    WCHAR *exe = walloc(BIG), *home = walloc(BIG), *bin = walloc(BIG), *ps1 = walloc(BIG), *html = walloc(BIG);
    WCHAR *cmd = walloc(BIG), *ps = walloc(BIG), *sysroot = walloc(1024);
    LPWSTR args;
    DWORD n, flags;
    BOOL wow = 0;
    STARTUPINFOW si; PROCESS_INFORMATION pi;

    n = GetModuleFileNameW(NULL, exe, BIG);
    if (!n || n >= BIG) fail(L"Δεν βρέθηκε η διαδρομή του προγράμματος.");

    n = GetEnvironmentVariableW(L"LOCALAPPDATA", home, BIG - 64);
    if (!n || n >= BIG - 64) {
        n = GetEnvironmentVariableW(L"USERPROFILE", home, BIG - 64);
        if (!n || n >= BIG - 64) fail(L"Δεν βρέθηκε ο φάκελος του χρήστη (LOCALAPPDATA).");
        wcat(home, L"\\AppData\\Local");
    }
    wcat(home, L"\\ClassInspection");
    CreateDirectoryW(home, NULL);
    wcpy(bin, home); wcat(bin, L"\\bin");
    CreateDirectoryW(bin, NULL);
    if (GetFileAttributesW(bin) == 0xFFFFFFFF) fail(L"Δεν ήταν δυνατή η δημιουργία του φακέλου %LOCALAPPDATA%\\ClassInspection.");

    wcpy(ps1, bin); wcat(ps1, L"\\ClassInspection-Launcher.ps1");
    wcpy(html, bin); wcat(html, L"\\builtin.html");
    if (!put_resource(self, 101, ps1)) fail(L"Αποτυχία εγγραφής του ClassInspection-Launcher.ps1.\nΤο μπλοκάρει ίσως το antivirus;");
    put_resource(self, 102, html); /* αν αποτύχει, η εφαρμογή ανοίγει με ό,τι υπάρχει ήδη */

    /* παράμετροι μετά το όνομα του exe (π.χ. -setup) */
    args = GetCommandLineW();
    if (*args == '"') { args++; while (*args && *args != '"') args++; if (*args) args++; }
    else { while (*args && *args != ' ' && *args != '\t') args++; }
    while (*args == ' ' || *args == '\t') args++;

    SetEnvironmentVariableW(L"CI_EXE", exe);
    SetEnvironmentVariableW(L"CI_HOME", home);
    SetEnvironmentVariableW(L"CI_PS1", ps1);
    SetEnvironmentVariableW(L"CI_BUILTIN", html);
    SetEnvironmentVariableW(L"CI_ARGS", args);

    n = GetEnvironmentVariableW(L"SystemRoot", sysroot, 1024);
    if (!n || n >= 1024) wcpy(sysroot, L"C:\\Windows");
    IsWow64Process(GetCurrentProcess(), &wow);
    wcpy(ps, sysroot);
    wcat(ps, wow ? L"\\Sysnative\\WindowsPowerShell\\v1.0\\powershell.exe" : L"\\System32\\WindowsPowerShell\\v1.0\\powershell.exe");
    if (GetFileAttributesW(ps) == 0xFFFFFFFF) fail(L"Δεν βρέθηκε το Windows PowerShell (powershell.exe).");

    wcpy(cmd, L"\""); wcat(cmd, ps);
    wcat(cmd, L"\" -NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File \"");
    wcat(cmd, ps1); wcat(cmd, L"\"");

    memset(&si, 0, sizeof si); si.cb = sizeof si;
    flags = 0x08000000 /* CREATE_NO_WINDOW */ | 0x00000400 /* CREATE_UNICODE_ENVIRONMENT */;
    if (!CreateProcessW(ps, cmd, NULL, NULL, 0, flags, NULL, home, &si, &pi))
        fail(L"Δεν ήταν δυνατή η εκκίνηση του Windows PowerShell.");
    CloseHandle(pi.hThread); CloseHandle(pi.hProcess);
    ExitProcess(0);
}
