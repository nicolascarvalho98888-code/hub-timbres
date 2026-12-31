const containerPatches = document.getElementById('lista-patches');
const campoBusca = document.getElementById('campo-busca');

const modal = document.getElementById('modal-patch');
const btnFechar = document.getElementById('fechar-modal');
const modalTitulo = document.getElementById('modal-titulo');
const modalInfo = document.getElementById('modal-info');
const modalBlocos = document.getElementById('modal-blocos');
const modalNotas = document.getElementById('modal-notas');

let todosOsPatches = [];

async function carregarPatches() {
  const resposta = await fetch('patches.json');
  todosOsPatches = await resposta.json();
  mostrarPatches(todosOsPatches);
}

function mostrarPatches(lista) {
  containerPatches.innerHTML = '';

  lista.forEach(patch => {
    const cadeiaFormatada = patch.cadeia.join(' ➔ ');

    const card = document.createElement('article');
    card.className = 'card-patch';
    card.innerHTML = `
      <h2>${patch.titulo}</h2>
      <p><strong>Equipamento:</strong> ${patch.pedaleira} | <strong>Estilo:</strong> ${patch.estilo}</p>
      <p><strong>Guitarra:</strong> ${patch.guitarra}</p>
      <p class="cadeia"><strong>Cadeia:</strong> ${cadeiaFormatada}</p>
      <p class="notas"><em>${patch.notas}</em></p>
      <span class="dica-clique">Clique para ver os knobs 🎛️</span>
    `;

    card.addEventListener('click', () => abrirVisor(patch));
    containerPatches.appendChild(card);
  });
}

function calcularAngulo(valorTexto) {
  const numero = parseFloat(valorTexto);
  if (isNaN(numero)) return 0;

  let porcentagem = 0.5;

  if (valorTexto.includes('ms')) {
    porcentagem = Math.min(numero / 1000, 1);
  } else if (numero < 0 || valorTexto.startsWith('+')) {
    porcentagem = (numero + 12) / 24;
  } else if (numero <= 10) {
    porcentagem = numero / 10;
  } else {
    porcentagem = Math.min(numero / 100, 1);
  }

  return -135 + (porcentagem * 270);
}

function abrirVisor(patch) {
  modalTitulo.textContent = patch.titulo.toUpperCase();
  modalInfo.textContent = `${patch.pedaleira} • ${patch.guitarra}`;
  modalNotas.textContent = `💡 ${patch.notas}`;
  modalBlocos.innerHTML = '';

  if (patch.parametros) {
    patch.parametros.forEach(item => {
      const knobsHTML = item.knobs.map(k => {
        const angulo = calcularAngulo(k.valor);
        return `
          <div class="knob-visual-box">
            <div class="knob-circulo" style="transform: rotate(${angulo}deg)">
              <div class="knob-ponteiro"></div>
            </div>
            <span class="knob-nome">${k.nome}</span>
            <span class="knob-valor">${k.valor}</span>
          </div>
        `;
      }).join('');

      modalBlocos.innerHTML += `
        <div class="bloco-pedal">
          <div class="bloco-cabecalho">${item.efeito}</div>
          <div class="bloco-knobs-grid">${knobsHTML}</div>
        </div>
      `;
    });
  }

  modal.classList.remove('escondido');
}

btnFechar.addEventListener('click', () => modal.classList.add('escondido'));
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.add('escondido');
});

campoBusca.addEventListener('input', (evento) => {
  const textoDigitado = evento.target.value.toLowerCase();
  const patchesFiltrados = todosOsPatches.filter(patch => {
    return (
      patch.titulo.toLowerCase().includes(textoDigitado) ||
      patch.estilo.toLowerCase().includes(textoDigitado) ||
      patch.pedaleira.toLowerCase().includes(textoDigitado)
    );
  });
  mostrarPatches(patchesFiltrados);
});

carregarPatches();
