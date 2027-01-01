import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { supervise } from './processes.mjs';

const never = async () => false;
const noWait = async () => {};

/** A supervisor whose children, process and clean-up are stand-ins that record what happens to them. */
function fixture() {
  const calls = [];
  const children = [];
  const proc = Object.assign(new EventEmitter(), {
    execPath: 'node',
    env: { PATH: 'somewhere' },
    exit: (code) => calls.push(`exit ${code}`),
  });
  const spawn = (command, args, options) => {
    const child = Object.assign(new EventEmitter(), { command, args, options });
    child.kill = () => calls.push(`kill ${args[0]}`);
    children.push(child);
    return child;
  };
  const supervisor = supervise({ cleanUp: () => calls.push('clean up'), spawn, proc, wait: noWait });
  return { ...supervisor, calls, children, proc };
}

const listeners = (proc) => ['SIGINT', 'SIGTERM', 'SIGHUP'].map((signal) => proc.listenerCount(signal));

test('runs a script with this Node, in the folder and with the variables given', () => {
  const { run, children } = fixture();
  run('The API', ['api.js'], 'folder', { KEY: 'local' });
  const [child] = children;
  assert.equal(child.command, 'node');
  assert.deepEqual(child.args, ['api.js']);
  assert.equal(child.options.cwd, 'folder');
  assert.deepEqual(child.options.env, { PATH: 'somewhere', KEY: 'local' });
  assert.deepEqual(child.options.stdio, ['ignore', 'ignore', 'inherit']);
});

test('stops waiting when what is awaited is ready', async () => {
  const { until } = fixture();
  let tries = 0;
  await until('The site', async () => {
    if (++tries === 1) throw new Error('nothing listens yet');
    return tries === 3;
  });
  assert.equal(tries, 3);
});

test('gives up after the time allowed', async () => {
  const { until } = fixture();
  await assert.rejects(until('The site', never, 2), /The site did not start in 2 seconds/);
});

test('fails the wait when a child exits', async () => {
  const { run, until, children } = fixture();
  run('The API', ['api.js']);
  const waiting = until('The API', async () => {
    children[0].emit('exit', 1, null);
    return false;
  });
  await assert.rejects(waiting, /The API stopped \(exit code 1\)/);
});

test('names the signal that ended a child', async () => {
  const { run, until, children } = fixture();
  run('The site', ['ng.js']);
  children[0].emit('exit', null, 'SIGKILL');
  await assert.rejects(until('The site', never), /The site stopped \(SIGKILL\)/);
});

test('fails the wait when a child cannot be run, and keeps that first reason', async () => {
  const { run, until, children } = fixture();
  run('The API', ['api.js']);
  children[0].emit('error', new Error('spawn ENOENT'));
  children[0].emit('exit', -2, null);
  await assert.rejects(until('The API', never), /The API could not be run: spawn ENOENT/);
});

test('stops the children, cleans up and lets go of the signals only once', () => {
  const { run, stop, calls, proc } = fixture();
  run('The API', ['api.js']);
  run('The site', ['ng.js']);
  assert.deepEqual(listeners(proc), [1, 1, 1]);
  stop();
  stop();
  assert.deepEqual(calls, ['kill api.js', 'kill ng.js', 'clean up']);
  assert.deepEqual(listeners(proc), [0, 0, 0]);
});

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  test(`${signal} stops everything and ends the process`, () => {
    const { run, stop, calls, proc } = fixture();
    run('The API', ['api.js']);
    proc.emit(signal);
    stop();
    assert.deepEqual(calls, ['kill api.js', 'clean up', 'exit 130']);
    assert.deepEqual(listeners(proc), [0, 0, 0]);
  });
}

test('keeps listening for signals while it cleans up', () => {
  const proc = new EventEmitter();
  let during;
  supervise({ cleanUp: () => (during = listeners(proc)), proc }).stop();
  assert.deepEqual(during, [1, 1, 1]);
});
