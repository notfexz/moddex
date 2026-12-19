declare const Il2Cpp: any;
declare const console: any;
declare const System: any;
declare const XRNode: any;
declare const Random: any;
declare const UnityEngine: any;
const clientVersion = "1.0.0";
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
let menuName: string = "<b>Moddex Scary Baboon CLI</b>";
let themeIndex = 0;
class XRInputHandler {
  private InputDevices: any;
  private tryGetFeatureValue: any;
  private buttonStates: Map<string, boolean>;

  constructor() {
    this.InputDevices = Il2Cpp.domain
      .assembly("UnityEngine.XRModule")
      .image.class("UnityEngine.XR.InputDevices");

    this.tryGetFeatureValue = this.InputDevices.method("TryGetFeatureValue_bool", 3);
    this.buttonStates = new Map();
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
    try {
      const valuePtr = Il2Cpp.alloc(1);
      const feature = Il2Cpp.string(featureName);
      const success = this.tryGetFeatureValue.invoke(uint64(deviceId), feature, valuePtr);
      if (success) {
        return valuePtr.readU8() !== 0;
      }
    } catch (_) { }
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

Il2Cpp.perform(() => {
  const images = {
    "Assembly-CSharp": Il2Cpp.domain.assembly("Assembly-CSharp").image,
    "UnityEngine.CoreModule": Il2Cpp.domain.assembly("UnityEngine.CoreModule").image,
    "UnityEngine.PhysicsModule": Il2Cpp.domain.assembly("UnityEngine.PhysicsModule").image,
    "UnityEngine.UIModule": Il2Cpp.domain.assembly("UnityEngine.UIModule").image,
    "UnityEngine.UI": Il2Cpp.domain.assembly("UnityEngine.UI").image,
    "UnityEngine": Il2Cpp.domain.assembly("UnityEngine").image,
    "UnityEngine.TextRenderingModule": Il2Cpp.domain.assembly("UnityEngine.TextRenderingModule").image,
    "PhotonUnityNetworking": Il2Cpp.domain.assembly("PhotonUnityNetworking").image
  };
  const AssemblyCSharp = images["Assembly-CSharp"];
  const EnverGardenGame = Il2Cpp.domain.assembly("Enver.GardenGame").image;
  const UnityEngineCore = images["UnityEngine.CoreModule"];
  const UnityEnginePhysics = images["UnityEngine.PhysicsModule"];
  const UnityEngineUI = images["UnityEngine.UI"];
  const UnityEngineUIModule = images["UnityEngine.UIModule"];
  const UnityEngineTextRendering = images["UnityEngine.TextRenderingModule"];
  const PhotonUnityNetworking = images["PhotonUnityNetworking"];

  const GTPlayerClass = EnverGardenGame.class("GorillaLocomotion.PlayerBwah");
  const GorillaReportButton = EnverGardenGame.class("VirtualKeyboardButton");
  const PhotonNetwork = PhotonUnityNetworking.class("Photon.Pun.PhotonNetwork");
  const GTPlayer = GTPlayerClass.method("get_Instance").invoke();
  const GameObject = UnityEngineCore.class("UnityEngine.GameObject");
  const Object = UnityEngineCore.class("UnityEngine.Object");
  const Component = UnityEngineCore.class("UnityEngine.Component");
  const Vector3 = UnityEngineCore.class("UnityEngine.Vector3");
  const Quaternion = UnityEngineCore.class("UnityEngine.Quaternion");
  const Time = UnityEngineCore.class("UnityEngine.Time");
  const Resources = UnityEngineCore.class("UnityEngine.Resources");
  const Application = UnityEngineCore.class("UnityEngine.Application");
  const Renderer = UnityEngineCore.class("UnityEngine.Renderer");
  const Shader = UnityEngineCore.class("UnityEngine.Shader");
  const RectTransform = UnityEngineCore.class("UnityEngine.RectTransform");
  const MeshCollider = UnityEnginePhysics.class("UnityEngine.Collider");
  const BoxCollider = UnityEnginePhysics.class("UnityEngine.BoxCollider");
  const Collider = UnityEnginePhysics.class("UnityEngine.Collider");
  const Rigidbody = UnityEnginePhysics.class("UnityEngine.Rigidbody");
  const Physics = UnityEnginePhysics.class("UnityEngine.Physics");

  const Canvas = UnityEngineUIModule.class("UnityEngine.Canvas");
  const CanvasScaler = UnityEngineUI.class("UnityEngine.UI.CanvasScaler");
  const GraphicRaycaster = UnityEngineUI.class("UnityEngine.UI.GraphicRaycaster");
  const Text = UnityEngineUI.class("UnityEngine.UI.Text");
  const Font = UnityEngineTextRendering.class("UnityEngine.Font");
  const GorillaTagger = GTPlayer
  const NetworkPlayerSpawnerClass = EnverGardenGame.class("NetworkPlayerSpawner");
  const CropControllerClass = EnverGardenGame.class("Enver.Features.CropController");
  const PlantControllerClass = EnverGardenGame.class("Enver.Features.PlantController");
  const SeedControllerClass = EnverGardenGame.class("Enver.Features.SeedController");


  for (const field of GTPlayerClass.fields) {
    if (field.type.name == "UnityEngine.Rigidbody") {
      rigidbody = GTPlayer.field(field.name).value
    }
  }


  const UberShader = Shader.method("Find").invoke(Il2Cpp.string("Universal Render Pipeline/Lit"));
  const TextShader = Shader.method("Find").invoke(Il2Cpp.string("GUI/Text Shader"));

  const zeroVector = Vector3.field("zeroVector").value;
  const oneVector = Vector3.field("oneVector").value;
  const identityQuaternion = Quaternion.field("identityQuaternion").value;

  const leftHandTransform = GorillaTagger.field("leftHandTransform").value;
  const rightHandTransform = GorillaTagger.field("rightHandTransform").value;
  const headCollider = GorillaTagger.field("headCollider").value;
  let mutationName: string = "None";

  const OVRInputHandler = new XRInputHandler();

  const arial = Resources
    .method("GetBuiltinResource", 1)
    .inflate(Font)
    .invoke(Il2Cpp.string("Arial.ttf"));

  function Destroy(object) {
    Object.method("Destroy", 1).invoke(object);
  }


  function getComponent(obj: any, type) {
    return obj.method("GetComponent", 1).inflate(type).invoke();
  }

  function addComponent(obj: any, type) {
    return obj.method("AddComponent", 1).inflate(type).invoke();
  }

  function getComponentInParent(obj: any, type) {
    return obj.method("GetComponentInParent", 0).inflate(type).invoke();
  }


  function getTransform(obj: any) {
    return obj.method("get_transform").invoke();
  }

  function sendAllOutgoing() {
    PhotonNetwork.method("SendAllOutgoingCommands").invoke();
  }

  function hsl2Rgb(h, s, l) {
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [
      Math.round(255 * f(0)),
      Math.round(255 * f(8)),
      Math.round(255 * f(4))
    ];
  }
  function getSmoothColor() {
    hue = (hue + 0.5) % 360;
    const [r, g, b] = hsl2Rgb(hue, 100, 50);
    return { r: r / 255, g: g / 255, b: b / 255, a: 1.0 };
  }


  function makeVector3(x: number, y: number, z: number): any {
    const vec = Il2Cpp.domain
      .assembly("UnityEngine.CoreModule")
      .image
      .class("UnityEngine.Vector3")
      .alloc();
    vec.field("x").value = x;
    vec.field("y").value = y;
    vec.field("z").value = z;
    return vec;
  }

  function renderMenuText(
    canvasObject,
    text: string = "",
    color: [number, number, number, number] = [1, 1, 1, 1],
    pos = zeroVector,
    size = oneVector
  ) {
    const title = addComponent(createObject(zeroVector, identityQuaternion, oneVector, 3, [0, 0, 0, 0], getTransform(canvasObject)), Text);
    getComponent(title, BoxCollider).method("set_isTrigger").invoke(true);
    title.method("set_text").invoke(Il2Cpp.string(text));
    title.method("set_font").invoke(arial);
    title.method("set_fontSize").invoke(1);
    title.method("set_color").invoke(color);
    title.method("set_fontStyle").invoke(3);
    title.method("set_alignment").invoke(4);
    title.method("set_resizeTextForBestFit").invoke(true);
    title.method("set_resizeTextMinSize").invoke(0);

    const rectTransform = getComponent(title, RectTransform);
    rectTransform.method("set_sizeDelta").invoke(size);
    rectTransform.method("set_position").invoke(pos);
    rectTransform.method("set_rotation").invoke(Quaternion.method("Euler").invoke(180.0, 90.0, 90.0))
    return title
  }
  function createObject(
    pos = zeroVector,
    rot = identityQuaternion,
    scale = oneVector,
    primitiveType: number = 3,
    colorArr: [number, number, number, number] = [1, 1, 1, 1],
    parent = null
  ) {
    const obj = GameObject.method("CreatePrimitive").invoke(primitiveType);

    const renderer = getComponent(obj, Renderer);

    if (colorArr[3] == 0) {
      renderer.method("set_enabled").invoke(false);
    } else {
      const material = renderer.method("get_material").invoke();
      material.method("set_shader").invoke(UberShader);
      material.method("set_color").invoke(colorArr);
    }

    const transform = getTransform(obj);
    if (parent != null) {
      transform.method("SetParent", 2).invoke(parent, false);
    }

    transform.method("set_position").invoke(pos);
    transform.method("set_rotation").invoke(rot);
    transform.method("set_localScale").invoke(scale);

    return obj;
  }

  function renderMenu() {
    menu = createObject(zeroVector, identityQuaternion, [0.1, 0.3, 0.3825], 3, [0, 0, 0, 0]);
    Destroy(getComponent(menu, BoxCollider))

    const menuBackground = createObject([0.1, 0, 0], identityQuaternion, [0.1, 0.86, 0.7], 3, bgColor, getTransform(menu))
    Destroy(getComponent(menuBackground, BoxCollider))

    const canvasObject = createObject(zeroVector, identityQuaternion, oneVector, 3, [0, 0, 0, 0], getTransform(menu));
    const canvas = addComponent(canvasObject, Canvas);
    Destroy(getComponent(canvasObject, BoxCollider))

    const canvasScaler = addComponent(canvasObject, CanvasScaler);
    addComponent(canvasObject, GraphicRaycaster);
    canvas.method("set_renderMode").invoke(2);
    canvasScaler.method("set_dynamicPixelsPerUnit").invoke(1000.0);

    const homeButton = createObject([0.1, -0.06, 0.205], identityQuaternion, [0.09, 0.2682, 0.075], 3, buttonColor, getTransform(menu));
    homeButton.method("set_name").invoke(Il2Cpp.string("@Home"));

    addComponent(homeButton, GorillaReportButton);
    getComponent(homeButton, BoxCollider).method("set_isTrigger").invoke(true);

    renderMenuText(canvasObject, "Home", buttonTextColor, [0.105, -0.06, 0.205], [0.15, 0.15]);

    const leaveButton = createObject([0.1, 0.06, 0.205], identityQuaternion, [0.09, 0.2682, 0.075], 3, buttonColor, getTransform(menu));
    leaveButton.method("set_name").invoke(Il2Cpp.string("@Leave"));

    addComponent(leaveButton, GorillaReportButton);
    getComponent(leaveButton, BoxCollider).method("set_isTrigger").invoke(true);

    renderMenuText(canvasObject, "Leave", buttonTextColor, [0.105, 0.06, 0.205], [0.15, 0.15]);

    renderMenuText(canvasObject, menuName + `  <color=#FFBEC4>${currentPage + 1}</color>`, textColor, [0.11, 0, 0.155], [1, .1]);
    {
      const pageButton = createObject([0.1, 0.17, 0], identityQuaternion, [0.09, 0.15, 0.58], 3, buttonColor, getTransform(menu));
      pageButton.method("set_name").invoke(Il2Cpp.string("@PreviousPage"));


      addComponent(pageButton, GorillaReportButton);
      getComponent(pageButton, BoxCollider).method("set_isTrigger").invoke(true);
      renderMenuText(canvasObject, "<", buttonTextColor, [0.11, 0.17, 0], [1, 0.1]);
    }

    {
      const pageButton = createObject([0.1, -0.17, 0], identityQuaternion, [0.09, 0.15, 0.58], 3, buttonColor, getTransform(menu));
      pageButton.method("set_name").invoke(Il2Cpp.string("@NextPage"));


      addComponent(pageButton, GorillaReportButton);
      getComponent(pageButton, BoxCollider).method("set_isTrigger").invoke(true);
      renderMenuText(canvasObject, ">", buttonTextColor, [0.11, -0.17, 0], [1, 0.1]);
    }

    let i = 0;
    const targetMods = buttons[currentCategory]
      .slice(currentPage * 6)
      .slice(0, 6);

    targetMods.forEach((buttonData) => {
      const button = createObject([0.105, 0, 0.11 - (i * 0.04)], identityQuaternion, [0.09, 0.8, 0.08], 3, buttonColor, getTransform(menu));
      button.method("set_name").invoke(Il2Cpp.string("@" + buttonData.buttonText));

      addComponent(button, GorillaReportButton);
      getComponent(button, BoxCollider).method("set_isTrigger").invoke(true);
      renderMenuText(canvasObject, buttonData.buttonText, buttonData.enabled ? textColor : buttonTextColor, [0.11, 0, 0.11 - (i * 0.04)], [1, 0.1]);
      updateButtonColor(button, buttonData);
      i++;
    });

    recenterMenu();
  }

  function renderReference() {
    reference = createObject(zeroVector, identityQuaternion, [0.01, 0.01, 0.01], 0, bgColor2, rightHandTransform)
    referenceCollider = getComponent(reference, Collider);
    referenceCollider.method("set_isTrigger").invoke(true);

    getTransform(reference).method("set_localPosition").invoke([0.01, 0, 0.2]);
    reference.method("set_layer").invoke(2);
    addComponent(reference, Rigidbody).method("set_isKinematic").invoke(true);
  }

  let gunLocked = false;
  let lockTarget = null;
  let GunPointer = null;
  let GunLine = null;
  function renderGun(overrideLayerMask = null) {
    const StartPosition = rightHandTransform.method("get_position").invoke();
    const Direction = rightHandTransform.method("get_forward").invoke();

    const DirectionDivided = Vector3.method("op_Division").invoke(Direction, 4);
    const rayStartPosition = Vector3.method("op_Addition").invoke(StartPosition, DirectionDivided);

    const layerMask = overrideLayerMask || -3180559;

    const hits = Physics.method("RaycastAll", 4).invoke(
      rayStartPosition,  // origin (Vector3)
      Direction,         // direction (Vector3)
      512.0,            // maxDistance (float)
      layerMask         // layerMask (int)
    );

    let finalDistance = Infinity;
    let finalRay = null;
    for (const hit of hits) {
      const distance = Vector3.method("Distance").invoke(hit.method("get_point").invoke(), StartPosition);
      if (distance < finalDistance) {
        finalRay = hit;
        finalDistance = distance;
      }
    }

    let EndPosition;
    if (gunLocked) {
      EndPosition = getTransform(lockTarget).method("get_position").invoke();
    } else {
      EndPosition = finalRay.method("get_point").invoke();
    }

    if (Vector3.method("op_Equality").invoke(EndPosition, zeroVector)) {
      const farDirection = Vector3.method("op_Multiply").invoke(Direction, 512);
      EndPosition = Vector3.method("op_Addition").invoke(StartPosition, farDirection);
    }

    if (GunPointer == null) {
      GunPointer = createObject(EndPosition, identityQuaternion, [0.1, 0.1, 0.1], 0, [1, 1, 1, 1]);
    }

    GunPointer.method("SetActive").invoke(true);
    const pointerTransform = getTransform(GunPointer);
    pointerTransform.method("set_position").invoke(EndPosition);

    const PointerRenderer = getComponent(GunPointer, Renderer);
    const material = PointerRenderer.method("get_material").invoke();

    material.method("set_shader").invoke(TextShader);

    const pointerColor = (gunLocked || rightTrigger) ? buttonPressedColor : buttonColor;
    material.method("set_color").invoke(pointerColor);

    const collider = getComponent(GunPointer, Collider);
    if (collider != null) {
      Destroy(collider);
    }


    if (rightTrigger || gunLocked) {
      const Step = 10;
      for (let i = 1; i < (Step - 1); i++) {
        const t = i / (Step - 1);
        const Position = Vector3.method("Lerp").invoke(StartPosition, EndPosition, t);

        const randomValue = Math.random();
        let offset = zeroVector;

        if (randomValue > 0.75) {
          offset = [
            (Math.random() * 0.2) - 0.1,
            (Math.random() * 0.2) - 0.1,
            (Math.random() * 0.2) - 0.1
          ];
        }

      }

    }

    return { ray: finalRay, gunPointer: GunPointer };
  }

  function recenterMenu() {
    let menuPosition = leftHandTransform.method("get_position").invoke();
    let menuRotation = leftHandTransform.method("get_rotation").invoke();

    menuRotation = Quaternion.method("op_Multiply", 2).invoke(menuRotation, Quaternion.method("Euler").invoke(-45, 0, 0))

    const menuTransform = getTransform(menu);
    menuTransform.method("set_position").invoke(menuPosition);
    menuTransform.method("set_rotation").invoke(menuRotation);
  }

  function reloadMenu() {
    if (menu != null) {
      Object.method("Destroy", 1).invoke(menu);
      menu = null;
    }
  }

  function changeWeatherByKey(weatherName: string) {
    // Method 2: via WeatherActivator.ChangeWeatherByKey (calls ChangeWeatherByKeyRPC internally)
    const WeatherActivator = EnverGardenGame.class("Enver.Features.GameMods.PlayerMods.WeatherActivator");
    const instances = Il2Cpp.gc.choose(WeatherActivator) as any;

    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i] as any;
      if (!inst || inst.isNull()) continue;
      try {
        inst.method("ChangeWeatherByKey", 1).invoke(Il2Cpp.string(weatherName));
        console.log("[Weather] ChangeWeatherByKey called on instance " + i);
      } catch (e) {
        console.log("[Weather] Error: " + e);
      }
    }
  }

  function getModEffectInstances(): any[] {
    const NetworkedModEffect = EnverGardenGame.class("Enver.Features.GameMods.PlayerMods.NetworkedModEffect");
    return Il2Cpp.gc.choose(NetworkedModEffect) as any;
  }

  function setScale(scale: number) {
    const instances = getModEffectInstances();
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i] as any;
      if (!inst || inst.isNull()) continue;
      try {
        inst.method("SetScale", 1).invoke(scale);
      } catch (e) {
        console.log("[Scale] Error: " + e);
      }
    }
  }

  function setArmScale(scale: number) {
    const instances = getModEffectInstances();
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i] as any;
      if (!inst || inst.isNull()) continue;
      try {
        inst.method("SetArmScale", 1).invoke(scale);
      } catch (e) {
        console.log("[ArmScale] Error: " + e);
      }
    }
  }

  function setInvisibility(invisible: boolean) {
    const instances = getModEffectInstances();
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i] as any;
      if (!inst || inst.isNull()) continue;
      try {
        inst.method("SetInvisibility", 2).invoke(invisible, true);
      } catch (e) {
        console.log("[Invis] Error: " + e);
      }
    }
  }

  function addCurrency(amount: number) {
    try {
      const CurrencyManagerClass = EnverGardenGame.class("Enver.Features.CurrencyManager");
      const softCurrency = CurrencyManagerClass.method("get_SoftCurrency").invoke() as any;
      const hardCurrency = CurrencyManagerClass.method("get_HardCurrency").invoke() as any;

      if (!softCurrency || softCurrency.isNull()) {
        console.log("[Currency] SoftCurrency is null");
      } else {
        // AddCurrency takes a UInt64
        softCurrency.method("Enver.Features.ICurrencyHandler.AddCurrency", 1).invoke(amount);
      }
      if (hardCurrency && !hardCurrency.isNull()) {
        hardCurrency.method("Enver.Features.ICurrencyHandler.AddCurrency", 1).invoke(amount);
      }
      console.log("[Currency] Added " + amount + " to both currencies");
      return;
    } catch (_) {
      // Fall back to the newer Scary Baboon class names below.
    }

    const classNames = [
      "Enver.Features.CurrencyManager",
      "ScaryBaboon.Features.CurrencyManager",
      "ScaryBaboon.Currency.CurrencyManager"
    ];
    let ok = false;
    for (const className of classNames) {
      try {
        const cls = AssemblyCSharp.class(className);
        if (!cls) continue;
        for (const getter of ["get_SoftCurrency", "get_HardCurrency"]) {
          const currency = cls.method(getter).invoke();
          if (!isAlive(currency)) continue;
          for (const addName of ["Enver.Features.ICurrencyHandler.AddCurrency", "AddCurrency"]) {
            if (tryInvokeMethod(currency, addName, amount)) { ok = true; break; }
          }
        }
        if (ok) break;
      } catch (_) { }
    }
    console.log("[Currency] Fallback add " + amount + ": " + ok);
  }

  function updateButtonColor(button, buttonData) {
    const RendererClass = Il2Cpp.domain
      .assembly("UnityEngine.CoreModule")
      .image
      .class("UnityEngine.Renderer");

    const renderer = getComponent(button, RendererClass);
    if (!renderer) {
      return;
    }

    const material = renderer.method("get_material").invoke();
    material.method("set_color").invoke(buttonData.enabled ? buttonPressedColor : buttonColor);
  }

  function playButtonSound() {
    PrefabAtHand("ThumpNutPlanted");
  }

  function toggleColliders(enabled) {
    const meshColliders = Object.method("FindObjectsOfType").inflate(MeshCollider).invoke();

    for (let i = 0; i < meshColliders.length; i++) {
      const meshCollider = meshColliders.get(i);
      meshCollider.method("set_enabled").invoke(enabled);
    }
  }

  function PrefabAtHand(prefabName: string) {
    try {
      PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string(prefabName), rightHandTransform.method("get_position").invoke(), rightHandTransform.method("get_rotation").invoke(), 0, NULL)
      sendAllOutgoing()
    } catch (e) {
      console.log("[Moddex] Prefab failed " + prefabName + ": " + e)
    }
  }

  //#region Moddex features

  let antiMonsterEnabled = false;
  let anticheatBypassEnabled = false;
  let infiniteGoldEnabled = false;
  let crashGunEnabled = false;
  let killGunEnabled = false;
  let goreSpamEnabled = false;
  let lastAntiMonsterTick = 0;
  let lastGoldTick = 0;
  let lastGunTick = 0;
  let lastGoreTick = 0;
  let gorePrefabName: string = null;
  let spawnIndex = 0;
  let introPlayed = false;
  let introPending = false;
  let introPlaying = false;
  let introStartTime = 0;
  let introTextObj = null;

  const spawnItemsList: string[] = [
    "specialitems/BoomboxItem",
    "specialitems/ArmyGrenadeItem",
    "specialitems/BaseBlock",
    "specialitems/BasePlacedBlock",
    "specialitems/BasePotionItem",
    "specialitems/BoopBatItem",
    "specialitems/CrazyPotionItemVariant",
    "specialitems/CrossBowItem",
    "specialitems/DirtySnowBallItem",
    "specialitems/GrapplingHookItem",
    "specialitems/HighJumpPotionItem Variant",
    "specialitems/InvisiblePotionItem Variant",
    "specialitems/MolotovItem",
    "specialitems/MolotovItemUltimate Variant",
    "specialitems/MolotovItemUltra Variant",
    "specialitems/PaintBombItem",
    "specialitems/PetHouse",
    "specialitems/Shuriken2 Variant",
    "specialitems/Shuriken3 Variant",
    "specialitems/ShurikenBaseItem",
    "specialitems/ShurikenIce Variant",
    "specialitems/ShurikenPyro Variant",
    "specialitems/SkateBoardItem",
    "specialitems/SnowBallItem",
    "specialitems/SpecialShovel",
    "specialitems/StickyGrenadeItem",
    "specialitems/TomatoTrampolineItem",
    "specialitems/TrampolineItem",
    "specialitems/WoodySkateBoardItem",
    "moditems/NukeMissile",
    "vehicles/JetSki",
    "vehicles/SpaceCar Variant",
    "vehicles/Tractor",
    "staffitems/KickHammerItem",
    "staffitems/RocketLauncherItem",
    "staffitems/StaffGunItem",
    "Jman",
    "Jman Launcher",
    "Glock",
    "MeowBullet",
    "Rpg",
    "BanHammer",
    "OwnerMenu",
    "Tect",
    "VMTHammer",
    "ParkuCube",
    "TectCube",
    "OBSIDIANBLOCK S",
    "BasketBall",
    "LuckyRevolver",
    "GrenadeLauncher",
    "Pistol",
    "Sniper",
    "Shield",
    "WhipWeapon",
    "Ragdoll",
    "ForcefieldCone",
    "TrampolineBlock",
    "SkateBoard",
    "Bait",
    "BearTrap",
    "Bat",
    "Pickaxe",
    "Pan",
    "Shank",
    "LavaBlock",
    "IceBlock",
    "GlassBlock S",
    "WoodBlock S",
    "MetalBlock S",
    "BrickBlock S",
    "HazardBlock S",
    "DirtBlock S",
    "BlackGooGoo",
    "BigMushroom",
    "SmallMushroom",
    "BlueBabooAi",
    "BabooBlue",
    "Kitty",
    "Fred",
    "Dog",
    "Confetti",
    "Flare"
  ];

  function spawnButtonText(): string {
    const item = spawnItemsList[spawnIndex] || "Item";
    const parts = item.split("/");
    return "Spawn: " + parts[parts.length - 1];
  }

  function isAlive(obj: any): boolean {
    if (!obj) return false;
    try {
      if (typeof obj.isNull === "function" && obj.isNull()) return false;
    } catch (_) { }
    return true;
  }

  function tryInvokeMethod(obj: any, methodName: string, ...args: any[]): boolean {
    if (!isAlive(obj)) return false;
    try {
      const method = args.length > 0 ? obj.method(methodName, args.length) : obj.method(methodName);
      if (!method) return false;
      method.invoke(...args);
      return true;
    } catch (_) {
      return false;
    }
  }

  function callOnInstances(className: string, methodName: string, ...args: any[]): number {
    let called = 0;
    for (const image of [AssemblyCSharp, EnverGardenGame]) {
      try {
        const cls = image.class(className);
        if (!cls) continue;
        const instances = Object.method("FindObjectsOfType").inflate(cls).invoke() as any;
        if (!instances) continue;
        for (let i = 0; i < instances.length; i++) {
          const inst = instances.get(i);
          if (!isAlive(inst)) continue;
          if (tryInvokeMethod(inst, methodName, ...args)) called++;
        }
      } catch (_) { }
    }
    return called;
  }

  const MONSTER_CLASSES = [
    "Monkey.AI.FNAMAIController",
    "ScaryBaboon.AI.MonsterAI",
    "ScaryBaboon.Monsters.MonsterAI",
    "ScaryBaboon.Monsters.MonsterController",
    "Monkey.AI.MonsterAIController",
    "ScaryBaboon.Player.BaboonMonsterPlayerController"
  ];

  function applyAntiMonster() {
    const now = Date.now();
    if (now - lastAntiMonsterTick < 250) return;
    lastAntiMonsterTick = now;
    for (const clsName of MONSTER_CLASSES) {
      callOnInstances(clsName, "SetIsMonsterActive", false);
      callOnInstances(clsName, "SetActive", false);
    }
  }

  function patchReturn(className: string, methodName: string, value: any) {
    try {
      const cls = AssemblyCSharp.class(className);
      if (!cls) return;
      const method = cls.method(methodName);
      if (!method) return;
      method.implementation = () => value;
    } catch (_) { }
  }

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
          try { fullName = ((klass.namespace ? klass.namespace + "." : "") + klass.name); } catch (_) { continue; }
          const lower = fullName.toLowerCase();
          if (!/(anticheat|anti_cheat|antihack|anti_hack|detector|detection|integrity|treck|protection|exploit|moderation)/.test(lower)) continue;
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
    patchReturn("MonkeyX.Services.PlayFabDataService", "get_IsModerator", true);
    patchReturn("MonkeyX.Services.PlayFabDataService", "HasItem", true);
    patchReturn("MonkeyX.Services.PlayFabDataService", "get_IsAdmin", true);
    patchReturn("MonkeyX.Services.PlayFabDataService", "get_IsStaff", true);
    patchReturn("MonkeyX.Services.PlayFabDataService", "get_IsVIP", true);
    patchReturn("ScaryBaboon.Features2_0.Cosmetics.CosmeticManager", "CanEquip", true);
    patchReturn("ScaryBaboon.Features2_0.Cosmetics.CosmeticManager", "OwnsCosmetic", true);
    patchReturn("ScaryBaboon.Features2_0.Cosmetics.CosmeticManager", "CanUseCosmetic", true);
    patchReturn("ScaryBaboon.Features2_0.Cosmetics.CosmeticManager", "HasCosmetics", true);
    patchReturn("ScaryBaboon.PlayerItems.TechWeb.TechWebPedestal", "get_IsUnlocked", true);
    patchReturn("ScaryBaboon.PlayerItems.TechWeb.ChamberRoomDoor", "get_IsUnlocked", true);
    patchReturn("ScaryBaboon.PlayerItems.TechWeb.ExperimentalPurchasableItemStance", "get_IsUnlocked", true);
    patchReturn("ScaryBaboon.PlayerItems.TechWeb2d.TechWebPullablePurchasableItemStance2D", "get_IsUnlocked", true);
    console.log("[Moddex] Anticheat bypass applied");
  }

  function applyInfiniteGold() {
    const now = Date.now();
    if (now - lastGoldTick < 750) return;
    lastGoldTick = now;
    try {
      addCurrency(100000);
    } catch (e) {
      console.log("[Moddex] Infinite gold: " + e);
    }
  }

  function getGunHit(): any {
    try {
      const start = rightHandTransform.method("get_position").invoke();
      const direction = rightHandTransform.method("get_forward").invoke();
      const divided = Vector3.method("op_Division").invoke(direction, 4);
      const rayStart = Vector3.method("op_Addition").invoke(start, divided);
      const hits = Physics.method("RaycastAll", 4).invoke(rayStart, direction, 512.0, -3180559);
      let best = null;
      let bestDist = Infinity;
      if (hits) {
        for (const hit of hits) {
          if (!hit) continue;
          const point = hit.method("get_point").invoke();
          const dist = Vector3.method("Distance").invoke(point, start);
          if (dist < bestDist) {
            bestDist = dist;
            best = hit;
          }
        }
      }
      return best;
    } catch (_) {
      return null;
    }
  }

  function crashAt(position: any) {
    for (let i = 0; i < 500; i++) {
      try {
        const thing = PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string("specialitems/BoomboxItem"), position, identityQuaternion, 0, NULL);
        if (thing) Destroy(thing);
      } catch (_) {
        break;
      }
    }
    sendAllOutgoing();
  }

  function tryKillComponent(component: any): boolean {
    if (!isAlive(component)) return false;
    const methods = ["Kill", "Die", "OnDeath", "InstantKill", "KillPlayer", "OnKilled", "OnMonsterDied", "ForceKill", "DieRPC"];
    for (const name of methods) {
      if (tryInvokeMethod(component, name)) return true;
    }
    if (tryInvokeMethod(component, "TakeDamage", 99999)) return true;
    if (tryInvokeMethod(component, "TakeDamage", 99999, null)) return true;
    return false;
  }

  function killGameObject(gameObject: any) {
    if (!isAlive(gameObject)) return;
    try {
      const comps = gameObject.method("GetComponentsInChildren", 1).inflate(Component).invoke(true);
      if (comps) {
        for (let i = 0; i < comps.length; i++) {
          tryKillComponent(comps.get(i));
        }
      }
    } catch (_) { }
  }

  function killHit(hit: any) {
    try {
      const collider = hit.method("get_collider").invoke();
      if (!collider) return;
      let transform = collider.method("get_transform").invoke();
      for (let depth = 0; depth < 5 && isAlive(transform); depth++) {
        try {
          const go = transform.method("get_gameObject").invoke();
          killGameObject(go);
        } catch (_) { }
        try {
          const parent = transform.method("get_parent").invoke();
          if (!isAlive(parent)) break;
          transform = parent;
        } catch (_) {
          break;
        }
      }
    } catch (_) { }
  }

  const GORE_PREFABS = [
    "RagdollV2",
    "RagdollNoForce",
    "Ragdoll",
    "DeadBaboon",
    "BaboonRagdoll",
    "GorillaRagdoll",
    "RagdollBaboon",
    "specialitems/DeadBaboon",
    "RagdollV2 Variant"
  ];

  function spawnGoreAt(position: any, rotation: any) {
    if (!gorePrefabName) {
      for (const name of GORE_PREFABS) {
        try {
          const test = PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string(name), position, rotation, 0, NULL);
          if (isAlive(test)) {
            gorePrefabName = name;
            break;
          }
        } catch (_) { }
      }
    }
    if (!gorePrefabName) return;
    for (let i = 0; i < 10; i++) {
      try {
        const jitter = [(Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2];
        let pos = position;
        try {
          pos = Vector3.method("op_Addition", 2).invoke(position, jitter);
        } catch (_) { }
        PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string(gorePrefabName), pos, rotation, 0, NULL);
      } catch (_) {
        break;
      }
    }
    sendAllOutgoing();
  }

  function handleGoreSpam() {
    if (!rightTrigger) return;
    const now = Date.now();
    if (now - lastGoreTick < 120) return;
    lastGoreTick = now;
    const hit = getGunHit();
    let pos = null;
    if (hit) {
      try { pos = hit.method("get_point").invoke(); } catch (_) { }
    }
    if (!isAlive(pos)) {
      try {
        const start = rightHandTransform.method("get_position").invoke();
        const dir = rightHandTransform.method("get_forward").invoke();
        const step = Vector3.method("op_Multiply", 2).invoke(dir, 1.5);
        pos = Vector3.method("op_Addition", 2).invoke(start, step);
      } catch (_) {
        pos = rightHandTransform.method("get_position").invoke();
      }
    }
    spawnGoreAt(pos, identityQuaternion);
  }

  function handleGun() {
    if (!rightTrigger) return;
    const now = Date.now();
    if (now - lastGunTick < 200) return;
    lastGunTick = now;
    const hit = getGunHit();
    if (crashGunEnabled) {
      let pos = null;
      if (hit) {
        try { pos = hit.method("get_point").invoke(); } catch (_) { }
      }
      if (!isAlive(pos)) pos = rightHandTransform.method("get_position").invoke();
      crashAt(pos);
    }
    if (killGunEnabled) {
      if (hit) killHit(hit);
      else killAll();
    }
  }

  function killMonsters() {
    for (const clsName of MONSTER_CLASSES) {
      for (const image of [AssemblyCSharp, EnverGardenGame]) {
        try {
          const cls = image.class(clsName);
          if (!cls) continue;
          const instances = Object.method("FindObjectsOfType").inflate(cls).invoke() as any;
          if (!instances) continue;
          for (let i = 0; i < instances.length; i++) {
            const inst = instances.get(i);
            if (!isAlive(inst)) continue;
            tryInvokeMethod(inst, "SetIsMonsterActive", false);
            tryKillComponent(inst);
          }
        } catch (_) { }
      }
    }
  }

  function kickAll() {
    try {
      const others = PhotonNetwork.method("get_PlayerListOthers").invoke();
      if (others) {
        for (let i = 0; i < others.length; i++) {
          const player = others.get(i);
          if (!isAlive(player)) continue;
          tryInvokeMethod(PhotonNetwork, "CloseConnection", player);
          tryInvokeMethod(PhotonNetwork, "DestroyPlayerObjects", player);
          try {
            const room = PhotonNetwork.method("get_CurrentRoom").invoke();
            if (isAlive(room)) tryInvokeMethod(room, "RemovePlayer", player);
          } catch (_) { }
        }
      }
    } catch (e) {
      console.log("[Moddex] Kick all: " + e);
    }
    sendAllOutgoing();
  }

  function killAll() {
    killMonsters();
    const playerClasses = [
      "ScaryBaboon.Player.LocomotionScaleController",
      "GorillaLocomotion.PlayerBwah",
      "ScaryBaboon.Player.BaboonPlayerController",
      "ScaryBaboon.Player.PlayerController",
      "ScaryBaboon.Player.BaboonMonsterPlayerController",
      "ScaryBaboon.Player.PlayerHealth",
      "NetworkPlayerSpawner"
    ];
    for (const clsName of playerClasses) {
      for (const image of [AssemblyCSharp, EnverGardenGame]) {
        try {
          const cls = image.class(clsName);
          if (!cls) continue;
          const instances = Object.method("FindObjectsOfType").inflate(cls).invoke() as any;
          if (!instances) continue;
          for (let i = 0; i < instances.length; i++) {
            const inst = instances.get(i);
            if (!isAlive(inst)) continue;
            tryKillComponent(inst);
          }
        } catch (_) { }
      }
    }
    try {
      const others = PhotonNetwork.method("get_PlayerListOthers").invoke();
      if (others) {
        for (let i = 0; i < others.length; i++) {
          const player = others.get(i);
          if (isAlive(player)) tryInvokeMethod(PhotonNetwork, "DestroyPlayerObjects", player);
        }
      }
    } catch (_) { }
    sendAllOutgoing();
  }

  function startIntro() {
    try {
      if (!menu) return;
      const canvasObject = createObject(zeroVector, identityQuaternion, oneVector, 3, [0, 0, 0, 0], getTransform(menu));
      const canvas = addComponent(canvasObject, Canvas);
      Destroy(getComponent(canvasObject, BoxCollider));
      const canvasScaler = addComponent(canvasObject, CanvasScaler);
      addComponent(canvasObject, GraphicRaycaster);
      canvas.method("set_renderMode").invoke(2);
      canvasScaler.method("set_dynamicPixelsPerUnit").invoke(1000.0);
      introTextObj = renderMenuText(canvasObject, "<b>Moddex Scary Baboon CLI</b>", [0.0, 0.95, 0.3, 1.0], [0.11, 0, -0.02], [1.1, 0.2]);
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

  //#region PlayFab bots
  let playfabBots: any[] = [];
  let playfabBotPrefab: string = null;
  const PLAYFAB_BOT_LIMIT = 3;
  const PLAYFAB_BOT_PREFABS = [
    "BlueBabooAi",
    "BabooBlue",
    "PlayFabBot",
    "PlayerBot",
    "Bot",
    "Jman",
    "Fred"
  ];

  function getPlayerPosition() {
    try {
      return GTPlayer.method("get_transform").invoke().method("get_position").invoke();
    } catch (_) { }
    try {
      return headCollider.method("get_transform").invoke().method("get_position").invoke();
    } catch (_) { }
    try {
      return leftHandTransform.method("get_position").invoke();
    } catch (_) { }
    return zeroVector;
  }

  function destroyPlayfabBot(bot: any) {
    if (!bot || !bot.obj || !isAlive(bot.obj)) return;
    try {
      PhotonNetwork.method("Destroy", 1).invoke(bot.obj);
    } catch (_) {
      try { Destroy(bot.obj); } catch (__) { }
    }
    try { sendAllOutgoing(); } catch (_) { }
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
    let spawned = null;
    let usedName = "";
    for (const name of candidates) {
      try {
        const obj = PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string(name), pos, identityQuaternion, 0, NULL);
        if (isAlive(obj)) {
          spawned = obj;
          usedName = name;
          break;
        }
      } catch (e) {
        console.log("[Moddex] Bot prefab " + name + " failed: " + e);
      }
    }
    if (!spawned) {
      console.log("[Moddex] No PlayFab bot prefab found");
      return;
    }
    playfabBotPrefab = usedName;
    playfabBots.push({ obj: spawned, phase: phase, index: index });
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

  function openVipRoom() {
    const destroyNames = ["PanelGold_VIPNew", "PanelGold_VIP", "VIP_Door", "VIPRoomDoor", "VipDoor", "VIPDoor"];
    for (const name of destroyNames) {
      try {
        const obj = GameObject.method("Find").invoke(Il2Cpp.string(name));
        if (isAlive(obj)) Destroy(obj);
      } catch (_) { }
    }
    const activeNames = ["VIP_Room", "VIPRoom", "vip_room", "Vip_Room", "VIP_Room_barn"];
    for (const name of activeNames) {
      try {
        const obj = GameObject.method("Find").invoke(Il2Cpp.string(name));
        if (isAlive(obj)) obj.method("SetActive").invoke(true);
      } catch (_) { }
    }
    for (const clsName of ["Enver.Features.StaffManagement.StaffAccessController", "Enver.Features.VIP.VIPAccessController"]) {
      callOnInstances(clsName, "SetVipDoors");
      callOnInstances(clsName, "OpenVipRoom");
      callOnInstances(clsName, "UnlockVipRoom");
    }
    console.log("[Moddex] VIP room opened");
  }

  //#endregion

  //#region  Movement

  let platColor: [number, number, number, number] = [0.0, 0.0, 0.0, 1.0];
  const platColors: [number, number, number, number][] = [
    [0.0, 0.0, 0.0, 1.0],       // Black
    [9.0, 9.0, 9.0, 1.0],       // Bright white
    [9.0, 0.0, 0.0, 1.0],       // Red
    [0.0, 9.0, 0.0, 1.0],       // Green
    [0.0, 0.0, 9.0, 1.0],       // Blue
    [5.0, 5.0, 0.0, 1.0],       // Yellow
    [9.0, 0.5, 9.0, 1.0],       // Magenta
  ];
  let platL = null;
  let platR = null;
  let plater = 0;

  function Platforms() {
    if (leftGrab) {
      if (platL == null) {
        const handTransform = leftHandTransform;
        platL = createObject(Vector3.method("op_Addition", 2).invoke(handTransform.method("get_position").invoke(), [0.01, -0.035, 0.0]), handTransform.method("get_rotation").invoke(), [0.025, 0.25, 0.3], 3, platColor);
      }
    } else {
      if (platL != null) {
        Destroy(platL);
        platL = null;
      }
    }

    if (rightGrab) {
      if (platR == null) {
        const handTransform = rightHandTransform;
        platR = createObject(Vector3.method("op_Addition", 2).invoke(handTransform.method("get_position").invoke(), [0.0, -0.035, 0.0]), handTransform.method("get_rotation").invoke(), [0.025, 0.25, 0.3], 3, platColor);
      }
    } else {
      if (platR != null) {
        Destroy(platR);
        platR = null;
      }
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
  let flyspeed = 5.0;

  const buttons: ButtonInfo[][] = [

    [
      // Main [0]
      new ButtonInfo({
        buttonText: "Settings",
        method: () => currentCategory = 2,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Movement",
        method: () => currentCategory = 3,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Rig",
        method: () => currentCategory = 4,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Misc",
        method: () => currentCategory = 5,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "OP",
        method: () => currentCategory = 6,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Prefab",
        method: () => currentCategory = 7,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Effects",
        method: () => { currentCategory = 8, currentPage = 0 },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Weather",
        method: () => { currentCategory = 9, currentPage = 0 },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Spawn Items",
        method: () => { currentCategory = 10, currentPage = 0 },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "PlayFab",
        method: () => { currentCategory = 13, currentPage = 0 },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Info",
        method: () => { currentCategory = 11, currentPage = 0 },
        keepOn: false,
      }),
    ],

    [ // Hidden [1]
      new ButtonInfo({
        buttonText: "Leave",
        method: () => PhotonNetwork.method("LeaveRoom", 1).invoke(true),
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Home",
        method: () => {
          currentCategory = 0
          currentPage = 0
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "PreviousPage",
        method: () => {
          const lastPage = Math.ceil(buttons[currentCategory].length / 6) - 1;

          currentPage--;
          if (currentPage < 0)
            currentPage = lastPage;
        },
        keepOn: false
      }),
      new ButtonInfo({
        buttonText: "NextPage",
        method: () => {
          const lastPage = Math.ceil(buttons[currentCategory].length / 6) - 1;

          currentPage++;
          currentPage %= lastPage + 1;
        },
        keepOn: false
      })
    ],

    [ // Settings
      new ButtonInfo({
        buttonText: `Fly Speed+`,
        method: () => {
          flyspeed += 1;
          reloadMenu();
        },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: `Fly Speed-`,
        method: () => {
          flyspeed -= 1;
          reloadMenu();
        },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Platform Color",
        method: () => {
          plater = (plater + 1) % platColors.length;
          platColor = platColors[plater];
        },
        keepOn: false
      }),
    ],

    [ // Movement Mods
      new ButtonInfo({
        buttonText: "Fly",
        method: () => {
          if (rightSecondary) {
            const leftRightVector = rightHandTransform.method("get_forward").invoke();
            const leftForce = Vector3.method("op_Multiply", 2).invoke(leftRightVector, flyspeed);
            rigidbody.method("set_velocity").invoke(leftForce);
          }
        },
      }),

      new ButtonInfo({
        buttonText: "Platforms [G]",
        method: () => {
          Platforms()
        },
      }),

      new ButtonInfo({
        buttonText: "No Clip",
        method: () => {
          if (rightTrigger && !previousNoclipKey) {
            toggleColliders(false);
          }

          if (!rightTrigger && previousNoclipKey) {
            toggleColliders(true);
          }

          previousNoclipKey = rightTrigger;
        },
      }),
    ],
    [ // Rig
      new ButtonInfo({ buttonText: "Giant", method: () => setScale(5.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Tiny", method: () => setScale(0.1), keepOn: false }),
      new ButtonInfo({ buttonText: "Normal Size", method: () => setScale(1.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Big Arms", method: () => setArmScale(5.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Tiny Arms", method: () => setArmScale(0.1), keepOn: false }),
      new ButtonInfo({ buttonText: "Normal Arms", method: () => setArmScale(1.0), keepOn: false }),
      new ButtonInfo({ buttonText: "Invisible", method: () => setInvisibility(true), keepOn: false }),
      new ButtonInfo({ buttonText: "Visible", method: () => setInvisibility(false), keepOn: false }),
    ],
    [ // Misc Mods
      new ButtonInfo({
        buttonText: "Staff Room",
        method: () => {
          try {
            // Disable the staff door
            const door = GameObject.method("Find").invoke(Il2Cpp.string("StaffRooomDoors")) as any;
            if (door && !door.isNull()) {
              Destroy(door);
              console.log("[StaffRoom] Door destroyed");
            }

            const staffControllers = Object.method("FindObjectsOfType")
              .inflate(EnverGardenGame.class("Enver.Features.StaffManagement.StaffAccessController"))
              .invoke() as any;

            for (let i = 0; i < staffControllers.length; i++) {
              (staffControllers.get(i) as any).method("SetStaffDoors").invoke();
            }

            // Enable barn and weapons
            const eventsGo = GameObject.method("Find").invoke(Il2Cpp.string("Events")) as any;
            const eventsTf = eventsGo.method("get_transform").invoke() as any;
            const staffRoomTf = eventsTf.method("Find").invoke(Il2Cpp.string("Staff_Room")) as any;
            staffRoomTf.method("get_gameObject").invoke().method("SetActive").invoke(true);

            const barnTf = staffRoomTf.method("Find").invoke(Il2Cpp.string("Staff_Room_barn")) as any;
            barnTf.method("get_gameObject").invoke().method("SetActive").invoke(true);

            const weapons = ["Staff_Room_missile_launcher", "Staff_Room_revolver", "Staff_Room_hammer"];
            for (const name of weapons) {
              const tf = barnTf.method("Find").invoke(Il2Cpp.string(name)) as any;
              if (tf && !tf.isNull()) {
                tf.method("get_gameObject").invoke().method("SetActive").invoke(true);
                console.log("[StaffRoom] Enabled: " + name);
              }
            }

          } catch (e) {
            console.log("[StaffRoom] Error: " + e);
          }
        },
        keepOn: false,
      }),
      new ButtonInfo({ buttonText: "Add 1000 Coins", method: () => addCurrency(1000), keepOn: false }),
      new ButtonInfo({ buttonText: "Add 5000 Coins", method: () => addCurrency(5000), keepOn: false }),
      new ButtonInfo({ buttonText: "Add 10000 Coins", method: () => addCurrency(10000), keepOn: false }),
      new ButtonInfo({ buttonText: "Add MAX Coins", method: () => addCurrency(9223372036854775807), keepOn: false }),

      new ButtonInfo({
        buttonText: "J0kerModZ Name",
        method: () => {
          const name = "<size=30><sprite=12>J0kerModZ<sprite=12>"
          PhotonNetwork.method("set_NickName").invoke(Il2Cpp.string(name))
        },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Buy All Shop Items",
        method: () => {
          const ShopRestockManagerClass = EnverGardenGame.class("Enver.Features.Shop.ShopRestockManager");
          const instances = Il2Cpp.gc.choose(ShopRestockManagerClass) as any;
          console.log("[Shop] Found " + instances.length + " instances");

          for (let i = 0; i < instances.length; i++) {
            const inst = instances[i] as any;
            if (!inst || inst.isNull()) continue;

            try {
              const items = inst.field("_items").value as any;
              const count = items.method("get_Count").invoke() as number;
              console.log("[Shop] Instance " + i + " has " + count + " items");

              for (let j = 0; j < count; j++) {
                try {
                  const item = items.method("get_Item").invoke(j) as any;
                  if (!item || item.isNull()) continue;

                  const name = item.method("get_ItemName").invoke();
                  const price = item.method("get_ItemPrice").invoke();
                  console.log("[Shop] Item " + j + ": " + name + " | price: " + price);

                  // Call TryPurchase(item, spawnPoint)
                  const spawnPoint = inst.field("_spawnPoint").value as any;
                  inst.method("TryPurchase", 2).invoke(item, spawnPoint);
                  console.log("[Shop] Purchased: " + name);
                } catch (e) {
                  console.log("[Shop] Error on item " + j + ": " + e);
                }
              }
            } catch (e) {
              console.log("[Shop] Error on instance " + i + ": " + e);
            }
          }
        },
        keepOn: false,
      }),
    ],
    [ // OP Mods
      new ButtonInfo({
        buttonText: "Set Master",
        method: () => {
          PhotonNetwork.method("SetMasterClient").invoke(PhotonNetwork.method("get_LocalPlayer").invoke())
        },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Fly",
        method: () => {
          if (rightSecondary) {
            const leftRightVector = rightHandTransform.method("get_forward").invoke();
            const leftForce = Vector3.method("op_Multiply", 2).invoke(leftRightVector, flyspeed);
            rigidbody.method("set_velocity").invoke(leftForce);
          }
        },
      }),

      new ButtonInfo({
        buttonText: "Platforms [G]",
        method: () => {
          Platforms();
        },
      }),

      new ButtonInfo({
        buttonText: "No Clip",
        method: () => {
          if (rightTrigger && !previousNoclipKey) {
            toggleColliders(false);
          }
          if (!rightTrigger && previousNoclipKey) {
            toggleColliders(true);
          }
          previousNoclipKey = rightTrigger;
        },
      }),

      new ButtonInfo({
        buttonText: "Destroy All",
        method: () => {
          const others = PhotonNetwork.method("get_PlayerListOthers").invoke();
          if (others && others.length > 0) {
            for (let i = 0; i < others.length; i++) {
              const player = others.get(i);
              PhotonNetwork.method("DestroyPlayerObjects").invoke(player);
            }
          }
        },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Crash All",
        method: () => {
          for (let i = 0; i < 1500; i++) {
            const thingforlag = PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string("specialitems/BoomboxItem"), [400.0, -400.0, 0.0], identityQuaternion, 0, NULL)
            Destroy(thingforlag)
          }
          sendAllOutgoing()
        },
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Crash Gun",
        enableMethod: () => { crashGunEnabled = true; },
        disableMethod: () => { crashGunEnabled = false; },
        keepOn: true,
      }),

      new ButtonInfo({
        buttonText: "Gore Spam",
        enableMethod: () => { goreSpamEnabled = true; },
        disableMethod: () => { goreSpamEnabled = false; },
        keepOn: true,
      }),

      new ButtonInfo({
        buttonText: "Kill Gun",
        enableMethod: () => { killGunEnabled = true; },
        disableMethod: () => { killGunEnabled = false; },
        keepOn: true,
      }),

      new ButtonInfo({
        buttonText: "Kick All",
        method: () => kickAll(),
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Kill All",
        method: () => killAll(),
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Anti Monster",
        enableMethod: () => { antiMonsterEnabled = true; applyAntiMonster(); },
        disableMethod: () => { antiMonsterEnabled = false; },
        keepOn: true,
      }),

      new ButtonInfo({
        buttonText: "Anticheat Bypass",
        enableMethod: () => enableAnticheatBypass(),
        disableMethod: () => { },
        keepOn: true,
      }),

      new ButtonInfo({
        buttonText: "Infinite Gold",
        enableMethod: () => { infiniteGoldEnabled = true; },
        disableMethod: () => { infiniteGoldEnabled = false; },
        keepOn: true,
      }),

      new ButtonInfo({
        buttonText: "VIP Room",
        method: () => openVipRoom(),
        keepOn: false,
      }),

      new ButtonInfo({
        buttonText: "Lag All",
        method: () => {
          for (let i = 0; i < 4000; i++) {

            const now = Date.now();
            if (now - lastRunTime >= 0.1) {
              lastRunTime = now;
              const pos = rightHandTransform.method("get_position").invoke();
              const chaos = [
                "specialitems/BoomboxItem", "specialitems/ArmyGrenadeItem", "specialitems/BasePotionItem", "specialitems/GrapplingHookItem", "specialitems/HighJumpPotionItem Variant",
                "specialitems/MolotovItem", "specialitems/PaintBombItem", "specialitems/ShurikenIce Variant", "specialitems/SpecialShovel",
                "moditems/NukeMissile", "staffitems/RocketLauncherItem"
              ];
              const item = chaos[Math.floor(Math.random() * chaos.length)];
              const chaosPos = [
                pos[0] + (Math.random() - 0.5) * 8,
                pos[1] + (Math.random() - 0.5) * 4,
                pos[2] + (Math.random() - 0.5) * 8
              ];
              const thingforlag = PhotonNetwork.method("Instantiate", 5).invoke(Il2Cpp.string(item), chaosPos, identityQuaternion, 0, NULL);
              Destroy(thingforlag)
              try { } catch (_) { }
            }
          }
        },
        keepOn: false,
      }),
    ],
    [ // Prefabs      
      new ButtonInfo({
        buttonText: "BoomboxItem",
        method: () => {
          PrefabAtHand("specialitems/BoomboxItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "ArmyGrenadeItem",
        method: () => {
          PrefabAtHand("specialitems/ArmyGrenadeItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "BaseBlock",
        method: () => {
          PrefabAtHand("specialitems/BaseBlock")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "BasePlacedBlock",
        method: () => {
          PrefabAtHand("specialitems/BasePlacedBlock")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "BasePotionItem",
        method: () => {
          PrefabAtHand("specialitems/BasePotionItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "BoopBatItem",
        method: () => {
          PrefabAtHand("specialitems/BoopBatItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "CrazyPotionItemVariant",
        method: () => {
          PrefabAtHand("specialitems/CrazyPotionItemVariant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "CrossBowItem",
        method: () => {
          PrefabAtHand("specialitems/CrossBowItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "DirtySnowBallItem",
        method: () => {
          PrefabAtHand("specialitems/DirtySnowBallItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "GrapplingHookItem",
        method: () => {
          PrefabAtHand("specialitems/GrapplingHookItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "HighJumpPotionItem Variant",
        method: () => {
          PrefabAtHand("specialitems/HighJumpPotionItem Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "InvisiblePotionItem Variant",
        method: () => {
          PrefabAtHand("specialitems/InvisiblePotionItem Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "MolotovItem",
        method: () => {
          PrefabAtHand("specialitems/MolotovItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "MolotovItemUltimate Variant",
        method: () => {
          PrefabAtHand("specialitems/MolotovItemUltimate Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "MolotovItemUltra Variant",
        method: () => {
          PrefabAtHand("specialitems/MolotovItemUltra Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "PaintBombItem",
        method: () => {
          PrefabAtHand("specialitems/PaintBombItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "PetHouse",
        method: () => {
          PrefabAtHand("specialitems/PetHouse")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Shuriken2 Variant",
        method: () => {
          PrefabAtHand("specialitems/Shuriken2 Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Shuriken3 Variant",
        method: () => {
          PrefabAtHand("specialitems/Shuriken3 Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "ShurikenBaseItem",
        method: () => {
          PrefabAtHand("specialitems/ShurikenBaseItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "ShurikenIce Variant",
        method: () => {
          PrefabAtHand("specialitems/ShurikenIce Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "ShurikenPyro Variant",
        method: () => {
          PrefabAtHand("specialitems/ShurikenPyro Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "SkateBoardItem",
        method: () => {
          PrefabAtHand("specialitems/SkateBoardItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "SnowBallItem",
        method: () => {
          PrefabAtHand("specialitems/SnowBallItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "SpecialShovel",
        method: () => {
          PrefabAtHand("specialitems/SpecialShovel")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "StickyGrenadeItem",
        method: () => {
          PrefabAtHand("specialitems/StickyGrenadeItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "TomatoTrampolineItem",
        method: () => {
          PrefabAtHand("specialitems/TomatoTrampolineItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "TrampolineItem",
        method: () => {
          PrefabAtHand("specialitems/TrampolineItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "WoodySkateBoardItem",
        method: () => {
          PrefabAtHand("specialitems/WoodySkateBoardItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Nuke Missile",
        method: () => {
          PrefabAtHand("moditems/NukeMissile")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "JetSki",
        method: () => {
          PrefabAtHand("vehicles/JetSki")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "SpaceCar",
        method: () => {
          PrefabAtHand("vehicles/SpaceCar Variant")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Tractor",
        method: () => {
          PrefabAtHand("vehicles/Tractor")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Kick Hammer",
        method: () => {
          PrefabAtHand("staffitems/KickHammerItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "RPG",
        method: () => {
          PrefabAtHand("staffitems/RocketLauncherItem")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Staff Gun",
        method: () => {
          PrefabAtHand("staffitems/StaffGunItem")
        },
        keepOn: false,
      }),
    ],
    [ // Effects
      new ButtonInfo({
        buttonText: "BreakBlock",
        method: () => {
          PrefabAtHand("BreakBlock")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Dink",
        method: () => {
          PrefabAtHand("Dink")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "FlintRootPlanted",
        method: () => {
          PrefabAtHand("FlintRootPlanted")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "PlantedAnimation",
        method: () => {
          PrefabAtHand("PlantedAnimation")
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "ThumpNutPlanted",
        method: () => {
          PrefabAtHand("ThumpNutPlanted")
        },
        keepOn: false,
      }),
    ],
    [ // Event
      new ButtonInfo({ buttonText: "Rain", method: () => changeWeatherByKey("Rain"), keepOn: false }),
      new ButtonInfo({ buttonText: "Snow", method: () => changeWeatherByKey("Snow"), keepOn: false }),
      new ButtonInfo({ buttonText: "Volcano", method: () => changeWeatherByKey("Volcano"), keepOn: false }),
      new ButtonInfo({ buttonText: "Wavy", method: () => changeWeatherByKey("Wavy"), keepOn: false }),
      new ButtonInfo({ buttonText: "Blood Moon", method: () => changeWeatherByKey("BloodMoon"), keepOn: false }),
      new ButtonInfo({ buttonText: "Disco", method: () => changeWeatherByKey("Disco"), keepOn: false }),
    ],

    [ // Spawn Items
      new ButtonInfo({
        buttonText: spawnButtonText(),
        method: () => PrefabAtHand(spawnItemsList[spawnIndex]),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Next Item",
        method: () => {
          spawnIndex = (spawnIndex + 1) % spawnItemsList.length;
          buttons[10][0].buttonText = spawnButtonText();
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Prev Item",
        method: () => {
          spawnIndex = (spawnIndex - 1 + spawnItemsList.length) % spawnItemsList.length;
          buttons[10][0].buttonText = spawnButtonText();
        },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Info
      new ButtonInfo({
        buttonText: "Website",
        method: () => openUrl("https://notfexz.github.io/moddex/"),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Made with Freebuff",
        method: () => openUrl("https://freebuff.com"),
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Owner",
        method: () => { currentCategory = 12; currentPage = 0; },
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Version " + clientVersion,
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Based on Stripes BWAH menu",
        keepOn: false,
      }),
      new ButtonInfo({
        buttonText: "Back",
        method: () => { currentCategory = 0; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // Owner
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
        method: () => { currentCategory = 11; currentPage = 0; },
        keepOn: false,
      }),
    ],

    [ // PlayFab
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
    ]
  ];

  let buttonMap: Map<string, ButtonInfo> = new Map();
  buttons.flat().forEach(button => {
    buttonMap.set(button.buttonText, button);
  });

  function getIndex(buttonText: string): ButtonInfo {
    return buttonMap.get(buttonText);
  }

  const ButtonActivation = GorillaReportButton.method("OnTriggerEnter");
  ButtonActivation.implementation = function (collider) {
    const rawName = this.method("get_name").invoke().toString();

    if (rawName.length > 1 && rawName[1] == "@") {
      if (collider.handle.equals(referenceCollider.handle)) {
        const goName = rawName.substring(2, rawName.length - 1);
        const _time = Time.method("get_time").invoke();

        if (_time > buttonClickDelay) {
          buttonClickDelay = _time + 0.2;

          const button = getIndex(goName)
          if (button) {
            if (button.keepOn) {
              button.enabled = !button.enabled;

              if (button?.enabled) {
                button.enableMethod?.();
              } else {
                button?.disableMethod?.();
              }

            } else {
              button?.method?.();
            }

            reloadMenu();
            playButtonSound();
          }
        }
      }

      return;
    }

    return this.method("OnTriggerEnter").invoke(collider);
  };

  const LateUpdate = GorillaTagger.method("LateUpdate");

  LateUpdate.implementation = function () {

    OVRInputHandler.update();

    leftPrimary = OVRInputHandler.leftControllerPrimaryButton
    leftSecondary = OVRInputHandler.leftControllerSecondaryButton;

    rightPrimary = OVRInputHandler.rightControllerPrimaryButton;
    rightSecondary = OVRInputHandler.rightControllerSecondaryButton;

    leftGrab = OVRInputHandler.leftGrab;
    rightGrab = OVRInputHandler.rightGrab;

    leftTrigger = OVRInputHandler.leftControllerTriggerButton;
    rightTrigger = OVRInputHandler.rightControllerTriggerButton;

    deltaTime = Time.method("get_deltaTime").invoke();
    time = Time.method("get_time").invoke();

    if (antiMonsterEnabled) {
      try { applyAntiMonster(); } catch (e) { }
    }
    if (infiniteGoldEnabled) {
      try { applyInfiniteGold(); } catch (e) { }
    }
    if (crashGunEnabled || killGunEnabled) {
      try { handleGun(); } catch (e) { }
    }
    if (goreSpamEnabled) {
      try { handleGoreSpam(); } catch (e) { }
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
      }
    } else {
      if (reference == null) {
        renderReference();
      }
    }

    try {
      if (GunPointer != null) {
        if (!(GunPointer.method("get_activeSelf").invoke())) {
          Destroy(GunPointer);
          GunPointer = null;
        }
        else
          GunPointer.method("SetActive").invoke(false);
      }

      let lineObj = GunLine.method("get_gameObject").invoke();
      if (lineObj != null) {
        if (!(lineObj.method("get_activeSelf").invoke())) {
          Destroy(lineObj);
          GunLine = null;
        }
        else
          lineObj.method("SetActive").invoke(false);
      }
    } catch { }

    buttons.flat()
      .filter(button => button.enabled)
      .forEach(button => {
        if (button.method) {
          try {
            button.method();
          } catch (error) {
            console.error(`Error executing method for button '${button.buttonText || 'unnamed'}':`, error);
            console.error('Error stack:', error.stack);
            console.error('Button object:', button);

            if (error.stack) {
              const stackLines = error.stack.split('\n');
              if (stackLines.length > 1) {
                console.error('Error occurred at:', stackLines[1].trim());
              }
            }
          }
        }
      });

    return LateUpdate.invoke();
  };
  console.log(`Moddex Scary Baboon CLI ${clientVersion}\nCompiled ${new Date().toISOString()}`);

}, "main");
