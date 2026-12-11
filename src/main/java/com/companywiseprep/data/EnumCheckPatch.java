package com.companywiseprep.data;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Hibernate makes a string enum column with an inline CHECK listing its values when it creates a table on PostgreSQL, and
 * {@code ddl-auto: update} never alters it, so a value added to the enum later is refused by the database. This drops that
 * check for review_card.source_kind before the web server takes traffic (a singleton callback, as DataImporter does); the
 * enum stays enforced in Java. Only PostgreSQL, and a no-op when there is no such check, so it is safe on every start. A
 * failure is logged and never stops the app.
 */
@Component
public class EnumCheckPatch implements SmartInitializingSingleton {

	private static final Logger log = LoggerFactory.getLogger(EnumCheckPatch.class);

	private static final String FIND = """
			select con.conname from pg_constraint con join pg_class c on c.oid = con.conrelid
			where c.relname = ? and pg_table_is_visible(c.oid) and con.contype = 'c'
			  and pg_get_constraintdef(con.oid) like ?""";

	private static final String TABLE = "review_card";
	private static final String COLUMN = "source_kind";

	private final JdbcTemplate jdbc;

	public EnumCheckPatch(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	@Override
	public void afterSingletonsInstantiated() {
		try {
			if (isPostgres()) dropChecks(TABLE, COLUMN);
		} catch (Exception e) {
			log.warn("Could not drop the check on {}.{}; a new enum value may be refused by the database", TABLE, COLUMN, e);
		}
	}

	/** Drops every CHECK constraint of the table whose definition mentions the column; returns how many. */
	int dropChecks(String table, String column) {
		List<String> names = jdbc.queryForList(FIND, String.class, table, "%" + column + "%");
		for (String name : names) {
			jdbc.execute("ALTER TABLE " + table + " DROP CONSTRAINT IF EXISTS \"" + name.replace("\"", "\"\"") + "\"");
			log.info("Dropped check constraint {} on {}.{}", name, table, column);
		}
		return names.size();
	}

	private boolean isPostgres() throws SQLException {
		return Boolean.TRUE.equals(jdbc.execute((Connection c) ->
				"PostgreSQL".equalsIgnoreCase(c.getMetaData().getDatabaseProductName())));
	}
}
