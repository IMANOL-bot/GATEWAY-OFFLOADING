# GATEWAY OFFLOADING DEMO

> **ARQUITECTURA DE SOFTWARE — Universidad de Lima (2025)**

---

## Propósito del Proyecto

Demostrar el funcionamiento del patrón **Gateway Offloading**, donde el Gateway (NGINX) asume la responsabilidad de autenticación y control de tráfico, descargando estas tareas de los microservicios internos.

Este repositorio contiene una demo funcional de Gateway Offloading usando NGINX como gateway y dos microservicios simulados en Node.js (`svc-users` y `svc-collab`). El gateway centraliza la autenticación (a través de `auth_request`), aplica rate limiting y enruta las peticiones a los servicios internos.

### Archivos clave

| Archivo | Descripción |
|---|---|
| `gateway/nginx.conf` | Configuración de NGINX (auth_request, `limit_req_zone`, `proxy_pass`) |
| `svc-users/app.js` | Servicio que valida tokens (demo: compara con `validtoken`) |
| `svc-users/package.json` | Define `type: "module"` para ESM |
| `svc-collab/app.js` | Servicio que responde a `/api/chat/ping` |
| `svc-collab/package.json` | Define `type: "module"` |
| `docker-compose.yml` | Orquesta los contenedores (gateway + svc-users + svc-collab) |

---

## 🛠️ Cómo ejecutar la demo (PowerShell)

1. Levantar los contenedores en segundo plano:

```powershell
docker-compose up -d
```

2. Verificar que los contenedores estén corriendo:

```powershell
docker ps
```

3. Ver logs si necesitas diagnosticar:

```powershell
docker-compose logs -f
```

> Nota PowerShell: en PowerShell `curl` es un alias de `Invoke-WebRequest`. Usa `curl.exe` para el cliente curl real incluido en Windows, o la sintaxis de `Invoke-WebRequest` para enviar headers.

Ejemplo con `curl.exe` (recomendado en PowerShell):

```powershell
curl.exe -H "Authorization: Bearer validtoken" http://localhost:8080/api/chat/ping
```

Ejemplo equivalente con `Invoke-WebRequest`:

```powershell
Invoke-WebRequest -Uri "http://localhost:8080/api/chat/ping" -Headers @{ Authorization = "Bearer validtoken" }
```

---

## Qué probamos y resultados observados

| Escenario | Comando | Resultado esperado | Resultado obtenido |
|---:|---|---:|---|
| Petición autorizada | `curl.exe -H "Authorization: Bearer validtoken" http://localhost:8080/api/chat/ping` | 200 OK | `{"message":"pong from svc-collab!"}` |
| Petición sin token | `curl.exe http://localhost:8080/api/chat/ping` | 401 Unauthorized | 401 Unauthorized |
| Rate limiting (5 peticiones rápidas) | `for ($i = 1; $i -le 5; $i++) { curl.exe -H "Authorization: Bearer validtoken" http://localhost:8080/api/chat/ping }` | 429 / 503 | 4 respuestas `pong` y 1 respuesta `503 Service Temporarily Unavailable` |

La aparición de 503 confirma que el rate limiter de NGINX está activo y bloquea peticiones cuando se excede la configuración (`limit_req zone=api_limit burst=3 nodelay`).

---

## Troubleshooting rápido

| Síntoma | Causa | Solución |
|---|---|---|
| "Cannot use import statement outside a module" | Node ejecuta ESM sin `type: "module"` | Añadir `package.json` con `"type": "module"` en `svc-users` y `svc-collab` |
| `curl -H` falla en PowerShell | PowerShell mapea `curl` a `Invoke-WebRequest` | Usar `curl.exe` o `Invoke-WebRequest -Headers @{ Authorization = "Bearer ..." }` |
| `503 Service Temporarily Unavailable` | Rate limiting activo en NGINX | Comportamiento esperado; ajustar `limit_req` si es necesario |
| `500` / `502` en NGINX | `auth_request` falla (svc-users no accesible / upstream mal configurado) | Verificar `docker ps` y `docker-compose logs` y nombres de upstream en `nginx.conf` |

---

## Limitaciones y recomendaciones para producción

- Validación de JWT: actualmente se usa una comprobación simulada (`validtoken`). En producción valida firmas, expiración y claims con bibliotecas (por ejemplo `jsonwebtoken`) y JWKS si corresponde.
- Seguridad de transporte: habilita TLS en el gateway y evalúa mTLS entre servicios internos.
- Observabilidad: centraliza logs, métricas y tracing (Prometheus / Grafana / Jaeger / OpenTelemetry).
- Resiliencia: añade timeouts, retries y circuit breakers para evitar fallos en cascada.

---

## ¿Cumple esto con Gateway Offloading?

Sí. Basado en la configuración actual y en las pruebas realizadas, la demo cumple con los aspectos centrales del patrón Gateway Offloading:

- El Gateway (NGINX) es el único punto de entrada.
- El Gateway centraliza la validación de tokens mediante `auth_request` a `svc-users`.
- El Gateway aplica control de tráfico (`limit_req`) antes de alcanzar los microservicios.
- Los microservicios (`svc-collab`) no gestionan autenticación ni rate-limiting: esa responsabilidad está offloadeada al gateway.

> Observación: es una demo didáctica. Para producción endurecer la verificación JWT, cifrar el transporte y añadir observabilidad.

---

## Comandos útiles

```powershell
# Levantar en segundo plano
docker-compose up -d

# Ver containers
docker ps

# Seguir logs
docker-compose logs -f

# Probar endpoint (curl.exe)
curl.exe -H "Authorization: Bearer validtoken" http://localhost:8080/api/chat/ping

# Probar endpoint (PowerShell native)
Invoke-WebRequest -Uri "http://localhost:8080/api/chat/ping" -Headers @{ Authorization = "Bearer validtoken" }
```

---

## Autor

**Imanol Castro Gutiérrez**  
Universidad de Lima — Arquitectura de Software (2025)

---
