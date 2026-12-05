'use strict';

/*
 * Jogo de adivinhação com Busca Binária.
 *
 * O intervalo [baixo, alto] guarda os números que ainda podem ser o secreto.
 * A cada palpite errado, o palpite e todos os números do "lado errado" são
 * descartados, exatamente como a busca binária faz em uma lista ordenada.
 */

const DIFICULDADES = {
    facil: { nome: 'Fácil', maximo: 100, tentativas: 100 },
    medio: { nome: 'Médio', maximo: 100, tentativas: 15 },
    dificil: { nome: 'Difícil', maximo: 100, tentativas: 7 },
    impossivel: { nome: 'Impossível', maximo: 1000, tentativas: 10 },
};

const el = {
    botoesDificuldade: document.querySelectorAll('[data-dificuldade]'),
    areaJogo: document.getElementById('game-area'),
    mensagem: document.getElementById('message'),
    tentativas: document.getElementById('tentativas'),
    intervalo: document.getElementById('intervalo'),
    possiveis: document.getElementById('possiveis'),
    form: document.getElementById('guess-form'),
    palpite: document.getElementById('guess'),
    botaoPalpite: document.getElementById('btn-palpite'),
    botaoDica: document.getElementById('btn-dica'),
    erro: document.getElementById('erro-palpite'),
    grade: document.getElementById('grade'),
    historico: document.getElementById('historico'),
    modalVitoria: document.getElementById('winModal'),
    modalDerrota: document.getElementById('loseModal'),
    textoVitoria: document.getElementById('finalMoves'),
    dicaVitoria: document.getElementById('finalTip'),
    textoDerrota: document.getElementById('loseMessage'),
    dicaDerrota: document.getElementById('loseTip'),
};

const estado = {
    dificuldade: null,
    numeroSecreto: 0,
    baixo: 1, // menor número que ainda pode ser o secreto
    alto: 100, // maior número que ainda pode ser o secreto
    tentativasRestantes: 0,
    palpites: [],
    emAndamento: false,
    celulas: [], // quadrados da grade (posição 0 = número 1)
};

function plural(quantidade, singular, pluralTexto) {
    return `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
}

// Máximo de palpites que a busca binária precisa para achar qualquer número entre 1 e n
function tentativasBuscaBinaria(n) {
    return Math.ceil(Math.log2(n + 1));
}

function iniciarJogo(chave) {
    const config = DIFICULDADES[chave];
    if (!config) return;

    estado.dificuldade = chave;
    estado.numeroSecreto = Math.floor(Math.random() * config.maximo) + 1;
    estado.baixo = 1;
    estado.alto = config.maximo;
    estado.tentativasRestantes = config.tentativas;
    estado.palpites = [];
    estado.emAndamento = true;

    el.botoesDificuldade.forEach(botao => {
        botao.setAttribute('aria-pressed', String(botao.dataset.dificuldade === chave));
    });

    el.areaJogo.hidden = false;
    el.palpite.value = '';
    el.palpite.min = 1;
    el.palpite.max = config.maximo;
    el.palpite.disabled = false;
    el.botaoPalpite.disabled = false;
    el.botaoDica.disabled = false;
    el.erro.textContent = '';
    el.historico.innerHTML = '';

    mostrarMensagem(`Nível ${config.nome}: você tem ${plural(config.tentativas, 'tentativa', 'tentativas')}. Escolha um número de 1 a ${config.maximo}.`, 'info');
    criarGrade(config.maximo);
    atualizarPainel();
    el.palpite.focus();
}

function criarGrade(maximo) {
    const compacta = maximo > 100; // 1000 números: quadrados pequenos, sem rótulo
    const fragmento = document.createDocumentFragment();

    el.grade.classList.toggle('compacta', compacta);
    el.grade.innerHTML = '';
    estado.celulas = [];

    for (let numero = 1; numero <= maximo; numero++) {
        const celula = document.createElement('span');
        if (compacta) {
            celula.title = String(numero);
        } else {
            celula.textContent = String(numero);
        }
        fragmento.appendChild(celula);
        estado.celulas.push(celula);
    }
    el.grade.appendChild(fragmento);
}

function atualizarGrade({ meio = null, revelar = false } = {}) {
    estado.celulas.forEach((celula, indice) => {
        const numero = indice + 1;
        celula.className = numero < estado.baixo || numero > estado.alto ? 'descartado' : '';
    });
    estado.palpites.forEach(({ valor }) => estado.celulas[valor - 1].classList.add('palpite'));
    if (meio !== null) estado.celulas[meio - 1].classList.add('meio');
    if (revelar) estado.celulas[estado.numeroSecreto - 1].classList.add('alvo');
}

function atualizarPainel() {
    el.tentativas.textContent = estado.tentativasRestantes;
    el.intervalo.textContent = `${estado.baixo} – ${estado.alto}`;
    el.possiveis.textContent = estado.alto - estado.baixo + 1;
    atualizarGrade();
}

function mostrarMensagem(texto, tipo) {
    el.mensagem.textContent = texto;
    el.mensagem.className = `mensagem ${tipo}`;
}

function mostrarErro(texto) {
    el.erro.textContent = texto;
    el.palpite.focus();
}

function fazerPalpite(evento) {
    // Sem isso o formulário era enviado e a página recarregava, perdendo o jogo
    evento.preventDefault();
    if (!estado.emAndamento) return;

    const texto = el.palpite.value.trim();
    const palpite = Number(texto);

    if (texto === '' || !Number.isInteger(palpite)) {
        mostrarErro('Digite um número inteiro.');
        return;
    }
    if (palpite < estado.baixo || palpite > estado.alto) {
        mostrarErro(`Por favor, insira um número válido entre ${estado.baixo} e ${estado.alto}.`);
        return;
    }

    el.erro.textContent = '';
    estado.tentativasRestantes--;
    const usadas = DIFICULDADES[estado.dificuldade].tentativas - estado.tentativasRestantes;

    if (palpite === estado.numeroSecreto) {
        registrarPalpite(palpite, 'acerto');
        encerrarJogo(true, usadas);
        return;
    }

    let direcao;
    if (palpite > estado.numeroSecreto) {
        estado.alto = palpite - 1; // descarta o palpite e todos os maiores
        direcao = 'alto';
    } else {
        estado.baixo = palpite + 1; // descarta o palpite e todos os menores
        direcao = 'baixo';
    }
    registrarPalpite(palpite, direcao);

    if (estado.tentativasRestantes === 0) {
        encerrarJogo(false, usadas);
        return;
    }

    mostrarMensagem(`O número escolhido é muito ${direcao}. Você tem ${plural(estado.tentativasRestantes, 'tentativa restante', 'tentativas restantes')}.`, 'info');
    atualizarPainel();
    el.palpite.value = '';
    el.palpite.focus();
}

function registrarPalpite(valor, resultado) {
    const descricoes = { alto: 'muito alto', baixo: 'muito baixo', acerto: 'acertou!' };
    estado.palpites.push({ valor, resultado });

    const item = document.createElement('li');
    item.className = `palpite-${resultado}`;
    item.textContent = `${valor}: ${descricoes[resultado]}`;
    el.historico.appendChild(item);
}

function encerrarJogo(venceu, usadas) {
    const config = DIFICULDADES[estado.dificuldade];
    const ideal = tentativasBuscaBinaria(config.maximo);

    estado.emAndamento = false;
    el.palpite.disabled = true;
    el.botaoPalpite.disabled = true;
    el.botaoDica.disabled = true;
    atualizarPainel();
    atualizarGrade({ revelar: true });

    if (venceu) {
        mostrarMensagem(`Você acertou! O número era ${estado.numeroSecreto}.`, 'sucesso');
        el.textoVitoria.textContent = `Você acertou o número ${estado.numeroSecreto} com ${plural(usadas, 'tentativa', 'tentativas')}!`;
        el.dicaVitoria.textContent = usadas <= ideal
            ? `Eficiente como a busca binária, que garante o acerto em no máximo ${ideal} tentativas.`
            : `Chutando sempre o meio do intervalo (busca binária), você acertaria em no máximo ${ideal} tentativas.`;
        abrirModal(el.modalVitoria);
    } else {
        mostrarMensagem(`Suas tentativas acabaram. O número era ${estado.numeroSecreto}.`, 'erro');
        el.textoDerrota.textContent = `Você perdeu! O número correto era ${estado.numeroSecreto}.`;
        el.dicaDerrota.textContent = `Dica: chutando sempre o meio do intervalo, a busca binária encontra qualquer número de 1 a ${config.maximo} em no máximo ${ideal} tentativas.`;
        abrirModal(el.modalDerrota);
    }
}

function mostrarDica() {
    if (!estado.emAndamento) return;
    const meio = Math.floor((estado.baixo + estado.alto) / 2);
    atualizarGrade({ meio });
    mostrarMensagem(`Dica: a busca binária chutaria o meio do intervalo ${estado.baixo} – ${estado.alto}, ou seja, ${meio}.`, 'info');
    el.palpite.focus();
}

function abrirModal(modal) {
    if (!modal.open) modal.showModal();
}

el.botoesDificuldade.forEach(botao => {
    botao.addEventListener('click', () => iniciarJogo(botao.dataset.dificuldade));
});

el.form.addEventListener('submit', fazerPalpite);
el.botaoDica.addEventListener('click', mostrarDica);

document.querySelectorAll('.jogar-novamente').forEach(botao => {
    botao.addEventListener('click', () => {
        botao.closest('dialog').close();
        iniciarJogo(estado.dificuldade);
    });
});
