const path = require('node:path');

const SERVER = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(SERVER, '.env'), quiet: true });
const { createClerkClient } = require('@clerk/backend');

const BASE = process.env.E2E_BASE_URL || `http://localhost:${process.env.PORT || 9000}`;
const API = `${BASE}/api/v1`;
const ACCOUNTS = {
  admin: { email: 'movesync.e2e.admin+clerk_test@example.com' },
  driver: { email: 'movesync.e2e.driver+clerk_test@example.com' },
  commuter: { email: 'movesync.e2e.commuter+clerk_test@example.com' },
};

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
const results = [];
const sessions = {};

const pass = (step, detail = '') => {
  results.push(['PASS', step]);
  console.log(`PASS  ${step}${detail ? `  (${detail})` : ''}`);
};
const fail = (step, detail) => {
  results.push(['FAIL', step]);
  console.log(`FAIL  ${step}  -> ${detail}`);
};
const check = (step, ok, detail) => (ok ? pass(step, detail) : fail(step, detail));

async function token(role) {
  if (!sessions[role]) {
    const session = await clerk.sessions.createSession({ userId: ACCOUNTS[role].clerkId });
    sessions[role] = session.id;
  }
  return (await clerk.sessions.getToken(sessions[role])).jwt;
}

async function raw(role, method, pathname, body, { form } = {}) {
  const headers = { Authorization: `Bearer ${await token(role)}` };
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
  return fetch(`${API}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
}

async function call(role, method, pathname, body, options) {
  const response = await raw(role, method, pathname, body, options);
  const json = await response.json().catch(() => null);
  if (!json || !json.ok) {
    const error = new Error(`${method} ${pathname} -> ${response.status} ${json?.message ?? 'no body'}${json?.errors ? ` ${JSON.stringify(json.errors)}` : ''}`);
    error.status = response.status;
    error.errors = json?.errors ?? [];
    throw error;
  }
  return json.data;
}

async function expectError(role, method, pathname, body, options) {
  try {
    await call(role, method, pathname, body, options);
    return null;
  } catch (error) {
    return error;
  }
}

async function step(name, fn) {
  try {
    await fn();
  } catch (error) {
    fail(name, error.message);
  }
}

function boxPly({ length = 7, width = 2, height = 2.2, faces = true } = {}) {
  const x = width / 2;
  const z = length / 2;
  const vertices = [
    [-x, 0, -z], [x, 0, -z], [x, height, -z], [-x, height, -z],
    [-x, 0, z], [x, 0, z], [x, height, z], [-x, height, z],
  ];
  const triangles = [
    [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4],
    [3, 7, 6], [3, 6, 2], [1, 2, 6], [1, 6, 5], [0, 4, 7], [0, 7, 3],
  ];
  const header = [
    'ply',
    'format binary_little_endian 1.0',
    'comment MoveSync e2e test unit',
    `element vertex ${vertices.length}`,
    'property float x',
    'property float y',
    'property float z',
    'property uchar red',
    'property uchar green',
    'property uchar blue',
    ...(faces ? [`element face ${triangles.length}`, 'property list uchar int vertex_indices'] : []),
    'end_header',
    '',
  ].join('\n');
  const vertexBytes = Buffer.alloc(vertices.length * 15);
  vertices.forEach(([vx, vy, vz], i) => {
    const o = i * 15;
    vertexBytes.writeFloatLE(vx, o);
    vertexBytes.writeFloatLE(vy, o + 4);
    vertexBytes.writeFloatLE(vz, o + 8);
    vertexBytes.writeUInt8(250, o + 12);
    vertexBytes.writeUInt8(200, o + 13);
    vertexBytes.writeUInt8(vy > 0 ? 40 : 20, o + 14);
  });
  const faceBytes = Buffer.alloc(faces ? triangles.length * 13 : 0);
  if (faces) {
    triangles.forEach((t, i) => {
      const o = i * 13;
      faceBytes.writeUInt8(3, o);
      t.forEach((v, j) => faceBytes.writeInt32LE(v, o + 1 + j * 4));
    });
  }
  return Buffer.concat([Buffer.from(header, 'latin1'), vertexBytes, faceBytes]);
}

function form(buffer, name) {
  const body = new FormData();
  body.append('model', new Blob([buffer], { type: 'application/octet-stream' }), name);
  return body;
}

async function main() {
  for (const role of Object.keys(ACCOUNTS)) {
    const { data } = await clerk.users.getUserList({ emailAddress: [ACCOUNTS[role].email] });
    if (!data[0]) throw new Error(`Run pnpm e2e:flow first: missing Clerk test user ${ACCOUNTS[role].email}`);
    ACCOUNTS[role].clerkId = data[0].id;
  }
  pass('Test accounts from e2e:flow found');

  const mesh = boxPly();
  let vehicleId;
  let firstId;
  let secondId;

  await step('D14 Driver reads the 3D model state', async () => {
    const state = await call('driver', 'GET', '/drivers/me/vehicle/model');
    vehicleId = state.vehicleId;
    check('D14 Driver reads the 3D model state', Boolean(vehicleId), `vehicle ${vehicleId}, live ${state.active?.id ?? 'none'}`);
  });

  await step('D14 Point cloud .ply is rejected', async () => {
    const error = await expectError('driver', 'POST', '/drivers/me/vehicle/model', form(boxPly({ faces: false }), 'scan.ply'), { form: true });
    check('D14 Point cloud .ply is rejected', error?.status === 400 && /point cloud/.test(error.errors[0]?.message ?? ''), error?.errors[0]?.message ?? 'accepted');
  });

  await step('D14 Non-PLY and too-detailed files are rejected', async () => {
    const pdf = await expectError('driver', 'POST', '/drivers/me/vehicle/model', form(Buffer.from('%PDF-1.7 test'), 'scan.ply'), { form: true });
    const detailed = Buffer.from(
      'ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nelement face 60000\nproperty list uchar int vertex_indices\nend_header\n',
      'latin1',
    );
    const big = await expectError('driver', 'POST', '/drivers/me/vehicle/model', form(detailed, 'big.ply'), { form: true });
    check(
      'D14 Non-PLY and too-detailed files are rejected',
      pdf?.status === 400 && big?.status === 400 && /too detailed/.test(big.errors[0]?.message ?? ''),
      `${pdf?.errors[0]?.message} | ${big?.errors[0]?.message}`,
    );
  });

  await step('D14 Driver uploads a mesh, it waits for review', async () => {
    const state = await call('driver', 'POST', '/drivers/me/vehicle/model', form(mesh, 'e2e-unit.ply'), { form: true });
    firstId = state.submission?.id;
    check('D14 Driver uploads a mesh, it waits for review', state.submission?.status === 'pending_verification', `${state.submission?.fileName} ${state.submission?.sizeBytes} B`);
  });

  await step('D14 Admin sees the submission (state, list badge, count, bell)', async () => {
    const state = await call('admin', 'GET', `/vehicles/${vehicleId}/model`);
    const list = await call('admin', 'GET', '/vehicles?pageSize=50');
    const awaiting = await call('admin', 'GET', '/vehicle-models/awaiting-review');
    const bell = await call('admin', 'GET', '/notifications?limit=20');
    const flagged = list.items.find((v) => v.id === vehicleId)?.modelAwaitingReview;
    const notified = bell.items.some((n) => n.type === 'vehicle_model_submitted' && n.metadata?.vehicleId === vehicleId);
    check(
      'D14 Admin sees the submission (state, list badge, count, bell)',
      state.submission?.id === firstId && flagged === true && awaiting.count >= 1 && notified,
      `badge ${flagged}, waiting ${awaiting.count}, bell ${notified}`,
    );
  });

  await step('D14 Commuter cannot download a model that is not approved', async () => {
    const response = await raw('commuter', 'GET', `/vehicle-models/${firstId}/file`);
    check('D14 Commuter cannot download a model that is not approved', response.status === 403, `HTTP ${response.status}`);
  });

  await step('D14 Admin asks for a correction, driver sees reason + notification', async () => {
    await call('admin', 'PATCH', `/vehicles/${vehicleId}/model/${firstId}`, { status: 'correction_required', reason: 'Scan the roof too, it is missing' });
    const state = await call('driver', 'GET', '/drivers/me/vehicle/model');
    const bell = await call('driver', 'GET', '/notifications?limit=20');
    check(
      'D14 Admin asks for a correction, driver sees reason + notification',
      state.submission?.status === 'correction_required' &&
        state.submission?.statusReason === 'Scan the roof too, it is missing' &&
        bell.items.some((n) => n.type === 'vehicle_model_reviewed'),
      state.submission?.status,
    );
  });

  await step('D14 Re-upload replaces the old submission', async () => {
    const state = await call('driver', 'POST', '/drivers/me/vehicle/model', form(mesh, 'e2e-unit-v2.ply'), { form: true });
    secondId = state.submission?.id;
    const old = await raw('admin', 'GET', `/vehicle-models/${firstId}/file`);
    check('D14 Re-upload replaces the old submission', secondId && secondId !== firstId && old.status === 404, `old file HTTP ${old.status}`);
  });

  await step('D14 Admin approves: model goes live on the vehicle', async () => {
    const state = await call('admin', 'PATCH', `/vehicles/${vehicleId}/model/${secondId}`, { status: 'verified' });
    const vehicle = await call('admin', 'GET', `/vehicles/${vehicleId}`);
    const again = await expectError('admin', 'PATCH', `/vehicles/${vehicleId}/model/${secondId}`, { status: 'verified' });
    check(
      'D14 Admin approves: model goes live on the vehicle',
      state.active?.id === secondId && state.submission === null && vehicle.activeModelId === secondId && again?.status === 409,
      `active ${state.active?.id}, repeat review HTTP ${again?.status}`,
    );
  });

  await step('D14 Commuter downloads the live model bytes (cacheable)', async () => {
    const response = await raw('commuter', 'GET', `/vehicle-models/${secondId}/file`);
    const bytes = Buffer.from(await response.arrayBuffer());
    check(
      'D14 Commuter downloads the live model bytes (cacheable)',
      response.status === 200 && bytes.equals(mesh) && /immutable/.test(response.headers.get('cache-control') ?? ''),
      `${bytes.length} B, ${response.headers.get('cache-control')}`,
    );
  });

  await step('D14 Live fleet entries carry modelId', async () => {
    const fleet = await call('commuter', 'GET', '/tracking/fleet');
    const ours = fleet.find((v) => v.vehicleId === vehicleId);
    check(
      'D14 Live fleet entries carry modelId',
      fleet.every((v) => 'modelId' in v) && (!ours || ours.modelId === secondId),
      `${fleet.length} live vehicles${ours ? `, e2e vehicle modelId ${ours.modelId}` : ', e2e vehicle not on a trip'}`,
    );
  });

  await step('D14 Admin can download a registration document through the API', async () => {
    const application = (await call('driver', 'GET', '/drivers/me/application')).application;
    const list = await call('admin', 'GET', '/driver-applications?pageSize=50');
    const item = list.items.find((a) => a.reference === application.reference) ?? list.items[0];
    const detail = await call('admin', 'GET', `/driver-applications/${item.id}`);
    const document = detail.documents[0];
    const response = await raw('admin', 'GET', `/driver-applications/${item.id}/documents/${document.id}/file`);
    const bytes = Buffer.from(await response.arrayBuffer());
    check(
      'D14 Admin can download a registration document through the API',
      response.status === 200 && bytes.length === document.sizeBytes,
      `${document.type} ${bytes.length} B`,
    );
  });
}

main()
  .catch((error) => fail('Unexpected error', error.stack ?? error.message))
  .finally(async () => {
    for (const id of Object.values(sessions)) await clerk.sessions.revokeSession(id).catch(() => undefined);
    const failed = results.filter((r) => r[0] === 'FAIL').length;
    console.log(`\nRESULT: ${results.length - failed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
  });
