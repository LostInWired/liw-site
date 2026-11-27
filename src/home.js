// Главная: на компьютере «устройство» с каналами, на телефоне ASCII-фильм.
const narrow = matchMedia('(max-width: 900px)');
narrow.addEventListener('change', () => location.reload());
if (narrow.matches) import('./film.js');
else import('./screen.js');
