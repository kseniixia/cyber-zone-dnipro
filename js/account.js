(() => {
  const loginRequired = document.querySelector('#account-login-required');
  const accountContent = document.querySelector('#account-content');
  const sessionError = document.querySelector('#account-session-error');
  const topUpButton = document.querySelector('#top-up-balance');
  const topUpMessage = document.querySelector('#top-up-message');
  const nearestContent = document.querySelector('#nearest-booking-content');
  const nearestEmpty = document.querySelector('#nearest-booking-empty');
  const nearestError = document.querySelector('#nearest-booking-error');
  const historyList = document.querySelector('#booking-history');
  const historyEmpty = document.querySelector('#booking-history-empty');
  const historyError = document.querySelector('#booking-history-error');
  const bookAgain = document.querySelector('#book-again');
  const { zoneNames } = window.CyberZoneShared;
  let lastRenderedSessionValue = null;
  let lastRenderedBookingsValue = null;
  let hasRenderedBookings = false;

  // Читає та перевіряє поточну сесію користувача.
  const readSession = (storedValue = localStorage.getItem('cz_session')) => {
    if (!storedValue) {
      sessionError.hidden = true;
      return null;
    }

    try {
      const session = JSON.parse(storedValue);
      if (!session || typeof session !== 'object' || Array.isArray(session)) {
        throw new TypeError('cz_session має містити об’єкт користувача.');
      }
      sessionError.hidden = true;
      return session;
    } catch (error) {
      console.error('Не вдалося прочитати cz_session.', error);
      sessionError.hidden = false;
      return null;
    }
  };

  // Завантажує та перевіряє список бронювань.
  const readBookings = () => {
    const storedValue = localStorage.getItem('cz_bookings');
    if (!storedValue) return [];
    const bookings = JSON.parse(storedValue);
    if (!Array.isArray(bookings)) {
      throw new TypeError('cz_bookings має містити масив.');
    }
    return bookings;
  };

  // Форматує дату для відображення в особистому кабінеті.
  const formatDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value || '—';
    }
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  };

  // Повертає назву зони або зрозуміле резервне значення.
  const zoneName = (zone) => zoneNames[zone] || zone || '—';
  // Форматує перелік місць бронювання.
  const placesText = (places) => Array.isArray(places) && places.length
    ? places.join(', ')
    : '—';
  // Об’єднує дату й час для короткого відображення.
  const bookingDateTime = (booking) => {
    const date = formatDate(booking?.date);
    return `${date}${booking?.time ? `, ${booking.time}` : ''}`;
  };

  // Заповнює інформацію про найближче бронювання.
  const setNearestBooking = (booking) => {
    document.querySelector('#nearest-zone').textContent = zoneName(booking?.zone);
    document.querySelector('#nearest-datetime').textContent = bookingDateTime(booking);
    document.querySelector('#nearest-places').textContent = placesText(booking?.places);
    document.querySelector('#nearest-sum').textContent = Number.isFinite(booking?.sum)
      ? `${booking.sum} грн`
      : '—';
    document.querySelector('#nearest-status').textContent = booking?.status || '—';

    const bookingUrl = new URL('index.html', window.location.href);
    if (booking?.zone) bookingUrl.searchParams.set('zone', booking.zone);
    bookingUrl.hash = 'booking-form';
    bookAgain.href = bookingUrl.href;
  };

  // Створює елемент історії для одного бронювання.
  const addHistoryEntry = (booking) => {
    const item = document.createElement('li');
    item.className = 'rounded-xl border border-[#5A6488] bg-[#0A0E1A] p-4 md:p-6';

    const heading = document.createElement('h3');
    heading.className = 'mb-4 font-[family-name:var(--font-heading)] text-xl font-bold text-[#EAF0FF]';
    heading.textContent = booking?.number || 'Бронювання';
    item.append(heading);

    const details = document.createElement('dl');
    details.className = 'grid grid-cols-1 gap-3 text-sm sm:grid-cols-2';
    const rows = [
      ['Зона', zoneName(booking?.zone)],
      ['Дата й час', bookingDateTime(booking || {})],
      ['Місця', placesText(booking?.places)],
      ['Сума', Number.isFinite(booking?.sum) ? `${booking.sum} грн` : '—'],
      ['Статус', booking?.status || '—'],
    ];

    rows.forEach(([label, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      term.className = 'text-[#9AA6C7]';
      term.textContent = label;
      const description = document.createElement('dd');
      description.className = 'mt-1 text-[#EAF0FF]';
      description.textContent = value;
      row.append(term, description);
      details.append(row);
    });

    item.append(details);
    historyList.append(item);
  };

  // Перемальовує журнал лише після зміни користувача або бронювань.
  const showBookings = () => {
    historyList.replaceChildren();
    nearestContent.hidden = true;
    nearestEmpty.hidden = true;
    nearestError.hidden = true;
    historyEmpty.hidden = true;
    historyError.hidden = true;

    let bookings;
    try {
      bookings = readBookings();
    } catch (error) {
      console.error('Не вдалося прочитати cz_bookings.', error);
      nearestError.hidden = false;
      historyError.hidden = false;
      return false;
    }

    if (!bookings.length) {
      nearestEmpty.hidden = false;
      historyEmpty.hidden = false;
      return true;
    }

    const latestBooking = bookings[bookings.length - 1];
    setNearestBooking(latestBooking);
    nearestContent.hidden = false;

    bookings
      .map((booking, index) => ({ booking, index, createdAt: Date.parse(booking?.createdAt) }))
      .sort((a, b) => {
        if (Number.isFinite(a.createdAt) && Number.isFinite(b.createdAt)) {
          return b.createdAt - a.createdAt || b.index - a.index;
        }
        if (Number.isFinite(a.createdAt)) return -1;
        if (Number.isFinite(b.createdAt)) return 1;
        return b.index - a.index;
      })
      .forEach(({ booking }) => addHistoryEntry(booking));
    return true;
  };

  // Оновлює дані акаунта й повторно малює журнал лише за потреби.
  const renderAccount = () => {
    const sessionValue = localStorage.getItem('cz_session');
    const session = readSession(sessionValue);
    const isSignedIn = Boolean(session);
    loginRequired.hidden = isSignedIn;
    accountContent.hidden = !isSignedIn;
    if (!isSignedIn) {
      lastRenderedSessionValue = null;
      lastRenderedBookingsValue = null;
      hasRenderedBookings = false;
      return;
    }

    const firstName = typeof session.firstName === 'string' ? session.firstName : '';
    const lastName = typeof session.lastName === 'string' ? session.lastName : '';
    const phone = typeof session.phone === 'string' ? session.phone : '';
    document.querySelector('#account-greeting').textContent = `Вітаємо, ${firstName || session.name || 'користувачу'}`;
    document.querySelector('#account-first-name').textContent = firstName || '—';
    document.querySelector('#account-last-name').textContent = lastName || '—';
    document.querySelector('#account-phone').textContent = phone || '—';

    const bookingsValue = localStorage.getItem('cz_bookings');
    const shouldRenderBookings = !hasRenderedBookings
      || sessionValue !== lastRenderedSessionValue
      || bookingsValue !== lastRenderedBookingsValue;

    if (shouldRenderBookings && showBookings()) {
      lastRenderedSessionValue = sessionValue;
      lastRenderedBookingsValue = bookingsValue;
      hasRenderedBookings = true;
    }
  };

  topUpButton.addEventListener('click', () => {
    topUpMessage.hidden = false;
  });
  window.addEventListener('cz-auth-change', renderAccount);
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === 'cz_session' || event.key === 'cz_bookings') {
      renderAccount();
    }
  });

  renderAccount();
})();
