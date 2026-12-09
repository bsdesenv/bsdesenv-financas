# Descrição no celular: escrever sem o teclado de dígitos

- **Data:** 08/12/2026
- **Status:** implementado; release 3.10.1 preparado
- **Feature:** `spec/features/descricao-no-celular.md`
- **Profundidade:** SPECIFY + PLAN + TASKS + IMPLEMENT (`src/FolhaLancamento.html`, `src/Estilos.html`, `src/Folhas.html`, `testes/e2e.mjs`, `docs/USAR.md`, `docs/ARQUITETURA.md`, versão)

## 1. Problema

O usuário relatou: no Redmi Note 9S, tocar em **Descrição** no Novo lançamento faz o teclado do sistema piscar, como se fosse abrir e fechar; no Poco F7 o teclado abre, mas lançar fica confuso. A foto mostra o campo de descrição focado com o teclado de dígitos do app logo abaixo.

## 2. O que o app faz hoje

| # | Fato | Onde |
|---|---|---|
| F1 | No celular (`pointer: coarse`), o Novo lançamento usa o teclado de dígitos do app e deixa a descrição num `input` no corpo que encolhe. Ao focar, o teclado do sistema abre por cima e os dois teclados convivem. | `abrirNovo()` em `src/FolhaLancamento.html`; `.nv-toque` em `src/Estilos.html` |
| F2 | A folha fica presa embaixo com `max-height` em `dvh`. Em telas baixas, a descrição fica sob o teclado e o navegador precisa rolar a folha para mostrar o campo. | `.folha`, `.nv-toque`, `.nv-teclado-area` em `src/Estilos.html` |
| F3 | O Firefox Android redimensiona o layout quando o teclado abre; o Chrome Android mantém o layout e cobre a parte de baixo. O mesmo CSS se comporta de dois jeitos. | referência abaixo |
| F4 | `Enter` num `input` da folha chama `salvar()`. No celular, a tecla de ação do teclado do sistema pode salvar antes de a pessoa concluir a descrição. | `keydown` em `abrirNovo()` |
| F5 | No computador o campo de valor e a descrição funcionam bem: o teclado é físico e o painel tem espaço. | mesmo `abrirNovo()` com ponteiro fino |

## 3. Referências

- **Chrome, comportamento do viewport com o teclado:** o padrão é `resizes-visual`; o Firefox Android redimensiona o layout. → [developer.chrome.com/blog/viewport-resize-behavior](https://developer.chrome.com/blog/viewport-resize-behavior)
- **Android, insets do WebView:** reagir a `resize` limpando o foco provoca o ciclo de teclado que abre e fecha. → [developer.android.com/develop/ui/views/layout/webapps/understand-window-insets](https://developer.android.com/develop/ui/views/layout/webapps/understand-window-insets)
- **NN/g, bottom sheets:** conteúdo secundário pode substituir o teclado, desde que a ação principal continue acessível. → [nngroup.com/articles/bottom-sheet](https://www.nngroup.com/articles/bottom-sheet/)

## 4. Proposta

### 4.1 Um modo de escrita, não dois teclados

No celular, tocar na descrição põe a folha em `descrevendo`:

- o teclado de dígitos, as categorias e os chips de data saem de cena;
- o valor continua visível, agora compacto, com uma linha de contexto (categoria e data);
- a descrição vira um `textarea` que ocupa o espaço livre, com as sugestões de histórico logo abaixo;
- um botão de confirmar (ícone de check) conclui a escrita e devolve o teclado de dígitos;
- **Salvar** e **Salvar e novo** continuam no rodapé.

O campo é o mesmo `#nv-desc`, então o valor digitado, o autopreenchimento pela categoria e o salvamento não mudam.

### 4.2 A folha acompanha a área visível

Enquanto `descrevendo`, a folha usa `--vvh` e `--kb`, atualizados pelo `visualViewport`:

- no Chrome Android, que cobre a parte de baixo, `--kb` levanta a folha acima do teclado;
- no Firefox Android, que redimensiona o layout, `--kb` fica em zero e o `dvh` já resolve;
- sem `visualViewport`, a folha usa a altura da janela e o campo continua no topo da área escrita.

O campo fica no topo da folha, então nenhum dos dois comportamentos o esconde. O ajuste não mexe no foco: só atualiza as variáveis CSS, sem `blur()`. O véu ignora um clique até 400 ms depois de um toque na folha, para a mudança de altura não fechar a folha no meio do gesto.

### 4.3 Enter conclui, não salva

No celular, `Enter` na descrição (incluindo a tecla de ação do teclado do sistema, com `enterkeyhint="done"`) conclui a escrita e fecha o teclado. Salvar continua sendo o toque no botão. No computador, `Enter` continua salvando, como a dica do formulário já ensina.

### 4.4 O que não muda

- O valor, a data, a categoria, o parcelamento, o cartão, a regra de meses fechados e o formato dos dados.
- A tela do computador.
- O botão **Salvar** e o **Salvar e novo**, com os mesmos textos e a mesma validação.

### 4.5 Medidas esperadas

| Tela | Teclado de dígitos | Descrição | Rolagem da folha |
|---|---|---|---|
| 390×844, normal | visível | campo de uma linha | nenhuma |
| 390×844, descrevendo | oculto | campo grande, foco no topo | nenhuma |
| 360×540, descrevendo (teclado aberto) | oculto | campo e ações visíveis | nenhuma |

## 5. Descartado

| Ideia | Por quê |
|---|---|
| Manter os dois teclados e só rolar a folha | É o estado atual: o campo briga com o teclado do sistema, e o resultado depende do navegador. |
| Folha separada só da descrição | Mais uma camada e um toque para uma informação opcional que cabe na mesma folha. |
| `input` que cresce no lugar | O campo continua baixo na tela e sob o teclado em telas pequenas. |
| Salvar no `Enter` do celular | A ação do teclado do sistema costuma significar "terminei de digitar", não "grave o lançamento". |
| `interactive-widget=resizes-content` no `viewport` | Não resolve o Firefox, não é garantido dentro do iframe do Apps Script e muda o comportamento do app inteiro. |

## 6. SPECIFY

- **O que muda:** no celular, a descrição ganha um modo de escrita que substitui o teclado de dígitos, mantém o campo e as ações visíveis com o teclado do sistema aberto e faz `Enter` concluir em vez de salvar.
- **Fora de escopo:** a tela do computador, o valor, a data, as categorias, o parcelamento, o cartão, o servidor e o formato dos dados. A regra de sugestões de descrição continua a mesma.
- **Como se prova:**
  1. e2e: em 390×844, tocar em `#nv-desc` deixa a folha com `descrevendo`, tira o teclado de dígitos, mantém o foco no campo e mostra o check e o Salvar.
  2. e2e: com a altura visível reduzida a 540 px, o campo, o check e o Salvar continuam dentro da tela e a folha não rola.
  3. e2e: `Enter` na descrição sai do modo sem gravar; o texto permanece; Salvar grava o lançamento com a descrição.
  4. e2e: no computador, o campo continua um `input`, o modo não existe e `Enter` salva.

## 7. Suposições

- **ASM-039:** no celular, `Enter` na descrição conclui a escrita em vez de salvar; o botão Salvar continua a única ação de gravação. Confirmada pela decisão deste plano.
- **ASM-040:** esconder categorias e datas durante a escrita não perde nada: os valores continuam no estado e voltam ao concluir. Confirmada pela decisão deste plano.

## 8. Execução

O grafo está em `spec/features/descricao-no-celular.md`.

## 9. Rollback

Só o front muda: `git revert` do commit. Nenhum dado muda de formato.
