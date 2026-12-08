/**
 * Instalador do Finanças (bsdesenv) — projeto Apps Script separado.
 *
 * Roda como a pessoa que abre a página (executeAs: USER_ACCESSING) e, com a API do
 * Apps Script, instala o Finanças no Drive dela ou atualiza uma instalação existente.
 *
 * Decisões de segurança:
 *  - Escopos mínimos (ver appsscript.json): só projetos e implantações de script, requisições
 *    externas e drive.file (arquivos criados por este app). Nada de SpreadsheetApp, DriveApp
 *    ou Session: o instalador nunca lê os dados da pessoa nem outras planilhas.
 *  - O código instalado vem só do repositório público bsdesenv/bsdesenv-financas e é
 *    conferido por sha256 contra o versao.json da mesma versão (tag) antes de qualquer escrita.
 *  - Antes de atualizar, o instalador guarda uma versão (cópia de segurança) do projeto.
 *  - Antes de criar algo, confere autorização, a chave da API e os arquivos; se um passo da
 *    instalação falhar mesmo assim, a planilha criada vai para a lixeira.
 *  - Os parâmetros da URL (script, implantacao, atualizar) são validados por padrão antes do uso.
 *  - Caminho A ("Já uso o Finanças"): o app novo é ligado à planilha que a pessoa já tem. O instalador
 *    nunca lê nem altera essa planilha, e ela nunca vai para a lixeira nem recebe ordem de apagar:
 *    a etapa diz `daPessoa` até a mensagem de falha e a lixeira, que só atingem planilha criada por
 *    este instalador (marcador do Drive, criada há pouco, fora do caminho A).
 *    Quais planilhas vieram por esse caminho (e o projeto criado para cada uma) fica nas propriedades
 *    do usuário (PropertiesService, sem escopo extra), lidas e gravadas sob LockService.getUserLock().
 */

var REPO = 'bsdesenv/bsdesenv-financas';
var API_SCRIPT = 'https://script.googleapis.com/v1/';
var API_DRIVE = 'https://www.googleapis.com/drive/v3/files';
var RE_ID_GOOGLE = /^[A-Za-z0-9_-]{20,120}$/;
// Link de planilha (Planilhas › Compartilhar › Copiar link). Mesmo padrão de RE_LINK_PLANILHA em Index.html.
var RE_LINK_PLANILHA = /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,120})(?:[\/?#]|$)/;
var RE_LINK_EDITOR = /^https:\/\/script\.google\.com\//;
var MIME_PLANILHA = 'application/vnd.google-apps.spreadsheet';
var RE_VERSAO = /^\d+\.\d+\.\d+$/;
var RE_REF = /^[A-Za-z0-9._-]+$/;
var RE_NOME = /^[A-Za-z0-9_-]+$/;
var PREFIXO_COPIA = 'Cópia antes de atualizar';
var ICONE_URL = 'https://raw.githubusercontent.com/bsdesenv/bsdesenv-financas/main/docs/img/icone-192.png';

/* ================================================================
   Página
   ================================================================ */

/** Serve a página. Os parâmetros só passam se tiverem cara de ID do Google. */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var modelo = HtmlService.createTemplateFromFile('Index');
  modelo.script = RE_ID_GOOGLE.test(p.script || '') ? p.script : '';
  modelo.implantacao = RE_ID_GOOGLE.test(p.implantacao || '') ? p.implantacao : '';
  modelo.atualizar = p.atualizar === '1' ? '1' : ''; // abre direto em "Já uso o Finanças"
  // Sem setXFrameOptionsMode(ALLOWALL): ninguém precisa embutir o instalador em outro site.
  return modelo.evaluate()
    .setTitle('Instalador do Finanças')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setFaviconUrl(ICONE_URL);
}

/** Inclui um pedaço de HTML na página (`<?!= incluir_('Qr') ?>`). Só os nomes da lista passam. */
function incluir_(nome) {
  if (nome !== 'Qr') throw new Error('Arquivo não permitido.');
  return HtmlService.createHtmlOutputFromFile(nome).getContent();
}

/* ================================================================
   API chamada pela página (google.script.run)
   ================================================================ */

/**
 * Diagnóstico para a página: falta autorizar?, API ligada?, versão publicada e, com
 * scriptId, o estado da instalação. Nunca lança erro: cada falha vira um campo.
 */
function estado(scriptId, implantacaoId) {
  var r = { autorizar: urlAutorizacao_(), apiLigada: true, versao: null, alvo: null };
  // Sem as permissões (a tela do Google é granular e vem com as caixas desmarcadas),
  // nenhuma outra consulta funcionaria: a página só mostra o botão de autorizar.
  if (r.autorizar) return r;
  r.apiLigada = apiLigada_();
  var id = RE_ID_GOOGLE.test(scriptId || '') ? scriptId : '';
  try {
    var pub = versaoPublicada_();
    r.versao = { versao: pub.versao, ref: pub.ref, data: pub.data, novidades: pub.novidades };
  } catch (err) {
    r.versaoErro = err.message;
  }
  if (id && r.apiLigada) {
    try {
      var alvo = lerAlvo_(id);
      r.alvo = {
        titulo: alvo.titulo, versaoAtual: alvo.versaoAtual, ehFinancas: alvo.ehFinancas,
        implantacoes: implantacoesWeb_(listarImplantacoes_(id)).map(function (d) {
          return { id: d.deploymentId, url: urlWeb_(d), versaoNumero: d.deploymentConfig.versionNumber };
        }),
        copia: copiaMaisRecente_(id),
      };
    } catch (err) {
      r.alvoErro = err.message;
    }
  }
  return r;
}

/* ================================================================
   Etapas da instalação (cada uma é uma chamada da página)
   ================================================================ */

/*
 * Decisão: cada etapa que escreve código (criarProjeto, trocarCodigo) baixa os arquivos de novo
 * e confere o SHA-256 logo antes do PUT. Chamadas do Apps Script não dividem memória, e guardar
 * o texto na página ou no cache deixaria adulterar o que será escrito.
 */

/** Instala do zero encadeando as etapas: planilha + projeto vinculado + versão + publicação. */
function instalar(opcoes) {
  // Tudo o que pode falhar antes é conferido antes: assim um erro não deixa planilha para trás.
  var prep = prepararInstalacao();
  var planilha = criarPlanilha(opcoes && opcoes.nome);
  var projeto = criarProjeto(planilha.planilhaId, prep.versao);
  return publicarApp(planilha.planilhaId, projeto.scriptId, prep.versao);
}

/** Etapa 1: autorização, chave da API e arquivos conferidos. Não escreve nada. */
function prepararInstalacao() {
  exigirPreparo_();
  var pub = versaoPublicada_();
  var arquivos = baixarArquivos_(pub); // confere os hashes antes de criar qualquer coisa
  return { versao: pub.versao, arquivos: arquivos.length };
}

/** Etapa 2: cria a planilha (o drive.file deixa o instalador mexer só nela). */
function criarPlanilha(nome) {
  var limpo = String(nome || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Finanças';
  exigirPreparo_();
  var p = api_('POST', API_DRIVE + '?fields=id,webViewLink', {
    name: limpo, mimeType: 'application/vnd.google-apps.spreadsheet', appProperties: { financasInstalador: '1' },
  });
  return { planilhaId: p.id, planilhaUrl: p.webViewLink, nome: limpo };
}

/**
 * Etapa 3: projeto vinculado à planilha + código conferido. Falha: planilha para a lixeira, se
 * foi este instalador que a criou. Com `daPessoa` (caminho A) a planilha é da pessoa: nunca vai
 * para a lixeira, e o projeto de uma tentativa anterior para a mesma planilha é reaproveitado
 * (e posto na versão pedida, se estiver numa mais velha). Procurar, criar e lembrar o projeto
 * ficam sob a trava de usuário: duas abas não criam dois projetos para a mesma planilha.
 */
function criarProjeto(planilhaId, versao, daPessoa) {
  exigirIdPlanilha_(planilhaId);
  exigirVersao_(versao, true);
  try {
    if (daPessoa) marcarDaPessoa_(planilhaId);
    exigirPreparo_();
    var arquivos = baixarArquivos_(conferirVersao_(versao));
    if (daPessoa) return comTrava_(function () { return criarProjetoDaPessoa_(planilhaId, versao, arquivos); });
    var scriptId = api_('POST', 'projects', { title: 'Finanças', parentId: planilhaId }).scriptId;
    api_('PUT', 'projects/' + scriptId + '/content', { files: arquivos });
    return { scriptId: scriptId };
  } catch (err) {
    throw falhaInstalacao_(err, planilhaId, daPessoa);
  }
}

/** Caminho A, sob a trava: reaproveita o projeto da tentativa anterior ou cria um e o lembra. */
function criarProjetoDaPessoa_(planilhaId, versao, arquivos) {
  var existente = projetoAnterior_(planilhaId);
  if (existente) return reaproveitarProjeto_(existente, versao, arquivos);
  var scriptId = api_('POST', 'projects', { title: 'Finanças', parentId: planilhaId }).scriptId;
  lembrarProjeto_(planilhaId, scriptId); // antes do envio: se falhar, a próxima tentativa o acha
  api_('PUT', 'projects/' + scriptId + '/content', { files: arquivos });
  return { scriptId: scriptId };
}

/**
 * Projeto de uma tentativa anterior. Sem app da Web: o código é enviado de novo. Com app da Web na
 * versão pedida: nada muda. Com app (ou código) em versão mais velha: guarda uma cópia, troca o
 * código como no caminho B (planejarTroca_) e aponta a implantação para a versão nova, mantendo o endereço.
 */
function reaproveitarProjeto_(scriptId, versao, arquivos) {
  var web = implantacoesWeb_(listarImplantacoes_(scriptId));
  if (!web.length) {
    api_('PUT', 'projects/' + scriptId + '/content', { files: arquivos });
    return { scriptId: scriptId, reaproveitado: true };
  }
  var res = { scriptId: scriptId, reaproveitado: true, jaPublicado: true };
  var alvo = lerAlvo_(scriptId);
  if (!alvo.ehFinancas) return res; // publicarApp recusa: nada é alterado
  var codigoVelho = compararVersoes_(versao, alvo.versaoAtual) > 0;
  var appVelho = web.some(function (d) { return compararVersoes_(versao, versaoServida_(scriptId, d)) > 0; });
  if (!codigoVelho && !appVelho) return res;
  if (codigoVelho) {
    var troca = planejarTroca_(alvo, arquivos); // recusa antes de escrever
    api_('POST', 'projects/' + scriptId + '/versions', { description: PREFIXO_COPIA + ' para ' + versao });
    api_('PUT', 'projects/' + scriptId + '/content', { files: arquivos.concat(troca.extras) });
  }
  var atual = codigoVelho ? versao : alvo.versaoAtual;
  var v = api_('POST', 'projects/' + scriptId + '/versions', { description: 'Finanças ' + atual });
  apontarImplantacoes_(scriptId, web, v.versionNumber, atual);
  res.atualizado = true;
  return res;
}

/** A versão do Finanças na versão fixa para a qual a implantação aponta, ou '0.0.0' se não for o Finanças. */
function versaoServida_(scriptId, d) {
  var arquivos = api_('GET', 'projects/' + scriptId + '/content?versionNumber=' + d.deploymentConfig.versionNumber).files || [];
  return versaoFinancas_(arquivos) || '0.0.0';
}

/** Etapa 4: versão + implantação do app da Web. Falha: planilha para a lixeira (menos a da pessoa, no caminho A). */
function publicarApp(planilhaId, scriptId, versao, daPessoa) {
  exigirIdPlanilha_(planilhaId);
  exigirIdProjeto_(scriptId);
  exigirVersao_(versao, true);
  try {
    if (!daPessoa) return publicarEtapa_(planilhaId, scriptId, versao, false);
    // Sob a trava: duas abas não publicam duas vezes.
    return comTrava_(function () {
      if (lerMemoriaA_()[planilhaId] !== scriptId) throw new Error('Esse projeto não foi criado para essa planilha; nada foi alterado.');
      return publicarEtapa_(planilhaId, scriptId, versao, true);
    });
  } catch (err) {
    throw falhaInstalacao_(err, planilhaId, daPessoa);
  }
}

function publicarEtapa_(planilhaId, scriptId, versao, daPessoa) {
  exigirPreparo_();
  var alvo = exigirFinancas_(scriptId);
  if (daPessoa) {
    var feitas = implantacoesWeb_(listarImplantacoes_(scriptId));
    if (feitas.length) {
      return {
        versao: alvo.versaoAtual, appUrl: urlWeb_(feitas[0]), planilhaUrl: planilhaUrl_(planilhaId),
        editorUrl: editorUrl_(scriptId), scriptId: scriptId, reaproveitado: true,
      };
    }
  }
  var pub = conferirVersao_(versao);
  var v = api_('POST', 'projects/' + scriptId + '/versions', { description: 'Finanças ' + pub.versao });
  var d = api_('POST', 'projects/' + scriptId + '/deployments', {
    versionNumber: v.versionNumber, manifestFileName: 'appsscript', description: 'Finanças ' + pub.versao,
  });
  return {
    versao: pub.versao, appUrl: urlWeb_(d), planilhaUrl: planilhaUrl_(planilhaId),
    editorUrl: editorUrl_(scriptId), scriptId: scriptId,
  };
}

/** Manda a planilha da instalação para a lixeira (a pessoa desistiu ou a instalação falhou). Só a recém-criada por este instalador. */
function desfazerInstalacao(planilhaId) {
  exigirIdPlanilha_(planilhaId);
  exigirPreparo_();
  return { limpou: lixeira_(planilhaId, false) }; // o caminho A não chama esta etapa; a memória do usuário ainda barra a planilha da pessoa
}

/**
 * Mensagem de uma etapa que falhou. Só diz "apague" (e só manda para a lixeira) a planilha que
 * este instalador criou nesta instalação. A da pessoa (`daPessoa`, ou lembrada em CAMINHO_A) e
 * qualquer outra recebem texto neutro, sem lixeira.
 */
function falhaInstalacao_(err, planilhaId, daPessoa) {
  console.error('instalação falhou: ' + (err.detalhe || err.message));
  if (daPessoa || planilhaDaPessoa_(planilhaId)) {
    return new Error('A atualização não terminou: ' + err.message +
      ' Sua planilha e seus dados continuam como estavam. Tente de novo: o instalador reaproveita o que já criou.');
  }
  if (!criadaPorEste_(planilhaId)) {
    return new Error('A instalação não terminou: ' + err.message + ' O instalador não mexeu nessa planilha. Tente de novo.');
  }
  var sufixo = ' Nada ficou no seu Drive.';
  if (!mandarParaLixeira_(planilhaId)) {
    var nome = '';
    try { nome = ' "' + api_('GET', API_DRIVE + '/' + planilhaId + '?fields=name').name + '"'; } catch (e) { nome = ''; }
    sufixo = ' Apague a planilha' + nome + ' que ficou no seu Drive e tente de novo.';
  }
  return new Error('A instalação não terminou: ' + err.message + sufixo);
}

/*
 * Decisão: o drive.file alcança também a planilha de dados de uma instalação anterior (criada pelo
 * mesmo instalador). Por isso só vai à lixeira o arquivo com o marcador appProperties gravado em
 * criarPlanilha E criado há no máximo 60 minutos (createdTime), sem `daPessoa` e fora de CAMINHO_A.
 * Não há como saber, sem escopo novo, se já existe projeto vinculado, então essa conferência não entra.
 */
var JANELA_LIXEIRA_MS = 60 * 60 * 1000;

/** Foi este instalador que criou a planilha agora? Marcador do instalador e criada há pouco. Só lê. */
function criadaPorEste_(planilhaId) {
  try {
    var f = api_('GET', API_DRIVE + '/' + planilhaId + '?fields=createdTime,appProperties');
    var idade = Date.now() - Date.parse(f.createdTime || '');
    return !!f.appProperties && f.appProperties.financasInstalador === '1' && idade <= JANELA_LIXEIRA_MS;
  } catch (e) { return false; }
}

function mandarParaLixeira_(planilhaId) {
  try {
    api_('PATCH', API_DRIVE + '/' + planilhaId, { trashed: true });
    return true;
  } catch (e) { return false; }
}

function lixeira_(planilhaId, daPessoa) {
  if (daPessoa || planilhaDaPessoa_(planilhaId)) return false; // caminho A: a planilha é da pessoa, vale mesmo com o marcador
  return criadaPorEste_(planilhaId) && mandarParaLixeira_(planilhaId);
}

function planilhaUrl_(planilhaId) {
  return 'https://docs.google.com/spreadsheets/d/' + planilhaId + '/edit';
}

/* ================================================================
   Caminho A: app novo ligado à planilha que a pessoa já tem
   ================================================================ */

/*
 * Decisão: com só o drive.file o instalador não enxerga a planilha da pessoa e não confere as abas
 * dela (isso é do app, na primeira abertura). Aqui valida-se o que dá: o texto vira um ID, o Drive
 * (se deixar olhar) diz que é uma planilha fora da lixeira, e a versão e os hashes são conferidos.
 * Nada é criado antes disso. A única coisa gravada é a memória do usuário (propriedades do usuário).
 * Etapas seguintes: criarProjeto(planilhaId, versao, true) e publicarApp(planilhaId, scriptId, versao, true).
 */

/** Etapa 1 do caminho A: aceita o link ou só o ID, confere e devolve o que será feito. Não escreve no Drive. */
function conferirPlanilha(entrada) {
  var planilhaId = idDaPlanilha_(entrada);
  exigirPreparo_();
  conferirTipoPlanilha_(planilhaId);
  var pub = versaoPublicada_();
  var arquivos = baixarArquivos_(pub); // confere os hashes antes de criar qualquer coisa
  var existente = comTrava_(function () { marcarSemTrava_(planilhaId); return projetoAnterior_(planilhaId); });
  return {
    planilhaId: planilhaId, planilhaUrl: planilhaUrl_(planilhaId), versao: pub.versao, arquivos: arquivos.length,
    reaproveita: !!existente,
  };
}

/** O ID da planilha a partir do link (docs.google.com/spreadsheets/d/ID/...) ou do próprio ID. Erro com orientação. */
function idDaPlanilha_(entrada) {
  var t = String(entrada || '').trim();
  if (RE_ID_GOOGLE.test(t)) return t;
  var m = RE_LINK_PLANILHA.exec(t);
  if (m) return m[1];
  if (RE_LINK_EDITOR.test(t)) {
    throw new Error('Esse é o endereço do editor do Apps Script, não o da planilha. Cole o link da planilha, ou use "Manter o endereço atual" abaixo.');
  }
  throw new Error('Não achei o link de uma planilha nesse texto. No app Planilhas, abra a planilha e toque em ⋮ › Compartilhar › Copiar link.');
}

/** Se o Drive deixar olhar o arquivo, ele tem de ser uma planilha fora da lixeira. Sem acesso é o normal (drive.file). */
function conferirTipoPlanilha_(planilhaId) {
  var f;
  try { f = api_('GET', API_DRIVE + '/' + planilhaId + '?fields=mimeType,trashed'); } catch (e) { return; }
  if (f.trashed) throw new Error('Essa planilha está na lixeira do Drive. Restaure-a e tente de novo.');
  if (f.mimeType && f.mimeType !== MIME_PLANILHA) throw new Error('Esse link não é de uma planilha do Google. Cole o link da planilha do Finanças.');
}

var CHAVE_CAMINHO_A = 'CAMINHO_A';
var MAX_CAMINHO_A = 40;

/*
 * Decisão: CAMINHO_A é lido, alterado e gravado sempre sob LockService.getUserLock(): duas abas
 * do mesmo usuário não se atropelam, nem criam dois projetos para a mesma planilha. A trava não
 * é reentrante: as funções "SemTrava_", lerMemoriaA_, gravarMemoriaA_, lembrarProjeto_ e
 * projetoAnterior_ só rodam de dentro de comTrava_.
 */
var ESPERA_TRAVA_MS = 30000;

function comTrava_(fn) {
  var trava = LockService.getUserLock();
  try { trava.waitLock(ESPERA_TRAVA_MS); } catch (e) {
    throw new Error('Outra aba do instalador está mexendo nisso agora. Espere ela terminar e tente de novo.');
  }
  try { return fn(); } finally { trava.releaseLock(); }
}

/** { planilhaId: scriptId } das planilhas que vieram pelo caminho A ('' = ainda sem projeto). Sob a trava. */
function lerMemoriaA_() {
  try {
    var o = JSON.parse(PropertiesService.getUserProperties().getProperty(CHAVE_CAMINHO_A) || '{}');
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (e) { return {}; }
}

function gravarMemoriaA_(mem) {
  var ids = Object.keys(mem);
  while (ids.length > MAX_CAMINHO_A) delete mem[ids.shift()];
  PropertiesService.getUserProperties().setProperty(CHAVE_CAMINHO_A, JSON.stringify(mem));
}

/** Esta planilha é da pessoa (veio pelo caminho A)? Se sim, nada a manda para a lixeira. Sem poder conferir, diz que sim. */
function planilhaDaPessoa_(planilhaId) {
  try {
    return comTrava_(function () { return Object.prototype.hasOwnProperty.call(lerMemoriaA_(), planilhaId); });
  } catch (e) { return true; }
}

function marcarDaPessoa_(planilhaId) {
  comTrava_(function () { marcarSemTrava_(planilhaId); });
}

function marcarSemTrava_(planilhaId) {
  var mem = lerMemoriaA_();
  if (Object.prototype.hasOwnProperty.call(mem, planilhaId)) return;
  mem[planilhaId] = '';
  gravarMemoriaA_(mem);
}

function lembrarProjeto_(planilhaId, scriptId) {
  var mem = lerMemoriaA_();
  delete mem[planilhaId]; // vai para o fim da fila: a mais recente é a última a sair
  mem[planilhaId] = scriptId;
  gravarMemoriaA_(mem);
}

/** O projeto criado numa tentativa anterior para esta planilha, se ainda existe; senão ''. */
function projetoAnterior_(planilhaId) {
  var id = lerMemoriaA_()[planilhaId];
  if (!id || !RE_ID_GOOGLE.test(id)) return '';
  try {
    api_('GET', 'projects/' + id);
    return id;
  } catch (e) {
    if (e.codigo === 404 || e.codigo === 403) return ''; // sumiu, ou a pessoa perdeu o acesso: cria outro
    throw e;
  }
}

/* ================================================================
   Etapas da atualização e volta atrás
   ================================================================ */

/** Atualiza uma instalação existente, mantendo o endereço do app e os arquivos extras. */
function atualizar(scriptId, implantacaoId, versaoEsperada) {
  var prep = prepararAtualizacao(scriptId, implantacaoId, versaoEsperada);
  if (prep.jaAtual) return { jaAtual: true, versaoAtual: prep.versaoAtual };
  var copia = guardarCopia(scriptId, prep.versaoNova);
  var troca = trocarCodigo(scriptId, prep.versaoNova);
  var pub = publicarAtualizacao(scriptId, implantacaoId, prep.versaoNova);
  var res = {
    versaoAnterior: prep.versaoAtual,
    versaoNova: pub.versaoNova,
    copiaSeguranca: copia.copiaSeguranca,
    implantacoes: pub.implantacoes,
    extrasMantidos: troca.extrasMantidos,
  };
  if (troca.codigoAntigoRemovido) res.codigoAntigoRemovido = troca.codigoAntigoRemovido;
  if (prep.avisos) res.avisos = prep.avisos;
  return res;
}

/** Etapa 1: confere projeto, versão, arquivos e implantações. Não escreve nada. */
function prepararAtualizacao(scriptId, implantacaoId, versaoEsperada) {
  exigirIdProjeto_(scriptId);
  exigirIdImplantacao_(implantacaoId);
  exigirVersao_(versaoEsperada, false);
  exigirPreparo_();
  var alvo = exigirFinancas_(scriptId);
  var pub = conferirVersao_(versaoEsperada);
  if (compararVersoes_(pub.versao, alvo.versaoAtual) <= 0) return { jaAtual: true, versaoAtual: alvo.versaoAtual };
  var novos = baixarArquivos_(pub);
  // Recusa antes de escrever: um arquivo da pessoa que declara um nome do código novo.
  planejarTroca_(alvo, novos);
  // Descobre as implantações antes de escrever: sem app da Web, nada é alterado.
  var prep = { jaAtual: false, versaoAtual: alvo.versaoAtual, versaoNova: pub.versao, arquivos: novos.length };
  var avisos = avisosDeAcesso_(escolherImplantacoes_(scriptId, implantacaoId));
  if (avisos.length) prep.avisos = avisos;
  return prep;
}

/** Etapa 2: cópia de segurança, uma versão do estado atual que a pessoa pode reativar. */
function guardarCopia(scriptId, versaoNova) {
  exigirIdProjeto_(scriptId);
  exigirVersao_(versaoNova, true);
  exigirPreparo_();
  exigirFinancas_(scriptId);
  var pub = conferirVersao_(versaoNova);
  var copia = api_('POST', 'projects/' + scriptId + '/versions', { description: PREFIXO_COPIA + ' para ' + pub.versao });
  return { copiaSeguranca: copia.versionNumber };
}

/** Etapa 3: troca o código, conferido pelo SHA-256 logo antes do PUT. */
function trocarCodigo(scriptId, versaoNova) {
  exigirIdProjeto_(scriptId);
  exigirVersao_(versaoNova, true);
  exigirPreparo_();
  var alvo = exigirFinancas_(scriptId);
  var novos = baixarArquivos_(conferirVersao_(versaoNova));
  // Arquivos que a pessoa criou ficam como estão. "Código" (com acento, do guia manual), "Codigo" e
  // qualquer arquivo de servidor com a marca do Finanças (código antigo repetido, em "Code",
  // "Codigo2"…) saem: a cópia de segurança guarda o que havia e as funções nunca ficam duplicadas.
  var troca = planejarTroca_(alvo, novos);
  api_('PUT', 'projects/' + scriptId + '/content', { files: novos.concat(troca.extras) });
  var res = { extrasMantidos: troca.extras.map(function (a) { return a.name; }) };
  var repetidos = troca.antigos.filter(function (nome) { return nome !== 'Código' && nome !== 'Codigo'; });
  if (repetidos.length) res.codigoAntigoRemovido = repetidos;
  return res;
}

/**
 * O que a troca faz com os arquivos que não vêm do código novo: { extras, antigos }. Os "extras"
 * ficam; os "antigos" saem (código do Finanças repetido). Recusa, sem escrever nada, se um arquivo
 * que fica declara function, var, let, const ou class com nome do código novo: o projeto não
 * carregaria ("already been declared") ou o doGet da pessoa venceria o do app.
 */
function planejarTroca_(alvo, novos) {
  var nomesNovos = novos.map(function (a) { return a.name; });
  var extras = [], antigos = [];
  alvo.arquivos.forEach(function (a) {
    if (nomesNovos.indexOf(a.name) >= 0 || a.name === 'appsscript') return;
    if (a.name === 'Código' || a.name === 'Codigo' || versaoDoArquivo_(a) !== null) antigos.push(a.name);
    else extras.push(a);
  });
  var usados = {};
  novos.forEach(function (a) {
    if (a.type === 'SERVER_JS') nomesDeTopo_(a.source).forEach(function (nome) { usados['$' + nome] = true; });
  });
  extras.forEach(function (a) {
    if (a.type !== 'SERVER_JS') return;
    nomesDeTopo_(a.source).forEach(function (nome) {
      if (usados['$' + nome]) {
        throw new Error('O arquivo "' + a.name + '" do seu projeto declara "' + nome + '", nome que o código novo do Finanças também usa. ' +
          'Nada foi alterado: renomeie ou apague essa declaração no editor do Apps Script e tente de novo.');
      }
    });
  });
  return { extras: extras, antigos: antigos };
}

/** Etapa 4: versão nova + implantações apontadas para ela (o endereço /exec não muda). */
function publicarAtualizacao(scriptId, implantacaoId, versaoNova) {
  exigirIdProjeto_(scriptId);
  exigirIdImplantacao_(implantacaoId);
  exigirVersao_(versaoNova, true);
  exigirPreparo_();
  var alvo = exigirFinancas_(scriptId);
  var pub = conferirVersao_(versaoNova);
  if (alvo.versaoAtual !== pub.versao) throw new Error('O código do projeto não está na versão ' + pub.versao + '; nada foi publicado.');
  // A versão declarada não basta: cada arquivo do manifesto tem de ter o mesmo conteúdo do publicado.
  var intactos = pub.arquivos.every(function (a) {
    return alvo.arquivos.some(function (f) { return f.name === a.nome && f.type === a.tipo && sha256Hex_(f.source || '') === a.sha256; });
  });
  if (!intactos) throw new Error('O código do projeto não confere com a versão ' + pub.versao + '; nada foi publicado. Tente atualizar de novo.');
  var escolhidas = escolherImplantacoes_(scriptId, implantacaoId);
  var v = api_('POST', 'projects/' + scriptId + '/versions', { description: 'Finanças ' + pub.versao });
  return { versaoNova: pub.versao, implantacoes: apontarImplantacoes_(scriptId, escolhidas, v.versionNumber, pub.versao) };
}

/**
 * Volta para uma cópia de segurança: repõe o conteúdo dela e aponta as implantações para a
 * versão da cópia. Só aceita versões "Cópia antes de atualizar…" cujo conteúdo seja o Finanças.
 */
function voltarVersao(scriptId, implantacaoId, versaoNumero) {
  exigirIdProjeto_(scriptId);
  exigirIdImplantacao_(implantacaoId);
  if (!/^[1-9]\d{0,8}$/.test(String(versaoNumero))) throw new Error('Número de versão inválido.');
  var numero = Number(versaoNumero);
  exigirPreparo_();
  exigirFinancas_(scriptId);
  var copia = listarVersoes_(scriptId).filter(function (v) { return v.versionNumber === numero; })[0];
  if (!copia || String(copia.description || '').indexOf(PREFIXO_COPIA) !== 0) {
    throw new Error('Só dá para voltar para uma cópia guardada antes de atualizar; nada foi alterado.');
  }
  var arquivos = api_('GET', 'projects/' + scriptId + '/content?versionNumber=' + numero).files || [];
  var versaoAtual = versaoFinancas_(arquivos);
  if (versaoAtual === null) throw new Error('Essa cópia não parece ser o Finanças; nada foi alterado.');
  var escolhidas = escolherImplantacoes_(scriptId, implantacaoId);
  api_('PUT', 'projects/' + scriptId + '/content', { files: arquivos });
  return { versaoAtual: versaoAtual, implantacoes: apontarImplantacoes_(scriptId, escolhidas, numero, versaoAtual) };
}

/** Aponta cada implantação para a versão; o PUT mantém o mesmo endereço /exec. */
function apontarImplantacoes_(scriptId, escolhidas, versionNumber, versao) {
  return escolhidas.map(function (d) {
    api_('PUT', 'projects/' + scriptId + '/deployments/' + d.deploymentId, {
      deploymentConfig: { scriptId: scriptId, versionNumber: versionNumber, manifestFileName: 'appsscript', description: 'Finanças ' + versao },
    });
    return urlWeb_(d);
  });
}

/** A implantação pedida, ou todas as de app da Web com versão; sem nenhuma, explica. */
function escolherImplantacoes_(scriptId, implantacaoId) {
  var web = implantacoesWeb_(listarImplantacoes_(scriptId));
  var escolhidas = web;
  if (implantacaoId) {
    var uma = web.filter(function (d) { return d.deploymentId === implantacaoId; });
    if (uma.length) escolhidas = uma;
  }
  if (!escolhidas.length) {
    throw new Error('Este projeto ainda não tem um app da Web publicado. Publique uma vez pelo editor (Implantar › Nova implantação › App da Web) e tente de novo.');
  }
  return escolhidas;
}

/* ================================================================
   Validação de argumentos das etapas
   ================================================================ */

function exigirIdProjeto_(id) {
  if (!RE_ID_GOOGLE.test(id || '')) throw new Error('Endereço do projeto inválido. Abra o link de atualização pelo Finanças.');
}

function exigirIdPlanilha_(id) {
  if (!RE_ID_GOOGLE.test(id || '')) throw new Error('Endereço da planilha inválido. Recarregue a página e tente de novo.');
}

function exigirIdImplantacao_(id) {
  if (id && !RE_ID_GOOGLE.test(id)) throw new Error('Endereço da implantação inválido. Abra o link de atualização pelo Finanças.');
}

function exigirVersao_(versao, obrigatoria) {
  if (versao || obrigatoria) {
    if (!RE_VERSAO.test(versao || '')) throw new Error('Versão inválida. Recarregue a página e tente de novo.');
  }
}

/** O projeto é o Finanças? Sem isso, nada é alterado. */
function exigirFinancas_(scriptId) {
  var alvo = lerAlvo_(scriptId);
  if (!alvo.ehFinancas) throw new Error('Este projeto não parece ser o Finanças; nada foi alterado.');
  return alvo;
}

/** A versão publicada ainda é a que a pessoa viu? Devolve a publicada. */
function conferirVersao_(versao) {
  var pub = versaoPublicada_();
  if (versao && versao !== pub.versao) {
    throw new Error('Saiu outra versão enquanto você olhava (' + pub.versao + '). Recarregue a página e confira as novidades.');
  }
  return pub;
}

/* ================================================================
   Preparo: autorização e a chave da API do Apps Script
   ================================================================ */

/**
 * Escopos do appsscript.json, na mesma ordem. A conferência abaixo precisa deles explícitos:
 * como o consentimento é granular, getAuthorizationInfo(authMode) sozinho diz NOT_REQUIRED
 * mesmo quando a pessoa desmarcou uma permissão (ex.: drive.file), e a escrita falharia com 403.
 */
var ESCOPOS_NECESSARIOS = [
  'https://www.googleapis.com/auth/script.projects',
  'https://www.googleapis.com/auth/script.deployments',
  'https://www.googleapis.com/auth/script.external_request',
  'https://www.googleapis.com/auth/drive.file'
];

/** URL para autorizar o que falta, ou '' quando todas as permissões já foram dadas. */
function urlAutorizacao_() {
  var info = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL, ESCOPOS_NECESSARIOS);
  return info.getAuthorizationStatus() === ScriptApp.AuthorizationStatus.REQUIRED ? info.getAuthorizationUrl() : '';
}

/**
 * A chave "API Google Apps Script" (script.google.com/home/usersettings) está ligada?
 * A chave só barra escrita: leituras passam mesmo com ela desligada, então a sonda escreve o
 * manifesto de um projeto de ID válido que não existe. Com a chave desligada o Google responde
 * 403 apontando para usersettings; ligada, responde 404 (ou 403 sem acesso) — e nada é criado
 * nem alterado, porque o projeto não existe.
 */
var ID_SONDA_API = 'sonda' + 'A'.repeat(52);

function apiLigada_() {
  try {
    api_('PUT', 'projects/' + ID_SONDA_API + '/content', {
      files: [{ name: 'appsscript', type: 'JSON', source: '{"timeZone":"America/Sao_Paulo"}' }],
    });
    return true;
  } catch (err) {
    return !err.apiDesligada;
  }
}

function exigirPreparo_() {
  if (urlAutorizacao_()) throw new Error('Falta autorizar o instalador. Recarregue a página e marque todas as permissões.');
  if (!apiLigada_()) throw new Error('Ligue a API do Apps Script em script.google.com/home/usersettings e tente de novo.');
}

/* ================================================================
   Projeto alvo e implantações
   ================================================================ */

function lerAlvo_(scriptId) {
  var projeto = api_('GET', 'projects/' + scriptId);
  var arquivos = api_('GET', 'projects/' + scriptId + '/content').files || [];
  var versaoAtual = versaoFinancas_(arquivos);
  return { titulo: projeto.title, arquivos: arquivos, versaoAtual: versaoAtual, ehFinancas: versaoAtual !== null };
}

/**
 * Versão do Finanças no conteúdo de um projeto, ou null se o conteúdo não for o Finanças.
 * A marca vale em qualquer arquivo de servidor (o editor em inglês chama o arquivo de "Code", e a
 * pessoa pode ter colado o código em outro). Com cópias de versões diferentes, vale a mais antiga:
 * a atualização roda e apaga a repetida, em vez de dizer que já está atualizado.
 */
function versaoFinancas_(arquivos) {
  var versao = null;
  arquivos.forEach(function (a) {
    var v = versaoDoArquivo_(a);
    if (v !== null && (versao === null || compararVersoes_(v, versao) < 0)) versao = v;
  });
  return versao;
}

/** A versão declarada por um arquivo de servidor com a marca do Finanças, ou null. */
function versaoDoArquivo_(a) {
  if (a.type !== 'SERVER_JS') return null;
  var m = /var VERSAO_APP = '(\d+\.\d+\.\d+)'/.exec(a.source || '');
  return m && (a.source || '').indexOf('bsdesenv-financas') >= 0 ? m[1] : null;
}

/**
 * Nomes que um arquivo de servidor declara no topo (function, var, let, const, class), para achar
 * repetição entre arquivos: todos dividem o mesmo escopo global. Percorre o texto pulando
 * comentários, strings, templates e regex; só conta fora de chaves.
 */
var OPERADORES_ = '=+-*/%&|^!<>?:,.([~';
var ANTES_DE_REGEX_ = ' return typeof case in of delete void throw new else do yield await ';

function nomesDeTopo_(fonte) {
  var nomes = [];
  varrerNomes_(String(fonte || ''), 0, true, nomes);
  return nomes;
}

function varrerNomes_(s, i, topo, nomes) {
  var n = s.length, chaves = 0, pars = 0, ultimo = '', quebra = false, lista = false, nomeNovo = false, fn = false;
  function operador() { return ultimo.length === 1 && OPERADORES_.indexOf(ultimo) >= 0; }
  while (i < n) {
    var ch = s.charAt(i), dois = s.substr(i, 2);
    if (ch === '\n') { quebra = true; i++; continue; }
    if (/\s/.test(ch)) { i++; continue; }
    if (dois === '//') { while (i < n && s.charAt(i) !== '\n') i++; continue; }
    if (dois === '/*') { var f = s.indexOf('*/', i + 2); i = f < 0 ? n : f + 2; continue; }
    if (ch === '"' || ch === "'") {
      i = pularTexto_(s, i + 1, ch);
      ultimo = 'str'; fn = false;
    } else if (ch === '`') {
      i = pularTemplate_(s, i + 1);
      ultimo = 'str'; fn = false;
    } else if (/[\w$ -￿]/.test(ch)) {
      var ini = i;
      i++;
      while (i < n && /[\w$ -￿]/.test(s.charAt(i))) i++;
      var w = s.slice(ini, i);
      if (topo && chaves === 0 && /^[A-Za-z_$ -￿]/.test(w)) {
        if (lista && quebra && !operador() && ultimo !== ',') lista = false;
        if (fn) {
          nomes.push(w);
          fn = false;
        } else if (lista && nomeNovo) {
          nomes.push(w);
          nomeNovo = false;
        } else if (pars === 0 && (ultimo === '' || ultimo === ';' || ultimo === '}' || (quebra && !operador()))) {
          if (w === 'function' || w === 'class') fn = true;
          else if (w === 'var' || w === 'let' || w === 'const') { lista = true; nomeNovo = true; }
        }
      }
      ultimo = w;
    } else if (ch === '/' && (ultimo === '' || (operador() && ultimo !== ')') || ultimo === '{' || ultimo === '}' || ultimo === ';' || ANTES_DE_REGEX_.indexOf(' ' + ultimo + ' ') >= 0)) {
      i = pularRegex_(s, i + 1);
      ultimo = 'regex'; fn = false;
    } else {
      if (ch === '{') chaves++;
      else if (ch === '}') {
        if (chaves === 0 && !topo) return i + 1;
        if (chaves > 0) chaves--;
      } else if (ch === '(' || ch === '[') pars++;
      else if (ch === ')' || ch === ']') { if (pars > 0) pars--; }
      else if (ch === ',' && lista && chaves === 0 && pars === 0) nomeNovo = true;
      else if (ch === ';' && chaves === 0 && pars === 0) lista = false;
      if (ch !== '*') fn = false;
      ultimo = ch;
      i++;
    }
    quebra = false;
  }
  return i;
}

/** Fim de uma string '…' ou "…" que começa em i (já depois da aspa). */
function pularTexto_(s, i, aspa) {
  while (i < s.length) {
    var ch = s.charAt(i);
    if (ch === '\\') i += 2;
    else if (ch === aspa) return i + 1;
    else if (ch === '\n') return i;
    else i++;
  }
  return i;
}

/** Fim de um template `…` que começa em i; o que há dentro de ${…} é varrido à parte. */
function pularTemplate_(s, i) {
  while (i < s.length) {
    var ch = s.charAt(i);
    if (ch === '\\') i += 2;
    else if (ch === '`') return i + 1;
    else if (ch === '$' && s.charAt(i + 1) === '{') i = varrerNomes_(s, i + 2, false, []);
    else i++;
  }
  return i;
}

/** Fim de um literal de regex que começa em i (já depois da barra). */
function pularRegex_(s, i) {
  var classe = false;
  while (i < s.length) {
    var ch = s.charAt(i);
    if (ch === '\\') i += 2;
    else if (ch === '\n') return i;
    else if (ch === '[') { classe = true; i++; }
    else if (ch === ']') { classe = false; i++; }
    else if (ch === '/' && !classe) return i + 1;
    else i++;
  }
  return i;
}

/**
 * Avisos sobre o acesso do app da Web: o Finanças é publicado para "Somente eu" (MYSELF). Se a
 * implantação da pessoa estiver aberta a mais gente, o código novo declara "Somente eu" e ela é
 * avisada. Sem o dado na resposta da API, não há o que avisar.
 */
function avisosDeAcesso_(implantacoes) {
  var rotulos = { DOMAIN: 'Qualquer pessoa da sua organização', ANYONE: 'Qualquer pessoa com conta Google', ANYONE_ANONYMOUS: 'Qualquer pessoa' };
  var avisos = [];
  implantacoes.forEach(function (d) {
    var acesso = acessoWeb_(d);
    if (!acesso || acesso === 'MYSELF') return;
    var texto = 'O acesso do app da Web estava em "' + (rotulos[acesso] || acesso) + '", não em "Somente eu". ' +
      'O código novo declara "Somente eu": confira em Implantar › Gerenciar implantações › ✏️ › Quem pode acessar.';
    if (avisos.indexOf(texto) < 0) avisos.push(texto);
  });
  return avisos;
}

function acessoWeb_(d) {
  var pontos = (d && d.entryPoints) || [];
  for (var i = 0; i < pontos.length; i++) {
    var web = pontos[i].entryPointType === 'WEB_APP' && pontos[i].webApp;
    if (web && web.entryPointConfig) return web.entryPointConfig.access || '';
  }
  return '';
}

/** Todas as versões do projeto, percorrendo as páginas (no máximo 20). */
function listarVersoes_(scriptId) {
  var todas = [], token = '';
  for (var i = 0; i < 20; i++) {
    var r = api_('GET', 'projects/' + scriptId + '/versions?pageSize=50' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
    todas = todas.concat(r.versions || []);
    token = r.nextPageToken || '';
    if (!token) break;
  }
  return todas;
}

/** A cópia de segurança de maior número, { numero, descricao }, ou null. Erro aqui não derruba o estado. */
function copiaMaisRecente_(scriptId) {
  try {
    var achada = null;
    listarVersoes_(scriptId).forEach(function (v) {
      if (String(v.description || '').indexOf(PREFIXO_COPIA) === 0 && (!achada || v.versionNumber > achada.versionNumber)) achada = v;
    });
    return achada ? { numero: achada.versionNumber, descricao: achada.description } : null;
  } catch (err) {
    return null;
  }
}

function listarImplantacoes_(scriptId) {
  return api_('GET', 'projects/' + scriptId + '/deployments').deployments || [];
}

/** Implantações de app da Web com versão fixa (a "principal"/HEAD não tem versionNumber). */
function implantacoesWeb_(lista) {
  return lista.filter(function (d) {
    return d.deploymentConfig && d.deploymentConfig.versionNumber && urlWeb_(d);
  });
}

function urlWeb_(d) {
  var pontos = (d && d.entryPoints) || [];
  for (var i = 0; i < pontos.length; i++) {
    if (pontos[i].entryPointType === 'WEB_APP' && pontos[i].webApp) return pontos[i].webApp.url || '';
  }
  return '';
}

function editorUrl_(scriptId) {
  return 'https://script.google.com/home/projects/' + scriptId + '/edit';
}

/* ================================================================
   Canal de versões (o mesmo do app: versao.json no GitHub)
   ================================================================ */

/**
 * Resolve a versão a instalar: o versao.json da main aponta a tag; o versao.json DA TAG
 * descreve os arquivos dela (com sha256). A propriedade de script REF_TESTE (só o dono do
 * instalador consegue definir) troca a tag por outra ref para testar antes de publicar;
 * a conferência de hash continua valendo.
 */
function versaoPublicada_() {
  var teste = PropertiesService.getScriptProperties().getProperty('REF_TESTE');
  var ref = teste, principal = null;
  if (teste) {
    if (!RE_REF.test(teste)) throw erroFormato_();
  } else {
    var a = baixar_(['versao.json'], 'main')[0];
    if (!a.ok) throw erroGitHub_();
    principal = validarManifesto_(lerJson_(a.texto));
    ref = principal.ref;
  }
  var b = baixar_(['versao.json'], ref)[0];
  if (!b.ok) throw b.status === 404 && principal ? erroAindaPublicando_(principal.versao) : erroGitHub_();
  var m = validarManifesto_(lerJson_(b.texto));
  if (principal && m.versao !== principal.versao) throw erroAindaPublicando_(principal.versao);
  return { ref: ref, versao: m.versao, data: m.data || '', novidades: m.novidades || [], arquivos: m.arquivos };
}

/** Baixa os arquivos da versão, confere o sha256 de cada um e devolve no formato da API. */
function baixarArquivos_(pub) {
  var res = baixar_(pub.arquivos.map(function (a) { return a.caminho; }), pub.ref);
  return pub.arquivos.map(function (a, i) {
    if (!res[i].ok) throw new Error('Não consegui baixar "' + a.caminho + '" do GitHub. Tente de novo em instantes.');
    // Se o arquivo não bate com o versao.json, nada é escrito: pode ser CDN com cópia velha ou adulterada.
    if (sha256Hex_(res[i].texto) !== a.sha256) throw new Error('O arquivo baixado não confere com a versão publicada; nada foi alterado.');
    return { name: a.nome, type: a.tipo, source: res[i].texto };
  });
}

function erroGitHub_() {
  return new Error('Não consegui consultar a versão publicada no GitHub. Tente de novo em instantes.');
}

/** Valida o versao.json. Tudo que vira nome de arquivo, caminho ou URL passa por padrão fechado. */
function validarManifesto_(m) {
  var tipos = ['SERVER_JS', 'HTML', 'JSON'];
  var ok = m && m.app === 'bsdesenv-financas' && RE_VERSAO.test(m.versao || '') &&
    RE_REF.test(m.ref || '') && Array.isArray(m.arquivos) && m.arquivos.length > 0;
  var nomes = {}, manifestos = 0;
  if (ok) {
    m.arquivos.forEach(function (a) {
      if (!a || tipos.indexOf(a.tipo) < 0 || !RE_NOME.test(a.nome || '') || nomes[a.nome] ||
          typeof a.caminho !== 'string' || a.caminho.indexOf('src/') !== 0 || a.caminho.indexOf('..') >= 0 ||
          !/^[0-9a-f]{64}$/.test(a.sha256 || '')) ok = false;
      else {
        nomes[a.nome] = true;
        if (a.nome === 'appsscript' && a.tipo === 'JSON') manifestos++;
      }
    });
  }
  if (!ok || manifestos !== 1) throw erroFormato_();
  return m;
}

function erroFormato_() {
  return new Error('A versão publicada no GitHub está em formato inesperado; nada foi alterado.');
}

function erroAindaPublicando_(versao) {
  return new Error('A versão ' + versao + ' ainda está sendo publicada. Tente de novo em alguns minutos.');
}

function lerJson_(texto) {
  try { return JSON.parse(texto); } catch (e) { throw erroFormato_(); }
}

/**
 * Baixa caminhos de uma ref: tenta o raw.githubusercontent e, para o que falhar, o jsDelivr.
 * Até 2 rodadas, com espera curta. 404 nas duas fontes é definitivo e não repete.
 * Devolve [{ ok, status, texto }] na ordem de `caminhos`.
 */
function baixar_(caminhos, ref) {
  var fontes = [
    function (c) { return 'https://raw.githubusercontent.com/' + REPO + '/' + ref + '/' + c; },
    function (c) { return 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + ref + '/' + c; },
  ];
  var res = caminhos.map(function () { return { ok: false, status: 0, texto: null }; });
  var pendentes = caminhos.map(function (c, i) { return i; });
  for (var rodada = 0; rodada < 2 && pendentes.length; rodada++) {
    if (rodada) Utilities.sleep(800);
    fontes.forEach(function (url) {
      if (!pendentes.length) return;
      var respostas = UrlFetchApp.fetchAll(pendentes.map(function (i) {
        return { url: url(caminhos[i]), muteHttpExceptions: true, followRedirects: true };
      }));
      var faltam = [];
      pendentes.forEach(function (i, k) {
        var codigo = respostas[k].getResponseCode();
        res[i].status = codigo;
        if (codigo === 200) { res[i].ok = true; res[i].texto = respostas[k].getContentText(); }
        else faltam.push(i);
      });
      pendentes = faltam;
    });
    pendentes = pendentes.filter(function (i) { return res[i].status !== 404; });
  }
  return res;
}

function sha256Hex_(texto) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ((b < 0 ? b + 256 : b) + 0x100).toString(16).slice(1); }).join('');
}

/** Compara maior.menor.correção numericamente: -1, 0 ou 1. */
function compararVersoes_(a, b) {
  var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (var i = 0; i < 3; i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0) ? -1 : 1;
  }
  return 0;
}

/* ================================================================
   API do Apps Script e do Drive
   ================================================================ */

/** Chama a API como a pessoa que abriu a página (token dela, só os escopos do manifesto). */
function api_(metodo, url, corpo) {
  var opcoes = {
    method: metodo.toLowerCase(),
    muteHttpExceptions: true,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
  };
  if (corpo !== undefined) opcoes.payload = JSON.stringify(corpo);
  var r = UrlFetchApp.fetch(url.indexOf('https://') === 0 ? url : API_SCRIPT + url, opcoes);
  var codigo = r.getResponseCode(), texto = r.getContentText();
  if (codigo >= 300) throw erroApi_(codigo, texto);
  try { return texto ? JSON.parse(texto) : {}; } catch (e) { return {}; }
}

/** Traduz erro HTTP em mensagem amigável; o texto técnico fica em `detalhe` (e no log). */
function erroApi_(codigo, texto) {
  var msg;
  var desligada = codigo === 403 && /usersettings|has not enabled the Apps Script API/i.test(texto || '');
  if (desligada) msg = 'Ligue a API do Apps Script em script.google.com/home/usersettings e tente de novo.';
  else if (codigo === 401 || codigo === 403) msg = 'O instalador não tem permissão para isso. Autorize de novo.';
  else if (codigo === 404) msg = 'Não encontrei o projeto (ou você não tem acesso a ele).';
  else if (codigo === 429 || codigo >= 500) msg = 'O Google está ocupado; tente de novo em instantes.';
  else msg = 'O Google recusou o pedido. Tente de novo.';
  var e = new Error(msg);
  e.codigo = codigo;
  e.apiDesligada = desligada;
  e.detalhe = String(texto || '').slice(0, 500);
  return e;
}
