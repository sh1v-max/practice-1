// =====================================================================
// JS ARRAY METHODS — cheat sheet for interviews
// Run: node 01-array-methods.js
// =====================================================================
//
// What are "array methods"?
//   An array in JS is an object. Every array inherits a set of built-in
//   functions from Array.prototype (e.g. arr.map, arr.push). Those are
//   the array methods. A few live on Array itself (Array.from, Array.isArray).
//
// The ONE thing interviewers check first: does the method MUTATE
// (change the original array) or return a NEW one?
//
//   MUTATING     : push pop shift unshift splice sort reverse fill copyWithin
//   NON-MUTATING : everything else (map, filter, slice, concat, ...)
//                  + ES2023 copies: toSorted toReversed toSpliced with
//
// Callback methods (map, filter, forEach, find, some, every, reduce...)
// call your function as  fn(element, index, array).
// =====================================================================

const log = (label, value) => console.log(label.padEnd(28), value);

// ---------------------------------------------------------------------
// 1. CREATING ARRAYS
// ---------------------------------------------------------------------
console.log('\n--- 1. Creating ---');

log('[1, 2, 3]', [1, 2, 3]);                       // literal, most common
log('new Array(3)', new Array(3));                 // 3 EMPTY slots (gotcha!)
log('new Array(3, 4)', new Array(3, 4));           // [3, 4]  (2+ args = elements)
log('Array.of(3)', Array.of(3));                   // [3]  (fixes the gotcha above)

// Array.from(iterable or array-like, mapFn?) — turn anything list-like into an array
log('Array.from("abc")', Array.from('abc'));                       // ['a','b','c']
log('Array.from({length:3},(_, i)=>i)', Array.from({ length: 3 }, (_, i) => i)); // [0,1,2]
log('Array.from(new Set([1,1,2]))', Array.from(new Set([1, 1, 2]))); // [1,2] → remove duplicates

// Array.isArray — the right way to check (typeof [] is 'object')
log('Array.isArray([])', Array.isArray([]));       // true
log('typeof []', typeof []);                       // 'object'

// ---------------------------------------------------------------------
// 2. ADD / REMOVE (all MUTATE)
// ---------------------------------------------------------------------
console.log('\n--- 2. Add / remove (mutating) ---');

let a = [1, 2, 3];
log('push(4) returns', a.push(4));        // returns NEW LENGTH → 4
log('  a is now', a);                     // [1,2,3,4]
log('pop() returns', a.pop());            // removes LAST, returns it → 4
log('unshift(0) returns', a.unshift(0));  // adds at START, returns new length → 4
log('  a is now', a);                     // [0,1,2,3]
log('shift() returns', a.shift());        // removes FIRST, returns it → 0
log('  a is now', a);                     // [1,2,3]
// push/pop are O(1); shift/unshift are O(n) (every index has to move)

// splice(start, deleteCount, ...itemsToInsert) — the swiss-army knife
// returns the REMOVED items, changes the original
let s = ['a', 'b', 'c', 'd', 'e'];
log('splice(1, 2) returns', s.splice(1, 2));       // ['b','c']
log('  s is now', s);                              // ['a','d','e']
s.splice(1, 0, 'X', 'Y');                          // insert at index 1, delete 0
log('splice(1,0,"X","Y") → s', s);                 // ['a','X','Y','d','e']
s.splice(-1, 1);                                   // negative index = from the end
log('splice(-1,1) → s', s);                        // ['a','X','Y','d']

// ---------------------------------------------------------------------
// 3. COPY / COMBINE (non-mutating)
// ---------------------------------------------------------------------
console.log('\n--- 3. Copy / combine ---');

const nums = [10, 20, 30, 40, 50];

// slice(start, end) — copy a part, end NOT included. Original untouched.
log('slice(1, 3)', nums.slice(1, 3));     // [20,30]
log('slice(-2)', nums.slice(-2));         // [40,50]
log('slice() = shallow copy', nums.slice());

// concat — join arrays into a new one (spread does the same)
log('concat([60],[70])', nums.concat([60], [70]));
log('[...nums, 60]', [...nums, 60]);

// join — array → string
log('join("-")', nums.join('-'));         // '10-20-30-40-50'
log('join() default ","', nums.join());   // '10,20,30,40,50'
log('toString()', nums.toString());       // same as join()

// flat(depth) — flatten nested arrays (default depth 1)
const nested = [1, [2, [3, [4]]]];
log('flat()', nested.flat());             // [1,2,[3,[4]]]
log('flat(Infinity)', nested.flat(Infinity)); // [1,2,3,4]

// ---------------------------------------------------------------------
// 4. SEARCH
// ---------------------------------------------------------------------
console.log('\n--- 4. Search ---');

const fruits = ['apple', 'banana', 'mango', 'banana'];
log('indexOf("banana")', fruits.indexOf('banana'));       // 1 (first match)
log('lastIndexOf("banana")', fruits.lastIndexOf('banana')); // 3
log('indexOf("kiwi")', fruits.indexOf('kiwi'));           // -1 = not found
log('includes("mango")', fruits.includes('mango'));       // true

// includes vs indexOf with NaN (classic question)
log('[NaN].indexOf(NaN)', [NaN].indexOf(NaN));   // -1 (uses ===, NaN !== NaN)
log('[NaN].includes(NaN)', [NaN].includes(NaN)); // true (uses SameValueZero)

// at(index) — supports negative index
log('at(-1)', fruits.at(-1));             // 'banana' (last element)
log('fruits[fruits.length-1]', fruits[fruits.length - 1]); // old way

const users = [
  { id: 1, name: 'Shiv', age: 24 },
  { id: 2, name: 'Asha', age: 17 },
  { id: 3, name: 'Ravi', age: 31 },
];
// find → first ELEMENT that matches (or undefined)
log('find(age > 20)', users.find((u) => u.age > 20));
// findIndex → its INDEX (or -1)
log('findIndex(age > 20)', users.findIndex((u) => u.age > 20)); // 0
// findLast / findLastIndex → same, searching from the end (ES2023)
log('findLast(age > 20)', users.findLast((u) => u.age > 20));
log('findLastIndex(age > 20)', users.findLastIndex((u) => u.age > 20)); // 2

// some → is there AT LEAST ONE?   every → do ALL match?
log('some(age < 18)', users.some((u) => u.age < 18));   // true
log('every(age < 18)', users.every((u) => u.age < 18)); // false
log('[].every(...)', [].every(() => false));            // true! (empty = vacuously true)

// ---------------------------------------------------------------------
// 5. TRANSFORM / ITERATE (the big ones, non-mutating)
// ---------------------------------------------------------------------
console.log('\n--- 5. Transform / iterate ---');

const n = [1, 2, 3, 4, 5];

// forEach — just runs a function on each item. Returns undefined.
// You CANNOT break out of forEach (use for...of or some/every for that).
n.forEach((x, i) => { if (i === 0) log('forEach first item', x); });
log('forEach returns', n.forEach(() => {})); // undefined

// map — same length, each item transformed
log('map(x => x * 2)', n.map((x) => x * 2));            // [2,4,6,8,10]

// filter — keep items where callback returns truthy
log('filter(x => x % 2 === 0)', n.filter((x) => x % 2 === 0)); // [2,4]

// reduce(callback(acc, cur, i, arr), initialValue) — boil down to ONE value
log('reduce sum', n.reduce((acc, x) => acc + x, 0));    // 15
log('reduce max', n.reduce((acc, x) => Math.max(acc, x), -Infinity)); // 5
// reduce can build objects too — counting:
const counts = ['a', 'b', 'a', 'c', 'a'].reduce((acc, ch) => {
  acc[ch] = (acc[ch] || 0) + 1;
  return acc;
}, {});
log('reduce count', counts);                            // { a:3, b:1, c:1 }
// reduceRight — same, but right to left
log('reduceRight join', ['a', 'b', 'c'].reduceRight((acc, x) => acc + x, '')); // 'cba'

// flatMap — map then flat(1) in one go
log('flatMap(x => [x, x])', [1, 2].flatMap((x) => [x, x])); // [1,1,2,2]
log('flatMap split words', ['hi there', 'yo'].flatMap((s) => s.split(' ')));

// chaining — very common in interviews and React
const adultNames = users
  .filter((u) => u.age >= 18)
  .map((u) => u.name.toUpperCase());
log('filter → map chain', adultNames);                  // ['SHIV','RAVI']

// ---------------------------------------------------------------------
// 6. SORT / REVERSE / FILL (MUTATING)
// ---------------------------------------------------------------------
console.log('\n--- 6. Sort / reverse / fill (mutating) ---');

// sort() with no compare function sorts as STRINGS (big gotcha!)
log('[10,1,5,100].sort()', [10, 1, 5, 100].sort());           // [1,10,100,5]
log('sort((a,b) => a - b)', [10, 1, 5, 100].sort((a, b) => a - b)); // ascending
log('sort((a,b) => b - a)', [10, 1, 5, 100].sort((a, b) => b - a)); // descending
// compare fn: negative → a first, positive → b first, 0 → keep order
const byAge = [...users].sort((x, y) => x.age - y.age).map((u) => u.name);
log('sort objects by age', byAge);
const byName = [...users].sort((x, y) => x.name.localeCompare(y.name)).map((u) => u.name);
log('sort strings localeCompare', byName);

const r = [1, 2, 3];
log('reverse() returns', r.reverse()); // [3,2,1]
log('  r is ALSO changed', r);         // [3,2,1]

log('new Array(3).fill(0)', new Array(3).fill(0));      // [0,0,0]
log('[1,2,3,4].fill(9, 1, 3)', [1, 2, 3, 4].fill(9, 1, 3)); // [1,9,9,4]
// copyWithin(target, start, end) — copies part of the array onto itself (rare)
log('[1,2,3,4,5].copyWithin(0,3)', [1, 2, 3, 4, 5].copyWithin(0, 3)); // [4,5,3,4,5]

// ---------------------------------------------------------------------
// 7. ES2023 NON-MUTATING COPIES (great for React state!)
// ---------------------------------------------------------------------
console.log('\n--- 7. ES2023 copies (non-mutating) ---');

const orig = [3, 1, 2];
log('toSorted()', orig.toSorted());          // [1,2,3]
log('toReversed()', orig.toReversed());      // [2,1,3]
log('toSpliced(0, 1)', orig.toSpliced(0, 1)); // [1,2]
log('with(1, 99)', orig.with(1, 99));        // [3,99,2] — replace one index
log('  orig unchanged', orig);               // [3,1,2]

// ---------------------------------------------------------------------
// 8. ITERATORS: keys / values / entries
// ---------------------------------------------------------------------
console.log('\n--- 8. Iterators ---');

const letters = ['x', 'y'];
log('[...keys()]', [...letters.keys()]);       // [0,1]
log('[...values()]', [...letters.values()]);   // ['x','y']
log('[...entries()]', [...letters.entries()]); // [[0,'x'],[1,'y']]
for (const [i, v] of letters.entries()) log(`  entries loop ${i}`, v);

// ---------------------------------------------------------------------
// 9. GROUPING (ES2024, Node 21+): Object.groupBy
// ---------------------------------------------------------------------
console.log('\n--- 9. Grouping ---');

const grouped = Object.groupBy(users, (u) => (u.age >= 18 ? 'adult' : 'minor'));
log('Object.groupBy', grouped);

// ---------------------------------------------------------------------
// 10. INTERVIEW GOTCHAS
// ---------------------------------------------------------------------
console.log('\n--- 10. Gotchas ---');

// (a) map(parseInt) — parseInt gets (value, index) → index becomes the radix
log("['1','2','3'].map(parseInt)", ['1', '2', '3'].map(parseInt)); // [1, NaN, NaN]
log("...map(Number)", ['1', '2', '3'].map(Number));                // [1,2,3]

// (b) reduce on an EMPTY array with no initial value throws
try { [].reduce((a, b) => a + b); } catch (e) { log('[].reduce no init', e.constructor.name); }
log('[].reduce with init 0', [].reduce((a, b) => a + b, 0)); // 0

// (c) map without return → undefined
log('map with {} no return', [1, 2].map((x) => { x * 2; })); // [undefined, undefined]

// (d) const array can still be changed (const = can't REASSIGN, not frozen)
const c = [1];
c.push(2);
log('const arr after push', c);  // [1,2]

// (e) copying: spread / slice = SHALLOW copy (nested objects are shared)
const deep = [{ v: 1 }];
const shallow = [...deep];
shallow[0].v = 99;
log('shallow copy shares objects', deep[0].v);          // 99
const real = structuredClone(deep);
real[0].v = 1;
log('structuredClone = deep copy', deep[0].v);          // still 99

// (f) length is writable
const L = [1, 2, 3, 4];
L.length = 2;
log('arr.length = 2', L);         // [1,2]  — quick way to truncate

// (g) holes: forEach/map skip empty slots, for...of does not
const holes = [1, , 3];
let visited = 0;
holes.forEach(() => visited++);
log('forEach on [1,,3] visits', visited); // 2

// (h) remove duplicates
log('dedupe with Set', [...new Set([1, 2, 2, 3, 3])]);   // [1,2,3]

// (i) React: never mutate state arrays — return a new one
//   add:    setItems(prev => [...prev, item])
//   remove: setItems(prev => prev.filter(i => i.id !== id))
//   update: setItems(prev => prev.map(i => i.id === id ? { ...i, done: true } : i))
//   sort:   setItems(prev => prev.toSorted(cmp))   // NOT prev.sort(cmp)
