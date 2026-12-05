"""Jogo de adivinhação (versão de terminal) baseado na ideia da busca binária.

Funciona em qualquer Python 3.6+. Para jogar: python BuscaBinaria.py
"""
import math
import random

# opção: (nome, maior número possível, tentativas)
DIFICULDADES = {
    1: ('Fácil', 100, 100),
    2: ('Médio', 100, 15),
    3: ('Difícil', 100, 7),
    4: ('Impossível', 1000, 10),
}

MENU = '''
    ######################################################
                       JOGO DE ADIVINHAÇÃO

    1-Fácil       (100 tentativas, números de 1 a 100)
    2-Médio       (15 tentativas, números de 1 a 100)
    3-Difícil     (7 tentativas, números de 1 a 100)
    4-Impossível  (10 tentativas, números de 1 a 1000)
    ######################################################
'''


def plural(quantidade, singular, plural_texto):
    return f'{quantidade} {singular if quantidade == 1 else plural_texto}'


def ler_inteiro(mensagem, minimo, maximo):
    """Pede um número até o jogador digitar um inteiro entre minimo e maximo."""
    while True:
        texto = input(mensagem).strip()
        try:
            valor = int(texto)
        except ValueError:
            print('Digite um número inteiro.')
            continue
        if minimo <= valor <= maximo:
            return valor
        print(f'Por favor, digite um número entre {minimo} e {maximo}.')


def jogar():
    print(MENU)
    opcao = ler_inteiro('Escolha sua dificuldade: ', 1, len(DIFICULDADES))
    nome, maior, tentativas = DIFICULDADES[opcao]

    numero = random.randint(1, maior)
    baixo, alto = 1, maior  # intervalo onde o número secreto ainda pode estar
    restantes = tentativas

    print(f'\nNível {nome}: você tem {plural(tentativas, "tentativa", "tentativas")}.')

    while restantes > 0:
        palpite = ler_inteiro(f'\nEscolha um número de {baixo} a {alto}: ', baixo, alto)
        restantes -= 1

        if palpite == numero:
            usadas = tentativas - restantes
            print(f'\nParabéns, você ganhou! O número correto era {numero}. '
                  f'Você usou {plural(usadas, "tentativa", "tentativas")}.')
            return

        # Como na busca binária, descartamos o palpite e todo o lado errado
        if palpite > numero:
            alto = palpite - 1
            dica = 'alto'
        else:
            baixo = palpite + 1
            dica = 'baixo'

        if restantes > 0:
            print(f'O número que você escolheu é muito {dica}, '
                  f'ainda tens {plural(restantes, "tentativa", "tentativas")}.')

    ideal = math.ceil(math.log2(maior + 1))
    print(f'\nGame Over! Boa sorte na próxima, o número correto era {numero}.')
    print(f'Dica: chutando sempre o meio do intervalo (busca binária), '
          f'você acerta qualquer número de 1 a {maior} em no máximo {ideal} tentativas.')


def main():
    try:
        while True:
            jogar()
            resposta = input('\nJogar novamente? (s/n): ').strip().lower()
            if resposta not in ('s', 'sim'):
                break
    except (KeyboardInterrupt, EOFError):
        print()
    print('Até a próxima!')


if __name__ == '__main__':
    main()
