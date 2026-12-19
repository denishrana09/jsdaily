export default async function ({ load, assert }) {
  const sizes = [];
  const image = {
    rotate: () => image, webp: () => image, toBuffer: async () => 'webp data',
    resize: (width, height, { fit }) => { sizes.push([width, height, fit]); return image; },
  };
  const { makeThumbnail } = await load({ modules: { sharp: { default: () => image } } });
  const files = {};
  const storage = { read: async () => 'jpg data', write: async (key, body) => { files[key] = body; } };

  const banner = await makeThumbnail(storage, 'banner.jpg', { width: 1200, height: 400 });
  const photo = await makeThumbnail(storage, 'mug.jpg');
  assert.equal(banner, 'thumbs/1200x400/banner.jpg.webp');
  assert.equal(photo, 'thumbs/320x320/mug.jpg.webp');
  assert.deepEqual(sizes, [[1200, 400, 'cover'], [320, 320, 'cover']]);
  assert.deepEqual(Object.keys(files), [banner, photo]);
}
