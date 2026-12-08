const moods = {
  day: {
    name: "Day",
    copy: "Sun and sky light reveal the finish of stone, timber and glass.",
  },
  night: {
    name: "Night",
    copy: "Warm interior lights and low exterior fixtures trace the building against the night sky.",
  },
};
export const environments = moods;

const floorCopy = {
  ground: "Arrival and main living spaces.",
  first: "The bedroom, en-suite and balcony above the courtyard.",
  second: "Upper bedrooms, study and lounge.",
  basement: "Motor gallery, cinema and recreational rooms.",
  garden: "The lower level opens onto the garden and car lodge.",
  roof: "Outdoor living and modeled roof systems.",
};
const systemDescription =
  "Photovoltaic modules are angled above a sloping apron. A grated channel, outlet and downpipe show the intended rainwater route. Planting and stored rainwater illustrate water-conscious landscape design.";
const roomDesign = {
  lobby: [
    "A considered arrival",
    "An oak bench and open shoe storage reinterpret the Japanese genkan. A change in floor finish marks the threshold.",
  ],
  genkan: [
    "A place for the everyday",
    "Light inside the oak compartments brings shoes within reach. The adjoining bench keeps the pivot door and walking line clear.",
  ],
  reception: [
    "A quieter welcome",
    "An oak screen filters views from the entrance. Lounge seating, a stone table and opal lighting define a smaller gathering space.",
  ],
  living: ["Designed for gathering"],
  dining: ["The table at the center"],
  kitchen: ["An oak kitchen"],
  bar: ["A place to pause"],
  bath: ["A private sanctuary"],
  powder: ["A quietly detailed washroom"],
  master: ["Space for stillness"],
  bedroom: ["A quieter retreat"],
  office: ["Room to concentrate"],
  "guest-office": ["A study within the suite"],
  balcony: ["A room in the open air"],
  garage: ["A space for automotive passion"],
  roof: ["Architecture beyond shelter"],
  systems: ["The working roof"],
  pool: ["An edge shaped by the view"],
  outdoor: ["Set for the open air"],
  garden: ["Where the house meets the landscape"],
  theatre: ["A room for the screen"],
};

export function descriptor(property, floor, room, environment) {
  return {
    head: `${floor?.name || "All floors"} · ${moods[environment].name}`,
    room:
      room?.type === "systems"
        ? systemDescription
        : (room?.description ??
          roomDesign[room?.type]?.[1] ??
          floorCopy[floor?.id] ??
          property.location),
    light: moods[environment].copy,
  };
}

export function tourDescriptor(property, stop, stairs, environment) {
  if (stairs || stop.key === "stairs" || stop.key === "landing")
    return {
      label: "Stair and landing",
      title: "Between two floors",
      copy: "Walnut treads and a slim steel rail follow the open stair to the upper landing.",
    };
  if (stop.key === "entrance")
    return {
      label: "The entrance",
      title: "A view straight through",
      copy: "Step through the sliding glass doors before turning toward the living room and kitchen.",
    };
  if (stop.key === "dining")
    return {
      label: "Kitchen and dining",
      title: "The table by the garden",
      copy: "The dining table sits by the garden glazing, with the fitted kitchen beyond.",
    };
  if (stop.key === "pool-lounge")
    return {
      label: "Poolside lounge",
      title: "At the water’s edge",
      copy: "Two cushioned chairs and a low stone table look back across the pool and garden.",
    };
  if (stop.key === "courtyard")
    return {
      label: "The courtyard",
      title: "A garden to walk through",
      copy: "Timber rafters shade the dining deck. The path curves between the planting and the long pool.",
    };
  if (!stop.room) {
    const [label, first, last, copy] =
      property.chapters[stop.key === "garden" ? 3 : 1];
    return { label, title: [first, last].join(" "), copy };
  }
  return {
    label: stop.room.name,
    title: roomDesign[stop.room.type]?.[0] ?? stop.room.name,
    copy: descriptor(property, stop.floor, stop.room, environment).room,
  };
}
