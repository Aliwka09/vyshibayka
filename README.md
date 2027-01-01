# Вышибайка

Настольная игра с шайбами и резинками на двоих: по сети, с ботом или вдвоём за одним экраном.

Играть: https://vyshibayka.abumukenoff.workers.dev

- `npm install`, потом `npm run dev`: игра откроется на http://localhost:8787
- `npm run deploy`: выложить на свой Cloudflare
- `npm test` и `npm run test:net` (нужен запущенный сервер, порт в PORT): проверки
- `node demo.mjs`: вся игра одним файлом demo.html, без игры по сети

Где что: `shared/phys.js` физика, `shared/room.js` правила матча, `server/worker.js` сервер, `src/game.js` мир и синхронизация, `src/bot.js` бот, `server/accounts.js` и `src/account.js` логин и сохранение, `src/scene.js` доска и эффекты, `src/flat.js` простая картинка без видеочипа, `src/hero.js` человечки, `src/catalog.js` шайбы, `src/main.js` экраны и управление.
