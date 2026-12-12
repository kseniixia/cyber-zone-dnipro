// Перевіряє форму після завантаження розмітки.
function initializeFeedbackValidation() {
  const form = document.getElementById("feedbackForm");

  if (!form) {
    console.error('Форму з id="feedbackForm" не знайдено.');
    return;
  }

  const successModal = document.getElementById("successModal");
  const closeModalButton = document.getElementById("closeModal");
  const submitButton = form.querySelector('[type="submit"]');

  if (
    !successModal ||
    typeof successModal.showModal !== "function" ||
    !closeModalButton ||
    !submitButton
  ) {
    console.error("Не знайдено модальне вікно або необхідні кнопки форми.");
    return;
  }

  const fields = {
    username: document.getElementById("username"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    message: document.getElementById("message"),
    agreement: document.getElementById("agreement"),
  };

  const missingFields = Object.entries(fields)
    .filter(([, field]) => !field || !form.contains(field))
    .map(([name]) => name);

  if (missingFields.length > 0) {
    console.error(`У формі відсутні поля: ${missingFields.join(", ")}.`);
    return;
  }

  const validationRules = [
    {
      field: fields.username,
      validate: validateUsername,
      message: "Ім’я має містити від 2 до 50 символів.",
    },
    {
      field: fields.email,
      validate: validateEmail,
      message: "Вкажіть адресу у форматі name@example.com.",
    },
    {
      field: fields.phone,
      validate: validatePhone,
      message: "Номер має містити +380 і 9 цифр без пробілів.",
    },
    {
      field: fields.message,
      validate: validateMessage,
      message: "Повідомлення має містити від 10 до 1000 символів.",
    },
    {
      field: fields.agreement,
      validate: validateAgreement,
      message: "Щоб надіслати форму, підтвердьте згоду з політикою конфіденційності.",
    },
  ];

  const validatedFields = new WeakSet();

  // Вимикає браузерну перевірку, щоб завжди виконувалась наша валідація.
  form.noValidate = true;
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const invalidRules = validationRules.filter((rule) => {
      validatedFields.add(rule.field);
      return !validateField(rule);
    });

    if (invalidRules.length > 0) {
      invalidRules[0].field.focus();
      return;
    }

    successModal.showModal();
    closeModalButton.focus();
    form.reset();
    validationRules.forEach(resetFieldState);
  });

  closeModalButton.addEventListener("click", () => {
    successModal.close();
  });

  successModal.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && successModal.open) {
      event.preventDefault();
      successModal.close();
    }
  });

  successModal.addEventListener("close", () => {
    submitButton.focus();
  });

  validationRules.forEach((rule) => {
    resetFieldState(rule);

    if (rule.field.type === "checkbox") {
      rule.field.addEventListener("change", () => {
        validatedFields.add(rule.field);
        validateField(rule);
      });
    } else {
      rule.field.addEventListener("input", () => {
        if (validatedFields.has(rule.field)) {
          validateField(rule);
        }
      });
    }

    rule.field.addEventListener("blur", () => {
      validatedFields.add(rule.field);
      validateField(rule);
    });
  });

  submitButton.disabled = false;

  // Перевіряє ім’я після видалення крайових пробілів і дотримання ліміту.
  function validateUsername(field) {
    const length = field.value.trim().length;
    return length >= 2 && length <= 50;
  }

  // Перевіряє формат email після видалення пробілів на початку й у кінці.
  function validateEmail(field) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
  }

  // Вимагає +380 і рівно дев’ять цифр без розділювачів.
  function validatePhone(field) {
    return /^\+380[0-9]{9}$/.test(field.value);
  }

  // Перевіряє довжину повідомлення без крайових пробілів і дотримання ліміту.
  function validateMessage(field) {
    const length = field.value.trim().length;
    return length >= 10 && length <= 1000;
  }

  // Згода є коректною лише тоді, коли чекбокс позначений.
  function validateAgreement(field) {
    return field.checked;
  }

  // Показує помилку або позначає поле як успішно перевірене.
  function validateField(rule) {
    const { field, validate, message } = rule;
    const isValid = validate(field);
    const errorElement = getErrorElement(field);

    const nextMessage = isValid ? "" : message;

    if (errorElement.textContent !== nextMessage) {
      errorElement.textContent = nextMessage;
    }

    errorElement.hidden = isValid;
    errorElement.classList.toggle("hidden", isValid);
    field.setAttribute("aria-invalid", String(!isValid));
    field.dataset.validationState = isValid ? "success" : "error";
    field.classList.toggle("border-[#FF5C7A]", !isValid);
    field.classList.toggle("border-[#3DDC97]", isValid);

    return isValid;
  }

  // Повертає поле й повідомлення про помилку до початкового стану.
  function resetFieldState(rule) {
    const { field } = rule;
    const errorElement = getErrorElement(field);

    errorElement.textContent = "";
    errorElement.hidden = true;
    errorElement.classList.add("hidden");
    field.setAttribute("aria-invalid", "false");
    delete field.dataset.validationState;
    validatedFields.delete(field);
    field.classList.remove("border-[#FF5C7A]", "border-[#3DDC97]");
  }

  // Переюзує наявний елемент помилки або додає його під відповідним полем.
  function getErrorElement(field) {
    const errorId = `${field.id}-error`;
    let errorElement = document.getElementById(errorId);

    if (!errorElement || !form.contains(errorElement)) {
      errorElement = document.createElement("p");
      errorElement.id = errorId;
      errorElement.className = "mt-1 text-sm text-[#FF5C7A]";
      errorElement.setAttribute("aria-live", "polite");
      errorElement.hidden = true;

      const label = form.querySelector(`label[for="${field.id}"]`);
      const insertionPoint =
        field.type === "checkbox" && label ? label : field;

      insertionPoint.insertAdjacentElement("afterend", errorElement);
    }

    const describedBy = new Set(
      (field.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(Boolean),
    );
    describedBy.add(errorId);
    field.setAttribute("aria-describedby", [...describedBy].join(" "));

    return errorElement;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeFeedbackValidation, {
    once: true,
  });
} else {
  initializeFeedbackValidation();
}