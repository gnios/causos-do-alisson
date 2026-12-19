async function carregarCarta() {
  const resposta = await fetch("slides/carta.json", { cache: "no-store" });
  if (!resposta.ok) throw new Error("slides/carta.json (" + resposta.status + ")");
  const carta = await resposta.json();

  document.title = carta.tituloPagina;
  for (const id of ["cabecalho", "saudacao", "assinatura", "convite", "botao"]) {
    document.getElementById(id).textContent = carta[id];
  }
  for (const id of ["retrato", "ilustracao"]) {
    if (carta[id]) {
      const imagem = document.getElementById(id);
      imagem.src = carta[id];
      imagem.hidden = false;
    }
  }
  const texto = document.getElementById("carta-texto");
  for (const trecho of carta.paragrafos) {
    const paragrafo = document.createElement("p");
    paragrafo.textContent = trecho;
    texto.append(paragrafo);
  }
  document.querySelector(".gibi").hidden = false;
}

carregarCarta().catch((erro) => console.error(erro));
