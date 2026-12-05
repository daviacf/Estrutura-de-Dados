'use strict';

/*
 * Torre de Hanói.
 *
 * Cada torre é uma PILHA (array): o último elemento é o disco do topo.
 * Mover um disco = pop() na torre de origem + push() na torre de destino.
 * A tela é sempre desenhada a partir dessas pilhas, então o que aparece
 * na página nunca fica fora de sincronia com o estado do jogo.
 */

const torresEl = document.querySelectorAll('.tower');
const containerTorres = document.getElementById('towers');
const seletorDiscos = document.getElementById('num-discos');
const botaoReiniciar = document.getElementById('reset');
const botaoResolver = document.getElementById('resolver');
const movimentosEl = document.getElementById('moves');
const minimoEl = document.getElementById('minimo');
const mensagemEl = document.getElementById('message');
const modalVitoria = document.getElementById('winModal');
const textoVitoria = document.getElementById('finalMoves');
const dicaVitoria = document.getElementById('finalTip');
const botaoJogarNovamente = document.getElementById('closeModal');

const TORRE_FINAL = 2;
const SOBRESCRITOS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

let pilhas = [[], [], []];
let numDiscos = Number(seletorDiscos.value);
let movimentos = 0;
let torreSelecionada = null; // índice da torre de onde o disco será retirado
let concluido = false;
let resolvendo = false;
let timerSolucao = null;
let timerMensagem = null;

// Menor número de movimentos possível: 2^n − 1
function minimoMovimentos(n) {
    return 2 ** n - 1;
}

function formulaMinimo(n) {
    return `2${SOBRESCRITOS[n]} − 1`;
}

// peek: consulta o disco do topo sem removê-lo
function topo(pilha) {
    return pilha[pilha.length - 1];
}

function iniciarJogo() {
    pararSolucao();
    numDiscos = Number(seletorDiscos.value);
    pilhas = [[], [], []];
    for (let tamanho = numDiscos; tamanho >= 1; tamanho--) {
        pilhas[0].push(tamanho); // o maior disco fica embaixo
    }
    movimentos = 0;
    torreSelecionada = null;
    concluido = false;

    containerTorres.style.setProperty('--num-discos', numDiscos);
    minimoEl.textContent = `Mínimo possível: ${minimoMovimentos(numDiscos)}`;
    limparMensagem();
    desenhar();
}

function movimentoValido(origem, destino) {
    const disco = topo(pilhas[origem]);
    const discoDestino = topo(pilhas[destino]);
    // Compara números (antes comparava textos, e "10" < "9" seria verdadeiro)
    return disco !== undefined && (discoDestino === undefined || disco < discoDestino);
}

function moverDisco(origem, destino) {
    pilhas[destino].push(pilhas[origem].pop());
    movimentos++;
}

function selecionarTorre(indice) {
    if (resolvendo || concluido) return;

    if (torreSelecionada === null) {
        if (pilhas[indice].length === 0) {
            mostrarMensagem('Essa torre está vazia. Escolha uma torre com discos.', 'erro');
            return;
        }
        torreSelecionada = indice;
    } else if (torreSelecionada === indice) {
        torreSelecionada = null; // clicar de novo na mesma torre cancela a seleção
    } else if (movimentoValido(torreSelecionada, indice)) {
        moverDisco(torreSelecionada, indice);
        torreSelecionada = null;
        limparMensagem();
    } else {
        mostrarMensagem('Movimento inválido! Você não pode colocar um disco maior sobre um menor.', 'erro');
    }

    desenhar();
    verificarVitoria();
}

function criarDisco(tamanho) {
    const disco = document.createElement('span');
    const matiz = Math.round(((tamanho - 1) * 300) / numDiscos);
    disco.className = 'disk';
    disco.dataset.size = tamanho;
    disco.textContent = tamanho;
    disco.style.setProperty('--tamanho', tamanho);
    disco.style.setProperty('--cor', `hsl(${matiz}, 70%, 45%)`);
    return disco;
}

function descreverTorre(indice) {
    const discos = pilhas[indice];
    const conteudo = discos.length ? `discos ${discos.join(', ')}, topo ${topo(discos)}` : 'vazia';
    const selecao = indice === torreSelecionada ? ', selecionada' : '';
    return `Torre ${indice + 1}: ${conteudo}${selecao}`;
}

function desenhar() {
    torresEl.forEach((torreEl, indice) => {
        const selecionada = indice === torreSelecionada;
        const destinoValido = torreSelecionada !== null && !selecionada && movimentoValido(torreSelecionada, indice);

        torreEl.replaceChildren(...pilhas[indice].map(criarDisco));
        if (selecionada) torreEl.lastElementChild.classList.add('selected');
        torreEl.classList.toggle('origem', selecionada);
        torreEl.classList.toggle('destino-valido', destinoValido);
        torreEl.disabled = resolvendo;
        torreEl.setAttribute('aria-label', descreverTorre(indice));
    });

    movimentosEl.textContent = `Movimentos: ${movimentos}`;
    seletorDiscos.disabled = resolvendo;
    botaoResolver.disabled = resolvendo;
}

function verificarVitoria() {
    if (concluido || pilhas[TORRE_FINAL].length !== numDiscos) return;

    const minimo = minimoMovimentos(numDiscos);
    concluido = true;
    textoVitoria.textContent = `Você resolveu a torre com ${numDiscos} discos em ${movimentos} movimentos.`;
    dicaVitoria.textContent = movimentos === minimo
        ? 'Perfeito! Esse é o menor número de movimentos possível. 🏆'
        : `O mínimo possível é ${minimo} movimentos (${formulaMinimo(numDiscos)}). Consegue chegar lá?`;
    mostrarMensagem('Torre concluída! Clique em Reiniciar para jogar de novo.', 'sucesso', false);
    if (!modalVitoria.open) modalVitoria.showModal();
}

/*
 * Solução recursiva clássica: para levar n discos da origem ao destino,
 * leve n − 1 discos para a torre auxiliar, mova o maior disco para o destino
 * e depois leve os n − 1 discos da auxiliar para o destino.
 */
function gerarSolucao(n, origem, destino, auxiliar, passos = []) {
    if (n === 0) return passos;
    gerarSolucao(n - 1, origem, auxiliar, destino, passos);
    passos.push([origem, destino]);
    gerarSolucao(n - 1, auxiliar, destino, origem, passos);
    return passos;
}

function resolverAutomaticamente() {
    iniciarJogo();
    const passos = gerarSolucao(numDiscos, 0, TORRE_FINAL, 1);
    const intervalo = Math.max(60, Math.min(400, 8000 / passos.length));
    let passo = 0;

    resolvendo = true;
    mostrarMensagem(`Resolvendo com recursão: ${passos.length} movimentos...`, 'info', false);
    desenhar();

    timerSolucao = setInterval(() => {
        const [origem, destino] = passos[passo++];
        moverDisco(origem, destino);
        if (passo === passos.length) {
            pararSolucao();
            concluido = true;
            mostrarMensagem(`Solução concluída em ${movimentos} movimentos, o mínimo possível (${formulaMinimo(numDiscos)}). Clique em Reiniciar para jogar.`, 'sucesso', false);
        }
        desenhar();
    }, intervalo);
}

function pararSolucao() {
    clearInterval(timerSolucao);
    timerSolucao = null;
    resolvendo = false;
}

function mostrarMensagem(texto, tipo, temporaria = true) {
    clearTimeout(timerMensagem); // evita que um timer antigo apague a mensagem nova
    mensagemEl.textContent = texto;
    mensagemEl.className = `mensagem ${tipo}`;
    if (temporaria) timerMensagem = setTimeout(limparMensagem, 3000);
}

function limparMensagem() {
    clearTimeout(timerMensagem);
    mensagemEl.textContent = '';
    mensagemEl.className = 'mensagem';
}

torresEl.forEach((torreEl, indice) => {
    torreEl.addEventListener('click', () => selecionarTorre(indice));
});

botaoReiniciar.addEventListener('click', iniciarJogo);
seletorDiscos.addEventListener('change', iniciarJogo);
botaoResolver.addEventListener('click', resolverAutomaticamente);
botaoJogarNovamente.addEventListener('click', () => {
    modalVitoria.close();
    iniciarJogo();
});

// Atalhos: 1, 2 e 3 escolhem as torres; Esc cancela a seleção
document.addEventListener('keydown', evento => {
    if (modalVitoria.open || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (evento.target.closest('input, select, textarea')) return;

    if (['1', '2', '3'].includes(evento.key)) {
        selecionarTorre(Number(evento.key) - 1);
    } else if (evento.key === 'Escape' && torreSelecionada !== null) {
        torreSelecionada = null;
        desenhar();
    }
});

iniciarJogo();
