FROM node:18-slim

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Ensure the generated_apps directory exists
RUN mkdir -p /app/generated_apps

EXPOSE 3001

CMD ["npm", "start"]
