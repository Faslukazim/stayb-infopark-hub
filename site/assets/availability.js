const form = document.querySelector('#availability-form');
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const message = [
    'Hi StayB, could you check availability?',
    'Move-in date: ' + data.get('date'),
    'Beds needed: ' + data.get('beds'),
    'Room preference: ' + data.get('room'),
  ].join('\n');
  location.assign('https://wa.me/919633310117?text=' + encodeURIComponent(message));
});
