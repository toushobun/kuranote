export const sheetDragThreshold = 8;
export const sheetDismissDistanceRatio = 0.25;
export const sheetDismissVelocity = 0.5;
export const sheetUpwardLimit = 24;
export const sheetReboundDuration = 200;
export const sheetVelocityWindow = 100;

export function getSheetDragOffset(distance: number) {
  return distance >= 0
    ? distance
    : -sheetUpwardLimit * (1 - Math.exp(distance / sheetUpwardLimit));
}

export function shouldDismissSheet(
  distance: number,
  height: number,
  velocity: number,
) {
  return (
    distance > 0 &&
    ((height > 0 && distance > height * sheetDismissDistanceRatio) ||
      velocity > sheetDismissVelocity)
  );
}

export function getSheetDragVelocity(
  samples: readonly { y: number; time: number }[],
  y: number,
  time: number,
) {
  const previous = samples.find(
    (sample) => time > sample.time && time - sample.time <= sheetVelocityWindow,
  );
  return previous ? (y - previous.y) / (time - previous.time) : 0;
}
