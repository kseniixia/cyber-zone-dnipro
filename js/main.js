const SWIPER_CSS_URL = 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css';
const SWIPER_JS_URL = 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js';
const FANCYBOX_CSS_URL = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.css';
const FANCYBOX_JS_URL = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.umd.js';
const TYPED_JS_URL = 'https://cdn.jsdelivr.net/npm/typed.js@2.0.12';
const loadedResources = new Map();

// Асинхронно завантажує та кешує зовнішній скрипт.
function loadScript(url) {
  if (!loadedResources.has(url)) {
    loadedResources.set(url, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', () => reject(new Error(`Unable to load script: ${url}`)), { once: true });
      document.head.append(script);
    }));
  }

  return loadedResources.get(url);
}

// Асинхронно завантажує та кешує таблицю стилів.
function loadStylesheet(url) {
  if (!loadedResources.has(url)) {
    loadedResources.set(url, new Promise((resolve, reject) => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = url;
      stylesheet.addEventListener('load', resolve, { once: true });
      stylesheet.addEventListener('error', () => reject(new Error(`Unable to load stylesheet: ${url}`)), { once: true });
      document.head.append(stylesheet);
    }));
  }

  return loadedResources.get(url);
}

// Завантажує функцію, коли її секція наближається до екрана.
function loadWhenNear(element, loadFeature) {
  if (!element) {
    return;
  }

  const load = () => {
    loadFeature().catch((error) => console.error('Unable to initialize deferred feature.', error));
  };

  if (!('IntersectionObserver' in window)) {
    load();
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      load();
    }
  }, { rootMargin: '300px 0px' });

  observer.observe(element);
}

// Підключає Swiper і запускає слайдер відгуків.
function initializeReviews() {
  return Promise.all([loadStylesheet(SWIPER_CSS_URL), loadScript(SWIPER_JS_URL)])
    .then(() => {
      new window.Swiper('.reviews-swiper', {
        loop: true,
        slidesPerView: 1,
        spaceBetween: 24,
        grabCursor: true,
        keyboard: { enabled: true },
        a11y: true,
        breakpoints: {
          640: { slidesPerView: 2, spaceBetween: 24 },
          1024: { slidesPerView: 3, spaceBetween: 32 },
        },
        autoplay: {
          delay: 3500,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        navigation: {
          nextEl: '.reviews-swiper .swiper-button-next',
          prevEl: '.reviews-swiper .swiper-button-prev',
        },
        pagination: {
          el: '.reviews-swiper .reviews-pagination',
          clickable: true,
          bulletElement: 'button',
        },
      });
    });
}

// Підключає Fancybox для галереї.
function initializeGallery() {
  return Promise.all([loadStylesheet(FANCYBOX_CSS_URL), loadScript(FANCYBOX_JS_URL)])
    .then(() => {
      window.Fancybox.bind('[data-fancybox="gaming-club-gallery"]', {
        Carousel: { transition: 'fade' },
        showClass: 'f-fadeIn',
        Images: { Panzoom: { maxScale: 3 } },
      });
    });
}

// Запускає анімацію заголовка після завантаження сторінки.
function loadTypedAfterPageLoad() {
  window.addEventListener('load', () => {
    // Створює ефект набору, коли браузер має вільний час.
    const initializeTyped = () => {
      const typedElement = document.querySelector('#typed-text');
      const heroTitle = document.querySelector('#hero-title');

      if (!typedElement || !heroTitle) {
        return;
      }

      heroTitle.style.minHeight = `${heroTitle.getBoundingClientRect().height}px`;

      loadScript(TYPED_JS_URL)
        .then(() => {
          new window.Typed(typedElement, {
            strings: ['Твоя арена.', 'Твій максимальний FPS.', 'Топове залізо 24/7.'],
            typeSpeed: 50,
            backSpeed: 30,
            backDelay: 1500,
            loop: true,
          });
        })
        .catch((error) => console.error('Unable to initialize Hero text animation.', error));
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(initializeTyped, { timeout: 2000 });
    } else {
      window.setTimeout(initializeTyped, 500);
    }
  }, { once: true });
}

// Готує відео та відкладені інтерактивні секції після розбору сторінки.
document.addEventListener('DOMContentLoaded', () => {
  const heroVideo = document.querySelector('.hero-video');
  const videoSource = heroVideo?.querySelector('source[data-src]');

  if (heroVideo && videoSource) {
    window.addEventListener('load', () => {
      // Завантажує відео, враховуючи налаштування економії даних і руху.
      const loadVideo = () => {
        if (
          navigator.connection?.saveData === true
          || window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }

        videoSource.src = videoSource.dataset.src;
        heroVideo.load();
        heroVideo.play().catch((error) => {
          if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
            console.error('Hero video playback failed.', error);
          }
        });
      };

      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(loadVideo);
      } else {
        window.setTimeout(loadVideo, 500);
      }
    }, { once: true });
  }

  loadWhenNear(document.querySelector('.reviews-swiper'), initializeReviews);
  loadWhenNear(
    document.querySelector('[data-fancybox="gaming-club-gallery"]'),
    initializeGallery,
  );
  loadTypedAfterPageLoad();
});
