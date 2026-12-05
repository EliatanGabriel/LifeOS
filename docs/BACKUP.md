# Backup e restauração — LifeOS

## Onde os backups ficam

LifeOS é **local**: o banco é `data/lifeos.db` (SQLite, WAL). Backups são salvos em disco,
por padrão na pasta **`backups/`** na raiz do projeto. Você pode definir outro local em
**Configurações → Backup e restauração → Local de armazenamento** (persistido na chave
`backup.location` da tabela `settings`).

## Formato do backup

Cada backup é um **diretório** `lifeos-backup-<timestamp>/` contendo:

- `manifest.json` — metadados: `app`, `formatVersion`, `createdAt`, `kind`, `tablesCount`,
  `rowsCount`, `filesCount`, `tables[]`, e `checksums` (SHA-256) de `database.sqlite` e `data.json`.
- `database.sqlite` — cópia **consistente** do banco (`PRAGMA wal_checkpoint(TRUNCATE)` antes de copiar).
- `data.json` — dump JSON completo de **todas as tabelas**; relacionamentos preservados por `id`/chaves estrangeiras.
- `files/` — cópia recursiva de `data/uploads` (arquivos anexados), quando incluído.

Histórico persistido na tabela `backups` (`kind`, `path`, `sizeBytes`, `checksum`, `tablesCount`,
`rowsCount`, `filesCount`, `status`, `error`, `createdAt`). Notificação `backup` é gerada em
sucesso/falha.

## Criar backup

UI: **Configurações → Backup e restauração → Criar backup** (opcionalmente incluir arquivos anexados).
API: `POST /api/backup/create` `{ location?, includeFiles? }`.
Server action: `createBackupAction`.

## Exportação

- **JSON completo**: `GET /api/backup/export` (download `lifeos-export-<data>.json`).
- **CSV por tabela**: `GET /api/backup/csv?table=<nome>`.
- **CSV de movimentações**: `GET /api/backup/csv?table=finance_transactions`.
- **Listar tabelas**: `GET /api/backup/csv` (sem `table`).
- Na UI, botões de exportação JSON + CSV + lista de todas as tabelas.

## Validar integridade

Antes de restaurar, `validateBackup(dir)` verifica:

1. `manifest.json` existe e é JSON válido; `formatVersion`.
2. `database.sqlite` existe e começa com o header **"SQLite format 3"**.
3. **Checksum SHA-256** de `database.sqlite` confere com o `manifest`.
4. `PRAGMA integrity_check` retorna `ok` numa conexão readonly.
5. Há tabelas no banco; `data.json` (se presente) é JSON válido; `files/` (aviso se ausente).

UI: **Validar integridade**. API: `POST /api/backup/restore` valida antes (retorna `validation`).

## Restaurar

**Requer confirmação explícita** (`confirmed: true`). Nunca sobrescreve sem confirmar.

Fluxo (`restoreBackup`):
1. `validateBackup` no backup selecionado (recusa se inválido).
2. **Backup de segurança** do estado atual (`kind=pre_restore`) criado automaticamente.
3. `closeDb()`; remove `-wal`/`-shm` órfãos.
4. Cópia para `.restore-tmp`, verificação de **checksum** + `integrity_check`, `rename` atômico sobre `data/lifeos.db`.
5. Restaura `files/` para `data/uploads`.
6. Reabre conexão, aplica migrations pendentes, `wal_checkpoint(TRUNCATE)`.
7. Registra evento + notificação.

UI: marcar confirmação + **Restaurar backup**. API: `POST /api/backup/restore` `{ path, confirmed: true }`.

## Procedimento de recuperação manual

Se algo der errado:

1. Pare o servidor.
2. `cp data/lifeos.db data/lifeos.db.broken` (preserve evidência).
3. `rm -f data/lifeos.db-wal data/lifeos.db-shm`.
4. Escolha um backup íntegro (valide com a UI ou `PRAGMA integrity_check` numa cópia readonly).
5. `cp backups/<backup>/database.sqlite data/lifeos.db` (ou restaure `data.json` reimportando por tabela).
6. Copie `backups/<backup>/files/*` para `data/uploads/`.
7. Reinicie o servidor. As migrations pendentes aplicam automaticamente.

**Dica:** mantenha uma cópia de `backups/` fora da máquina. O backup `pre_restore` gerado antes de
cada restauração permite desfazer.

## Segurança

Backups contêm **dados pessoais e financeiros**. Proteja a pasta `backups/` e `data/`.
