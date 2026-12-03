# Parque Olímpico 3D – o jogo

Jogo para montar o Parque Olímpico de um país-sede, feito para a Reconstrução Final de Matemática do 3º ano (Festival Olímpico dos Países-Sede).

As peças do parque são em **3D**, vistas de cima por uma câmera fixa. O parque fica cercado por um muro, com a rua e os prédios da cidade em volta. Há também o **modo noite**, com a pira acesa, as luzes dos postes e as janelas iluminadas.

Os estudantes escolhem o tamanho do parque (de 100 m a 800 m de largura e de 100 m a 600 m de comprimento, de 10 em 10 m), colocam arenas e decorações numa malha de quadradinhos de 10 m × 10 m, ligam as peças com caminhos e cumprem desafios de matemática: distâncias, ponto médio, equação da reta, retas paralelas e perpendiculares, áreas, porcentagens e orçamento.

Não precisa de servidor nem de banco de dados. O parque fica salvo no próprio aparelho e pode ser levado para outro computador pelo **código do parque** ou por um **arquivo .txt**.

## O que tem no jogo

- **Tamanho do parque:** começa com 300 m × 200 m e pode ser mudado no botão com as medidas, no topo da tela. O tamanho vai junto no código salvo.

- **Opções:** eixos e coordenadas, medidas dos caminhos, nomes das arenas e **modo noite**.

- **13 arenas:** Estádio, Piscina, Ginásio, Quadra, Campo de futebol, Velódromo, Tênis, Vôlei de praia, Pista de skate, Tiro com arco, Vila Olímpica, Centro de imprensa e Estacionamento.
- **17 decorações:** Árvore, Palmeira, Arbusto, Flores, Lago, Banco, Lixeira, Poste de luz, Bicicletário, Quiosque, Bandeira, Fonte, Totem, Telão, Anéis olímpicos e Pira olímpica.
- **Uma peça por vez:** depois de colocar uma peça, o jogo volta para a ferramenta **Mover** (a mãozinha). Para colocar outra, escolha a peça de novo na lista.
- **Cada peça pode ser** arrastada, girada, duplicada, renomeada e removida. O tamanho é digitado em metros (largura e comprimento, com vírgula se quiser), ou mudado de 10 em 10 m com os botões − e +. Arenas têm no mínimo 20 m; decorações, 5 m.
- **País e cores da bandeira** digitáveis: bandeiras e totens usam as cores escolhidas.
- **Caminhos:** para cada caminho, o jogo mostra a distância, o ponto médio e a equação da reta, e avisa quando há caminhos paralelos ou perpendiculares.
- **Orçamento:** mostra quanto custa o parque inteiro, sem limite de gasto. As arenas custam por m² e as decorações, por peça.
- **12 desafios** com medalhas: bronze (4), prata (8) e ouro (todos).
- **Modo apresentação:** tela cheia com o mapa grande e os números principais do parque.
- **Desfazer e refazer** (também com Ctrl+Z / Ctrl+Shift+Z). Com uma peça selecionada, as setas do teclado movem a peça e Delete remove.

## Como salvar e apresentar

1. Ao terminar, o grupo toca em **Salvar código** e copia o código (ou baixa o arquivo .txt).
2. O grupo envia o código ou o arquivo para o professor.
3. Na apresentação, o professor toca em **Abrir código**, cola o código (ou escolhe o arquivo) e depois em **Modo apresentação**.

Códigos antigos que começam com `PARQUE1:` também abrem aqui.

## Como publicar no GitHub Pages

1. Crie um repositório público no GitHub (por exemplo, `parque-olimpico`).
2. Envie os arquivos `index.html`, `style.css`, `jogo.js`, este `README.md` e a pasta `lib` (com o `three.min.js`) para a raiz do repositório (botão **Add file → Upload files**).
3. Vá em **Settings → Pages**. Em **Build and deployment**, escolha **Deploy from a branch**, a branch `main` e a pasta `/ (root)`. Salve.
4. Depois de um ou dois minutos, o jogo estará em `https://SEU-USUARIO.github.io/parque-olimpico/`.

Para atualizar o jogo, basta enviar os arquivos novos para o repositório: o GitHub Pages publica sozinho.

## Observações

- O 3D usa a biblioteca [three.js](https://threejs.org) (licença MIT), que já vem na pasta `lib`: o jogo não depende de nenhum site externo além das fontes.
- Por usar módulos JavaScript, o jogo precisa ser aberto por um endereço (GitHub Pages, por exemplo). Abrir o `index.html` direto do computador, com dois cliques, não funciona.
- O jogo precisa de um navegador com WebGL (Chrome, Edge, Firefox ou Safari atualizados). Em computadores muito antigos, o 3D pode ficar lento.

- O salvamento automático fica no navegador de cada aparelho. Se o navegador apagar os dados (aba anônima, limpeza de histórico), o parque se perde. Por isso, peça que os grupos salvem o código ao final.
- O jogo funciona no computador e no celular. No celular, o mapa pode ser arrastado para os lados.

## Central Olímpica

A Central Olímpica (laboratórios dos estudos de caso: medalhas, pista e piscina, reta dos recordes e alvo) também está publicada aqui, sem login:
**https://guileandro.github.io/jogo_parque_REC/central/**

Ela funciona inteira no navegador e guarda o progresso só no próprio computador (localStorage).
