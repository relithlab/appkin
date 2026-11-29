FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jdk-headless python3 python3-venv curl unzip git ca-certificates socat && rm -rf /var/lib/apt/lists/*
ARG CODEX_VERSION=0.169.0
RUN npm install -g @openai/codex@${CODEX_VERSION}
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 \
    ANDROID_HOME=/opt/android-sdk \
    MELD_ANDROID_SDK=/opt/android-sdk \
    MELD_HOST=127.0.0.1 \
    MELD_API_PORT=4173
ENV PATH=/opt/android-sdk/cmdline-tools/latest/bin:/opt/android-sdk/platform-tools:${PATH}
RUN mkdir -p /opt/android-commandline && curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip -o /tmp/android.zip && unzip -q /tmp/android.zip -d /opt/android-commandline && rm /tmp/android.zip
WORKDIR /app
COPY . .
RUN npm run setup && npm run build
ENTRYPOINT ["bash", "/app/scripts/docker-entrypoint.sh"]
CMD ["start"]
