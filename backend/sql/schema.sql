-- Poggio: esquema PostgreSQL (13+). Execute: npm run db:init

CREATE TABLE IF NOT EXISTS usuarios (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome        varchar(80)  NOT NULL,
  email       varchar(160) NOT NULL,
  senha_hash  text         NOT NULL,
  criado_em   timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_uq ON usuarios (lower(email));

-- Terceira entidade: etiquetas coloridas, pertencentes a um usuário
CREATE TABLE IF NOT EXISTS etiquetas (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  uuid        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome        varchar(40) NOT NULL,
  cor         char(7)     NOT NULL DEFAULT '#8d8e94' CHECK (cor ~ '^#[0-9a-fA-F]{6}$'),
  criado_em   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (usuario_id, nome)
);

-- O id da nota é gerado no aparelho (crypto.randomUUID), por isso não tem DEFAULT.
-- excluida_em funciona como "lápide": permite que outros dispositivos saibam da exclusão.
CREATE TABLE IF NOT EXISTS notas (
  id             uuid PRIMARY KEY,
  usuario_id     uuid        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  etiqueta_id    uuid        REFERENCES etiquetas(id) ON DELETE SET NULL,
  titulo         text        NOT NULL DEFAULT '',
  corpo          text        NOT NULL DEFAULT '',
  criada_em      timestamptz NOT NULL DEFAULT now(),
  atualizada_em  timestamptz NOT NULL DEFAULT now(),
  excluida_em    timestamptz
);
CREATE INDEX IF NOT EXISTS notas_usuario_atualizada_idx ON notas (usuario_id, atualizada_em);
CREATE INDEX IF NOT EXISTS notas_etiqueta_idx ON notas (etiqueta_id);
