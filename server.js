const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// A chave secreta vem da variável de ambiente configurada no Render
// (nunca coloque a chave diretamente aqui se o código for para o GitHub)
const SECRET_KEY = process.env.SECRET_KEY || 'sk_live_v2R74aI2VJCLtgLClhnPIr0RSy2VteqiEKMqFDK060';

const AUTH = 'Basic ' + Buffer.from(SECRET_KEY + ':x').toString('base64');

// Rota principal — recebe pedido do checkout e chama a API da Prime Cash
app.post('/pagar', async (req, res) => {
  try {
    console.log('📦 Novo pedido recebido:', req.body.customer?.name, '| R$', (req.body.amount / 100).toFixed(2));

    const response = await fetch('https://api.primecashbrasil.com/v1/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'authorization': AUTH
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Erro da Prime Cash:', data);
    } else {
      console.log('✅ Transação criada! ID:', data.id, '| Status:', data.status);
    }

    res.status(response.status).json(data);

  } catch (error) {
    console.error('❌ Erro no servidor:', error.message);
    res.status(500).json({ message: 'Erro interno. Tente novamente.' });
  }
});

// Webhook — Prime Cash avisa aqui quando o pagamento for confirmado
app.post('/pagar/webhook', (req, res) => {
  try {
    const { type, data } = req.body;
    console.log('\n🔔 Webhook recebido:', type);

    if (type === 'transaction' && data?.status === 'paid') {
      console.log('💰 PAGAMENTO CONFIRMADO!');
      console.log('   ID:', data.id);
      console.log('   Cliente:', data.customer?.name);
      console.log('   Email:', data.customer?.email);
      console.log('   Valor: R$', (data.amount / 100).toFixed(2));
      // 👉 Aqui você pode adicionar: envio de email, atualização de estoque, etc.
    }
  } catch (e) {
    console.error('Erro no webhook:', e.message);
  }

  res.sendStatus(200);
});

// Inicia o servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('');
  console.log('🚀 Servidor do checkout rodando!');
  console.log(`🌐 Abra no navegador: http://localhost:${PORT}`);
  console.log('');
});
