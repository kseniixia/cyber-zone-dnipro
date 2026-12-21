// Ініціалізує планувальник після завантаження HTML.
function initializeTournamentPlanner() {
  const form = document.getElementById("tp-form");

  if (!form) {
    console.warn('Планувальник турніру не ініціалізовано: не знайдено форму "#tp-form".');
    return;
  }

  const fields = {
    game: document.getElementById("tp-game"),
    format: document.getElementById("tp-format"),
    teams: document.getElementById("tp-teams"),
    duration: document.getElementById("tp-duration"),
    stations: document.getElementById("tp-stations"),
    start: document.getElementById("tp-start"),
  };

  const selectErrors = {
    game: document.getElementById("tp-error-game"),
    format: document.getElementById("tp-error-format"),
  };

  const results = {
    matches: document.getElementById("tp-result-matches"),
    rounds: document.getElementById("tp-result-rounds"),
    duration: document.getElementById("tp-result-duration"),
    end: document.getElementById("tp-result-end"),
    players: document.getElementById("tp-result-players"),
  };
  const resultsAnnouncement = document.getElementById("tp-results-announcement");

  // Очищає ті результати, для яких наявні DOM-елементи.
  function clearMissingResults(resultElements) {
    Object.values(resultElements).forEach((result) => {
      if (result) {
        result.textContent = "—";
      }
    });
  }

  const numericFields = {
    teams: {
      field: fields.teams,
      error: document.getElementById("tp-error-teams"),
      min: 2,
      max: 32,
      message: "Введіть кількість команд від 2 до 32",
    },
    duration: {
      field: fields.duration,
      error: document.getElementById("tp-error-duration"),
      min: 10,
      max: 120,
      message: "Введіть тривалість матчу від 10 до 120 хв",
    },
    stations: {
      field: fields.stations,
      error: document.getElementById("tp-error-stations"),
      min: 1,
      max: 10,
      message: "Введіть кількість станцій від 1 до 10",
    },
  };

  const startError = document.getElementById("tp-error-start");

  const missingElements = [
    ...Object.entries(fields).map(([name, element]) => [`tp-${name}`, element]),
    ...Object.entries(selectErrors).map(([name, element]) => [
      `tp-error-${name}`,
      element,
    ]),
    ...Object.entries(results).map(([name, element]) => [
      `tp-result-${name}`,
      element,
    ]),
    ["tp-results-announcement", resultsAnnouncement],
    ["tp-error-start", startError],
    ...Object.entries(numericFields).map(([name, { error }]) => [
      `tp-error-${name}`,
      error,
    ]),
  ]
    .filter(([, element]) => !element)
    .map(([id]) => `#${id}`);

  if (missingElements.length > 0) {
    clearMissingResults(results);
    console.warn(
      `Планувальник турніру не ініціалізовано: не знайдено обов’язкові елементи DOM: ${missingElements.join(", ")}.`,
    );
    return;
  }

  fields.start.setAttribute("aria-describedby", "tp-error-start");
  fields.start.setAttribute("aria-invalid", "false");

  const playersPerTeam = {
    cs2: 5,
    dota2: 5,
    "ea-fc-2026": 1,
    "rocket-league": 3,
  };
  const allowedFormats = new Set([
    "single-elimination",
    "round-robin",
  ]);
  const allowedGames = new Set(Object.keys(playersPerTeam));

  // Встановлює задані значення за замовчуванням.
  fields.game.value = "cs2";
  fields.format.value = "single-elimination";
  fields.teams.value = "8";
  fields.duration.value = "30";
  fields.stations.value = "4";
  fields.start.value = "18:00";

  // Форматує хвилини у зрозумілий текст тривалості.
  function formatDuration(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours} год ${minutes} хв`;
  }

  // Рахує матчі й тривалість сітки на вибування по раундах.
  function calculateElimination(teams, matchMinutes, stations) {
    let remainingTeams = teams;
    let matches = 0;
    let rounds = 0;
    let totalMinutes = 0;

    while (remainingTeams > 1) {
      const roundMatches = Math.floor(remainingTeams / 2);

      matches += roundMatches;
      rounds += 1;
      totalMinutes += Math.ceil(roundMatches / stations) * matchMinutes;
      remainingTeams = Math.ceil(remainingTeams / 2);
    }

    return { matches, rounds, totalMinutes };
  }

  // Рахує матчі кругового формату згідно з заданою моделлю розкладу.
  function calculateRoundRobin(teams, matchMinutes, stations) {
    const matches = (teams * (teams - 1)) / 2;
    const rounds = teams % 2 === 0 ? teams - 1 : teams;
    const matchesPerRound = Math.floor(teams / 2);
    const totalMinutes =
      rounds * Math.ceil(matchesPerRound / stations) * matchMinutes;

    return { matches, rounds, totalMinutes };
  }

  // Повертає час завершення та позначку переходу через північ.
  function formatEndTime(startTime, durationMinutes) {
    if (
      typeof startTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      !Number.isFinite(durationMinutes)
    ) {
      return "—";
    }

    const [startHours, startMinutes] = startTime.split(":").map(Number);
    const endMinutes = startHours * 60 + startMinutes + durationMinutes;
    const daysElapsed = Math.floor(endMinutes / 1440);
    const endTime = `${String(Math.floor((endMinutes % 1440) / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
    const dayLabel =
      durationMinutes > 1440
        ? ` (через ${daysElapsed} дн.)`
        : daysElapsed === 1
          ? " (наступного дня)"
          : daysElapsed > 1
            ? ` (через ${daysElapsed} дн.)`
            : "";

    return `${endTime}${dayLabel}`;
  }

  // Перевіряє select і показує помилку, якщо значення не входить до дозволених.
  function validateSelect(field, error, allowedValues, message) {
    const isValid = allowedValues.has(field.value);

    error.textContent = isValid ? "" : message;
    field.setAttribute("aria-invalid", String(!isValid));
    field.classList.toggle("border-[#FF5C7A]", !isValid);

    return isValid;
  }

  // Прибирає застарілий підсумок, якщо введення тимчасово некоректне.
  function clearResults() {
    Object.values(results).forEach((result) => {
      result.textContent = "—";
    });
  }

  // Перевіряє цілочисельні діапазони числових полів і стан їхніх помилок.
  function validateNumericFields() {
    let allValid = true;

    Object.values(numericFields).forEach(({ field, error, min, max, message }) => {
      const value =
        typeof field.value === "string" ? field.value.trim() : "";
      const number = Number(value);
      const isValid =
        value !== "" &&
        Number.isFinite(number) &&
        Number.isSafeInteger(number) &&
        number >= min &&
        number <= max;

      error.textContent = isValid ? "" : message;
      field.setAttribute("aria-invalid", String(!isValid));
      field.classList.toggle("border-[#FF5C7A]", !isValid);

      if (!isValid) {
        allValid = false;
      }
    });

    return allValid;
  }

  // Перевіряє наявність часу початку та стан його поля помилки.
  function validateStartTime() {
    const isValid = fields.start.value !== "" && fields.start.checkValidity();

    startError.textContent = isValid ? "" : "Вкажіть час початку";
    fields.start.setAttribute("aria-invalid", String(!isValid));
    fields.start.classList.toggle("border-[#FF5C7A]", !isValid);

    return isValid;
  }

  // Читає введення, перевіряє його валідність і оновлює результати.
  function updateResults() {
    const numericFieldsValid = validateNumericFields();
    const startTimeValid = validateStartTime();
    const gameValid = validateSelect(
      fields.game,
      selectErrors.game,
      allowedGames,
      "Оберіть гру зі списку.",
    );
    const formatValid = validateSelect(
      fields.format,
      selectErrors.format,
      allowedFormats,
      "Оберіть формат турніру зі списку.",
    );
    const otherFieldsValid = [
      fields.teams,
      fields.duration,
      fields.stations,
    ].every((field) => field.checkValidity());

    if (
      !numericFieldsValid ||
      !gameValid ||
      !formatValid ||
      !otherFieldsValid ||
      !startTimeValid
    ) {
      clearResults();
      return;
    }

    const game = fields.game.value;
    const format = fields.format.value;
    const teams = Number(fields.teams.value);
    const matchMinutes = Number(fields.duration.value);
    const stations = Number(fields.stations.value);
    const teamSize = playersPerTeam[game];

    if (
      !Number.isFinite(teams) ||
      !Number.isFinite(matchMinutes) ||
      !Number.isFinite(stations) ||
      !Number.isSafeInteger(teams) ||
      !Number.isSafeInteger(matchMinutes) ||
      !Number.isSafeInteger(stations) ||
      teams < 2 ||
      teams > 32 ||
      matchMinutes < 10 ||
      matchMinutes > 120 ||
      stations < 1 ||
      stations > 10 ||
      !teamSize
    ) {
      clearResults();
      return;
    }

    const tournament =
      format === "single-elimination"
        ? calculateElimination(teams, matchMinutes, stations)
        : calculateRoundRobin(teams, matchMinutes, stations);

    results.matches.textContent = String(tournament.matches);
    results.rounds.textContent = String(tournament.rounds);
    results.duration.textContent = formatDuration(tournament.totalMinutes);
    results.end.textContent = startTimeValid
      ? formatEndTime(fields.start.value, tournament.totalMinutes)
      : "—";
    results.players.textContent = String(teams * teamSize);
  }

  // Оголошує короткий підсумок після завершення зміни поля.
  function announceResults() {
    const message = results.matches.textContent === "—"
      ? "Розклад не розраховано. Перевірте введені дані."
      : `Розклад оновлено: матчів ${results.matches.textContent}, раундів ${results.rounds.textContent}, завершення ${results.end.textContent}.`;

    if (resultsAnnouncement.textContent !== message) {
      resultsAnnouncement.textContent = message;
    }
  }

  // Перераховує віджет одразу під час введення та після підтвердження зміни.
  Object.values(fields).forEach((field) => {
    field.addEventListener("input", updateResults);
    field.addEventListener("change", () => {
      updateResults();
      announceResults();
    });
  });

  updateResults();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeTournamentPlanner, {
    once: true,
  });
} else {
  initializeTournamentPlanner();
}