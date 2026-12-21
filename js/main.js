const SWIPER_CSS_URL = 'https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css';
const SWIPER_CSS_INTEGRITY = 'sha384-gAPqlBuTCdtVcYt9ocMOYWrnBZ4XSL6q+4eXqwNycOr4iFczhNKtnYhF3NEXJM51';
const SWIPER_JS_URL = 'https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js';
const SWIPER_JS_INTEGRITY = 'sha384-2UI1PfnXFjVMQ7/ZDEF70CR943oH3v6uZrFQGGqJYlvhh4g6z6uVktxYbOlAczav';
const FANCYBOX_CSS_URL = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.css';
const FANCYBOX_CSS_INTEGRITY = 'sha384-qlUhevqmCF5AxtnfkF0zXJClBzA6GJuX/UrLejCfE61bBGt+zo/My0AJ+ojVmUSb';
const FANCYBOX_JS_URL = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.umd.js';
const FANCYBOX_JS_INTEGRITY = 'sha384-BodKYo5iRmFaqEaP1o8AAu9hCHqLvNhSWEg12QF1IjPnl1SgsrwQMSMKUB4POJ18';
const TYPED_JS_URL = 'https://cdn.jsdelivr.net/npm/typed.js@2.0.12';
const TYPED_JS_INTEGRITY = 'sha384-NMn9+T8zIKnDUstqb5le7vdLNSyAgSU9DtEPT/b7ks9NJQpPk4Dc9b1tI8oyzimc';
const loadedResources = new Map();

// Асинхронно завантажує та кешує зовнішній скрипт.
function loadScript(url, integrity) {
  if (!loadedResources.has(url)) {
    loadedResources.set(url, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      if (integrity) {
        script.integrity = integrity;
        script.crossOrigin = 'anonymous';
      }
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', () => reject(new Error(`Unable to load script: ${url}`)), { once: true });
      document.head.append(script);
    }));
  }

  return loadedResources.get(url);
}

// Асинхронно завантажує та кешує таблицю стилів.
function loadStylesheet(url, integrity) {
  if (!loadedResources.has(url)) {
    loadedResources.set(url, new Promise((resolve, reject) => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = url;
      if (integrity) {
        stylesheet.integrity = integrity;
        stylesheet.crossOrigin = 'anonymous';
      }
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
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const autoplayToggle = document.querySelector('#reviews-autoplay-toggle');
  const playIcon = autoplayToggle?.querySelector('[data-autoplay-play]');
  const pauseIcon = autoplayToggle?.querySelector('[data-autoplay-pause]');

  return Promise.all([
    loadStylesheet(SWIPER_CSS_URL, SWIPER_CSS_INTEGRITY),
    loadScript(SWIPER_JS_URL, SWIPER_JS_INTEGRITY),
  ])
    .then(() => {
      const swiper = new window.Swiper('.reviews-swiper', {
        loop: true,
        slidesPerView: 1,
        spaceBetween: 24,
        grabCursor: true,
        keyboard: { enabled: true },
        a11y: {
          prevSlideMessage: 'Попередній відгук',
          nextSlideMessage: 'Наступний відгук',
          firstSlideMessage: 'Це перший відгук',
          lastSlideMessage: 'Це останній відгук',
          paginationBulletMessage: 'Перейти до відгуку {{index}}',
          slideLabelMessage: '{{index}} з {{slidesLength}}',
        },
        breakpoints: {
          640: { slidesPerView: 2, spaceBetween: 24 },
          1024: { slidesPerView: 3, spaceBetween: 32 },
        },
        autoplay: {
          enabled: !motionPreference.matches,
          delay: 3500,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        navigation: {
          nextEl: '.reviews-controls .swiper-button-next',
          prevEl: '.reviews-controls .swiper-button-prev',
        },
        pagination: {
          el: '.reviews-swiper .reviews-pagination',
          clickable: true,
          bulletElement: 'button',
        },
      });

      const updateAutoplayToggle = () => {
        const isPlaying = swiper.autoplay.running;
        autoplayToggle?.setAttribute(
          'aria-label',
          isPlaying
            ? 'Призупинити автоматичне гортання відгуків'
            : 'Відтворити автоматичне гортання відгуків',
        );
        playIcon?.classList.toggle('hidden', isPlaying);
        pauseIcon?.classList.toggle('hidden', !isPlaying);
      };

      autoplayToggle?.addEventListener('click', () => {
        if (swiper.autoplay.running) {
          swiper.autoplay.stop();
        } else {
          swiper.autoplay.start();
        }
        updateAutoplayToggle();
      });

      swiper.el.addEventListener('focusin', () => {
        if (swiper.autoplay.running) {
          swiper.autoplay.stop();
          updateAutoplayToggle();
        }
      });

      motionPreference.addEventListener('change', (event) => {
        if (event.matches && swiper.autoplay.running) {
          swiper.autoplay.stop();
          updateAutoplayToggle();
        }
      });

      updateAutoplayToggle();
    });
}

// Підключає Fancybox для галереї.
function initializeGallery() {
  return Promise.all([
    loadStylesheet(FANCYBOX_CSS_URL, FANCYBOX_CSS_INTEGRITY),
    loadScript(FANCYBOX_JS_URL, FANCYBOX_JS_INTEGRITY),
  ])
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
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionPreference.matches) return;

    // Створює ефект набору, коли браузер має вільний час.
    const initializeTyped = () => {
      const typedElement = document.querySelector('#typed-text');
      const heroTitle = document.querySelector('#hero-title');

      if (motionPreference.matches || !typedElement || !heroTitle) {
        return;
      }

      heroTitle.style.minHeight = `${heroTitle.getBoundingClientRect().height}px`;

      loadScript(TYPED_JS_URL, TYPED_JS_INTEGRITY)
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
  const videoToggle = document.querySelector('#hero-video-toggle');

  if (heroVideo && videoSource && videoToggle) {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const playIcon = videoToggle.querySelector('[data-video-play]');
    const pauseIcon = videoToggle.querySelector('[data-video-pause]');
    let userControlledPlayback = false;

    const updateVideoToggle = () => {
      const isPlaying = !heroVideo.paused && !heroVideo.ended;
      videoToggle.setAttribute(
        'aria-label',
        isPlaying ? 'Призупинити фонове відео' : 'Відтворити фонове відео',
      );
      playIcon?.classList.toggle('hidden', isPlaying);
      pauseIcon?.classList.toggle('hidden', !isPlaying);
    };

    const startVideo = () => {
      if (!videoSource.hasAttribute('src')) {
        videoSource.src = videoSource.dataset.src;
        heroVideo.load();
      }

      heroVideo.play().catch((error) => {
        if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
          console.error('Hero video playback failed.', error);
        }
      });
    };

    videoToggle.addEventListener('click', () => {
      userControlledPlayback = true;
      if (heroVideo.paused) {
        startVideo();
      } else {
        heroVideo.pause();
      }
    });
    heroVideo.addEventListener('play', updateVideoToggle);
    heroVideo.addEventListener('pause', updateVideoToggle);
    heroVideo.addEventListener('ended', updateVideoToggle);
    motionPreference.addEventListener('change', (event) => {
      if (event.matches) {
        heroVideo.pause();
      }
    });
    updateVideoToggle();

    window.addEventListener('load', () => {
      const loadVideo = () => {
        if (
          userControlledPlayback
          || motionPreference.matches
          || navigator.connection?.saveData === true
        ) {
          return;
        }

        startVideo();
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
