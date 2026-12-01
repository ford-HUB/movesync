const path = require('node:path');

const SERVER = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(SERVER, '.env') });
const { createClerkClient } = require('@clerk/backend');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require(path.join(SERVER, 'dist/infrastructures/prisma/generated/client.js'));
const { io } = require(path.resolve(SERVER, '../site/node_modules/socket.io-client'));

const BASE = process.env.E2E_BASE_URL || `http://localhost:${process.env.PORT || 9000}`;
const API = `${BASE}/api/v1`;
const PASSWORD = 'E2e-Movesync-2026!';
const ACCOUNTS = {
  admin: { email: 'movesync.e2e.admin+clerk_test@example.com', name: 'E2E Administrator' },
  driver: { email: 'movesync.e2e.driver+clerk_test@example.com', name: 'E2E Driver', phone: '+639170000901' },
  commuter: { email: 'movesync.e2e.commuter+clerk_test@example.com', name: 'E2E Commuter', phone: '+639170000902' },
};
const PLATE = 'EEE 2026';

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const results = [];
const sessions = {};

const pass = (step, detail = '') => {
  results.push(['PASS', step, detail]);
  console.log(`PASS  ${step}${detail ? `  (${detail})` : ''}`);
};
const fail = (step, detail) => {
  results.push(['FAIL', step, detail]);
  console.log(`FAIL  ${step}  -> ${detail}`);
};
const check = (step, ok, detail) => (ok ? pass(step, detail) : fail(step, detail));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureClerkUser(role, account) {
  const { data } = await clerk.users.getUserList({ emailAddress: [account.email] });
  if (data[0]) return data[0];
  const [firstName, ...rest] = account.name.split(' ');
  return clerk.users.createUser({
    emailAddress: [account.email],
    username: `movesync_e2e_${role}`,
    password: PASSWORD,
    firstName,
    lastName: rest.join(' '),
    skipPasswordChecks: true,
  });
}

async function token(role) {
  if (!sessions[role]) {
    const session = await clerk.sessions.createSession({ userId: ACCOUNTS[role].clerkId });
    sessions[role] = session.id;
  }
  return (await clerk.sessions.getToken(sessions[role])).jwt;
}

async function call(role, method, path, body, { form } = {}) {
  const headers = { Authorization: `Bearer ${await token(role)}`, Accept: 'application/json' };
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  const json = await response.json().catch(() => null);
  if (!json || !json.ok) {
    const errors = json?.errors ? ` ${JSON.stringify(json.errors)}` : '';
    const error = new Error(`${method} ${path} -> ${response.status} ${json?.message ?? 'no body'}${errors}`);
    error.status = response.status;
    throw error;
  }
  return json.data;
}

const toRad = (d) => (d * Math.PI) / 180;
function meters(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
function densify(path, stepMeters) {
  const out = [path[0]];
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    const d = meters(a, b);
    const n = Math.max(1, Math.floor(d / stepMeters));
    for (let k = 1; k <= n; k += 1) out.push({ lat: a.lat + ((b.lat - a.lat) * k) / n, lng: a.lng + ((b.lng - a.lng) * k) / n });
  }
  const cum = [0];
  for (let i = 1; i < out.length; i += 1) cum.push(cum[i - 1] + meters(out[i - 1], out[i]));
  return { points: out, cum };
}

const jpeg = () => new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9])], { type: 'image/jpeg' });
const pdf = () => new Blob([Buffer.from('%PDF-1.4\n%E2E\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF')], { type: 'application/pdf' });

function connect(role, label) {
  return new Promise(async (resolve) => {
    const socket = io(`${BASE}/tracking`, { transports: ['websocket'], auth: { token: await token(role) }, reconnection: false });
    const timer = setTimeout(() => resolve({ socket, ok: false }), 8000);
    socket.on('connect', () => {
      clearTimeout(timer);
      resolve({ socket, ok: true });
    });
    socket.on('connect_error', (error) => {
      clearTimeout(timer);
      console.log(`${label} socket error: ${error.message}`);
      resolve({ socket, ok: false });
    });
  });
}

async function main() {
  for (const role of Object.keys(ACCOUNTS)) {
    const user = await ensureClerkUser(role, ACCOUNTS[role]);
    ACCOUNTS[role].clerkId = user.id;
  }
  pass('Clerk test accounts ready', Object.keys(ACCOUNTS).join(', '));

  await prisma.user.upsert({
    where: { clerkUserId: ACCOUNTS.admin.clerkId },
    create: { clerkUserId: ACCOUNTS.admin.clerkId, role: 'admin', fullName: ACCOUNTS.admin.name, email: ACCOUNTS.admin.email },
    update: { role: 'admin', status: 'active' },
  });
  const admin = await call('admin', 'GET', '/admins/me');
  check('Admin signs in (GET /admins/me)', admin.fullName === ACCOUNTS.admin.name, admin.email);

  const health = await fetch(`${API}/health`).then((r) => r.json());
  check('Server health', health.ok === true);

  let driverUser;
  try {
    driverUser = await call('driver', 'GET', '/users/me');
  } catch {
    driverUser = await call('driver', 'POST', '/users/drivers', { fullName: ACCOUNTS.driver.name, birthDate: '1990-02-09', phone: ACCOUNTS.driver.phone });
  }
  check('Driver account registered (POST /users/drivers)', driverUser.role === 'driver', driverUser.id);

  let mine = (await call('driver', 'GET', '/drivers/me/application')).application;
  if (!mine) {
    const form = new FormData();
    const fields = {
      address: 'Lapu-Lapu City, Cebu',
      licenseNumber: 'E01-26-000901',
      licenseType: 'professional',
      licenseExpiry: '2029-12-31',
      vehicleType: 'jeepney',
      plateNumber: PLATE,
      vehicleMake: 'Sarao',
      vehicleModel: 'Traditional',
      vehicleColor: 'Yellow',
      passengerCapacity: '20',
      experienceYears: '7',
      remarks: 'Created by the MoveSync end-to-end test',
    };
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    for (const type of ['drivers_license_front', 'drivers_license_back', 'or_cr', 'ltfrb_franchise', 'vehicle_photo', 'profile_photo']) {
      form.append(type, jpeg(), `${type}.jpg`);
    }
    for (const type of ['nbi_clearance', 'insurance']) form.append(type, pdf(), `${type}.pdf`);
    mine = (await call('driver', 'POST', '/drivers/me/application', form, { form: true })).application;
    pass('Driver submits application with 8 documents incl. vehicle photo', `#${mine.reference}`);
  } else {
    pass('Driver application already exists (rerun)', `${mine.reference} ${mine.status}`);
  }

  if (mine.status !== 'approved') {
    let detail = await call('admin', 'GET', `/driver-applications/${mine.id}`);
    for (const document of detail.documents.filter((d) => d.status !== 'verified')) {
      detail = await call('admin', 'PATCH', `/driver-applications/${mine.id}/documents/${document.id}`, { status: 'verified' });
    }
    for (const item of detail.checklist.filter((c) => c.source === 'manual' && !c.passed)) {
      detail = await call('admin', 'PUT', `/driver-applications/${mine.id}/checklist/${item.key}`, { checked: true });
    }
    check('Admin verifies documents + checklist', detail.documents.every((d) => d.status === 'verified'), `${detail.documents.length} documents`);
    detail = await call('admin', 'POST', `/driver-applications/${mine.id}/approve`, { note: 'E2E approval' });
    check('Admin approves the application', detail.status === 'approved');
  } else {
    pass('Application already approved (rerun)');
  }

  const driverNotifications = await call('driver', 'GET', '/notifications?limit=20');
  check('Driver got the approval notification', driverNotifications.items.some((n) => n.type === 'application_approved'));

  const vehicles = await call('admin', 'GET', `/vehicles?search=${encodeURIComponent(PLATE)}`);
  const vehicle = vehicles.items[0];
  check('Approval created the vehicle', !!vehicle && vehicle.plateNumber === PLATE, vehicle?.id);

  const routes = await call('admin', 'GET', '/admin/routes?status=active');
  let route = null;
  for (const candidate of routes.filter((r) => ['jeepney', 'modern_jeepney'].includes(r.vehicleType) && r.stopCount >= 2 && r.distanceMeters > 1500)) {
    route = await call('admin', 'GET', `/admin/routes/${candidate.id}`);
    if (route.path.length >= 2) break;
  }
  if (!route) {
    fail('Find an active jeepney route with a path', 'none found - run pnpm seed:routes');
    return;
  }
  pass('Active jeepney route available', `${route.code} ${route.name}, ${Math.round(route.distanceMeters)} m, ${route.stops.length} stops`);

  const capacity = await call('admin', 'PUT', `/vehicles/${vehicle.id}/capacity`, { capacity: 20 });
  check('Admin verifies capacity', capacity.capacityVerified === true && capacity.capacity === 20);
  const assigned = await call('admin', 'PUT', `/vehicles/${vehicle.id}/route`, { routeId: route.id });
  check('Admin assigns the route', assigned.route?.id === route.id);

  const stale = await call('driver', 'GET', '/trips/active');
  if (stale) {
    await call('driver', 'POST', `/trips/${stale.id}/end`, {});
    pass('Ended a trip left open by an earlier run');
  }

  try {
    const plans = await call('admin', 'GET', '/subscription-plans?includeArchived=true');
    let plan = plans.find((p) => p.name === 'E2E Plan');
    if (!plan) {
      plan = await call('admin', 'POST', '/subscription-plans', { name: 'E2E Plan', priceCentavos: 0, periodMonths: 1, vehicleLimit: 1, features: ['End-to-end test'] });
    }
    const mySubscription = await call('driver', 'GET', '/drivers/me/subscription');
    if (!mySubscription.canStartTrips) {
      try {
        await call('driver', 'POST', '/trips');
        fail('Start Trip is blocked without a subscription', 'trip started');
      } catch (error) {
        check('Start Trip is blocked without a subscription', error.status === 403, error.message);
      }
      await call('admin', 'POST', '/driver-subscriptions', { driverId: driverUser.id, planId: plan.id });
    }
    const after = await call('driver', 'GET', '/drivers/me/subscription');
    check('Driver has an active subscription', after.canStartTrips === true, after.subscription?.plan.name);
  } catch (error) {
    fail('Subscription setup', error.message);
  }

  const assignment = await call('driver', 'GET', '/drivers/me/assignment');
  check('Driver sees vehicle + assigned route', assignment.vehicle?.id === vehicle.id && assignment.route?.id === route.id);

  let commuter;
  try {
    commuter = await call('commuter', 'GET', '/users/me');
  } catch {
    commuter = await call('commuter', 'POST', '/users/commuters', { fullName: ACCOUNTS.commuter.name, birthDate: '1998-05-14', gender: 'female', phone: ACCOUNTS.commuter.phone });
  }
  check('Commuter account registered', commuter.role === 'commuter');

  const fares = await call('commuter', 'GET', '/fares');
  check('Fares table served (GET /fares)', fares.fares.length >= 4 && fares.discountPercent === 20);
  const network = await call('commuter', 'GET', '/routes/network');
  check('Route network served (GET /routes/network)', network.some((line) => line.id === route.id));

  const trip = await call('driver', 'POST', '/trips');
  check('Driver starts the trip', trip.status === 'active', `trip #${trip.number}`);

  const commuterSocket = await connect('commuter', 'commuter');
  const driverSocket = await connect('driver', 'driver');
  check('Sockets connect with Clerk tokens', commuterSocket.ok && driverSocket.ok);
  const events = { location: 0, notification: [], deviation: 0, status: 0, eta: 0 };
  commuterSocket.socket.emit('fleet:subscribe');
  commuterSocket.socket.on('vehicle:location-updated', () => (events.location += 1));
  commuterSocket.socket.on('trip:eta-updated', () => (events.eta += 1));
  commuterSocket.socket.on('notification:created', (payload) => events.notification.push(payload));
  commuterSocket.socket.on('trip:route-deviation', () => (events.deviation += 1));
  commuterSocket.socket.on('tracking:status-changed', () => (events.status += 1));
  await sleep(500);

  const { points, cum } = densify(route.path, 40);
  const stop = route.stops[route.stops.length - 1];
  const stopAlong = stop.distanceAlongMeters;
  const followed = await call('commuter', 'PUT', '/tracking/follow', { vehicleId: vehicle.id, lat: stop.lat, lng: stop.lng });
  check('Commuter sets the vehicle as My Ride', followed.vehicleId === vehicle.id);

  const sendUntil = Math.max(200, stopAlong - 500);
  const route_points = points.filter((_, i) => cum[i] <= sendUntil);
  const STEP_MS = 4000;
  const start = Date.now() - route_points.length * STEP_MS;
  let accepted = 0;
  let rejected = [];
  for (let i = 0; i < route_points.length; i += 1) {
    const p = route_points[i];
    const ack = await driverSocket.socket.timeout(8000).emitWithAck('location:update', {
      tripId: trip.id,
      lat: p.lat,
      lng: p.lng,
      accuracy: 8,
      speed: 10,
      heading: 90,
      recordedAt: new Date(start + i * STEP_MS).toISOString(),
    });
    accepted += ack.accepted;
    rejected = rejected.concat(ack.rejections);
  }
  check('GPS pings accepted over the socket', accepted === route_points.length, `${accepted}/${route_points.length} accepted${rejected.length ? `, rejected: ${JSON.stringify(rejected.slice(0, 2))}` : ''}`);
  await sleep(1500);
  check('Commuter receives live location events', events.location > 0, `${events.location} events, ${events.eta} ETA updates`);

  const fleet = await call('commuter', 'GET', '/tracking/fleet');
  const live = fleet.find((v) => v.tripId === trip.id);
  check('Vehicle appears in the live fleet with a position', !!live?.position, live ? `along ${Math.round(live.alongMeters)} m, next stop ${live.nextStopName}, ETA ${live.etaToNextStopSeconds}s` : 'missing');
  check('Route matching snapped the vehicle to the route', !!live && Math.abs(live.alongMeters - sendUntil) < 150 && live.offRoute === false, live && `along ${Math.round(live.alongMeters)} vs sent ${Math.round(sendUntil)}`);

  const detail = await call('commuter', 'GET', `/tracking/vehicles/${vehicle.id}?lat=${stop.lat}&lng=${stop.lng}`);
  check('Predicted path ahead is returned', detail.predictedPath.length >= 2, `${detail.predictedPath.length} points`);
  check('Traveled path is returned', detail.traveledPath.length >= route_points.length - 1, `${detail.traveledPath.length} points`);
  check('Per-stop ETAs are returned', detail.eta.stops.length >= 1, detail.eta.stops.map((s) => `${s.name} ${s.etaSeconds}s`).join(', '));
  check('ETA to the commuter stop is computed', detail.vehicle.etaToQueryStopSeconds !== null, `${detail.vehicle.etaToQueryStopSeconds}s to ${detail.vehicle.queryStopName}`);

  const commuterNotifications = await call('commuter', 'GET', '/notifications?limit=20');
  const approaching = commuterNotifications.items.find((n) => n.type === 'vehicle_approaching');
  check('Commuter gets the "approaching" alert', !!approaching || events.notification.some((n) => n.type === 'vehicle_approaching'), approaching?.title ?? `socket: ${events.notification.length}`);

  const occupancy = await call('driver', 'POST', `/trips/${trip.id}/occupancy`, { status: 'available', count: 16 });
  check('Occupancy count derives the status (16/20 = Nearly Full)', occupancy.occupancy === 'nearly_full', occupancy.occupancy);

  const last = route_points[route_points.length - 1];
  const offsetFrom = (origin, distance, bearingDeg) => {
    const rad = (bearingDeg * Math.PI) / 180;
    return {
      lat: origin.lat + (distance * Math.cos(rad)) / 111320,
      lng: origin.lng + (distance * Math.sin(rad)) / (111320 * Math.cos((origin.lat * Math.PI) / 180)),
    };
  };
  const clearance = (p) => Math.min(...points.map((q) => meters(p, q)));
  const offBearing = [0, 45, 90, 135, 180, 225, 270, 315].reduce((best, deg) =>
    clearance(offsetFrom(last, 250, deg)) > clearance(offsetFrom(last, 250, best)) ? deg : best,
  );
  let t = Date.now() - 6 * 15000;
  let offAccepted = 0;
  for (let k = 0; k < 4; k += 1) {
    const off = offsetFrom(last, 250 + k * 15, offBearing);
    const ack = await driverSocket.socket.timeout(8000).emitWithAck('location:update', {
      tripId: trip.id,
      lat: off.lat,
      lng: off.lng,
      accuracy: 10,
      speed: 8,
      recordedAt: new Date((t += 15000)).toISOString(),
    });
    offAccepted += ack.accepted;
  }
  await sleep(800);
  let afterOff = (await call('admin', 'GET', '/tracking/fleet')).find((v) => v.tripId === trip.id);
  check('Route deviation detected (3+ pings > 75 m off route)', afterOff?.offRoute === true && events.deviation > 0, `offRoute=${afterOff?.offRoute}, accepted ${offAccepted}/4, events ${events.deviation}`);

  const future = new Date(Date.now() + 10 * 60_000).toISOString();
  const bad = await driverSocket.socket.timeout(8000).emitWithAck('location:update', { tripId: trip.id, lat: 14.5995, lng: 120.9842, recordedAt: future });
  check('GPS validation rejects bad points', bad.accepted === 0 && bad.rejected === 1, bad.rejections[0]?.reason);

  const batch = await call('driver', 'POST', '/tracking/locations', {
    tripId: trip.id,
    points: [0, 1].map((k) => ({ lat: last.lat, lng: last.lng, accuracy: 8, recordedAt: new Date((t += 15000) + k).toISOString() })),
  });
  check('Offline batch upload accepted (POST /tracking/locations)', batch.accepted === 2, JSON.stringify(batch.rejections));
  afterOff = (await call('admin', 'GET', '/tracking/fleet')).find((v) => v.tripId === trip.id);
  check('Back on route clears the deviation', afterOff?.offRoute === false);

  console.log('...waiting 50 s without GPS to check delayed status');
  await sleep(50_000);
  const delayed = (await call('admin', 'GET', '/tracking/fleet')).find((v) => v.tripId === trip.id);
  check('Tracking status turns "delayed" after 30 s without GPS', delayed?.trackingStatus === 'delayed', delayed?.trackingStatus);

  const ended = await call('driver', 'POST', `/trips/${trip.id}/end`, {});
  check('Driver ends the trip', ended.status === 'completed', `${Math.round(ended.distanceMeters)} m in ${ended.durationSeconds}s`);
  const history = await call('driver', 'GET', '/trips/mine');
  check('Trip appears in the driver history', history.items.some((item) => item.id === trip.id && item.status === 'completed'));
  const afterEnd = await call('commuter', 'GET', '/tracking/fleet');
  check('Vehicle leaves the live fleet', !afterEnd.some((v) => v.tripId === trip.id));
  const follow = await call('commuter', 'GET', '/tracking/follow');
  check('My Ride clears when the trip ends', follow.vehicleId === null);

  const overview = await call('admin', 'GET', '/analytics/overview');
  check('Dashboard overview responds', typeof overview.totalDrivers === 'number', `drivers ${overview.totalDrivers}, vehicles ${overview.totalVehicles}, routes ${overview.activeRoutes}`);
  const analytics = await call('admin', 'GET', '/analytics/trips');
  check('Trip analytics include the trip', analytics.totalTrips.value >= 1 && analytics.tripsByRoute.some((r) => r.routeId === route.id), `trips ${analytics.totalTrips.value}, passengers ${analytics.estimatedPassengers.value}, km ${analytics.totalDistanceKm.value}`);
  const adminTrip = await call('admin', 'GET', `/admin/trips/${trip.id}`);
  check('Admin trip detail', adminTrip.peakOccupancy === 'nearly_full', `peak ${adminTrip.peakOccupancy}`);

  commuterSocket.socket.close();
  driverSocket.socket.close();
}

main()
  .catch((error) => fail('Unexpected error', error.stack ?? error.message))
  .finally(async () => {
    for (const id of Object.values(sessions)) await clerk.sessions.revokeSession(id).catch(() => undefined);
    await prisma.$disconnect();
    const failed = results.filter((r) => r[0] === 'FAIL').length;
    console.log(`\nRESULT: ${results.length - failed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
  });
