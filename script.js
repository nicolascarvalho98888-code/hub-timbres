const containerPatches = document.getElementById('lista-patches');
const campoBusca = document.getElementById('campo-busca');
const containerFiltroPedaleira = document.getElementById('filtros-pedaleira');
const containerFiltroEstilo = document.getElementById('filtros-estilo');

const modal = document.getElementById('modal-patch');
const btnFechar = document.getElementById('fechar-modal');
const btnCopiar = document.getElementById('btn-copiar');
const modalTitulo = document.getElementById('modal-titulo');
const modalInfo = document.getElementById('modal-info');
const modalBlocos = document.getElementById('modal-blocos');
const modalNotas = document.getElementById('modal-notas');

let todosOsPatches = [];
let pedaleiraAtiva = 'todos';
let estiloAtivo = 'todos';
let patchAberto = null;

async function carregarPatches() {
  const resposta = await fetch('patches.json');
  todosOsPatches = await resposta.json();

  gerarBotoesDinamicos();
  aplicarFiltros();
}

function gerarBotoesDinamicos() {
  const pedaleirasUnicas = ['todos', ...new Set(todosOsPatches.map(p => p.pedaleira))];
  const estilosUnicos = ['todos', ...new Set(todosOsPatches.map(p => p.estilo))];

  renderizarGrupoBotoes(containerFiltroPedaleira, pedaleirasUnicas, 'pedaleira');
  renderizarGrupoBotoes(containerFiltroEstilo, estilosUnicos, 'estilo');
}

function renderizarGrupoBotoes(container, listaOpcoes, tipo) {
  container.innerHTML = '';

  listaOpcoes.forEach(opcao => {
    const btn = document.createElement('button');
    btn.className = 'btn-filtro';
    if (opcao === 'todos') btn.classList.add('ativo');

    btn.textContent = opcao === 'todos' ? 'Todos' : opcao;

    btn.addEventListener('click', () => {
      container.querySelectorAll('.btn-filtro').forEach(b => b.classList.remove('ativo'));
      btn.classList.add('ativo');

      if (tipo === 'pedaleira') {
        pedaleiraAtiva = opcao;
      } else {
        estiloAtivo = opcao;
      }

      aplicarFiltros();
    });

    container.appendChild(btn);
  });
}

function mostrarPatches(lista) {
  containerPatches.innerHTML = '';

  if (lista.length === 0) {
    containerPatches.innerHTML = '<p class="aviso-vazio">Nenhum timbre encontrado com essa combinação de filtros.</p>';
    return;
  }

  lista.forEach(patch => {
    const listaEfeitos = patch.blocos ? patch.blocos.map(b => b.efeito) : [];
    const cadeiaFormatada = listaEfeitos.join(' ➔ ');

    const card = document.createElement('article');
    card.className = 'card-patch';
    card.innerHTML = `
      <h2>${patch.nome}</h2>
      <p><strong>Equipamento:</strong> ${patch.pedaleira} | <strong>Estilo:</strong> ${patch.estilo}</p>
      <p><strong>Aplicação:</strong> ${patch.funcao}</p>
      <p class="cadeia"><strong>Cadeia:</strong> ${cadeiaFormatada}</p>
      <p class="notas"><em>${patch.explicacao_cadeia}</em></p>
      <span class="dica-clique">Clique para ver os knobs e função de cada efeito 🎛️</span>
    `;

    card.addEventListener('click', () => abrirVisor(patch));
    containerPatches.appendChild(card);
  });
}

function aplicarFiltros() {
  const textoDigitado = campoBusca.value.toLowerCase();

  const filtrados = todosOsPatches.filter(patch => {
    const bateTexto =
      patch.nome.toLowerCase().includes(textoDigitado) ||
      patch.estilo.toLowerCase().includes(textoDigitado) ||
      patch.pedaleira.toLowerCase().includes(textoDigitado) ||
      (patch.funcao && patch.funcao.toLowerCase().includes(textoDigitado));

    const batePedaleira =
      pedaleiraAtiva === 'todos' || patch.pedaleira === pedaleiraAtiva;

    const bateEstilo =
      estiloAtivo === 'todos' || patch.estilo === estiloAtivo;

    return bateTexto && batePedaleira && bateEstilo;
  });

  mostrarPatches(filtrados);
}

campoBusca.addEventListener('input', aplicarFiltros);

function calcularAngulo(valorBruto) {
  const valorTexto = String(valorBruto);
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
  patchAberto = patch;
  btnCopiar.textContent = '📋 Copiar Receita';
  modalTitulo.textContent = patch.nome.toUpperCase();
  modalInfo.textContent = `${patch.pedaleira} • ${patch.estilo} (${patch.funcao})`;
  modalBlocos.innerHTML = '';

  if (patch.blocos) {
    patch.blocos.forEach(bloco => {
      const entradasKnobs = Object.entries(bloco.parametros || {});

      const knobsHTML = entradasKnobs.map(([nomeKnob, valorKnob]) => {
        const angulo = calcularAngulo(valorKnob);
        return `
          <div class="knob-visual-box">
            <div class="knob-circulo" style="transform: rotate(${angulo}deg)">
              <div class="knob-ponteiro"></div>
            </div>
            <span class="knob-nome">${nomeKnob}</span>
            <span class="knob-valor">${valorKnob}</span>
          </div>
        `;
      }).join('');

      modalBlocos.innerHTML += `
        <div class="bloco-pedal">
          <div class="bloco-cabecalho">${bloco.efeito}</div>
          <div class="bloco-knobs-grid">${knobsHTML}</div>
          <p style="font-size: 0.78rem; opacity: 0.85; margin-top: 8px; line-height: 1.3;">
            🎯 ${bloco.papel}
          </p>
        </div>
      `;
    });
  }

  modalNotas.innerHTML = `💡 <strong>Engenharia do Timbre:</strong> ${patch.explicacao_cadeia}`;

  modal.classList.remove('escondido');
}

btnCopiar.addEventListener('click', () => {
  if (!patchAberto) return;

  const cadeia = patchAberto.blocos.map(b => b.efeito).join(' ➔ ');

  let texto = `🎸 *${patchAberto.nome}*\n`;
  texto += `🎛️ Equipamento: ${patchAberto.pedaleira}\n`;
  texto += `🎶 Estilo: ${patchAberto.estilo} — ${patchAberto.funcao}\n`;
  texto += `⛓️ Cadeia: ${cadeia}\n\n`;

  patchAberto.blocos.forEach(bloco => {
    const listaKnobs = Object.entries(bloco.parametros || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');
    texto += `▪ *${bloco.efeito}:* ${listaKnobs}\n`;
    texto += `   _${bloco.papel}_\n`;
  });

  texto += `\n💡 *Engenharia:* _${patchAberto.explicacao_cadeia}_`;

  navigator.clipboard.writeText(texto).then(() => {
    btnCopiar.textContent = '✅ Copiado!';
    setTimeout(() => {
      btnCopiar.textContent = '📋 Copiar Receita';
    }, 2000);
  });
});

btnFechar.addEventListener('click', () => modal.classList.add('escondido'));
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.add('escondido');
});

carregarPatches();
