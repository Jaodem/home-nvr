FROM alpine:latest

RUN apk add --no-cache \
    bash \
    coreutils \
    ffmpeg \
    tzdata

WORKDIR /app

COPY record.sh cleanup.sh ./
RUN chmod +x /app/record.sh /app/cleanup.sh

CMD ["/app/record.sh"]