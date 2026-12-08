import { findRoom } from "./catalog.js";

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const interpolate = (a, b, t) =>
  a.map((value, index) => mix(value, b[index], t));
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const distance = (a, b) =>
  Math.hypot(...a.map((value, index) => b[index] - value));
const length = (v) => Math.hypot(...v);
const unit = (v) => {
  const l = length(v) || 1;
  return v.map((x) => x / l);
};
const add = (a, b) => a.map((value, i) => value + b[i]);
const subtract = (a, b) => a.map((value, i) => value - b[i]);
const scale = (a, k) => a.map((value) => value * k);

function orientation(direction) {
  const [x, y, z] = direction;
  const yaw = Math.atan2(-x, -z) * 0.5;
  const pitch = Math.atan2(y, Math.hypot(x, z)) * 0.5;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  return [cy * sp, sy * cp, -sy * sp, cy * cp];
}

function quaternionDot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
}

function slerp(a, b, t) {
  const dot = quaternionDot(a, b);
  const sign = dot < 0 ? -1 : 1;
  const cosine = Math.min(1, Math.abs(dot));
  if (cosine > 0.9998)
    return unit(a.map((value, index) => mix(value, b[index] * sign, t)));
  const angle = Math.acos(cosine);
  const norm = Math.sin(angle);
  const start = Math.sin((1 - t) * angle) / norm;
  const end = (Math.sin(t * angle) / norm) * sign;
  return a.map((value, index) => start * value + end * b[index]);
}

function forward([x, y, z, w]) {
  return [-2 * (x * z + w * y), 2 * (w * x - y * z), 2 * (x * x + y * y) - 1];
}

function upperBound(values, cursor) {
  let low = 0,
    high = values.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (values[mid] <= cursor) low = mid + 1;
    else high = mid;
  }
  return low;
}

const base = {
  fov: 56,
  shiftX: 0.065,
  shiftY: 0,
  portraitFov: 8,
  mobileX: 0,
  mobileY: -0.085,
  line: 1,
  door: 1,
  bathDoor: 0,
  interiorLight: 0.7,
  cutaway: 0,
  coast: 1,
  inspection: 0,
  framing: 0,
  floorView: null,
};

export function stairRoute(property, from, to) {
  if (from === to) return [];
  const { lower, upper, x, z, step, count } = property.stairs;
  const points = [
    lower,
    [x - 0.15, lower[1], z],
    [x + 0.08, lower[1] + (upper[1] - lower[1]) / count, z],
    [x + step * (count - 1), upper[1], z],
    upper,
  ];
  return from.y < to.y ? points : points.reverse();
}

function floorConnector(property, floor) {
  return property.connectors[floor.id];
}

export function roomRoute(property, from, to) {
  if (!from) return [...floorConnector(property, to.floor), ...to.room.route];
  if (from.floor === to.floor) {
    const origin = from.room.route;
    const destination = to.room.route;
    let shared = 0;
    while (
      shared < Math.min(origin.length, destination.length) &&
      distance(origin[shared], destination[shared]) < 0.038
    )
      shared++;
    return [...origin.slice(Math.max(0, shared - 1))]
      .reverse()
      .concat(destination.slice(shared));
  }
  return [
    ...[...from.room.route].reverse(),
    ...[...floorConnector(property, from.floor)].reverse(),
    ...stairRoute(property, from.floor, to.floor),
    ...floorConnector(property, to.floor),
    ...to.room.route,
  ];
}

function projection(a, b, t) {
  const next = { ...b };
  for (const key of [
    "fov",
    "shiftX",
    "shiftY",
    "portraitFov",
    "mobileX",
    "mobileY",
    "line",
    "door",
    "bathDoor",
    "interiorLight",
    "cutaway",
    "coast",
    "inspection",
    "framing",
    "viewerLight",
  ]) {
    next[key] = mix(a[key] ?? b[key] ?? 0, b[key] ?? a[key] ?? 0, t);
  }
  return next;
}

function curvePath(points) {
  const nodes = points.filter(
    (point, index) => index === 0 || distance(points[index - 1], point) > 0.018,
  );
  if (nodes.length < 2) return { at: () => nodes[0], total: 0, stations: [0] };
  const pieces = [];
  const ends = [];
  const stations = [0];
  let cursor = nodes[0];
  let total = 0;
  function line(to) {
    const from = cursor;
    const length = distance(from, to);
    if (length > 0.0001) {
      total += length;
      pieces.push({ length, at: (s) => interpolate(from, to, s / length) });
      ends.push(total);
    }
    cursor = to;
  }
  for (let i = 1; i < nodes.length - 1; i++) {
    const previous = nodes[i - 1],
      point = nodes[i],
      next = nodes[i + 1];
    const radius = Math.min(
      0.24,
      distance(previous, point) * 0.31,
      distance(point, next) * 0.31,
    );
    const before = add(point, scale(unit(subtract(previous, point)), radius));
    const after = add(point, scale(unit(subtract(next, point)), radius));
    line(before);
    const curve = (t) =>
      interpolate(
        interpolate(before, point, t),
        interpolate(point, after, t),
        t,
      );
    const lengths = [0];
    let last = before;
    for (let j = 1; j <= 12; j++) {
      const sample = curve(j / 12);
      lengths.push(lengths.at(-1) + distance(last, sample));
      last = sample;
    }
    stations.push(total + lengths[6]);
    const length = lengths.at(-1);
    total += length;
    pieces.push({
      length,
      at(s) {
        const i = Math.min(12, Math.max(1, upperBound(lengths, s)));
        const u = clamp(
          (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1),
        );
        return curve((i - 1 + u) / 12);
      },
    });
    ends.push(total);
    cursor = after;
  }
  line(nodes.at(-1));
  stations.push(total);
  return {
    total,
    stations,
    at(s) {
      if (s <= 0) return nodes[0];
      if (s >= total) return nodes.at(-1);
      const index = Math.min(pieces.length - 1, upperBound(ends, s));
      return pieces[index].at(s - (ends[index - 1] ?? 0));
    },
  };
}

export function roomState(property, selected) {
  return {
    ...base,
    position: selected.room.position,
    target: selected.room.target,
    fov:
      {
        garage: 64,
        bath: 73,
        living: 67,
        master: 66,
        kitchen: 62,
        balcony: 67,
      }[selected.room.type] ?? 60,
    shiftX: 0.09,
    mobileY: -0.098,
    portraitFov: selected.room.type === "kitchen" ? 26 : 14,
    bathDoor:
      selected.room.type === "bath"
        ? 1
        : selected.room.type === "master"
          ? 0.54
          : 0,
    interiorLight: selected.room.external ? 0.25 : 0.82,
    viewerLight:
      selected.room.external ||
      selected.floor.open ||
      ["pool", "roof", "outdoor", "garden", "balcony", "systems"].includes(
        selected.room.type,
      )
        ? 0
        : 1,
    roomId: selected.room.id,
    roomKind: selected.room.type,
    showWater: ["pool", "garden", "balcony"].includes(selected.room.type),
  };
}

const coastIntro = {
  position: [12.4, 23, 29],
  target: [0, 2.1, 1.38],
  fov: 43,
  shiftX: 0.144,
  shiftY: -0.065,
  portraitFov: 25,
  mobileY: -0.12,
};
const coastDetail = {
  position: [-17.5, 20.5, 24],
  target: [0, 2.1, 1.4],
  fov: 44,
  shiftX: 0.15,
  shiftY: -0.045,
  portraitFov: 24,
  mobileY: -0.15,
};

export function overviewState(property, floor = null, cutaway = false) {
  const state = {
    ...base,
    ...coastDetail,
    interiorLight: 0.3,
    coast: 0,
    cutaway: cutaway && !floor ? 1 : 0,
    inspection: 1,
    framing: 1,
    floorView: floor?.id ?? null,
    shiftX: 0.13,
    mobileY: -0.17,
    viewerLight: 0,
  };
  if (floor) {
    const [l, r, n, s] = floor.extent;
    const cx = (l + r) / 2,
      cz = (n + s) / 2;
    const span = Math.max(r - l, s - n);
    state.target = [cx, floor.y + 0.3, cz];
    state.position = [
      cx + span * 0.76,
      floor.y + span * 1.45,
      cz + span * 0.68,
    ];
    state.fov = 39;
    state.portraitFov = 24;
  }
  return state;
}

const tourCache = new Map();
const labelByGroup = {
  model: "The model",
  arrival: "Arrival",
  ground: "Living floor",
  private: "Upper floor",
  outdoor: "The garden",
  overview: "Overview",
};
const sectionByGroup = {
  model: "home",
  arrival: "architecture",
  ground: "interiors",
  private: "interiors",
  outdoor: "lifestyle",
  overview: "property",
};
const view = (position, target, fov = 55) => ({
  ...base,
  position,
  target,
  fov,
});
const arrival = {
  ...view([0.4, 2.28, 11.95], [-0.26, 2.26, -1.71], 54),
  door: 0,
};
const courtyard = {
  ...view([0.31, 1.85, 5.71], [-1.73, 1.4, 0.28], 62),
  door: 0,
};
const garden = view([1.1, 1.83, 7.02], [3.55, 0.74, -0.21], 59);
const poolLounge = view([2.13, 1.84, 9.27], [4.67, 0.75, 9.84], 65);

function exteriorRoute({ entrance }) {
  return [
    [0.19, 1.85, 5.25],
    [0.47, 1.85, 4.44],
    [0.76, 1.85, 3.52],
    [0.48, 1.85, 1.97],
    [0.06, 1.87, 1.0],
    [entrance.x, 1.89, -0.13],
    [entrance.x, 1.87, -1.48],
  ];
}

function gardenRoute(property, previous) {
  const ground = property.floors[0];
  return [
    ...[...previous.room.route].reverse(),
    ...[...floorConnector(property, previous.floor)].reverse(),
    ...stairRoute(property, previous.floor, ground),
    ...floorConnector(property, ground),
    [-0.28, 1.87, -3.31],
    [-0.26, 1.87, -1.72],
    [-0.33, 1.88, -0.09],
    [0.46, 1.83, 2.54],
    [0.36, 1.83, 4.98],
  ];
}

function appendPoint(points, coordinate) {
  if (distance(points.at(-1), coordinate) > 0.018) points.push(coordinate);
  return points.length - 1;
}

function turnout(points, next, room) {
  if (!room || points.length < 2 || !next) return;
  const here = points.at(-1);
  const incoming = unit(subtract(here, points.at(-2)));
  const outgoing = unit(subtract(next, here));
  const dot = incoming.reduce(
    (sum, value, index) => sum + value * outgoing[index],
    0,
  );
  if (dot > -0.965) return;
  const side = unit([incoming[2], 0, -incoming[0]]);
  const [x, z, w, d] = room.plan;
  for (const sign of [1, -1]) {
    const point = add(here, scale(side, 0.18 * sign));
    if (
      point[0] >= x + 0.12 &&
      point[0] <= x + w - 0.12 &&
      point[2] >= z + 0.12 &&
      point[2] <= z + d - 0.12
    ) {
      appendPoint(points, point);
      return;
    }
  }
}

export function itineraryFor(property) {
  if (tourCache.has(property.id)) return tourCache.get(property.id);
  const start = {
    ...base,
    ...coastIntro,
    coast: 0,
    framing: 1,
    line: 0.3,
    door: 0,
  };
  const outside = arrival;
  const end = { ...overviewState(property), door: 0, cutaway: 0 };
  const stops = [
    { key: "home", name: "Isometric study", group: "model", state: start },
    {
      key: "exterior",
      name: "Exterior overview",
      group: "arrival",
      state: outside,
    },
    {
      key: "courtyard",
      name: "Courtyard and gardens",
      group: "arrival",
      state: courtyard,
    },
  ];
  const { entrance, stairs } = property;
  const [ground, upper] = property.floors;
  const threshold = [entrance.x, 1.87, -2.58];
  const centerView = {
    ...view(threshold, [entrance.x, 1.65, -6.65], 61),
    shiftX: 0,
    portraitFov: 16,
  };
  const [living, kitchen, bedroom, bathroom, balcony] = [
    "living",
    "kitchen",
    "bedroom",
    "bathroom",
    "balcony",
  ].map((key) => {
    const selected = findRoom(property, key);
    return {
      key,
      name: selected.room.name,
      group: selected.floor === ground ? "ground" : "private",
      ...selected,
      state: { ...roomState(property, selected), viewerLight: 0 },
    };
  });
  const landing = [0.52, 4.81, -5.03];
  const livingAisle = living.room.route.slice(1, -1);
  stops.push(
    {
      key: "entrance",
      name: "Centered entry",
      group: "ground",
      floor: ground,
      state: centerView,
      via: exteriorRoute(property),
    },
    {
      ...living,
      key: "living-pan",
      name: "First look at the lounge",
      state: { ...centerView, target: [-4.65, 1.43, -3.71] },
      panSpan: 3.6,
      panLead: 0.28,
    },
    { ...living, via: [[entrance.x, 1.87, -3.03], ...livingAisle] },
    {
      ...kitchen,
      key: "dining",
      name: "Dining and kitchen",
      state: {
        ...centerView,
        position: [-0.05, 1.87, -3.02],
        target: [4.88, 1.35, -4.65],
      },
      via: [[-2.76, 1.87, -5.51], livingAisle[0]],
    },
    { ...kitchen, via: [[0.35, 1.87, -3.16]] },
    {
      key: "stairs",
      name: "Foot of the stair",
      group: "private",
      floor: ground,
      state: {
        ...view(stairs.lower, [stairs.x + 2.6, 3.53, stairs.z], 64),
        shiftX: 0,
        portraitFov: 12,
      },
      via: [
        [0.48, 1.87, -3.42],
        [entrance.x, 1.87, -3.89],
        ...floorConnector(property, ground).slice(0, 2).reverse(),
      ],
    },
    {
      key: "landing",
      name: "Upper landing",
      group: "private",
      floor: upper,
      state: {
        ...view(landing, [0.51, 4.53, -2.31], 62),
        shiftX: 0,
        portraitFov: 14,
      },
      via: stairRoute(property, ground, upper),
    },
    { ...bedroom, via: bedroom.room.route },
    bathroom,
    balcony,
    {
      key: "garden",
      name: "Pool and pergola",
      group: "outdoor",
      state: garden,
      via: gardenRoute(property, balcony),
    },
    {
      key: "pool-lounge",
      name: "Poolside lounge",
      group: "outdoor",
      state: poolLounge,
      via: [
        [1.28, 1.83, 8.72],
        [1.59, 1.84, 9.35],
      ],
    },
    {
      key: "property",
      name: "Architectural overview",
      group: "overview",
      state: end,
      via: [
        [0.94, 3.8, 8.75],
        [-4.7, 8.3, 12.0],
        [-10.1, 13.4, 17.15],
      ],
    },
  );

  const points = [start.position];
  const groups = [];
  stops[0].point = 0;
  for (let index = 0; index < stops.length; index++) {
    const stop = stops[index];
    const previous = stops[index - 1];
    if (previous) {
      let waypoints;
      if (stop.panSpan) waypoints = [];
      else if (stop.via) waypoints = stop.via;
      else if (previous.room && stop.room)
        waypoints = roomRoute(property, previous, stop);
      else if (stop.key === "courtyard")
        waypoints = [
          [0.43, 1.85, 10.58],
          [0.66, 1.83, 8.97],
          [0.79, 1.84, 7.64],
        ];
      else
        waypoints = [
          [4.2, 10.1, 18.2],
          [1.2, 4.25, 13.2],
        ];
      waypoints = waypoints.filter(
        (point) => distance(point, previous.state.position) > 0.025,
      );
      turnout(points, waypoints[0], previous.room);
      for (const waypoint of waypoints) appendPoint(points, waypoint);
      stop.point = appendPoint(points, stop.state.position);
    }
    if (groups.at(-1)?.id !== stop.group)
      groups.push({
        id: stop.group,
        label: labelByGroup[stop.group],
        first: stop,
      });
    stop.section = sectionByGroup[stop.group];
  }

  const path = curvePath(points);
  const balconyApproach = balcony.room.route.find(
    ([x]) => x < property.balconyEntrance.x + 0.85,
  );
  const balconyReveal = path.stations[points.indexOf(balconyApproach)];
  const sections = new Map();
  let pause = 0;
  const stations = stops.map((stop) => {
    pause += stop.panSpan || 0;
    return path.stations[stop.point] + pause;
  });
  const duration = path.total + pause;
  const orientations = stops.map(({ state }) =>
    orientation(subtract(state.target, state.position)),
  );
  for (const [index, stop] of stops.entries()) {
    stop.fraction = stations[index] / duration;
    if (!sections.has(stop.section)) sections.set(stop.section, stop);
  }
  sections.set(
    "interiors",
    groups.find((group) => group.id === "ground").first,
  );

  const result = {
    stops,
    groups,
    sections,
    total: duration,
    extent: Math.ceil(duration * 4.3 + 100),
    sample(fraction, reduced = false) {
      const arc = clamp(fraction) * duration;
      if (arc === 0)
        return { state: start, stop: stops[0], next: stops[1], index: 0 };
      if (arc >= duration)
        return { state: end, stop: stops.at(-1), index: stops.length - 1 };
      const i = Math.min(stops.length - 2, upperBound(stations, arc) - 1);
      const from = stops[i],
        to = stops[i + 1];
      const t = clamp(
        (arc - stations[i]) / (stations[i + 1] - stations[i] || 1),
      );
      const distanceFromStart = to.panSpan
        ? path.stations[from.point]
        : arc - (stations[i] - path.stations[from.point]);
      const position = path.at(distanceFromStart);
      const atBalconyDoor =
        to === balcony && distanceFromStart >= balconyReveal;
      const active = t >= 0.68 || atBalconyDoor ? i + 1 : i;
      const stop = stops[active];
      const next = stops[active + 1];
      const stair = to.key === "landing" || to.key === "garden";
      if (reduced)
        return { state: stop.state, stop, next, index: active, stair: false };
      const blend = smooth(t);
      const state = projection(from.state, to.state, blend);
      state.door = smooth((property.entrance.z + 2.35 - position[2]) / 1.88);
      if (i === 0) {
        state.framing = 1 - smooth((t - 0.48) / 0.52);
        state.coast = smooth((t - 0.3) / 0.7);
      }
      const baseLook = slerp(orientations[i], orientations[i + 1], blend);
      const influence = Math.sin(Math.PI * t) ** 2;
      let look;
      if (to.panSpan) {
        const lead = to.panLead ?? 0;
        look = slerp(
          orientations[i],
          orientations[i + 1],
          smooth((t - lead) / (1 - lead)),
        );
      } else if (to.key === "entrance") {
        const align = smooth(t / 0.72);
        state.shiftX = mix(from.state.shiftX, to.state.shiftX, align);
        look = slerp(orientations[i], orientations[i + 1], align);
      } else if (i === 0 || to.key === "property") {
        const focus = interpolate(from.state.target, to.state.target, blend);
        look = slerp(
          baseLook,
          orientation(subtract(focus, position)),
          influence,
        );
      } else {
        const tangent = orientation(
          subtract(
            path.at(distanceFromStart + 1.65),
            path.at(distanceFromStart - 0.7),
          ),
        );
        if (to.key === "landing") {
          const climb = orientation([1, 0.48, 0]);
          const settle = smooth((position[2] - stairs.z) / 0.86);
          look = slerp(
            slerp(orientations[i], climb, smooth(t / 0.22)),
            orientations[i + 1],
            settle,
          );
        } else if (["stairs", "bedroom", "balcony"].includes(to.key)) {
          const leave = smooth(t / 0.27);
          const settle = smooth((t - 0.67) / 0.33);
          look = slerp(
            slerp(orientations[i], tangent, leave),
            orientations[i + 1],
            settle,
          );
        } else {
          const separation =
            2 *
            Math.acos(Math.min(1, Math.abs(quaternionDot(baseLook, tangent))));
          const weight =
            (stair ? 0.84 : 0.56) * influence * (1 - separation / Math.PI);
          look = slerp(baseLook, tangent, weight);
        }
      }
      const target = add(position, scale(forward(look), 3.8));
      return {
        state: {
          ...state,
          position,
          target,
          orientation: look,
          roomId: stop.room?.id,
        },
        stop,
        next,
        index: active,
        stair: stair && position[2] < -5.76 && position[0] < 0.3,
      };
    },
  };
  tourCache.set(property.id, result);
  return result;
}

export function tourState(property, fraction) {
  return itineraryFor(property).sample(fraction).state;
}
