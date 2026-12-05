# TRABALHO DE ESTRUTURA DE DADOS

Alunos: Davi Filho, Victor Raphael

---

# PESQUISA AD HOC

[Pesquisa](https://drive.google.com/file/d/1nhCwhK8CBfwcjlXP77J_Fh5lO_MxvyX_/view)

---

# LINK DO PROJETO

[Estrutura de Dados](https://daviacf.github.io/Estrutura-de-Dados/)

---

# SLIDE

[SLIDE](https://www.canva.com/design/DAGX-ysOpPA/cKczJp1C-LpBd8yesptXww/edit?utm_content=DAGX-ysOpPA&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton)


---

# MANUAL

> O manual foi inserido diretamente no html do SITE.
>

---

# JOGOS

| Jogo | Estrutura de dados | Destaques |
| --- | --- | --- |
| Busca Binária | Lista ordenada / busca binária | 4 dificuldades, grade mostrando os números descartados a cada palpite e dica do "meio do intervalo" |
| Torre de Hanoi | Pilha (LIFO) | 3 a 8 discos, contador de movimentos x mínimo (2<sup>n</sup> − 1), solução recursiva animada e atalhos de teclado |
| Campo Minado | Matriz | Níveis prontos ou personalizados, primeira jogada sempre segura, bandeiras (botão direito ou modo bandeira no celular), abertura de área com fila (busca em largura) |

Também há uma versão de terminal do jogo de adivinhação em `BuscaBinaria.py`.

---

# COMO EXECUTAR LOCALMENTE

Na pasta do projeto, inicie um servidor estático e abra http://localhost:8000 no navegador:

```bash
python -m http.server 8000
```

Para a versão de terminal (Python 3.6 ou superior):

```bash
python BuscaBinaria.py
```

---

# ESTRUTURA

```
index.html          página inicial com o manual dos jogos
pages/              uma página por jogo
scripts/            lógica de cada jogo (JavaScript puro, sem dependências)
styles/             global.css (estilos compartilhados) e um CSS por página
BuscaBinaria.py     jogo de adivinhação no terminal
```
