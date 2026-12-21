(() => {
  const form = document.querySelector('#calculator form');
  if (!form) return;

  const zone = form.elements.zone;
  const date = form.elements.date;
  const duration = form.elements.duration;
  const seats = form.elements.seats;
  const total = document.querySelector('#booking-total');
  const breakdown = document.querySelector('#booking-breakdown');
  const { prices, seatLabel } = window.CyberZoneShared;

  const today = new Date();
  date.min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  if (date.value && date.value < date.min) date.value = '';

  // Перераховує вартість за поточними параметрами калькулятора.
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
