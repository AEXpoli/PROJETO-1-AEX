-- AEX: módulo "Golpe ou não?". Conteúdo fictício, sem usuários ou participantes.
-- Backend/local only: contém gabaritos que nunca devem integrar bundles públicos.
-- Objetivo: a resposta certa deixa de ser sempre "não clique e procure o canal oficial".
--   * mensagens legítimas, em que a atitude certa é confiar (112, 114);
--   * alternativas erradas que parecem razoáveis (todas);
--   * "e agora?": o golpe já aconteceu e é preciso agir (116, 117);
--   * sinais diferentes: beneficiário do boleto, acesso remoto (113, 115).
-- Módulo novo: não altera a conclusão de quem já terminou os módulos 1 a 3.
-- IDs fixos e ON CONFLICT DO NOTHING permitem repetir sem sobrescrever conteúdo.
-- Empresas, pessoas e endereços são fictícios.
begin;

insert into public.learning_modules (id, title, description, sort_order, status) values
('a5400000-0000-4000-8000-000000000004', 'Golpe ou não? E se já aconteceu?',
 'Nem toda mensagem é golpe. Pratique reconhecer o que é seguro e o que fazer quando um golpe já aconteceu.', 3, 'published')
on conflict (id) do nothing;

insert into public.exercises (id, module_id, title, scenario, question, sort_order, status, category) values
('a5400000-0000-4000-8000-000000000112', 'a5400000-0000-4000-8000-000000000004',
 'Código que você mesmo pediu',
 'Mensagem fictícia do Banco Aurora: Seu código de acesso é 482913. Não compartilhe este código com ninguém. O Banco Aurora nunca pede este código por telefone.',
 'Você acabou de tocar em “Entrar” no aplicativo do banco, que pediu um código. Esta mensagem chegou em seguida. O que fazer?', 0, 'published', 'phishing'),
('a5400000-0000-4000-8000-000000000113', 'a5400000-0000-4000-8000-000000000004',
 'Boleto com valor certo',
 'E-mail fictício com o assunto “Sua conta de luz de outubro”: Olá! Segue o boleto da sua conta de luz da Companhia Luz Serena, no valor de R$ 187,40, com vencimento na sexta-feira. Ao abrir o pagamento no aplicativo do banco, o beneficiário aparece como JR Soluções Digitais.',
 'O valor está certo e você paga essa conta todo mês. O que você faz?', 1, 'published', 'phishing'),
('a5400000-0000-4000-8000-000000000114', 'a5400000-0000-4000-8000-000000000004',
 'Neto no número de sempre',
 'Mensagem fictícia no WhatsApp, de Lucas, seu neto, no número que você tem salvo há anos: Oi, vó! Domingo eu levo o bolo para o almoço. Precisa de mais alguma coisa do mercado?',
 'Esta mensagem é um golpe?', 2, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000115', 'a5400000-0000-4000-8000-000000000004',
 'Suporte técnico que liga para você',
 'Ligação fictícia de alguém que diz ser do suporte técnico da Rede Conecta Internet: Detectamos um vírus no seu celular. Para remover agora, instale o aplicativo que vou indicar e me passe o número que aparecer na tela. Assim eu resolvo tudo daqui, sem custo.',
 'O que é mais perigoso neste pedido?', 3, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000116', 'a5400000-0000-4000-8000-000000000004',
 'Amiga que já fez o Pix',
 'Mensagem fictícia no WhatsApp, de Cida, sua amiga, no número de sempre: Caí num golpe! Fiz um Pix de R$ 800 há 20 minutos para um falso sobrinho. Já bloqueei o número dele. O que eu faço agora?',
 'Qual conselho ajuda mais a sua amiga agora?', 4, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000117', 'a5400000-0000-4000-8000-000000000004',
 'Irmã que passou o código do WhatsApp',
 'Ligação fictícia de sua irmã, Tereza: Passei para uma moça o código de seis números que chegou no meu celular. Ela disse que era de uma pesquisa da prefeitura. Agora meu WhatsApp não abre e meus contatos estão recebendo pedidos de dinheiro em meu nome!',
 'O que você recomenda à sua irmã primeiro?', 5, 'published', 'social-engineering')
on conflict (id) do nothing;

insert into public.exercise_options (id, exercise_id, option_text, is_correct, explanation, sort_order) values
-- Código que você mesmo pediu (legítimo)
('a5400000-0000-4000-8000-000000000234', 'a5400000-0000-4000-8000-000000000112',
 'Apagar a mensagem e desistir de entrar, porque mensagem de banco é sempre golpe.', false,
 'Nem toda mensagem é golpe. Você pediu o código, ele chegou logo depois e não traz link nem pedido. Desconfiar de tudo também atrapalha o seu dia a dia.', 0),
('a5400000-0000-4000-8000-000000000235', 'a5400000-0000-4000-8000-000000000112',
 'Digitar o código no aplicativo do banco, onde eu mesmo pedi, sem repassar a ninguém.', true,
 'Você pediu o código e ele chegou em seguida, sem link e sem pedir nada. Pode usar onde você mesmo pediu. O cuidado é um só: nunca repassar o código para outra pessoa, nem para quem diz ser do banco.', 1),
('a5400000-0000-4000-8000-000000000236', 'a5400000-0000-4000-8000-000000000112',
 'Ligar para o banco antes de usar o código, para confirmar que a mensagem é verdadeira.', false,
 'Conferir não faz mal, mas aqui não é preciso: foi você quem pediu o código, e a mensagem não pede nada. Guarde a ligação para quando alguém pedir o código a você.', 2),
-- Boleto com valor certo
('a5400000-0000-4000-8000-000000000237', 'a5400000-0000-4000-8000-000000000113',
 'Pagar, porque o valor e o vencimento são os de sempre.', false,
 'Golpistas copiam o valor e o vencimento certos justamente para não levantar suspeita. O que denuncia o golpe é quem vai receber o dinheiro.', 0),
('a5400000-0000-4000-8000-000000000238', 'a5400000-0000-4000-8000-000000000113',
 'Não pagar: quem recebe não é a companhia de luz. Pego a segunda via no site ou aplicativo oficial da companhia.', true,
 'Antes de confirmar, o banco mostra o beneficiário. Se não for a empresa que você deve pagar, o boleto foi trocado. A segunda via oficial resolve sem risco.', 1),
('a5400000-0000-4000-8000-000000000239', 'a5400000-0000-4000-8000-000000000113',
 'Ligar para o telefone que aparece no próprio e-mail para confirmar o boleto.', false,
 'O telefone do e-mail pode ser do golpista, que vai confirmar o boleto falso. Use o contato da sua conta de luz anterior ou do site oficial.', 2),
-- Neto no número de sempre (legítimo)
('a5400000-0000-4000-8000-000000000240', 'a5400000-0000-4000-8000-000000000114',
 'Não parece golpe: é o número de sempre, e ele não pede dinheiro, dados nem segredo. Posso responder normalmente.', true,
 'Golpes costumam vir de número novo, com pressa, segredo ou pedido de dinheiro. Nada disso aparece aqui. Saber reconhecer uma conversa normal também é se proteger.', 0),
('a5400000-0000-4000-8000-000000000241', 'a5400000-0000-4000-8000-000000000114',
 'É golpe, porque qualquer mensagem de parente no WhatsApp pode ser falsa. Melhor bloquear.', false,
 'Bloquear o neto por desconfiança afasta quem você ama. Desconfie quando aparecerem sinais: número novo, pressa, segredo ou pedido de dinheiro.', 1),
('a5400000-0000-4000-8000-000000000242', 'a5400000-0000-4000-8000-000000000114',
 'Só responder depois de pedir um áudio para ele provar que é ele.', false,
 'Pedir confirmação faz sentido quando há pedido de dinheiro, número novo ou pressa. Aqui não há nenhum desses sinais: é uma conversa comum.', 2),
-- Suporte técnico que liga para você
('a5400000-0000-4000-8000-000000000243', 'a5400000-0000-4000-8000-000000000115',
 'Nada, porque o serviço é oferecido sem custo.', false,
 'O “sem custo” é a isca. O golpe não está no preço, e sim no acesso ao seu celular.', 0),
('a5400000-0000-4000-8000-000000000244', 'a5400000-0000-4000-8000-000000000115',
 'Só seria perigoso se a pessoa pedisse a senha do banco.', false,
 'Com o aplicativo de acesso instalado, o golpista nem precisa pedir a senha: ele vê o que você digita e pode mexer no aplicativo do banco.', 1),
('a5400000-0000-4000-8000-000000000245', 'a5400000-0000-4000-8000-000000000115',
 'Instalar o aplicativo e passar o número: isso pode dar à pessoa o controle do meu celular, inclusive do aplicativo do banco.', true,
 'Aplicativos de acesso remoto deixam outra pessoa ver e mexer no seu celular. Empresas não ligam oferecendo isso. Desligue e, se quiser, procure a operadora pelos canais oficiais.', 2),
-- Amiga que já fez o Pix (e agora?)
('a5400000-0000-4000-8000-000000000246', 'a5400000-0000-4000-8000-000000000116',
 'Esperar até amanhã para ver se a pessoa se arrepende e devolve o dinheiro.', false,
 'Cada hora conta: quanto antes o banco for avisado, maior a chance de bloquear o valor na conta do golpista.', 0),
('a5400000-0000-4000-8000-000000000247', 'a5400000-0000-4000-8000-000000000116',
 'Mandar mensagem ao golpista ameaçando chamar a polícia, para ele devolver.', false,
 'Falar com o golpista não traz o dinheiro de volta e pode render novas tentativas de golpe. O caminho é o banco.', 1),
('a5400000-0000-4000-8000-000000000248', 'a5400000-0000-4000-8000-000000000116',
 'Avisar o banco agora, pelo aplicativo ou pelo número oficial, contar que foi golpe e pedir a devolução do Pix. Depois, registrar boletim de ocorrência.', true,
 'O Pix tem um caminho de devolução para casos de golpe, e ele funciona melhor quando o banco é avisado logo. O boletim de ocorrência ajuda no pedido. E cair em golpe não é motivo de vergonha.', 2),
-- Irmã que passou o código do WhatsApp (e agora?)
('a5400000-0000-4000-8000-000000000249', 'a5400000-0000-4000-8000-000000000117',
 'Avisar logo a família e os amigos, por outro meio, que os pedidos são golpe, e tentar entrar de novo no WhatsApp com o número dela.', true,
 'O código deu acesso à conta em outro celular. Avisar os contatos impede que alguém pague, e entrar de novo com o número ajuda a retomar a conta. Depois, vale ativar a verificação em duas etapas.', 0),
('a5400000-0000-4000-8000-000000000250', 'a5400000-0000-4000-8000-000000000117',
 'Trocar de celular, porque o aparelho dela foi invadido.', false,
 'O problema não é o aparelho: o código permitiu entrar na conta em outro celular. Trocar de aparelho não recupera a conta nem avisa os contatos.', 1),
('a5400000-0000-4000-8000-000000000251', 'a5400000-0000-4000-8000-000000000117',
 'Esperar a conta voltar sozinha e não contar para ninguém, para não passar vergonha.', false,
 'A conta não volta sozinha, e o silêncio deixa os contatos expostos. Cair em golpe não é motivo de vergonha: avisar protege quem você ama.', 2)
on conflict (id) do nothing;

commit;
