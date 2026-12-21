// Ініціалізує кроки бронювання та їхню взаємодію.
const initializeBookingWidget = () => {
  const form = document.querySelector('#booking-form');
  const zone = form.elements.zone;
  const bookingDate = form.elements.date;
  const startTime = form.elements.time;
  const duration = form.elements.duration;
  const seats = form.elements.seats;
  const total = document.querySelector('#booking-estimate-total');
  const breakdown = document.querySelector('#booking-estimate-breakdown');
  const stepCount = document.querySelector('#booking-step-count');
  const stepTitle = document.querySelector('#booking-step-title');
  const progressHeader = document.querySelector('#booking-progress');
  const parametersStep = document.querySelector('#booking-step-parameters');
  const mapStep = document.querySelector('#booking-step-map');
  const confirmationStep = document.querySelector('#booking-step-confirmation');
  const successStep = document.querySelector('#booking-success');
  const confirmationForm = document.querySelector('#confirmation-form');
  const seatGrid = document.querySelector('#seat-grid');
  const seatButtonTemplate = document.querySelector('#seat-button-template');
  const seatSummary = document.querySelector('#seat-selection-summary');
  const seatMessage = document.querySelector('#seat-selection-message');
  const mapTotal = document.querySelector('#booking-map-total');
  const confirmButton = document.querySelector('#to-confirm');
  const confirmationTotal = document.querySelector('#confirmation-total');
  const saveError = document.querySelector('#confirmation-save-error');
  const selectedSeats = new Set();
  const occupiedRanges = [[4, 10], [15, 21], [25, 30], [33, 40], [43, 50]];
  const seatClasses = {
    free: ['border-[#5A6488]', 'bg-[#0A0E1A]', 'text-[#EAF0FF]', 'hover:border-[#B79BFF]'],
    occupied: ['border-[#5A6488]', 'bg-[#5A6488]', 'text-[#EAF0FF]'],
    selected: ['border-[#7B2FFF]', 'bg-[#7B2FFF]', 'text-white'],
  };
  const barServices = {
    snacks: { name: 'Снеки', price: 110 },
    lemonade: { name: 'Лимонад', price: 60 },
    energy: { name: 'Енергетик', price: 85 },
    brownie: { name: 'Брауні', price: 70 },
  };
  const serviceQuantities = Object.fromEntries(
    Object.keys(barServices).map((serviceId) => [serviceId, 0]),
  );
  const serviceTotal = document.querySelector('#summary-services');
  const cabinetDialog = document.querySelector('#booking-cabinet-dialog');
  const cabinetList = document.querySelector('#booking-cabinet-list');
  const cabinetEmpty = document.querySelector('#booking-cabinet-empty');
  const cabinetError = document.querySelector('#booking-cabinet-error');

  const today = new Date();
  bookingDate.min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  // Підставляє лише допустимі значення, передані калькулятором.
  const query = new URLSearchParams(window.location.search);
  const setSelectFromQuery = (select, value) => {
    if ([...select.options].some((option) => option.value === value)) {
      select.value = value;
    }
  };

  setSelectFromQuery(zone, query.get('zone') || '');
  setSelectFromQuery(duration, query.get('duration') || '');

  const dateValue = query.get('date') || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue) && dateValue >= bookingDate.min) {
    bookingDate.value = dateValue;
    if (bookingDate.value !== dateValue) bookingDate.value = '';
  }

  const seatsValue = Number(query.get('seats'));
  if (Number.isInteger(seatsValue) && seatsValue >= 1 && seatsValue <= 8) {
    seats.value = String(seatsValue);
  }
  let requiredSeatsAtSelection = Number(seats.value);

  const customerName = document.querySelector('#customer-name');
  const customerPhone = document.querySelector('#customer-phone');
  const customerEmail = document.querySelector('#customer-email');
  const wishes = document.querySelector('#booking-wishes');
  const wishesCount = document.querySelector('#booking-wishes-count');

  const sessionValue = localStorage.getItem('cz_session');
  if (sessionValue) {
    try {
      const session = JSON.parse(sessionValue);
      const sessionName = session.name
        || [session.firstName, session.lastName].filter(Boolean).join(' ');
      if (typeof sessionName === 'string') customerName.value = sessionName;
      if (typeof session.phone === 'string') customerPhone.value = session.phone;
    } catch (error) {
      console.error('Не вдалося прочитати сесію користувача з localStorage.', error);
    }
  }

  const { prices, zoneNames, seatLabel } = window.CyberZoneShared;

  // Перевіряє, чи зайняте місце за його номером.
  const isOccupied = (seatNumber) => occupiedRanges.some(
    ([start, end]) => seatNumber >= start && seatNumber <= end,
  );

  // Оновлює класи та доступний стан кнопки місця.
  const setSeatState = (button, state) => {
    const previousState = button.dataset.state;
    if (previousState) {
      button.classList.remove(...seatClasses[previousState]);
    }
    button.classList.add(...seatClasses[state]);
    button.dataset.state = state;
    button.setAttribute('aria-label', `Місце ${button.dataset.seatNumber}, ${
      state === 'occupied' ? 'зайняте' : state === 'selected' ? 'обране' : 'вільне'
    }`);

    if (state === 'occupied') {
      button.removeAttribute('aria-pressed');
    } else {
      button.setAttribute('aria-pressed', String(state === 'selected'));
    }
  };

  // Створює схему місць із поточним станом кожного місця.
  const renderSeatGrid = () => {
    seatGrid.replaceChildren();
    for (let seatNumber = 1; seatNumber <= 50; seatNumber += 1) {
      const button = seatButtonTemplate.content.firstElementChild.cloneNode(true);
      button.type = 'button';
      button.textContent = String(seatNumber);
      button.dataset.seatNumber = String(seatNumber);
      button.dataset.state = 'free';
      seatGrid.append(button);
      setSeatState(button, isOccupied(seatNumber)
        ? 'occupied'
        : selectedSeats.has(seatNumber) ? 'selected' : 'free');
    }
  };

  // Повертає вибрані місця у зростальному порядку.
  const selectedSeatNumbers = () => [...selectedSeats].sort((a, b) => a - b);

  // Оновлює вибрані місця, загальну суму й доступність переходу.
  const updateSeatSummary = () => {
    const selected = selectedSeatNumbers();
    const count = selected.length;
    const requiredCount = Number(seats.value);
    const hourlyPrice = prices[zone.value];
    const hours = Number(duration.value);
    const validHours = Number.isInteger(hours) && hours >= 1;

    seatSummary.textContent = `Обрано: ${selected.length ? selected.join(', ') : '—'} · ${count} ${seatLabel(count)}`;
    confirmButton.disabled = !Number.isInteger(requiredCount)
      || requiredCount < 1
      || requiredCount > 8
      || count !== requiredCount;

    if (!hourlyPrice || !validHours || (zone.value !== 'lounge' && count === 0)) {
      mapTotal.textContent = '— грн';
      return;
    }

    const multiplier = zone.value === 'lounge' ? 1 : count;
    mapTotal.textContent = `${hourlyPrice * hours * multiplier} грн`;
  };

  // Обчислює суму бронювання або повертає null для некоректних параметрів.
  const calculateBookingTotal = () => {
    const hourlyPrice = prices[zone.value];
    const hours = Number(duration.value);
    const seatCount = Number(seats.value);
    const validSeats = Number.isInteger(seatCount) && seatCount >= 1 && seatCount <= 8;

    if (!hourlyPrice || !Number.isInteger(hours) || hours < 1 || !validSeats) return null;
    return hourlyPrice * hours * (zone.value === 'lounge' ? 1 : seatCount);
  };

  // Форматує дату бронювання для підтвердження.
  const formatDate = (value) => {
    if (!value) return '—';
    return new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  };

  // Формує перелік вибраних послуг і їхню вартість.
  const selectedServices = () => Object.entries(barServices)
    .filter(([serviceId]) => serviceQuantities[serviceId] > 0)
    .map(([id, service]) => ({
      id,
      name: service.name,
      quantity: serviceQuantities[id],
      unitPrice: service.price,
      total: serviceQuantities[id] * service.price,
    }));

  // Оновлює підсумок лише з актуальних параметрів бронювання.
  const updateSummary = () => {
    const reservationTotal = calculateBookingTotal();
    const services = selectedServices();
    const servicesCost = services.reduce((sum, service) => sum + service.total, 0);
    const serviceDescription = services.length
      ? services.map((service) => `${service.name} × ${service.quantity} — ${service.total} грн`).join(', ')
      : 'Не обрано';
    const peripheralLabels = [...form.querySelectorAll('input[name="peripherals"]:checked')]
      .map((input) => input.parentElement.querySelector('span').textContent.trim());
    // Повертає підпис вибраного пункту або повідомлення про відсутність вибору.
    const selectedOptionText = (select) => select.value
      ? select.selectedOptions[0].textContent
      : 'Не обрано';
    const characteristics = [
      `Відеокарта: ${selectedOptionText(form.elements.gpu)}`,
      `Монітор: ${selectedOptionText(form.elements.monitor)}`,
      `Оперативна пам’ять: ${selectedOptionText(form.elements.ram)}`,
      `Периферія: ${peripheralLabels.length ? peripheralLabels.join(', ') : 'Не обрано'}`,
    ];
    const payment = confirmationForm.querySelector('input[name="paymentMethod"]:checked');
    const hours = Number(duration.value);
    const seatNumbers = selectedSeatNumbers();

    document.querySelector('#summary-zone').textContent = zoneNames[zone.value] || '—';
    document.querySelector('#summary-datetime').textContent = bookingDate.value
      ? `${formatDate(bookingDate.value)}, ${startTime.value || '—'}`
      : '—';
    document.querySelector('#summary-duration').textContent = hours > 0 ? `${hours} год.` : '—';
    document.querySelector('#summary-seats').textContent = seatNumbers.length
      ? seatNumbers.join(', ')
      : '—';
    document.querySelector('#summary-pc').textContent = characteristics.join(' · ');
    serviceTotal.textContent = serviceDescription;
    document.querySelector('#summary-payment').textContent = payment?.value === 'online'
      ? 'Онлайн'
      : 'На ресепшені';
    confirmationTotal.textContent = reservationTotal === null
      ? '— грн'
      : `${reservationTotal + servicesCost} грн`;
  };

  // Оновлює вартість і пояснення в блоці параметрів.
  const updateTotal = () => {
    const bookingTotal = calculateBookingTotal();
    if (bookingTotal === null) {
      total.textContent = '— грн';
      breakdown.textContent = !zone.value
        ? 'Оберіть зону.'
        : 'Оберіть тривалість і кількість місць.';
      return;
    }

    const hours = Number(duration.value);
    const seatCount = Number(seats.value);
    total.textContent = `${bookingTotal} грн`;
    breakdown.textContent = zone.value === 'lounge'
      ? `Лаунж: ${hours} год × ${prices[zone.value]} грн за всю зону`
      : `${seatCount} ${seatLabel(seatCount)} × ${hours} год × ${prices[zone.value]} грн`;
  };

  // Перераховує вартість, вибір місць і підсумок бронювання.
  const updateEstimates = () => {
    updateTotal();
    updateSeatSummary();
    updateSummary();
  };

  // Перемикає крок форми та фокусує перший потрібний елемент.
  const showStep = (step) => {
    parametersStep.hidden = step !== 1;
    mapStep.hidden = step !== 2;
    confirmationStep.hidden = step !== 3;
    successStep.hidden = true;
    progressHeader.hidden = false;
    stepCount.textContent = `Крок ${step} з 3`;
    stepTitle.textContent = ['Параметри', 'Оберіть місця', 'Підтвердження'][step - 1];

    if (step === 1) zone.focus();
    else if (step === 2) {
      seatGrid.querySelector('button[aria-pressed="true"], button:not([data-state="occupied"])')?.focus();
    } else customerName.focus();
  };

  // Оновлює кількість і доступність кнопок для однієї послуги.
  const updateServiceControls = (serviceId) => {
    const quantity = serviceQuantities[serviceId];
    document.querySelector(`#service-${serviceId}-quantity`).textContent = String(quantity);
    confirmationForm.querySelector(`[data-service-decrease="${serviceId}"]`).disabled = quantity === 0;
    confirmationForm.querySelector(`[data-service-increase="${serviceId}"]`).disabled = quantity === 5;
  };

  // Синхронізує кнопки послуг і підсумок замовлення.
  const renderServiceTotals = () => {
    Object.keys(barServices).forEach(updateServiceControls);
    updateSummary();
  };

  // Завантажує та перевіряє збережені бронювання.
  const loadBookings = () => {
    const storedValue = localStorage.getItem('cz_bookings');
    if (!storedValue) return [];
    const bookings = JSON.parse(storedValue);
    if (!Array.isArray(bookings)) {
      throw new TypeError('cz_bookings має містити масив.');
    }
    return bookings;
  };

  // Створює номер, якого ще немає серед бронювань.
  const createBookingNumber = (bookings) => {
    const existingNumbers = new Set(bookings.map((booking) => booking?.number));
    const start = Math.floor(Math.random() * 9000);
    for (let offset = 0; offset < 9000; offset += 1) {
      const number = `CZ-${1000 + ((start + offset) % 9000)}`;
      if (!existingNumbers.has(number)) return number;
    }
    return null;
  };

  // Показує зрозумілу помилку збереження та записує деталі в консоль.
  const showSaveError = (message, error) => {
    console.error(message, error);
    saveError.textContent = 'Не вдалося зберегти бронювання в цьому браузері. Дані не було втрачено; спробуйте ще раз.';
    saveError.hidden = false;
  };

  // Показує сторінку успішного бронювання.
  const showSuccess = (booking) => {
    progressHeader.hidden = true;
    parametersStep.hidden = true;
    mapStep.hidden = true;
    confirmationStep.hidden = true;
    successStep.hidden = false;

    document.querySelector('#success-booking-number').textContent = booking.number;
    document.querySelector('#success-booking-details').textContent = [
      zoneNames[booking.zone],
      `${formatDate(booking.date)}, ${booking.time}`,
      `${booking.duration} год.`,
      `місця ${booking.places.join(', ')}`,
    ].join(' · ');
    document.querySelector('#success-services').textContent = booking.services.length
      ? booking.services.map((service) => `${service.name} × ${service.quantity}`).join(', ')
      : 'Не обрано';
    document.querySelector('#success-total').textContent = `${booking.sum} грн`;
    document.querySelector('#booking-success-title').focus();
  };

  // Показує збережені бронювання в особистому кабінеті.
  const renderCabinet = () => {
    cabinetList.replaceChildren();
    cabinetError.hidden = true;
    cabinetEmpty.hidden = true;

    let bookings;
    try {
      bookings = loadBookings();
    } catch (error) {
      console.error('Не вдалося прочитати бронювання з localStorage.', error);
      cabinetError.textContent = 'Не вдалося завантажити збережені бронювання.';
      cabinetError.hidden = false;
      return;
    }

    if (!bookings.length) {
      cabinetEmpty.hidden = false;
      return;
    }

    bookings.forEach((booking) => {
      const item = document.createElement('li');
      item.className = 'rounded-xl border border-[#5A6488] bg-[#0A0E1A] p-4';
      const number = document.createElement('p');
      number.className = 'font-semibold text-[#EAF0FF]';
      number.textContent = booking?.number || 'Бронювання';
      const details = document.createElement('p');
      details.className = 'mt-2 text-sm text-[#9AA6C7]';
      details.textContent = [
        zoneNames[booking?.zone] || booking?.zone || '—',
        booking?.date ? formatDate(booking.date) : '—',
        booking?.time || '—',
        Array.isArray(booking?.places) ? `місця ${booking.places.join(', ')}` : '',
        Number.isFinite(booking?.sum) ? `${booking.sum} грн` : '—',
        booking?.status || '—',
      ].filter(Boolean).join(' · ');
      item.append(number, details);
      cabinetList.append(item);
    });
  };

  const estimateFields = new Set([zone, duration, seats]);
  const summaryFields = new Set([
    bookingDate,
    startTime,
    form.elements.gpu,
    form.elements.monitor,
    form.elements.ram,
    ...form.querySelectorAll('input[name="peripherals"]'),
    ...confirmationForm.querySelectorAll('input[name="paymentMethod"]'),
  ]);
  const lastFieldValues = new WeakMap();
  const observedFields = [...estimateFields, ...summaryFields];

  observedFields.forEach((field) => {
    lastFieldValues.set(
      field,
      field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value,
    );
  });

  // Ігнорує поля, що не впливають на підсумок, і прибирає дубль подій.
  const updateForChangedField = (event) => {
    const field = event.target;
    if (!estimateFields.has(field) && !summaryFields.has(field)) return;

    const value = field.type === 'checkbox' || field.type === 'radio'
      ? field.checked
      : field.value;
    if (lastFieldValues.get(field) === value) return;
    lastFieldValues.set(field, value);

    if (estimateFields.has(field)) updateEstimates();
    else updateSummary();
  };

  form.addEventListener('input', updateForChangedField);
  form.addEventListener('change', updateForChangedField);
  confirmationForm.addEventListener('input', updateForChangedField);
  confirmationForm.addEventListener('change', updateForChangedField);

  confirmationForm.addEventListener('input', (event) => {
    if (event.target === wishes) {
      wishesCount.textContent = `${wishes.value.length}/500`;
    }
  });
  confirmationForm.addEventListener('click', (event) => {
    const button = event.target.closest('[data-service-increase], [data-service-decrease]');
    if (!button) return;
    const serviceId = button.dataset.serviceIncrease || button.dataset.serviceDecrease;
    const delta = button.hasAttribute('data-service-increase') ? 1 : -1;
    serviceQuantities[serviceId] = Math.max(0, Math.min(5, serviceQuantities[serviceId] + delta));
    renderServiceTotals();
  });

  seats.addEventListener('change', () => {
    const requestedSeats = Number(seats.value);
    if (requestedSeats !== requiredSeatsAtSelection) {
      selectedSeats.clear();
      requiredSeatsAtSelection = requestedSeats;
      seatMessage.textContent = 'Кількість місць змінено. Оберіть місця заново.';
      renderSeatGrid();
      updateSeatSummary();
      updateSummary();
    }
  });

  seatGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-seat-number]');
    if (!button) return;

    const seatNumber = Number(button.dataset.seatNumber);
    if (isOccupied(seatNumber)) {
      seatMessage.textContent = 'Це місце зайняте';
      return;
    }

    if (selectedSeats.has(seatNumber)) {
      selectedSeats.delete(seatNumber);
    } else if (selectedSeats.size >= Number(seats.value)) {
      seatMessage.textContent = 'Ви вже обрали максимум місць';
      return;
    } else {
      selectedSeats.add(seatNumber);
    }

    seatMessage.textContent = '';
    setSeatState(button, selectedSeats.has(seatNumber) ? 'selected' : 'free');
    updateSeatSummary();
    updateSummary();
  });

  document.querySelector('#to-map').addEventListener('click', () => {
    if (form.reportValidity()) showStep(2);
  });
  document.querySelector('#back-to-parameters').addEventListener('click', () => showStep(1));
  confirmButton.addEventListener('click', () => {
    if (!confirmButton.disabled) showStep(3);
  });
  document.querySelector('#back-to-map').addEventListener('click', () => showStep(2));

  confirmationForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveError.hidden = true;
    if (!confirmationForm.reportValidity()) return;

    const bookingSum = calculateBookingTotal();
    if (bookingSum === null || selectedSeats.size !== Number(seats.value)) {
      showStep(2);
      seatMessage.textContent = 'Перевірте параметри й оберіть потрібну кількість місць.';
      return;
    }

    let bookings;
    try {
      bookings = loadBookings();
    } catch (error) {
      showSaveError('Не вдалося прочитати наявні бронювання з localStorage.', error);
      return;
    }

    const number = createBookingNumber(bookings);
    if (!number) {
      saveError.textContent = 'Не вдалося створити унікальний номер бронювання. Спробуйте ще раз.';
      saveError.hidden = false;
      return;
    }

    const services = selectedServices();
    const serviceSum = services.reduce((sum, service) => sum + service.total, 0);
    const payment = confirmationForm.querySelector('input[name="paymentMethod"]:checked');
    const booking = {
      number,
      zone: zone.value,
      date: bookingDate.value,
      time: startTime.value,
      duration: Number(duration.value),
      places: selectedSeatNumbers(),
      services,
      sum: bookingSum + serviceSum,
      status: 'Очікує підтвердження',
      createdAt: new Date().toISOString(),
      contact: {
        name: customerName.value.trim(),
        phone: customerPhone.value,
        email: customerEmail.value.trim(),
      },
      wishes: wishes.value.trim(),
      characteristics: {
        gpu: form.elements.gpu.value,
        monitor: form.elements.monitor.value,
        ram: form.elements.ram.value,
        peripherals: [...form.querySelectorAll('input[name="peripherals"]:checked')]
          .map((input) => input.value),
      },
      payment: payment?.value || 'reception',
    };

    try {
      localStorage.setItem('cz_bookings', JSON.stringify([...bookings, booking]));
    } catch (error) {
      showSaveError('Не вдалося зберегти бронювання в localStorage.', error);
      return;
    }
    showSuccess(booking);
  });

  document.querySelector('#open-booking-cabinet').addEventListener('click', () => {
    renderCabinet();
    cabinetDialog.showModal();
  });
  document.querySelector('#close-booking-cabinet').addEventListener('click', () => {
    cabinetDialog.close();
  });
  cabinetDialog.addEventListener('click', (event) => {
    if (event.target === cabinetDialog) cabinetDialog.close();
  });

  wishesCount.textContent = `${wishes.value.length}/500`;
  Object.keys(barServices).forEach(updateServiceControls);
  renderSeatGrid();
  updateEstimates();
};

// Відкладає побудову віджета до наближення або переходу до бронювання.
(() => {
  let initialized = false;
  let observer;
  const bookingForm = document.querySelector('#booking-form');
  if (!bookingForm) return;

  // Гарантує одноразову ініціалізацію віджета.
  const initializeOnce = () => {
    if (initialized) return;
    initialized = true;
    observer?.disconnect();
    initializeBookingWidget();
  };

  // Перевіряє, чи веде посилання на калькулятор або бронювання.
  const isBookingDestination = (url) => (
    url.origin === window.location.origin
    && ['#calculator', '#booking-form'].includes(url.hash)
  );

  // Ініціалізує віджет, якщо поточний URL веде до бронювання.
  const initializeFromCurrentLocation = () => {
    if (isBookingDestination(new URL(window.location.href))) {
      initializeOnce();
    }
  };

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented
      || event.button !== 0
      || event.metaKey
      || event.ctrlKey
      || event.shiftKey
      || event.altKey
    ) {
      return;
    }

    const link = event.target instanceof Element
      ? event.target.closest('a[href]')
      : null;
    if (!link || (link.target && link.target !== '_self')) return;

    if (isBookingDestination(new URL(link.href, window.location.href))) {
      initializeOnce();
    }
  }, true);

  document.addEventListener('submit', (event) => {
    if (event.target instanceof HTMLFormElement && event.target.matches('#calculator form')) {
      initializeOnce();
    }
  }, true);
  window.addEventListener('hashchange', initializeFromCurrentLocation);

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        initializeOnce();
      }
    }, { rootMargin: '300px 0px' });
    observer.observe(bookingForm.closest('#booking-step-parameters') || bookingForm);
  } else {
    initializeOnce();
  }

  initializeFromCurrentLocation();
})();
