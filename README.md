# GrowthKins API - Children Growth Tracking System

## 🎯 Visão Geral
API completa para rastreamento de crescimento infantil com integração de IA para recomendações personalizadas de produtos e geração automática de emails.

## 🚀 Deploy
**Aplicação em produção**: https://children-endpoint-wi-4681.bolt.host

## 📋 Funcionalidades Principais

### 👶 Gestão de Crianças
- Cadastro e gerenciamento de dados infantis
- Cálculo automático de percentis de crescimento (OMS)
- Definição de fases de desenvolvimento
- Recomendações personalizadas de produtos

### 🤖 Inteligência Artificial
- Recomendações de produtos baseadas em IA
- Geração automática de emails personalizados
- Fallbacks para garantir disponibilidade

### 📊 Monitoramento
- Health checks detalhados
- Logs de requisições
- Validação de conexões de serviços

## 🛠️ Tecnologias

- **Backend**: Node.js + Express
- **Banco de Dados**: Supabase (PostgreSQL)
- **IA**: OpenAI GPT-4
- **Email**: Resend
- **Deploy**: Bolt Hosting

## 📡 Endpoints Principais

### Health & Status
- `GET /health` - Status básico
- `GET /health-check` - Status detalhado dos serviços

### CRUD Operations
- `GET|POST /children` - Gestão de crianças
- `PUT|DELETE /children/:id` - Atualização/remoção
- `GET|POST /customers` - Gestão de clientes
- `GET|POST /products` - Gestão de produtos

### API Functions
- `POST /api/children/calculate-percentiles` - Calcula percentis
- `GET /api/children/:id/percentiles` - Obtém percentis
- `POST /api/children/:id/define-phase` - Define fase
- `GET /api/children/:id/recommendations` - Recomendações
- `GET /campaigns/logs` - Logs de campanhas com filtros opcionais

### AI Endpoints
- `POST /recommendations/ai` - Recomendações com IA
- `POST /emails/ai` - Emails personalizados
- `GET /test-openai` - Teste de conexão OpenAI

### Stripe Endpoints
- `POST /stripe/checkout/session` - Criar sessão de checkout
- `POST /stripe/webhook` - Processar eventos do Stripe

- `POST /leads` - Captura de e-mail para leads
### Shopify Endpoints
- `POST /shopify/webhook/customers` - Processar webhooks de clientes
- `POST /shopify/webhook/orders` - Processar webhooks de pedidos
- `GET /shopify/logs` - Visualizar logs dos webhooks
- `GET /shopify/customers` - Listar clientes do Shopify
- `GET /shopify/orders` - Listar pedidos do Shopify

### Campaign Endpoints
- `GET /campaigns/logs` - Visualizar logs de campanhas
  - Filtros opcionais: `child_id`, `status`, `date_from`, `date_to`, `limit`
  - Status válidos: `sent`, `failed`, `pending`
  - Formato de data: ISO string (ex: `2024-01-15` ou `2024-01-15T10:30:00Z`)

## ⚙️ Configuração

### Variáveis de Ambiente
```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Resend (Email)
RESEND_API_KEY=your_resend_api_key
RESEND_FROM=noreply@yourdomain.com

# Stripe (Payments)
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
STRIPE_MONTHLY_PRICE_ID=price_your_monthly_price_id
STRIPE_YEARLY_PRICE_ID=price_your_yearly_price_id

# Shopify (E-commerce)
SHOPIFY_WEBHOOK_SECRET=your_shopify_webhook_secret

# Frontend URL
FRONTEND_URL=http://localhost:3000

# Server
PORT=3000
NODE_ENV=development
```

### Instalação Local
```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas credenciais

# Executar em desenvolvimento
npm run dev

# Build para produção
npm run build
```

## 🗄️ Estrutura do Banco

### Tabelas Principais
- `children` - Dados das crianças e percentis
- `growth_standards` - Padrões de crescimento OMS
- `customer` - Dados dos clientes
- `product` - Catálogo de produtos
- `emaillog` - Logs de emails enviados
- `recommendationevent` - Eventos de recomendação
- `shopify_customers` - Clientes do Shopify
- `shopify_orders` - Pedidos do Shopify
- `shopify_logs` - Logs dos webhooks do Shopify

## 🧪 Testes

Execute os testes disponíveis:
```bash
# Teste geral dos endpoints
node test-endpoints.js

# Testes específicos
node test-put-endpoint.js
node test-delete-endpoint.js
node test-post-products.js
node test-stripe-integration.js
node test-shopify-webhooks.js
node test-campaigns-logs.js
```

## 📈 Monitoramento

Acesse `/health-check` para verificar:
- ✅ Conexão Supabase
- ✅ Conexão OpenAI
- ✅ Configuração Resend
- ✅ Status geral da aplicação

## 💳 Integração Stripe

### Configuração
1. **Criar produtos no Stripe Dashboard**
2. **Configurar webhook endpoint**: `https://your-domain.com/stripe/webhook`
3. **Eventos do webhook**: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
4. **Configurar variáveis de ambiente** com chaves e price IDs

### Fluxo de Pagamento
1. **Cliente solicita checkout**: `POST /stripe/checkout/session`
2. **Redirecionamento para Stripe Checkout**
3. **Webhook processa pagamento**: Salva assinatura no Supabase
4. **Campanhas validam assinatura ativa** antes de executar

### Validação de Assinaturas
- ✅ Endpoints de IA protegidos por validação de assinatura
- ✅ Eventos de recomendação requerem assinatura ativa
- ✅ Status da loja atualizado automaticamente

## 🛍️ Integração Shopify

### Configuração
1. **Configurar webhook secret**: Defina `SHOPIFY_WEBHOOK_SECRET` no .env
2. **Criar webhooks no Shopify Admin**:
   - Customer creation/update: `https://your-domain.com/shopify/webhook/customers`
   - Order creation/update: `https://your-domain.com/shopify/webhook/orders`
3. **Eventos suportados**: `customers/create`, `customers/update`, `orders/create`, `orders/update`

### Fluxo de Dados
1. **Cliente cria conta no Shopify**: Webhook enviado para `/shopify/webhook/customers`
2. **Sistema processa dados**: Salva na tabela `shopify_customers` com validação HMAC
3. **Associação automática**: Usa tags do cliente para associar com `children`
4. **Cliente faz pedido**: Webhook enviado para `/shopify/webhook/orders`
5. **Sistema processa pedido**: Salva na tabela `shopify_orders` com relacionamento
6. **Logs completos**: Todos os webhooks são registrados em `shopify_logs`

### Exemplo de Payload → Supabase

**Shopify Customer Webhook:**
```json
{
  "id": 123456789,
  "email": "john@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "tags": "child_001, premium"
}
```

**Salvo em `shopify_customers`:**
```json
{
  "shopify_customer_id": "123456789",
  "name": "John Doe",
  "email": "john@example.com",
  "tags": ["child_001", "premium"]
}
```

**Shopify Order Webhook:**
```json
{
  "id": 987654321,
  "customer": {"id": 123456789},
  "total_price": "99.99",
  "currency": "USD",
  "financial_status": "paid"
}
```

**Salvo em `shopify_orders`:**
```json
{
  "shopify_order_id": "987654321",
  "customer_id": "uuid-from-shopify_customers",
  "shopify_customer_id": "123456789",
  "total": 99.99,
  "currency": "USD",
  "status": "paid"
}
```

## 🎉 Sprint 4 - Concluído

- ✅ API completa implementada
- ✅ 20+ endpoints funcionais
- ✅ Integração com 3 serviços externos
- ✅ Sistema de IA para recomendações
- ✅ Deploy em produção
- ✅ Documentação completa
- ✅ Testes abrangentes
- ✅ Integração Stripe completa
- ✅ Integração Shopify completa

---

**Desenvolvido para o projeto GrowthKins** 🌱