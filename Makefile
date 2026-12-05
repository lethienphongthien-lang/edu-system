.PHONY: help install services services-down dev-doan dev-educonnect check test test-db build migrate seed db-reset openapi backup

EDU := -w @edu/educonnect
DOAN := -w @edu/doan

help:
	@echo "edu-system — các lệnh thường dùng (chạy ở gốc monorepo):"
	@echo "  make install         Cài dependency cho toàn bộ workspace"
	@echo "  make services        Bật PostgreSQL + MinIO bằng Docker (docker-compose.yml)"
	@echo "  make services-down   Tắt dịch vụ Docker"
	@echo "  make dev-doan        Chạy Doan        (http://localhost:3000)"
	@echo "  make dev-educonnect  Chạy EduConnect  (http://localhost:3000)"
	@echo "  make check           Typecheck + lint + test mọi workspace (giống CI)"
	@echo "  make build           Build mọi workspace"
	@echo "  make migrate         EduConnect: áp migration Prisma (schema edu)"
	@echo "  make seed            EduConnect: seed dữ liệu test"
	@echo "  make db-reset        EduConnect: XOÁ TOÀN BỘ DB rồi migrate + seed lại"
	@echo "  make test-db         EduConnect: integration test với DB thật (DB DEV, đã seed)"
	@echo "  make backup          EduConnect: sao lưu DB (cần PGURL, BACKUP_PASSPHRASE) — xem docs/educonnect/van-hanh.md"
	@echo "  make openapi         EduConnect: sinh lại docs/educonnect/openapi.json"

install:
	npm install

services:
	docker compose up -d

services-down:
	docker compose down

dev-doan:
	npm run dev $(DOAN)

dev-educonnect:
	npm run dev $(EDU)

check:
	npm run typecheck
	npm run lint
	npm run test

test:
	npm run test

build:
	npm run build

migrate:
	npm run prisma:deploy $(EDU)

seed:
	npm run seed $(EDU)

db-reset:
	cd apps/educonnect && npx prisma migrate reset --force
	$(MAKE) seed

test-db:
	npm run test:db $(EDU)

openapi:
	npm run openapi $(EDU)

backup:
	cd apps/educonnect && scripts/ops/backup.sh --out backups --keep 14
