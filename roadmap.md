# Pagamentos e acesso
- [x] Conferir contas vitalícias e remover solicitação de código/Pix de Assinatura e Configurações quando o acesso já está liberado.
- [x] Atualizar termos e política de cancelamento, exigir aceite explícito no formulário de cadastro e antes do login social; dois testes unitários e verificações de tela em 390 e 1280px aprovados.
- [x] Manter permissões concedidas após reabrir Configurações e após acesso pelo editor/voz; oito testes e fluxo móvel de recarga, navegação e revogação aprovados.
- [x] Corrigir procedimentos contraditórios e verificar geração, auditoria, correção e PDF em cenários com e sem prisão.
- [x] Preparar recuperação da instalação antiga no mesmo endereço, preservando manifesto e arquivos locais.
- [ ] Validar recuperação de instalações antigas na versão publicada: depende da publicação e de um aparelho instalado; simulação isolada do ciclo não completou.
- [x] Somar saldo na renovação Pix e testar sem pagamentos reais.
- [x] Restaurar e persistir consentimento coletivo.
- [x] Impedir conclusão vazia e avisar sobre campos essenciais.
- [x] Atualizar lixeira imediatamente após exclusão pelo editor.
- [x] Buscar no histórico sem distinção de acentos.
- [x] Testar seis correções em telas móveis com conta conectada, além da ausência de novos registros de cache e preservação da instalação na prévia.
- [ ] Confirmar no iPhone físico os fluxos e a atualização instalada: aparelho não disponível no ambiente de testes.
- [x] Avisar administrador de novos cadastros e Pix informados, com histórico e leitura.
- [x] Testar avisos automáticos e acesso restrito em banco isolado; verificar abertura e fechamento com administrador conectado, sem criar pagamentos reais.
- [x] Restaurar cadastro free com teste inicial.
- [x] Garantir liberação Pix somente após aprovação atômica.
- [x] Bloquear ferramentas após expiração, mantendo cupons e cortesias.
- [x] Testar regras de acesso em PostgreSQL isolado e telas de assinatura/configurações com a conta conectada; sem aprovar pagamentos reais.
- [x] Teste grátis de 7 dias para novas contas, com textos da página inicial, termos e aviso atualizados.
- [x] Vídeo narrado como tutorial principal (primeiro acesso e Configurações), mantendo o passo a passo interativo como opção.

# Alertas de segurança selecionados
- [x] Corrigir os seis grupos selecionados: bloqueio de fundador, leitura de avisos, datas de boletins e perfis, origem dos históricos e decisões Pix; vinte testes aprovados e proteções verificadas na base ativa, sem alterar pagamentos reais.
- [x] Impedir gravação de endereços nos relatórios públicos de erros; cinco testes aprovados e envio real conferido no banco sem textos livres.
- [x] Gerar cupons aleatórios automaticamente e impedir códigos escolhidos ou alterados; não havia cupons antigos para invalidar. Validar criação e resgate em banco isolado.
