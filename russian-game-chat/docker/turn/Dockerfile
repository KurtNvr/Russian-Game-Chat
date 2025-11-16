FROM coturn/coturn:4.5.2

# Установка дополнительных утилит для диагностики
RUN apt-get update && apt-get install -y \
    net-tools \
    iputils-ping \
    curl \
    dnsutils \
    openssl \
    && rm -rf /var/lib/apt/lists/*

# Создание папки для сертификатов
RUN mkdir -p /etc/coturn/certs

# Создание директории для логов
RUN mkdir -p /var/log/coturn

# Копирование конфигурации
COPY turnserver.conf /etc/turnserver.conf
COPY generate-creds.sh /usr/local/bin/generate-creds.sh

# Даем права на выполнение скрипта
RUN chmod +x /usr/local/bin/generate-creds.sh

# Создание пользователя для управления
RUN adduser --disabled-password --gecos "" turnuser

# Открытие портов
EXPOSE 3478 3478/udp
EXPOSE 5349 5349/udp
EXPOSE 49152-65535/udp

# Health check для Windows
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD netstat -an | grep -q 3478 || exit 1

# Запуск TURN сервера
CMD ["turnserver", "-c", "/etc/turnserver.conf"]