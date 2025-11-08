To start the project:

- Might need npm install before npm run dev if running for the first time
## Frontend:

/adepi/frontend: npm run dev

## Backend:

/adepi: npm run dev

## Database

 docker compose up -d



## .env
- PORT=8000
- JWT_SECRET=(needs generating),
to generate JWT_SECRET open git bash terminal (in vscode) and type "openssl rand -base64 32"
- NODE_ENV=development
- DATABASE_URL=postgresql://postgres:password@localhost:5432/myapp_db