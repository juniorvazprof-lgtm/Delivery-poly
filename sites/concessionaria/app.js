document.addEventListener('DOMContentLoaded', function() {
  const navToggle = document.querySelector('.nav-toggle');
  const navList = document.getElementById('menu');

  if (navToggle && navList) {
    navToggle.addEventListener('click', function() {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', !expanded);
      navList.classList.toggle('open', !expanded);
    });

    navList.addEventListener('click', function(e) {
      if (e.target.tagName === 'A') {
        navToggle.setAttribute('aria-expanded', 'false');
        navList.classList.remove('open');
      }
    });
  }

  const carouselTrack = document.getElementById('carousel-track');
  const prevBtn = document.querySelector('.carousel-btn.prev');
  const nextBtn = document.querySelector('.carousel-btn.next');

  if (carouselTrack && prevBtn && nextBtn) {
    const scrollAmount = 300;

    prevBtn.addEventListener('click', function() {
      carouselTrack.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    });

    nextBtn.addEventListener('click', function() {
      carouselTrack.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });
  }

  const btnFicha = document.getElementById('btn-ficha');
  const fichaAviso = document.getElementById('ficha-aviso');

  if (btnFicha && fichaAviso) {
    btnFicha.addEventListener('click', function() {
      fichaAviso.textContent = 'Download demonstrativo: em um site real, um PDF seria baixado aqui.';
      fichaAviso.classList.remove('sr-only');
      setTimeout(function() {
        fichaAviso.classList.add('sr-only');
      }, 4000);
    });
  }

  const formContato = document.getElementById('form-contato');
  const formStatus = document.getElementById('form-status');

  if (formContato && formStatus) {
    formContato.addEventListener('submit', function(e) {
      e.preventDefault();
      const nome = document.getElementById('nome').value.trim();
      const email = document.getElementById('email').value.trim();
      const whatsapp = document.getElementById('whatsapp').value.trim();

      if (!nome || !email || !whatsapp) {
        formStatus.textContent = 'Preencha nome, e-mail e WhatsApp para continuar.';
        formStatus.classList.add('visible');
        formStatus.focus();
        return;
      }

      formStatus.textContent = 'Recebemos seus dados para contato. Em breve a equipe Serra Motors entrará em contato.';
      formStatus.classList.add('visible');
      formStatus.focus();
      formContato.reset();
    });
  }

  const btnSimular = document.getElementById('btn-simular');
  const simResultado = document.getElementById('sim-resultado');

  if (btnSimular && simResultado) {
    btnSimular.addEventListener('click', function() {
      const valor = parseFloat(document.getElementById('sim-valor').value) || 0;
      const entrada = parseFloat(document.getElementById('sim-entrada').value) || 0;
      const meses = parseInt(document.getElementById('sim-meses').value, 10) || 12;
      const taxa = parseFloat(document.getElementById('sim-taxa').value) / 100 || 0;

      if (entrada < 0 || entrada > valor) {
        simResultado.textContent = 'A entrada deve ser entre R$ 0 e o valor do veículo.';
        return;
      }

      const financiado = Math.max(0, valor - entrada);
      const i = taxa;
      let parcela = 0;
      if (i === 0) {
        parcela = financiado / meses;
      } else {
        parcela = financiado * i / (1 - Math.pow(1 + i, -meses));
      }
      simResultado.textContent = 'Parcela estimada: R$ ' + parcela.toFixed(2) + ' por mês.';
    });
  }
});
