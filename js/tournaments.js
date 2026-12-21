(() => {
  const dialog = document.querySelector('#tournament-registration-dialog');
  const form = document.querySelector('#tournament-registration-form');
  const title = document.querySelector('#tournament-dialog-title');
  const successMessage = document.querySelector('#tournament-success');
  const formError = document.querySelector('#tournament-form-error');
  const nickname = document.querySelector('#tournament-nickname');
  const participantName = document.querySelector('#tournament-name');
  const phone = document.querySelector('#tournament-phone');
  let selectedTournament = '';
  let selectedGame = '';

  // Завантажує та перевіряє збережені заявки на турніри.
  const readEntries = () => {
    const storedValue = localStorage.getItem('cz_tournaments');
    if (!storedValue) return [];
    const entries = JSON.parse(storedValue);
    if (!Array.isArray(entries)) {
      throw new TypeError('cz_tournaments має містити масив.');
    }
    return entries;
  };

  // Заповнює дані учасника зі збереженої сесії.
  const prefillParticipant = () => {
    const storedSession = localStorage.getItem('cz_session');
    if (!storedSession) return;

    try {
      const session = JSON.parse(storedSession);
      if (!session || typeof session !== 'object') return;
      const name = session.name
        || [session.firstName, session.lastName].filter((part) => typeof part === 'string' && part).join(' ');
      if (typeof name === 'string') participantName.value = name;
      if (typeof session.phone === 'string') phone.value = session.phone;
    } catch (error) {
      console.error('Не вдалося прочитати cz_session для заявки на турнір.', error);
    }
  };

  // Відкриває форму заявки для вибраного турніру.
  document.querySelectorAll('[data-tournament-open]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedTournament = button.dataset.tournamentName || '';
      selectedGame = button.closest('article')?.querySelector('p')?.textContent.trim() || '';
      title.textContent = selectedTournament
        ? `Реєстрація: ${selectedTournament}`
        : 'Реєстрація на турнір';
      form.reset();
      form.hidden = false;
      successMessage.hidden = true;
      formError.hidden = true;
      prefillParticipant();
      dialog.showModal();
      nickname.focus();
    });
  });

  document.querySelector('#close-tournament-dialog').addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Перевіряє та зберігає заявку учасника.
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    formError.hidden = true;
    if (!form.reportValidity()) return;

    let entries;
    try {
      entries = readEntries();
    } catch (error) {
      console.error('Не вдалося прочитати cz_tournaments.', error);
      formError.textContent = 'Не вдалося завантажити збережені заявки. Спробуйте пізніше.';
      formError.hidden = false;
      return;
    }

    const entry = {
      tournament: selectedTournament,
      game: selectedGame,
      nickname: nickname.value.trim(),
      name: participantName.value.trim(),
      team: form.elements.team.value.trim(),
      phone: phone.value,
      createdAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem('cz_tournaments', JSON.stringify([...entries, entry]));
    } catch (error) {
      console.error('Не вдалося зберегти заявку в cz_tournaments.', error);
      formError.textContent = 'Не вдалося зберегти заявку в цьому браузері. Спробуйте ще раз.';
      formError.hidden = false;
      return;
    }

    form.hidden = true;
    successMessage.hidden = false;
    successMessage.focus();
  });
})();
