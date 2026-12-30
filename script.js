
const containerPatches = document.getElementById('lista-patches');
const campoBusca = document.getElementById('campo-busca');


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

  
    containerPatches.innerHTML += `
      <article class="card-patch">
        <h2>${patch.titulo}</h2>
        <p><strong>Equipamento:</strong> ${patch.pedaleira} | <strong>Estilo:</strong> ${patch.estilo}</p>
        <p><strong>Guitarra:</strong> ${patch.guitarra}</p>
        <p class="cadeia"><strong>Cadeia:</strong> ${cadeiaFormatada}</p>
        <p class="notas"><em>${patch.notas}</em></p>
      </article>
    `;
  });
}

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
