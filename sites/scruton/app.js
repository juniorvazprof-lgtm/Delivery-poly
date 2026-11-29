(function () {
  'use strict';

  // ==== Tema ====
  const body = document.body;
  const themeToggle = document.querySelector('.theme-toggle');
  const themeIcon = themeToggle ? themeToggle.querySelector('.theme-icon') : null;

  function applyTheme(theme) {
    if (theme === 'dark') {
      body.classList.add('tema-escuro');
      if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', 'true');
      }
    } else {
      body.classList.remove('tema-escuro');
      if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', 'false');
      }
    }
  }

  function getStoredTheme() {
    try {
      return localStorage.getItem('scruton-tema');
    } catch (e) {
      return null;
    }
  }

  function setStoredTheme(theme) {
    try {
      localStorage.setItem('scruton-tema', theme);
    } catch (e) {
      // silencioso
    }
  }

  function getSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function initTheme() {
    const stored = getStoredTheme();
    if (stored) {
      applyTheme(stored);
    } else {
      applyTheme(getSystemTheme());
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      if (body.classList.contains('tema-escuro')) {
        applyTheme('light');
        setStoredTheme('light');
      } else {
        applyTheme('dark');
        setStoredTheme('dark');
      }
    });
  }

  initTheme();

  // ==== Busca demo ====
  const searchForm = document.querySelector('.search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const input = searchForm.querySelector('input[type="search"]');
      if (input && input.value.trim()) {
        alert('Busca de demonstração: "' + input.value.trim() + '" — nenhum resultado real.');
      }
    });
  }

  // ==== Newsletter demo ====
  const newsletterForm = document.querySelector('.newsletter-form');
  if (newsletterForm) {
    const mensagem = newsletterForm.querySelector('.mensagem-demo');
    newsletterForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input[type="email"]');
      if (emailInput && emailInput.value.trim()) {
        if (mensagem) {
          mensagem.textContent = 'Obrigado por assinar! (Demonstração)';
        }
        emailInput.value = '';
        setTimeout(function () {
          if (mensagem) {
            mensagem.textContent = '';
          }
        }, 5000);
      }
    });
  }

  // ==== Barra de progresso (apenas página de artigo) ====
  const barraProgresso = document.querySelector('.barra-progresso');
  if (barraProgresso && document.querySelector('.artigo-academico')) {
    const artigo = document.querySelector('.artigo-academico');
    function updateProgress() {
      const total = artigo.scrollHeight - window.innerHeight;
      if (total <= 0) {
        barraProgresso.style.width = '0%';
        return;
      }
      const scrolled = window.scrollY;
      let percent = (scrolled / total) * 100;
      percent = Math.min(100, Math.max(0, percent));
      barraProgresso.style.width = percent + '%';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();

    // Respeitar prefers-reduced-motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      barraProgresso.style.display = 'none';
    }
  }

  // ==== Copiar citação ====
  const botaoCopiar = document.querySelector('.botao-copiar');
  if (botaoCopiar) {
    botaoCopiar.addEventListener('click', function (e) {
      e.preventDefault();
      const citacao = botaoCopiar.getAttribute('data-citacao') || '';
      if (!citacao) return;

      function fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        try {
          document.execCommand('copy');
          return true;
        } catch (err) {
          return false;
        } finally {
          document.body.removeChild(textarea);
        }
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(citacao).then(function () {
          botaoCopiar.textContent = 'Citação copiada!';
          setTimeout(function () { botaoCopiar.textContent = 'Copiar citação'; }, 2000);
        }).catch(function () {
          if (fallbackCopy(citacao)) {
            botaoCopiar.textContent = 'Citação copiada!';
            setTimeout(function () { botaoCopiar.textContent = 'Copiar citação'; }, 2000);
          }
        });
      } else {
        if (fallbackCopy(citacao)) {
          botaoCopiar.textContent = 'Citação copiada!';
          setTimeout(function () { botaoCopiar.textContent = 'Copiar citação'; }, 2000);
        }
      }
    });
  }

  // ==== Notas de rodapé: rolagem suave para id com scroll-margin ====
  const notasLinks = document.querySelectorAll('.notas-rodape a[href^="#nota"], .artigo-texto a[href^="#nota"]');
  if (notasLinks.length > 0) {
    notasLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        const targetId = link.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          const target = document.querySelector(targetId);
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });
    });
  }
})();
