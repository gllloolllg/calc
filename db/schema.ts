import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const shows=sqliteTable('shows',{id:text().primaryKey(),day:text(),year:integer(),rev:integer().default(0),voice:integer().default(0),name:text(),kind:text()})
