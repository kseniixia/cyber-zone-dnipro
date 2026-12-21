window.CyberZoneShared = Object.freeze({
  prices: Object.freeze({
    standard: 60,
    pro: 90,
    vip: 150,
    console: 80,
    vr: 120,
    lounge: 600,
  }),
  zoneNames: Object.freeze({
    standard: 'Standard',
    pro: 'Pro',
    vip: 'VIP',
    console: 'Console',
    vr: 'VR',
    lounge: 'Lounge',
  }),
  // Відмінює слово «місце» відповідно до кількості.
  seatLabel(count) {
    const lastTwoDigits = count % 100;
    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return 'місць';
    const lastDigit = count % 10;
    if (lastDigit === 1) return 'місце';
    if (lastDigit >= 2 && lastDigit <= 4) return 'місця';
    return 'місць';
  },
});
