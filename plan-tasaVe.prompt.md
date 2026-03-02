## Plan: Backend NestJS para TasaVE

Levantaremos un backend NestJS desde cero que scrapee BCV, consulte Binance P2P (VES/USDT), persista las tasas en MongoDB, sirva endpoints seguros con API key y exponga historia/tendencias para la app Flutter. Se programarán cron jobs para refrescar datos y se incluirá caché corta en memoria para lecturas rápidas. Configuraremos entorno por envs y health checks básicos.

**Steps**
1. Inicializar proyecto Nest (`nest new`), configurar eslint/prettier y cargar variables en [.env.example](.env.example) (MONGO_URI, BINANCE_API_URL, BCV_URL, API_KEY, CACHE_TTL, CRON_EXPRESSION).
2. Configurar arranque en [src/main.ts](src/main.ts) con `ValidationPipe`, `Helmet`, rate limiting sencillo y versionado de API.
3. Crear módulo de configuración [src/config/config.module.ts](src/config/config.module.ts) que exponga envs tipadas y saneadas.
4. Integrar MongoDB con Mongoose en [src/database/database.module.ts](src/database/database.module.ts); definir esquema `Rate` (currency, value, source, trend, fetchedAt, meta) en [src/rates/schemas/rate.schema.ts](src/rates/schemas/rate.schema.ts) con índices por currency+fetchedAt.
5. Implementar scraper BCV en [src/rates/adapters/bcv.scraper.ts](src/rates/adapters/bcv.scraper.ts) (HTTP + Cheerio, parseo robusto con selectores parametrizados); añadir cliente Binance P2P POST en [src/rates/adapters/binance.p2p.client.ts](src/rates/adapters/binance.p2p.client.ts) con payload configurable (asset USDT, fiat VES, tradeType BUY/SELL).
6. Crear `RatesService` en [src/rates/rates.service.ts](src/rates/rates.service.ts) que orquesta adaptadores, normaliza monedas (USD_BCV, EUR_BCV, USDT_P2P), calcula tendencia vs último registro y persiste en Mongo; incluir caché en memoria con TTL opcional.
7. Exponer controlador en [src/rates/rates.controller.ts](src/rates/rates.controller.ts): 
   - GET /rates (últimas tasas y timestamp) 
   - GET /rates/history?currency&limit&from/to (serie) 
   - GET /rates/convert?amount&from&to (usa última tasa) 
   - GET /rates/sources (estado/fuente).
8. Añadir cron job en [src/rates/rates.scheduler.ts](src/rates/rates.scheduler.ts) usando `@nestjs/schedule` con CRON_EXPRESSION para refrescar BCV/Binance; manejar backoff y logs en [src/common/logger](src/common/logger).
9. Implementar guard de API key en [src/auth/api-key.guard.ts](src/auth/api-key.guard.ts) aplicado globalmente o por módulo; añadir middleware que loguee IP/UA y rechace sin key válida.
10. Agregar módulo `HealthModule` en [src/health/health.controller.ts](src/health/health.controller.ts) con /health y verificación de Mongo.
11. Escribir pruebas básicas e2e en [test/rates.e2e-spec.ts](test/rates.e2e-spec.ts) para GET /rates y /convert con datos sembrados; unit tests para adaptadores con fixtures HTML/JSON.
12. Documentar en [README.md](README.md) el flujo de recolección, variables de entorno, cómo correr cron/manual refresh y uso del header `x-api-key`.

**Verification**
- `npm test` (unit + e2e).
- `npm run lint` y `npm run format`.
- Prueba manual: levantar app (`npm run start:dev`), llamar GET /rates y /convert con API key, revisar cron ejecutando `npm run start:dev` y esperar primer fetch.

**Decisions**
- MongoDB elegido como almacén principal.
- Seguridad vía API key simple en cabecera `x-api-key`.
- Fuentes: BCV por scraping y Binance P2P vía POST VES/USDT.
