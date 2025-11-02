# 🚀 GATEWAY OFFLOADING DEMO

> 🧠 **ARQUITECTURA DE SOFTWARE — Universidad de Lima (2025)**

---

## Resumen rápido (estado actual del proyecto)

Este repositorio contiene una demo funcional de Gateway Offloading usando NGINX como gateway y dos microservicios simulados en Node.js (`svc-users` y `svc-collab`). El gateway centraliza la autenticación (a través de `auth_request`), aplica rate limiting y enruta las peticiones a los servicios internos.

Archivos clave:

- `gateway/nginx.conf` — configuración de NGINX (auth_request, limit_req_zone, proxy_pass).
- `svc-users/app.js` — servicio que valida tokens (demo: verifica la cadena `validtoken`).
- `svc-users/package.json` — `type: "module"` para permitir ESM.
- `svc-collab/app.js` — servicio que responde a `/api/chat/ping`.
- `svc-collab/package.json` — `type: "module"`.
- `docker-compose.yml` — orquesta los tres contenedores.

---

## Cómo ejecutar la demo (PowerShell)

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

Nota PowerShell: en PowerShell `curl` es un alias de `Invoke-WebRequest`. Usa `curl.exe` para el cliente curl real incluido en Windows, o la sintaxis de `Invoke-WebRequest` para enviar headers.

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

- Petición autorizada:
  - `curl.exe -H "Authorization: Bearer validtoken" http://localhost:8080/api/chat/ping` → 200 OK y cuerpo JSON: `{"message":"pong from svc-collab!"}`.
- Petición sin token o token inválido:
  - Respuesta 401 (NGINX rechaza antes de llegar a svc-collab).
- Rate limiting:
  - Cuando se ejecutan muchas peticiones rápidas se devuelve 429 (configuración `limit_req_zone` en `nginx.conf`).

Logs importantes que se tuvieron en cuenta:

- Error inicial: "Cannot use import statement outside a module" en `svc-users`/`svc-collab` — se resolvió agregando `package.json` con `"type": "module"`.
- Error inicial en NGINX: upstream connection refused durante auth_request — se resolvió al asegurar que `svc-users` estuviera corriendo y que los nombres de servicio en `nginx.conf` coincidieran con los definidos en `docker-compose.yml`.

---

## Troubleshooting rápido (errores comunes que resolvimos)

- "Cannot use import statement outside a module":
  - Causa: Node intenta ejecutar archivos ESM sin `type: "module"` en `package.json`.
  - Solución: añadir `package.json` con `"type": "module"` (ya incluido en `svc-users` y `svc-collab`).

- PowerShell convierte `curl` en `Invoke-WebRequest` y falla al pasar headers con `-H`:
  - Solución: usar `curl.exe` o `Invoke-WebRequest -Headers @{ Authorization = "Bearer ..." }`.

- NGINX 500 / 502 por auth_request/connect() failed:
  - Causa habitual: el servicio de autenticación no está accesible o el upstream está mal configurado.
  - Solución: verificar con `docker ps` y `docker-compose logs` que `svc-users` está corriendo y que en `nginx.conf` los upstreams apuntan a `svc-users:3001` y `svc-collab:3002`.

- Mensaje de Docker Compose sobre la clave `version`:
  - Advertencia: la clave `version` en `docker-compose.yml` está obsoleta en algunas versiones de compose; no impide la ejecución pero puedes eliminarla para evitar la advertencia.

---

## Limitaciones y recomendaciones para producción

- Validación de JWT: la demo usa una verificación simulada (`validtoken`). En producción debes verificar firmas, revocación, expiración y claims (aud/iss). Usa bibliotecas como `jsonwebtoken` y una estrategia de gestión de claves (JWKS/OP).
- Seguridad de transporte: habilitar TLS en el edge (NGINX) y evaluar mTLS entre servicios internos para comunicación segura.
- Observabilidad: integrar logging centralizado (ELK/Fluentd), métricas (Prometheus) y tracing (Jaeger/OpenTelemetry).
- Resiliencia: añadir timeouts, retries y circuit breakers (p. ej. con Envoy o librerías en los servicios) para proteger contra fallos en cascada.

---

## ¿Cumple esto con Gateway Offloading?

Sí. Basado en la configuración actual y en las pruebas realizadas, la demo cumple con los aspectos centrales del patrón Gateway Offloading:

- El Gateway (NGINX) es el punto único de entrada.
- El Gateway centraliza la validación de tokens (auth_request a `svc-users`).
- El Gateway aplica control de tráfico (limit_req) antes de alcanzar los microservicios.
- Los microservicios internos (`svc-collab`) no gestionan autenticación ni rate-limiting: esa responsabilidad está offloadeada al gateway.

Observación: se trata de una demo didáctica. Para un uso productivo hay que endurecer la verificación JWT, cifrar el transporte y añadir observabilidad.

---

## Comandos útiles (resumen)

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


### Instrucciones rápidas para habilitar TLS en NGINX (demo local)

Si quieres probar HTTPS localmente con esta demo, sigue estos pasos. Son para uso local/didáctico — en producción usa certificados válidos.

1) Generar certificados (opciones):

- Opción A — OpenSSL (recomendado si lo tienes):

```powershell
mkdir .\gateway\certs
cd .\gateway\certs
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout server.key -out server.crt -subj "/CN=localhost"
cd ..\..
```

- Opción B — PowerShell (crea PFX) + OpenSSL para extraer (si no tienes OpenSSL usa WSL/Git-Bash):

```powershell
# Crear certificado self-signed en el almacén local
$cert = New-SelfSignedCertificate -DnsName "localhost" -CertStoreLocation "cert:\LocalMachine\My"

# Exportar a PFX (requiere permisos de administrador)
$pwd = ConvertTo-SecureString -String "password" -Force -AsPlainText
Export-PfxCertificate -Cert (Get-Item -Path "cert:\LocalMachine\My\$($cert.Thumbprint)") -FilePath .\gateway\certs\localhost.pfx -Password $pwd

# Extraer key y cert con OpenSSL (en WSL/Git-Bash):
# openssl pkcs12 -in localhost.pfx -out server.crt -nokeys -nodes
# openssl pkcs12 -in localhost.pfx -out server.key -nocerts -nodes
```

2) Montar certificados en el contenedor y exponer HTTPS (ejemplo `docker-compose.yml`):

```yaml
services:
  gateway:
    image: nginx:latest
    ports:
      - "8080:80"
      - "8443:443"
    volumes:
      - ./gateway/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./gateway/certs:/etc/nginx/certs:ro
    depends_on:
      - svc-users
      - svc-collab
```

3) Añadir un bloque SSL en `gateway/nginx.conf` (ejemplo mínimo dentro de `http { ... }`):

```
server {
  listen 443 ssl;
  server_name localhost;

  ssl_certificate /etc/nginx/certs/server.crt;
  ssl_certificate_key /etc/nginx/certs/server.key;

  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_ciphers HIGH:!aNULL:!MD5;

  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;

  location = /__auth {
    internal;
    proxy_pass http://svc_users/auth/verify;
    proxy_pass_request_body off;
    proxy_set_header Content-Length "";
    proxy_set_header X-Original-URI $request_uri;
    proxy_set_header Authorization $http_authorization;
  }

  location /api/chat/ {
    auth_request /__auth;
    auth_request_set $auth_status $upstream_status;
    limit_req zone=api_limit burst=3 nodelay;
    proxy_pass http://svc_collab;
    proxy_set_header Authorization $http_authorization;
  }

  location /healthz { return 200 'ok'; add_header Content-Type text/plain; }
}

# (Opcional) redirigir HTTP a HTTPS
server {
  listen 80;
  server_name localhost;
  return 301 https://$host:8443$request_uri;
}
```

4) Reiniciar los contenedores:

```powershell
docker-compose down
docker-compose up -d --build
```

5) Probar HTTPS desde PowerShell (usar `-k` para ignorar validación de self-signed en curl.exe):

```powershell
curl.exe -k -H "Authorization: Bearer validtoken" https://localhost:8443/api/chat/ping
```

Notas y recomendaciones:

- `Invoke-WebRequest` en PowerShell no ofrece una opción simple para omitir la verificación SSL en todas las versiones; por eso `curl.exe -k` es más directo para pruebas locales.
- Para producción usa certificados válidos (Let's Encrypt o CA corporativa) y habilita TLS 1.2/1.3 con ciphers adecuados.
- Considera mTLS entre servicios internos si necesitas mayor seguridad en la malla de servicios.

---

Indica si quieres que además genere los scripts: 1) script PowerShell para crear certs + convertir (requiere OpenSSL), 2) patch para `docker-compose.yml` y `nginx.conf` ya listos para HTTPS.