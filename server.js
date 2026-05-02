const express = require('express');
const admin = require('firebase-admin');
const schedule = require('node-schedule');
const cors = require('cors');
const app = express();
app.use(express.json());
app.use(cors());

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

const tasks = [];
let deviceToken = null;

app.post('/register', (req, res) => {
  const { token } = req.body;
  deviceToken = token;
  console.log('Токен сохранён');
  res.json({ success: true });
});

app.post('/task', (req, res) => {
  const { title, address, datetime, remind } = req.body;
  if (!deviceToken) return res.status(400).json({ error: 'Нет токена устройства' });
  const taskTime = new Date(datetime);
  if (taskTime <= new Date()) return res.status(400).json({ error: 'Время в прошлом' });

  schedule.scheduleJob(taskTime, () => {
    sendNotification(title, `📍 ${address} – время!`);
  });

  if (remind) {
    const remindTime = new Date(taskTime.getTime() - 30 * 60 * 1000);
    if (remindTime > new Date()) {
      schedule.scheduleJob(remindTime, () => {
        sendNotification(`⏰ Напоминание`, `${title} через 30 мин (${address})`);
      });
    }
  }

  res.json({ success: true });
});

function sendNotification(title, body) {
  if (!deviceToken) return;
  admin.messaging().send({
    token: deviceToken,
    notification: { title, body }
  }).catch(console.error);
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Сервер работает'));
