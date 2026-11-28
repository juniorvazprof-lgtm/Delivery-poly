document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('form-cadastro');
  const mensagem = document.getElementById('mensagem-cadastro');

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const nome = document.getElementById('nome').value.trim();
    mensagem.hidden = false;
    mensagem.textContent = `Pronto, ${nome}! Esta é uma demonstração: nenhuma conta foi criada e nenhum dado foi enviado.`;
    mensagem.focus();
    form.reset();
  });
});
