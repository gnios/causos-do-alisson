const obter = (id) => document.getElementById(id);
const gibi = document.querySelector(".gibi");
const titulo = obter("titulo");
const fala = obter("fala");
const rodada = obter("rodada");
const palpites = obter("palpites");
const revelacao = obter("revelacao");
const veredito = obter("veredito");
const seguir = obter("seguir");
const quadro = obter("quadro");
const carimbo = obter("carimbo");
const trilha = obter("trilha-rodadas");
const musica = obter("musica");
const som = obter("som");
const efeitos = {};

let jogo;
let inicio;
let resultado;
let causos;
let ordem;
let respostas = [];
let indice;
let tela = "inicio";
let somPreferido = true;
let efeitoAtual;

function formatar(texto, valores) {
  return texto.replace(/\{(\w+)\}/g, (marcador, chave) => valores[chave] ?? marcador);
}

async function lerJson(caminho) {
  const resposta = await fetch(caminho, { cache: "no-store" });
  if (!resposta.ok) throw new Error(caminho + " (" + resposta.status + ")");
  return resposta.json();
}

function definirImagem(id, caminho) {
  const imagem = obter(id);
  if (caminho) {
    if (imagem.getAttribute("src") !== caminho) imagem.src = caminho;
  } else {
    imagem.removeAttribute("src");
  }
  imagem.hidden = !caminho;
}

function prepararQuadro(slide) {
  document.documentElement.style.setProperty("--fundo", slide.cor || "#f3bd5a");
  definirImagem("retrato", slide.retrato ?? jogo.assets.retrato);
  definirImagem("ilustracao", slide.ilustracao);
  quadro.classList.remove("revelando");
}

function atualizarPlacar() {
  const pontos = respostas.filter(Boolean).length;
  const texto = tela === "inicio" ? jogo.textos.placarInicial : jogo.textos.placar;
  obter("placar").textContent = formatar(texto, { total: causos.length, pontos });

  [...trilha.children].forEach((segmento, i) => {
    if (i < respostas.length) {
      segmento.dataset.estado = respostas[i] ? "acerto" : "erro";
    } else if (tela === "pergunta" && i === indice) {
      segmento.dataset.estado = "atual";
    } else {
      delete segmento.dataset.estado;
    }
  });
}

function atualizarSom() {
  const tocando = !musica.paused;
  som.setAttribute("aria-pressed", String(tocando));
  obter("som-texto").textContent = tocando ? jogo.textos.somLigado : jogo.textos.somDesligado;
  obter("ondas").toggleAttribute("hidden", !tocando);
  obter("risco").toggleAttribute("hidden", tocando);
}

function tocar(audio) {
  if (audio.getAttribute("src")) {
    audio.play().catch(() => atualizarSom());
  }
}

function tocarEfeito(acertou) {
  if (!somPreferido) return;
  efeitoAtual?.pause();
  efeitoAtual = efeitos[acertou ? "acerto" : "erro"];
  efeitoAtual.currentTime = 0;
  tocar(efeitoAtual);
}

function mostrarInicio() {
  prepararQuadro(inicio);
  quadro.classList.add("abertura");
  titulo.textContent = inicio.carta.saudacao;
  const textoCarta = obter("carta-texto");
  for (const texto of inicio.carta.paragrafos) {
    const paragrafo = document.createElement("p");
    paragrafo.textContent = texto;
    textoCarta.append(paragrafo);
  }
  obter("assinatura").textContent = inicio.carta.assinatura;
  obter("carta").hidden = false;
  obter("ponte").textContent = inicio.titulo;
  obter("ponte").hidden = false;
  fala.textContent = causos.length ? inicio.fala : jogo.textos.semCausos;
  obter("seguir-texto").textContent = jogo.textos.comecar;
  seguir.hidden = !causos.length;
  atualizarPlacar();
  gibi.hidden = false;
}

function mostrarPergunta() {
  const causo = ordem[indice];
  tela = "pergunta";
  prepararQuadro(causo);
  titulo.textContent = causo.titulo;
  rodada.textContent = formatar(jogo.textos.rodada, {
    atual: indice + 1, total: ordem.length, lugar: causo.lugar,
  });
  rodada.hidden = false;
  fala.textContent = causo.fala;
  fala.hidden = false;
  carimbo.hidden = true;
  revelacao.hidden = true;
  seguir.hidden = true;
  palpites.hidden = false;
  atualizarPlacar();
  titulo.focus();
}

function comecar() {
  quadro.classList.remove("abertura");
  obter("ponte").hidden = true;
  obter("carta").hidden = true;
  if (somPreferido && musica.paused) tocar(musica);
  ordem = [...causos];
  if (jogo.embaralhar) {
    for (let i = ordem.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
    }
  }
  respostas = [];
  indice = 0;
  mostrarPergunta();
}

function responder(palpite) {
  if (tela !== "pergunta") return;

  const causo = ordem[indice];
  const textos = jogo.textos;
  tela = "revelacao";
  const acertou = palpite === causo.verdade;

  respostas.push(acertou);
  quadro.classList.add("revelando");
  carimbo.dataset.tipo = causo.verdade ? "verdade" : "mentira";
  carimbo.textContent = causo.verdade ? textos.carimboVerdade : textos.carimboMentira;
  carimbo.hidden = false;
  veredito.textContent = formatar(textos.veredito, {
    reacao: acertou ? textos.acertou : textos.errou,
    resposta: causo.verdade ? textos.verdade : textos.mentira,
  });
  obter("explicacao").textContent = causo.revelacao;
  const fonte = obter("fonte");
  fonte.hidden = !(causo.fonte && causo.url);
  if (!fonte.hidden) {
    fonte.textContent = causo.fonte;
    fonte.href = causo.url;
  }
  obter("seguir-texto").textContent = indice + 1 === ordem.length ? textos.verResultado : textos.proximo;
  fala.hidden = true;
  palpites.hidden = true;
  revelacao.hidden = false;
  seguir.hidden = false;
  atualizarPlacar();
  veredito.focus();
  tocarEfeito(acertou);
}

function mostrarResultado() {
  tela = "fim";
  prepararQuadro(resultado);
  const pontos = respostas.filter(Boolean).length;
  const valores = { pontos, total: ordem.length };
  titulo.textContent = formatar(resultado.titulo, valores);
  rodada.textContent = resultado.rotulo;
  carimbo.dataset.tipo = "placar";
  carimbo.textContent = formatar(resultado.carimbo, valores);
  fala.textContent = pontos === ordem.length ? resultado.falaPerfeita : resultado.fala;
  fala.hidden = false;
  revelacao.hidden = true;
  obter("seguir-texto").textContent = jogo.textos.recomecar;
  titulo.focus();
}

seguir.addEventListener("click", () => {
  if (tela === "inicio" || tela === "fim") {
    comecar();
  } else if (tela === "revelacao") {
    indice++;
    if (indice === ordem.length) mostrarResultado();
    else mostrarPergunta();
  }
});

for (const botao of palpites.querySelectorAll("button")) {
  botao.addEventListener("click", () => responder(botao.dataset.palpite === "true"));
}

som.addEventListener("click", () => {
  somPreferido = musica.paused;
  if (somPreferido) tocar(musica);
  else {
    musica.pause();
    efeitoAtual?.pause();
  }
});
musica.addEventListener("play", atualizarSom);
musica.addEventListener("pause", atualizarSom);

async function carregar() {
  jogo = await lerJson("jogo.json");
  const textos = jogo.textos;
  document.title = textos.tituloPagina;
  obter("cabecalho").textContent = textos.cabecalho;
  obter("painel").setAttribute("aria-label", textos.rotuloPainel);
  som.setAttribute("aria-label", textos.rotuloSom);
  obter("opcao-verdade").textContent = textos.verdade;
  obter("opcao-mentira").textContent = textos.mentira;
  atualizarSom();

  try {
    [inicio, resultado, ...causos] = await Promise.all([
      lerJson(jogo.inicio), lerJson(jogo.resultado), ...jogo.causos.map(lerJson),
    ]);
    for (const [i, causo] of causos.entries()) {
      if (typeof causo.verdade !== "boolean") throw new Error(jogo.causos[i]);
      trilha.append(document.createElement("span"));
    }
  } catch (erro) {
    console.error(erro);
    titulo.textContent = textos.tituloPagina;
    fala.textContent = textos.erroAoCarregar;
    seguir.hidden = true;
    som.hidden = true;
    quadro.hidden = true;
    gibi.hidden = false;
    return;
  }

  trilha.style.setProperty("--colunas", Math.min(12, causos.length) || 1);
  if (jogo.assets.textura) {
    document.documentElement.style.setProperty("--textura", "url(" + JSON.stringify(jogo.assets.textura) + ")");
  }
  musica.src = jogo.assets.musica;
  musica.volume = .52;
  for (const nome of ["acerto", "erro"]) {
    const efeito = new Audio(jogo.assets[nome]);
    efeito.preload = "auto";
    efeito.volume = .72;
    efeitos[nome] = efeito;
  }
  mostrarInicio();
}

carregar().catch((erro) => console.error(erro));
