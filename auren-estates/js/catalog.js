const groundHall = [-0.26, 1.87, -5.98];
const upperHall = [0.52, 4.81, -4.79];
const bedroomAisle = [upperHall, [0.57, 4.81, -3.12], [0.48, 4.81, -2.19]];
const ground = {
  id: "ground",
  name: "Ground floor",
  height: 3.19,
  y: 0.26,
  extent: [-6.43, 6.43, -7.2, -1.7],
  rooms: [
    {
      id: "living",
      name: "Living room",
      type: "living",
      plan: [-6.34, -5.74, 5.3, 3.9],
      position: [-4.19, 1.87, -5.23],
      target: [-4.46, 1.16, -2.68],
      route: [
        groundHall,
        [-0.45, 1.87, -5.24],
        [-2.45, 1.87, -5.27],
        [-4.19, 1.87, -5.23],
      ],
      description:
        "A linen sofa and two lounge chairs gather around a low stone table. The stairs and garden-facing windows stay clear.",
    },
    {
      id: "kitchen",
      name: "Kitchen and dining",
      type: "kitchen",
      plan: [0.82, -7.07, 5.49, 5.23],
      position: [0.91, 1.87, -2.91],
      target: [3.87, 1.44, -5.83],
      route: [
        groundHall,
        [0.36, 1.87, -5.56],
        [0.39, 1.87, -3.68],
        [0.91, 1.87, -2.91],
      ],
      description:
        "L-shaped oak cabinetry houses a French-door refrigerator, induction hob, oven and extractor. A stone island and a garden-facing dining table complete the kitchen.",
    },
  ],
};
const upper = {
  id: "first",
  name: "Upper floor",
  height: 2.48,
  y: 3.2,
  extent: [-6.44, 6.44, -7.3, -0.29],
  rooms: [
    {
      id: "bedroom",
      name: "Main bedroom",
      type: "master",
      plan: [-4.61, -5.46, 5.63, 3.67],
      position: [-3.79, 4.81, -2.19],
      target: [-0.62, 4.09, -4.22],
      route: [...bedroomAisle, [-3.79, 4.81, -2.19]],
      description:
        "Walnut joinery and ivory panels frame the bed. A clear aisle links the en-suite, reading chair and balcony.",
    },
    {
      id: "bathroom",
      name: "Bathroom",
      type: "bath",
      plan: [1.1, -7.06, 1.99, 5.27],
      position: [1.55, 4.81, -4.78],
      target: [2.25, 4.06, -6.59],
      route: [upperHall, [1.55, 4.81, -4.78]],
      description:
        "A walnut privacy door opens to champagne stone, a timber vanity, a freestanding bath and a glazed shower.",
    },
    {
      id: "balcony",
      name: "Open balcony",
      type: "balcony",
      external: true,
      plan: [3.27, -4.6, 3.17, 4.31],
      position: [4.14, 4.81, -1.14],
      target: [5.2, 3.86, -3.82],
      route: [
        ...bedroomAisle,
        [-3.78, 4.81, -2.19],
        [-4.06, 4.81, -2.86],
        [-4.45, 4.81, -2.86],
        [-5.52, 4.81, -2.86],
        [-5.52, 4.81, -1.04],
        [3.05, 4.81, -1.04],
        [4.14, 4.81, -1.14],
      ],
      description:
        "A sliding glass door opens onto the west balcony. A walkway along the facade leads to seating overlooking the garden and coast.",
    },
  ],
};

export const properties = {
  coastal: {
    id: "coastal",
    name: "The Coastal Residence",
    location: "Two-storey coastal garden house",
    title: ["A house", "around a garden."],
    intro:
      "Four rooms look onto a planted courtyard, a timber dining terrace and a long blue pool.",
    specs: [
      "1",
      "1",
      "103 m²",
      "2",
      "4",
      "9.3 m lap pool",
      "Timber pergola, glass bedroom and planted courtyard",
    ],
    chapters: [
      null,
      [
        "The garden entrance",
        "Through",
        "the courtyard.",
        "Follow the stepping stones between the timber pergola and the pool to the glazed entrance.",
      ],
      [
        "Four rooms",
        "Light through",
        "the house.",
        "An open living floor and a glazed upper bedroom look back across the same garden.",
      ],
      [
        "The pool garden",
        "Time",
        "outside.",
        "A dining pergola, low stone walls and layered planting frame the length of the pool.",
      ],
      ["The property in detail", "The house", "in full."],
    ],
    entry: "living",
    living: "living",
    pool: [3.98, 4.17, 3.33, 9.31],
    entrance: {
      x: -0.26,
      z: -1.8,
      left: -1.225,
      right: 0.705,
      bottom: 0.265,
      top: 2.6,
    },
    bathEntrance: {
      x: 1.04,
      hingeZ: -4.226,
      width: 1.195,
      bottom: 3.215,
      top: 5.401,
    },
    balconyEntrance: {
      x: -4.72,
      back: -4.14,
      front: -2.43,
      bottom: 3.2,
      top: 5.65,
    },
    stairs: {
      x: -4.96,
      z: -6.31,
      step: 0.294,
      count: 18,
      lower: [-5.5, 1.87, -6.31],
      upper: [0.5, 4.81, -6.31],
    },
    connectors: {
      ground: [[-5.5, 1.87, -5.56], [-0.26, 1.87, -5.56], groundHall],
      first: [upperHall],
    },
    floors: [ground, upper],
  },
};

export function balconyOpening(property, x, y, z) {
  if (y <= 3.7 || y >= 5.4) return 0;
  const { back, front, x: threshold } = property.balconyEntrance;
  const opening = (back + 3 * front) / 4;
  const distance = Math.hypot(z - opening, (x - threshold) * 0.94);
  const t = Math.max(0, Math.min(1, (1.58 - distance) / 0.89));
  return t * t * (3 - 2 * t);
}

export const roomList = (floor) => floor.rooms;
export function findRoom(property, id) {
  for (const floor of property.floors) {
    const room = roomList(floor).find((entry) => entry.id === id);
    if (room) return { floor, room };
  }
  return null;
}
