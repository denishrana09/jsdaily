export function setUpPhotos(viewer, photos) {
  const image = viewer.querySelector('img');
  const counter = viewer.querySelector('.counter');
  let current = 0;

  function show(index) {
    const photo = photos[index];
    image.src = photo.url;
    image.alt = photo.description;
    counter.textContent = `${index + 1} of ${photos.length}`;
    current = index;
  }

  viewer.querySelector('.next').addEventListener('click', () => {
    show((current + 1) % photos.length);
  });
  viewer.querySelector('.previous').addEventListener('click', () => {
    show((current - 1 + photos.length) % photos.length);
  });
  show(0);
}
