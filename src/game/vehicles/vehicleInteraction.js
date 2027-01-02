export const VEHICLE_ENTRY_DURATION = 1.9;
export const VEHICLE_EXIT_DURATION = 1.7;

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const smoothstep = (value) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

export function vehicleTransitionFrame(kind, elapsed) {
  if (kind !== 'enter' && kind !== 'exit') {
    throw new TypeError(`Unknown vehicle transition: ${kind}`);
  }
  const duration = kind === 'enter' ? VEHICLE_ENTRY_DURATION : VEHICLE_EXIT_DURATION;
  const progress = clamp01(Math.max(0, Number(elapsed) || 0) / duration);
  const approach = smoothstep(progress / 0.46);
  const settle = smoothstep((progress - 0.46) / 0.34);
  const pathProgress = progress <= 0.46 ? approach * 0.5 : 0.5 + settle * 0.5;
  const doorOpen = smoothstep(progress / 0.16) * (1 - smoothstep((progress - 0.78) / 0.22));
  const seatProgress = kind === 'enter'
    ? smoothstep((progress - 0.42) / 0.48)
    : 1 - smoothstep((progress - 0.12) / 0.44);

  return {
    duration,
    progress,
    pathProgress,
    doorOpen,
    seatProgress,
    visible: kind === 'exit' || progress < 0.95,
    done: progress >= 1,
  };
}
