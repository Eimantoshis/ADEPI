## To start the project:

This should setup DB, backend and frontend
- /adepi: npm run setup \
If didn't work, try to setup everything by bits




- ! Might need 'npm install' before npm run dev if running for the first time
## Frontend:

/adepi/frontend: npm run dev

## Backend:

/adepi: npm run dev

## Database

/adepi: docker compose up -d \
/adepi: npm run prisma:generate \
/adepi: npm run prisma:migrate


## .env
- PORT=8000
- JWT_SECRET=(needs generating),
to generate JWT_SECRET open git bash terminal (in vscode) and type "openssl rand -base64 32"
- NODE_ENV=development
- DATABASE_URL=postgresql://postgres:password@localhost:5432/myapp_db