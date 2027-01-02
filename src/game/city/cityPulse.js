// One shared picture of the city. Time and weather go in; every system reads the same answers,
// so traffic, people, lights and prices can never disagree about whether it is a rainy night.
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const peak = (hour, centre, width) => {
  const d = Math.abs(((hour - centre + 36) % 24) - 12);
  return smooth(0, 1, 1 - d / width);
};

export function cityConditions({ hour = 12, night = 0, rain = 0, mist = 0, wet = 0 } = {}) {
  const rush = Math.max(peak(hour, 8, 1.8), peak(hour, 17.5, 2));
  const small = smooth(0, 1, 1 - Math.abs(((hour + 24 - 3) % 24) - 0) / 4); // dead of night around 03:00
  const late = Math.max(small, peak(hour, 3, 4));
  return {
    hour, night, rain, mist, wet, rush,
    trafficLevel: Math.max(0.3, 1 + rush * 0.35 - late * 0.6 - night * 0.15),
    walkLevel: Math.max(0.12, (1 - late * 0.75 - night * 0.2) * (1 - rain * 0.55) * (1 - mist * 0.2)),
    walkPace: 1 + rain * 0.35,
    drivePace: (1 - mist * 0.28) * (1 - rain * 0.08), // wet grip is already in the driver model
    umbrellas: smooth(0.08, 0.5, rain),
    headlights: night > 0.35 || mist > 0.4 || rain > 0.25,
    fare: +(1 + rain * 0.35 + night * 0.15 + rush * 0.2 + mist * 0.1).toFixed(2),
  };
}

/** Announces changes once, with hysteresis and a quiet period, so messages never flap. */
export class CityPulse {
  constructor() {
    this.state = cityConditions();
    this.flags = null;
    this.quiet = 0;
  }

  update(dt, inputs) {
    const s = (this.state = cityConditions(inputs));
    const old = this.flags;
    const next = {
      rain: old?.rain ? s.rain > 0.05 : s.rain > 0.2,
      mist: old?.mist ? s.mist > 0.3 : s.mist > 0.6,
      night: old?.night ? s.night > 0.35 : s.night > 0.6,
      rush: old?.rush ? s.rush > 0.2 : s.rush > 0.6,
    };
    this.quiet = Math.max(0, this.quiet - dt);
    if (!old) {
      this.flags = next; // loading into rain or night is not news
      return null;
    }
    if (this.quiet > 0) return null;
    const changed = Object.keys(next).find((k) => next[k] !== old[k]);
    if (!changed) return null;
    old[changed] = next[changed];
    const message = {
      rain: next.rain ? 'Rain: fewer people walk and fares go up' : 'The rain is over, the streets are drying',
      mist: next.mist ? 'Fog: traffic slows down' : 'The fog is lifting',
      night: next.night ? 'Night falls over Bayside' : 'A new day in Bayside',
      rush: next.rush ? 'Rush hour: busy roads, better fares' : null,
    }[changed];
    if (message) this.quiet = 12;
    return message;
  }
}


/** What the hotel concierge says: advice that matches the city outside right now. */
export function cityTip(s) {
  if (s.rain > 0.25) return 'Concierge: “It is pouring. Take a Robotaxi, and drive gently, the roads are slippery.”';
  if (s.mist > 0.5) return 'Concierge: “Thick fog tonight. Keep your lights on and give yourself time.”';
  if (s.rush > 0.6) return 'Concierge: “Rush hour. A good moment to carry passengers, fares are up.”';
  if (s.night > 0.5) return 'Concierge: “The streets are quiet at night and couriers earn a little more.”';
  return 'Concierge: “Lovely conditions. Perfect for a drive along the coast.”';
}
