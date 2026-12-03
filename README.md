# Navidad en Familia

Aplicación en Astro para consultar la disponibilidad familiar en las Navidades de 2026.

## Desarrollo

```sh
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev logs
npm run astro -- dev stop
```

```sh
npm run check
npm run build
node dist/server/entry.mjs
```

La compilación usa el adaptador de Node.js porque la votación y los resultados consultan el servidor.

## Datos de prueba

La edición, los nombres de ejemplo y las fechas se definen en `src/data/christmas.ts`. La base de datos empieza vacía. Cada voto de prueba se guarda en `.data/demo.sqlite` y se actualiza al volver a enviar la disponibilidad de ese nombre. Se puede indicar otro archivo con la variable `CHRISTMAS_DB_PATH`.

`src/server/vote-store.ts` contiene las operaciones de lectura y escritura que puede reemplazar un futuro servicio de Supabase. Si se aloja la prueba, la ruta de SQLite debe estar en un volumen persistente con permisos de escritura. La selección de un nombre sirve para identificar el voto de prueba. El acceso a datos familiares reales requerirá medidas de acceso en el alojamiento.
