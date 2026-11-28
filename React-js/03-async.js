// =====================================================================
// ASYNC JAVASCRIPT — event loop, callbacks, promises, async/await
// Run: node 03-async.js
// =====================================================================
//
// JS runs on ONE thread: one thing at a time, on the "call stack".
// Slow work (timers, network, files) is handed to the environment
// (browser / Node), and when it's done, a CALLBACK is put in a queue.
// The EVENT LOOP moves callbacks from the queues to the stack — but
// only when the stack is EMPTY.
//
// Two queues matter:
//   MICROTASK queue : promise .then/.catch/.finally, code after `await`,
//                     queueMicrotask()          → HIGH priority
//   MACROTASK queue : setTimeout, setInterval, I/O, UI events,
//                     setImmediate (Node)        → LOW priority
//
// The loop, one turn:
//   1. run all the sync code (the stack empties)
//   2. run ALL microtasks (including new ones added meanwhile)
//   3. run ONE macrotask, then go back to step 2
//
// So:  sync  →  microtasks  →  macrotask  →  microtasks  →  macrotask ...
//
// Node extra: process.nextTick() runs even BEFORE promise microtasks.
// =====================================================================

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const section = (title) => console.log(`\n=== ${title} ===`);
const log = (label, ...value) => console.log(String(label).padEnd(30), ...value);

// Runs a puzzle in a fresh macrotask (like top-level code) and waits for
// all its timers to finish, so the sections below don't mix their output.
const puzzle = (title, fn, waitMs = 50) =>
  new Promise((done) =>
    setTimeout(() => {
      console.log(`\n-- ${title}`);
      fn();
      setTimeout(done, waitMs);
    }, 0),
  );

// fake async work: resolves with `value` after `ms`, or rejects if fail = true
const task = (value, ms, fail = false) =>
  new Promise((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error(`${value} failed`)) : resolve(value)), ms),
  );

async function main() {
  // ===================================================================
  // 1. SYNC vs ASYNC
  // ===================================================================
  section('1. Sync vs async');

  await puzzle('setTimeout 0 is NOT immediate', () => {
    console.log('A');
    setTimeout(() => console.log('C (timer, 0 ms)'), 0);
    console.log('B');
    // A B C → the timer callback waits for the stack to be empty
  });

  // ===================================================================
  // 2. EVENT LOOP — "what's the output?" questions
  // ===================================================================
  section('2. Event loop output questions');

  await puzzle('Q1: timer vs promise', () => {
    console.log('1');
    setTimeout(() => console.log('2'), 0);
    Promise.resolve().then(() => console.log('3'));
    console.log('4');
    // 1 4 3 2   (sync, sync, microtask, macrotask)
  });

  await puzzle('Q2: async function + await', () => {
    async function f() {
      console.log('A');   // runs SYNC — an async fn runs normally until its first await
      await null;
      console.log('B');   // everything after await = a microtask
    }
    console.log('C');
    f();
    console.log('D');
    // C A D B
  });

  await puzzle('Q3: everything mixed', () => {
    setTimeout(() => console.log('timeout 1'), 0);
    Promise.resolve().then(() => {
      console.log('promise 1');
      setTimeout(() => console.log('timeout 2 (added by promise 1)'), 0);
    });
    Promise.resolve().then(() => console.log('promise 2'));
    queueMicrotask(() => console.log('microtask'));
    process.nextTick(() => console.log('nextTick (Node only)'));
    console.log('sync');
    // sync → nextTick → promise 1 → promise 2 → microtask → timeout 1 → timeout 2
  });

  await puzzle('Q4: microtask inside a timer', () => {
    setTimeout(() => {
      console.log('t1');
      Promise.resolve().then(() => console.log('p inside t1'));
    }, 0);
    setTimeout(() => console.log('t2'), 0);
    // t1 → p inside t1 → t2   (microtasks run after EACH macrotask)
  });

  await puzzle('Q5: var vs let in a loop', () => {
    for (var i = 0; i < 3; i++) setTimeout(() => process.stdout.write(`var:${i} `), 0);
    for (let j = 0; j < 3; j++) setTimeout(() => process.stdout.write(`let:${j} `), 0);
    setTimeout(() => console.log(), 0);
    // var:3 var:3 var:3 let:0 let:1 let:2
    // var = ONE shared i (already 3 when timers run); let = a NEW j per iteration
  });

  await puzzle('Q6: promise executor runs SYNC', () => {
    console.log('1');
    new Promise((resolve) => {
      console.log('2 (inside executor)');   // the function passed to new Promise runs immediately
      resolve();
      console.log('3 (after resolve, still runs)');
    }).then(() => console.log('5'));
    console.log('4');
    // 1 2 3 4 5
  });

  // ===================================================================
  // 3. CALLBACKS — the old way
  // ===================================================================
  section('3. Callbacks');

  // Node style: "error-first" callback → cb(error, result)
  const getUser = (id, cb) => setTimeout(() => (id ? cb(null, { id, name: 'Shiv' }) : cb(new Error('no id'))), 10);
  const getOrders = (user, cb) => setTimeout(() => cb(null, ['pen', 'book']), 10);
  const getDetails = (order, cb) => setTimeout(() => cb(null, `${order} → ₹100`), 10);

  await new Promise((done) => {
    // "Callback hell" / "pyramid of doom": nesting grows, errors checked at every level
    getUser(1, (err, user) => {
      if (err) return console.log('error', err.message);
      getOrders(user, (err, orders) => {
        if (err) return console.log('error', err.message);
        getDetails(orders[0], (err, details) => {
          if (err) return console.log('error', err.message);
          log('callback hell result', details);
          done();
        });
      });
    });
  });
  // Other problem: "inversion of control" — you trust the other function
  // to call your callback exactly once. Promises fix both problems.

  // ===================================================================
  // 4. PROMISES
  // ===================================================================
  // A promise = an object for a value that will exist LATER.
  // States: pending → fulfilled (resolve) or rejected (reject).
  // Once settled it NEVER changes (2nd resolve/reject is ignored).
  section('4. Promises');

  const p = new Promise((resolve, reject) => {
    resolve('first');
    resolve('second');        // ignored
    reject(new Error('x'));   // ignored
  });
  log('settles only once', await p);   // 'first'

  // .then returns a NEW promise → chain. What you RETURN goes to the next .then.
  await Promise.resolve(1)
    .then((x) => x + 1)                        // 2
    .then((x) => task(x * 10, 10))             // returning a promise → chain WAITS for it
    .then((x) => {
      log('chained value', x);                 // 20
      throw new Error('boom');                 // throw = rejected promise
    })
    .then(() => log('this is SKIPPED'))        // skipped until a catch
    .catch((e) => {
      log('caught', e.message);
      return 'recovered';                      // catch returns → chain is fulfilled again
    })
    .then((v) => log('after catch', v))
    .finally(() => log('finally runs always'));// no args, passes the value through

  // Promisify the callback version → flat chain instead of pyramid
  const getUserP = (id) => new Promise((res, rej) => getUser(id, (e, u) => (e ? rej(e) : res(u))));
  const getOrdersP = (u) => new Promise((res, rej) => getOrders(u, (e, o) => (e ? rej(e) : res(o))));
  const getDetailsP = (o) => new Promise((res, rej) => getDetails(o, (e, d) => (e ? rej(e) : res(d))));

  await getUserP(1)
    .then(getOrdersP)
    .then((orders) => getDetailsP(orders[0]))
    .then((d) => log('promise chain result', d))
    .catch((e) => log('one catch for all', e.message));
  // (Node has util.promisify(fn) built in for error-first callbacks)

  // Common mistake: forgetting to RETURN inside .then → next step doesn't wait
  await Promise.resolve()
    .then(() => { task('x', 10); })            // no return → undefined right away
    .then((v) => log('forgot return →', v));    // undefined

  // ===================================================================
  // 5. PROMISE COMBINATORS (run things in PARALLEL)
  // ===================================================================
  section('5. Promise.all / allSettled / race / any');

  let t0 = Date.now();
  const all = await Promise.all([task('a', 100), task('b', 50), task('c', 80)]);
  log('all', `${JSON.stringify(all)} in ~${Date.now() - t0} ms`); // order = INPUT order, time = slowest

  // all = fail-fast: ONE rejection rejects everything (others keep running, results lost)
  try {
    await Promise.all([task('a', 50), task('b', 20, true), task('c', 80)]);
  } catch (e) {
    log('all (one fails)', e.message);
  }

  // allSettled = wait for all, never rejects, tells you each result
  const settled = await Promise.allSettled([task('a', 20), task('b', 10, true)]);
  log('allSettled', settled.map((r) => (r.status === 'fulfilled' ? r.value : r.reason.message)));
  // [{status:'fulfilled', value:'a'}, {status:'rejected', reason: Error}]

  // race = first to SETTLE wins (success OR failure)
  log('race', await Promise.race([task('slow', 100), task('fast', 20)]));
  try {
    await Promise.race([task('slow', 100), task('fast-fail', 20, true)]);
  } catch (e) {
    log('race (first fails)', e.message);
  }

  // any = first to SUCCEED wins; rejects only if ALL fail (AggregateError)
  log('any', await Promise.any([task('x', 10, true), task('y', 30)]));
  try {
    await Promise.any([task('x', 10, true), task('y', 20, true)]);
  } catch (e) {
    log('any (all fail)', `${e.constructor.name}: ${e.errors.length} errors`);
  }

  //   all        → need ALL results, fail if any fails      (load page data)
  //   allSettled → want every result, success or not         (bulk upload report)
  //   race       → first one to finish                       (timeout)
  //   any        → first SUCCESS                             (fastest mirror/server)

  // ===================================================================
  // 6. ASYNC / AWAIT — promises with nicer syntax
  // ===================================================================
  section('6. async / await');

  // async function ALWAYS returns a promise
  async function five() { return 5; }
  log('async fn returns', five());               // Promise { 5 }
  log('await it', await five());                 // 5

  // await pauses only THIS function; the rest of the program keeps running.
  // await on a non-promise just wraps it: await 5 → 5

  // errors → try / catch (instead of .catch)
  async function load() {
    try {
      const user = await getUserP(0);            // rejects (no id)
      return user;
    } catch (e) {
      log('try/catch caught', e.message);
      return null;
    } finally {
      log('finally (cleanup, stop loader)');
    }
  }
  await load();

  // --- SEQUENTIAL vs PARALLEL (very common question) ---
  t0 = Date.now();
  const s1 = await task(1, 100);
  const s2 = await task(2, 100);                 // waits for s1 first
  log('sequential', `${s1},${s2} in ~${Date.now() - t0} ms`);   // ~200

  t0 = Date.now();
  const [p1, p2] = await Promise.all([task(1, 100), task(2, 100)]); // both start now
  log('parallel', `${p1},${p2} in ~${Date.now() - t0} ms`);     // ~100
  // use sequential only when step 2 NEEDS step 1's result

  // --- await inside loops ---
  const ids = [1, 2, 3];

  // ❌ forEach doesn't wait for async callbacks
  const doneIds = [];
  ids.forEach(async (id) => { await task(id, 10); doneIds.push(id); });
  log('forEach (not awaited)', JSON.stringify(doneIds));         // [] — nothing done yet
  await sleep(30);

  // ✅ one by one, in order
  t0 = Date.now();
  for (const id of ids) await task(id, 30);
  log('for...of (sequential)', `~${Date.now() - t0} ms`);         // ~90

  // ✅ all at once
  t0 = Date.now();
  await Promise.all(ids.map((id) => task(id, 30)));
  log('Promise.all + map', `~${Date.now() - t0} ms`);             // ~30

  // Top-level await works only in ES modules (.mjs / "type":"module"), not CommonJS.

  // A real fetch looks like this (fetch does NOT reject on 404/500!):
  //   const res = await fetch(url);
  //   if (!res.ok) throw new Error(`HTTP ${res.status}`);
  //   const data = await res.json();

  // ===================================================================
  // 7. USEFUL PATTERNS (asked as coding questions)
  // ===================================================================
  section('7. Patterns');

  // 7a. sleep / delay → see `sleep` at the top

  // 7b. timeout: reject if a promise takes too long
  const withTimeout = (promise, ms) =>
    Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`timeout after ${ms} ms`)), ms)),
    ]);
  try {
    await withTimeout(task('slow api', 200), 50);
  } catch (e) {
    log('withTimeout', e.message);
  }
  // (fetch has a real version: fetch(url, { signal: AbortSignal.timeout(5000) }))

  // 7c. retry with delay
  async function retry(fn, attempts = 3, delayMs = 20) {
    for (let i = 1; i <= attempts; i++) {
      try {
        return await fn();
      } catch (e) {
        log(`  attempt ${i} failed`, e.message);
        if (i === attempts) throw e;
        await sleep(delayMs * i);                // wait longer each time (backoff)
      }
    }
  }
  let calls = 0;
  const flaky = () => task('ok', 5, ++calls < 3); // fails twice, then works
  log('retry result', await retry(flaky));

  // 7d. run N tasks with at most `limit` at the same time (concurrency limit)
  async function runWithLimit(fns, limit) {
    const results = [];
    let next = 0;
    async function worker() {
      while (next < fns.length) {
        const i = next++;                        // safe: JS is single-threaded
        results[i] = await fns[i]();
      }
    }
    await Promise.all(Array.from({ length: limit }, worker));
    return results;
  }
  t0 = Date.now();
  const limited = await runWithLimit([1, 2, 3, 4].map((n) => () => task(n, 50)), 2);
  log('limit 2, 4 tasks of 50ms', `${JSON.stringify(limited)} in ~${Date.now() - t0} ms`); // ~100

  // ===================================================================
  // 8. POLYFILLS — Promise.all / allSettled / race
  // ===================================================================
  section('8. Polyfills');

  function myPromiseAll(items) {
    return new Promise((resolve, reject) => {
      const results = [];
      let remaining = items.length;
      if (remaining === 0) return resolve([]);
      items.forEach((item, i) => {
        Promise.resolve(item)                    // allows plain values too
          .then((value) => {
            results[i] = value;                  // keep INPUT order, not finish order
            if (--remaining === 0) resolve(results);
          })
          .catch(reject);                        // first error rejects (fail-fast)
      });
    });
  }

  function myAllSettled(items) {
    return myPromiseAll(
      items.map((item) =>
        Promise.resolve(item).then(
          (value) => ({ status: 'fulfilled', value }),
          (reason) => ({ status: 'rejected', reason }),
        ),
      ),
    );
  }

  function myRace(items) {
    return new Promise((resolve, reject) => {
      items.forEach((item) => Promise.resolve(item).then(resolve, reject)); // first settle wins
    });
  }

  log('myPromiseAll', await myPromiseAll([task('a', 30), 'plain', task('c', 10)]));
  log('myPromiseAll []', await myPromiseAll([]));
  try { await myPromiseAll([task('a', 30), task('b', 10, true)]); } catch (e) { log('myPromiseAll fails', e.message); }
  log('myAllSettled', (await myAllSettled([task('a', 10), task('b', 5, true)])).map((r) => r.status));
  log('myRace', await myRace([task('slow', 50), task('fast', 10)]));

  // ===================================================================
  // 9. QUICK THEORY ANSWERS
  // ===================================================================
  // • Is JS single-threaded? Yes, the JS code is. Timers/network/files are
  //   handled by the browser / Node (libuv) on other threads.
  // • Why do promises run before setTimeout(0)? Microtask queue is emptied
  //   before the next macrotask.
  // • async/await vs promises? Same thing underneath; await = .then, try/catch = .catch.
  // • What happens to an unhandled rejection? Browser: console warning.
  //   Node 15+: the process CRASHES. Always catch.
  // • Can a long sync loop block a timer? Yes — the timer can't run until the
  //   stack is empty (setTimeout's ms is a MINIMUM, not exact).
  // • Microtask starvation: a microtask that keeps adding microtasks blocks
  //   timers and rendering forever.

  // ===================================================================
  // 10. PRACTICE (answers at the bottom)
  // ===================================================================
  // P1. What's the output?
  //       console.log('a');
  //       setTimeout(() => console.log('b'));
  //       Promise.resolve().then(() => console.log('c')).then(() => console.log('d'));
  //       console.log('e');
  // P2. What's the output?
  //       async function x() { console.log(1); await y(); console.log(2); }
  //       async function y() { console.log(3); }
  //       x(); console.log(4);
  // P3. Write `promisify(fn)` for error-first callbacks.
  // P4. Fetch 3 users in parallel but don't fail if one fails; return only the successes.
  // P5. Write `sleep` without looking.

  section('10. Practice answers');
  await puzzle('P1 → a e c d b', () => {
    console.log('a');
    setTimeout(() => console.log('b'));
    Promise.resolve().then(() => console.log('c')).then(() => console.log('d'));
    console.log('e');
  });
  await puzzle('P2 → 1 3 4 2', () => {
    async function x() { console.log(1); await y(); console.log(2); }
    async function y() { console.log(3); }
    x();
    console.log(4);
  });

  const promisify = (fn) => (...args) =>
    new Promise((resolve, reject) => fn(...args, (err, result) => (err ? reject(err) : resolve(result))));
  log('P3 promisify', (await promisify(getUser)(7)).name);

  const results = await Promise.allSettled([task('u1', 10), task('u2', 10, true), task('u3', 10)]);
  log('P4 only successes', results.filter((r) => r.status === 'fulfilled').map((r) => r.value));
}

main().catch((e) => console.error('main failed:', e));
