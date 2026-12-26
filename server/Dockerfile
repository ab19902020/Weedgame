FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY *.mjs ./
ENV PORT=8787 DATA_DIR=/data TRUST_PROXY=1
RUN mkdir -p /data && chown node /data
VOLUME /data
USER node
EXPOSE 8787
CMD ["node","server.mjs"]
