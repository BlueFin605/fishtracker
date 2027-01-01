// The processes the local stack starts: waiting for them to answer, noticing when one is gone and stopping them.
// Kept apart from stack.mjs, with spawn and the process passed in, so that it can be tested without starting
// anything. It uses only Node itself, so the tests run without installing the e2e dependencies.
import { spawn as nodeSpawn } from 'node:child_process';

const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
const pause = () => new Promise((done) => setTimeout(done, 1000));

/**
 * Gives run, until and stop for one set of child processes. cleanUp runs once, on the first stop, after the
 * children are told to stop. From now until then, a signal stops everything and ends the process.
 */
export function supervise({ cleanUp = () => {}, spawn = nodeSpawn, proc = process, wait = pause }) {
  const children = [];
  let failure; // why a process we started is no longer there
  let stopped = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    for (const child of children) child.kill();
    try {
      cleanUp();
    } finally {
      // Last, so that a second Ctrl-C does not cut the clean-up short.
      for (const signal of SIGNALS) proc.off(signal, interrupted);
    }
  };
  const interrupted = () => {
    stop();
    proc.exit(130);
  };
  for (const signal of SIGNALS) proc.on(signal, interrupted);

  /** Starts a Node script. Its errors are shown. */
  const run = (what, args, cwd, env = {}) => {
    const child = spawn(proc.execPath, args, { cwd, env: { ...proc.env, ...env }, stdio: ['ignore', 'ignore', 'inherit'] });
    child.on('error', (error) => (failure ??= new Error(`${what} could not be run: ${error.message}`)));
    child.on('exit', (code, signal) => (failure ??= new Error(`${what} stopped (${signal ?? `exit code ${code}`})`)));
    children.push(child);
  };

  /** Waits until isReady gives true. It gives up at once when a child is gone. */
  const until = async (what, isReady, seconds = 120) => {
    for (let i = 0; i < seconds; i++) {
      if (failure) throw failure;
      if (await isReady().catch(() => false)) return;
      await wait();
    }
    throw new Error(`${what} did not start in ${seconds} seconds`);
  };

  return { run, until, stop };
}
