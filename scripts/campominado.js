'use strict';

/*
 * Campo Minado.
 *
 * O tabuleiro é uma MATRIZ campo[linha][coluna]. Cada célula guarda:
 *   valor:    -1 = mina; 0 a 8 = quantidade de minas nas 8 células vizinhas
 *   aberta:   se o jogador já revelou a célula
 *   bandeira: se o jogador marcou a célula como mina
 *   el:       o botão que representa a célula na página
 */

const NIVEIS = {
    iniciante: { linhas: 9, colunas: 9, bombas: 10 },
    intermediario: { linhas: 16, colunas: 16, bombas: 40 },
    especialista: { linhas: 16, colunas: 30, bombas: 99 },
};
const TAMANHO_MIN = 2;
const TAMANHO_MAX = 30;
const BOMBA = -1;

// Deslocamentos (linha, coluna) das 8 células vizinhas
const DIRECOES = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
];

const el = {
    form: document.getElementById('info'),
    nivel: document.getElementById('nivel'),
    linhas: document.getElementById('x'),
    colunas: document.getElementById('y'),
    bombas: document.getElementById('bombas'),
    mensagem: document.getElementById('mensagem'),
    contador: document.getElementById('contador-bombas'),
    tempo: document.getElementById('tempo'),
    modoBandeira: document.getElementById('modo-bandeira'),
    mostrar: document.getElementById('mostrar'),
    campo: document.getElementById('campo'),
    modalVitoria: document.getElementById('modal-vitoria'),
    modalDerrota: document.getElementById('modal-derrota'),
    detalheVitoria: document.getElementById('detalhe-vitoria'),
    detalheDerrota: document.getElementById('detalhe-derrota'),
};

let linhas = 0;
let colunas = 0;
let numBombas = 0;
let campo = [];
let tabuleiroEl = null;
let minasGeradas = false;
let celulasAbertas = 0;
let bandeiras = 0;
let partidaAtiva = false;
let modoBandeira = false;
let inicio = 0;
let cronometro = null;

function plural(quantidade, singular, pluralTexto) {
    return `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
}

function mostrarMensagem(texto, tipo = '') {
    el.mensagem.textContent = texto;
    el.mensagem.className = `mensagem ${tipo}`;
}

// ---------- Configuração ----------

function lerConfiguracao() {
    const textos = [el.linhas, el.colunas, el.bombas].map(input => input.value.trim());
    const numeros = textos.map(Number);

    if (textos.some(texto => texto === '') || !numeros.every(Number.isInteger)) {
        return { erro: 'Preencha linhas, colunas e bombas com números inteiros.' };
    }

    const [qtdLinhas, qtdColunas, qtdBombas] = numeros;
    if ([qtdLinhas, qtdColunas].some(n => n < TAMANHO_MIN || n > TAMANHO_MAX)) {
        return { erro: `Linhas e colunas devem estar entre ${TAMANHO_MIN} e ${TAMANHO_MAX}.` };
    }

    const maxBombas = qtdLinhas * qtdColunas - 1; // precisa sobrar ao menos uma célula livre
    if (qtdBombas < 1 || qtdBombas > maxBombas) {
        return { erro: `O número de bombas deve estar entre 1 e ${maxBombas} para um campo ${qtdLinhas}×${qtdColunas}.` };
    }

    return { linhas: qtdLinhas, colunas: qtdColunas, bombas: qtdBombas };
}

function novoJogo() {
    const config = lerConfiguracao();
    if (config.erro) {
        mostrarMensagem(config.erro, 'erro');
        return;
    }

    pararCronometro();
    linhas = config.linhas;
    colunas = config.colunas;
    numBombas = config.bombas;
    campo = criarMatriz(linhas, colunas);
    minasGeradas = false;
    celulasAbertas = 0;
    bandeiras = 0;
    partidaAtiva = true;
    inicio = 0;
    el.tempo.textContent = '0';

    desenharTabuleiro();
    definirMostrar(false);
    atualizarContador();
    mostrarMensagem('Clique em qualquer célula para começar. A primeira jogada nunca tem mina!', 'info');
}

// ---------- Matriz ----------

function criarMatriz(qtdLinhas, qtdColunas) {
    const matriz = [];
    for (let i = 0; i < qtdLinhas; i++) {
        matriz[i] = [];
        for (let j = 0; j < qtdColunas; j++) {
            matriz[i][j] = { valor: 0, aberta: false, bandeira: false, el: null };
        }
    }
    return matriz;
}

// Lista as posições vizinhas que existem dentro do tabuleiro
function vizinhos(i, j) {
    const lista = [];
    for (const [di, dj] of DIRECOES) {
        const vi = i + di;
        const vj = j + dj;
        if (vi >= 0 && vi < linhas && vj >= 0 && vj < colunas) lista.push([vi, vj]);
    }
    return lista;
}

/*
 * As minas só são sorteadas no primeiro clique, fora da célula clicada
 * (e, se houver espaço, fora das vizinhas dela). Assim a primeira jogada
 * nunca perde. "segura" pode ser null quando não há célula a proteger.
 */
function gerarMinas(segura) {
    const protegidas = new Set();
    if (segura) {
        const [si, sj] = segura;
        protegidas.add(si * colunas + sj);
        const vizinhasSeguras = vizinhos(si, sj);
        if (linhas * colunas - numBombas >= vizinhasSeguras.length + 1) {
            vizinhasSeguras.forEach(([vi, vj]) => protegidas.add(vi * colunas + vj));
        }
    }

    const candidatas = [];
    for (let i = 0; i < linhas; i++) {
        for (let j = 0; j < colunas; j++) {
            if (!protegidas.has(i * colunas + j)) candidatas.push([i, j]);
        }
    }

    // Fisher–Yates parcial: sorteia numBombas posições diferentes
    for (let k = 0; k < numBombas; k++) {
        const sorteada = k + Math.floor(Math.random() * (candidatas.length - k));
        [candidatas[k], candidatas[sorteada]] = [candidatas[sorteada], candidatas[k]];
        const [i, j] = candidatas[k];
        campo[i][j].valor = BOMBA;
    }

    // Cada célula sem mina guarda quantas minas existem ao seu redor
    for (let i = 0; i < linhas; i++) {
        for (let j = 0; j < colunas; j++) {
            const celula = campo[i][j];
            if (celula.valor !== BOMBA) {
                celula.valor = vizinhos(i, j).filter(([vi, vj]) => campo[vi][vj].valor === BOMBA).length;
            }
            celula.el.dataset.valor = celula.valor;
            celula.el.dataset.espiar = celula.valor === BOMBA ? '💣' : (celula.valor || '');
        }
    }

    minasGeradas = true;
}

// ---------- Desenho ----------

function desenharTabuleiro() {
    const fragmento = document.createDocumentFragment();

    tabuleiroEl = document.createElement('div');
    tabuleiroEl.className = 'tabuleiro';
    tabuleiroEl.classList.toggle('modo-bandeira', modoBandeira);
    tabuleiroEl.style.setProperty('--colunas', colunas);
    tabuleiroEl.setAttribute('role', 'group');
    tabuleiroEl.setAttribute('aria-label', `Tabuleiro com ${linhas} linhas e ${colunas} colunas`);

    for (let i = 0; i < linhas; i++) {
        for (let j = 0; j < colunas; j++) {
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.dataset.linha = i;
            botao.dataset.coluna = j;
            campo[i][j].el = botao;
            atualizarCelula(i, j);
            fragmento.appendChild(botao);
        }
    }

    tabuleiroEl.appendChild(fragmento);
    el.campo.replaceChildren(tabuleiroEl);
}

function atualizarCelula(i, j) {
    const celula = campo[i][j];
    const botao = celula.el;
    let texto = '';
    let descricao = 'fechada';

    botao.className = 'celula';
    if (celula.aberta) {
        botao.classList.add('aberta');
        if (celula.valor === BOMBA) {
            botao.classList.add('mina');
            texto = '💣';
            descricao = 'mina';
        } else if (celula.valor > 0) {
            texto = String(celula.valor);
            descricao = plural(celula.valor, 'mina vizinha', 'minas vizinhas');
        } else {
            descricao = 'vazia';
        }
    } else if (celula.bandeira) {
        botao.classList.add('bandeira');
        texto = '🚩';
        descricao = 'bandeira';
    }

    // O conteúdo fica separado da bandeira: antes, colocar a bandeira apagava
    // a imagem do número e o jogo travava ao abrir a célula depois.
    botao.textContent = texto;
    botao.setAttribute('aria-label', `Linha ${i + 1}, coluna ${j + 1}: ${descricao}`);
}

function atualizarContador() {
    el.contador.textContent = numBombas - bandeiras;
}

// ---------- Jogadas ----------

function jogar(i, j, marcar) {
    if (!partidaAtiva) return;
    if (campo[i][j].aberta) {
        abrirVizinhas(i, j);
    } else if (marcar) {
        alternarBandeira(i, j);
    } else {
        abrir(i, j);
    }
}

function abrir(i, j) {
    const celula = campo[i][j];
    if (celula.aberta || celula.bandeira) return; // a bandeira protege contra cliques acidentais

    if (!minasGeradas) gerarMinas([i, j]);
    if (!cronometro) {
        iniciarCronometro();
        mostrarMensagem('');
    }

    if (celula.valor === BOMBA) {
        perder(i, j);
        return;
    }
    abrirArea(i, j);
    verificarVitoria();
}

/*
 * Abre a célula e, se ela for vazia (0), abre também as vizinhas usando uma
 * FILA (busca em largura). A versão antiga era recursiva e estourava a pilha
 * de chamadas ("Maximum call stack size exceeded") em tabuleiros grandes.
 */
function abrirArea(linhaInicial, colunaInicial) {
    const fila = [[linhaInicial, colunaInicial]];

    for (let frente = 0; frente < fila.length; frente++) {
        const [i, j] = fila[frente];
        const celula = campo[i][j];
        if (celula.aberta || celula.bandeira) continue;

        celula.aberta = true;
        celulasAbertas++;
        atualizarCelula(i, j);

        if (celula.valor === 0) {
            for (const [vi, vj] of vizinhos(i, j)) {
                const vizinha = campo[vi][vj];
                if (!vizinha.aberta && !vizinha.bandeira) fila.push([vi, vj]);
            }
        }
    }
}

// Clique em um número já aberto: se há bandeiras suficientes ao redor,
// abre as outras vizinhas de uma vez (atalho clássico do Campo Minado)
function abrirVizinhas(i, j) {
    const celula = campo[i][j];
    if (celula.valor <= 0) return;

    const lista = vizinhos(i, j);
    const marcadas = lista.filter(([vi, vj]) => campo[vi][vj].bandeira).length;
    if (marcadas !== celula.valor) return;

    for (const [vi, vj] of lista) {
        const vizinha = campo[vi][vj];
        if (vizinha.aberta || vizinha.bandeira) continue;
        if (vizinha.valor === BOMBA) {
            perder(vi, vj);
            return;
        }
        abrirArea(vi, vj);
    }
    verificarVitoria();
}

function alternarBandeira(i, j) {
    const celula = campo[i][j];
    if (!partidaAtiva || celula.aberta) return;

    celula.bandeira = !celula.bandeira;
    bandeiras += celula.bandeira ? 1 : -1;
    atualizarCelula(i, j);
    atualizarContador();
}

function verificarVitoria() {
    if (partidaAtiva && celulasAbertas === linhas * colunas - numBombas) {
        encerrar(true);
    }
}

function perder(i, j) {
    campo[i][j].aberta = true;
    atualizarCelula(i, j);
    campo[i][j].el.classList.add('explodiu');
    encerrar(false);
}

function encerrar(venceu) {
    partidaAtiva = false;
    pararCronometro();
    const segundos = tempoDecorrido();
    el.tempo.textContent = segundos;

    for (let i = 0; i < linhas; i++) {
        for (let j = 0; j < colunas; j++) {
            const celula = campo[i][j];
            if (celula.valor === BOMBA && !celula.bandeira && !celula.aberta) {
                // Na vitória as minas ganham bandeira; na derrota, são reveladas
                if (venceu) celula.bandeira = true;
                else celula.aberta = true;
                atualizarCelula(i, j);
            } else if (!venceu && celula.bandeira && celula.valor !== BOMBA) {
                celula.el.classList.add('errada');
                celula.el.textContent = '❌';
                celula.el.setAttribute('aria-label', `Linha ${i + 1}, coluna ${j + 1}: bandeira errada`);
            }
        }
    }

    if (venceu) {
        bandeiras = numBombas;
        atualizarContador();
    }
    tabuleiroEl.classList.add('encerrado');

    if (venceu) {
        mostrarMensagem(`Você venceu em ${plural(segundos, 'segundo', 'segundos')}! Clique em Novo Jogo para jogar de novo.`, 'sucesso');
        el.detalheVitoria.textContent = `Campo ${linhas}×${colunas} com ${plural(numBombas, 'bomba', 'bombas')} limpo em ${plural(segundos, 'segundo', 'segundos')}.`;
        abrirModal(el.modalVitoria);
    } else {
        const seguras = linhas * colunas - numBombas;
        mostrarMensagem('Fim de jogo! Clique em Novo Jogo para tentar de novo.', 'erro');
        el.detalheDerrota.textContent = `Você abriu ${celulasAbertas} de ${seguras} células seguras.`;
        abrirModal(el.modalDerrota);
    }
}

function abrirModal(modal) {
    if (!modal.open) modal.showModal();
}

// ---------- Cronômetro ----------

function tempoDecorrido() {
    return inicio ? Math.floor((Date.now() - inicio) / 1000) : 0;
}

function iniciarCronometro() {
    inicio = Date.now();
    cronometro = setInterval(() => {
        el.tempo.textContent = tempoDecorrido();
    }, 1000);
}

function pararCronometro() {
    clearInterval(cronometro);
    cronometro = null;
}

// ---------- "Mostrar matriz" ----------

// Mostra o conteúdo das células fechadas sem abri-las (não altera o jogo)
function definirMostrar(ativo) {
    if (ativo && !minasGeradas && partidaAtiva) gerarMinas(null);
    el.mostrar.setAttribute('aria-pressed', String(ativo));
    el.mostrar.textContent = ativo ? 'Ocultar matriz' : 'Mostrar matriz';
    if (tabuleiroEl) tabuleiroEl.classList.toggle('revelado', ativo);
}

// ---------- Eventos ----------

function celulaDoEvento(evento) {
    const botao = evento.target.closest('.celula');
    return botao ? [Number(botao.dataset.linha), Number(botao.dataset.coluna)] : null;
}

el.campo.addEventListener('click', evento => {
    const posicao = celulaDoEvento(evento);
    if (posicao) jogar(posicao[0], posicao[1], modoBandeira);
});

// Botão direito (e toque longo no Android) coloca ou tira a bandeira
el.campo.addEventListener('contextmenu', evento => {
    const posicao = celulaDoEvento(evento);
    if (!posicao) return;
    evento.preventDefault();
    alternarBandeira(posicao[0], posicao[1]);
});

el.campo.addEventListener('keydown', evento => {
    if (evento.key !== 'f' && evento.key !== 'F') return;
    const posicao = celulaDoEvento(evento);
    if (!posicao) return;
    evento.preventDefault();
    alternarBandeira(posicao[0], posicao[1]);
});

el.form.addEventListener('submit', evento => {
    evento.preventDefault();
    novoJogo();
});

el.nivel.addEventListener('change', () => {
    const nivel = NIVEIS[el.nivel.value];
    if (!nivel) return; // "Personalizado": o jogador preenche os campos
    el.linhas.value = nivel.linhas;
    el.colunas.value = nivel.colunas;
    el.bombas.value = nivel.bombas;
    novoJogo();
});

[el.linhas, el.colunas, el.bombas].forEach(input => {
    input.addEventListener('input', () => {
        el.nivel.value = 'personalizado';
    });
});

el.modoBandeira.addEventListener('click', () => {
    modoBandeira = !modoBandeira;
    el.modoBandeira.setAttribute('aria-pressed', String(modoBandeira));
    if (tabuleiroEl) tabuleiroEl.classList.toggle('modo-bandeira', modoBandeira);
});

el.mostrar.addEventListener('click', () => {
    definirMostrar(el.mostrar.getAttribute('aria-pressed') !== 'true');
});

document.querySelectorAll('.jogar-novamente').forEach(botao => {
    botao.addEventListener('click', () => {
        botao.closest('dialog').close();
        novoJogo();
    });
});

novoJogo();
