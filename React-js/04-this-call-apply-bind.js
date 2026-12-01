// =====================================================================
// `this`, call, apply, bind — and their polyfills
// Run: node 04-this-call-apply-bind.js
// =====================================================================
//
// `this` = the object a function is working ON.
// For normal functions it is decided at CALL time (how you call it),
// NOT where the function was written.
//
// The rules, highest priority first:
//   1. new Fn()              → this = the brand-new object
//   2. fn.call/apply/bind(o) → this = o                     (explicit)
//   3. obj.fn()              → this = obj (left of the dot)  (implicit)
//   4. fn()                  → this = undefined in strict mode,
//                               globalThis in sloppy mode    (default)
//
//   Arrow functions IGNORE all of these: they have no own `this`,
//   they use the `this` of the code around them (lexical this),
//   fixed where they are written.
// =====================================================================

const log = (label, ...value) => console.log(String(label).padEnd(34), ...value);
const section = (title) => console.log(`\n=== ${title} ===`);

// =====================================================================
// 1. THE FOUR RULES
// =====================================================================
section('1. The four rules');

// Rule 4 — plain call (default binding)
function sloppy() { return this === globalThis; }
function strict() { 'use strict'; return this; }
log('sloppy fn() → globalThis?', sloppy());   // true
log('strict fn() → this', strict());          // undefined
// (ES modules and classes are ALWAYS strict)

// Rule 3 — method call (implicit binding): look LEFT of the dot
const user = {
  name: 'Shiv',
  greet() { return `Hi, I'm ${this.name}`; },
};
log('user.greet()', user.greet());            // Hi, I'm Shiv

// only the LAST object before the dot counts
const outer = { name: 'outer', inner: { name: 'inner', who() { return this.name; } } };
log('outer.inner.who()', outer.inner.who());  // inner

// Rule 2 — explicit: call / apply / bind (section 3)
log('greet.call({name:"Asha"})', user.greet.call({ name: 'Asha' })); // Hi, I'm Asha

// Rule 1 — new: creates {}, sets this to it, links its prototype, returns it
function Person(name) {
  this.name = name;           // `this` = the new object
}
const p = new Person('Ravi');
log('new Person("Ravi").name', p.name);       // Ravi

// =====================================================================
// 2. LOSING `this` (the bug interviewers love)
// =====================================================================
section('2. Losing this');

// Taking a method OUT of its object → plain call → rule 4
const greetFn = user.greet;
try {
  log('detached greet()', greetFn());         // sloppy: this = globalThis → name undefined
} catch (e) {
  log('detached greet() threw', e.message);
}

// Same thing when you pass a method as a callback
const counter = {
  count: 0,
  inc() { this.count++; },
};
[1, 2, 3].forEach(counter.inc);               // `this` is NOT counter inside
log('forEach(counter.inc) → count', counter.count); // 0 — nothing happened to counter

// setTimeout(obj.method) has the same problem
// In React class components: onClick={this.handleClick} → `this` lost

// Fix 1: wrap in an arrow → it's a METHOD call again
[1, 2, 3].forEach(() => counter.inc());
log('fix: arrow wrapper → count', counter.count);   // 3

// Fix 2: bind
[1, 2, 3].forEach(counter.inc.bind(counter));
log('fix: bind → count', counter.count);            // 6

// Fix 3: thisArg (only some APIs: forEach, map, filter...)
[1, 2, 3].forEach(counter.inc, counter);
log('fix: thisArg → count', counter.count);          // 9

// =====================================================================
// 3. call / apply / bind
// =====================================================================
//   fn.call(thisArg, a, b)     → calls NOW, args one by one
//   fn.apply(thisArg, [a, b])  → calls NOW, args as an ARRAY
//   fn.bind(thisArg, a)        → does NOT call; returns a NEW function
//                                with `this` (and any given args) locked in
//   Memory trick: Apply = Array, Call = Comma
section('3. call / apply / bind');

function intro(city, age) {
  return `${this.name} from ${city}, ${age}`;
}
const shiv = { name: 'Shiv' };

log('call', intro.call(shiv, 'Delhi', 24));
log('apply', intro.apply(shiv, ['Delhi', 24]));
const bound = intro.bind(shiv, 'Delhi');      // partial: city fixed
log('bind (later call)', bound(24));

// apply with arrays (before spread existed)
log('Math.max.apply(null, arr)', Math.max.apply(null, [3, 9, 2])); // 9
log('Math.max(...arr)', Math.max(...[3, 9, 2]));                   // same today

// borrowing a method from another object
const arrayLike = { 0: 'a', 1: 'b', length: 2 };
log('borrow Array slice', Array.prototype.slice.call(arrayLike)); // ['a','b']
log('borrow greet', user.greet.call({ name: 'Meera' }));

// bind for partial application (fix the first arguments)
function multiply(a, b) { return a * b; }
const double = multiply.bind(null, 2);        // this not needed → null
log('multiply.bind(null, 2)(5)', double(5));  // 10

// bind is PERMANENT: binding again does nothing
const once = intro.bind({ name: 'First' });
const twice = once.bind({ name: 'Second' });
log('bind twice → keeps first', twice('X', 1)); // First from X, 1
log('call on bound fn → ignored', once.call({ name: 'Other' }, 'Y', 2)); // First...

// …but `new` beats bind
function Box(v) { this.v = v; }
const BoundBox = Box.bind({ v: 'ignored' });
log('new on a bound fn', new BoundBox(42).v); // 42

// =====================================================================
// 4. ARROW FUNCTIONS and `this`
// =====================================================================
section('4. Arrow functions');

const team = {
  name: 'DocMind',
  members: ['Shiv', 'Asha'],

  // normal callback → `this` lost inside
  listNormal() {
    return this.members.map(function (m) {
      return `${m} @ ${this?.name}`;          // this = undefined/global here
    });
  },

  // arrow callback → uses listArrow's `this` = team
  listArrow() {
    return this.members.map((m) => `${m} @ ${this.name}`);
  },

  // arrow AS the method → `this` = module scope, NOT team
  arrowMethod: () => this.name,               // this here = module.exports ({}) in CommonJS
};
log('normal callback', team.listNormal());     // [ 'Shiv @ undefined', ... ]
log('arrow callback', team.listArrow());       // [ 'Shiv @ DocMind', ... ]
log('arrow as method → this.name', team.arrowMethod()); // undefined, not 'DocMind'

// call/apply/bind can't change an arrow's this
const arrow = () => this;
log('arrow.call({x:1}) → still module this?', arrow.call({ x: 1 }) === module.exports); // true

// Old fix before arrows: const self = this; ... self.name

// Rule of thumb:
//   object METHOD          → normal function (or shorthand `greet() {}`)
//   CALLBACK inside method → arrow function
//   event handler needing `this` = the element (DOM) → normal function

// =====================================================================
// 5. CLASSES (React class components used this a lot)
// =====================================================================
section('5. Classes');

class Button {
  constructor(label) {
    this.label = label;
    this.boundClick = this.click.bind(this);  // old React fix: bind in constructor
  }
  click() { return `clicked ${this?.label}`; }
  arrowClick = () => `clicked ${this.label}`; // class field arrow: this fixed per instance
}
const btn = new Button('Save');
const { click, boundClick, arrowClick } = btn;  // detach all three
try { log('detached click()', click()); } catch (e) { log('detached click() threw', e.message); }
log('detached boundClick()', boundClick());
log('detached arrowClick()', arrowClick());
// class bodies are strict → detached click() gets this = undefined
// (function components + hooks don't use `this` at all)

// =====================================================================
// 6. OUTPUT QUESTIONS
// =====================================================================
section('6. Output questions');

// Q1
const obj1 = {
  name: 'obj1',
  regular() { return this.name; },
  arrow: () => this?.name,
};
log('Q1 obj1.regular()', obj1.regular());     // obj1
log('Q1 obj1.arrow()', obj1.arrow());         // undefined (module scope)

// Q2: method returned and called later
const obj2 = {
  name: 'obj2',
  getFn() { return function () { return this?.name; }; },
  getArrow() { return () => this.name; },
};
log('Q2 obj2.getFn()()', obj2.getFn()());     // undefined-ish (plain call)
log('Q2 obj2.getArrow()()', obj2.getArrow()()); // obj2 (arrow kept getArrow's this)

// Q3: setTimeout (prints LATER, after all the sync code below — event loop!)
const obj3 = {
  name: 'obj3',
  later() {
    setTimeout(function () { log('Q3 normal in setTimeout', this?.name); }, 0); // Node: this = Timeout object → undefined
    setTimeout(() => log('Q3 arrow in setTimeout', this.name), 0);              // obj3
  },
};
obj3.later();

// Q4: chained assignment loses this
const obj4 = { name: 'obj4', f() { return this?.name; } };
log('Q4 (obj4.f)()', (obj4.f)());             // obj4 — parentheses alone keep it
log('Q4 (0, obj4.f)()', (0, obj4.f)());       // undefined — comma makes it a plain value

// =====================================================================
// 7. POLYFILLS — myCall / myApply / myBind
// =====================================================================
// Idea for call: temporarily put the function ON the object, call it as
// obj.fn() (rule 3), then remove it. Use a Symbol so we don't overwrite
// a real property.
section('7. Polyfills');

Function.prototype.myCall = function (thisArg, ...args) {
  if (typeof this !== 'function') throw new TypeError('myCall must be called on a function');
  const ctx = thisArg ?? globalThis;          // null/undefined → global (sloppy behaviour)
  const target = Object(ctx);                 // primitives → wrapper objects (5 → Number{5})
  const key = Symbol('fn');
  target[key] = this;                         // `this` here = the function myCall was called on
  const result = target[key](...args);
  delete target[key];
  return result;
};

Function.prototype.myApply = function (thisArg, args = []) {
  return this.myCall(thisArg, ...args);
};

Function.prototype.myBind = function (thisArg, ...preset) {
  if (typeof this !== 'function') throw new TypeError('myBind must be called on a function');
  const fn = this;
  function boundFn(...later) {
    // if called with `new`, `this` is the new object → new wins over bind
    const isNew = this instanceof boundFn;
    return fn.apply(isNew ? this : thisArg, [...preset, ...later]);
  }
  boundFn.prototype = Object.create(fn.prototype); // so `new boundFn()` instances are fn instances
  return boundFn;
};

log('myCall', intro.myCall(shiv, 'Delhi', 24));
log('myApply', intro.myApply(shiv, ['Delhi', 24]));
log('myBind partial', intro.myBind(shiv, 'Pune')(30));
log('myBind with new', new (Box.myBind({ v: 'x' }))(7).v); // 7
log('myCall on primitive', function () { return typeof this; }.myCall(5)); // object
log('myBind keeps first this', intro.myBind({ name: 'A' }).myBind({ name: 'B' })('X', 1)); // A ...

delete Function.prototype.myCall;
delete Function.prototype.myApply;
delete Function.prototype.myBind;

// =====================================================================
// 8. QUICK THEORY ANSWERS
// =====================================================================
// • call vs apply vs bind? call/apply run now (comma args / array args);
//   bind returns a new function for later.
// • Why does `this` get lost in callbacks? The function is called without
//   an object in front of the dot → default binding.
// • Arrow vs normal function and this? Arrow takes `this` from where it is
//   written and can't be changed; normal gets it from how it's called.
// • Can you use an arrow function as a constructor? No — `new` on an arrow
//   throws (no own this, no prototype).
// • What is `this` at the top of a file? Browser script: window.
//   Node CommonJS: module.exports ({}). ES module: undefined.
// • Why bind in a React class constructor? So `this.handleClick` passed as
//   onClick still knows the component. Class-field arrows do the same.

// =====================================================================
// 9. PRACTICE (answers below)
// =====================================================================
// P1. Make `counter.inc` work when passed to setTimeout — 3 different ways.
// P2. What's the output?
//       const a = { x: 1, getX() { return this.x; } };
//       const b = { x: 2 };
//       b.getX = a.getX;
//       console.log(b.getX());
// P3. Use apply to find the min of [4, 1, 8].
// P4. Write a `once(fn)` that runs fn only the first time, keeping `this` and args.

setTimeout(() => {
  section('9. Practice answers');
  log('P1', 'setTimeout(() => c.inc()) · setTimeout(c.inc.bind(c)) · class-field arrow inc');
  const a = { x: 1, getX() { return this.x; } };
  const b = { x: 2 };
  b.getX = a.getX;
  log('P2 b.getX()', b.getX());               // 2 — left of the dot is b
  log('P3 Math.min.apply', Math.min.apply(null, [4, 1, 8]));
  function once(fn) {
    let done = false, result;
    return function (...args) {
      if (!done) { done = true; result = fn.apply(this, args); }
      return result;
    };
  }
  const init = once(function (x) { return `${this.name} init ${x}`; });
  const o = { name: 'app', init };
  log('P4 once (1st)', o.init(1));
  log('P4 once (2nd, same result)', o.init(2));
}, 10);
