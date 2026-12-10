-- AEX: ampliação do catálogo educativo. Conteúdo fictício, sem usuários ou participantes.
-- Backend/local only: contém gabaritos que nunca devem integrar bundles públicos.
-- Novos módulos (não altera o módulo 1, cuja conclusão já gera conquista para quem o terminou).
-- IDs fixos e ON CONFLICT DO NOTHING permitem repetir sem sobrescrever conteúdo.
-- Empresas, pessoas e endereços são fictícios; domínios usam .invalid.
begin;

insert into public.learning_modules (id, title, description, sort_order, status) values
('a5400000-0000-4000-8000-000000000002', 'Mensagens, links e ligações: prática extra',
 'Mais três situações fictícias para reforçar o que você já praticou.', 1, 'published'),
('a5400000-0000-4000-8000-000000000003', 'WhatsApp e Pix',
 'Situações fictícias com pedidos de dinheiro por mensagem e pagamentos instantâneos.', 2, 'published')
on conflict (id) do nothing;

insert into public.exercises (id, module_id, title, scenario, question, sort_order, status, category) values
('a5400000-0000-4000-8000-000000000104', 'a5400000-0000-4000-8000-000000000002',
 'SMS de pontos expirando',
 'Mensagem fictícia do Clube Vantagens Aurora: Seus 8.450 pontos expiram HOJE! Troque agora por prêmios em https://vantagens-aurora.resgate-rapido.invalid antes que seja tarde.',
 'O que você faz com esta mensagem?', 0, 'published', 'phishing'),
('a5400000-0000-4000-8000-000000000105', 'a5400000-0000-4000-8000-000000000002',
 'Link encurtado em e-mail de cadastro',
 'E-mail fictício com o assunto “Atualização obrigatória”: Seu cadastro no Portal Cidadão Digital será bloqueado amanhã. Atualize seus dados em https://bit-curto.invalid/x7k2p.',
 'Qual é o sinal de alerta mais importante neste endereço?', 1, 'published', 'phishing'),
('a5400000-0000-4000-8000-000000000106', 'a5400000-0000-4000-8000-000000000002',
 'Ligação de falso funcionário com motoboy',
 'Ligação fictícia de alguém que diz ser do setor de segurança do Banco Aurora: Seu cartão foi clonado. Para sua segurança, corte o cartão ao meio, sem atingir o chip. Um motoboy do banco vai passar na sua casa para buscar o cartão e fazer a perícia.',
 'Qual é a ação mais segura?', 2, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000107', 'a5400000-0000-4000-8000-000000000003',
 'Parente com número novo',
 'Mensagem fictícia no WhatsApp, de um número desconhecido com a foto do seu neto: Oi, vó! Troquei de número, salva esse. O outro celular quebrou. Preciso pagar um boleto hoje e o aplicativo do meu banco não está funcionando. Consegue fazer um Pix pra mim? Depois eu devolvo.',
 'Qual é a atitude mais segura?', 0, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000108', 'a5400000-0000-4000-8000-000000000003',
 'Pedido de segredo no WhatsApp',
 'Mensagem fictícia no WhatsApp, de um contato que diz ser sua filha: Mãe, faz um Pix de R$ 1.800 para esta chave, é de um amigo que vai me ajudar. Não conta pro pai, depois eu explico. É urgente e agora não posso falar, só por mensagem.',
 'O que neste pedido indica um possível golpe?', 1, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000109', 'a5400000-0000-4000-8000-000000000003',
 'Pix recebido por engano',
 'Mensagem fictícia: Senhora, fiz um Pix de R$ 500 para a sua chave por engano! Por favor, devolva para esta outra chave: devolucao-rapida@pagamento.invalid. Estou desesperado, era o dinheiro do aluguel.',
 'O que é mais seguro fazer?', 2, 'published', 'social-engineering'),
('a5400000-0000-4000-8000-000000000110', 'a5400000-0000-4000-8000-000000000003',
 'QR Code Pix de taxa de entrega',
 'Mensagem fictícia da Entrega Nuvem: Sua encomenda está retida. Para liberar, pague a taxa de R$ 12,90 pelo QR Code Pix em https://entrega-nuvem.taxa-liberacao.invalid/pix. Ao abrir o pagamento, o recebedor aparece como Comércio Ágil Pagamentos.',
 'Antes de pagar uma cobrança por Pix, o que você deve conferir?', 3, 'published', 'phishing'),
('a5400000-0000-4000-8000-000000000111', 'a5400000-0000-4000-8000-000000000003',
 'Ligação pedindo Pix para conta segura',
 'Ligação fictícia de alguém que diz ser da central de segurança do Banco Aurora: Sua conta foi invadida. Para proteger seu dinheiro, transfira agora todo o saldo por Pix para uma conta segura do banco. Não desligue: fazemos tudo durante esta ligação.',
 'Qual é a ação mais segura?', 4, 'published', 'social-engineering')
on conflict (id) do nothing;

insert into public.exercise_options (id, exercise_id, option_text, is_correct, explanation, sort_order) values
-- SMS de pontos expirando
('a5400000-0000-4000-8000-000000000210', 'a5400000-0000-4000-8000-000000000104',
 'Conferir meus pontos pelo aplicativo ou site oficial que já uso, sem abrir o endereço da mensagem.', true,
 'Prazo apertado e prêmio são iscas comuns. Conferir pelo canal que você já conhece evita o endereço falso.', 0),
('a5400000-0000-4000-8000-000000000211', 'a5400000-0000-4000-8000-000000000104',
 'Abrir o endereço logo, porque os pontos vão expirar hoje.', false,
 'A urgência serve para você agir sem pensar. O endereço não é o do programa de pontos.', 1),
('a5400000-0000-4000-8000-000000000212', 'a5400000-0000-4000-8000-000000000104',
 'Encaminhar a mensagem para amigos, para que eles também aproveitem.', false,
 'Encaminhar espalha o golpe e pode prejudicar outras pessoas.', 2),
-- Link encurtado em e-mail de cadastro
('a5400000-0000-4000-8000-000000000213', 'a5400000-0000-4000-8000-000000000105',
 'Se o e-mail traz o nome do portal, o endereço é confiável.', false,
 'Qualquer pessoa pode copiar um nome. O que importa é para onde o endereço leva.', 0),
('a5400000-0000-4000-8000-000000000214', 'a5400000-0000-4000-8000-000000000105',
 'Basta abrir o endereço e ver se a página parece oficial.', false,
 'Páginas falsas copiam cores e logotipos. Abrir o endereço já pode expor seus dados.', 1),
('a5400000-0000-4000-8000-000000000215', 'a5400000-0000-4000-8000-000000000105',
 'O endereço encurtado esconde o site de destino. Acesso o portal digitando o endereço oficial que já conheço.', true,
 'Endereços encurtados escondem o destino, e ameaça de bloqueio é uma forma de pressão. Vá direto pelo caminho que você conhece.', 2),
-- Ligação de falso funcionário com motoboy
('a5400000-0000-4000-8000-000000000216', 'a5400000-0000-4000-8000-000000000106',
 'Entregar o cartão, desde que esteja cortado ao meio.', false,
 'Mesmo cortado, o chip pode ser usado. Banco não busca cartão na casa do cliente.', 0),
('a5400000-0000-4000-8000-000000000217', 'a5400000-0000-4000-8000-000000000106',
 'Desligar, não entregar nada e ligar para o banco pelo número do verso do cartão, de preferência de outro telefone.', true,
 'Bancos não recolhem cartões em casa. Ligar de outro aparelho evita que o golpista mantenha a linha presa.', 1),
('a5400000-0000-4000-8000-000000000218', 'a5400000-0000-4000-8000-000000000106',
 'Entregar o cartão se a pessoa souber meu nome completo e meu endereço.', false,
 'Golpistas costumam ter alguns dados seus antes de ligar. Isso não comprova que falam pelo banco.', 2),
-- Parente com número novo
('a5400000-0000-4000-8000-000000000219', 'a5400000-0000-4000-8000-000000000107',
 'Fazer o Pix, porque a foto do perfil é do meu neto.', false,
 'Fotos de perfil são fáceis de copiar das redes sociais. A foto não comprova quem está escrevendo.', 0),
('a5400000-0000-4000-8000-000000000220', 'a5400000-0000-4000-8000-000000000107',
 'Fazer perguntas que só meu neto saberia e, se ele acertar, fazer o Pix.', false,
 'Muita coisa está nas redes sociais, e o golpista pode adivinhar ou enrolar. Confirme falando com a pessoa pelo número que você já tinha.', 1),
('a5400000-0000-4000-8000-000000000221', 'a5400000-0000-4000-8000-000000000107',
 'Não fazer nenhum pagamento e ligar para o número antigo do meu neto, ou para alguém da família, para confirmar.', true,
 'Uma ligação para o número que você já conhece desfaz o golpe em poucos minutos. Na dúvida, não pague.', 2),
-- Pedido de segredo no WhatsApp
('a5400000-0000-4000-8000-000000000222', 'a5400000-0000-4000-8000-000000000108',
 'Pedido urgente de dinheiro para a conta de outra pessoa, com pedido de segredo e sem poder conversar por voz.', true,
 'Urgência, segredo, conta de terceiro e recusa em falar são sinais clássicos. Ligue para sua filha no número que você já conhece.', 0),
('a5400000-0000-4000-8000-000000000223', 'a5400000-0000-4000-8000-000000000108',
 'Nada, porque a mensagem veio pelo WhatsApp de um contato da família.', false,
 'O aplicativo não garante quem está do outro lado. O contato pode ter sido clonado ou ser um número novo.', 1),
('a5400000-0000-4000-8000-000000000224', 'a5400000-0000-4000-8000-000000000108',
 'Apenas o valor; se fosse menor, eu poderia pagar sem confirmar.', false,
 'Golpes acontecem com qualquer valor. Sempre confirme pedidos de dinheiro falando diretamente com a pessoa.', 2),
-- Pix recebido por engano
('a5400000-0000-4000-8000-000000000225', 'a5400000-0000-4000-8000-000000000109',
 'Devolver logo para a chave informada, para ajudar a pessoa.', false,
 'O golpe pede a devolução para outra chave. Às vezes o dinheiro nem chegou, ou veio de outro golpe e será contestado depois.', 0),
('a5400000-0000-4000-8000-000000000226', 'a5400000-0000-4000-8000-000000000109',
 'Conferir no aplicativo do banco se o dinheiro entrou e, se entrou, pedir orientação ao banco pelo canal oficial, sem usar a chave da mensagem.', true,
 'O banco tem um caminho seguro para devolver valores recebidos por engano. Assim o dinheiro volta para a conta de origem.', 1),
('a5400000-0000-4000-8000-000000000227', 'a5400000-0000-4000-8000-000000000109',
 'Pedir o comprovante e devolver se a pessoa mandar.', false,
 'Comprovantes podem ser falsificados. Confira sempre no extrato do seu próprio banco.', 2),
-- QR Code Pix de taxa de entrega
('a5400000-0000-4000-8000-000000000228', 'a5400000-0000-4000-8000-000000000110',
 'Apenas se o valor é baixo; taxas pequenas costumam ser verdadeiras.', false,
 'Valores pequenos são usados justamente para você pagar sem desconfiar.', 0),
('a5400000-0000-4000-8000-000000000229', 'a5400000-0000-4000-8000-000000000110',
 'Se o QR Code abre normalmente no aplicativo do banco.', false,
 'Qualquer pessoa pode gerar um QR Code Pix que funciona. Abrir no aplicativo não comprova que a cobrança é legítima.', 1),
('a5400000-0000-4000-8000-000000000230', 'a5400000-0000-4000-8000-000000000110',
 'Se eu esperava essa cobrança e se o recebedor é quem eu realmente devo pagar. Aqui o recebedor é outro: não pago e confiro a entrega pelo canal oficial.', true,
 'O nome do recebedor aparece antes de confirmar o Pix. Se não for quem você espera, cancele.', 2),
-- Ligação pedindo Pix para conta segura
('a5400000-0000-4000-8000-000000000231', 'a5400000-0000-4000-8000-000000000111',
 'Encerrar a ligação, não fazer nenhum Pix e procurar o banco pelo aplicativo ou pelo número oficial que já conheço.', true,
 'Não existe “conta segura”. Bancos não pedem transferências para proteger o seu dinheiro.', 0),
('a5400000-0000-4000-8000-000000000232', 'a5400000-0000-4000-8000-000000000111',
 'Transferir só uma parte do saldo, por precaução.', false,
 'Qualquer valor enviado vai para o golpista. Nenhuma transferência protege a sua conta.', 1),
('a5400000-0000-4000-8000-000000000233', 'a5400000-0000-4000-8000-000000000111',
 'Fazer o Pix se a pessoa souber meu nome completo e o número da minha conta.', false,
 'Golpistas podem conseguir alguns dados antes de ligar. Saber seus dados não prova que é o banco.', 2)
on conflict (id) do nothing;

commit;
