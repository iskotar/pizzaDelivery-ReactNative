# Forno • Pizza Delivery 1.0

MVP para uma pizzaria. Implementação independente em JavaScript inspirada nos fluxos do [ZaePiZZA](https://github.com/adailtonbarreto/pizzaDelivery-ReactNative). A licença MIT deste pacote cobre o código e as ilustrações originais do Forno. As dependências mantêm suas próprias licenças.

## Teste local com Node.js 24 e npm

1. Em um terminal a partir de Forno, execute

~~~sh
cd backend
npm ci
npm test
npm run dev
~~~

2. Abra http://localhost:3000 no computador. Cole a chave temporária exibida no terminal. Sem MYSQL_URL, o modo local cria backend/forno.sqlite. A chave temporária muda quando a API reinicia.
3. Na pasta mobile copie .env.example como .env. Substitua o IP de exemplo pelo IPv4 do computador onde a API está rodando. No Windows, consulte ipconfig. Use a mesma rede Wi-Fi privada e permita a porta 3000 nessa rede. Emulador padrão do Android Studio pode usar http://10.0.2.2:3000.
4. Em outro terminal a partir de Forno, execute

~~~sh
cd mobile
npm ci
npm run dev
~~~

5. Abra o QR no Expo Go compatível com SDK 58. Se alterar a URL, reinicie o Expo e recarregue o aplicativo. Para verificar os pacotes JavaScript, rode npx expo export --platform android --platform ios dentro de mobile.
6. Monte uma Margherita com Pepperoni média. Uma unidade custa R$ 55,00. Com entrega, o total deve ser R$ 61,00. Informe nome, DDD e telefone apenas com números e endereço completo. Acompanhe o pedido no celular e avance as etapas no painel. Para retirada, a taxa é zero. O app guarda o identificador do último pedido no aparelho.

## Configuração da loja

Edite backend/menu.js para ajustar sabores, preços em centavos, acréscimos, taxa fixa e formas de pagamento. Mantenha os IDs dos sabores estáveis. Atualize o arquivo mobile/Pizza.js se mudar as ilustrações. Reinicie a API e o app. Meio a meio usa o sabor mais caro. Até 10 unidades por linha e 30 linhas por pedido. Pagamento na entrega ou retirada, sem processamento financeiro ou confirmação automática. A loja pode consultar o endereço no Google Maps. O acompanhamento usa etapas via Socket.IO com consulta a cada 15 segundos se a conexão falhar. O painel mostra até 200 pedidos com prioridade para os abertos.

## MySQL e cPanel

Use um plano com Node 24 e suporte a aplicações ESM. Crie um banco MySQL com utf8mb4 e usuário dedicado com CREATE, SELECT, INSERT e UPDATE. Na pasta backend execute npm ci --omit=dev. Configure no ambiente da aplicação as variáveis abaixo. Para desenvolvimento local com npm run dev também é possível usar backend/.env.

- NODE_ENV=production
- MYSQL_URL=mysql://usuario:senha@localhost:3306/banco (codifique caracteres especiais da senha para URL)
- ADMIN_KEY com valor aleatório. Gere com node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
- PORT conforme o provedor, padrão 3000.

Use server.js como entrada ou npm start. A primeira inicialização cria forno_orders. Dados de teste do SQLite não são migrados. Configure um subdomínio HTTPS dedicado na raiz e encaminhe também /socket.io/. Aponte EXPO_PUBLIC_API_URL para esse domínio sem /api. Nunca inclua a chave administrativa ou credenciais do banco no app. Use um único processo para os eventos em tempo real. O suporte do cPanel varia por hospedagem.

## Antes de operar com clientes reais

Este pacote é para avaliação. Defina a área de entrega, os horários, o endereço de retirada e as regras da loja. O sistema aceita pedidos sem verificar cobertura ou disponibilidade. Proteja o painel com contas individuais se houver vários operadores. O UUID funciona como chave privada de consulta do pedido e permite ver seus dados. Evite registrar essas URLs no proxy. Defina retenção e acesso aos dados, backups e proteção contra pedidos duplicados em caso de falha de rede. Substitua os identificadores de exemplo em app.json antes da distribuição. Teste em dispositivos reais e no seu MySQL. Não há GPS do entregador, app de motoboy, gateway de pagamento ou cadastro de produtos pelo painel.
