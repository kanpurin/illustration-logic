// node_modules/leanfran/dist/marshal-B9rsDhnR.js
var KEY = Symbol.for("leanfran.blocks");
function isRegistry(x) {
  return typeof x === "object" && x !== null && Reflect.get(x, "brand") === "leanfran.blocks";
}
function blockRegistry() {
  const existing = Reflect.get(globalThis, KEY);
  if (isRegistry(existing)) return existing;
  const created = {
    brand: "leanfran.blocks",
    blocks: /* @__PURE__ */ new Map(),
    models: /* @__PURE__ */ new Map(),
    current: /* @__PURE__ */ new Set(),
    recording: null
  };
  Reflect.set(globalThis, KEY, created);
  return created;
}
function leanName(fn, name) {
  Object.defineProperty(fn, "__leanName", { value: name });
  return fn;
}
var SPEC = Symbol.for("leanfran.spec");
function fail(what, x) {
  throw new TypeError(`leanfran runtime: expected ${what}, got ${typeof x}`);
}
function lean_bool(b) {
  return b ? 1 : 0;
}
function asCtor(x) {
  if (typeof x === "object" && x !== null && "tag" in x) return x;
  return fail("a constructor object", x);
}
function asClosure(x) {
  if (typeof x === "object" && x !== null && "arity" in x) return x;
  return fail("a closure", x);
}
function asNat(x) {
  if (typeof x === "bigint") return x;
  return fail("a bigint", x);
}
function asString(x) {
  if (typeof x === "string") return x;
  return fail("a string", x);
}
function asArray(x) {
  if (Array.isArray(x)) return x;
  return fail("an array", x);
}
function asBytes(x) {
  if (x instanceof Uint8Array) return x;
  return fail("a Uint8Array", x);
}
function lean_unbox(x) {
  if (typeof x === "number") return x;
  return fail("a number", x);
}
function lean_tag(x) {
  return typeof x === "number" ? x : asCtor(x).tag;
}
function counted(x) {
  return typeof x === "object" && x !== null && "rc" in x && typeof x.rc === "number" && x.rc > 0;
}
function lean_inc(x) {
  if (counted(x)) x.rc = (x.rc ?? 0) + 1;
}
function lean_inc_n(x, n) {
  if (counted(x)) x.rc = (x.rc ?? 0) + n;
}
function lean_dec(x) {
  if (!counted(x)) return;
  if (x.rc !== 1) {
    x.rc = (x.rc ?? 0) - 1;
    return;
  }
  const stack = [x];
  for (let o = stack.pop(); o !== void 0; o = stack.pop()) {
    o.rc = 0;
    const children = Array.isArray(o) ? o : "fields" in o ? o.fields : null;
    if (children === null) continue;
    for (const c of children) {
      if (!counted(c)) continue;
      if (c.rc === 1) stack.push(c);
      else c.rc = (c.rc ?? 0) - 1;
    }
  }
}
function lean_is_exclusive(x) {
  return counted(x) && x.rc === 1;
}
function lean_is_shared(x) {
  return lean_is_exclusive(x) ? 0 : 1;
}
function lean_alloc_ctor(tag, size, usize, ssize) {
  return {
    tag,
    fields: Array.from({ length: size + usize }),
    sdata: ssize > 0 ? new DataView(new ArrayBuffer(ssize)) : null,
    rc: 1
  };
}
function lean_ctor(tag, size, usize, ssize, ...objs) {
  const c = lean_alloc_ctor(tag, size, usize, ssize);
  for (let i = 0; i < objs.length; i++) c.fields[i] = objs[i];
  return c;
}
function lean_ctor_get(x, i) {
  return asCtor(x).fields[i];
}
function lean_ctor_set(x, i, v) {
  asCtor(x).fields[i] = v;
}
function lean_ctor_set_tag(x, tag) {
  asCtor(x).tag = tag;
}
function lean_ctor_uget(x, i) {
  return asNat(asCtor(x).fields[i]);
}
function lean_ctor_uset(x, i, v) {
  asCtor(x).fields[i] = v;
}
function sdata(x) {
  const d = asCtor(x).sdata;
  if (d === null) return fail("a constructor with scalar fields", x);
  return d;
}
function lean_ctor_get_u8(x, o) {
  return sdata(x).getUint8(o);
}
function lean_ctor_get_u16(x, o) {
  return sdata(x).getUint16(o, true);
}
function lean_ctor_get_u32(x, o) {
  return sdata(x).getUint32(o, true);
}
function lean_ctor_get_u64(x, o) {
  return sdata(x).getBigUint64(o, true);
}
function lean_ctor_get_f64(x, o) {
  return sdata(x).getFloat64(o, true);
}
function lean_ctor_get_f32(x, o) {
  return sdata(x).getFloat32(o, true);
}
function lean_ctor_set_u8(x, o, v) {
  sdata(x).setUint8(o, v & 255);
}
function lean_ctor_set_u16(x, o, v) {
  sdata(x).setUint16(o, v & 65535, true);
}
function lean_ctor_set_u32(x, o, v) {
  sdata(x).setUint32(o, v >>> 0, true);
}
function lean_ctor_set_u64(x, o, v) {
  sdata(x).setBigUint64(o, BigInt.asUintN(64, v), true);
}
function lean_ctor_set_f64(x, o, v) {
  sdata(x).setFloat64(o, v, true);
}
function lean_ctor_set_f32(x, o, v) {
  sdata(x).setFloat32(o, Math.fround(v), true);
}
function isBounce(x) {
  return typeof x === "object" && x !== null && "tc" in x;
}
function lean_trampoline(t) {
  let cur = t;
  while (isBounce(cur)) cur = cur.tc === 1 ? Reflect.apply(cur.f, void 0, cur.a) : lean_apply(cur.clo, cur.a);
  return cur;
}
function lean_closure(fn, arity, args) {
  return {
    fn,
    arity,
    args
  };
}
function lean_apply(clo, more) {
  if (typeof clo === "function") return {
    tc: 1,
    f: clo,
    a: more
  };
  let cur = asClosure(clo);
  for (const a of cur.args) lean_inc(a);
  if (cur.arity < 0) return {
    tc: 1,
    f: cur.fn,
    a: cur.args.concat(more)
  };
  let i = 0;
  while (i < more.length) {
    const need = cur.arity - cur.args.length;
    if (more.length - i < need) return lean_closure(cur.fn, cur.arity, cur.args.concat(more.slice(i)));
    const callArgs = cur.args.concat(more.slice(i, i + need));
    i += need;
    if (i === more.length) return {
      tc: 1,
      f: cur.fn,
      a: callArgs
    };
    const res = lean_trampoline({
      tc: 1,
      f: cur.fn,
      a: callArgs
    });
    if (typeof res === "function") return {
      tc: 1,
      f: res,
      a: more.slice(i)
    };
    const next2 = asClosure(res);
    for (const a of next2.args) lean_inc(a);
    if (next2.arity < 0) return {
      tc: 1,
      f: next2.fn,
      a: next2.args.concat(more.slice(i))
    };
    cur = next2;
  }
  return cur;
}
var utf8enc = new TextEncoder();
var utf8dec = new TextDecoder("utf-8", { fatal: false });
function decodeUtf8(b) {
  return utf8dec.decode(b);
}
function consoleWriter(log) {
  let pending = "";
  return (data) => {
    pending += typeof data === "string" ? data : decodeUtf8(data);
    const nl = pending.lastIndexOf("\n");
    if (nl >= 0) {
      log(pending.slice(0, nl));
      pending = pending.slice(nl + 1);
    }
  };
}
function unsupported(op) {
  const e = /* @__PURE__ */ new Error(`${op} is not supported on ${platform.target}`);
  e.name = "UnsupportedOperation";
  throw e;
}
var browserPlatform = {
  target: "browser",
  writeStdout: consoleWriter((s) => console.log(s)),
  writeStderr: consoleWriter((s) => console.error(s)),
  readFd: () => unsupported("reading a file descriptor"),
  writeFd: () => unsupported("writing a file descriptor"),
  openFile: () => unsupported("opening a file"),
  isTty: () => false,
  getenv: () => void 0,
  argv: () => [],
  exit: () => unsupported("exiting the process"),
  setExitCode: () => {
  }
};
var platform = browserPlatform;
function setPlatform(p) {
  platform = p;
}
function lean_io_result_mk_ok(a) {
  return lean_ctor(0, 1, 0, 0, a);
}
function lean_io_result_mk_error(e) {
  return lean_ctor(1, 1, 0, 0, e);
}
var IO_ERROR_ALREADY_EXISTS = 0;
var IO_ERROR_OTHER = 1;
var IO_ERROR_RESOURCE_BUSY = 2;
var IO_ERROR_RESOURCE_VANISHED = 3;
var IO_ERROR_UNSUPPORTED_OPERATION = 4;
var IO_ERROR_HARDWARE_FAULT = 5;
var IO_ERROR_UNSATISFIED_CONSTRAINTS = 6;
var IO_ERROR_ILLEGAL_OPERATION = 7;
var IO_ERROR_PROTOCOL = 8;
var IO_ERROR_TIME_EXPIRED = 9;
var IO_ERROR_INTERRUPTED = 10;
var IO_ERROR_NO_FILE_OR_DIRECTORY = 11;
var IO_ERROR_INVALID_ARGUMENT = 12;
var IO_ERROR_PERMISSION_DENIED = 13;
var IO_ERROR_RESOURCE_EXHAUSTED = 14;
var IO_ERROR_INAPPROPRIATE_TYPE = 15;
var IO_ERROR_NO_SUCH_THING = 16;
var IO_ERROR_USER = 18;
function lean_mk_io_user_error(msg) {
  return lean_ctor(IO_ERROR_USER, 1, 0, 0, msg);
}
function mkIoError(tag, fname, code, details) {
  const e = !(tag === IO_ERROR_ALREADY_EXISTS || tag >= IO_ERROR_INTERRUPTED && tag <= IO_ERROR_NO_SUCH_THING) ? lean_ctor(tag, 1, 0, 4, details) : tag === IO_ERROR_INTERRUPTED || tag === IO_ERROR_NO_FILE_OR_DIRECTORY ? lean_ctor(tag, 2, 0, 4, fname ?? "", details) : lean_ctor(tag, 2, 0, 4, fname === null ? 0 : lean_ctor(1, 1, 0, 0, fname), details);
  e.sdata?.setUint32(0, code, true);
  return e;
}
function lean_mk_io_error_unsupported_operation(details) {
  return mkIoError(IO_ERROR_UNSUPPORTED_OPERATION, null, 0, details);
}
var UV_ERRORS = {
  E2BIG: [IO_ERROR_RESOURCE_EXHAUSTED, "argument list too long"],
  EACCES: [IO_ERROR_PERMISSION_DENIED, "permission denied"],
  EADDRINUSE: [IO_ERROR_RESOURCE_BUSY, "address already in use"],
  EADDRNOTAVAIL: [IO_ERROR_UNSUPPORTED_OPERATION, "address not available"],
  EAFNOSUPPORT: [IO_ERROR_UNSUPPORTED_OPERATION, "address family not supported"],
  EAGAIN: [IO_ERROR_RESOURCE_EXHAUSTED, "resource temporarily unavailable"],
  EBADF: [IO_ERROR_INVALID_ARGUMENT, "bad file descriptor"],
  EBUSY: [IO_ERROR_RESOURCE_BUSY, "resource busy or locked"],
  ECONNABORTED: [IO_ERROR_PERMISSION_DENIED, "software caused connection abort"],
  ECONNREFUSED: [IO_ERROR_NO_SUCH_THING, "connection refused"],
  ECONNRESET: [IO_ERROR_RESOURCE_VANISHED, "connection reset by peer"],
  EDESTADDRREQ: [IO_ERROR_INVALID_ARGUMENT, "destination address required"],
  EEXIST: [IO_ERROR_ALREADY_EXISTS, "file already exists"],
  EFAULT: [IO_ERROR_OTHER, "bad address in system call argument"],
  EFBIG: [IO_ERROR_PERMISSION_DENIED, "file too large"],
  EHOSTUNREACH: [IO_ERROR_NO_SUCH_THING, "host is unreachable"],
  EILSEQ: [IO_ERROR_INVALID_ARGUMENT, "illegal byte sequence"],
  EINTR: [IO_ERROR_INTERRUPTED, "interrupted system call"],
  EINVAL: [IO_ERROR_INVALID_ARGUMENT, "invalid argument"],
  EIO: [IO_ERROR_HARDWARE_FAULT, "i/o error"],
  EISCONN: [IO_ERROR_ALREADY_EXISTS, "socket is already connected"],
  EISDIR: [IO_ERROR_INAPPROPRIATE_TYPE, "illegal operation on a directory"],
  ELOOP: [IO_ERROR_INVALID_ARGUMENT, "too many symbolic links encountered"],
  EMFILE: [IO_ERROR_RESOURCE_EXHAUSTED, "too many open files"],
  EMLINK: [IO_ERROR_RESOURCE_EXHAUSTED, "too many links"],
  EMSGSIZE: [IO_ERROR_RESOURCE_EXHAUSTED, "message too long"],
  ENAMETOOLONG: [IO_ERROR_INVALID_ARGUMENT, "name too long"],
  ENETDOWN: [IO_ERROR_RESOURCE_VANISHED, "network is down"],
  ENETUNREACH: [IO_ERROR_NO_SUCH_THING, "network is unreachable"],
  ENFILE: [IO_ERROR_RESOURCE_EXHAUSTED, "file table overflow"],
  ENOBUFS: [IO_ERROR_RESOURCE_EXHAUSTED, "no buffer space available"],
  ENODEV: [IO_ERROR_UNSUPPORTED_OPERATION, "no such device"],
  ENOENT: [IO_ERROR_NO_FILE_OR_DIRECTORY, "no such file or directory"],
  ENOMEM: [IO_ERROR_RESOURCE_EXHAUSTED, "not enough memory"],
  ENOPROTOOPT: [IO_ERROR_UNSUPPORTED_OPERATION, "protocol not available"],
  ENOSPC: [IO_ERROR_RESOURCE_EXHAUSTED, "no space left on device"],
  ENOSYS: [IO_ERROR_UNSUPPORTED_OPERATION, "function not implemented"],
  ENOTCONN: [IO_ERROR_INVALID_ARGUMENT, "socket is not connected"],
  ENOTDIR: [IO_ERROR_INAPPROPRIATE_TYPE, "not a directory"],
  ENOTEMPTY: [IO_ERROR_UNSATISFIED_CONSTRAINTS, "directory not empty"],
  ENOTSOCK: [IO_ERROR_INVALID_ARGUMENT, "socket operation on non-socket"],
  ENOTTY: [IO_ERROR_ILLEGAL_OPERATION, "inappropriate ioctl for device"],
  ENXIO: [IO_ERROR_NO_SUCH_THING, "no such device or address"],
  EOPNOTSUPP: [IO_ERROR_UNSUPPORTED_OPERATION, "operation not supported on socket"],
  EPERM: [IO_ERROR_PERMISSION_DENIED, "operation not permitted"],
  EPIPE: [IO_ERROR_RESOURCE_VANISHED, "broken pipe"],
  EPROTO: [IO_ERROR_PROTOCOL, "protocol error"],
  EPROTONOSUPPORT: [IO_ERROR_PROTOCOL, "protocol not supported"],
  EPROTOTYPE: [IO_ERROR_PROTOCOL, "protocol wrong type for socket"],
  ERANGE: [IO_ERROR_UNSUPPORTED_OPERATION, "result too large"],
  EROFS: [IO_ERROR_PERMISSION_DENIED, "read-only file system"],
  ESPIPE: [IO_ERROR_UNSUPPORTED_OPERATION, "invalid seek"],
  ESRCH: [IO_ERROR_NO_SUCH_THING, "no such process"],
  ETIMEDOUT: [IO_ERROR_TIME_EXPIRED, "connection timed out"],
  ETXTBSY: [IO_ERROR_RESOURCE_BUSY, "text file is busy"],
  EXDEV: [IO_ERROR_UNSUPPORTED_OPERATION, "cross-device link not permitted"],
  ENODATA: [IO_ERROR_NO_SUCH_THING, "no data available"]
};
function systemError(e) {
  if (!(e instanceof Error)) return null;
  const code = Reflect.get(e, "code");
  const errno = Reflect.get(e, "errno");
  return typeof code === "string" && typeof errno === "number" ? {
    code,
    errno
  } : null;
}
function ioErrorOf(e, fname) {
  if (e instanceof Error && e.name === "UnsupportedOperation") return lean_mk_io_error_unsupported_operation(e.message);
  const sys = systemError(e);
  if (sys !== null) {
    const [tag, details] = UV_ERRORS[sys.code] ?? [IO_ERROR_OTHER, `Unknown system error ${sys.errno}`];
    return mkIoError(tag, fname, -sys.errno, details);
  }
  return lean_mk_io_user_error(String(e instanceof Error ? e.message : e));
}
function mkStream(fields) {
  return lean_ctor(0, 6, 0, 0, ...fields);
}
function mkWriteStream(fd, write) {
  return mkStream([
    () => lean_io_result_mk_ok(0),
    (_n) => lean_io_result_mk_ok(/* @__PURE__ */ new Uint8Array(0)),
    (buf) => {
      write(asBytes(buf));
      return lean_io_result_mk_ok(0);
    },
    () => lean_io_result_mk_ok(""),
    (s) => {
      write(asString(s));
      return lean_io_result_mk_ok(0);
    },
    () => lean_bool(platform.isTty(fd))
  ]);
}
function readLine(fd) {
  const bytes = [];
  const one = /* @__PURE__ */ new Uint8Array(1);
  for (; ; ) {
    if (platform.readFd(fd, one) === 0) break;
    const c = one[0] ?? 0;
    bytes.push(c);
    if (c === 10) break;
  }
  return decodeUtf8(Uint8Array.from(bytes));
}
function readBytes(fd, n) {
  const buf = new Uint8Array(n);
  const got = platform.readFd(fd, buf);
  return buf.slice(0, got);
}
function ioAction(act, fname = null) {
  try {
    return lean_io_result_mk_ok(act());
  } catch (e) {
    return lean_io_result_mk_error(ioErrorOf(e, fname));
  }
}
function mkStdinStream() {
  return mkStream([
    () => lean_io_result_mk_ok(0),
    (n) => ioAction(() => readBytes(0, Number(n))),
    (_b) => lean_io_result_mk_ok(0),
    () => ioAction(() => readLine(0)),
    (_s) => lean_io_result_mk_ok(0),
    () => lean_bool(platform.isTty(0))
  ]);
}
var stdoutStream = mkWriteStream(1, (x) => platform.writeStdout(x));
var stderrStream = mkWriteStream(2, (x) => platform.writeStderr(x));
var stdinStream = mkStdinStream();
var natDesc = { kind: "nat" };
var intDesc = { kind: "int" };
var boolDesc = { kind: "bool" };
var charDesc = { kind: "char" };
var stringDesc = { kind: "string" };
var floatDesc = { kind: "float" };
var float32Desc = { kind: "float32" };
var unitDesc = { kind: "unit" };
var usizeDesc = { kind: "usize" };
var isizeDesc = { kind: "isize" };
function uintDesc(bits) {
  return {
    kind: "uint",
    bits
  };
}
function sintDesc(bits) {
  return {
    kind: "sint",
    bits
  };
}
function listDesc(item) {
  return {
    kind: "list",
    item
  };
}
function optionDesc(item, absent) {
  return {
    kind: "option",
    item,
    absent
  };
}
function refDesc(get) {
  return {
    kind: "ref",
    get
  };
}
function typeDesc(node) {
  return node;
}
var LeanValidationError = class extends Error {
  issues;
  constructor(issues) {
    super(issues.map((i) => `${i.path.map(String).join(".")}: ${i.message}`).join("\n"));
    this.name = "LeanValidationError";
    this.issues = issues;
  }
};
var LONE_SURROGATE = /[\uD800-\uDFFF]/u;
var DECIMAL = /^-?(?:0|[1-9][0-9]*)$/u;
var UNSIGNED = /^(?:0|[1-9][0-9]*)$/u;
function unreachable(d) {
  throw new TypeError(`leanfran runtime: unknown type descriptor ${JSON.stringify(d)}`);
}
function resolve(d) {
  let cur = d;
  while (cur.kind === "ref") cur = cur.get();
  return cur;
}
function expected(d) {
  switch (d.kind) {
    case "nat":
      return "a natural number (a non-negative bigint or safe integer)";
    case "int":
      return "an integer (a bigint or safe integer)";
    case "uint":
      return d.bits === 64 ? "a UInt64 (a bigint)" : `a UInt${d.bits} (an integer number)`;
    case "sint":
      return d.bits === 64 ? "an Int64 (a bigint)" : `an Int${d.bits} (an integer number)`;
    case "usize":
      return "a USize (a bigint)";
    case "isize":
      return "an ISize (a bigint)";
    case "bool":
      return "a boolean";
    case "char":
      return "a Char (a string of one Unicode scalar value)";
    case "string":
      return "a string without lone surrogates";
    case "float":
    case "float32":
      return "a number";
    case "unit":
      return "undefined";
    case "list":
    case "array":
      return "an array";
    case "option":
      return d.absent === "null" ? "a value or null" : "a value or undefined";
    case "prod":
      return "an array of two elements";
    case "except":
      return "an object { ok: true, value } or { ok: false, error }";
    case "fin":
      return `a natural number below ${d.bound}`;
    case "struct":
      return `an object ${d.name}`;
    case "enum":
      return `one of ${d.ctors.map((c) => JSON.stringify(c)).join(", ")}`;
    case "inductive":
      return `a ${d.name} (an object with a constructor name in ${JSON.stringify(d.tagKey)}, or its JSON form)`;
    case "subtype":
      return expected(d.base);
    case "model":
      return `a ${d.name}`;
    case "ref":
      return expected(d.get());
  }
  return unreachable(d);
}
function integer(v, json) {
  if (typeof v === "bigint") return v;
  if (typeof v === "number" && Number.isSafeInteger(v)) return BigInt(v);
  if (json && typeof v === "string" && DECIMAL.test(v)) return BigInt(v);
  return null;
}
function wholeNumber(v) {
  return typeof v === "number" && Number.isInteger(v) ? BigInt(v) : null;
}
function inRange(v, bits, signed, big, json, text = false) {
  if (big && !signed && (text || typeof v === "string") && !(typeof v === "string" && UNSIGNED.test(v))) return null;
  const i = big || json ? integer(v, json) : typeof v === "number" && Number.isInteger(v) ? BigInt(v) : null;
  if (i === null || big && !json && typeof v !== "bigint") return null;
  const n = BigInt(bits);
  const lo = signed ? -(1n << n - 1n) : 0n;
  const hi = signed ? 1n << n - 1n : 1n << n;
  return i >= lo && i < hi ? i : null;
}
function isObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function record(v, key) {
  if (typeof v !== "object" || v === null || !Object.hasOwn(v, key)) return {
    found: false,
    value: void 0
  };
  return {
    found: true,
    value: Reflect.get(v, key)
  };
}
function charCode(v) {
  if (typeof v !== "string") return null;
  const cp = v.codePointAt(0);
  if (cp === void 0 || String.fromCodePoint(cp) !== v || cp >= 55296 && cp <= 57343) return null;
  return cp;
}
function floatValue(v, json) {
  if (typeof v === "number") return v;
  if (!json) return null;
  if (typeof v === "bigint") return Number(v);
  if (v === "NaN") return NaN;
  if (v === "Infinity") return Number.POSITIVE_INFINITY;
  if (v === "-Infinity") return Number.NEGATIVE_INFINITY;
  return null;
}
function isUnit(v, json) {
  return v === void 0 || json && isObject(v) && Object.keys(v).length === 0;
}
function isAbsent(v, absent, json) {
  if (json) return v === null || v === void 0;
  return absent === "null" ? v === null : v === void 0;
}
function objectInputs(variant, v, path) {
  return variant.fields.map((f) => f.flat ? {
    value: v,
    path
  } : {
    value: record(v, f.key).value,
    path: [...path, f.key]
  });
}
function jsonInputs(variant, payload, path) {
  const at = [...path, variant.name];
  if (!variant.positional) return isObject(payload) ? objectInputs(variant, payload, at) : null;
  if (variant.fields.length === 1) return [{
    value: payload,
    path: at
  }];
  if (!Array.isArray(payload) || payload.length !== variant.fields.length) return null;
  return payload.map((value, i) => ({
    value,
    path: [...at, i]
  }));
}
function pick(d, v, path, json) {
  const tag = record(v, d.tagKey);
  if (isObject(v) && typeof tag.value === "string") {
    const variant2 = d.variants.find((x) => x.name === tag.value);
    if (variant2 !== void 0) return {
      variant: variant2,
      inputs: objectInputs(variant2, v, path)
    };
  }
  if (!json) return null;
  if (typeof v === "string") {
    const variant2 = d.variants.find((x) => x.name === v && x.fields.length === 0);
    return variant2 === void 0 ? null : {
      variant: variant2,
      inputs: []
    };
  }
  if (!isObject(v)) return null;
  const keys = Object.keys(v);
  const only = keys[0];
  if (keys.length !== 1 || only === void 0) return null;
  const variant = d.variants.find((x) => x.name === only && x.fields.length !== 0);
  if (variant === void 0) return null;
  const inputs = jsonInputs(variant, Reflect.get(v, only), path);
  return inputs === null ? null : {
    variant,
    inputs
  };
}
function store(c, f, x) {
  switch (f.slot) {
    case "obj":
      c.fields[f.at] = x;
      return;
    case "usize":
      lean_ctor_uset(c, f.at, asNat(x));
      return;
    case "u8":
      lean_ctor_set_u8(c, f.at, lean_unbox(x));
      return;
    case "u16":
      lean_ctor_set_u16(c, f.at, lean_unbox(x));
      return;
    case "u32":
      lean_ctor_set_u32(c, f.at, lean_unbox(x));
      return;
    case "u64":
      lean_ctor_set_u64(c, f.at, asNat(x));
      return;
    case "f64":
      lean_ctor_set_f64(c, f.at, lean_unbox(x));
      return;
    case "f32":
      lean_ctor_set_f32(c, f.at, lean_unbox(x));
      return;
    case "none":
      return;
  }
  unreachable(f.slot);
}
function load(x, f) {
  switch (f.slot) {
    case "obj":
      return lean_ctor_get(x, f.at);
    case "usize":
      return lean_ctor_uget(x, f.at);
    case "u8":
      return lean_ctor_get_u8(x, f.at);
    case "u16":
      return lean_ctor_get_u16(x, f.at);
    case "u32":
      return lean_ctor_get_u32(x, f.at);
    case "u64":
      return lean_ctor_get_u64(x, f.at);
    case "f64":
      return lean_ctor_get_f64(x, f.at);
    case "f32":
      return lean_ctor_get_f32(x, f.at);
    case "none":
      return 0;
  }
  return unreachable(f.slot);
}
function build(variant, values) {
  if (variant.size === 0 && variant.usize === 0 && variant.ssize === 0) return variant.cidx;
  const c = lean_alloc_ctor(variant.cidx, variant.size, variant.usize, variant.ssize);
  variant.fields.forEach((f, i) => store(c, f, values[i]));
  return c;
}
function checkInvariants(owner, variant, values, path, issues) {
  for (const inv of variant.invariants) if (!inv.decide(...inv.args.map((i) => shared(values[i])))) issues.push({
    message: `${owner}.${inv.field}: ${inv.prop}`,
    path
  });
}
function ownerName(d, v) {
  return d.kind === "struct" ? d.name : `${d.name}.${v.name}`;
}
function segment(p) {
  if (typeof p === "string" || typeof p === "number" || typeof p === "symbol") return p;
  const key = record(p, "key").value;
  if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") return key;
  return String(key);
}
function read(v, key) {
  return typeof v === "object" && v !== null || typeof v === "function" ? Reflect.get(v, key) : void 0;
}
function standardValidate(schema2, value) {
  const std = read(schema2, "~standard");
  const validate = read(std, "validate");
  if (typeof validate !== "function") throw new TypeError("leanfran runtime: the model is not a Standard Schema");
  const r = Reflect.apply(validate, std, [value]);
  if (r instanceof Promise) throw new TypeError("leanfran runtime: the model's ~standard.validate returned a Promise");
  const issues = read(r, "issues");
  if (Array.isArray(issues)) return {
    value: void 0,
    issues: issues.map((i) => {
      const p = read(i, "path");
      const segments = Array.isArray(p) ? p : [];
      return {
        message: String(read(i, "message")),
        path: segments.map(segment)
      };
    })
  };
  return {
    value: read(r, "value"),
    issues: null
  };
}
function modelSchema(d) {
  const s = blockRegistry().models.get(d.key);
  if (s === void 0) throw new TypeError(`leanfran runtime: the model ${d.name} (${d.key}) is not registered; the lean(...) block that declares it has not run`);
  return s;
}
function runModel(d, v, path, issues) {
  const r = standardValidate(modelSchema(d), v);
  if (r.issues !== null) {
    for (const i of r.issues) issues.push({
      message: i.message,
      path: [...path, ...i.path]
    });
    return {
      ok: false,
      value: void 0
    };
  }
  return {
    ok: true,
    value: r.value
  };
}
function shared(x) {
  lean_inc(x);
  return x;
}
function encode(d, v, path, cx) {
  const bad = () => {
    cx.issues.push({
      message: `expected ${expected(d)}`,
      path
    });
  };
  switch (d.kind) {
    case "nat": {
      const i = cx.model === true ? wholeNumber(v) : integer(v, cx.json);
      return i !== null && i >= 0n ? i : bad();
    }
    case "int":
      return (cx.model === true ? wholeNumber(v) : integer(v, cx.json)) ?? bad();
    case "uint":
    case "sint": {
      const i = inRange(v, d.bits, d.kind === "sint", d.bits === 64, cx.json, cx.text);
      if (i === null) return bad();
      return d.bits === 64 ? i : Number(BigInt.asUintN(d.bits, i));
    }
    case "usize":
      return inRange(v, 64, false, true, cx.json, cx.text) ?? bad();
    case "isize":
      return inRange(v, 64, true, true, cx.json) ?? bad();
    case "bool":
      return typeof v === "boolean" ? v ? 1 : 0 : bad();
    case "char":
      return charCode(v) ?? bad();
    case "string":
      return typeof v === "string" && !LONE_SURROGATE.test(v) ? v : bad();
    case "float":
      return floatValue(v, cx.json && cx.model !== true) ?? bad();
    case "float32": {
      const f = floatValue(v, cx.json);
      return f === null ? bad() : Math.fround(f);
    }
    case "unit":
      return isUnit(v, cx.json) ? 0 : bad();
    case "list": {
      if (!Array.isArray(v)) return bad();
      const encoded = v.map((x, i) => encode(d.item, x, [...path, i], cx));
      let out = 0;
      for (let i = encoded.length - 1; i >= 0; i--) out = lean_ctor(1, 2, 0, 0, encoded[i], out);
      return out;
    }
    case "array":
      if (!Array.isArray(v)) return bad();
      return v.map((x, i) => encode(d.item, x, [...path, i], cx));
    case "option":
      return isAbsent(v, d.absent, cx.json) ? 0 : lean_ctor(1, 1, 0, 0, encode(d.item, v, path, cx));
    case "prod": {
      if (!Array.isArray(v) || v.length !== 2) return bad();
      const pair = v;
      return lean_ctor(0, 2, 0, 0, encode(d.fst, pair[0], [...path, 0], cx), encode(d.snd, pair[1], [...path, 1], cx));
    }
    case "except": {
      const ok = record(v, "ok");
      const value = record(v, "value");
      const error = record(v, "error");
      if (ok.value === true && value.found) return lean_ctor(1, 1, 0, 0, encode(d.value, value.value, [...path, "value"], cx));
      if (ok.value === false && error.found) return lean_ctor(0, 1, 0, 0, encode(d.error, error.value, [...path, "error"], cx));
      if (cx.json && isObject(v) && Object.keys(v).length === 1) {
        if (ok.found) return lean_ctor(1, 1, 0, 0, encode(d.value, ok.value, [...path, "ok"], cx));
        if (error.found) return lean_ctor(0, 1, 0, 0, encode(d.error, error.value, [...path, "error"], cx));
      }
      return bad();
    }
    case "fin": {
      const i = integer(v, cx.json);
      return i !== null && i >= 0n && i < d.bound ? i : bad();
    }
    case "struct":
      if (!isObject(v)) return bad();
      return encodeVariant(d, d.variant, objectInputs(d.variant, v, path), d.trivial, path, cx);
    case "enum": {
      const i = typeof v === "string" ? d.ctors.indexOf(v) : -1;
      return i >= 0 ? i : bad();
    }
    case "inductive": {
      const p = pick(d, v, path, cx.json);
      if (p === null) return bad();
      return encodeVariant(d, p.variant, p.inputs, null, path, cx);
    }
    case "subtype": {
      const before = cx.issues.length;
      const x = encode(d.base, v, path, cx);
      if (cx.issues.length === before && !d.invariant.decide(shared(x))) cx.issues.push({
        message: `${d.name}.${d.invariant.field}: ${d.invariant.prop}`,
        path
      });
      return x;
    }
    case "model": {
      const r = runModel(d, v, path, cx.issues);
      return r.ok ? encode(d.struct, r.value, path, {
        json: true,
        model: true,
        issues: cx.issues
      }) : void 0;
    }
    case "ref":
      return encode(d.get(), v, path, cx);
  }
  return unreachable(d);
}
function encodeVariant(d, variant, inputs, trivial, path, cx) {
  const before = cx.issues.length;
  const values = variant.fields.map((f, i) => {
    const input = inputs[i];
    return encode(f.desc, input?.value, input?.path ?? path, cx);
  });
  if (cx.issues.length === before) checkInvariants(ownerName(d, variant), variant, values, path, cx.issues);
  if (trivial !== null) return values[trivial];
  return build(variant, values);
}
function check(d, v, path, issues, text) {
  const bad = () => {
    issues.push({
      message: `expected ${expected(d)}`,
      path
    });
  };
  switch (d.kind) {
    case "nat":
    case "int":
    case "usize":
    case "isize":
    case "fin": {
      const before = issues.length;
      const x = encode(d, v, path, {
        json: true,
        text,
        issues
      });
      if (issues.length !== before) return void 0;
      if (d.kind === "fin" && d.bound <= 1n << 32n) return Number(asNat(x));
      return x;
    }
    case "uint":
    case "sint": {
      const i = inRange(v, d.bits, d.kind === "sint", d.bits === 64, true, text);
      if (i === null) return bad();
      return d.bits === 64 ? i : Number(i);
    }
    case "bool":
      return typeof v === "boolean" ? v : bad();
    case "char":
      return charCode(v) === null ? bad() : v;
    case "string":
      return typeof v === "string" && !LONE_SURROGATE.test(v) ? v : bad();
    case "float":
      return floatValue(v, true) ?? bad();
    case "float32": {
      const f = floatValue(v, true);
      return f === null ? bad() : Math.fround(f);
    }
    case "unit":
      return isUnit(v, true) ? void 0 : bad();
    case "list":
    case "array":
      if (!Array.isArray(v)) return bad();
      return v.map((x, i) => check(d.item, x, [...path, i], issues, text));
    case "option":
      if (isAbsent(v, d.absent, true)) return d.absent === "null" ? null : void 0;
      return check(d.item, v, path, issues, text);
    case "prod": {
      if (!Array.isArray(v) || v.length !== 2) return bad();
      const pair = v;
      return [check(d.fst, pair[0], [...path, 0], issues, text), check(d.snd, pair[1], [...path, 1], issues, text)];
    }
    case "except": {
      const ok = record(v, "ok");
      const value = record(v, "value");
      const error = record(v, "error");
      if (ok.value === true && value.found) return {
        ok: true,
        value: check(d.value, value.value, [...path, "value"], issues, text)
      };
      if (ok.value === false && error.found) return {
        ok: false,
        error: check(d.error, error.value, [...path, "error"], issues, text)
      };
      if (isObject(v) && Object.keys(v).length === 1) {
        if (ok.found) return {
          ok: true,
          value: check(d.value, ok.value, [...path, "ok"], issues, text)
        };
        if (error.found) return {
          ok: false,
          error: check(d.error, error.value, [...path, "error"], issues, text)
        };
      }
      return bad();
    }
    case "struct":
      if (!isObject(v)) return bad();
      return checkVariant(d, d.variant, objectInputs(d.variant, v, path), path, issues, text, {});
    case "enum":
      return typeof v === "string" && d.ctors.includes(v) ? v : bad();
    case "inductive": {
      const p = pick(d, v, path, true);
      if (p === null) return bad();
      return checkVariant(d, p.variant, p.inputs, path, issues, text, { [d.tagKey]: p.variant.name });
    }
    case "subtype": {
      const before = issues.length;
      const x = check(d.base, v, path, issues, text);
      if (issues.length === before) {
        const lean = encode(d.base, x, path, {
          json: false,
          issues
        });
        if (issues.length === before && !d.invariant.decide(shared(lean))) issues.push({
          message: `${d.name}.${d.invariant.field}: ${d.invariant.prop}`,
          path
        });
      }
      return x;
    }
    case "model":
      return runModel(d, v, path, issues).value;
    case "ref":
      return check(d.get(), v, path, issues, text);
  }
  return unreachable(d);
}
function checkVariant(d, variant, inputs, path, issues, text, head) {
  const before = issues.length;
  const outputs = variant.fields.map((f, i) => {
    const input = inputs[i];
    return check(f.desc, input?.value, input?.path ?? path, issues, text);
  });
  if (issues.length !== before) return void 0;
  if (variant.invariants.length !== 0) {
    const values = variant.fields.map((f, i) => encode(f.desc, outputs[i], path, {
      json: false,
      issues
    }));
    if (issues.length !== before) return void 0;
    checkInvariants(ownerName(d, variant), variant, values, path, issues);
  }
  return assemble(variant, outputs, head);
}
function assemble(variant, outputs, head) {
  const out = { ...head };
  variant.fields.forEach((f, i) => {
    const x = outputs[i];
    if (f.flat) Object.assign(out, x);
    else if (x !== void 0 || resolve(f.desc).kind !== "option") out[f.key] = x;
  });
  return out;
}
function decodeVariant(variant, x, trivial, head, loose) {
  return assemble(variant, variant.fields.map((f, i) => decode(f.desc, trivial === null ? load(x, f) : i === trivial ? x : 0, loose)), head);
}
function modelValue(d, v, loose) {
  switch (d.kind) {
    case "nat":
    case "int":
      if (typeof v !== "bigint" || BigInt(Number(v)) === v) return Number(v);
      if (loose) return v;
      throw new RangeError(`leanfran runtime: the integer ${v} of a model is not a number`);
    case "list":
      return Array.isArray(v) ? v.map((x) => modelValue(d.item, x, loose)) : v;
    case "option":
      return v === null || v === void 0 ? null : modelValue(d.item, v, loose);
    case "struct":
      return Object.fromEntries(d.variant.fields.flatMap((f) => {
        const x = record(v, f.key).value;
        return f.omitNone && (x === null || x === void 0) ? [] : [[f.key, modelValue(f.desc, x, loose)]];
      }));
    case "ref":
      return modelValue(d.get(), v, loose);
    default:
      return v;
  }
}
function decode(d, x, loose = false) {
  switch (d.kind) {
    case "nat":
    case "int":
    case "usize":
      return asNat(x);
    case "uint":
      return d.bits === 64 ? asNat(x) : lean_unbox(x);
    case "sint":
      return d.bits === 64 ? BigInt.asIntN(64, asNat(x)) : Number(BigInt.asIntN(d.bits, BigInt(lean_unbox(x))));
    case "isize":
      return BigInt.asIntN(64, asNat(x));
    case "bool":
      return lean_unbox(x) !== 0;
    case "char":
      return String.fromCodePoint(lean_unbox(x));
    case "string":
      return asString(x);
    case "float":
    case "float32":
      return lean_unbox(x);
    case "unit":
      return;
    case "list": {
      const out = [];
      let cur = x;
      while (lean_tag(cur) === 1) {
        const cell = asCtor(cur);
        out.push(decode(d.item, cell.fields[0], loose));
        cur = cell.fields[1];
      }
      return out;
    }
    case "array":
      return asArray(x).map((e) => decode(d.item, e, loose));
    case "option":
      if (lean_tag(x) === 0) return d.absent === "null" ? null : void 0;
      return decode(d.item, asCtor(x).fields[0], loose);
    case "prod": {
      const c = asCtor(x);
      return [decode(d.fst, c.fields[0], loose), decode(d.snd, c.fields[1], loose)];
    }
    case "except": {
      const c = asCtor(x);
      return c.tag === 1 ? {
        ok: true,
        value: decode(d.value, c.fields[0], loose)
      } : {
        ok: false,
        error: decode(d.error, c.fields[0], loose)
      };
    }
    case "fin":
      return d.bound <= 1n << 32n ? Number(asNat(x)) : asNat(x);
    case "struct":
      return decodeVariant(d.variant, x, d.trivial, {}, loose);
    case "enum": {
      const cidx = lean_unbox(x);
      const name = d.ctors[cidx];
      if (name === void 0) throw new TypeError(`leanfran runtime: ${d.name} has no constructor ${cidx}`);
      return name;
    }
    case "inductive": {
      const tag = lean_tag(x);
      const variant = d.variants.find((v) => v.cidx === tag);
      if (variant === void 0) throw new TypeError(`leanfran runtime: ${d.name} has no constructor ${tag}`);
      return decodeVariant(variant, x, null, { [d.tagKey]: variant.name }, loose);
    }
    case "subtype":
      return decode(d.base, x, loose);
    case "model":
      return modelValue(d.struct, decode(d.struct, x, loose), loose);
    case "ref":
      return decode(d.get(), x, loose);
  }
  return unreachable(d);
}
function checkValue(d, v, text = false) {
  const issues = [];
  const value = check(d, v, [], issues, text);
  return issues.length === 0 ? { value } : { issues };
}
function toLean(d, v, name) {
  const issues = [];
  const out = encode(d, v, [name], {
    json: false,
    issues
  });
  if (issues.length > 0) throw new LeanValidationError(issues);
  return out;
}
function toTs(d, x) {
  return decode(d, x);
}

// node_modules/leanfran/dist/node-B3DpEsaq.js
function isEof(e) {
  if (!(e instanceof Error) || !("code" in e)) return false;
  return e.code === "EOF" || e.code === "EAGAIN";
}
function nodePlatform() {
  let fsCache = null;
  const nodeFs = () => {
    fsCache ??= process.getBuiltinModule("node:fs");
    return fsCache;
  };
  let ttyCache = null;
  const nodeTty = () => {
    ttyCache ??= process.getBuiltinModule("node:tty");
    return ttyCache;
  };
  return {
    target: "node",
    writeStdout: (data) => {
      process.stdout.write(data);
    },
    writeStderr: (data) => {
      process.stderr.write(data);
    },
    readFd: (fd, buf) => {
      try {
        return nodeFs().readSync(fd, buf, 0, buf.length, null);
      } catch (e) {
        if (isEof(e)) return 0;
        throw e;
      }
    },
    writeFd: (fd, data) => {
      nodeFs().writeSync(fd, data);
    },
    openFile: (path, flags) => nodeFs().openSync(path, flags),
    isTty: (fd) => nodeTty().isatty(fd),
    getenv: (name) => process.env[name],
    argv: () => process.argv.slice(2),
    exit: (code) => process.exit(code),
    setExitCode: (code) => {
      process.exitCode = code;
    }
  };
}

// node_modules/leanfran/dist/schema-BVOn19HV.js
var digitRange = (low, high) => low === high ? low : `[${low}-${high}]`;
var anyDigits = (n) => n === 0 ? "" : n === 1 ? "[0-9]" : `[0-9]{${n}}`;
var alternatives = (patterns) => patterns.length === 1 ? patterns[0] ?? "" : `(${patterns.join("|")})`;
var next = (digit, step) => String.fromCharCode(digit.charCodeAt(0) + step);
function sameLength(low, high) {
  const a = low.slice(0, 1);
  const b = high.slice(0, 1);
  if (a === "") return "";
  if (a === b) return a + sameLength(low.slice(1), high.slice(1));
  const rest = low.length - 1;
  const zeros = "0".repeat(rest);
  const nines = "9".repeat(rest);
  const patterns = [];
  let first = a;
  let last = b;
  if (low.slice(1) !== zeros) {
    first = next(a, 1);
    patterns.push(a + sameLength(low.slice(1), nines));
  }
  if (high.slice(1) !== nines) last = next(b, -1);
  if (first <= last) patterns.push(digitRange(first, last) + anyDigits(rest));
  if (high.slice(1) !== nines) patterns.push(b + sameLength(zeros, high.slice(1)));
  return alternatives(patterns);
}
function decimals(low, high) {
  const least = low < 0n ? 0n : low;
  if (least > high) return "x^";
  const patterns = [];
  for (let n = least.toString().length; n <= high.toString().length; n++) {
    const from = n > 1 && 10n ** BigInt(n - 1) > least ? 10n ** BigInt(n - 1) : least;
    const to = 10n ** BigInt(n) - 1n < high ? 10n ** BigInt(n) - 1n : high;
    patterns.push(sameLength(from.toString(), to.toString()));
  }
  return `^${alternatives(patterns)}$`;
}
function decimalString(bounds) {
  let low = 0n;
  let high = 2n ** 64n - 1n;
  for (const [key, value] of Object.entries(bounds)) {
    const n = BigInt(value);
    if (key === "minimum" && n > low) low = n;
    if (key === "exclusiveMinimum" && n + 1n > low) low = n + 1n;
    if (key === "maximum" && n < high) high = n;
    if (key === "exclusiveMaximum" && n - 1n < high) high = n - 1n;
  }
  return {
    type: "string",
    pattern: decimals(low, high)
  };
}
var TARGETS = [
  "draft-2020-12",
  "draft-07",
  "openapi-3.0"
];
function isTarget(t) {
  return TARGETS.includes(t);
}
function isRecord(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function unreachable2(d) {
  throw new TypeError(`leanfran: unknown type descriptor ${JSON.stringify(d)}`);
}
function tighter(key, value, previous) {
  if (typeof previous !== "number") return true;
  return key.startsWith("max") || key === "exclusiveMaximum" ? value < previous : value > previous;
}
function withBounds(s, bounds) {
  const limited = Object.fromEntries(Object.entries(bounds).map(([k, v]) => [k, Number(v)]));
  if (Object.keys(limited).length === 0) return s;
  if ("$ref" in s || "anyOf" in s || "oneOf" in s || "allOf" in s) return { allOf: [s, limited] };
  const out = { ...s };
  for (const [key, value] of Object.entries(limited)) if (tighter(key, value, out[key])) out[key] = value;
  return out;
}
function modelJsonSchema(key, name, target) {
  const s = blockRegistry().models.get(key);
  const std = isRecord(s) || typeof s === "function" ? Reflect.get(s, "~standard") : void 0;
  const converter = isRecord(std) ? std["jsonSchema"] : void 0;
  const input = isRecord(converter) ? converter["input"] : void 0;
  if (typeof input !== "function") throw new TypeError(`leanfran: the model ${name} (${key}) is not registered as a Standard JSON Schema; the lean(...) block that declares it has not run`);
  const out = Reflect.apply(input, converter, [{ target }]);
  if (!isRecord(out)) throw new TypeError(`leanfran: the JSON Schema of the model ${name} is not an object`);
  const { $schema: _, ...rest } = out;
  return rest;
}
function openapiBounds(v) {
  if (Array.isArray(v)) return v.map(openapiBounds);
  if (!isRecord(v)) return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) if (k === "exclusiveMinimum" && typeof x === "number") {
    out["minimum"] = x;
    out["exclusiveMinimum"] = true;
  } else if (k === "exclusiveMaximum" && typeof x === "number") {
    out["maximum"] = x;
    out["exclusiveMaximum"] = true;
  } else out[k] = openapiBounds(x);
  return out;
}
function jsonSchemaOf(root, target) {
  if (!isTarget(target)) throw new TypeError(`leanfran: unsupported JSON Schema target ${JSON.stringify(target)} (expected one of ${TARGETS.join(", ")})`);
  const defsKey = target === "draft-2020-12" ? "$defs" : "definitions";
  const defs = /* @__PURE__ */ new Map();
  const needed = /* @__PURE__ */ new Set();
  const stack = [];
  const ref = (name) => ({ $ref: `#/${defsKey}/${name}` });
  const named = (name, make) => {
    if (stack.includes(name)) {
      needed.add(name);
      return ref(name);
    }
    if (defs.has(name)) return ref(name);
    stack.push(name);
    const s = make();
    stack.pop();
    if (!needed.has(name)) return s;
    defs.set(name, s);
    return ref(name);
  };
  const constant = (v) => target === "openapi-3.0" ? {
    type: "string",
    enum: [v]
  } : { const: v };
  const tuple = (items) => target === "draft-2020-12" ? {
    type: "array",
    prefixItems: items,
    minItems: items.length,
    maxItems: items.length
  } : {
    type: "array",
    items,
    minItems: items.length,
    maxItems: items.length
  };
  const fieldsSchema = (variant) => {
    const properties = {};
    const required = [];
    for (const f of variant.fields) {
      if (f.flat) {
        const parent = fieldsSchema(structVariant(f.desc));
        Object.assign(properties, parent["properties"]);
        const req = parent["required"];
        if (Array.isArray(req)) {
          for (const r of req) if (typeof r === "string") required.push(r);
        }
        continue;
      }
      properties[f.key] = bounded(f.desc, f.bounds);
      if (resolve(f.desc).kind !== "option") required.push(f.key);
    }
    return {
      type: "object",
      properties,
      required,
      additionalProperties: false
    };
  };
  const bounded = (d, bounds) => {
    const r = resolve(d);
    if (r.kind === "uint" && r.bits === 64 || r.kind === "usize") return decimalString(bounds);
    return withBounds(gen(d), bounds);
  };
  const gen = (d) => {
    switch (d.kind) {
      case "nat":
        return {
          type: "integer",
          minimum: 0
        };
      case "int":
        return { type: "integer" };
      case "uint":
        return d.bits === 64 ? decimalString({}) : {
          type: "integer",
          minimum: 0,
          maximum: 2 ** d.bits - 1
        };
      case "sint":
        return d.bits === 64 ? {
          type: "integer",
          minimum: -(2 ** 63),
          exclusiveMaximum: 2 ** 63
        } : {
          type: "integer",
          minimum: -(2 ** (d.bits - 1)),
          maximum: 2 ** (d.bits - 1) - 1
        };
      case "usize":
        return decimalString({});
      case "isize":
        return {
          type: "integer",
          minimum: -(2 ** 63),
          exclusiveMaximum: 2 ** 63
        };
      case "fin":
        return {
          type: "integer",
          minimum: 0,
          exclusiveMaximum: Number(d.bound)
        };
      case "bool":
        return { type: "boolean" };
      case "char":
        return {
          type: "string",
          minLength: 1,
          maxLength: 1
        };
      case "string":
        return { type: "string" };
      case "float":
      case "float32":
        return { type: "number" };
      case "unit":
        return {
          type: "object",
          additionalProperties: false
        };
      case "list":
      case "array":
        return {
          type: "array",
          items: gen(d.item)
        };
      case "option": {
        const item = gen(d.item);
        if (target !== "openapi-3.0") return { anyOf: [item, { type: "null" }] };
        if ("type" in item && !("$ref" in item)) return {
          ...item,
          nullable: true
        };
        return {
          allOf: [item],
          nullable: true
        };
      }
      case "prod":
        return tuple([gen(d.fst), gen(d.snd)]);
      case "except":
        return { oneOf: [{
          type: "object",
          properties: { ok: gen(d.value) },
          required: ["ok"],
          additionalProperties: false
        }, {
          type: "object",
          properties: { error: gen(d.error) },
          required: ["error"],
          additionalProperties: false
        }] };
      case "struct":
        return named(d.name, () => fieldsSchema(d.variant));
      case "enum":
        return named(d.name, () => ({
          type: "string",
          enum: [...d.ctors]
        }));
      case "inductive":
        return named(d.name, () => ({ oneOf: d.variants.map((v) => {
          if (v.fields.length === 0) return constant(v.name);
          const payload = !v.positional ? fieldsSchema(v) : v.fields.length === 1 && v.fields[0] !== void 0 ? bounded(v.fields[0].desc, v.fields[0].bounds) : tuple(v.fields.map((f) => bounded(f.desc, f.bounds)));
          return {
            type: "object",
            properties: { [v.name]: payload },
            required: [v.name],
            additionalProperties: false
          };
        }) }));
      case "subtype":
        return named(d.name, () => bounded(d.base, d.bounds));
      case "model":
        return named(d.name, () => modelJsonSchema(d.key, d.name, target));
      case "ref":
        return gen(d.get());
    }
    return unreachable2(d);
  };
  const top = gen(root);
  const withDefs = defs.size === 0 ? top : target === "draft-2020-12" ? {
    ...top,
    [defsKey]: Object.fromEntries(defs)
  } : {
    allOf: [top],
    [defsKey]: Object.fromEntries(defs)
  };
  const out = target === "openapi-3.0" ? openapiBounds(withDefs) : withDefs;
  const schemaUri = target === "draft-2020-12" ? "https://json-schema.org/draft/2020-12/schema" : target === "draft-07" ? "http://json-schema.org/draft-07/schema#" : void 0;
  if (!isRecord(out)) throw new TypeError("leanfran: the generated JSON Schema is not an object");
  return schemaUri === void 0 ? { ...out } : {
    $schema: schemaUri,
    ...out
  };
}
function structVariant(d) {
  const r = resolve(d);
  if (r.kind !== "struct") throw new TypeError(`leanfran: a flattened field is not a structure (${r.kind})`);
  return r.variant;
}
function schema(desc) {
  const converter = (options) => jsonSchemaOf(desc, options.target);
  return {
    "~standard": {
      version: 1,
      vendor: "leanfran",
      validate: (value) => checkValue(desc, value),
      jsonSchema: {
        input: converter,
        output: converter
      }
    },
    desc
  };
}
function scalar(desc) {
  return schema(desc);
}
var Nat = scalar(natDesc);
var Int = scalar(intDesc);
var UInt8 = scalar(uintDesc(8));
var UInt16 = scalar(uintDesc(16));
var UInt32 = scalar(uintDesc(32));
var UInt64 = scalar(uintDesc(64));
var USize = scalar(usizeDesc);
var Int8 = scalar(sintDesc(8));
var Int16 = scalar(sintDesc(16));
var Int32 = scalar(sintDesc(32));
var Int64 = scalar(sintDesc(64));
var ISize = scalar(isizeDesc);
var Bool = scalar(boolDesc);
var Char = scalar(charDesc);
var StringSchema = scalar(stringDesc);
var Float = scalar(floatDesc);
var Float32 = scalar(float32Desc);
var Unit = scalar(unitDesc);

// node_modules/leanfran/dist/runtime.js
function lean_nat_add(a, b) {
  return asNat(a) + asNat(b);
}
function lean_nat_sub(a, b) {
  const x = asNat(a);
  const y = asNat(b);
  return x > y ? x - y : 0n;
}
function lean_nat_dec_eq(a, b) {
  return lean_bool(asNat(a) === asNat(b));
}
function lean_nat_dec_le(a, b) {
  return lean_bool(asNat(a) <= asNat(b));
}
function ownArray(a) {
  const src = asArray(a);
  if (lean_is_exclusive(src)) return src;
  const r = src.slice();
  for (const x of r) lean_inc(x);
  r.rc = 1;
  lean_dec(src);
  return r;
}
function lean_array_push(a, v) {
  const b = ownArray(a);
  b.push(v);
  return b;
}
function lean_array_to_list(a) {
  return asArray(a).reduceRight((tl, h) => {
    lean_inc(h);
    return lean_ctor(1, 2, 0, 0, h, tl);
  }, 0);
}
if (typeof process !== "undefined" && typeof process.getBuiltinModule === "function") setPlatform(nodePlatform());

// generated/Verified.ts
function l_List_all__at__IllustrationLogic_checkChangesFast_spec_0__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        lean_dec(x_1);
        const x_3 = 1;
        return x_3;
      }
      case 1: {
        const x_4 = lean_ctor_get(x_2, 0);
        const x_5 = lean_ctor_get(x_2, 1);
        const x_6 = lean_ctor_get(x_1, 0);
        const x_7 = lean_ctor_get(x_1, 1);
        lean_inc(x_6);
        const x_8 = l_List_get_x63_Internal__redArg(x_4, x_6);
        lean_inc(x_7);
        const x_9 = lean_ctor(1, 1, 0, 0, x_7);
        const x_10 = l_Option_instBEq_beq__at__IllustrationLogic_forced_spec_0(x_8, x_9);
        lean_dec(x_9);
        lean_dec(x_8);
        switch (x_10) {
          case 0: {
            lean_dec(x_1);
            return x_10;
          }
          case 1: {
            const t_1 = x_1;
            const t_2 = x_5;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_all__at__IllustrationLogic_checkChangesFast_spec_0(x_1, x_2) {
  return lean_unbox(lean_trampoline(l_List_all__at__IllustrationLogic_checkChangesFast_spec_0__tc(x_1, x_2)));
}
function l_List_all__at__IllustrationLogic_checkChangesFast_spec_1__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        const x_3 = 1;
        return x_3;
      }
      case 1: {
        const x_4 = lean_ctor_get(x_2, 0);
        lean_inc(x_4);
        const x_5 = lean_ctor_get(x_2, 1);
        lean_inc(x_5);
        lean_dec(x_2);
        const x_6 = l_List_all__at__IllustrationLogic_checkChangesFast_spec_0(x_4, x_1);
        switch (x_6) {
          case 0: {
            lean_dec(x_5);
            return x_6;
          }
          case 1: {
            const t_1 = x_1;
            const t_2 = x_5;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_checkChangesFast__tc(x_1, x_2, x_3, x_4) {
  const x_5 = l_IllustrationLogic_fastLineSolutions(x_1, x_2);
  const x_6 = l_List_isEmpty__redArg(x_5);
  switch (x_6) {
    case 0: {
      const x_7 = l_List_zipWith__at__List_zip_spec_0__redArg(x_3, x_4);
      return { tc: 1, f: l_List_all__at__IllustrationLogic_checkChangesFast_spec_1__tc, a: [x_5, x_7] };
    }
    case 1: {
      lean_dec(x_5);
      lean_dec(x_4);
      lean_dec(x_3);
      const x_9 = 0;
      return x_9;
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_IllustrationLogic_checkChangesFast(x_1, x_2, x_3, x_4) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_checkChangesFast__tc(x_1, x_2, x_3, x_4)));
}
function l_IllustrationLogic_runLengthsAux__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        const x_3 = 0n;
        const x_4 = lean_nat_dec_eq(x_2, x_3);
        switch (x_4) {
          case 1: {
            lean_dec(x_2);
            const x_5 = 0;
            return x_5;
          }
          case 0: {
            const x_6 = 1n;
            const x_7 = lean_nat_sub(x_2, x_6);
            lean_dec(x_2);
            const x_8 = lean_nat_add(x_7, x_6);
            lean_dec(x_7);
            const x_9 = 0;
            const x_10 = lean_ctor(1, 2, 0, 0, x_8, x_9);
            return x_10;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      case 1: {
        const x_11 = lean_ctor_get(x_1, 0);
        const x_12 = lean_unbox(x_11);
        switch (x_12) {
          case 0: {
            const x_13 = lean_ctor_get(x_1, 1);
            const x_27 = lean_is_shared(x_1);
            switch (x_27) {
              case 0: {
                const x_28 = lean_ctor_get(x_1, 0);
                lean_dec(x_28);
                const x_15 = x_1;
                const x_16 = x_27;
                const x_17 = 0n;
                const x_18 = lean_nat_dec_eq(x_2, x_17);
                switch (x_18) {
                  case 1: {
                    lean_dec(x_2);
                    const t_1 = x_13;
                    const t_2 = x_17;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 0: {
                    const x_20 = 1n;
                    const x_21 = lean_nat_sub(x_2, x_20);
                    lean_dec(x_2);
                    const x_22 = lean_nat_add(x_21, x_20);
                    lean_dec(x_21);
                    const x_23 = l_IllustrationLogic_runLengthsAux(x_13, x_17);
                    switch (x_16) {
                      case 0: {
                        lean_ctor_set(x_15, 1, x_23);
                        lean_ctor_set(x_15, 0, x_22);
                        const x_25 = x_15;
                        return x_25;
                      }
                      case 1: {
                        const x_26 = lean_ctor(1, 2, 0, 0, x_22, x_23);
                        const x_25 = x_26;
                        return x_25;
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                lean_inc(x_13);
                lean_dec(x_1);
                const x_15 = void 0;
                const x_16 = x_27;
                const x_17 = 0n;
                const x_18 = lean_nat_dec_eq(x_2, x_17);
                switch (x_18) {
                  case 1: {
                    lean_dec(x_2);
                    const t_1 = x_13;
                    const t_2 = x_17;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 0: {
                    const x_20 = 1n;
                    const x_21 = lean_nat_sub(x_2, x_20);
                    lean_dec(x_2);
                    const x_22 = lean_nat_add(x_21, x_20);
                    lean_dec(x_21);
                    const x_23 = l_IllustrationLogic_runLengthsAux(x_13, x_17);
                    switch (x_16) {
                      case 0: {
                        lean_ctor_set(x_15, 1, x_23);
                        lean_ctor_set(x_15, 0, x_22);
                        const x_25 = x_15;
                        return x_25;
                      }
                      case 1: {
                        const x_26 = lean_ctor(1, 2, 0, 0, x_22, x_23);
                        const x_25 = x_26;
                        return x_25;
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            const x_29 = lean_ctor_get(x_1, 1);
            lean_inc(x_29);
            lean_dec(x_1);
            const x_30 = 1n;
            const x_31 = lean_nat_add(x_2, x_30);
            lean_dec(x_2);
            const t_1 = x_29;
            const t_2 = x_31;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_runLengthsAux(x_1, x_2) {
  return lean_trampoline(l_IllustrationLogic_runLengthsAux__tc(x_1, x_2));
}
function l_IllustrationLogic_runLengths__tc(x_1) {
  const x_2 = 0n;
  return { tc: 1, f: l_IllustrationLogic_runLengthsAux__tc, a: [x_1, x_2] };
}
function l_IllustrationLogic_runLengths(x_1) {
  return lean_trampoline(l_IllustrationLogic_runLengths__tc(x_1));
}
function l_List_beq__at__IllustrationLogic_accepts_spec_0__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        switch (lean_tag(x_2)) {
          case 0: {
            const x_3 = 1;
            return x_3;
          }
          case 1: {
            const x_4 = 0;
            return x_4;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      case 1: {
        switch (lean_tag(x_2)) {
          case 0: {
            const x_5 = 0;
            return x_5;
          }
          case 1: {
            const x_6 = lean_ctor_get(x_1, 0);
            const x_7 = lean_ctor_get(x_1, 1);
            const x_8 = lean_ctor_get(x_2, 0);
            const x_9 = lean_ctor_get(x_2, 1);
            const x_10 = lean_nat_dec_eq(x_6, x_8);
            switch (x_10) {
              case 0: {
                return x_10;
              }
              case 1: {
                const t_1 = x_7;
                const t_2 = x_9;
                x_1 = t_1;
                x_2 = t_2;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_beq__at__IllustrationLogic_accepts_spec_0(x_1, x_2) {
  return lean_unbox(lean_trampoline(l_List_beq__at__IllustrationLogic_accepts_spec_0__tc(x_1, x_2)));
}
function l_List_all__at__IllustrationLogic_answerFlat_spec_0__tc(x_1) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        const x_2 = 1;
        return x_2;
      }
      case 1: {
        const x_3 = lean_ctor_get(x_1, 0);
        lean_inc(x_3);
        const x_4 = lean_ctor_get(x_1, 1);
        lean_inc(x_4);
        lean_dec(x_1);
        const x_5 = lean_ctor_get(x_3, 0);
        lean_inc(x_5);
        const x_6 = lean_ctor_get(x_3, 1);
        lean_inc(x_6);
        lean_dec(x_3);
        const x_7 = l_IllustrationLogic_runLengths(x_6);
        const x_8 = l_List_beq__at__IllustrationLogic_accepts_spec_0(x_7, x_5);
        lean_dec(x_5);
        lean_dec(x_7);
        switch (x_8) {
          case 0: {
            lean_dec(x_4);
            return x_8;
          }
          case 1: {
            const t_1 = x_4;
            x_1 = t_1;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_answerFlat__tc(x_1, x_2) {
  const x_3 = l_List_lengthTR__redArg(x_1);
  const x_4 = l_List_lengthTR__redArg(x_2);
  const x_5 = lean_nat_dec_eq(x_3, x_4);
  lean_dec(x_4);
  lean_dec(x_3);
  switch (x_5) {
    case 0: {
      lean_dec(x_2);
      lean_dec(x_1);
      return x_5;
    }
    case 1: {
      const x_6 = l_List_zipWith__at__List_zip_spec_0__redArg(x_1, x_2);
      return { tc: 1, f: l_List_all__at__IllustrationLogic_answerFlat_spec_0__tc, a: [x_6] };
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_IllustrationLogic_answerFlat(x_1, x_2) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_answerFlat__tc(x_1, x_2)));
}
function l_List_elem__at__IllustrationLogic_coversAnswer_spec_0__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        const x_3 = 0;
        return x_3;
      }
      case 1: {
        const x_4 = lean_ctor_get(x_2, 0);
        const x_5 = lean_ctor_get(x_2, 1);
        const x_9 = lean_ctor_get(x_1, 0);
        const x_10 = lean_ctor_get(x_1, 1);
        const x_11 = lean_ctor_get(x_4, 0);
        const x_12 = lean_ctor_get(x_4, 1);
        const x_13 = lean_nat_dec_eq(x_9, x_11);
        switch (x_13) {
          case 0: {
            const t_1 = x_1;
            const t_2 = x_5;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          case 1: {
            const x_15 = lean_unbox(x_12);
            switch (x_15) {
              case 0: {
                const x_16 = lean_unbox(x_10);
                switch (x_16) {
                  case 0: {
                    const x_7 = x_13;
                    switch (x_7) {
                      case 0: {
                        const t_1 = x_1;
                        const t_2 = x_5;
                        x_1 = t_1;
                        x_2 = t_2;
                        continue;
                      }
                      case 1: {
                        return x_7;
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  case 1: {
                    const t_1 = x_1;
                    const t_2 = x_5;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const x_18 = lean_unbox(x_10);
                const x_7 = x_18;
                switch (x_7) {
                  case 0: {
                    const t_1 = x_1;
                    const t_2 = x_5;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 1: {
                    return x_7;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_elem__at__IllustrationLogic_coversAnswer_spec_0(x_1, x_2) {
  return lean_unbox(lean_trampoline(l_List_elem__at__IllustrationLogic_coversAnswer_spec_0__tc(x_1, x_2)));
}
function l_List_all__at__IllustrationLogic_coversAnswer_spec_1__tc(x_1, x_2, x_3) {
  for (; ; ) {
    switch (lean_tag(x_3)) {
      case 0: {
        const x_4 = 1;
        return x_4;
      }
      case 1: {
        const x_5 = lean_ctor_get(x_3, 0);
        const x_6 = lean_ctor_get(x_3, 1);
        const x_17 = lean_is_shared(x_3);
        switch (x_17) {
          case 0: {
            const x_8 = x_3;
            const x_9 = x_17;
            lean_inc(x_5);
            const x_10 = l_IllustrationLogic_value(x_1, x_5);
            const x_11 = x_10;
            switch (x_9) {
              case 0: {
                lean_ctor_set_tag(x_8, 0);
                lean_ctor_set(x_8, 1, x_11);
                const x_13 = x_8;
                const x_14 = l_List_elem__at__IllustrationLogic_coversAnswer_spec_0(x_13, x_2);
                lean_dec(x_13);
                switch (x_14) {
                  case 0: {
                    lean_dec(x_6);
                    return x_14;
                  }
                  case 1: {
                    const t_1 = x_1;
                    const t_2 = x_2;
                    const t_3 = x_6;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const x_16 = lean_ctor(0, 2, 0, 0, x_5, x_11);
                const x_13 = x_16;
                const x_14 = l_List_elem__at__IllustrationLogic_coversAnswer_spec_0(x_13, x_2);
                lean_dec(x_13);
                switch (x_14) {
                  case 0: {
                    lean_dec(x_6);
                    return x_14;
                  }
                  case 1: {
                    const t_1 = x_1;
                    const t_2 = x_2;
                    const t_3 = x_6;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_6);
            lean_inc(x_5);
            lean_dec(x_3);
            const x_8 = void 0;
            const x_9 = x_17;
            lean_inc(x_5);
            const x_10 = l_IllustrationLogic_value(x_1, x_5);
            const x_11 = x_10;
            switch (x_9) {
              case 0: {
                lean_ctor_set_tag(x_8, 0);
                lean_ctor_set(x_8, 1, x_11);
                const x_13 = x_8;
                const x_14 = l_List_elem__at__IllustrationLogic_coversAnswer_spec_0(x_13, x_2);
                lean_dec(x_13);
                switch (x_14) {
                  case 0: {
                    lean_dec(x_6);
                    return x_14;
                  }
                  case 1: {
                    const t_1 = x_1;
                    const t_2 = x_2;
                    const t_3 = x_6;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const x_16 = lean_ctor(0, 2, 0, 0, x_5, x_11);
                const x_13 = x_16;
                const x_14 = l_List_elem__at__IllustrationLogic_coversAnswer_spec_0(x_13, x_2);
                lean_dec(x_13);
                switch (x_14) {
                  case 0: {
                    lean_dec(x_6);
                    return x_14;
                  }
                  case 1: {
                    const t_1 = x_1;
                    const t_2 = x_2;
                    const t_3 = x_6;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_coversAnswer__tc(x_1, x_2, x_3) {
  const x_4 = l_List_range(x_1);
  return { tc: 1, f: l_List_all__at__IllustrationLogic_coversAnswer_spec_1__tc, a: [x_3, x_2, x_4] };
}
function l_IllustrationLogic_known__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        const x_3 = 0n;
        return x_3;
      }
      case 1: {
        const x_4 = lean_ctor_get(x_1, 0);
        const x_5 = lean_ctor_get(x_1, 1);
        const x_6 = lean_ctor_get(x_4, 0);
        const x_7 = lean_ctor_get(x_4, 1);
        const x_8 = lean_nat_dec_eq(x_2, x_6);
        switch (x_8) {
          case 0: {
            const t_1 = x_5;
            const t_2 = x_2;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          case 1: {
            const x_10 = lean_unbox(x_7);
            switch (x_10) {
              case 0: {
                const x_11 = 1n;
                return x_11;
              }
              case 1: {
                const x_12 = 2n;
                return x_12;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_known(x_1, x_2) {
  return lean_trampoline(l_IllustrationLogic_known__tc(x_1, x_2));
}
function l_List_mapTR_loop__at__IllustrationLogic_projectMarks_spec_0__tc(x_1, x_2, x_3) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        return { tc: 1, f: l_List_reverse__redArg__tc, a: [x_3] };
      }
      case 1: {
        const x_5 = lean_ctor_get(x_2, 0);
        const x_6 = lean_ctor_get(x_2, 1);
        const x_15 = lean_is_shared(x_2);
        switch (x_15) {
          case 0: {
            const x_8 = x_2;
            const x_9 = x_15;
            const x_10 = l_IllustrationLogic_known(x_1, x_5);
            lean_dec(x_5);
            switch (x_9) {
              case 0: {
                lean_ctor_set(x_8, 1, x_3);
                lean_ctor_set(x_8, 0, x_10);
                const x_12 = x_8;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_3);
                const x_12 = x_14;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_6);
            lean_inc(x_5);
            lean_dec(x_2);
            const x_8 = void 0;
            const x_9 = x_15;
            const x_10 = l_IllustrationLogic_known(x_1, x_5);
            lean_dec(x_5);
            switch (x_9) {
              case 0: {
                lean_ctor_set(x_8, 1, x_3);
                lean_ctor_set(x_8, 0, x_10);
                const x_12 = x_8;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_3);
                const x_12 = x_14;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_projectMarks__tc(x_1, x_2) {
  const x_3 = 0;
  return { tc: 1, f: l_List_mapTR_loop__at__IllustrationLogic_projectMarks_spec_0__tc, a: [x_1, x_2, x_3] };
}
function l_IllustrationLogic_projectMarks(x_1, x_2) {
  return lean_trampoline(l_IllustrationLogic_projectMarks__tc(x_1, x_2));
}
function l_Option_instBEq_beq__at__IllustrationLogic_forced_spec_0(x_1, x_2) {
  switch (lean_tag(x_1)) {
    case 0: {
      switch (lean_tag(x_2)) {
        case 0: {
          const x_3 = 1;
          return x_3;
        }
        case 1: {
          const x_4 = 0;
          return x_4;
        }
        default: {
          throw new Error("no matching case");
        }
      }
    }
    case 1: {
      switch (lean_tag(x_2)) {
        case 0: {
          const x_5 = 0;
          return x_5;
        }
        case 1: {
          const x_6 = lean_ctor_get(x_2, 0);
          const x_7 = lean_unbox(x_6);
          switch (x_7) {
            case 0: {
              const x_8 = lean_ctor_get(x_1, 0);
              const x_9 = lean_unbox(x_8);
              switch (x_9) {
                case 0: {
                  const x_10 = 1;
                  return x_10;
                }
                case 1: {
                  const x_11 = lean_unbox(x_6);
                  return x_11;
                }
                default: {
                  throw new Error("no matching case");
                }
              }
            }
            case 1: {
              const x_12 = lean_ctor_get(x_1, 0);
              const x_13 = lean_unbox(x_12);
              return x_13;
            }
            default: {
              throw new Error("no matching case");
            }
          }
        }
        default: {
          throw new Error("no matching case");
        }
      }
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_List_all__at__IllustrationLogic_forced_spec_1__tc(x_1, x_2, x_3) {
  for (; ; ) {
    switch (lean_tag(x_3)) {
      case 0: {
        lean_dec(x_1);
        const x_4 = 1;
        return x_4;
      }
      case 1: {
        const x_5 = lean_ctor_get(x_3, 0);
        const x_6 = lean_ctor_get(x_3, 1);
        lean_inc(x_1);
        const x_7 = l_List_get_x63_Internal__redArg(x_5, x_1);
        const x_8 = x_2;
        const x_9 = lean_ctor(1, 1, 0, 0, x_8);
        const x_10 = l_Option_instBEq_beq__at__IllustrationLogic_forced_spec_0(x_7, x_9);
        lean_dec(x_9);
        lean_dec(x_7);
        switch (x_10) {
          case 0: {
            lean_dec(x_1);
            return x_10;
          }
          case 1: {
            const t_1 = x_1;
            const t_2 = x_2;
            const t_3 = x_6;
            x_1 = t_1;
            x_2 = t_2;
            x_3 = t_3;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_checkLineFast__tc(x_1, x_2, x_3, x_4) {
  const x_5 = l_IllustrationLogic_fastLineSolutions(x_1, x_2);
  const x_6 = l_List_isEmpty__redArg(x_5);
  switch (x_6) {
    case 0: {
      return { tc: 1, f: l_List_all__at__IllustrationLogic_forced_spec_1__tc, a: [x_3, x_4, x_5] };
    }
    case 1: {
      lean_dec(x_5);
      lean_dec(x_3);
      const x_8 = 0;
      return x_8;
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_IllustrationLogic_checkLineFast(x_1, x_2, x_3, x_4) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_checkLineFast__tc(x_1, x_2, x_3, x_4)));
}
function l_IllustrationLogic_verifySearch__tc(x_1, x_2, x_3, x_4, x_5) {
  for (; ; ) {
    switch (lean_tag(x_5)) {
      case 0: {
        lean_dec(x_2);
        const x_6 = lean_ctor_get(x_5, 0);
        lean_inc(x_6);
        lean_dec(x_5);
        const x_7 = l_List_get_x63_Internal__redArg(x_1, x_6);
        switch (lean_tag(x_7)) {
          case 0: {
            lean_dec(x_4);
            const x_8 = 0;
            return x_8;
          }
          case 1: {
            const x_9 = lean_ctor_get(x_7, 0);
            lean_inc(x_9);
            lean_dec(x_7);
            const x_10 = lean_ctor_get(x_9, 0);
            lean_inc(x_10);
            const x_11 = lean_ctor_get(x_9, 1);
            lean_inc(x_11);
            lean_dec(x_9);
            const x_12 = l_IllustrationLogic_projectMarks(x_4, x_10);
            lean_dec(x_4);
            return { tc: 1, f: l_IllustrationLogic_conflictFast__tc, a: [x_11, x_12] };
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      case 1: {
        switch (lean_tag(x_3)) {
          case 0: {
            lean_dec(x_4);
            lean_dec(x_2);
            const x_14 = 0;
            return x_14;
          }
          case 1: {
            const x_15 = lean_ctor_get(x_3, 0);
            const x_16 = l_List_lengthTR__redArg(x_15);
            const x_17 = lean_nat_dec_eq(x_16, x_2);
            lean_dec(x_16);
            switch (x_17) {
              case 0: {
                lean_dec(x_4);
                lean_dec(x_2);
                return x_17;
              }
              case 1: {
                return { tc: 1, f: l_IllustrationLogic_coversAnswer__tc, a: [x_2, x_4, x_15] };
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      case 2: {
        const x_19 = lean_ctor_get(x_5, 0);
        lean_inc(x_19);
        const x_20 = lean_ctor_get(x_5, 1);
        lean_inc(x_20);
        const x_21 = lean_ctor_get_u8(x_5, 0);
        const x_22 = lean_ctor_get(x_5, 2);
        lean_inc(x_22);
        lean_dec(x_5);
        const x_23 = l_List_get_x63_Internal__redArg(x_1, x_19);
        switch (lean_tag(x_23)) {
          case 0: {
            lean_dec(x_22);
            lean_dec(x_20);
            lean_dec(x_4);
            lean_dec(x_2);
            const x_24 = 0;
            return x_24;
          }
          case 1: {
            const x_25 = lean_ctor_get(x_23, 0);
            lean_inc(x_25);
            lean_dec(x_23);
            const x_26 = lean_ctor_get(x_25, 0);
            const x_27 = lean_ctor_get(x_25, 1);
            const x_42 = lean_is_shared(x_25);
            switch (x_42) {
              case 0: {
                const x_29 = x_25;
                const x_30 = x_42;
                lean_inc(x_20);
                const x_31 = l_List_get_x63_Internal__redArg(x_26, x_20);
                switch (lean_tag(x_31)) {
                  case 0: {
                    lean_dec(x_27);
                    lean_dec(x_26);
                    lean_dec(x_22);
                    lean_dec(x_20);
                    lean_dec(x_4);
                    lean_dec(x_2);
                    const x_32 = 0;
                    return x_32;
                  }
                  case 1: {
                    const x_33 = lean_ctor_get(x_31, 0);
                    lean_inc(x_33);
                    lean_dec(x_31);
                    const x_34 = l_IllustrationLogic_projectMarks(x_4, x_26);
                    const x_35 = l_IllustrationLogic_checkLineFast(x_27, x_34, x_20, x_21);
                    lean_dec(x_34);
                    switch (x_35) {
                      case 0: {
                        lean_dec(x_33);
                        lean_dec(x_22);
                        lean_dec(x_4);
                        lean_dec(x_2);
                        return x_35;
                      }
                      case 1: {
                        const x_36 = x_21;
                        switch (x_30) {
                          case 0: {
                            lean_ctor_set(x_29, 1, x_36);
                            lean_ctor_set(x_29, 0, x_33);
                            const x_38 = x_29;
                            const x_39 = lean_ctor(1, 2, 0, 0, x_38, x_4);
                            const t_1 = x_1;
                            const t_2 = x_2;
                            const t_3 = x_3;
                            const t_4 = x_39;
                            const t_5 = x_22;
                            x_1 = t_1;
                            x_2 = t_2;
                            x_3 = t_3;
                            x_4 = t_4;
                            x_5 = t_5;
                            continue;
                          }
                          case 1: {
                            const x_41 = lean_ctor(0, 2, 0, 0, x_33, x_36);
                            const x_38 = x_41;
                            const x_39 = lean_ctor(1, 2, 0, 0, x_38, x_4);
                            const t_1 = x_1;
                            const t_2 = x_2;
                            const t_3 = x_3;
                            const t_4 = x_39;
                            const t_5 = x_22;
                            x_1 = t_1;
                            x_2 = t_2;
                            x_3 = t_3;
                            x_4 = t_4;
                            x_5 = t_5;
                            continue;
                          }
                          default: {
                            throw new Error("no matching case");
                          }
                        }
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                lean_inc(x_27);
                lean_inc(x_26);
                lean_dec(x_25);
                const x_29 = void 0;
                const x_30 = x_42;
                lean_inc(x_20);
                const x_31 = l_List_get_x63_Internal__redArg(x_26, x_20);
                switch (lean_tag(x_31)) {
                  case 0: {
                    lean_dec(x_27);
                    lean_dec(x_26);
                    lean_dec(x_22);
                    lean_dec(x_20);
                    lean_dec(x_4);
                    lean_dec(x_2);
                    const x_32 = 0;
                    return x_32;
                  }
                  case 1: {
                    const x_33 = lean_ctor_get(x_31, 0);
                    lean_inc(x_33);
                    lean_dec(x_31);
                    const x_34 = l_IllustrationLogic_projectMarks(x_4, x_26);
                    const x_35 = l_IllustrationLogic_checkLineFast(x_27, x_34, x_20, x_21);
                    lean_dec(x_34);
                    switch (x_35) {
                      case 0: {
                        lean_dec(x_33);
                        lean_dec(x_22);
                        lean_dec(x_4);
                        lean_dec(x_2);
                        return x_35;
                      }
                      case 1: {
                        const x_36 = x_21;
                        switch (x_30) {
                          case 0: {
                            lean_ctor_set(x_29, 1, x_36);
                            lean_ctor_set(x_29, 0, x_33);
                            const x_38 = x_29;
                            const x_39 = lean_ctor(1, 2, 0, 0, x_38, x_4);
                            const t_1 = x_1;
                            const t_2 = x_2;
                            const t_3 = x_3;
                            const t_4 = x_39;
                            const t_5 = x_22;
                            x_1 = t_1;
                            x_2 = t_2;
                            x_3 = t_3;
                            x_4 = t_4;
                            x_5 = t_5;
                            continue;
                          }
                          case 1: {
                            const x_41 = lean_ctor(0, 2, 0, 0, x_33, x_36);
                            const x_38 = x_41;
                            const x_39 = lean_ctor(1, 2, 0, 0, x_38, x_4);
                            const t_1 = x_1;
                            const t_2 = x_2;
                            const t_3 = x_3;
                            const t_4 = x_39;
                            const t_5 = x_22;
                            x_1 = t_1;
                            x_2 = t_2;
                            x_3 = t_3;
                            x_4 = t_4;
                            x_5 = t_5;
                            continue;
                          }
                          default: {
                            throw new Error("no matching case");
                          }
                        }
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      case 3: {
        const x_43 = lean_ctor_get(x_5, 0);
        lean_inc_n(x_43, 2);
        const x_44 = lean_ctor_get(x_5, 1);
        lean_inc(x_44);
        const x_45 = lean_ctor_get(x_5, 2);
        lean_inc(x_45);
        lean_dec(x_5);
        const x_46 = 0;
        const x_47 = x_46;
        const x_48 = lean_ctor(0, 2, 0, 0, x_43, x_47);
        lean_inc(x_4);
        const x_49 = lean_ctor(1, 2, 0, 0, x_48, x_4);
        lean_inc(x_2);
        const x_50 = l_IllustrationLogic_verifySearch(x_1, x_2, x_3, x_49, x_44);
        switch (x_50) {
          case 0: {
            lean_dec(x_45);
            lean_dec(x_43);
            lean_dec(x_4);
            lean_dec(x_2);
            return x_50;
          }
          case 1: {
            const x_51 = x_50;
            const x_52 = lean_ctor(0, 2, 0, 0, x_43, x_51);
            const x_53 = lean_ctor(1, 2, 0, 0, x_52, x_4);
            const t_1 = x_1;
            const t_2 = x_2;
            const t_3 = x_3;
            const t_4 = x_53;
            const t_5 = x_45;
            x_1 = t_1;
            x_2 = t_2;
            x_3 = t_3;
            x_4 = t_4;
            x_5 = t_5;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_verifySearch(x_1, x_2, x_3, x_4, x_5) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_verifySearch__tc(x_1, x_2, x_3, x_4, x_5)));
}
function l_IllustrationLogic_certificateFlat__tc(x_1, x_2, x_3, x_4, x_5, x_6, x_7) {
  const x_8 = l_List_zipWith__at__List_zip_spec_0__redArg(x_1, x_2);
  const x_9 = l_List_zipWith__at__List_zip_spec_0__redArg(x_5, x_6);
  return { tc: 1, f: l_IllustrationLogic_verifySearch__tc, a: [x_8, x_3, x_4, x_9, x_7] };
}
function l_IllustrationLogic_certificateFlat(x_1, x_2, x_3, x_4, x_5, x_6, x_7) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_certificateFlat__tc(x_1, x_2, x_3, x_4, x_5, x_6, x_7)));
}
function l_List_beq__at__IllustrationLogic_multipleFlat_spec_0__tc(x_1, x_2, x_3, x_4) {
  for (; ; ) {
    switch (lean_tag(x_3)) {
      case 0: {
        switch (lean_tag(x_4)) {
          case 0: {
            const x_5 = 1;
            return x_5;
          }
          case 1: {
            const x_6 = 0;
            return x_6;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      case 1: {
        switch (lean_tag(x_4)) {
          case 0: {
            const x_7 = 0;
            return x_7;
          }
          case 1: {
            const x_8 = lean_ctor_get(x_3, 0);
            const x_9 = lean_ctor_get(x_3, 1);
            const x_10 = lean_ctor_get(x_4, 0);
            const x_11 = lean_ctor_get(x_4, 1);
            const x_15 = lean_unbox(x_10);
            switch (x_15) {
              case 0: {
                const x_16 = lean_unbox(x_8);
                switch (x_16) {
                  case 0: {
                    const x_17 = lean_nat_dec_eq(x_1, x_2);
                    const x_13 = x_17;
                    switch (x_13) {
                      case 0: {
                        return x_13;
                      }
                      case 1: {
                        const t_1 = x_1;
                        const t_2 = x_2;
                        const t_3 = x_9;
                        const t_4 = x_11;
                        x_1 = t_1;
                        x_2 = t_2;
                        x_3 = t_3;
                        x_4 = t_4;
                        continue;
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  case 1: {
                    const x_18 = lean_unbox(x_10);
                    return x_18;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const x_19 = lean_unbox(x_8);
                const x_13 = x_19;
                switch (x_13) {
                  case 0: {
                    return x_13;
                  }
                  case 1: {
                    const t_1 = x_1;
                    const t_2 = x_2;
                    const t_3 = x_9;
                    const t_4 = x_11;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    x_4 = t_4;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_beq__at__IllustrationLogic_multipleFlat_spec_0(x_1, x_2, x_3, x_4) {
  return lean_unbox(lean_trampoline(l_List_beq__at__IllustrationLogic_multipleFlat_spec_0__tc(x_1, x_2, x_3, x_4)));
}
function l_List_zipWith__at__List_zip_spec_0__redArg(x_1, x_2) {
  switch (lean_tag(x_1)) {
    case 0: {
      lean_dec(x_2);
      const x_3 = 0;
      return x_3;
    }
    case 1: {
      switch (lean_tag(x_2)) {
        case 0: {
          lean_dec(x_1);
          const x_4 = 0;
          return x_4;
        }
        case 1: {
          const x_5 = lean_ctor_get(x_1, 0);
          const x_6 = lean_ctor_get(x_1, 1);
          const x_23 = lean_is_shared(x_1);
          switch (x_23) {
            case 0: {
              const x_8 = x_1;
              const x_9 = x_23;
              const x_10 = lean_ctor_get(x_2, 0);
              const x_11 = lean_ctor_get(x_2, 1);
              const x_22 = lean_is_shared(x_2);
              switch (x_22) {
                case 0: {
                  const x_13 = x_2;
                  const x_14 = x_22;
                  switch (x_9) {
                    case 0: {
                      lean_ctor_set_tag(x_8, 0);
                      lean_ctor_set(x_8, 1, x_10);
                      const x_16 = x_8;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    case 1: {
                      const x_21 = lean_ctor(0, 2, 0, 0, x_5, x_10);
                      const x_16 = x_21;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    default: {
                      throw new Error("no matching case");
                    }
                  }
                }
                case 1: {
                  lean_inc(x_11);
                  lean_inc(x_10);
                  lean_dec(x_2);
                  const x_13 = void 0;
                  const x_14 = x_22;
                  switch (x_9) {
                    case 0: {
                      lean_ctor_set_tag(x_8, 0);
                      lean_ctor_set(x_8, 1, x_10);
                      const x_16 = x_8;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    case 1: {
                      const x_21 = lean_ctor(0, 2, 0, 0, x_5, x_10);
                      const x_16 = x_21;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    default: {
                      throw new Error("no matching case");
                    }
                  }
                }
                default: {
                  throw new Error("no matching case");
                }
              }
            }
            case 1: {
              lean_inc(x_6);
              lean_inc(x_5);
              lean_dec(x_1);
              const x_8 = void 0;
              const x_9 = x_23;
              const x_10 = lean_ctor_get(x_2, 0);
              const x_11 = lean_ctor_get(x_2, 1);
              const x_22 = lean_is_shared(x_2);
              switch (x_22) {
                case 0: {
                  const x_13 = x_2;
                  const x_14 = x_22;
                  switch (x_9) {
                    case 0: {
                      lean_ctor_set_tag(x_8, 0);
                      lean_ctor_set(x_8, 1, x_10);
                      const x_16 = x_8;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    case 1: {
                      const x_21 = lean_ctor(0, 2, 0, 0, x_5, x_10);
                      const x_16 = x_21;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    default: {
                      throw new Error("no matching case");
                    }
                  }
                }
                case 1: {
                  lean_inc(x_11);
                  lean_inc(x_10);
                  lean_dec(x_2);
                  const x_13 = void 0;
                  const x_14 = x_22;
                  switch (x_9) {
                    case 0: {
                      lean_ctor_set_tag(x_8, 0);
                      lean_ctor_set(x_8, 1, x_10);
                      const x_16 = x_8;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    case 1: {
                      const x_21 = lean_ctor(0, 2, 0, 0, x_5, x_10);
                      const x_16 = x_21;
                      const x_17 = l_List_zipWith__at__List_zip_spec_0__redArg(x_6, x_11);
                      switch (x_14) {
                        case 0: {
                          lean_ctor_set(x_13, 1, x_17);
                          lean_ctor_set(x_13, 0, x_16);
                          const x_19 = x_13;
                          return x_19;
                        }
                        case 1: {
                          const x_20 = lean_ctor(1, 2, 0, 0, x_16, x_17);
                          const x_19 = x_20;
                          return x_19;
                        }
                        default: {
                          throw new Error("no matching case");
                        }
                      }
                    }
                    default: {
                      throw new Error("no matching case");
                    }
                  }
                }
                default: {
                  throw new Error("no matching case");
                }
              }
            }
            default: {
              throw new Error("no matching case");
            }
          }
        }
        default: {
          throw new Error("no matching case");
        }
      }
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_List_get_x63_Internal__redArg__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 1: {
        const x_3 = lean_ctor_get(x_1, 0);
        const x_4 = lean_ctor_get(x_1, 1);
        const x_5 = 0n;
        const x_6 = lean_nat_dec_eq(x_2, x_5);
        switch (x_6) {
          case 1: {
            lean_dec(x_2);
            lean_inc(x_3);
            const x_7 = lean_ctor(1, 1, 0, 0, x_3);
            return x_7;
          }
          case 0: {
            const x_8 = 1n;
            const x_9 = lean_nat_sub(x_2, x_8);
            lean_dec(x_2);
            const t_1 = x_4;
            const t_2 = x_9;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        lean_dec(x_2);
        const x_11 = 0;
        return x_11;
      }
    }
  }
}
function l_List_get_x63_Internal__redArg(x_1, x_2) {
  return lean_trampoline(l_List_get_x63_Internal__redArg__tc(x_1, x_2));
}
function l_IllustrationLogic_value(x_1, x_2) {
  const x_3 = l_List_get_x63_Internal__redArg(x_1, x_2);
  switch (lean_tag(x_3)) {
    case 0: {
      const x_4 = 0;
      return x_4;
    }
    case 1: {
      const x_5 = lean_ctor_get(x_3, 0);
      lean_inc(x_5);
      lean_dec(x_3);
      const x_6 = lean_unbox(x_5);
      lean_dec(x_5);
      return x_6;
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_List_mapTR_loop__at__IllustrationLogic_projectValues_spec_0__tc(x_1, x_2, x_3) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        return { tc: 1, f: l_List_reverse__redArg__tc, a: [x_3] };
      }
      case 1: {
        const x_5 = lean_ctor_get(x_2, 0);
        const x_6 = lean_ctor_get(x_2, 1);
        const x_16 = lean_is_shared(x_2);
        switch (x_16) {
          case 0: {
            const x_8 = x_2;
            const x_9 = x_16;
            const x_10 = l_IllustrationLogic_value(x_1, x_5);
            const x_11 = x_10;
            switch (x_9) {
              case 0: {
                lean_ctor_set(x_8, 1, x_3);
                lean_ctor_set(x_8, 0, x_11);
                const x_13 = x_8;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_13;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                const x_15 = lean_ctor(1, 2, 0, 0, x_11, x_3);
                const x_13 = x_15;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_13;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_6);
            lean_inc(x_5);
            lean_dec(x_2);
            const x_8 = void 0;
            const x_9 = x_16;
            const x_10 = l_IllustrationLogic_value(x_1, x_5);
            const x_11 = x_10;
            switch (x_9) {
              case 0: {
                lean_ctor_set(x_8, 1, x_3);
                lean_ctor_set(x_8, 0, x_11);
                const x_13 = x_8;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_13;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                const x_15 = lean_ctor(1, 2, 0, 0, x_11, x_3);
                const x_13 = x_15;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_13;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_projectValues__tc(x_1, x_2) {
  const x_3 = 0;
  return { tc: 1, f: l_List_mapTR_loop__at__IllustrationLogic_projectValues_spec_0__tc, a: [x_1, x_2, x_3] };
}
function l_IllustrationLogic_projectValues(x_1, x_2) {
  return lean_trampoline(l_IllustrationLogic_projectValues__tc(x_1, x_2));
}
function l_List_mapTR_loop__at__IllustrationLogic_fullMarks_spec_0__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        return { tc: 1, f: l_List_reverse__redArg__tc, a: [x_2] };
      }
      case 1: {
        const x_4 = lean_ctor_get(x_1, 0);
        const x_5 = lean_ctor_get(x_1, 1);
        const x_18 = lean_is_shared(x_1);
        switch (x_18) {
          case 0: {
            const x_7 = x_1;
            const x_8 = x_18;
            const x_15 = lean_unbox(x_4);
            lean_dec(x_4);
            switch (x_15) {
              case 0: {
                const x_16 = 1n;
                const x_10 = x_16;
                switch (x_8) {
                  case 0: {
                    lean_ctor_set(x_7, 1, x_2);
                    lean_ctor_set(x_7, 0, x_10);
                    const x_12 = x_7;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 1: {
                    const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_2);
                    const x_12 = x_14;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const x_17 = 2n;
                const x_10 = x_17;
                switch (x_8) {
                  case 0: {
                    lean_ctor_set(x_7, 1, x_2);
                    lean_ctor_set(x_7, 0, x_10);
                    const x_12 = x_7;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 1: {
                    const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_2);
                    const x_12 = x_14;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_5);
            lean_inc(x_4);
            lean_dec(x_1);
            const x_7 = void 0;
            const x_8 = x_18;
            const x_15 = lean_unbox(x_4);
            lean_dec(x_4);
            switch (x_15) {
              case 0: {
                const x_16 = 1n;
                const x_10 = x_16;
                switch (x_8) {
                  case 0: {
                    lean_ctor_set(x_7, 1, x_2);
                    lean_ctor_set(x_7, 0, x_10);
                    const x_12 = x_7;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 1: {
                    const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_2);
                    const x_12 = x_14;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const x_17 = 2n;
                const x_10 = x_17;
                switch (x_8) {
                  case 0: {
                    lean_ctor_set(x_7, 1, x_2);
                    lean_ctor_set(x_7, 0, x_10);
                    const x_12 = x_7;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  case 1: {
                    const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_2);
                    const x_12 = x_14;
                    const t_1 = x_5;
                    const t_2 = x_12;
                    x_1 = t_1;
                    x_2 = t_2;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_fullMarks__tc(x_1) {
  const x_2 = 0;
  return { tc: 1, f: l_List_mapTR_loop__at__IllustrationLogic_fullMarks_spec_0__tc, a: [x_1, x_2] };
}
function l_IllustrationLogic_fullMarks(x_1) {
  return lean_trampoline(l_IllustrationLogic_fullMarks__tc(x_1));
}
function l_List_range_loop__tc(x_1, x_2) {
  for (; ; ) {
    const x_3 = 0n;
    const x_4 = lean_nat_dec_eq(x_1, x_3);
    switch (x_4) {
      case 1: {
        lean_dec(x_1);
        return x_2;
      }
      case 0: {
        const x_5 = 1n;
        const x_6 = lean_nat_sub(x_1, x_5);
        lean_dec(x_1);
        lean_inc(x_6);
        const x_7 = lean_ctor(1, 2, 0, 0, x_6, x_2);
        const t_1 = x_6;
        const t_2 = x_7;
        x_1 = t_1;
        x_2 = t_2;
        continue;
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_range__tc(x_1) {
  const x_2 = 0;
  return { tc: 1, f: l_List_range_loop__tc, a: [x_1, x_2] };
}
function l_List_range(x_1) {
  return lean_trampoline(l_List_range__tc(x_1));
}
function l_IllustrationLogic_placements__closed_0() {
  const x_2 = [];
  return x_2;
}
function l_List_foldl__at__Array_appendList_spec_0__redArg__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        return x_1;
      }
      case 1: {
        const x_3 = lean_ctor_get(x_2, 0);
        lean_inc(x_3);
        const x_4 = lean_ctor_get(x_2, 1);
        lean_inc(x_4);
        lean_dec(x_2);
        const x_5 = lean_array_push(x_1, x_3);
        const t_1 = x_5;
        const t_2 = x_4;
        x_1 = t_1;
        x_2 = t_2;
        continue;
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_foldl__at__Array_appendList_spec_0__redArg(x_1, x_2) {
  return lean_trampoline(l_List_foldl__at__Array_appendList_spec_0__redArg__tc(x_1, x_2));
}
function l_List_replicateTR_loop__redArg__tc(x_1, x_2, x_3) {
  for (; ; ) {
    const x_4 = 0n;
    const x_5 = lean_nat_dec_eq(x_2, x_4);
    switch (x_5) {
      case 1: {
        lean_dec(x_2);
        lean_dec(x_1);
        return x_3;
      }
      case 0: {
        const x_6 = 1n;
        const x_7 = lean_nat_sub(x_2, x_6);
        lean_dec(x_2);
        lean_inc(x_1);
        const x_8 = lean_ctor(1, 2, 0, 0, x_1, x_3);
        const t_1 = x_1;
        const t_2 = x_7;
        const t_3 = x_8;
        x_1 = t_1;
        x_2 = t_2;
        x_3 = t_3;
        continue;
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_replicateTR__redArg__tc(x_1, x_2) {
  const x_3 = 0;
  return { tc: 1, f: l_List_replicateTR_loop__redArg__tc, a: [x_2, x_1, x_3] };
}
function l_List_replicateTR__redArg(x_1, x_2) {
  return lean_trampoline(l_List_replicateTR__redArg__tc(x_1, x_2));
}
function l_IllustrationLogic_blockPrefix__closed_0() {
  const x_1 = 0;
  const x_2 = 0;
  const x_3 = x_2;
  const x_4 = lean_ctor(1, 2, 0, 0, x_3, x_1);
  return x_4;
}
function l_IllustrationLogic_blockPrefix__tc(x_1, x_2, x_3) {
  const x_4 = 0;
  const x_5 = x_4;
  const x_6 = l_List_replicateTR__redArg(x_1, x_5);
  const x_7 = 1;
  const x_8 = x_7;
  const x_9 = l_List_replicateTR__redArg(x_2, x_8);
  const x_10 = l_List_appendTR__redArg(x_6, x_9);
  switch (x_3) {
    case 0: {
      const x_11 = l_IllustrationLogic_blockPrefix__closed_0();
      lean_inc(x_11);
      return { tc: 1, f: l_List_appendTR__redArg__tc, a: [x_10, x_11] };
    }
    case 1: {
      const x_13 = 0;
      return { tc: 1, f: l_List_appendTR__redArg__tc, a: [x_10, x_13] };
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_IllustrationLogic_blockPrefix(x_1, x_2, x_3) {
  return lean_trampoline(l_IllustrationLogic_blockPrefix__tc(x_1, x_2, x_3));
}
function l_List_lengthTRAux__redArg__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        return x_2;
      }
      case 1: {
        const x_3 = lean_ctor_get(x_1, 1);
        const x_4 = 1n;
        const x_5 = lean_nat_add(x_2, x_4);
        lean_dec(x_2);
        const t_1 = x_3;
        const t_2 = x_5;
        x_1 = t_1;
        x_2 = t_2;
        continue;
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_lengthTR__redArg__tc(x_1) {
  const x_2 = 0n;
  return { tc: 1, f: l_List_lengthTRAux__redArg__tc, a: [x_1, x_2] };
}
function l_List_lengthTR__redArg(x_1) {
  return lean_trampoline(l_List_lengthTR__redArg__tc(x_1));
}
function l_List_appendTR__redArg__tc(x_1, x_2) {
  const x_3 = l_List_reverse__redArg(x_1);
  return { tc: 1, f: l_List_reverseAux__redArg__tc, a: [x_3, x_2] };
}
function l_List_appendTR__redArg(x_1, x_2) {
  return lean_trampoline(l_List_appendTR__redArg__tc(x_1, x_2));
}
function l_List_mapTR_loop__at__IllustrationLogic_placements_spec_0__tc(x_1, x_2, x_3) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        lean_dec(x_1);
        return { tc: 1, f: l_List_reverse__redArg__tc, a: [x_3] };
      }
      case 1: {
        const x_5 = lean_ctor_get(x_2, 0);
        const x_6 = lean_ctor_get(x_2, 1);
        const x_15 = lean_is_shared(x_2);
        switch (x_15) {
          case 0: {
            const x_8 = x_2;
            const x_9 = x_15;
            lean_inc(x_1);
            const x_10 = l_List_appendTR__redArg(x_1, x_5);
            switch (x_9) {
              case 0: {
                lean_ctor_set(x_8, 1, x_3);
                lean_ctor_set(x_8, 0, x_10);
                const x_12 = x_8;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_3);
                const x_12 = x_14;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_6);
            lean_inc(x_5);
            lean_dec(x_2);
            const x_8 = void 0;
            const x_9 = x_15;
            lean_inc(x_1);
            const x_10 = l_List_appendTR__redArg(x_1, x_5);
            switch (x_9) {
              case 0: {
                lean_ctor_set(x_8, 1, x_3);
                lean_ctor_set(x_8, 0, x_10);
                const x_12 = x_8;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                const x_14 = lean_ctor(1, 2, 0, 0, x_10, x_3);
                const x_12 = x_14;
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_12;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_mapTR_loop__at__IllustrationLogic_placements_spec_0(x_1, x_2, x_3) {
  return lean_trampoline(l_List_mapTR_loop__at__IllustrationLogic_placements_spec_0__tc(x_1, x_2, x_3));
}
function l__private_Init_Data_List_Impl_0_List_flatMapTR_go__at__IllustrationLogic_placements_spec_1__tc(x_1, x_2, x_3, x_4, x_5) {
  for (; ; ) {
    switch (lean_tag(x_4)) {
      case 0: {
        lean_dec(x_2);
        lean_dec(x_1);
        const x_6 = lean_array_to_list(x_5);
        return x_6;
      }
      case 1: {
        const x_7 = lean_ctor_get(x_4, 0);
        lean_inc(x_7);
        const x_8 = lean_ctor_get(x_4, 1);
        lean_inc(x_8);
        lean_dec(x_4);
        const x_13 = l_List_isEmpty__redArg(x_1);
        lean_inc(x_2);
        const x_14 = l_IllustrationLogic_blockPrefix(x_7, x_2, x_13);
        const x_15 = l_List_lengthTR__redArg(x_14);
        const x_16 = lean_nat_dec_le(x_15, x_3);
        switch (x_16) {
          case 0: {
            lean_dec(x_15);
            lean_dec(x_14);
            const x_17 = 0;
            const x_10 = x_17;
            const x_11 = l_List_foldl__at__Array_appendList_spec_0__redArg(x_5, x_10);
            const t_1 = x_1;
            const t_2 = x_2;
            const t_3 = x_3;
            const t_4 = x_8;
            const t_5 = x_11;
            x_1 = t_1;
            x_2 = t_2;
            x_3 = t_3;
            x_4 = t_4;
            x_5 = t_5;
            continue;
          }
          case 1: {
            const x_18 = lean_nat_sub(x_3, x_15);
            lean_dec(x_15);
            lean_inc(x_1);
            const x_19 = l_IllustrationLogic_placements(x_1, x_18);
            const x_20 = 0;
            const x_21 = l_List_mapTR_loop__at__IllustrationLogic_placements_spec_0(x_14, x_19, x_20);
            const x_10 = x_21;
            const x_11 = l_List_foldl__at__Array_appendList_spec_0__redArg(x_5, x_10);
            const t_1 = x_1;
            const t_2 = x_2;
            const t_3 = x_3;
            const t_4 = x_8;
            const t_5 = x_11;
            x_1 = t_1;
            x_2 = t_2;
            x_3 = t_3;
            x_4 = t_4;
            x_5 = t_5;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_placements__tc(x_1, x_2) {
  switch (lean_tag(x_1)) {
    case 0: {
      const x_3 = 0;
      const x_4 = x_3;
      const x_5 = l_List_replicateTR__redArg(x_2, x_4);
      const x_6 = 0;
      const x_7 = lean_ctor(1, 2, 0, 0, x_5, x_6);
      return x_7;
    }
    case 1: {
      const x_8 = lean_ctor_get(x_1, 0);
      lean_inc(x_8);
      const x_9 = lean_ctor_get(x_1, 1);
      lean_inc(x_9);
      lean_dec(x_1);
      const x_10 = 0n;
      const x_11 = lean_nat_dec_eq(x_8, x_10);
      switch (x_11) {
        case 0: {
          const x_12 = 1n;
          const x_13 = lean_nat_add(x_2, x_12);
          const x_14 = l_List_range(x_13);
          const x_15 = l_IllustrationLogic_placements__closed_0();
          lean_inc(x_15);
          return { tc: 1, f: l__private_Init_Data_List_Impl_0_List_flatMapTR_go__at__IllustrationLogic_placements_spec_1__tc, a: [x_9, x_8, x_2, x_14, x_15] };
        }
        case 1: {
          lean_dec(x_9);
          lean_dec(x_8);
          lean_dec(x_2);
          const x_17 = 0;
          return x_17;
        }
        default: {
          throw new Error("no matching case");
        }
      }
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_IllustrationLogic_placements(x_1, x_2) {
  return lean_trampoline(l_IllustrationLogic_placements__tc(x_1, x_2));
}
function l_List_reverseAux__redArg__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        return x_2;
      }
      case 1: {
        const x_3 = lean_ctor_get(x_1, 0);
        const x_4 = lean_ctor_get(x_1, 1);
        const x_12 = lean_is_shared(x_1);
        switch (x_12) {
          case 0: {
            const x_6 = x_1;
            const x_7 = x_12;
            switch (x_7) {
              case 0: {
                lean_ctor_set(x_6, 1, x_2);
                const x_9 = x_6;
                const t_1 = x_4;
                const t_2 = x_9;
                x_1 = t_1;
                x_2 = t_2;
                continue;
              }
              case 1: {
                const x_11 = lean_ctor(1, 2, 0, 0, x_3, x_2);
                const x_9 = x_11;
                const t_1 = x_4;
                const t_2 = x_9;
                x_1 = t_1;
                x_2 = t_2;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_4);
            lean_inc(x_3);
            lean_dec(x_1);
            const x_6 = void 0;
            const x_7 = x_12;
            switch (x_7) {
              case 0: {
                lean_ctor_set(x_6, 1, x_2);
                const x_9 = x_6;
                const t_1 = x_4;
                const t_2 = x_9;
                x_1 = t_1;
                x_2 = t_2;
                continue;
              }
              case 1: {
                const x_11 = lean_ctor(1, 2, 0, 0, x_3, x_2);
                const x_9 = x_11;
                const t_1 = x_4;
                const t_2 = x_9;
                x_1 = t_1;
                x_2 = t_2;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_List_reverse__redArg__tc(x_1) {
  const x_2 = 0;
  return { tc: 1, f: l_List_reverseAux__redArg__tc, a: [x_1, x_2] };
}
function l_List_reverse__redArg(x_1) {
  return lean_trampoline(l_List_reverse__redArg__tc(x_1));
}
function l_IllustrationLogic_agreesMarks__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_1)) {
      case 0: {
        switch (lean_tag(x_2)) {
          case 0: {
            const x_3 = 1;
            return x_3;
          }
          default: {
            const x_4 = 0;
            return x_4;
          }
        }
      }
      case 1: {
        switch (lean_tag(x_2)) {
          case 1: {
            const x_5 = lean_ctor_get(x_1, 0);
            const x_6 = lean_ctor_get(x_1, 1);
            const x_7 = lean_ctor_get(x_2, 0);
            const x_8 = lean_ctor_get(x_2, 1);
            const x_13 = 0n;
            const x_14 = lean_nat_dec_eq(x_5, x_13);
            switch (x_14) {
              case 0: {
                const x_15 = lean_unbox(x_7);
                switch (x_15) {
                  case 0: {
                    const x_16 = 1n;
                    const x_10 = x_16;
                    const x_11 = lean_nat_dec_eq(x_5, x_10);
                    switch (x_11) {
                      case 0: {
                        return x_11;
                      }
                      case 1: {
                        const t_1 = x_6;
                        const t_2 = x_8;
                        x_1 = t_1;
                        x_2 = t_2;
                        continue;
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  case 1: {
                    const x_17 = 2n;
                    const x_10 = x_17;
                    const x_11 = lean_nat_dec_eq(x_5, x_10);
                    switch (x_11) {
                      case 0: {
                        return x_11;
                      }
                      case 1: {
                        const t_1 = x_6;
                        const t_2 = x_8;
                        x_1 = t_1;
                        x_2 = t_2;
                        continue;
                      }
                      default: {
                        throw new Error("no matching case");
                      }
                    }
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              case 1: {
                const t_1 = x_6;
                const t_2 = x_8;
                x_1 = t_1;
                x_2 = t_2;
                continue;
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            const x_19 = 0;
            return x_19;
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_agreesMarks(x_1, x_2) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_agreesMarks__tc(x_1, x_2)));
}
function l_List_filterTR_loop__at__IllustrationLogic_fastLineSolutions_spec_0__tc(x_1, x_2, x_3) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        return { tc: 1, f: l_List_reverse__redArg__tc, a: [x_3] };
      }
      case 1: {
        const x_5 = lean_ctor_get(x_2, 0);
        const x_6 = lean_ctor_get(x_2, 1);
        const x_16 = lean_is_shared(x_2);
        switch (x_16) {
          case 0: {
            const x_8 = x_2;
            const x_9 = x_16;
            const x_10 = l_IllustrationLogic_agreesMarks(x_1, x_5);
            switch (x_10) {
              case 0: {
                lean_dec(x_5);
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_3;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                switch (x_9) {
                  case 0: {
                    lean_ctor_set(x_8, 1, x_3);
                    const x_13 = x_8;
                    const t_1 = x_1;
                    const t_2 = x_6;
                    const t_3 = x_13;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  case 1: {
                    const x_15 = lean_ctor(1, 2, 0, 0, x_5, x_3);
                    const x_13 = x_15;
                    const t_1 = x_1;
                    const t_2 = x_6;
                    const t_3 = x_13;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          case 1: {
            lean_inc(x_6);
            lean_inc(x_5);
            lean_dec(x_2);
            const x_8 = void 0;
            const x_9 = x_16;
            const x_10 = l_IllustrationLogic_agreesMarks(x_1, x_5);
            switch (x_10) {
              case 0: {
                lean_dec(x_5);
                const t_1 = x_1;
                const t_2 = x_6;
                const t_3 = x_3;
                x_1 = t_1;
                x_2 = t_2;
                x_3 = t_3;
                continue;
              }
              case 1: {
                switch (x_9) {
                  case 0: {
                    lean_ctor_set(x_8, 1, x_3);
                    const x_13 = x_8;
                    const t_1 = x_1;
                    const t_2 = x_6;
                    const t_3 = x_13;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  case 1: {
                    const x_15 = lean_ctor(1, 2, 0, 0, x_5, x_3);
                    const x_13 = x_15;
                    const t_1 = x_1;
                    const t_2 = x_6;
                    const t_3 = x_13;
                    x_1 = t_1;
                    x_2 = t_2;
                    x_3 = t_3;
                    continue;
                  }
                  default: {
                    throw new Error("no matching case");
                  }
                }
              }
              default: {
                throw new Error("no matching case");
              }
            }
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_fastLineSolutions__tc(x_1, x_2) {
  const x_3 = l_List_lengthTR__redArg(x_2);
  const x_4 = l_IllustrationLogic_placements(x_1, x_3);
  const x_5 = 0;
  return { tc: 1, f: l_List_filterTR_loop__at__IllustrationLogic_fastLineSolutions_spec_0__tc, a: [x_2, x_4, x_5] };
}
function l_IllustrationLogic_fastLineSolutions(x_1, x_2) {
  return lean_trampoline(l_IllustrationLogic_fastLineSolutions__tc(x_1, x_2));
}
function l_List_isEmpty__redArg__tc(x_1) {
  switch (lean_tag(x_1)) {
    case 0: {
      const x_2 = 1;
      return x_2;
    }
    case 1: {
      const x_3 = 0;
      return x_3;
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_List_isEmpty__redArg(x_1) {
  return lean_unbox(lean_trampoline(l_List_isEmpty__redArg__tc(x_1)));
}
function l_IllustrationLogic_conflictFast__tc(x_1, x_2) {
  const x_3 = l_IllustrationLogic_fastLineSolutions(x_1, x_2);
  return { tc: 1, f: l_List_isEmpty__redArg__tc, a: [x_3] };
}
function l_IllustrationLogic_conflictFast(x_1, x_2) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_conflictFast__tc(x_1, x_2)));
}
function l_IllustrationLogic_placedLine(x_1, x_2) {
  const x_3 = l_IllustrationLogic_fullMarks(x_2);
  const x_4 = l_IllustrationLogic_conflictFast(x_1, x_3);
  lean_dec(x_3);
  switch (x_4) {
    case 0: {
      const x_5 = 1;
      return x_5;
    }
    case 1: {
      const x_6 = 0;
      return x_6;
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_List_all__at__IllustrationLogic_answerPlacementFlat_spec_0__tc(x_1, x_2) {
  for (; ; ) {
    switch (lean_tag(x_2)) {
      case 0: {
        const x_3 = 1;
        return x_3;
      }
      case 1: {
        const x_4 = lean_ctor_get(x_2, 0);
        lean_inc(x_4);
        const x_5 = lean_ctor_get(x_2, 1);
        lean_inc(x_5);
        lean_dec(x_2);
        const x_6 = lean_ctor_get(x_4, 0);
        lean_inc(x_6);
        const x_7 = lean_ctor_get(x_4, 1);
        lean_inc(x_7);
        lean_dec(x_4);
        const x_8 = l_IllustrationLogic_projectValues(x_1, x_6);
        const x_9 = l_IllustrationLogic_placedLine(x_7, x_8);
        switch (x_9) {
          case 0: {
            lean_dec(x_5);
            return x_9;
          }
          case 1: {
            const t_1 = x_1;
            const t_2 = x_5;
            x_1 = t_1;
            x_2 = t_2;
            continue;
          }
          default: {
            throw new Error("no matching case");
          }
        }
      }
      default: {
        throw new Error("no matching case");
      }
    }
  }
}
function l_IllustrationLogic_answerPlacementFlat__tc(x_1, x_2, x_3) {
  const x_4 = l_List_zipWith__at__List_zip_spec_0__redArg(x_1, x_2);
  return { tc: 1, f: l_List_all__at__IllustrationLogic_answerPlacementFlat_spec_0__tc, a: [x_3, x_4] };
}
function l_IllustrationLogic_answerPlacementFlat(x_1, x_2, x_3) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_answerPlacementFlat__tc(x_1, x_2, x_3)));
}
function l_IllustrationLogic_multipleFlat__tc(x_1, x_2, x_3, x_4, x_5) {
  const x_6 = l_List_lengthTR__redArg(x_4);
  const x_7 = lean_nat_dec_eq(x_6, x_3);
  lean_dec(x_6);
  switch (x_7) {
    case 0: {
      lean_dec(x_2);
      lean_dec(x_1);
      return x_7;
    }
    case 1: {
      const x_8 = l_List_lengthTR__redArg(x_5);
      const x_9 = lean_nat_dec_eq(x_8, x_3);
      switch (x_9) {
        case 0: {
          lean_dec(x_8);
          lean_dec(x_2);
          lean_dec(x_1);
          return x_9;
        }
        case 1: {
          const x_10 = l_List_beq__at__IllustrationLogic_multipleFlat_spec_0(x_8, x_3, x_4, x_5);
          lean_dec(x_8);
          switch (x_10) {
            case 0: {
              lean_inc(x_2);
              lean_inc(x_1);
              const x_11 = l_IllustrationLogic_answerPlacementFlat(x_1, x_2, x_4);
              switch (x_11) {
                case 0: {
                  lean_dec(x_2);
                  lean_dec(x_1);
                  return x_11;
                }
                case 1: {
                  return { tc: 1, f: l_IllustrationLogic_answerPlacementFlat__tc, a: [x_1, x_2, x_5] };
                }
                default: {
                  throw new Error("no matching case");
                }
              }
            }
            case 1: {
              lean_dec(x_2);
              lean_dec(x_1);
              const x_13 = 0;
              return x_13;
            }
            default: {
              throw new Error("no matching case");
            }
          }
        }
        default: {
          throw new Error("no matching case");
        }
      }
    }
    default: {
      throw new Error("no matching case");
    }
  }
}
function l_IllustrationLogic_multipleFlat(x_1, x_2, x_3, x_4, x_5) {
  return lean_unbox(lean_trampoline(l_IllustrationLogic_multipleFlat__tc(x_1, x_2, x_3, x_4, x_5)));
}
var $tIllustrationLogic_SearchCertificate = typeDesc({ kind: "inductive", name: "IllustrationLogic_SearchCertificate", tagKey: "ctor", variants: [{ name: "conflict", cidx: 0, size: 1, usize: 0, ssize: 0, positional: false, fields: [{ key: "line", desc: natDesc, slot: "obj", at: 0, omitNone: false, flat: false, bounds: {} }], invariants: [] }, { name: "answer", cidx: 1, size: 0, usize: 0, ssize: 0, positional: false, fields: [], invariants: [] }, { name: "force", cidx: 2, size: 3, usize: 0, ssize: 1, positional: false, fields: [{ key: "line", desc: natDesc, slot: "obj", at: 0, omitNone: false, flat: false, bounds: {} }, { key: "position", desc: natDesc, slot: "obj", at: 1, omitNone: false, flat: false, bounds: {} }, { key: "isBlack", desc: boolDesc, slot: "u8", at: 0, omitNone: false, flat: false, bounds: {} }, { key: "next", desc: refDesc(() => $tIllustrationLogic_SearchCertificate), slot: "obj", at: 2, omitNone: false, flat: false, bounds: {} }], invariants: [] }, { name: "split", cidx: 3, size: 3, usize: 0, ssize: 0, positional: false, fields: [{ key: "square", desc: natDesc, slot: "obj", at: 0, omitNone: false, flat: false, bounds: {} }, { key: "whiteBranch", desc: refDesc(() => $tIllustrationLogic_SearchCertificate), slot: "obj", at: 1, omitNone: false, flat: false, bounds: {} }, { key: "blackBranch", desc: refDesc(() => $tIllustrationLogic_SearchCertificate), slot: "obj", at: 2, omitNone: false, flat: false, bounds: {} }], invariants: [] }] });
var IllustrationLogic_SearchCertificate = schema($tIllustrationLogic_SearchCertificate);
var $d0 = listDesc(natDesc);
var $d1 = listDesc(boolDesc);
var $d2 = boolDesc;
var $d3 = listDesc(listDesc(natDesc));
var $d4 = listDesc(listDesc(boolDesc));
var $d5 = natDesc;
var $d6 = optionDesc(listDesc(boolDesc), "null");
var $d7 = $tIllustrationLogic_SearchCertificate;
function IllustrationLogic$checkChangesFast(clue, marks, ids, values) {
  return toTs($d2, l_IllustrationLogic_checkChangesFast(toLean($d0, clue, "clue"), toLean($d0, marks, "marks"), toLean($d0, ids, "ids"), toLean($d1, values, "values")));
}
leanName(IllustrationLogic$checkChangesFast, "IllustrationLogic.checkChangesFast");
function IllustrationLogic$conflictFast(clue, marks) {
  return toTs($d2, l_IllustrationLogic_conflictFast(toLean($d0, clue, "clue"), toLean($d0, marks, "marks")));
}
leanName(IllustrationLogic$conflictFast, "IllustrationLogic.conflictFast");
function IllustrationLogic$answerFlat(clues, lines) {
  return toTs($d2, l_IllustrationLogic_answerFlat(toLean($d3, clues, "clues"), toLean($d4, lines, "lines")));
}
leanName(IllustrationLogic$answerFlat, "IllustrationLogic.answerFlat");
function IllustrationLogic$certificateFlat(ids, clues, n, answer, fixedIds, fixedValues, cert) {
  return toTs($d2, l_IllustrationLogic_certificateFlat(toLean($d3, ids, "ids"), toLean($d3, clues, "clues"), toLean($d5, n, "n"), toLean($d6, answer, "answer"), toLean($d0, fixedIds, "fixedIds"), toLean($d1, fixedValues, "fixedValues"), toLean($d7, cert, "cert")));
}
leanName(IllustrationLogic$certificateFlat, "IllustrationLogic.certificateFlat");
function IllustrationLogic$answerPlacementFlat(ids, clues, answer) {
  return toTs($d2, l_IllustrationLogic_answerPlacementFlat(toLean($d3, ids, "ids"), toLean($d3, clues, "clues"), toLean($d1, answer, "answer")));
}
leanName(IllustrationLogic$answerPlacementFlat, "IllustrationLogic.answerPlacementFlat");
function IllustrationLogic$multipleFlat(ids, clues, n, a, b) {
  return toTs($d2, l_IllustrationLogic_multipleFlat(toLean($d3, ids, "ids"), toLean($d3, clues, "clues"), toLean($d5, n, "n"), toLean($d1, a, "a"), toLean($d1, b, "b")));
}
leanName(IllustrationLogic$multipleFlat, "IllustrationLogic.multipleFlat");
var IllustrationLogic = {
  checkChangesFast: IllustrationLogic$checkChangesFast,
  conflictFast: IllustrationLogic$conflictFast,
  answerFlat: IllustrationLogic$answerFlat,
  certificateFlat: IllustrationLogic$certificateFlat,
  answerPlacementFlat: IllustrationLogic$answerPlacementFlat,
  multipleFlat: IllustrationLogic$multipleFlat
};
export {
  IllustrationLogic,
  IllustrationLogic_SearchCertificate
};
