# Test Studio for the QA team, in its own container (server mode, headless Chromium).
# Build from the project root:  docker compose -f deploy/docker/docker-compose.yml build
# Node.js + the pw folder's Playwright (same version as the Python one, so it uses the same Chromium in
# /ms-playwright): recorded scripts replay AS RECORDED (ui_studio/direct.py) and Record lists the companies with it
FROM node:22-bookworm-slim AS pwdeps
WORKDIR /pw
COPY pw/package.json pw/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONUTF8=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright PIP_DISABLE_PIP_VERSION_CHECK=1 TZ=Asia/Kolkata

# the exact libraries the Studio was tested with, Chromium and its Linux libraries
COPY deploy/requirements-lock.txt deploy/requirements-e2e-lock.txt /tmp/lock/
RUN apt-get update \
 && apt-get install -y --no-install-recommends libatomic1 tzdata sqlite3 \
    xvfb x11vnc openbox xdotool novnc \
 && pip install --no-cache-dir -r /tmp/lock/requirements-lock.txt 'cryptography>=44,<47' \
 && python -m playwright install --with-deps chromium \
 && python -m venv /opt/e2e-venv \
 && /opt/e2e-venv/bin/pip install --no-cache-dir -r /tmp/lock/requirements-e2e-lock.txt \
 && /opt/e2e-venv/bin/python -m playwright install chromium \
 && rm -rf /var/lib/apt/lists/* /root/.cache

WORKDIR /app
COPY --from=pwdeps /usr/local/bin/node /usr/local/bin/node
COPY . /app
COPY --from=pwdeps /pw/node_modules /app/pw/node_modules
# only the Playwright scripts the reviewers verified and that passed live (pw/server-tests.txt) go on the server
RUN cd /app/pw && find tests -name '*.spec.ts' | while read -r f; do grep -qxF "$f" server-tests.txt || rm -f "$f"; done \
 && echo "Playwright scripts on the server: $(find tests -name '*.spec.ts' | wc -l)"
RUN useradd --create-home --uid 10001 studio \
 && ln -sfn /opt/e2e-venv /app/e2e_scripts/.venv \
 && mkdir -p /data /app/artifacts /app/logs /app/backups \
 && chmod +x /app/deploy/docker/entrypoint.sh \
 && chown -R studio:studio /app /data /ms-playwright

USER studio
ENV STUDIO_MODE=server STUDIO_HOST=0.0.0.0 STUDIO_PORT=8778 STUDIO_DB=/data/studio.db \
    STUDIO_REMOTE_RECORD=1 STUDIO_NOVNC_DIR=/usr/share/novnc STUDIO_SECRET_KEY_FILE=/data/secret.key
EXPOSE 8778
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8778/healthz', timeout=8).status == 200 else 1)"
ENTRYPOINT ["/app/deploy/docker/entrypoint.sh"]
CMD ["python", "-m", "ui_studio.server"]
