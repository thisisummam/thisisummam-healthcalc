(function () {
  const root = document.documentElement;
  const form = document.getElementById('healthForm');
  const genderInput = document.getElementById('gender');
  const ageInput = document.getElementById('age');
  const weightInput = document.getElementById('weight');
  const heightInput = document.getElementById('height');
  const formError = document.getElementById('formError');

  const genderButtons = document.querySelectorAll('.format-btn[data-gender]');
  const themeLightBtn = document.getElementById('themeLightBtn');
  const themeDarkBtn = document.getElementById('themeDarkBtn');

  const outputEmpty = document.getElementById('outputEmpty');
  const resultCard = document.getElementById('resultCard');
  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const bmiValue = document.getElementById('bmiValue');
  const bmrValue = document.getElementById('bmrValue');
  const bmiPointer = document.getElementById('bmiPointer');
  const feedbackText = document.getElementById('feedbackText');
  const resetBtn = document.getElementById('resetBtn');

  // 0. Global Click Sound
  const clickAudio = new Audio('click.mp3');
  clickAudio.preload = 'auto';

  document.addEventListener('click', function () {
    const sound = clickAudio.cloneNode(true);
    sound.play().catch(function () {});
  }, true);
  
  // 1. Dark / Bright Mode Toggle with Smooth Radial Gradient Wave
  let activeTransition = null;
  let activeGlow = null;
  let activeFallbackWave = null;
  const WAVE_DURATION = 880;
  const WAVE_FEATHER = 260;
  const GLOW_BASE_SIZE = 240;
  const FALLBACK_BASE_SIZE = 200;

  function setThemeState(mode) {
    const isLight = mode === 'light';
    root.classList.toggle('light', isLight);

    themeLightBtn.classList.toggle('is-active', isLight);
    themeLightBtn.setAttribute('aria-pressed', String(isLight));

    themeDarkBtn.classList.toggle('is-active', !isLight);
    themeDarkBtn.setAttribute('aria-pressed', String(!isLight));

    try {
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
    } catch (e) {}
  }

  function getButtonCenter(btn) {
    const rect = btn.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
  }

  function getMaxRadius(x, y) {
    const maxX = Math.max(x, window.innerWidth - x);
    const maxY = Math.max(y, window.innerHeight - y);
    return Math.hypot(maxX, maxY);
  }

  function cleanupEffects() {
    if (activeGlow) {
      activeGlow.remove();
      activeGlow = null;
    }
    if (activeFallbackWave) {
      activeFallbackWave.remove();
      activeFallbackWave = null;
    }
  }

  function playGlowPulse(x, y, maxRadius, mode) {
    const glow = document.createElement('div');
    glow.className = 'theme-wave-glow ' + (mode === 'light' ? 'is-to-light' : 'is-to-dark');
    glow.style.left = x + 'px';
    glow.style.top = y + 'px';
    document.body.appendChild(glow);
    activeGlow = glow;

    // Skala lingkaran murni agar tepi gradien 70% menyapu penuh ke sudut terjauh tanpa memotong kotak
    const targetScale = (maxRadius * 2.15) / (GLOW_BASE_SIZE * 0.7);
    const anim = glow.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.18)' },
        { opacity: 0.78, transform: 'translate(-50%, -50%) scale(' + (targetScale * 0.16) + ')', offset: 0.16 },
        { opacity: 0.36, transform: 'translate(-50%, -50%) scale(' + (targetScale * 0.62) + ')', offset: 0.56 },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(' + targetScale + ')' }
      ],
      {
        duration: WAVE_DURATION,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      }
    );

    anim.onfinish = function () {
      if (activeGlow === glow) {
        glow.remove();
        activeGlow = null;
      }
    };
  }

  function applyTheme(mode, triggerBtn) {
    const currentMode = root.classList.contains('light') ? 'light' : 'dark';
    const isInitialSync = !triggerBtn;

    if (isInitialSync) {
      setThemeState(mode);
      return;
    }

    if (mode === currentMode) {
      return;
    }

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setThemeState(mode);
      return;
    }

    const origin = getButtonCenter(triggerBtn);
    const maxRadius = getMaxRadius(origin.x, origin.y);
    const endRadius = Math.ceil(maxRadius + WAVE_FEATHER + 24);

    // Batalkan animasi sebelumnya jika user klik cepat bergantian
    if (activeTransition && typeof activeTransition.skipTransition === 'function') {
      try {
        activeTransition.skipTransition();
      } catch (e) {}
    }
    cleanupEffects();

    root.style.setProperty('--vt-x', origin.x + 'px');
    root.style.setProperty('--vt-y', origin.y + 'px');
    root.style.setProperty('--vt-end', endRadius + 'px');

    // Jalur utama: View Transitions API + mask gradien radial halus
    if (typeof document.startViewTransition === 'function') {
      root.classList.add('theme-transitioning');

      const transition = document.startViewTransition(function () {
        setThemeState(mode);
      });
      activeTransition = transition;

      transition.ready.then(function () {
        if (activeTransition === transition) {
          playGlowPulse(origin.x, origin.y, maxRadius, mode);
        }
      }).catch(function () {});

      transition.finished.finally(function () {
        if (activeTransition === transition) {
          activeTransition = null;
        }
        root.classList.remove('theme-transitioning');
      });
      return;
    }

    // Fallback: gelombang gradien radial untuk browser lama
    const wave = document.createElement('div');
    wave.className = 'theme-fallback-wave ' + (mode === 'light' ? 'is-to-light' : 'is-to-dark');
    wave.style.left = origin.x + 'px';
    wave.style.top = origin.y + 'px';
    document.body.appendChild(wave);
    activeFallbackWave = wave;

    const targetScale = (endRadius * 2.25) / (FALLBACK_BASE_SIZE * 0.7);
    const expandAnim = wave.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0)', opacity: 0.95 },
        { transform: 'translate(-50%, -50%) scale(' + targetScale + ')', opacity: 1 }
      ],
      {
        duration: 460,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      }
    );

    expandAnim.onfinish = function () {
      root.classList.add('theme-transitioning');
      setThemeState(mode);
      requestAnimationFrame(function () {
        root.classList.remove('theme-transitioning');
      });

      const fadeAnim = wave.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        {
          duration: 360,
          easing: 'ease-out',
          fill: 'forwards'
        }
      );

      fadeAnim.onfinish = function () {
        if (activeFallbackWave === wave) {
          wave.remove();
          activeFallbackWave = null;
        }
      };
    };
  }

  themeLightBtn.addEventListener('click', function () {
    applyTheme('light', themeLightBtn);
  });

  themeDarkBtn.addEventListener('click', function () {
    applyTheme('dark', themeDarkBtn);
  });

  applyTheme(root.classList.contains('light') ? 'light' : 'dark');

  // 2. Gender Pill Switcher
  genderButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const selected = btn.dataset.gender;
      genderInput.value = selected;

      genderButtons.forEach(function (other) {
        const active = other === btn;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // 3. Reset Button Readiness
  function updateResetState() {
    const hasInput =
      ageInput.value.trim() !== '' ||
      weightInput.value.trim() !== '' ||
      heightInput.value.trim() !== '';
    const hasResult = !resultCard.classList.contains('hidden');
    const ready = hasInput || hasResult;

    resetBtn.disabled = !ready;
    resetBtn.classList.toggle('is-ready', ready);
  }

  [ageInput, weightInput, heightInput].forEach(function (input) {
    input.addEventListener('input', function () {
      formError.classList.add('hidden');
      formError.textContent = '';
      updateResetState();
    });
  });

  function showError(message) {
    formError.textContent = message;
    formError.classList.remove('hidden');
  }

  // 4. BMI Pointer Position (skala 12 - 38 kg/m²)
  function getPointerPercent(bmi) {
    let pct;
    if (bmi < 18.5) {
      pct = ((bmi - 12) / (18.5 - 12)) * 24;
    } else if (bmi < 25) {
      pct = 24 + ((bmi - 18.5) / (25 - 18.5)) * 32;
    } else if (bmi < 30) {
      pct = 56 + ((bmi - 25) / (30 - 25)) * 22;
    } else {
      pct = 78 + ((bmi - 30) / (38 - 30)) * 22;
    }
    return Math.max(3, Math.min(97, pct));
  }

  // 5. Perhitungan BMI & BMR (Mifflin-St Jeor)
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const gender = genderInput.value;
    const age = parseInt(ageInput.value, 10);
    const weight = parseFloat(weightInput.value);
    const heightCm = parseFloat(heightInput.value);

    if (
      !gender ||
      isNaN(age) || age <= 0 ||
      isNaN(weight) || weight <= 0 ||
      isNaN(heightCm) || heightCm <= 0
    ) {
      showError('Mohon isi usia, berat, dan tinggi badan dengan angka yang valid.');
      return;
    }

    formError.classList.add('hidden');
    formError.textContent = '';

    const heightM = heightCm / 100;
    const bmi = weight / (heightM * heightM);

    let bmr = (10 * weight) + (6.25 * heightCm) - (5 * age);
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;

    let status = '';
    let cssClass = '';
    let feedback = '';

    if (bmi < 18.5) {
      status = 'Kekurangan Berat';
      cssClass = 'underweight';
      feedback = 'Tingkatkan asupan kalori harian dengan nutrisi padat gizi untuk mencapai berat badan ideal.';
    } else if (bmi < 25) {
      status = 'Ideal';
      cssClass = 'ideal';
      feedback = 'Bagus! Pertahankan pola makan sehat dan rutinitas olahraga agar tetap bugar.';
    } else if (bmi < 30) {
      status = 'Kelebihan Berat';
      cssClass = 'overweight';
      feedback = 'Disarankan untuk mulai mengatur defisit kalori ringan dan meningkatkan aktivitas fisik harian.';
    } else {
      status = 'Obesitas';
      cssClass = 'obese';
      feedback = 'Sangat disarankan untuk berkonsultasi dengan ahli gizi untuk merencanakan penurunan berat badan yang aman.';
    }

    document.body.className = cssClass;

    statusBadge.textContent = status;
    statusText.textContent = 'Hasil Kalkulasi';
    bmiValue.textContent = bmi.toFixed(1);
    bmrValue.textContent = Math.round(bmr).toLocaleString('id-ID');
    bmiPointer.style.left = getPointerPercent(bmi) + '%';
    feedbackText.textContent = feedback;

    outputEmpty.classList.add('hidden');
    resultCard.classList.remove('hidden');

    updateResetState();
  });

  // 6. Reset Data
  resetBtn.addEventListener('click', function () {
    form.reset();
    genderInput.value = 'male';
    genderButtons.forEach(function (btn) {
      const active = btn.dataset.gender === 'male';
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    formError.classList.add('hidden');
    formError.textContent = '';

    document.body.className = '';
    resultCard.classList.add('hidden');
    outputEmpty.classList.remove('hidden');

    updateResetState();
    ageInput.focus();
  });
})();