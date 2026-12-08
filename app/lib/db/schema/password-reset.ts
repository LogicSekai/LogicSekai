import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { users } from './users'

/**
 * Token reset sandi yang sedang berlaku, satu per user (migrasi 0028).
 * `tokenHash` = hex(SHA-256(token)); token mentah hanya ada di email.
 */
export const passwordResetTokens = sqliteTable('password_reset_tokens', {
    userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresMs: integer('expires_ms').notNull(),
    lastSentMs: integer('last_sent_ms').notNull(),
    windowStartMs: integer('window_start_ms').notNull(),
    sentInWindow: integer('sent_in_window').notNull().default(1),
}, (t) => [
    uniqueIndex('idx_password_reset_tokens_hash').on(t.tokenHash),
])
