const REGRAS = {
  lotofacil: { nome: "Lotofácil", minNum: 1, maxNum: 25, minDez: 15, maxDez: 20, padrao: 15, cor: "#930089", hover: "#74006c", bg: "#fbf5fa" },
  megasena:  { nome: "Mega-Sena", minNum: 1, maxNum: 60, minDez: 6,  maxDez: 20, padrao: 6,  cor: "#209869", hover: "#177550", bg: "#f0fdf4" },
  quina:     { nome: "Quina",     minNum: 1, maxNum: 80, minDez: 5,  maxDez: 15, padrao: 5,  cor: "#260085", hover: "#1b0061", bg: "#f5f3ff" },
  lotomania: { nome: "Lotomania", minNum: 0, maxNum: 99, minDez: 50, maxDez: 50, padrao: 50, cor: "#e67300", hover: "#bf6000", bg: "#fff7ed" }
};

const selModalidade = document.getElementById("modalidade");
const selDezenas = document.getElementById("qtdDezenas");
const txtJogos = document.getElementById("jogos");
const inputArquivo = document.getElementById("inputArquivo");

function atualizarOpcoesModalidade() {
  const mod = REGRAS[selModalidade.value];
  const root = document.documentElement;
  root.style.setProperty("--tema", mod.cor);
  root.style.setProperty("--tema-hover", mod.hover);
  root.style.setProperty("--tema-bg", mod.bg);

  document.getElementById("badgeModalidade").textContent = mod.nome;

  selDezenas.innerHTML = "";
  for (let i = mod.minDez; i <= mod.maxDez; i++) {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = `${i} dezenas`;
    if (i === mod.padrao) opt.selected = true;
    selDezenas.appendChild(opt);
  }
}

function atualizarContador() {
  const linhas = txtJogos.value.trim().split("\n").filter(l => l.trim() !== "");
  document.getElementById("resumoQtd").textContent = `${linhas.length} jogo(s)`;
}

function extrairNumeros(texto, min, max) {
  return [...new Set(
    texto.split(/[\s,;.-]+/)
      .filter(n => n !== "")
      .map(n => parseInt(n, 10))
      .filter(n => !isNaN(n) && n >= min && n <= max)
  )];
}

// FORMATAÇÃO AUTOMÁTICA A CADA 2 DÍGITOS (0102 -> 01 02)
txtJogos.addEventListener("input", (e) => {
  if (e.inputType && e.inputType.startsWith("delete")) {
    atualizarContador();
    return;
  }

  const posCursor = txtJogos.selectionStart;
  const tamanhoAntes = txtJogos.value.length;

  const linhasFormatadas = txtJogos.value.split("\n").map(linha => {
    const apenasDigitos = linha.replace(/\D/g, "");
    const pares = apenasDigitos.match(/.{1,2}/g);
    if (!pares) return "";

    let resultado = pares.join(" ");
    if (apenasDigitos.length % 2 === 0 && apenasDigitos.length > 0) {
      resultado += " ";
    }
    return resultado;
  });

  const novoValor = linhasFormatadas.join("\n");
  if (txtJogos.value !== novoValor) {
    txtJogos.value = novoValor;
    const diferenca = novoValor.length - tamanhoAntes;
    txtJogos.setSelectionRange(posCursor + diferenca, posCursor + diferenca);
  }

  atualizarContador();
});

selModalidade.addEventListener("change", atualizarOpcoesModalidade);
atualizarOpcoesModalidade();

// GERAR PALPITES
document.getElementById("btnGerar").addEventListener("click", () => {
  const mod = REGRAS[selModalidade.value];
  const qtdDezenas = parseInt(selDezenas.value, 10);
  const qtdJogos = parseInt(document.getElementById("qtdJogos").value, 10);

  const fixas = extrairNumeros(document.getElementById("fixas").value, mod.minNum, mod.maxNum);
  const excluidas = extrairNumeros(document.getElementById("excluidas").value, mod.minNum, mod.maxNum);

  if (fixas.some(n => excluidas.includes(n))) return alert("Erro: Mesmo número em Fixas e Excluídas.");
  if (fixas.length > qtdDezenas) return alert(`Erro: Máximo de ${qtdDezenas} dezenas por jogo.`);

  const disponiveis = [];
  for (let n = mod.minNum; n <= mod.maxNum; n++) {
    if (!fixas.includes(n) && !excluidas.includes(n)) disponiveis.push(n);
  }

  const faltam = qtdDezenas - fixas.length;
  if (disponiveis.length < faltam) return alert("Erro: Números insuficientes após exclusões.");

  const novosJogos = [];
  for (let i = 0; i < qtdJogos; i++) {
    const pool = [...disponiveis];
    for (let j = pool.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [pool[j], pool[k]] = [pool[k], pool[j]];
    }
    const combinado = [...fixas, ...pool.slice(0, faltam)]
      .sort((a, b) => a - b)
      .map(n => String(n).padStart(2, "0"))
      .join(" ");
    novosJogos.push(combinado);
  }

  const atual = txtJogos.value.trim();
  txtJogos.value = atual ? atual + "\n" + novosJogos.join("\n") : novosJogos.join("\n");
  atualizarContador();
});

// BOTÃO ADICIONAR (CARREGAR ARQUIVO .TXT / .CSV)
document.getElementById("btnAdicionar").addEventListener("click", () => {
  inputArquivo.value = ""; // Permite selecionar o mesmo arquivo novamente se quiser
  inputArquivo.click();
});

inputArquivo.addEventListener("change", (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;

  const leitor = new FileReader();
  leitor.onload = (evento) => {
    const mod = REGRAS[selModalidade.value];
    const linhasBrutas = evento.target.result.split(/\r?\n/).filter(l => l.trim() !== "");
    const jogosImportados = [];

    for (const linha of linhasBrutas) {
      const nums = extrairNumeros(linha, mod.minNum, mod.maxNum).sort((a, b) => a - b);
      if (nums.length > 0) {
        jogosImportados.push(nums.map(n => String(n).padStart(2, "0")).join(" "));
      }
    }

    if (jogosImportados.length === 0) {
      return alert("Nenhum número válido encontrado neste arquivo.");
    }

    const atual = txtJogos.value.trim();
    txtJogos.value = atual ? atual + "\n" + jogosImportados.join("\n") : jogosImportados.join("\n");
    atualizarContador();
  };
  leitor.readAsText(arquivo, "UTF-8");
});

// BOTÃO SALVAR (.TXT)
document.getElementById("btnBaixar").addEventListener("click", () => {
  const conteudo = txtJogos.value.trim();
  if (!conteudo) return alert("A lista está vazia!");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([conteudo], { type: "text/plain;charset=utf-8" }));
  a.download = `jogos_${selModalidade.value}_${new Date().toISOString().slice(0,10)}.txt`;
  a.click();
});

// BOTÃO LIMPAR
document.getElementById("btnLimpar").addEventListener("click", () => {
  txtJogos.value = "";
  atualizarContador();
});

// ENVIAR PARA O CARRINHO
document.getElementById("btnPreencher").addEventListener("click", async () => {
  const mod = REGRAS[selModalidade.value];
  const linhas = txtJogos.value.trim().split("\n").filter(l => l.trim() !== "");
  if (!linhas.length) return alert("Gere, digite ou adicione pelo menos um jogo!");

  const listaJogos = [];
  for (let i = 0; i < linhas.length; i++) {
    const nums = extrairNumeros(linhas[i], mod.minNum, mod.maxNum).sort((a, b) => a - b);
    if (nums.length < mod.minDez || nums.length > mod.maxDez) {
      return alert(`Erro na linha ${i + 1}: precisa ter entre ${mod.minDez} e ${mod.maxDez} dezenas.`);
    }
    listaJogos.push(nums.map(n => String(n).padStart(2, "0")));
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: executarNaPaginaCaixa,
    args: [listaJogos, mod.minDez]
  });
});

async function executarNaPaginaCaixa(listaJogos, minDezenasModalidade) {
  const esperar = (ms) => new Promise(r => setTimeout(r, ms));
  for (const jogo of listaJogos) {
    document.getElementById("limparvolante")?.click();
    await esperar(200);
    const btnAumentar = document.getElementById("aumentarnumero");
    if (jogo.length > minDezenasModalidade && btnAumentar) {
      for (let k = minDezenasModalidade; k < jogo.length; k++) {
        btnAumentar.click();
        await esperar(150);
      }
    }
    for (const dezena of jogo) {
      const btn = document.getElementById(`n${dezena}`) || 
                  Array.from(document.querySelectorAll("ul.chosen-numbers li a")).find(el => el.textContent.trim() === dezena);
      if (btn) { btn.click(); await esperar(80); }
    }
    await esperar(300);
    const btnCarrinho = document.getElementById("colocarnocarrinho");
    if (btnCarrinho && !btnCarrinho.disabled) {
      btnCarrinho.click();
      await esperar(950);
    } else {
      alert("Erro: Botão 'Colocar no carrinho' indisponível. Verifique se está na aba correta.");
      return;
    }
  }
  alert(`Concluído! ${listaJogos.length} jogo(s) enviados ao carrinho.`);
}
