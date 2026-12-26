const RIM_WIDTH = 20;
const NO_SHIFT = 128;
const MAX_SHIFT = 127;

type LensMapInput = {
  width: number;
  height: number;
  radius: number;
};

/**
 * Draws the picture that tells the SVG filter how far to move each pixel, as a data URL.
 * Red is the sideways shift and green is the vertical one; 128 means no shift.
 * Returns null when the size is zero or the browser gives no canvas.
 */
export function createLensMap({ width, height, radius }: LensMapInput) {
  if (width === 0 || height === 0) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(width, height);
  const cornerRadius = Math.min(radius, width / 2, height / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const fromCenterX = x + 0.5 - width / 2;
      const fromCenterY = y + 0.5 - height / 2;

      // Above zero only past the point where the rounded corner starts.
      const pastCornerX = Math.abs(fromCenterX) - (width / 2 - cornerRadius);
      const pastCornerY = Math.abs(fromCenterY) - (height / 2 - cornerRadius);
      const cornerX = Math.max(pastCornerX, 0);
      const cornerY = Math.max(pastCornerY, 0);
      const cornerDistance = Math.hypot(cornerX, cornerY);

      const distanceToEdge =
        cornerRadius -
        cornerDistance -
        Math.min(Math.max(pastCornerX, pastCornerY), 0);

      // Squared, so the bend is strong at the edge and fades out softly.
      const strength = Math.max(0, 1 - distanceToEdge / RIM_WIDTH) ** 2;

      let directionX = 0;
      let directionY = 0;
      if (cornerDistance > 0) {
        directionX = (cornerX / cornerDistance) * Math.sign(fromCenterX);
        directionY = (cornerY / cornerDistance) * Math.sign(fromCenterY);
      } else if (pastCornerX > pastCornerY) {
        directionX = Math.sign(fromCenterX);
      } else {
        directionY = Math.sign(fromCenterY);
      }

      const pixel = (y * width + x) * 4;
      image.data[pixel] = NO_SHIFT - directionX * strength * MAX_SHIFT;
      image.data[pixel + 1] = NO_SHIFT - directionY * strength * MAX_SHIFT;
      image.data[pixel + 2] = NO_SHIFT;
      image.data[pixel + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
