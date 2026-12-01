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
const PLATE = 'EEE 2026';
const CEBU = { lat: 10.3237, lng: 123.9525 };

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

async function call(role, method, pathname, body, { form } = {}) {
  const headers = { Authorization: `Bearer ${await token(role)}`, Accept: 'application/json' };
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  const json = await response.json().catch(() => null);
  if (!json || !json.ok) {
    const error = new Error(`${method} ${pathname} -> ${response.status} ${json?.message ?? 'no body'}${json?.errors ? ` ${JSON.stringify(json.errors)}` : ''}`);
    error.status = response.status;
    throw error;
  }
  return json.data;
}

async function step(name, fn) {
  try {
    await fn();
  } catch (error) {
    fail(name, error.message);
  }
}

const jpeg = () =>
  new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9])], { type: 'image/jpeg' });

async function main() {
  for (const role of Object.keys(ACCOUNTS)) {
    const { data } = await clerk.users.getUserList({ emailAddress: [ACCOUNTS[role].email] });
    if (!data[0]) throw new Error(`Run pnpm e2e:flow first: missing Clerk test user ${ACCOUNTS[role].email}`);
    ACCOUNTS[role].clerkId = data[0].id;
  }
  pass('Test accounts from e2e:flow found');

  await step('C4 Profile update (PATCH /users/me) and restore', async () => {
    const before = await call('commuter', 'GET', '/users/me');
    const changed = await call('commuter', 'PATCH', '/users/me', { fullName: 'E2E Commuter Renamed' });
    const restored = await call('commuter', 'PATCH', '/users/me', { fullName: before.fullName });
    check('C4 Profile update (PATCH /users/me) and restore', changed.fullName === 'E2E Commuter Renamed' && restored.fullName === before.fullName);
  });

  await step('C4 Avatar preset, photo upload to storage, remove', async () => {
    const preset = await call('commuter', 'PATCH', '/users/me/avatar', { presetId: 'preset-1' });
    const form = new FormData();
    form.append('avatar', jpeg(), 'avatar.jpg');
    const photo = await call('commuter', 'POST', '/users/me/avatar', form, { form: true });
    const fetched = photo.avatar?.kind === 'photo' ? await fetch(photo.avatar.url) : null;
    const removed = await call('commuter', 'DELETE', '/users/me/avatar');
    check(
      'C4 Avatar preset, photo upload to storage, remove',
      preset.avatar?.kind === 'preset' && photo.avatar?.kind === 'photo' && fetched?.ok && removed.avatar === null,
      `preset ${preset.avatar?.kind}, photo ${photo.avatar?.kind}, signed URL ${fetched?.status}, removed ${removed.avatar}`,
    );
  });

  await step('C13 Nearby stops', async () => {
    const stops = await call('commuter', 'GET', `/routes/stops/nearby?lat=${CEBU.lat}&lng=${CEBU.lng}&radius=3000`);
    check('C13 Nearby stops', Array.isArray(stops) && stops.length > 0, `${stops.length} stops, nearest ${stops[0]?.name} ${Math.round(stops[0]?.distanceMeters ?? 0)} m`);
  });

  await step('C14 Saved places create / list / update / delete', async () => {
    const created = await call('commuter', 'POST', '/saved-places', { label: 'E2E Home', kind: 'home', name: 'Pajo', area: 'Lapu-Lapu City', lat: 10.3156, lng: 123.9598 });
    const listed = await call('commuter', 'GET', '/saved-places');
    const updated = await call('commuter', 'PUT', `/saved-places/${created.id}`, { label: 'E2E Work', kind: 'work', name: 'Pajo', area: 'Lapu-Lapu City', lat: 10.3156, lng: 123.9598 });
    await call('commuter', 'DELETE', `/saved-places/${created.id}`);
    const after = await call('commuter', 'GET', '/saved-places');
    check(
      'C14 Saved places create / list / update / delete',
      listed.some((p) => p.id === created.id) && updated.kind === 'work' && !after.some((p) => p.id === created.id),
    );
  });

  await step('C15 Notifications list for commuter and driver', async () => {
    const commuter = await call('commuter', 'GET', '/notifications?limit=20');
    const driver = await call('driver', 'GET', '/notifications?limit=20');
    check('C15 Notifications list for commuter and driver', Array.isArray(commuter.items) && Array.isArray(driver.items), `commuter ${commuter.items.length}, driver ${driver.items.length}`);
  });

  await step('D11 Driver documents, assignment, subscription, trip history', async () => {
    const application = (await call('driver', 'GET', '/drivers/me/application')).application;
    const assignment = await call('driver', 'GET', '/drivers/me/assignment');
    const subscription = await call('driver', 'GET', '/drivers/me/subscription');
    const trips = await call('driver', 'GET', '/trips/mine');
    check(
      'D11 Driver documents, assignment, subscription, trip history',
      application?.documents.length >= 8 && assignment.vehicle?.plateNumber === PLATE && subscription.subscription !== null && trips.items.length >= 1,
      `${application?.documents.length} documents, route ${assignment.route?.code}, plan ${subscription.subscription?.plan.name}, ${trips.items.length} trips`,
    );
  });

  let driverId;
  await step('A4 Drivers list + detail', async () => {
    const list = await call('admin', 'GET', '/drivers?search=E2E');
    const driver = list.items.find((d) => d.vehicle?.plateNumber === PLATE);
    driverId = driver?.id;
    const detail = driverId ? await call('admin', 'GET', `/drivers/${driverId}`) : null;
    check('A4 Drivers list + detail', !!detail && detail.totalTrips >= 1 && detail.subscription !== null, `${list.total} found, ${detail?.totalTrips} trips`);
  });

  await step('A4 Suspend blocks the driver, reactivate restores access', async () => {
    if (!driverId) throw new Error('driver not found');
    const suspended = await call('admin', 'PATCH', `/drivers/${driverId}/status`, { status: 'suspended', reason: 'E2E suspension test' });
    delete sessions.driver;
    let blocked = false;
    try {
      await call('driver', 'GET', '/drivers/me/assignment');
    } catch (error) {
      blocked = error.status === 403;
    }
    const active = await call('admin', 'PATCH', `/drivers/${driverId}/status`, { status: 'active' });
    delete sessions.driver;
    const again = await call('driver', 'GET', '/drivers/me/assignment');
    check('A4 Suspend blocks the driver, reactivate restores access', suspended.status === 'suspended' && blocked && active.status === 'active' && !!again.vehicle, `blocked while suspended: ${blocked}`);
  });

  await step('A6 Route create (kept inactive) + stops + path', async () => {
    const existing = (await call('admin', 'GET', '/admin/routes?search=E2E Test Route')).find((r) => r.code === 'E2E');
    let route = existing ?? (await call('admin', 'POST', '/admin/routes', { code: 'E2E', name: 'E2E Test Route', vehicleType: 'jeepney', origin: 'Pajo', destination: 'Mandaue Bridge' }));
    route = await call('admin', 'PATCH', `/admin/routes/${route.id}`, { status: 'inactive' });
    route = await call('admin', 'PUT', `/admin/routes/${route.id}/stops`, {
      stops: [
        { name: 'E2E Stop A', lat: 10.31559, lng: 123.95985 },
        { name: 'E2E Stop B', lat: 10.3238, lng: 123.95353 },
      ],
    });
    route = await call('admin', 'PUT', `/admin/routes/${route.id}/path`, {
      points: [
        { lat: 10.31559, lng: 123.95985 },
        { lat: 10.3196, lng: 123.9566 },
        { lat: 10.3238, lng: 123.95353 },
      ],
    });
    const last = route.stops[route.stops.length - 1];
    check(
      'A6 Route create (kept inactive) + stops + path',
      route.status === 'inactive' && route.distanceMeters > 500 && route.path.length === 3 && last.distanceAlongMeters > 500,
      `${Math.round(route.distanceMeters)} m, last stop at ${Math.round(last.distanceAlongMeters)} m`,
    );
    const network = await call('commuter', 'GET', '/routes/network');
    check('A6 Inactive route is hidden from commuters', !network.some((line) => line.id === route.id));
  });

  await step('A9 Live fleet (admin) + A11 dashboard overview', async () => {
    const fleet = await call('admin', 'GET', '/tracking/fleet');
    const overview = await call('admin', 'GET', '/analytics/overview');
    check('A9 Live fleet (admin) + A11 dashboard overview', Array.isArray(fleet) && overview.totalDrivers >= 1 && overview.totalVehicles >= 1, `fleet ${fleet.length}, drivers ${overview.totalDrivers}, vehicles ${overview.totalVehicles}, routes ${overview.activeRoutes}, without plan ${overview.driversWithoutSubscription}`);
  });

  await step('AW9 Trip history (admin) + analytics range', async () => {
    const trips = await call('admin', 'GET', `/admin/trips?search=${encodeURIComponent(PLATE)}`);
    const analytics = await call('admin', 'GET', '/analytics/trips');
    check('AW9 Trip history (admin) + analytics range', trips.total >= 1 && analytics.totalTrips.value >= 1, `${trips.total} trips, ${analytics.from}..${analytics.to}`);
  });

  await step('AW5/AW6 Plans edit + subscription renew + change plan', async () => {
    const plans = await call('admin', 'GET', '/subscription-plans?includeArchived=true');
    const plan = plans.find((p) => p.name === 'E2E Plan');
    let planB = plans.find((p) => p.name === 'E2E Plan B');
    if (!planB) planB = await call('admin', 'POST', '/subscription-plans', { name: 'E2E Plan B', priceCentavos: 0, periodMonths: 1, vehicleLimit: 1, features: ['E2E'] });
    const edited = await call('admin', 'PATCH', `/subscription-plans/${plan.id}`, { features: ['End-to-end test', 'Edited'] });
    const subs = await call('admin', 'GET', `/driver-subscriptions?search=${encodeURIComponent(PLATE)}`);
    const subscription = subs.items.find((s) => s.status === 'active');
    const renewed = await call('admin', 'POST', `/driver-subscriptions/${subscription.id}/renew`);
    const changed = await call('admin', 'PATCH', `/driver-subscriptions/${subscription.id}/plan`, { planId: planB.id });
    const back = await call('admin', 'PATCH', `/driver-subscriptions/${subscription.id}/plan`, { planId: plan.id });
    check(
      'AW5/AW6 Plans edit + subscription renew + change plan',
      edited.features.includes('Edited') && new Date(renewed.endsAt) > new Date(subscription.endsAt) && changed.plan.id === planB.id && back.plan.id === plan.id,
      `ends ${subscription.endsAt.slice(0, 10)} -> ${renewed.endsAt.slice(0, 10)}`,
    );
  });

  await step('AW11 Admin profile rename + restore, fares read/write round trip', async () => {
    const me = await call('admin', 'GET', '/admins/me');
    const renamed = await call('admin', 'PATCH', '/admins/me', { fullName: `${me.fullName} X` });
    const restored = await call('admin', 'PATCH', '/admins/me', { fullName: me.fullName });
    const types = await call('admin', 'GET', '/vehicle-types');
    const jeepney = types.find((t) => t.vehicleType === 'jeepney');
    const saved = await call('admin', 'PUT', '/vehicle-types/jeepney', {
      maxCapacity: jeepney.maxCapacity,
      baseFareCentavos: jeepney.baseFareCentavos,
      baseKm: jeepney.baseKm,
      perKmCentavos: jeepney.perKmCentavos,
    });
    const fares = await call('commuter', 'GET', '/fares');
    check(
      'AW11 Admin profile rename + restore, fares read/write round trip',
      renamed.fullName.endsWith(' X') && restored.fullName === me.fullName && saved.baseFareCentavos === jeepney.baseFareCentavos && fares.fares.some((f) => f.vehicleType === 'jeepney' && f.baseFareCentavos === jeepney.baseFareCentavos),
      `jeepney ₱${jeepney.baseFareCentavos / 100} first ${jeepney.baseKm} km + ₱${jeepney.perKmCentavos / 100}/km`,
    );
  });

  await step('AW4 Vehicle requests list (applications)', async () => {
    const list = await call('admin', 'GET', '/driver-applications?search=EEE&pageSize=10');
    check('AW4 Vehicle requests list (applications)', list.items.some((item) => item.plateNumber === PLATE));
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
