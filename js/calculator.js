(() => {
  const form = document.querySelector('#calculator form');
  if (!form) return;

  const zone = form.elements.zone;
  const date = form.elements.date;
  const duration = form.elements.duration;
  const seats = form.elements.seats;
  const total = document.querySelector('#booking-total');
  const breakdown = document.querySelector('#booking-breakdown');
  const prices = {
    standard: 60,
    pro: 90,
    vip: 150,
    console: 80,
    vr: 120,
    lounge: 600,
  };

  const today = new Date();
  date.min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  if (date.value && date.value < date.min) date.value = '';

  const seatLabel = (count) => {
    const lastTwoDigits = count % 100;
    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return 'місць';
    const lastDigit = count % 10;
    if (lastDigit === 1) return 'місце';
    if (lastDigit >= 2 && lastDigit <= 4) return 'місця';
    return 'місць';
  };

  const updateTotal = () => {
    const hourlyPrice = prices[zone.value];
    if (!hourlyPrice) {
      total.textContent = '— грн';
      breakdown.textContent = 'Оберіть зону';
      return;
    }

    const hours = Number(duration.value);
    const seatCount = Number(seats.value);
    if (!seats.value || !seats.validity.valid) {
      total.textContent = '— грн';
      breakdown.textContent = 'Оберіть від 1 до 8 місць';
      return;
    }

    const multiplier = zone.value === 'lounge' ? 1 : seatCount;
    total.textContent = `${hourlyPrice * hours * multiplier} грн`;
    breakdown.textContent = zone.value === 'lounge'
      ? `Лаунж: ${hours} год × ${hourlyPrice} грн за всю зону`
      : `${seatCount} ${seatLabel(seatCount)} × ${hours} год × ${hourlyPrice} грн`;
  };

  [zone, date, duration, seats].forEach((field) => {
    field.addEventListener('input', updateTotal);
    field.addEventListener('change', updateTotal);
  });

  updateTotal();
})();
