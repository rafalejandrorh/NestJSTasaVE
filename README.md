# TasaVE Backend

API NestJS para servir tasas de cambio en Venezuela (BCV, EUR, USDT P2P) con cron de refresco, MongoDB y protección por API key.

## Requisitos
- Node.js 18+
- MongoDB en marcha (local o remoto)

## Instalación
```bash
npm install
```

## Variables de entorno
Copia `.env.example` a `.env` y ajusta:
- `MONGO_URI` cadena de conexión MongoDB
- `API_KEY` clave para `x-api-key`
- `BCV_URL`, `BINANCE_P2P_URL` fuentes
- `CACHE_TTL_MS`, `CRON_EXPR`, `THROTTLE_*`, `PORT`

## Scripts
- `npm run start:dev` arranque en desarrollo con watch
- `npm run start` arranque normal
- `npm run lint` lint con eslint
- `npm test` unit tests
- `npm run test:e2e` pruebas end-to-end

## Endpoints (borrador)
- `GET /api/v1/rates` ultimas tasas
- `GET /api/v1/rates/history` historico
- `GET /api/v1/rates/convert` conversion simple
- `GET /health` estado

Todos (excepto health) requieren header `x-api-key`.

## Notas
- El cron refresca según `CRON_EXPR`.
- El scraping de BCV puede romper si cambian el DOM: los selectores están centralizados para ajuste rápido.
