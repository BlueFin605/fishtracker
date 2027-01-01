// The local stack for the screenshots: DynamoDB in LocalStack, the API and the site. The ports are fixed, because
// the API's local DynamoDB address and the site's local API address are. Nothing here reaches AWS: the API gets
// made-up credentials and an endpoint on this machine.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const container = 'fishtracker-e2e-localstack';
const DYNAMO = 'http://127.0.0.1:8000';
export const API = 'http://localhost:3000/api';
export const SITE = 'http://localhost:4201';

const localEnv = {
  AWS_ACCESS_KEY_ID: 'local',
  AWS_SECRET_ACCESS_KEY: 'local',
  AWS_SESSION_TOKEN: '',
  AWS_REGION: 'eu-central-1',
  AWS_ENDPOINT_URL: DYNAMO,
  SHARE_THUMBNAILS_BUCKET: 'local',
  SHARE_SENDER: 'local@example.com',
  SHARE_TEMPLATE_NAME: 'local',
};

async function until(what, isReady, check, seconds = 120) {
  for (let i = 0; i < seconds; i++) {
    check();
    if (await isReady().catch(() => false)) return;
    await new Promise((done) => setTimeout(done, 1000));
  }
  throw new Error(`${what} did not start in ${seconds} seconds`);
}
const answers = (url) => async () => (await fetch(url)).ok;

/** Fails when a port is taken, so the pictures never come from a stack that was already running. */
async function checkFree(port) {
  await new Promise((done, fail) => {
    const probe = createServer();
    probe.once('error', () => fail(new Error(`Port ${port} is in use. Stop what is using it first.`)));
    probe.listen(port, () => probe.close(done));
  });
}

/** Starts everything and gives a function that stops it. Ctrl-C stops it too, during the start and after. */
export async function startStack() {
  const api = join(repo, 'FishTrackerLambdaNode');
  const site = join(repo, 'angular');
  for (const folder of [api, site]) {
    if (!existsSync(join(folder, 'node_modules'))) throw new Error(`Run npm ci in ${folder} first`);
  }
  for (const port of [8000, 3000, 4201]) await checkFree(port);

  const children = [];
  let failure; // why a process we started is no longer there
  let stopped = false;
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
  const interrupted = () => {
    stop();
    process.exit(130);
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    for (const child of children) child.kill();
    try {
      execFileSync('docker', ['rm', '-f', container], { stdio: 'ignore' });
    } catch {
      console.warn(`The container ${container} could not be removed`);
    }
    // Last, so that a second Ctrl-C does not cut the clean-up short.
    for (const signal of signals) process.off(signal, interrupted);
  };
  const run = (what, args, cwd, env = {}) => {
    const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'inherit'] });
    child.on('error', (error) => (failure ??= new Error(`${what} could not be run: ${error.message}`)));
    child.on('exit', (code, signal) => (failure ??= new Error(`${what} stopped (${signal ?? `exit code ${code}`})`)));
    children.push(child);
  };
  const started = (what, url) =>
    until(what, answers(url), () => {
      if (failure) throw failure;
    });

  // Registered before anything starts. A signal that arrives during a blocking step below is handled after it.
  for (const signal of signals) process.on(signal, interrupted);
  try {
    console.log('Starting the local stack');
    execFileSync('docker', ['run', '-d', '--name', container, '-p', '127.0.0.1:8000:4566', '-e', 'SERVICES=dynamodb', 'localstack/localstack:3'], { stdio: ['ignore', 'ignore', 'inherit'] });
    await started('LocalStack', `${DYNAMO}/_localstack/health`);
    // Sent on stdin without carriage returns: a Windows checkout has them and bash refuses the script.
    const tables = readFileSync(join(repo, 'aspire/localstack/init-dynamodb.sh'), 'utf8').replaceAll('\r', '');
    execFileSync('docker', ['exec', '-i', container, 'bash'], { input: tables, stdio: ['pipe', 'ignore', 'inherit'] });

    // The bundle, because ts-node (npm start) does not run with the TypeScript version in use.
    execFileSync('npm run build', { cwd: api, shell: true, stdio: ['ignore', 'inherit', 'inherit'] });
    run('The API', ['bundle/index.js'], api, localEnv);
    await started('The API', `${API}/settings`);
    run('The site', ['node_modules/@angular/cli/bin/ng.js', 'serve', '--configuration', 'local', '--port', '4201'], site, { NG_CLI_ANALYTICS: 'false' });
    await started('The site', SITE);
    return stop;
  } catch (error) {
    stop();
    throw error;
  }
}
