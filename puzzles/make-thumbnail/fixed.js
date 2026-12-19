import sharp from 'sharp';

const DEFAULTS = { width: 320, height: 320, fit: 'cover', quality: 80 };

export async function makeThumbnail(storage, key, options) {
  const settings = Object.assign({}, DEFAULTS, options);
  const { width, height, fit, quality } = settings;

  const original = await storage.read(key);
  const thumbnail = await sharp(original)
    .rotate()
    .resize(width, height, { fit })
    .webp({ quality })
    .toBuffer();

  const target = `thumbs/${width}x${height}/${key}.webp`;
  await storage.write(target, thumbnail);
  return target;
}
