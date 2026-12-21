document.addEventListener('DOMContentLoaded', () => {
  const heroVideo = document.querySelector('.hero-video');
  const videoSource = heroVideo?.querySelector('source[data-src]');

  if (!heroVideo || !videoSource) {
    return;
  }

  window.addEventListener('load', () => {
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
}, { once: true });

document.addEventListener('DOMContentLoaded', () => {
  const reviewsSwiper = new Swiper('.reviews-swiper', {
    // Нескінченний цикл
    loop: true,

    // Адаптивні брейкпоінти: 1 слайд на мобільних, 2 на планшетах, 3 на десктопі
    slidesPerView: 1,
    spaceBetween: 24,
    grabCursor: true,
    keyboard: { enabled: true },
    a11y: true,

    breakpoints: {
      640: { slidesPerView: 2, spaceBetween: 24 },
      1024: { slidesPerView: 3, spaceBetween: 32 },
    },

    // Автопрокрутка кожні 3.5 секунди з паузою при наведенні миші
    autoplay: {
      delay: 3500,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
    },

    // Стрілки навігації
    navigation: {
      nextEl: '.reviews-swiper .swiper-button-next',
      prevEl: '.reviews-swiper .swiper-button-prev',
    },

    // Клікабельна пагінація
    pagination: {
      el: '.reviews-swiper .reviews-pagination',
      clickable: true,
      bulletElement: 'button',
    },
  });

  // Галерея комп'ютерного клубу: lightbox з fade-ефектом та зумом
  Fancybox.bind('[data-fancybox="gaming-club-gallery"]', {
  Carousel: { transition: 'fade' },
  showClass: 'f-fadeIn',
  Images: { Panzoom: { maxScale: 3 } },
});

  // Ефект друкування тексту в Hero-секції
  const typed = new Typed('#typed-text', {
    strings: ['Твоя арена.', 'Твій максимальний FPS.', 'Топове залізо 24/7.'],
    typeSpeed: 50,
    backSpeed: 30,
    backDelay: 1500,
    loop: true,
  });
});
