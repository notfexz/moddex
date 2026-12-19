declare const Il2Cpp: any;
declare const console: any;
declare const System: any;
declare const XRNode: any;
declare const Random: any;
declare const UnityEngine: any;
const clientVersion = "1.0.0";

// Runtime log file so startup and feature errors can be read on the device.
const moddexConsoleLog = console.log.bind(console);
const moddexConsoleError = console.error.bind(console);
let moddexLogInstalled = false;
function moddexAppendLog(text: string) {
  try {
    if (typeof Java === "undefined") return;
    const File = Java.use("java.io.File");
    const FileOutputStream = Java.use("java.io.FileOutputStream");
    const JString = Java.use("java.lang.String");
    for (const dir of ["/storage/emulated/0/Download", "/sdcard/Download"]) {
      try {
        const d = File.$new(dir);
        if (!d.exists()) continue;
        const f = File.$new(dir + "/ModdexTactical.log");
        const out = FileOutputStream.$new(f, true);
        out.write(JString.$new(text + "\n").getBytes("UTF-8"));
        out.flush();
        out.close();
        return;
      } catch (_) { }
    }
  } catch (_) { }
}
function moddexInstallFileLog() {
  if (moddexLogInstalled) return;
  moddexLogInstalled = true;
  try {
    console.log = function () {
      const args = Array.prototype.slice.call(arguments);
      try { moddexAppendLog(args.map(function (a: any) { try { return String(a); } catch (_) { return "?"; } }).join(" ")); } catch (_) { }
      moddexConsoleLog.apply(null, args);
    };
    console.error = function () {
      const args = Array.prototype.slice.call(arguments);
      try { moddexAppendLog("ERROR " + args.map(function (a: any) { try { return String(a); } catch (_) { return "?"; } }).join(" ")); } catch (_) { }
      moddexConsoleError.apply(null, args);
    };
  } catch (_) { }
}
moddexInstallFileLog();

let rigidbody = null

let thingforfling = null

let hue = 0;

let lastRunTime = 0;
const strobecooldown = 500;
const rgbcooldown = 300;
const destroycooldown = 250;

let invisible = false

let buttonClickDelay = 0.0;
let menu = null;
let reference = null;
let referenceCollider = null;

let leftPrimary = false;
let leftSecondary = false;

let rightPrimary = false;
let rightSecondary = false;

let leftGrab = false;
let rightGrab = false;

let leftTrigger = false;
let rightTrigger = false;

let deltaTime = 0.0;
let time = 0.0;

let previousGhostKey = false;
let previousInvisKey = false;
let previousNoclipKey = false;
let perviousTeleportKey = false;
let previousMenuButton = false;
let menuOpenByButton = false;

let closePosition = null;
let tagGunDelay = 0.0;

let leftPlatform = null;
let rightPlatform = null;

let lvT = null;
let rvT = null;

let bgColor: [number, number, number, number] = [0.012, 0.09, 0.03, 1.0];
let bgColor2: [number, number, number, number] = [0.012, 0.09, 0.03, 1.0];
let textColor: [number, number, number, number] = [1.0, 1.0, 1.0, 1.0];
let buttonTextColor: [number, number, number, number] = [1.0, 1.0, 1.0, 1.0];
let buttonColor: [number, number, number, number] = [0.6, 0.02, 0.035, 1.0];
let buttonPressedColor: [number, number, number, number] = [1.0, 0.09, 0.11, 1.0];
let menuName: string = "<b>Moddex Tactical Tag CLI</b>";
let themeIndex = 0;
class XRInputHandler {
  private InputDevices: any = null;
  private tryGetFeatureValue: any = null;
  private ovrGet: any = null;
  private ovrGet2: any = null;
  private legacyKeyGet: any = null;
  private backend: string = "none";
  private buttonStates: Map<string, boolean> = new Map();

  constructor() {
    let images: any[] = [];
    try {
      for (const asm of Il2Cpp.domain.assemblies) {
        try { const img = asm.image; if (img) images.push(img); } catch (_) { }
      }
    } catch (_) { }

    // 1) UnityEngine.XR.InputDevices (most Unity XR builds).
    try {
      for (const name of ["UnityEngine.XR.InputDevices", "UnityEngine.XR.InputDevice"]) {
        if (this.InputDevices) break;
        for (const img of images) {
          try {
            const c = img.class(name);
            if (c) { this.InputDevices = c; break; }
          } catch (_) { }
        }
      }
      if (this.InputDevices) {
        try { this.tryGetFeatureValue = this.InputDevices.method("TryGetFeatureValue_bool", 3); } catch (_) { }
        if (!this.tryGetFeatureValue) { try { this.tryGetFeatureValue = this.InputDevices.method("TryGetFeatureValue_bool"); } catch (_) { } }
        if (this.tryGetFeatureValue) this.backend = "XR.InputDevices";
      }
    } catch (_) { }

    // 2) OVRInput (Meta Quest builds).
    if (this.backend === "none") {
      try {
        let ovr: any = null;
        for (const img of images) {
          try { const c = img.class("OVRInput"); if (c) { ovr = c; break; } } catch (_) { }
        }
        if (ovr) {
          try { this.ovrGet = ovr.method("Get", 1); } catch (_) { }
          try { this.ovrGet2 = ovr.method("Get", 2); } catch (_) { }
          if (this.ovrGet || this.ovrGet2) this.backend = "OVRInput";
        }
      } catch (_) { }
    }

    // 3) Legacy UnityEngine.Input as a last resort.
    if (this.backend === "none") {
      try {
        let input: any = null;
        for (const img of images) {
          try { const c = img.class("UnityEngine.Input"); if (c) { input = c; break; } } catch (_) { }
        }
        if (input) {
          try { this.legacyKeyGet = input.method("GetKey", 1); } catch (_) { }
          if (this.legacyKeyGet) this.backend = "Input.GetKey";
        }
      } catch (_) { }
    }

    console.log("[Moddex] Input backend: " + this.backend);
  }

  update() {
    this.updateControllerStates(1); // left controller
    this.updateControllerStates(2); // right controller
  }

  private updateControllerStates(controllerId: number) {
    const features = [
      "PrimaryButton",
      "SecondaryButton",
      "GripButton",
      "TriggerButton",
      "MenuButton"
    ];

    features.forEach(feature => {
      const key = `${controllerId}_${feature}`;
      this.buttonStates.set(key, this.getButtonState(controllerId, feature));
    });
  }

  private getButtonState(deviceId: number, featureName: string): boolean {
    if (this.tryGetFeatureValue) {
      try {
        const valuePtr = Il2Cpp.alloc(1);
        const feature = Il2Cpp.string(featureName);
        const success = this.tryGetFeatureValue.invoke(uint64(deviceId), feature, valuePtr);
        if (success) return valuePtr.readU8() !== 0;
      } catch (_) { }
    }
    if (this.ovrGet || this.ovrGet2) {
      try {
        const masks: { [key: string]: number } = {
          "1_PrimaryButton": 0x1, "1_SecondaryButton": 0x2, "1_GripButton": 0x4, "1_TriggerButton": 0x10,
          "2_PrimaryButton": 0x1, "2_SecondaryButton": 0x2, "2_GripButton": 0x8, "2_TriggerButton": 0x20,
          "1_MenuButton": 0x100000, "2_MenuButton": 0x100000
        };
        const mask = masks[deviceId + "_" + featureName];
        if (mask === undefined) return false;
        if (this.ovrGet2) {
          try { return !!this.ovrGet2.invoke(mask, deviceId); } catch (_) { }
        }
        if (this.ovrGet) {
          try { return !!this.ovrGet.invoke(mask); } catch (_) { }
        }
      } catch (_) { }
    }
    if (this.legacyKeyGet) {
      try {
        const keys: { [key: string]: number } = {
          "1_PrimaryButton": 120, "1_SecondaryButton": 121, "2_PrimaryButton": 97, "2_SecondaryButton": 98,
          "1_GripButton": 344, "2_GripButton": 345, "1_TriggerButton": 346, "2_TriggerButton": 347
        };
        const code = keys[deviceId + "_" + featureName];
        if (code === undefined) return false;
        return !!this.legacyKeyGet.invoke(code);
      } catch (_) { }
    }
    return false;
  }

  isButtonPressed(controllerId: number, feature: string): boolean {
    return this.buttonStates.get(`${controllerId}_${feature}`) || false;
  }

  // Renamed getters
  get leftControllerPrimaryButton(): boolean { return this.isButtonPressed(1, "PrimaryButton"); }
  get leftControllerSecondaryButton(): boolean { return this.isButtonPressed(1, "SecondaryButton"); }
  get rightControllerPrimaryButton(): boolean { return this.isButtonPressed(2, "PrimaryButton"); }
  get rightControllerSecondaryButton(): boolean { return this.isButtonPressed(2, "SecondaryButton"); }
  get leftGrab(): boolean { return this.isButtonPressed(1, "GripButton"); }
  get rightGrab(): boolean { return this.isButtonPressed(2, "GripButton"); }
  get leftControllerTriggerButton(): boolean { return this.isButtonPressed(1, "TriggerButton"); }
  get rightControllerTriggerButton(): boolean { return this.isButtonPressed(2, "TriggerButton"); }
  get controllerMenuButton(): boolean {
    return this.isButtonPressed(1, "MenuButton") || this.isButtonPressed(2, "MenuButton");
  }
}

//#region Moddex stealth (injection detection bypass)
// This runs before the menu loads. It hides Frida and Moddex traces from
// memory-map scans, thread-name scans, local port/file scans, and app scans.
declare const Java: any;

let moddexStealthInstalled = false;
let moddexStealthBusy = false;
let moddexStealthThreadIndex = 0;
const moddexStealthHooked: { [key: string]: boolean } = {};
const moddexStealthCallbacks: any[] = [];
const moddexStealthPaths: { [key: string]: any } = {};
function moddexStealthPath(text: string): any {
  let p = moddexStealthPaths[text];
  if (!p) {
    p = Memory.allocUtf8String(text);
    moddexStealthPaths[text] = p;
  }
  return p;
}
const moddexStealthThreadNames = ["Job.Worker 0", "Job.Worker 1", "Job.Worker 2", "UnityWorker"];
const moddexStealthPathRe = /(frida|moddex|linjector|gum-js|re\.frida|lsposed|zygisk|xposed|riru|magisk|syshelper|\.sysd)/i;
const moddexStealthEntryRe = /(frida|moddex|linjector|gum-js|re\.frida|lsposed|zygisk|xposed|riru|magisk|syshelper|\.sysd)/i;
const moddexStealthRootRe = /(^|\/)(su|magisk|magiskinit|magiskhide|magiskpolicy|magiskboot|resetprop|superuser|supersu|busybox|frida-server|frida-inject)(\/|$)/i;

function moddexIsHiddenPath(path: string): boolean {
  if (!path) return false;
  const lower = path.toLowerCase();
  if (moddexStealthPathRe.test(lower) || moddexStealthRootRe.test(lower)) return true;
  if (lower.indexOf("/data/adb") === 0) return true;
  if (/(^|\/)(\.magisk|magisk|sbin\/\.magisk)(\/|$)/.test(lower)) return true;
  return false;
}

function moddexIsHiddenCommand(command: string): boolean {
  if (!command) return false;
  const lower = command.toLowerCase();
  if (moddexIsHiddenPath(lower)) return true;
  if (/(^|[\s;&|()'"\/])(su|magisk|magiskinit|magiskhide|magiskpolicy|magiskboot|resetprop|superuser|supersu|busybox|frida-server|frida-inject)([\s;&|()'";]|$)/.test(lower)) return true;
  return false;
}

function moddexIsHiddenEntry(name: string): boolean {
  if (!name) return false;
  if (moddexStealthEntryRe.test(name)) return true;
  const lower = name.toLowerCase();
  return ["su", "magisk", "magiskinit", "magiskhide", "magiskpolicy", "magiskboot", "resetprop", "superuser", "supersu", "busybox", "frida-server", "frida-inject"].indexOf(lower) !== -1;
}

function moddexIsSanitizeTarget(path: string): boolean {
  const lower = path.toLowerCase();
  const pid = String(Process.id);
  if (lower.indexOf("/proc/") === 0) {
    if (/\/(maps|smaps|smaps_rollup)$/.test(lower)) {
      const m = lower.match(/^\/proc\/(\d+)/);
      if (!m || m[1] === pid) return true;
    }
    if (/^\/proc\/(self|thread-self|\d+)\/status$/.test(lower)) {
      const m = lower.match(/^\/proc\/(\d+)/);
      return !m || m[1] === pid;
    }
    if (/^\/proc\/(self|thread-self|\d+)\/(mounts|mountinfo)$/.test(lower)) {
      const m = lower.match(/^\/proc\/(\d+)/);
      return !m || m[1] === pid;
    }
    if (/^\/proc\/(self|thread-self|\d+)\/environ$/.test(lower)) {
      const m = lower.match(/^\/proc\/(\d+)/);
      return !m || m[1] === pid;
    }
    if (/^\/proc\/net\/(tcp|tcp6|udp|udp6|unix)$/.test(lower)) return true;
  }
  if (/\/(system|vendor|product|odm)\/build\.prop$/.test(lower)) return true;
  return false;
}

function moddexSanitizeContent(path: string, content: string): string {
  const lower = path.toLowerCase();
  if (/\/(maps|smaps|smaps_rollup)$/.test(lower)) {
    return content.split("\n").filter(function (line) {
      if (!line) return true;
      const l = line.toLowerCase();
      if (l.indexOf("frida") !== -1 || l.indexOf("gum") !== -1 || l.indexOf("moddex") !== -1 || l.indexOf("syshelper") !== -1) return false;
      if (l.indexOf("linjector") !== -1 || l.indexOf("re.frida") !== -1 || l.indexOf("magisk") !== -1 || l.indexOf("lsposed") !== -1 || l.indexOf("zygisk") !== -1 || l.indexOf("xposed") !== -1 || l.indexOf("riru") !== -1) return false;
      if (l.indexOf("/data/local/tmp/") !== -1) return false;
      return true;
    }).join("\n");
  }
  if (/\/status$/.test(lower)) {
    return content.split("\n").map(function (line) {
      return /^TracerPid\s*:/.test(line) ? "TracerPid:\t0" : line;
    }).join("\n");
  }
  if (/^\/proc\/net\//.test(lower)) {
    return content.split("\n").filter(function (line) {
      const l = line.toLowerCase();
      if (l.indexOf("frida") !== -1 || l.indexOf("moddex") !== -1 || l.indexOf("syshelper") !== -1 || l.indexOf("re.frida") !== -1) return false;
      if (l.indexOf("69a2") !== -1 || l.indexOf("69a1") !== -1) return false;
      return true;
    }).join("\n");
  }
  if (/\/(mounts|mountinfo)$/.test(lower)) {
    return content.split("\n").filter(function (line) {
      const l = line.toLowerCase();
      if (l.indexOf("magisk") !== -1 || l.indexOf("frida") !== -1 || l.indexOf("moddex") !== -1 || l.indexOf("syshelper") !== -1) return false;
      if (l.indexOf("lsposed") !== -1 || l.indexOf("zygisk") !== -1 || l.indexOf("xposed") !== -1 || l.indexOf("riru") !== -1) return false;
      return true;
    }).join("\n");
  }
  if (/\/environ$/.test(lower)) {
    return content.split("\0").filter(function (part) {
      const l = part.toLowerCase();
      return l.indexOf("frida") === -1 && l.indexOf("gum") === -1 && l.indexOf("moddex") === -1 && l.indexOf("syshelper") === -1;
    }).join("\0");
  }
  if (/build\.prop$/.test(lower)) {
    return content.split("\n").map(function (line) {
      let l = line;
      l = l.replace(/ro\.debuggable=1/g, "ro.debuggable=0");
      l = l.replace(/ro\.secure=0/g, "ro.secure=1");
      l = l.replace(/ro\.build\.tags=[^\r\n]*test-keys/g, "ro.build.tags=release-keys");
      l = l.replace(/ro\.build\.type=[^\r\n]*/g, "ro.build.type=user");
      return l;
    }).join("\n");
  }
  return content;
}

function moddexInstallStealth() {
  if (moddexStealthInstalled) return;
  moddexStealthInstalled = true;
  try {
    const libc = Process.findModuleByName("libc.so");
    if (!libc) return;
    const findExport = function (name: string): any {
      try { return libc.findExportByName(name); } catch (_) { return null; }
    };
    const openPtr = findExport("open");
    const readPtr = findExport("read");
    const writePtr = findExport("write");
    const closePtr = findExport("close");
    const lseekPtr = findExport("lseek");
    if (!openPtr || !readPtr || !writePtr || !closePtr) return;
    const realOpen = new NativeFunction(openPtr, "int", ["pointer", "int", "int"]);
    const realRead = new NativeFunction(readPtr, "int", ["int", "pointer", "int"]);
    const realWrite = new NativeFunction(writePtr, "int", ["int", "pointer", "int"]);
    const realClose = new NativeFunction(closePtr, "int", ["int"]);
    const realLseek = lseekPtr ? new NativeFunction(lseekPtr, "long", ["int", "long", "int"]) : null;
    let memfdCreate: any = null;
    const memfdPtr = findExport("memfd_create");
    if (memfdPtr) {
      memfdCreate = new NativeFunction(memfdPtr, "int", ["pointer", "int"]);
    } else {
      const syscallPtr = findExport("syscall");
      if (syscallPtr) {
        const realSyscall = new NativeFunction(syscallPtr, "long", ["long", "pointer", "int"]);
        memfdCreate = function (namePtr: any, flags: number) {
          return realSyscall(279, namePtr, flags).toInt32();
        };
      }
    }

    function readRealText(path: string): string {
      const pathPtr = Memory.allocUtf8String(path);
      const fd = realOpen(pathPtr, 0, 0);
      if (fd < 0) return "";
      let out = "";
      const chunk = Memory.alloc(65536);
      for (let loop = 0; loop < 64; loop++) {
        const n = realRead(fd, chunk, 65536);
        if (n <= 0) break;
        const raw = chunk.readByteArray(n) as ArrayBuffer;
        if (!raw) break;
        const bytes = new Uint8Array(raw);
        for (let i = 0; i < n; i += 4096) {
          const end = Math.min(i + 4096, n);
          out += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes.subarray(i, end)) as any);
        }
      }
      realClose(fd);
      return out;
    }

    function createMemfd(data: string): number {
      if (!memfdCreate) return -1;
      const fd = memfdCreate(moddexStealthPath("jit-cache"), 0);
      if (fd < 0) return -1;
      const bytes = new Uint8Array(data.length);
      for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i) & 0xff;
      if (bytes.length > 0) {
        const buf = Memory.alloc(bytes.length);
        buf.writeByteArray(bytes.buffer);
        let written = 0;
        while (written < bytes.length) {
          const n = realWrite(fd, buf.add(written), bytes.length - written);
          if (n <= 0) break;
          written += n;
        }
      }
      if (realLseek) realLseek(fd, 0, 0);
      return fd;
    }

    function buildSanitized(path: string): number {
      const content = readRealText(path);
      if (content === null) return -1;
      return createMemfd(moddexSanitizeContent(path, content));
    }

    function hookOpenFamily(name: string, pathIndex: number) {
      const addr = findExport(name);
      if (!addr || moddexStealthHooked[name]) return;
      moddexStealthHooked[name] = true;
      Interceptor.attach(addr, {
        onEnter(args) {
          if (moddexStealthBusy) return;
          try {
            const p = args[pathIndex];
            if (p.isNull()) return;
            const path = p.readUtf8String();
            if (!path) return;
            moddexStealthBusy = true;
            try {
              if (moddexIsHiddenPath(path)) {
                args[pathIndex] = moddexStealthPath("/proc/self/nonexistent_hidden_file");
                return;
              }
              if (moddexIsSanitizeTarget(path)) {
                const fd = buildSanitized(path);
                if (fd >= 0) {
                  this.memfd = fd;
                  args[pathIndex] = moddexStealthPath("/proc/self/fd/" + fd);
                }
              }
            } finally {
              moddexStealthBusy = false;
            }
          } catch (_) { moddexStealthBusy = false; }
        },
        onLeave(retval) {
          if (this.memfd !== undefined && this.memfd >= 0) {
            try { realClose(this.memfd); } catch (_) { }
            this.memfd = -1;
          }
        }
      });
    }

    function hookPathFamily(name: string, pathIndex: number) {
      const addr = findExport(name);
      if (!addr || moddexStealthHooked[name]) return;
      moddexStealthHooked[name] = true;
      Interceptor.attach(addr, {
        onEnter(args) {
          if (moddexStealthBusy) return;
          try {
            const p = args[pathIndex];
            if (p.isNull()) return;
            const path = p.readUtf8String();
            if (path && moddexIsHiddenPath(path)) {
              args[pathIndex] = moddexStealthPath("/proc/self/nonexistent_hidden_file");
            }
          } catch (_) { }
        }
      });
    }

    hookOpenFamily("open", 0);
    hookOpenFamily("open64", 0);
    hookOpenFamily("openat", 1);
    hookOpenFamily("openat64", 1);
    hookOpenFamily("fopen", 0);
    hookOpenFamily("fopen64", 0);

    const pathHooks: [string, number][] = [
      ["access", 0], ["faccessat", 1], ["stat", 0], ["lstat", 0], ["stat64", 0], ["lstat64", 0], ["fstatat", 1], ["fstatat64", 1]
    ];
    for (const item of pathHooks) hookPathFamily(item[0], item[1]);

    function hookCommandFamily(name: string) {
      const addr = findExport(name);
      if (!addr || moddexStealthHooked[name]) return;
      moddexStealthHooked[name] = true;
      Interceptor.attach(addr, {
        onEnter(args) {
          if (moddexStealthBusy) return;
          try {
            const p = args[0];
            if (p.isNull()) return;
            const command = p.readUtf8String();
            if (command && moddexIsHiddenCommand(command)) {
              args[0] = moddexStealthPath("false");
            }
          } catch (_) { }
        }
      });
    }
    hookCommandFamily("system");
    hookCommandFamily("popen");

    function hookExecFamily(name: string, pathIndex: number) {
      const addr = findExport(name);
      if (!addr || moddexStealthHooked[name]) return;
      moddexStealthHooked[name] = true;
      Interceptor.attach(addr, {
        onEnter(args) {
          if (moddexStealthBusy) return;
          try {
            const p = args[pathIndex];
            if (p.isNull()) return;
            const path = p.readUtf8String();
            if (path && moddexIsHiddenPath(path)) {
              args[pathIndex] = moddexStealthPath("/proc/self/nonexistent_hidden_file");
            }
          } catch (_) { }
        }
      });
    }
    hookExecFamily("execve", 0);
    hookExecFamily("execv", 0);
    hookExecFamily("execvp", 0);
    hookExecFamily("posix_spawn", 1);

    function hookSystemProperty() {
      const addr = findExport("__system_property_get");
      if (!addr || moddexStealthHooked["__system_property_get"]) return;
      moddexStealthHooked["__system_property_get"] = true;
      const spoof: { [key: string]: string } = {
        "ro.debuggable": "0",
        "ro.secure": "1",
        "ro.build.tags": "release-keys",
        "ro.build.type": "user",
        "service.adb.root": "0",
        "init.svc.adb": "stopped",
        "ro.boot.verifiedbootstate": "green",
        "ro.boot.flash.locked": "1",
        "ro.boot.vbmeta.device_state": "locked",
        "sys.oem_unlock_allowed": "0"
      };
      Interceptor.attach(addr, {
        onEnter(args) {
          this.spoofValue = undefined;
          try {
            const name = args[0].isNull() ? "" : args[0].readUtf8String();
            if (Object.prototype.hasOwnProperty.call(spoof, name)) {
              this.spoofValue = spoof[name];
              this.valuePtr = args[1];
            }
          } catch (_) { }
        },
        onLeave(retval) {
          if (this.spoofValue !== undefined && this.valuePtr && !this.valuePtr.isNull()) {
            try {
              this.valuePtr.writeUtf8String(this.spoofValue);
              retval.replace(ptr(this.spoofValue.length));
            } catch (_) { }
          }
        }
      });
    }
    hookSystemProperty();

    function hookReaddir(name: string) {
      const addr = findExport(name);
      if (!addr || moddexStealthHooked[name]) return;
      moddexStealthHooked[name] = true;
      const realReaddir = new NativeFunction(addr, "pointer", ["pointer"]);
      const nameOffset = Process.pointerSize === 8 ? 19 : 11;
      Interceptor.attach(addr, {
        onEnter(args) {
          this.dirp = args[0];
        },
        onLeave(retval) {
          if (moddexStealthBusy) return;
          try {
            let cur = retval;
            let skipped = 0;
            while (!cur.isNull() && skipped < 128) {
              const namePtr = cur.add(nameOffset).readPointer();
              const entryName = namePtr.isNull() ? "" : namePtr.readUtf8String();
              if (!entryName || !moddexIsHiddenEntry(entryName)) break;
              moddexStealthBusy = true;
              try { cur = realReaddir(this.dirp); } finally { moddexStealthBusy = false; }
              skipped++;
            }
            if (skipped > 0) retval.replace(cur);
          } catch (_) { }
        }
      });
    }
    hookReaddir("readdir");
    hookReaddir("readdir64");

    function hookDlIterate() {
      const addr = findExport("dl_iterate_phdr");
      if (!addr || moddexStealthHooked["dl_iterate_phdr"]) return;
      moddexStealthHooked["dl_iterate_phdr"] = true;
      const wrappers: { [key: string]: any } = {};
      Interceptor.attach(addr, {
        onEnter(args) {
          if (moddexStealthBusy) return;
          try {
            const cb = args[0];
            const key = cb.toString();
            let wrapper = wrappers[key];
            if (!wrapper) {
              const origCb = new NativeFunction(cb, "int", ["pointer", "pointer", "pointer"]);
              wrapper = new NativeCallback(function (info: any, size: any, data: any) {
                try {
                  const namePtr = info.add(Process.pointerSize).readPointer();
                  if (!namePtr.isNull()) {
                    const moduleName = namePtr.readUtf8String();
                    if (moduleName && moddexIsHiddenPath(moduleName)) return 0;
                  }
                } catch (_) { }
                return origCb(info, size, data);
              }, "int", ["pointer", "pointer", "pointer"]);
              wrappers[key] = wrapper;
              moddexStealthCallbacks.push(wrapper);
            }
            args[0] = wrapper;
          } catch (_) { }
        }
      });
    }
    hookDlIterate();

    function renameThreads() {
      try {
        const threads = Process.enumerateThreads();
        for (const th of threads) {
          moddexStealthBusy = true;
          let name = "";
          try { name = readRealText("/proc/self/task/" + th.id + "/comm").replace(/[\r\n]/g, ""); } catch (_) { }
          moddexStealthBusy = false;
          if (!name) continue;
          if (/gum|frida|linjector|gmain|gdbus/i.test(name)) {
            const newName = moddexStealthThreadNames[moddexStealthThreadIndex++ % moddexStealthThreadNames.length];
            moddexStealthBusy = true;
            try {
              const commPathPtr = Memory.allocUtf8String("/proc/self/task/" + th.id + "/comm");
              const fd = realOpen(commPathPtr, 1, 0);
              if (fd >= 0) {
                const buf = Memory.allocUtf8String(newName);
                realWrite(fd, buf, newName.length);
                realClose(fd);
              }
            } catch (_) { }
            moddexStealthBusy = false;
          }
        }
      } catch (_) { }
    }
    renameThreads();
    const timer = (globalThis as any).setInterval;
    if (typeof timer === "function") timer(renameThreads, 750);
    console.log("[Moddex] Stealth hooks installed");
  } catch (e) {
    console.log("[Moddex] Stealth native hooks failed: " + e);
  }
  moddexInstallJavaStealth();
}

function moddexIsHiddenPackage(name: string): boolean {
  if (!name) return false;
  const lower = ("" + name).toLowerCase();
  return lower.indexOf("moddex") !== -1 || lower.indexOf("frida") !== -1;
}

function moddexInstallJavaStealth() {
  try {
    if (typeof Java === "undefined" || !Java.available) return;
    Java.perform(function () {
      try {
        const ArrayList = Java.use("java.util.ArrayList");
        const fieldText = function (obj: any, fieldName: string): string {
          try {
            const f = obj[fieldName];
            if (f === null || f === undefined) return "";
            if (typeof f === "object" && "value" in f) return "" + f.value;
            return "" + f;
          } catch (_) { return ""; }
        };
        const filterList = function (list: any, fields: string[]): any {
          if (!list) return list;
          try {
            const out = ArrayList.$new();
            const size = list.size();
            for (let i = 0; i < size; i++) {
              const item = list.get(i);
              let bad = false;
              for (const field of fields) {
                if (moddexIsHiddenPackage(fieldText(item, field))) { bad = true; break; }
              }
              if (!bad) out.add(item);
            }
            return out;
          } catch (_) { return list; }
        };
        const PM = Java.use("android.app.ApplicationPackageManager");
        try {
          PM.getInstalledPackages.overload("int").implementation = function (flags: any) {
            return filterList(this.getInstalledPackages(flags), ["packageName"]);
          };
        } catch (_) { }
        try {
          PM.getInstalledApplications.overload("int").implementation = function (flags: any) {
            return filterList(this.getInstalledApplications(flags), ["packageName"]);
          };
        } catch (_) { }
        try {
          PM.getInstalledPackagesAsUser.overload("int", "int").implementation = function (flags: any, userId: any) {
            return filterList(this.getInstalledPackagesAsUser(flags, userId), ["packageName"]);
          };
        } catch (_) { }
        const NFE = Java.use("android.content.pm.PackageManager$NameNotFoundException");
        try {
          PM.getPackageInfo.overload("java.lang.String", "int").implementation = function (pkg: any, flags: any) {
            if (moddexIsHiddenPackage(pkg)) throw NFE.$new("" + pkg);
            return this.getPackageInfo(pkg, flags);
          };
        } catch (_) { }
        try {
          PM.getApplicationInfo.overload("java.lang.String", "int").implementation = function (pkg: any, flags: any) {
            if (moddexIsHiddenPackage(pkg)) throw NFE.$new("" + pkg);
            return this.getApplicationInfo(pkg, flags);
          };
        } catch (_) { }
        try {
          PM.getPackagesForUid.overload("int").implementation = function (uid: any) {
            const result = this.getPackagesForUid(uid);
            if (!result) return result;
            const kept: any[] = [];
            for (let i = 0; i < result.length; i++) {
              if (!moddexIsHiddenPackage(result[i])) kept.push(result[i]);
            }
            return Java.array("java.lang.String", kept);
          };
        } catch (_) { }
        const AM = Java.use("android.app.ActivityManager");
        try {
          AM.getRunningAppProcesses.implementation = function () {
            return filterList(this.getRunningAppProcesses(), ["processName", "processName"]);
          };
        } catch (_) { }
        try {
          const FileClass = Java.use("java.io.File");
          FileClass.exists.implementation = function () {
            try {
              if (moddexIsHiddenPath("" + this.getAbsolutePath())) return false;
            } catch (_) { }
            return this.exists();
          };
          try {
            FileClass.listFiles.overload().implementation = function () {
              const arr = this.listFiles();
              if (!arr) return arr;
              const kept: any[] = [];
              for (let i = 0; i < arr.length; i++) {
                let path = "";
                try { path = "" + arr[i].getAbsolutePath(); } catch (_) { }
                if (!moddexIsHiddenPath(path)) kept.push(arr[i]);
              }
              return Java.array("java.io.File", kept);
            };
          } catch (_) { }
        } catch (_) { }
        console.log("[Moddex] Java package hiding installed");
      } catch (e) {
        console.log("[Moddex] Java stealth error: " + e);
      }
    });
  } catch (_) { }
}

moddexInstallStealth();
//#endregion

//#region Moddex Tactical Tag CLI
// This menu finds game classes at runtime, so it does not depend on one
// fixed set of class names from a single game build.
console.log("[Moddex] Agent starting (Tactical Tag)");
Il2Cpp.perform(() => {
  try {
  console.log("[Moddex] IL2CPP domain ready");
  const allImages: any[] = [];
  const allAssemblies: any[] = [];
  try {
    for (const asm of Il2Cpp.domain.assemblies) {
      allAssemblies.push(asm);
      try { const img = asm.image; if (img) allImages.push(img); } catch (_) { }
    }
  } catch (e) {
    console.log("[Moddex] Assembly scan failed: " + e);
  }

  function isAlive(obj: any): boolean {
    if (!obj) return false;
    try {
      if (typeof obj.isNull === "function" && obj.isNull()) return false;
    } catch (_) { }
    return true;
  }

  function findClassByName(name: string): any {
    for (const img of allImages) {
      try {
        const c = img.class(name);
        if (c) return c;
      } catch (_) { }
    }
    return null;
  }

  interface ClassEntry {
    klass: any;
    full: string;
    lower: string;
  }
  const gameClasses: ClassEntry[] = [];
  for (const asm of allAssemblies) {
    let asmName = "";
    try { asmName = String(asm.name || ""); } catch (_) { continue; }
    if (/^(mscorlib|System|Mono\.|UnityEngine|Unity\.|Photon|Newtonsoft|Il2Cpp|netstandard|Microsoft)/i.test(asmName)) continue;
    let img = null;
    try { img = asm.image; } catch (_) { continue; }
    if (!img) continue;
    let classes: any[] = [];
    try { classes = img.classes; } catch (_) { continue; }
    for (const klass of classes) {
      let ns = "";
      let nm = "";
      try {
        ns = klass.namespace ? String(klass.namespace) : "";
        nm = klass.name ? String(klass.name) : "";
      } catch (_) { continue; }
      const full = (ns ? ns + "." : "") + nm;
      if (!nm) continue;
      gameClasses.push({ klass, full, lower: full.toLowerCase() });
    }
  }
  console.log("[Moddex] Scanned game classes: " + gameClasses.length);

  function classFieldEntries(klass: any): any[] {
    try { return klass.fields || []; } catch (_) { return []; }
  }

  function classFieldNames(klass: any): string[] {
    const names: string[] = [];
    for (const f of classFieldEntries(klass)) {
      try {
        const n = String(f.name || "");
        if (n) names.push(n);
      } catch (_) { }
    }
    return names;
  }

  function classHasMethod(klass: any, name: string): boolean {
    try {
      const m = klass.method(name);
      return !!m;
    } catch (_) { return false; }
  }

  function paramCountOf(m: any): number {
    try { if (typeof m.parameterCount === "number") return m.parameterCount; } catch (_) { }
    try { if (m.parameters && typeof m.parameters.length === "number") return m.parameters.length; } catch (_) { }
    return 0;
  }

  function findGameClassByNames(names: string[]): any {
    for (const n of names) {
      const lower = n.toLowerCase();
      for (const e of gameClasses) {
        if (e.lower === lower || e.lower.endsWith("." + lower)) return e.klass;
      }
      const c = findClassByName(n);
      if (c) return c;
    }
    return null;
  }

  // Core Unity classes.
  const GameObject = findClassByName("UnityEngine.GameObject");
  const Object = findClassByName("UnityEngine.Object");
  const Component = findClassByName("UnityEngine.Component");
  const Vector3 = findClassByName("UnityEngine.Vector3");
  const Quaternion = findClassByName("UnityEngine.Quaternion");
  const Time = findClassByName("UnityEngine.Time");
  const Resources = findClassByName("UnityEngine.Resources");
  const Application = findClassByName("UnityEngine.Application");
  const Renderer = findClassByName("UnityEngine.Renderer");
  const Shader = findClassByName("UnityEngine.Shader");
  const RectTransform = findClassByName("UnityEngine.RectTransform");
  const Collider = findClassByName("UnityEngine.Collider");
  const BoxCollider = findClassByName("UnityEngine.BoxCollider");
  const Rigidbody = findClassByName("UnityEngine.Rigidbody");
  const Physics = findClassByName("UnityEngine.Physics");
  const Transform = findClassByName("UnityEngine.Transform");
  const Canvas = findClassByName("UnityEngine.Canvas");
  const CanvasScaler = findClassByName("UnityEngine.UI.CanvasScaler");
  const GraphicRaycaster = findClassByName("UnityEngine.UI.GraphicRaycaster");
  const Text = findClassByName("UnityEngine.UI.Text");
  const Font = findClassByName("UnityEngine.Font");
  const Camera = findClassByName("UnityEngine.Camera");
  const PlayerPrefs = findClassByName("UnityEngine.PlayerPrefs");

  let zeroVector: any = null;
  let oneVector: any = null;
  let identityQuaternion: any = null;
  try { zeroVector = Vector3.field("zeroVector").value; } catch (_) { }
  try { oneVector = Vector3.field("oneVector").value; } catch (_) { }
  try { identityQuaternion = Quaternion.field("identityQuaternion").value; } catch (_) { }

  let UberShader: any = null;
  for (const shaderName of ["Universal Render Pipeline/Lit", "Standard", "Sprites/Default"]) {
    try {
      const s = Shader.method("Find").invoke(Il2Cpp.string(shaderName));
      if (isAlive(s)) { UberShader = s; break; }
    } catch (_) { }
  }
  let TextShader: any = null;
  for (const shaderName of ["GUI/Text Shader", "Sprites/Default"]) {
    try {
      const s = Shader.method("Find").invoke(Il2Cpp.string(shaderName));
      if (isAlive(s)) { TextShader = s; break; }
    } catch (_) { }
  }

  let arial: any = null;
  try {
    arial = Resources
      .method("GetBuiltinResource", 1)
      .inflate(Font)
      .invoke(Il2Cpp.string("Arial.ttf"));
  } catch (e) {
    console.log("[Moddex] Font load failed: " + e);
  }

  // Photon (used by most gorilla tag fangames).
  let PhotonNetworkClass: any = findClassByName("Photon.Pun.PhotonNetwork");
  if (!PhotonNetworkClass) {
    for (const e of gameClasses) {
      if (/photonnetwork$/i.test(e.lower)) { PhotonNetworkClass = e.klass; break; }
    }
  }
  if (!PhotonNetworkClass) {
    for (const img of allImages) {
      try {
        const c = img.class("Photon.Pun.PhotonNetwork");
        if (c) { PhotonNetworkClass = c; break; }
      } catch (_) { }
    }
  }
  console.log("[Moddex] Photon network class: " + (PhotonNetworkClass ? "found" : "not found"));

  function photonMethod(name: string, argc: number, args: any[] = []): any {
    if (!PhotonNetworkClass) return null;
    try { return PhotonNetworkClass.method(name, argc).invoke(...args); } catch (_) { return null; }
  }
  function tryInvokePhoton(name: string, args: any[]): boolean {
    if (!PhotonNetworkClass) return false;
    try {
      PhotonNetworkClass.method(name, args.length).invoke(...args);
      return true;
    } catch (_) { return false; }
  }
  function sendAllOutgoing() {
    tryInvokePhoton("SendAllOutgoingCommands", []);
  }
  function photonPrefabInstantiate(prefabName: string, pos: any, rot: any): any {
    if (!PhotonNetworkClass) return null;
    try {
      return PhotonNetworkClass.method("Instantiate", 5).invoke(
        Il2Cpp.string(prefabName), pos, rot, 0, NULL
      );
    } catch (_) { return null; }
  }
  function photonDestroy(obj: any) {
    if (!isAlive(obj)) return;
    if (tryInvokePhoton("Destroy", [obj])) return;
    try { Object.method("Destroy", 1).invoke(obj); } catch (_) { }
  }

  // Find the local player class.
  function findPlayerClass(): any {
    const preferred = [
      "GorillaLocomotion.Player",
      "GorillaTagger",
      "GorillaLocomotion.GTPlayer",
      "GorillaLocomotion.PlayerTactical",
      "PlayerController",
      "VRRig",
      "GorillaTaggerController",
      "GorillaPlayer"
    ];
    for (const n of preferred) {
      const c = findGameClassByNames([n]);
      if (!c) continue;
      const fnames = classFieldNames(c).join(",");
      if (/hand|head|rig/i.test(fnames) || classHasMethod(c, "get_Instance") || classHasMethod(c, "LateUpdate")) return c;
    }
    let best: any = null;
    let bestScore = 0;
    for (const e of gameClasses) {
      if (!/player|tagger|gorilla|monke|rig/i.test(e.lower)) continue;
      const fields = classFieldNames(e.klass).join(",");
      let score = 0;
      if (/lefthand/i.test(fields)) score += 2;
      if (/righthand/i.test(fields)) score += 2;
      if (/head/i.test(fields)) score += 1;
      if (classHasMethod(e.klass, "get_Instance")) score += 2;
      if (classHasMethod(e.klass, "LateUpdate")) score += 1;
      if (score > bestScore) { bestScore = score; best = e.klass; }
    }
    return bestScore >= 3 ? best : null;
  }
  const GTPlayerClass = findPlayerClass();
  console.log("[Moddex] Player class: " + (GTPlayerClass ? "found" : "not found"));

  // Button trigger class (OnTriggerEnter hook).
  function findTriggerClass(): any {
    const names = [
      "VirtualKeyboardButton",
      "GorillaPlayerTrigger",
      "GorillaTrigger",
      "PlayerTrigger",
      "MenuButtonTrigger",
      "VRButton",
      "UIButton",
      "ButtonTrigger",
      "TriggerButton"
    ];
    const byName = findGameClassByNames(names);
    if (byName) return byName;
    for (const e of gameClasses) {
      if (!/button|trigger|menu|press/i.test(e.lower)) continue;
      try {
        const m = e.klass.method("OnTriggerEnter", 1);
        if (m) return e.klass;
      } catch (_) { }
      try {
        const m = e.klass.method("OnTriggerEnter");
        if (m) return e.klass;
      } catch (_) { }
    }
    return null;
  }
  const GorillaReportButton = findTriggerClass();
  console.log("[Moddex] Button trigger class: " + (GorillaReportButton ? "found" : "not found"));

  // Update hook class.
  function findUpdateClass(playerClass: any): any {
    if (playerClass && classHasMethod(playerClass, "LateUpdate")) return playerClass;
    for (const n of ["GorillaTagger", "GorillaLocomotion.Player", "Player"]) {
      const c = findGameClassByNames([n]);
      if (c && classHasMethod(c, "LateUpdate")) return c;
    }
    for (const e of gameClasses) {
      if (!/player|tagger|rig|input|game/i.test(e.lower)) continue;
      if (classHasMethod(e.klass, "LateUpdate")) return e.klass;
    }
    return null;
  }
  const UpdateHookClass = findUpdateClass(GTPlayerClass);
  console.log("[Moddex] Update hook class: " + (UpdateHookClass ? "found" : "not found"));

  function getStaticInstance(klass: any): any {
    if (!klass) return null;
    for (const getter of ["get_Instance", "get_InstanceSafe"]) {
      try {
        const m = klass.method(getter);
        if (m) {
          const v = m.invoke();
          if (isAlive(v)) return v;
        }
      } catch (_) { }
    }
    for (const fname of ["Instance", "instance", "_Instance", "_instance"]) {
      try {
        const f = klass.field(fname);
        if (f) {
          const v = f.value;
          if (isAlive(v)) return v;
        }
      } catch (_) { }
    }
    return null;
  }

  // Classes that may carry hand or head transforms.
  const poseCandidateClasses: any[] = [];
  for (const e of gameClasses) {
    if (!/player|tagger|rig|gorilla|monke|avatar|hand|body|controller/i.test(e.lower)) continue;
    let fieldsJoined = "";
    try { fieldsJoined = classFieldNames(e.klass).join(" "); } catch (_) { }
    if (/hand|head|rig/i.test(fieldsJoined)) poseCandidateClasses.push(e.klass);
  }

  function getInstancesOfClass(klass: any): any[] {
    const out: any[] = [];
    if (!klass) return out;
    try {
      const arr = Object.method("FindObjectsOfType").inflate(klass).invoke() as any;
      if (arr) {
        const len = arr.length;
        for (let i = 0; i < len; i++) {
          let o: any = null;
          try { o = arr.get ? arr.get(i) : arr[i]; } catch (_) { }
          if (isAlive(o)) out.push(o);
        }
      }
    } catch (_) { }
    if (out.length === 0) {
      try {
        const arr2 = Il2Cpp.gc.choose(klass) as any;
        if (arr2) {
          for (let i = 0; i < arr2.length; i++) {
            if (isAlive(arr2[i])) out.push(arr2[i]);
          }
        }
      } catch (_) { }
    }
    return out;
  }

  const playerInstanceClasses: any[] = [];
  if (GTPlayerClass) playerInstanceClasses.push(GTPlayerClass);
  for (const n of ["GorillaTagger", "GorillaLocomotion.Player"]) {
    const c = findGameClassByNames([n]);
    if (c && playerInstanceClasses.indexOf(c) === -1) playerInstanceClasses.push(c);
  }
  for (const e of gameClasses) {
    if (!/player|tagger/i.test(e.lower)) continue;
    if (classHasMethod(e.klass, "get_Instance") && playerInstanceClasses.indexOf(e.klass) === -1) {
      playerInstanceClasses.push(e.klass);
    }
  }

  let cachedPlayerInstance: any = null;
  function getPlayerInstance(): any {
    if (isAlive(cachedPlayerInstance)) return cachedPlayerInstance;
    for (const cls of playerInstanceClasses) {
      const inst = getStaticInstance(cls);
      if (isAlive(inst)) { cachedPlayerInstance = inst; return inst; }
    }
    for (const cls of playerInstanceClasses) {
      const arr = getInstancesOfClass(cls);
      if (arr.length > 0) { cachedPlayerInstance = arr[0]; return arr[0]; }
    }
    return null;
  }

  let leftHandTransform: any = null;
  let rightHandTransform: any = null;
  let headTransform: any = null;
  let playerRootTransform: any = null;
  let cachedAnyTransform: any = null;

  function valueToTransform(v: any): any {
    if (!isAlive(v)) return null;
    try {
      const m = v.method("get_transform");
      if (m) {
        const tr = m.invoke();
        if (isAlive(tr)) return tr;
      }
    } catch (_) { }
    try {
      if (v.method("get_position") && v.method("get_forward")) return v;
    } catch (_) { }
    return null;
  }

  function vecToArr(v: any): number[] {
    if (!v) return null;
    try {
      const x = v.field("x").value;
      const y = v.field("y").value;
      const z = v.field("z").value;
      if (typeof x === "number" && typeof y === "number" && typeof z === "number") return [x, y, z];
    } catch (_) { }
    try {
      if (typeof v[0] === "number") return [v[0], v[1], v[2]];
    } catch (_) { }
    return null;
  }

  function scanTransformFields(cls: any): { name: string; label: string; tf: any }[] {
    const found: { name: string; label: string; tf: any }[] = [];
    const collect = (fieldObj: any, fieldName: string, label: string) => {
      if (!/hand|head|rig|avatar|body/i.test(fieldName)) return;
      try {
        const v = fieldObj.value;
        const tf = valueToTransform(v);
        if (tf) found.push({ name: fieldName, label, tf });
      } catch (_) { }
    };
    try {
      for (const f of classFieldEntries(cls)) {
        let n = "";
        try { n = String(f.name || ""); } catch (_) { continue; }
        if (!/hand|head/i.test(n)) continue;
        try { collect(cls.field(n), n, "static:" + n); } catch (_) { }
      }
    } catch (_) { }
    for (const inst of getInstancesOfClass(cls)) {
      try {
        for (const f of classFieldEntries(cls)) {
          let n = "";
          try { n = String(f.name || ""); } catch (_) { continue; }
          if (!/hand|head/i.test(n)) continue;
          try { collect(inst.field(n), n, "inst:" + n); } catch (_) { }
        }
      } catch (_) { }
    }
    return found;
  }

  function getAllTransforms(): any[] {
    if (!Transform) return [];
    try {
      const arr = Object.method("FindObjectsOfType").inflate(Transform).invoke() as any;
      const out: any[] = [];
      if (arr) {
        for (let i = 0; i < arr.length; i++) {
          const t = arr.get ? arr.get(i) : arr[i];
          if (isAlive(t)) out.push(t);
        }
      }
      return out;
    } catch (_) { return []; }
  }

  function transformName(tf: any): string {
    try {
      const n = tf.method("get_name").invoke();
      return n ? String(n) : "";
    } catch (_) { return ""; }
  }

  function resolvePoseTransforms(force = false): void {
    if (!force && isAlive(leftHandTransform) && isAlive(rightHandTransform) && isAlive(headTransform)) return;

    const player = getPlayerInstance();
    if (isAlive(player)) {
      try {
        const tf = player.method("get_transform").invoke();
        if (isAlive(tf)) playerRootTransform = tf;
      } catch (_) { }
    }

    const foundLeft: any[] = [];
    const foundRight: any[] = [];
    const foundHead: any[] = [];
    for (const cls of poseCandidateClasses) {
      for (const hit of scanTransformFields(cls)) {
        if (/left/i.test(hit.name)) foundLeft.push(hit.tf);
        else if (/right/i.test(hit.name)) foundRight.push(hit.tf);
        else foundHead.push(hit.tf);
      }
      if (foundLeft.length && foundRight.length && foundHead.length) break;
    }
    if (!isAlive(leftHandTransform) && foundLeft.length) leftHandTransform = foundLeft[0];
    if (!isAlive(rightHandTransform) && foundRight.length) rightHandTransform = foundRight[0];
    if (!isAlive(headTransform) && foundHead.length) headTransform = foundHead[0];

    if (!isAlive(leftHandTransform) || !isAlive(rightHandTransform) || !isAlive(headTransform)) {
      const transforms = getAllTransforms();
      for (const tf of transforms) {
        const nm = transformName(tf).toLowerCase();
        if (!nm) continue;
        if (!isAlive(leftHandTransform) && /(left.*hand|hand.*left|left.*controller|controller.*left|left.*arm)/.test(nm)) leftHandTransform = tf;
        else if (!isAlive(rightHandTransform) && /(right.*hand|hand.*right|right.*controller|controller.*right|right.*arm)/.test(nm)) rightHandTransform = tf;
        else if (!isAlive(headTransform) && /(head|main ?camera|^camera$)/.test(nm)) headTransform = tf;
      }
      if (!cachedAnyTransform && transforms.length > 0) cachedAnyTransform = transforms[0];
      if (!isAlive(headTransform)) {
        try {
          if (Camera) {
            const cam = Camera.method("get_main").invoke();
            if (isAlive(cam)) {
              const tf = cam.method("get_transform").invoke();
              if (isAlive(tf)) headTransform = tf;
            }
          }
        } catch (_) { }
      }
    }

    if (!isAlive(leftHandTransform)) leftHandTransform = isAlive(headTransform) ? headTransform : (isAlive(playerRootTransform) ? playerRootTransform : cachedAnyTransform);
    if (!isAlive(rightHandTransform)) rightHandTransform = isAlive(leftHandTransform) ? leftHandTransform : (isAlive(playerRootTransform) ? playerRootTransform : cachedAnyTransform);
    if (!isAlive(headTransform)) headTransform = isAlive(playerRootTransform) ? playerRootTransform : (isAlive(leftHandTransform) ? leftHandTransform : cachedAnyTransform);
    if (!isAlive(playerRootTransform)) playerRootTransform = isAlive(headTransform) ? headTransform : leftHandTransform;
  }

  function getPlayerPosition(): any {
    resolvePoseTransforms();
    for (const tf of [headTransform, playerRootTransform, leftHandTransform]) {
      try {
        if (isAlive(tf)) return tf.method("get_position").invoke();
      } catch (_) { }
    }
    return zeroVector;
  }

  let rigidbody: any = null;
  function resolveRigidbody(): void {
    if (isAlive(rigidbody)) return;
    for (const cls of poseCandidateClasses) {
      for (const f of classFieldEntries(cls)) {
        let tn = "";
        try { tn = f.type ? String(f.type.name) : ""; } catch (_) { continue; }
        if (!/Rigidbody/i.test(tn)) continue;
        let fname = "";
        try { fname = String(f.name || ""); } catch (_) { continue; }
        try {
          const pi = getPlayerInstance();
          if (isAlive(pi)) {
            const rb = pi.field(fname).value;
            if (isAlive(rb)) { rigidbody = rb; return; }
          }
        } catch (_) { }
        try {
          const rb = cls.field(fname).value;
          if (isAlive(rb)) { rigidbody = rb; return; }
        } catch (_) { }
      }
    }
    try {
      const pi = getPlayerInstance();
      if (isAlive(pi)) {
        const rb = getComponent(pi, Rigidbody);
        if (isAlive(rb)) { rigidbody = rb; return; }
      }
    } catch (_) { }
    try {
      resolvePoseTransforms();
      if (isAlive(playerRootTransform)) {
        const go = playerRootTransform.method("get_gameObject").invoke();
        const rb = getComponent(go, Rigidbody);
        if (isAlive(rb)) rigidbody = rb;
      }
    } catch (_) { }
  }

  resolvePoseTransforms(true);
  resolveRigidbody();

  const OVRInputHandler = new XRInputHandler();

  function Destroy(object: any) {
    if (!isAlive(object)) return;
    try { Object.method("Destroy", 1).invoke(object); } catch (_) { }
  }
  function getComponent(obj: any, type: any) {
    if (!obj || !type) return null;
    try { return obj.method("GetComponent", 1).inflate(type).invoke(); } catch (_) { return null; }
  }
  function addComponent(obj: any, type: any) {
    if (!obj || !type) return null;
    try { return obj.method("AddComponent", 1).inflate(type).invoke(); } catch (_) { return null; }
  }
  function getTransform(obj: any) {
    try { return obj.method("get_transform").invoke(); } catch (_) { return null; }
  }

  function renderMenuText(
    canvasObject: any,
    text: string = "",
    color: [number, number, number, number] = [1, 1, 1, 1],
    pos: any = zeroVector,
    size: any = oneVector
  ) {
    const title = addComponent(createObject(zeroVector, identityQuaternion, oneVector, 3, [0, 0, 0, 0], getTransform(canvasObject)), Text);
    if (!title) return null;
    const bc = getComponent(title, BoxCollider);
    if (bc) {
      try { bc.method("set_isTrigger").invoke(true); } catch (_) { }
    }
    try {
      title.method("set_text").invoke(Il2Cpp.string(text));
      title.method("set_font").invoke(arial);
      title.method("set_fontSize").invoke(1);
      title.method("set_color").invoke(color);
      title.method("set_fontStyle").invoke(3);
      title.method("set_alignment").invoke(4);
      title.method("set_resizeTextForBestFit").invoke(true);
      title.method("set_resizeTextMinSize").invoke(0);

      const rectTransform = getComponent(title, RectTransform);
      if (rectTransform) {
        rectTransform.method("set_sizeDelta").invoke(size);
        rectTransform.method("set_position").invoke(pos);
        rectTransform.method("set_rotation").invoke(Quaternion.method("Euler").invoke(180.0, 90.0, 90.0));
      }
    } catch (e) { }
    return title;
  }

  function createObject(
    pos: any = zeroVector,
    rot: any = identityQuaternion,
    scale: any = oneVector,
    primitiveType: number = 3,
    colorArr: [number, number, number, number] = [1, 1, 1, 1],
    parent: any = null
  ) {
    const obj = GameObject.method("CreatePrimitive").invoke(primitiveType);
    const renderer = getComponent(obj, Renderer);
    if (renderer) {
      if (colorArr[3] == 0) {
        try { renderer.method("set_enabled").invoke(false); } catch (_) { }
      } else {
        try {
          const material = renderer.method("get_material").invoke();
          if (UberShader) material.method("set_shader").invoke(UberShader);
          material.method("set_color").invoke(colorArr);
        } catch (_) { }
      }
    }
    const transform = getTransform(obj);
    if (transform) {
      if (parent != null) {
        try { transform.method("SetParent", 2).invoke(parent, false); } catch (_) { }
      }
      try { transform.method("set_position").invoke(pos); } catch (_) { }
      try { transform.method("set_rotation").invoke(rot); } catch (_) { }
      try { transform.method("set_localScale").invoke(scale); } catch (_) { }
    }
    return obj;
  }

  function addTrigger(go: any): void {
    if (!GorillaReportButton || !go) return;
    const comp = addComponent(go, GorillaReportButton);
    if (!comp) return;
    const bc = getComponent(go, BoxCollider);
    if (bc) {
      try { bc.method("set_isTrigger").invoke(true); } catch (_) { }
    }
  }

  function renderMenu() {
    menu = createObject(zeroVector, identityQuaternion, [0.1, 0.3, 0.3825], 3, [0, 0, 0, 0]);
    Destroy(getComponent(menu, BoxCollider));

    const menuBackground = createObject([0.1, 0, 0], identityQuaternion, [0.1, 0.86, 0.7], 3, bgColor, getTransform(menu));
    Destroy(getComponent(menuBackground, BoxCollider));

    const canvasObject = createObject(zeroVector, identityQuaternion, oneVector, 3, [0, 0, 0, 0], getTransform(menu));
    const canvas = addComponent(canvasObject, Canvas);
    Destroy(getComponent(canvasObject, BoxCollider));

    const canvasScaler = addComponent(canvasObject, CanvasScaler);
    addComponent(canvasObject, GraphicRaycaster);
    if (canvas) {
      try {
        canvas.method("set_renderMode").invoke(2);
        canvasScaler.method("set_dynamicPixelsPerUnit").invoke(1000.0);
      } catch (_) { }
    }

    const homeButton = createObject([0.1, -0.06, 0.205], identityQuaternion, [0.09, 0.2682, 0.075], 3, buttonColor, getTransform(menu));
    homeButton.method("set_name").invoke(Il2Cpp.string("@Home"));
    addTrigger(homeButton);
    renderMenuText(canvasObject, "Home", buttonTextColor, [0.105, -0.06, 0.205], [0.15, 0.15]);

    const leaveButton = createObject([0.1, 0.06, 0.205], identityQuaternion, [0.09, 0.2682, 0.075], 3, buttonColor, getTransform(menu));
    leaveButton.method("set_name").invoke(Il2Cpp.string("@Leave"));
    addTrigger(leaveButton);
    renderMenuText(canvasObject, "Leave", buttonTextColor, [0.105, 0.06, 0.205], [0.15, 0.15]);

    renderMenuText(canvasObject, menuName + `  <color=#FFBEC4>${currentPage + 1}</color>` + (replayRecording ? "  <color=#FF4444>REC</color>" : ""), textColor, [0.11, 0, 0.155], [1, .1]);
    {
      const pageButton = createObject([0.1, 0.17, 0], identityQuaternion, [0.09, 0.15, 0.58], 3, buttonColor, getTransform(menu));
      pageButton.method("set_name").invoke(Il2Cpp.string("@PreviousPage"));
      addTrigger(pageButton);
      renderMenuText(canvasObject, "<", buttonTextColor, [0.11, 0.17, 0], [1, 0.1]);
    }
    {
      const pageButton = createObject([0.1, -0.17, 0], identityQuaternion, [0.09, 0.15, 0.58], 3, buttonColor, getTransform(menu));
      pageButton.method("set_name").invoke(Il2Cpp.string("@NextPage"));
      addTrigger(pageButton);
      renderMenuText(canvasObject, ">", buttonTextColor, [0.11, -0.17, 0], [1, 0.1]);
    }

    let i = 0;
    const targetMods = buttons[currentCategory]
      .slice(currentPage * 6)
      .slice(0, 6);

    targetMods.forEach((buttonData) => {
      const button = createObject([0.105, 0, 0.11 - (i * 0.04)], identityQuaternion, [0.09, 0.8, 0.08], 3, buttonColor, getTransform(menu));
      button.method("set_name").invoke(Il2Cpp.string("@" + buttonData.buttonText));
      addTrigger(button);
      renderMenuText(canvasObject, buttonData.buttonText, buttonData.enabled ? textColor : buttonTextColor, [0.11, 0, 0.11 - (i * 0.04)], [1, 0.1]);
      updateButtonColor(button, buttonData);
      i++;
    });

    recenterMenu();
  }

  function renderReference() {
    reference = createObject(zeroVector, identityQuaternion, [0.01, 0.01, 0.01], 0, bgColor2, rightHandTransform);
    referenceCollider = getComponent(reference, Collider);
    if (referenceCollider) {
      try { referenceCollider.method("set_isTrigger").invoke(true); } catch (_) { }
    }
    const tf = getTransform(reference);
    if (tf) {
      try { tf.method("set_localPosition").invoke([0.01, 0, 0.2]); } catch (_) { }
    }
    try { reference.method("set_layer").invoke(2); } catch (_) { }
    const rb = addComponent(reference, Rigidbody);
    if (rb) {
      try { rb.method("set_isKinematic").invoke(true); } catch (_) { }
    }
  }

  function recenterMenu() {
    if (!isAlive(leftHandTransform)) resolvePoseTransforms();
    if (!isAlive(leftHandTransform)) return;
    try {
      let menuPosition = leftHandTransform.method("get_position").invoke();
      let menuRotation = leftHandTransform.method("get_rotation").invoke();
      menuRotation = Quaternion.method("op_Multiply", 2).invoke(menuRotation, Quaternion.method("Euler").invoke(-45, 0, 0));
      const menuTransform = getTransform(menu);
      if (menuTransform) {
        menuTransform.method("set_position").invoke(menuPosition);
        menuTransform.method("set_rotation").invoke(menuRotation);
      }
    } catch (_) { }
  }

  function reloadMenu() {
    if (menu != null) {
      Object.method("Destroy", 1).invoke(menu);
      menu = null;
    }
  }

  function updateButtonColor(button: any, buttonData: any) {
    const renderer = getComponent(button, Renderer);
    if (!renderer) return;
    try {
      const material = renderer.method("get_material").invoke();
      material.method("set_color").invoke(buttonData.enabled ? buttonPressedColor : buttonColor);
    } catch (_) { }
  }

  function playButtonSound() {
    // No known click prefab in this game.
  }

  function toggleColliders(enabled: boolean) {
    try {
      const meshColliders = Object.method("FindObjectsOfType").inflate(Collider).invoke();
      for (let i = 0; i < meshColliders.length; i++) {
        const c = meshColliders.get(i);
        try { c.method("set_enabled").invoke(enabled); } catch (_) { }
      }
    } catch (_) { }
  }

  //#region Game features

  let anticheatBypassEnabled = false;
  let infiniteShinyRocksEnabled = false;
  let flyspeed = 5.0;
  let spawnIndex = 0;
  let introPlayed = false;
  let introPending = false;
  let introPlaying = false;
  let introStartTime = 0;
  let introTextObj: any = null;

  function tryInvokeMethod(obj: any, methodName: string, ...args: any[]): boolean {
    if (!isAlive(obj)) return false;
    try {
      const method = args.length > 0 ? obj.method(methodName, args.length) : obj.method(methodName);
      if (!method) return false;
      method.invoke(...args);
      return true;
    } catch (_) { return false; }
  }

  //#region Anticheat bypass (generic)
  function moddexNeutralizeAnticheatClasses() {
    let patched = 0;
    try {
      for (const asm of Il2Cpp.domain.assemblies) {
        let asmName = "";
        try { asmName = asm.name || ""; } catch (_) { continue; }
        if (/^(mscorlib|System|Mono|Unity|Photon|Newtonsoft|Assembly-CSharp-firstpass|Il2Cpp)/i.test(asmName)) continue;
        let image = null;
        try { image = asm.image; } catch (_) { continue; }
        if (!image) continue;
        let classes: any[] = [];
        try { classes = image.classes; } catch (_) { continue; }
        for (const klass of classes) {
          let fullName = "";
          try { fullName = (klass.namespace ? klass.namespace + "." : "") + klass.name; } catch (_) { continue; }
          const lower = fullName.toLowerCase();
          if (!/(anticheat|anti_cheat|antihack|anti_hack|detector|detection|integrity|protection|exploit|moderation)/.test(lower)) continue;
          let methods: any[] = [];
          try { methods = klass.methods; } catch (_) { continue; }
          for (const m of methods) {
            let mName = "";
            let returnName = "";
            try {
              mName = m.name.toLowerCase();
              returnName = (m.returnType && m.returnType.name ? m.returnType.name : "").toLowerCase();
            } catch (_) { continue; }
            if (mName.indexOf(".") === 0) continue;
            const returnsBool = returnName === "system.boolean" || returnName === "boolean";
            if (returnsBool && /(detect|cheat|mod|inject|frida|hook|tamper|integrity|root|emulator|debug|valid|check|scan|ban|block|flag|sus|hack|exploit|malicious)/.test(mName)) {
              try {
                m.implementation = function () { return false; };
                patched++;
                console.log("[Moddex] Patched anticheat check " + fullName + "::" + mName);
              } catch (_) { }
            }
          }
        }
      }
    } catch (e) {
      console.log("[Moddex] Anticheat class scan failed: " + e);
    }
    console.log("[Moddex] Anticheat check methods patched: " + patched);
  }

  function enableAnticheatBypass() {
    anticheatBypassEnabled = true;
    moddexInstallStealth();
    moddexNeutralizeAnticheatClasses();
    console.log("[Moddex] Anticheat bypass applied");
  }
  //#endregion

  //#region Give all cosmetics
  function listItemsOf(val: any): any[] {
    const items: any[] = [];
    if (!val) return items;
    try {
      const cntM = val.method("get_Count");
      if (cntM) {
        const cnt = cntM.invoke() as number;
        const getItem = val.method("get_Item");
        for (let i = 0; i < Math.min(cnt, 2000); i++) {
          try { items.push(getItem.invoke(i)); } catch (_) { }
        }
        if (items.length > 0) return items;
      }
    } catch (_) { }
    try {
      const len = val.length;
      if (typeof len === "number") {
        for (let i = 0; i < len; i++) {
          try { items.push(val.get ? val.get(i) : val[i]); } catch (_) { }
        }
      }
    } catch (_) { }
    return items;
  }

  function unlockCosmeticItem(item: any): number {
    let count = 0;
    if (!isAlive(item)) return 0;
    let itemClass: any = null;
    try { itemClass = item.class; } catch (_) { }
    if (itemClass) {
      for (const f of classFieldEntries(itemClass)) {
        let fn = "";
        let tn = "";
        try {
          fn = String(f.name || "");
          tn = String(f.type ? f.type.name : "");
        } catch (_) { continue; }
        if (/boolean/i.test(tn) && /unlock|own|purchas|available|active|enabled|equip|have|bought|all/i.test(fn)) {
          try { item.field(fn).value = true; count++; } catch (_) { }
        }
      }
      let methods: any[] = [];
      try { methods = itemClass.methods || []; } catch (_) { }
      for (const m of methods) {
        let mn = "";
        try { mn = String(m.name || ""); } catch (_) { continue; }
        if (!/^(unlock|own|purchase|setunlocked|setowned|enable|activate)/i.test(mn)) continue;
        if (paramCountOf(m) !== 0) continue;
        try { item.method(mn).invoke(); count++; } catch (_) { }
      }
    } else {
      for (const mn of ["Unlock", "SetUnlocked", "SetOwned", "Own", "Purchase"]) {
        try { item.method(mn).invoke(); count++; } catch (_) { }
      }
    }
    return count;
  }

  function giveAllCosmetics() {
    const entries: ClassEntry[] = [];
    for (const e of gameClasses) {
      let fieldsJoined = "";
      try { fieldsJoined = classFieldNames(e.klass).join(","); } catch (_) { }
      if (/cosmetic|wardrobe|inventory|skin|unlock/i.test(e.lower) || /cosmetic/i.test(fieldsJoined)) entries.push(e);
    }
    console.log("[Moddex] Cosmetic classes found: " + entries.length);
    let changed = 0;

    for (const e of entries) {
      let methods: any[] = [];
      try { methods = e.klass.methods || []; } catch (_) { }
      const insts = getInstancesOfClass(e.klass);
      for (const m of methods) {
        let mname = "";
        try { mname = String(m.name || ""); } catch (_) { continue; }
        if (!/(unlock|give|grant|award|own).*cosmetic|cosmetic.*(unlock|give|grant|own|all)|^(unlockall|giveall|grantall)$/i.test(mname)) continue;
        const argc = paramCountOf(m);
        if (argc > 1) continue;
        const targets: any[] = insts.length > 0 ? insts : [null];
        for (const inst of targets) {
          try {
            const args = argc === 1 ? [true] : [];
            if (inst) {
              const meth = inst.method(mname, argc);
              if (meth) { meth.invoke(...args); changed++; }
            } else {
              const meth = e.klass.method(mname, argc);
              if (meth) { meth.invoke(...args); changed++; }
            }
          } catch (_) { }
        }
      }
    }

    for (const e of entries) {
      const insts = getInstancesOfClass(e.klass);
      const targets: any[] = [null, ...insts];
      for (const t of targets) {
        for (const f of classFieldEntries(e.klass)) {
          let fname = "";
          let typeName = "";
          try {
            fname = String(f.name || "");
            typeName = String(f.type ? f.type.name : "").toLowerCase();
          } catch (_) { continue; }
          if (!/cosmetic|unlock|owned|purchase|inventory|wardrobe/i.test(fname)) continue;
          let val: any = null;
          try {
            val = t ? t.field(fname).value : e.klass.field(fname).value;
          } catch (_) { continue; }
          if (!val) continue;
          if (/boolean/.test(typeName) && /unlock|owned|purchase|available|all/i.test(fname)) {
            try {
              if (t) t.field(fname).value = true;
              else e.klass.field(fname).value = true;
              changed++;
            } catch (_) { }
            continue;
          }
          if (/list|array|\[\]|hashset|dictionary|collection/i.test(typeName) || /cosmetic/i.test(fname)) {
            const items = listItemsOf(val);
            if (items.length > 0) {
              for (const item of items) changed += unlockCosmeticItem(item);
            }
          }
        }
      }
    }
    console.log("[Moddex] Give all cosmetics applied (" + changed + " changes)");
  }
  //#endregion

  //#region Infinite shiny rocks
  const SHINY_BIG = 999999999;
  const NUMERIC_TYPE_RE = /^(System\.)?(Int32|Int64|UInt32|UInt64|Int16|UInt16|Byte|SByte|Single|Double|Decimal)$/i;
  const SHINY_FIELD_RE = /shiny|rock|coin|currency|balance|wallet|money|cash|gem|token/i;
  const SHINY_METHOD_RE = /^(add|set|give|grant|award).*(shiny|rock|currency|coin|money|cash|gem)|^(shiny|rock|currency|coin|money).*(add|set|give|grant)|^addcurrency$|^addcoins?$|^addshinyrocks?$|^setshinyrocks?$/i;

  function fieldIsNumeric(f: any): boolean {
    try { return NUMERIC_TYPE_RE.test(String(f.type ? f.type.name : "")); } catch (_) { return false; }
  }

  const shinyFieldClasses: ClassEntry[] = [];
  const shinyMethodTargets: { klass: any; methodName: string; argc: number }[] = [];
  const shinyInstanceClasses: ClassEntry[] = [];
  for (const e of gameClasses) {
    let hasShinyField = false;
    for (const f of classFieldEntries(e.klass)) {
      let fn = "";
      try { fn = String(f.name || ""); } catch (_) { continue; }
      if (SHINY_FIELD_RE.test(fn) && fieldIsNumeric(f)) { hasShinyField = true; break; }
    }
    if (hasShinyField) {
      shinyFieldClasses.push(e);
      if (/currency|economy|shiny|wallet|shop|inventory|player|profile|stats|save|data/i.test(e.lower)) shinyInstanceClasses.push(e);
    }
    let methods: any[] = [];
    try { methods = e.klass.methods || []; } catch (_) { }
    for (const m of methods) {
      let mn = "";
      try { mn = String(m.name || ""); } catch (_) { continue; }
      if (!SHINY_METHOD_RE.test(mn)) continue;
      const argc = paramCountOf(m);
      if (argc !== 1) continue;
      shinyMethodTargets.push({ klass: e.klass, methodName: mn, argc });
    }
  }
  console.log("[Moddex] Shiny rock targets: " + shinyFieldClasses.length + " classes, " + shinyMethodTargets.length + " methods");

  let lastShinyTick = 0;
  function applyShinyRocks(amount: number, force = false) {
    const now = Date.now();
    if (!force && now - lastShinyTick < 750) return;
    lastShinyTick = now;
    let changed = 0;

    for (const t of shinyMethodTargets) {
      try {
        const staticM = t.klass.method(t.methodName, t.argc);
        if (staticM) {
          try { staticM.invoke(amount); changed++; } catch (_) { }
        }
      } catch (_) { }
      const insts = shinyInstanceClasses.indexOf(gameClasses.find(function (x) { return x.klass === t.klass; }) as ClassEntry) !== -1
        ? getInstancesOfClass(t.klass)
        : [];
      for (const inst of insts) {
        try {
          const m = inst.method(t.methodName, t.argc);
          if (m) { m.invoke(amount); changed++; }
        } catch (_) { }
      }
    }

    for (const e of shinyFieldClasses) {
      for (const f of classFieldEntries(e.klass)) {
        let fn = "";
        try { fn = String(f.name || ""); } catch (_) { continue; }
        if (!SHINY_FIELD_RE.test(fn) || !fieldIsNumeric(f)) continue;
        try { e.klass.field(fn).value = amount; changed++; } catch (_) { }
      }
      if (shinyInstanceClasses.indexOf(e) !== -1) {
        for (const inst of getInstancesOfClass(e.klass)) {
          for (const f of classFieldEntries(e.klass)) {
            let fn = "";
            try { fn = String(f.name || ""); } catch (_) { continue; }
            if (!SHINY_FIELD_RE.test(fn) || !fieldIsNumeric(f)) continue;
            try { inst.field(fn).value = amount; changed++; } catch (_) { }
          }
        }
      }
    }

    try {
      if (PlayerPrefs) {
        for (const key of ["ShinyRocks", "ShinyRocksCount", "shinyrocks", "ShinyRocksBalance"]) {
          try { PlayerPrefs.method("SetInt", 2).invoke(Il2Cpp.string(key), amount); changed++; } catch (_) { }
        }
        try { PlayerPrefs.method("Save").invoke(); } catch (_) { }
      }
    } catch (_) { }

    if (force || changed === 0) {
      console.log("[Moddex] Shiny rocks applied: " + changed + " values");
    }
  }
  function applyInfiniteShinyRocks() {
    applyShinyRocks(SHINY_BIG, false);
  }
  //#endregion

  //#region Movement
  let platColor: [number, number, number, number] = [0.0, 0.0, 0.0, 1.0];
  const platColors: [number, number, number, number][] = [
    [0.0, 0.0, 0.0, 1.0],
    [9.0, 9.0, 9.0, 1.0],
    [9.0, 0.0, 0.0, 1.0],
    [0.0, 9.0, 0.0, 1.0],
    [0.0, 0.0, 9.0, 1.0],
    [5.0, 5.0, 0.0, 1.0],
    [9.0, 0.5, 9.0, 1.0]
  ];
  let platL: any = null;
  let platR: any = null;
  let plater = 0;

  function Platforms() {
    if (!isAlive(leftHandTransform) || !isAlive(rightHandTransform)) resolvePoseTransforms();
    if (leftGrab) {
      if (platL == null && isAlive(leftHandTransform)) {
        try {
          const handTransform = leftHandTransform;
          platL = createObject(Vector3.method("op_Addition", 2).invoke(handTransform.method("get_position").invoke(), [0.01, -0.035, 0.0]), handTransform.method("get_rotation").invoke(), [0.025, 0.25, 0.3], 3, platColor);
        } catch (_) { }
      }
    } else if (platL != null) {
      Destroy(platL);
      platL = null;
    }
    if (rightGrab) {
      if (platR == null && isAlive(rightHandTransform)) {
        try {
          const handTransform = rightHandTransform;
          platR = createObject(Vector3.method("op_Addition", 2).invoke(handTransform.method("get_position").invoke(), [0.0, -0.035, 0.0]), handTransform.method("get_rotation").invoke(), [0.025, 0.25, 0.3], 3, platColor);
        } catch (_) { }
      }
    } else if (platR != null) {
      Destroy(platR);
      platR = null;
    }
  }
  function clearPlatforms() {
    if (platL != null) { Destroy(platL); platL = null; }
    if (platR != null) { Destroy(platR); platR = null; }
  }

  //#region Mosa Speed
  let mosaSpeedEnabled = false;
  let mosaSavedSpeedFields: { obj: any; klass: any; name: string; value: any }[] = [];
  const MOSA_NUMERIC_RE = /^(System\.)?(Int32|Int64|UInt32|UInt64|Int16|UInt16|Byte|SByte|Single|Double)$/i;

  function enableMosaSpeed() {
    mosaSpeedEnabled = true;
    mosaSavedSpeedFields = [];
    for (const e of gameClasses) {
      if (!/player|locomotion|gorilla|monke|rig|tagger|controller/i.test(e.lower)) continue;
      const targets: { obj: any }[] = [{ obj: null }];
      for (const inst of getInstancesOfClass(e.klass)) targets.push({ obj: inst });
      for (const t of targets) {
        for (const f of classFieldEntries(e.klass)) {
          let fn = "";
          let tn = "";
          try {
            fn = String(f.name || "");
            tn = String(f.type ? f.type.name : "");
          } catch (_) { continue; }
          if (!/speed|velocity|maxarmlength/i.test(fn)) continue;
          if (!MOSA_NUMERIC_RE.test(tn)) continue;
          let oldVal: any = null;
          try { oldVal = t.obj ? t.obj.field(fn).value : e.klass.field(fn).value; } catch (_) { continue; }
          if (typeof oldVal !== "number" || !isFinite(oldVal) || oldVal <= 0) continue;
          let dup = false;
          for (const s of mosaSavedSpeedFields) {
            if (s.name !== fn) continue;
            if (s.obj == null && t.obj == null) { dup = true; break; }
            if (s.obj && t.obj) {
              try { if (s.obj.handle.equals(t.obj.handle)) { dup = true; break; } } catch (_) { }
            }
          }
          if (dup) continue;
          const newVal = Math.max(oldVal * 3, 12);
          try {
            if (t.obj) t.obj.field(fn).value = newVal;
            else e.klass.field(fn).value = newVal;
            mosaSavedSpeedFields.push({ obj: t.obj, klass: e.klass, name: fn, value: oldVal });
          } catch (_) { }
        }
      }
    }
    console.log("[Moddex] Mosa Speed enabled (" + mosaSavedSpeedFields.length + " speed fields, velocity boost on)");
  }

  function disableMosaSpeed() {
    mosaSpeedEnabled = false;
    for (const s of mosaSavedSpeedFields) {
      try {
        if (s.obj) s.obj.field(s.name).value = s.value;
        else s.klass.field(s.name).value = s.value;
      } catch (_) { }
    }
    mosaSavedSpeedFields = [];
    console.log("[Moddex] Mosa Speed disabled");
  }

  function applyMosaSpeed() {
    if (!isAlive(rigidbody)) resolveRigidbody();
    if (!isAlive(rigidbody)) return;
    try {
      const vel = rigidbody.method("get_velocity").invoke();
      const arr = vecToArr(vel);
      if (!arr) return;
      const speed = Math.hypot(arr[0], arr[1], arr[2]);
      const MAX_SPEED = 16;
      if (speed < 1.2 || speed >= MAX_SPEED) return;
      const factor = Math.min(1.12, MAX_SPEED / speed);
      const boosted = Vector3.method("op_Multiply", 2).invoke(vel, factor);
      rigidbody.method("set_velocity").invoke(boosted);
    } catch (_) { }
  }
  //#endregion

  //#region Pull Mod
  let pullModEnabled = false;
  let pullRigClasses: any[] = [];
  let localRigTransform: any = null;
  let lastPullLog = 0;

  function initPullClasses() {
    pullRigClasses = [];
    for (const e of gameClasses) {
      if (!/rig|avatar|player/i.test(e.lower)) continue;
      if (/controller|manager|data|settings|loader|builder|spawner|movement|locomotion|input|menu|test/i.test(e.lower)) continue;
      if (!classHasMethod(e.klass, "get_transform")) continue;
      if (pullRigClasses.indexOf(e.klass) === -1) pullRigClasses.push(e.klass);
    }
    console.log("[Moddex] Pull Mod rig classes: " + pullRigClasses.length);
  }

  function resolveLocalRigTransform(): any {
    if (isAlive(localRigTransform)) return localRigTransform;
    for (const cls of playerInstanceClasses) {
      for (const inst of getInstancesOfClass(cls)) {
        for (const f of classFieldEntries(cls)) {
          let fn = "";
          try { fn = String(f.name || ""); } catch (_) { continue; }
          if (!/offlinevrig|localrig|myrig|^rig$|^vrig$/i.test(fn)) continue;
          try {
            const tf = valueToTransform(inst.field(fn).value);
            if (isAlive(tf)) { localRigTransform = tf; return tf; }
          } catch (_) { }
        }
      }
    }
    for (const e of gameClasses) {
      if (!/rig|avatar/i.test(e.lower)) continue;
      for (const f of classFieldEntries(e.klass)) {
        let fn = "";
        try { fn = String(f.name || ""); } catch (_) { continue; }
        if (!/localrig|offlinevrig|myrig/i.test(fn)) continue;
        try {
          const tf = valueToTransform(e.klass.field(fn).value);
          if (isAlive(tf)) { localRigTransform = tf; return tf; }
        } catch (_) { }
      }
    }
    return localRigTransform;
  }

  function isLocalRigTransform(tf: any): boolean {
    if (!isAlive(tf)) return true;
    resolvePoseTransforms();
    try {
      if (isAlive(leftHandTransform) && tf.handle.equals(leftHandTransform.handle)) return true;
      if (isAlive(rightHandTransform) && tf.handle.equals(rightHandTransform.handle)) return true;
      if (isAlive(headTransform) && tf.handle.equals(headTransform.handle)) return true;
      if (isAlive(playerRootTransform) && tf.handle.equals(playerRootTransform.handle)) return true;
    } catch (_) { }
    const localRig = resolveLocalRigTransform();
    if (isAlive(localRig)) {
      try { if (tf.handle.equals(localRig.handle)) return true; } catch (_) { }
    }
    try {
      const go = tf.method("get_gameObject").invoke();
      if (isAlive(go)) {
        const nm = go.method("get_name") ? String(go.method("get_name").invoke()) : "";
        if (/localplayer|@home|moddex/i.test(nm)) return true;
      }
    } catch (_) { }
    return false;
  }

  function applyPullMod() {
    if (pullRigClasses.length === 0) initPullClasses();
    const center = getPlayerPosition();
    let target = center;
    try { target = Vector3.method("op_Addition", 2).invoke(center, [0, -0.35, 0]); } catch (_) { }
    const tgtArr = vecToArr(target);
    if (!tgtArr) return;
    const seen: any[] = [];
    let moved = 0;
    for (const cls of pullRigClasses) {
      for (const inst of getInstancesOfClass(cls)) {
        let tf: any = null;
        try { tf = inst.method("get_transform").invoke(); } catch (_) { continue; }
        if (!isAlive(tf) || isLocalRigTransform(tf)) continue;
        let dup = false;
        for (const s of seen) {
          try { if (s.handle.equals(tf.handle)) { dup = true; break; } } catch (_) { }
        }
        if (dup) continue;
        seen.push(tf);
        try {
          const cur = tf.method("get_position").invoke();
          const curArr = vecToArr(cur);
          if (!curArr) continue;
          const dist = Math.hypot(tgtArr[0] - curArr[0], tgtArr[1] - curArr[1], tgtArr[2] - curArr[2]);
          if (dist < 0.55 || dist > 120) continue;
          const t = Math.min(1, Math.max(0.05, deltaTime * 5));
          const newPos = Vector3.method("Lerp", 3).invoke(cur, target, t);
          tf.method("set_position").invoke(newPos);
          moved++;
        } catch (_) { }
      }
    }
    if (moved > 0 && Date.now() - lastPullLog > 4000) {
      lastPullLog = Date.now();
      console.log("[Moddex] Pull Mod moved " + moved + " rig(s)");
    }
  }
  //#endregion

  function applyFly() {
    if (!rightSecondary) return;
    if (!isAlive(rightHandTransform)) resolvePoseTransforms();
    if (!isAlive(rightHandTransform)) return;
    if (!isAlive(rigidbody)) resolveRigidbody();
    let forward: number[] = null;
    try { forward = vecToArr(rightHandTransform.method("get_forward").invoke()); } catch (_) { }
    if (!forward) return;
    if (isAlive(rigidbody)) {
      try {
        const dir = rightHandTransform.method("get_forward").invoke();
        const vel = Vector3.method("op_Multiply", 2).invoke(dir, flyspeed);
        rigidbody.method("set_velocity").invoke(vel);
        return;
      } catch (_) { }
    }
    try {
      const root = isAlive(playerRootTransform) ? playerRootTransform : rightHandTransform;
      if (!isAlive(root)) return;
      const cur = root.method("get_position").invoke();
      const offset = [forward[0] * flyspeed * deltaTime, forward[1] * flyspeed * deltaTime, forward[2] * flyspeed * deltaTime];
      const newPos = Vector3.method("op_Addition", 2).invoke(cur, offset);
      root.method("set_position").invoke(newPos);
    } catch (_) { }
  }
  //#endregion

  //#region Rig
  function getRigRoot(): any {
    for (const e of gameClasses) {
      if (!/rig|avatar/i.test(e.lower)) continue;
      if (/controller|manager|data|settings|loader|builder|spawner/i.test(e.lower)) continue;
      const insts = getInstancesOfClass(e.klass);
      if (insts.length > 0) {
        try {
          const tf = insts[0].method("get_transform").invoke();
          if (isAlive(tf)) return tf;
        } catch (_) { }
      }
    }
    for (const cls of poseCandidateClasses) {
      for (const inst of getInstancesOfClass(cls)) {
        for (const f of classFieldEntries(cls)) {
          let fn = "";
          try { fn = String(f.name || ""); } catch (_) { continue; }
          if (!/rig|avatar|body/i.test(fn)) continue;
          try {
            const tf = valueToTransform(inst.field(fn).value);
            if (isAlive(tf)) return tf;
          } catch (_) { }
        }
      }
    }
    resolvePoseTransforms();
    return isAlive(playerRootTransform) ? playerRootTransform : null;
  }

  function setScale(scale: number) {
    const root = getRigRoot();
    if (!isAlive(root)) { console.log("[Moddex] Rig root not found for scale"); return; }
    try {
      root.method("set_localScale").invoke([scale, scale, scale]);
      console.log("[Moddex] Rig scale set to " + scale);
    } catch (e) { console.log("[Moddex] Scale error: " + e); }
  }

  function setArmScale(scale: number) {
    resolvePoseTransforms();
    let found = 0;
    const transforms = getAllTransforms();
    for (const tf of transforms) {
      const nm = transformName(tf).toLowerCase();
      if (!nm) continue;
      if (!/(left.*(hand|arm)|(hand|arm).*left|right.*(hand|arm)|(hand|arm).*right)/.test(nm)) continue;
      // Do not scale the hand transforms that hold the menu.
      try {
        if (isAlive(leftHandTransform) && tf.handle.equals(leftHandTransform.handle)) continue;
        if (isAlive(rightHandTransform) && tf.handle.equals(rightHandTransform.handle)) continue;
      } catch (_) { }
      try {
        tf.method("set_localScale").invoke([scale, scale, scale]);
        found++;
      } catch (_) { }
    }
    console.log("[Moddex] Arm scale " + scale + " applied to " + found + " transforms");
  }

  function setInvisibility(invisible: boolean) {
    const root = getRigRoot();
    if (!isAlive(root)) { console.log("[Moddex] Rig root not found for invisibility"); return; }
    try {
      const go = root.method("get_gameObject").invoke();
      const renderers = go.method("GetComponentsInChildren", 1).inflate(Renderer).invoke(true);
      if (renderers) {
        for (let i = 0; i < renderers.length; i++) {
          try { renderers.get(i).method("set_enabled").invoke(!invisible); } catch (_) { }
        }
      }
      console.log("[Moddex] Rig visibility: " + (invisible ? "invisible" : "visible"));
    } catch (e) { console.log("[Moddex] Invisibility error: " + e); }
  }
  //#endregion

  //#region PlayFab bots
  let playfabBots: { obj: any; phase: number; index: number; local: boolean }[] = [];
  let playfabBotPrefab: string = null;
  const PLAYFAB_BOT_LIMIT = 3;
  const PLAYFAB_BOT_PREFABS = [
    "PlayFabBot",
    "Bot",
    "BotPrefab",
    "PlayerBot",
    "NPC",
    "NPCPrefab",
    "Gorilla",
    "GorillaPlayer",
    "Monkey",
    "TacticalTagger",
    "TacticalMonke",
    "NetworkPlayer",
    "Player"
  ];

  function destroyPlayfabBot(bot: any) {
    if (!bot || !bot.obj || !isAlive(bot.obj)) return;
    if (bot.local) {
      try { Destroy(bot.obj); } catch (_) { }
    } else {
      photonDestroy(bot.obj);
    }
    try { sendAllOutgoing(); } catch (_) { }
  }

  function spawnLocalRigClone(pos: any): any {
    try {
      const rigRoot = getRigRoot();
      if (!isAlive(rigRoot)) return null;
      const srcGo = rigRoot.method("get_gameObject").invoke();
      if (!isAlive(srcGo)) return null;
      let clone: any = null;
      try { clone = Object.method("Instantiate", 1).invoke(srcGo); } catch (_) { }
      if (!isAlive(clone)) {
        try { clone = Object.method("Instantiate", 1).invoke(srcGo, pos, identityQuaternion); } catch (_) { }
      }
      if (!isAlive(clone)) return null;
      try {
        const tf = clone.method("get_transform").invoke();
        tf.method("set_position").invoke(pos);
      } catch (_) { }
      return clone;
    } catch (_) { return null; }
  }

  function spawnPlayfabBot() {
    playfabBots = playfabBots.filter(function (b) { return b && isAlive(b.obj); });
    if (playfabBots.length >= PLAYFAB_BOT_LIMIT) {
      console.log("[Moddex] PlayFab bot limit reached (3 bots max)");
      return;
    }
    const center = getPlayerPosition();
    const index = playfabBots.length;
    const phase = (Math.PI * 2 / 3) * index;
    const spawnOffset = [Math.cos(phase) * 1.6, 0.45, Math.sin(phase) * 1.6];
    const pos = Vector3.method("op_Addition", 2).invoke(center, spawnOffset);
    const candidates = playfabBotPrefab ? [playfabBotPrefab] : PLAYFAB_BOT_PREFABS;
    let spawned: any = null;
    let usedName = "";
    for (const name of candidates) {
      const obj = photonPrefabInstantiate(name, pos, identityQuaternion);
      if (isAlive(obj)) {
        spawned = obj;
        usedName = name;
        break;
      }
    }
    let local = false;
    if (!isAlive(spawned)) {
      spawned = spawnLocalRigClone(pos);
      if (isAlive(spawned)) {
        usedName = "local rig clone";
        local = true;
      }
    }
    if (!isAlive(spawned)) {
      console.log("[Moddex] No PlayFab bot prefab found");
      return;
    }
    if (!local) playfabBotPrefab = usedName;
    playfabBots.push({ obj: spawned, phase: phase, index: index, local: local });
    try { sendAllOutgoing(); } catch (_) { }
    console.log("[Moddex] PlayFab bot created (" + playfabBots.length + "/3) with prefab " + usedName);
  }

  function removePlayfabBot() {
    for (let i = playfabBots.length - 1; i >= 0; i--) {
      if (playfabBots[i] && isAlive(playfabBots[i].obj)) {
        destroyPlayfabBot(playfabBots[i]);
        playfabBots.splice(i, 1);
        console.log("[Moddex] PlayFab bot removed (" + playfabBots.length + "/3)");
        return;
      }
      playfabBots.splice(i, 1);
    }
    console.log("[Moddex] No PlayFab bots to remove");
  }

  function removeAllPlayfabBots() {
    for (let i = playfabBots.length - 1; i >= 0; i--) {
      if (playfabBots[i]) destroyPlayfabBot(playfabBots[i]);
    }
    playfabBots = [];
    console.log("[Moddex] All PlayFab bots removed");
  }

  function updatePlayfabBots() {
    if (playfabBots.length === 0) return;
    const center = getPlayerPosition();
    for (let i = playfabBots.length - 1; i >= 0; i--) {
      const bot = playfabBots[i];
      if (!bot || !isAlive(bot.obj)) {
        playfabBots.splice(i, 1);
        continue;
      }
      try {
        const angle = time * 1.3 + bot.phase;
        const radius = 1.7 + 0.15 * i;
        const height = 0.45 + 0.25 * Math.sin(time * 2.2 + i * 1.3);
        const pos = Vector3.method("op_Addition", 2).invoke(center, [Math.cos(angle) * radius, height, Math.sin(angle) * radius]);
        const tf = getTransform(bot.obj);
        if (!isAlive(tf)) continue;
        tf.method("set_position").invoke(pos);
        try {
          const look = Vector3.method("op_Subtraction", 2).invoke(center, pos);
          const rot = Quaternion.method("LookRotation", 1).invoke(look);
          tf.method("set_rotation").invoke(rot);
        } catch (_) { }
      } catch (_) { }
    }
  }
  //#endregion

  //#region Replay recording
  let replayRecording = false;
  let replayFrames: number[][] = [];
  let replayStartMs = 0;
  let replayStartWall = "";
  let replayLastSampleAt = 0;
  let replaySavedPath = "";
  const REPLAY_FPS = 20;
  const REPLAY_INTERVAL = 1000 / REPLAY_FPS;
  const REPLAY_MAX_FRAMES = 36000; // 30 minutes at 20 fps
  const REPLAY_FORMAT = "moddex-replay";

  function getTransformPose(tf: any): { p: number[]; f: number[] } {
    if (!isAlive(tf)) return null;
    try {
      const pos = vecToArr(tf.method("get_position").invoke());
      if (!pos) return null;
      let fwd: number[] = null;
      try { fwd = vecToArr(tf.method("get_forward").invoke()); } catch (_) { }
      return { p: pos, f: fwd || [0, 0, 1] };
    } catch (_) { return null; }
  }

  function startReplayRecording() {
    resolvePoseTransforms(true);
    replayFrames = [];
    replayStartMs = Date.now();
    replayLastSampleAt = 0;
    replayStartWall = new Date().toISOString();
    replaySavedPath = "";
    replayRecording = true;
    console.log("[Moddex] Recording started");
  }

  function updateReplayRecording() {
    if (!replayRecording) return;
    const now = Date.now();
    const elapsed = now - replayStartMs;
    if (elapsed - replayLastSampleAt < REPLAY_INTERVAL) return;
    replayLastSampleAt = elapsed;

    if (!isAlive(headTransform) || !isAlive(leftHandTransform) || !isAlive(rightHandTransform)) {
      resolvePoseTransforms(true);
    }
    const headPose = getTransformPose(headTransform) || getTransformPose(playerRootTransform);
    if (!headPose) return;
    const leftPose = getTransformPose(leftHandTransform) || headPose;
    const rightPose = getTransformPose(rightHandTransform) || headPose;
    const t = Math.round(elapsed) / 1000;
    replayFrames.push([
      t,
      headPose.p[0], headPose.p[1], headPose.p[2],
      headPose.f[0], headPose.f[1], headPose.f[2],
      leftPose.p[0], leftPose.p[1], leftPose.p[2],
      rightPose.p[0], rightPose.p[1], rightPose.p[2]
    ]);
    if (replayFrames.length >= REPLAY_MAX_FRAMES) {
      console.log("[Moddex] Replay reached max length; saving");
      stopReplayRecording();
    }
  }

  function saveReplayFile(fileName: string, content: string): string {
    const dirs = ["/storage/emulated/0/Download/ModdexReplay", "/sdcard/Download/ModdexReplay"];
    try {
      const File = Java.use("java.io.File");
      const FileOutputStream = Java.use("java.io.FileOutputStream");
      const JString = Java.use("java.lang.String");
      for (const dir of dirs) {
        try {
          const dirFile = File.$new(dir);
          if (!dirFile.exists()) dirFile.mkdirs();
          if (!dirFile.exists()) continue;
          const outFile = File.$new(dir + "/" + fileName);
          const out = FileOutputStream.$new(outFile);
          const bytes = JString.$new(content).getBytes("UTF-8");
          out.write(bytes);
          out.flush();
          out.close();
          return dir + "/" + fileName;
        } catch (e) {
          console.log("[Moddex] Replay write error in " + dir + ": " + e);
        }
      }
    } catch (e) {
      console.log("[Moddex] Replay Java writer unavailable: " + e);
    }
    return "(not saved)";
  }

  function stopReplayRecording() {
    if (!replayRecording && replayFrames.length === 0) {
      console.log("[Moddex] No replay is recording");
      return;
    }
    replayRecording = false;
    if (replayFrames.length === 0) {
      console.log("[Moddex] Replay is empty");
      return;
    }
    const duration = replayFrames[replayFrames.length - 1][0];
    const payload = {
      format: REPLAY_FORMAT,
      version: 1,
      game: "Tactical Tag",
      created: replayStartWall || new Date().toISOString(),
      fps: REPLAY_FPS,
      duration: duration,
      frameFormat: ["t", "hx", "hy", "hz", "fx", "fy", "fz", "lx", "ly", "lz", "rx", "ry", "rz"],
      frames: replayFrames
    };
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fileName = "tactical-" + stamp + ".moddexreplay";
    const json = JSON.stringify(payload);
    const path = saveReplayFile(fileName, json);
    replaySavedPath = path;
    replayFrames = [];
    console.log("[Moddex] Replay saved (" + duration.toFixed(1) + "s) to " + path);
  }
  //#endregion

  function kickAll() {
    if (!PhotonNetworkClass) { console.log("[Moddex] Photon not found"); return; }
    try {
      const others = photonMethod("get_PlayerListOthers", 0);
      if (others) {
        const len = others.length;
        for (let i = 0; i < len; i++) {
          const player = others.get ? others.get(i) : others[i];
          if (!isAlive(player)) continue;
          tryInvokePhoton("CloseConnection", [player]);
          tryInvokePhoton("DestroyPlayerObjects", [player]);
          try {
            const room = photonMethod("get_CurrentRoom", 0);
            if (isAlive(room)) tryInvokeMethod(room, "RemovePlayer", player);
          } catch (_) { }
        }
      }
    } catch (e) {
      console.log("[Moddex] Kick all: " + e);
    }
    sendAllOutgoing();
  }

  function setMasterClient() {
    if (!PhotonNetworkClass) return;
    try {
      const local = photonMethod("get_LocalPlayer", 0);
      if (isAlive(local)) tryInvokePhoton("SetMasterClient", [local]);
      console.log("[Moddex] Set master client requested");
    } catch (e) { console.log("[Moddex] Set master failed: " + e); }
  }

  function startIntro() {
    try {
      if (!menu) return;
      const canvasObject = createObject(zeroVector, identityQuaternion, oneVector, 3, [0, 0, 0, 0], getTransform(menu));
      const canvas = addComponent(canvasObject, Canvas);
      Destroy(getComponent(canvasObject, BoxCollider));
      const canvasScaler = addComponent(canvasObject, CanvasScaler);
      addComponent(canvasObject, GraphicRaycaster);
      if (canvas) {
        try {
          canvas.method("set_renderMode").invoke(2);
          canvasScaler.method("set_dynamicPixelsPerUnit").invoke(1000.0);
        } catch (_) { }
      }
      introTextObj = renderMenuText(canvasObject, "<b>Moddex Tactical Tag CLI</b>", [0.0, 0.95, 0.3, 1.0], [0.11, 0, -0.02], [1.1, 0.2]);
      introStartTime = time;
      introPlaying = true;
      console.log("[Moddex] Intro animation started");
    } catch (e) {
      introPlaying = false;
      console.log("[Moddex] Intro error: " + e);
    }
  }

  function updateIntro() {
    if (!introPlaying) return;
    const elapsed = time - introStartTime;
    const duration = 2.4;
    if (!isAlive(introTextObj) || elapsed > duration) {
      introPlaying = false;
      introTextObj = null;
      return;
    }
    const t = elapsed / duration;
    let scale = 1.0;
    if (t < 0.35) {
      scale = 0.2 + (t / 0.35) * 0.95;
    } else if (t < 0.75) {
      scale = 1.15 + 0.15 * Math.sin((t - 0.35) * 18);
    } else {
      scale = 1.15 - (t - 0.75) * 0.7;
    }
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 10);
    const color = [0.1 + 0.85 * pulse, 0.95 * (1 - pulse), 0.15 + 0.1 * (1 - pulse), 1.0];
    try {
      getTransform(introTextObj).method("set_localScale").invoke([scale, scale, scale]);
      introTextObj.method("set_color").invoke(color);
    } catch (_) { }
  }

  function openUrl(url: string) {
    try {
      Application.method("OpenURL", 1).invoke(Il2Cpp.string(url));
      console.log("[Moddex] Opened URL: " + url);
    } catch (e) {
      console.log("[Moddex] URL error: " + e);
    }
  }
  //#endregion

  interface ButtonInfoConfig {
    buttonText: string;
    method?: () => void;
    enableMethod?: () => void;
    disableMethod?: () => void;
    keepOn?: boolean;
    enabled?: boolean;
  }

  class ButtonInfo {
    buttonText: string;
    method?: () => void;
    enableMethod?: () => void;
    disableMethod?: () => void;
    keepOn: boolean;
    enabled: boolean;

    constructor(config: ButtonInfoConfig) {
      this.buttonText = config.buttonText;
      this.method = config.method;
      this.enableMethod = config.enableMethod;
      this.disableMethod = config.disableMethod;
      this.keepOn = config.keepOn ?? true;
      this.enabled = config.enabled ?? false;
    }
  }

  let currentCategory = 0;
  let currentPage = 0;

  const REPLAY_EDITOR_URL = "https://notfexz.github.io/moddex/replay/";

  const buttons: ButtonInfo[][] = [
    [
      // Main [0]
      new ButtonInfo({ buttonText: "Movement", method: () => { currentCategory = 3; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "Rig", method: () => { currentCategory = 4; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "Cosmetics", method: () => { currentCategory = 5; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "Shiny Rocks", method: () => { currentCategory = 6; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "PlayFab", method: () => { currentCategory = 7; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "Replay", method: () => { currentCategory = 8; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "OP", method: () => { currentCategory = 9; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "Settings", method: () => { currentCategory = 2; currentPage = 0; }, keepOn: false }),
      new ButtonInfo({ buttonText: "Info", method: () => { currentCategory = 10; currentPage = 0; }, keepOn: false }),
    ],

    [ // Hidden [1]
      new ButtonInfo({
        buttonText: "Leave",
        method: () => { tryInvokePhoton("LeaveRoom", [true]); },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Home",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "PreviousPage",
        method: () => {
          const lastPage = Math.ceil(buttons[currentCategory].length / 6) - 1;
          currentPage--;
          if (currentPage < 0) currentPage = lastPage;
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "NextPage",
        method: () => {
          const lastPage = Math.ceil(buttons[currentCategory].length / 6) - 1;
          currentPage++;
          currentPage %= lastPage + 1;
        },
        keepOn: false,
      }),
    ],

    [ // Settings [2]
      new ButtonInfo({
        buttonText: "Fly Speed+",
        method: () => { flyspeed += 1; reloadMenu(); },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Fly Speed-",
        method: () => { flyspeed -= 1; reloadMenu(); },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Platform Color",
        method: () => {
          plater = (plater + 1) % platColors.length;
          platColor = platColors[plater];
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Movement [3]
      new ButtonInfo({
        buttonText: "Fly",
        method: () => applyFly(),
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Mosa Speed",
        enableMethod: () => enableMosaSpeed(),
        disableMethod: () => disableMosaSpeed(),
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Pull Mod",
        enableMethod: () => { pullModEnabled = true; initPullClasses(); console.log("[Moddex] Pull Mod enabled"); },
        disableMethod: () => { pullModEnabled = false; console.log("[Moddex] Pull Mod disabled"); },
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Platforms [G]",
        method: () => Platforms(),
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "No Clip",
        method: () => {
          if (rightTrigger && !previousNoclipKey) toggleColliders(false);
          if (!rightTrigger && previousNoclipKey) toggleColliders(true);
          previousNoclipKey = rightTrigger;
        },
        disableMethod: () => {
          try { toggleColliders(true); } catch (_) { }
          previousNoclipKey = false;
        },
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Rig [4]
      new ButtonInfo({ buttonText: "Giant", method: () => setScale(5.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Tiny", method: () => setScale(0.1), keepOn: false }),
      new ButtonInfo({ buttonText: "Normal Size", method: () => setScale(1.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Big Arms", method: () => setArmScale(5.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Tiny Arms", method: () => setArmScale(0.1), keepOn: false }),
      new ButtonInfo({ buttonText: "Normal Arms", method: () => setArmScale(1.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Invisible", method: () => setInvisibility(true), keepOn: false }),
      new ButtonInfo({ buttonText: "Visible", method: () => setInvisibility(false), keepOn: false }),
      new ButtonInfo({ buttonText: "Back", method: () => { currentCategory = 0; currentPage = 0; }, keepOn: false }),
    ],

    [ // Cosmetics [5]
      new ButtonInfo({
        buttonText: "Give All Cosmetics",
        method: () => giveAllCosmetics(),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Shiny Rocks [6]
      new ButtonInfo({
        buttonText: "Infinite Shiny Rocks",
        enableMethod: () => {
          infiniteShinyRocksEnabled = true;
          applyShinyRocks(SHINY_BIG, true);
        },
        disableMethod: () => { infiniteShinyRocksEnabled = false; },
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Give 1,000,000 Shiny Rocks",
        method: () => applyShinyRocks(1000000, true),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Give 100,000 Shiny Rocks",
        method: () => applyShinyRocks(100000, true),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // PlayFab [7]
      new ButtonInfo({
        buttonText: "Create Bot",
        method: () => spawnPlayfabBot(),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Remove Bot",
        method: () => removePlayfabBot(),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Remove All Bots",
        method: () => removeAllPlayfabBots(),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Replay [8]
      new ButtonInfo({
        buttonText: "Record Replay",
        enableMethod: () => startReplayRecording(),
        disableMethod: () => stopReplayRecording(),
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Replay Editor",
        method: () => openUrl(REPLAY_EDITOR_URL),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Saves .moddexreplay",
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // OP [9]
      new ButtonInfo({
        buttonText: "Set Master",
        method: () => setMasterClient(),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Kick All",
        method: () => kickAll(),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Anticheat Bypass",
        enableMethod: () => enableAnticheatBypass(),
        disableMethod: () => { },
        keepOn: true,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Info [10]
      new ButtonInfo({
        buttonText: "Website",
        method: () => openUrl("https://notfexz.github.io/moddex/"),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Replay Editor",
        method: () => openUrl(REPLAY_EDITOR_URL),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Made with Freebuff",
        method: () => openUrl("https://freebuff.com"),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Owner",
        method: () => { currentCategory = 11; currentPage = 0; },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Version " + clientVersion,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Made for Tactical Tag",
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Owner [11]
      new ButtonInfo({
        buttonText: "GitHub",
        method: () => openUrl("https://notfexz.github.io"),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "stripes.lol",
        method: () => openUrl("https://stripes.lol/fexz"),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back to Info",
        method: () => { currentCategory = 10; currentPage = 0; },
        keepOn: false,
      }),
    ],
  ];

  const buttonMap: Map<string, ButtonInfo> = new Map();
  buttons.flat().forEach(button => {
    buttonMap.set(button.buttonText, button);
  });

  function getIndex(buttonText: string): ButtonInfo {
    return buttonMap.get(buttonText);
  }

  if (GorillaReportButton) {
    try {
      const ButtonActivation = GorillaReportButton.method("OnTriggerEnter", 1) || GorillaReportButton.method("OnTriggerEnter");
      ButtonActivation.implementation = function (collider) {
        const rawName = this.method("get_name").invoke().toString();

        if (rawName.length > 1 && rawName[1] == "@") {
          if (collider.handle.equals(referenceCollider.handle)) {
            const goName = rawName.substring(2, rawName.length - 1);
            const _time = Time.method("get_time").invoke();

            if (_time > buttonClickDelay) {
              buttonClickDelay = _time + 0.2;

              const button = getIndex(goName);
              if (button) {
                if (button.keepOn) {
                  button.enabled = !button.enabled;

                  if (button.enabled) {
                    button.enableMethod?.();
                  } else {
                    button.disableMethod?.();
                  }
                } else {
                  button.method?.();
                }

                reloadMenu();
                playButtonSound();
              }
            }
          }
          return;
        }

        try {
          return this.method("OnTriggerEnter", 1).invoke(collider);
        } catch (_) {
          return this.method("OnTriggerEnter").invoke(collider);
        }
      };
    } catch (e) {
      console.log("[Moddex] Button hook error: " + e);
    }
  } else {
    console.log("[Moddex] Button trigger class not found; menu buttons may not respond");
  }

  if (!UpdateHookClass) {
    console.log("[Moddex] No LateUpdate class found. Menu stopped.");
    return;
  }

  const LateUpdate = UpdateHookClass.method("LateUpdate");
  if (!LateUpdate) {
    console.log("[Moddex] LateUpdate method not found. Menu stopped.");
    return;
  }

  console.log("[Moddex] Installing LateUpdate hook");
  LateUpdate.implementation = function () {
    OVRInputHandler.update();

    leftPrimary = OVRInputHandler.leftControllerPrimaryButton;
    leftSecondary = OVRInputHandler.leftControllerSecondaryButton;
    rightPrimary = OVRInputHandler.rightControllerPrimaryButton;
    rightSecondary = OVRInputHandler.rightControllerSecondaryButton;

    leftGrab = OVRInputHandler.leftGrab;
    rightGrab = OVRInputHandler.rightGrab;

    leftTrigger = OVRInputHandler.leftControllerTriggerButton;
    rightTrigger = OVRInputHandler.rightControllerTriggerButton;

    deltaTime = Time.method("get_deltaTime").invoke();
    time = Time.method("get_time").invoke();

    if (!isAlive(leftHandTransform) || !isAlive(rightHandTransform) || !isAlive(headTransform)) {
      try { resolvePoseTransforms(true); } catch (_) { }
    }

    if (infiniteShinyRocksEnabled) {
      try { applyInfiniteShinyRocks(); } catch (e) { }
    }
    if (mosaSpeedEnabled) {
      try { applyMosaSpeed(); } catch (e) { }
    }
    if (pullModEnabled) {
      try { applyPullMod(); } catch (e) { }
    }
    if (replayRecording) {
      try { updateReplayRecording(); } catch (e) { }
    }
    if (playfabBots.length > 0) {
      try { updatePlayfabBots(); } catch (e) { }
    }

    if (leftPrimary && !previousMenuButton) {
      menuOpenByButton = !menuOpenByButton;
      if (menuOpenByButton && !introPlayed) {
        introPlayed = true;
        introPending = true;
      }
    }
    previousMenuButton = leftPrimary;

    if (menuOpenByButton) {
      if (menu == null) {
        resolvePoseTransforms();
        renderMenu();
      } else {
        recenterMenu();
      }
    } else {
      if (menu != null) {
        Destroy(menu);
        menu = null;
      }
    }

    if (introPending && menu != null) {
      introPending = false;
      startIntro();
    }
    try { updateIntro(); } catch (e) { }

    if (menu == null) {
      if (reference != null) {
        Destroy(reference);
        reference = null;
        referenceCollider = null;
      }
    } else {
      if (reference == null) {
        renderReference();
      }
    }

    buttons.flat()
      .filter(button => button.enabled)
      .forEach(button => {
        if (button.method) {
          try {
            button.method();
          } catch (error) {
            console.error(`Error executing method for button '${button.buttonText || 'unnamed'}':`, error);
          }
        }
      });

    return LateUpdate.invoke();
  };

  console.log(`Moddex Tactical Tag CLI ${clientVersion}\nCompiled ${new Date().toISOString()}`);
  } catch (moddexStartupError) {
    console.error("[Moddex] Startup error: " + moddexStartupError);
    try {
      if (moddexStartupError && (moddexStartupError as any).stack) console.error(String((moddexStartupError as any).stack));
    } catch (_) { }
    throw moddexStartupError;
  }
}, "main");
